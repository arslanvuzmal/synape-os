import asyncio
import json
import uuid
from typing import Any, Dict, Optional

from fastapi import Depends, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app import crud
from app.database import get_db
from app.worker import celery_app, execute_agent_workflow_task

app = FastAPI(title="Synapse API - Enterprise Edition", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TaskRequest(BaseModel):
    task_description: str
    metadata: Dict[str, Any] = {}


@app.get("/")
def read_root():
    return {"status": "Synapse Backend is running (Event-Driven)"}


@app.post("/api/v1/tasks", status_code=status.HTTP_202_ACCEPTED)
async def trigger_task(request: TaskRequest, db: AsyncSession = Depends(get_db)):
    """
    Event-Driven Endpoint: Accepts a heavy LangGraph task and returns a 202 Accepted.
    """
    job_id = str(uuid.uuid4())
    payload = request.dict()

    await crud.create_task(db, job_id, payload)
    execute_agent_workflow_task.apply_async(args=[payload], task_id=job_id)

    return {"job_id": job_id, "status": "processing"}


@app.get("/api/v1/tasks")
async def list_tasks(
    cursor: Optional[str] = None, limit: int = 50, db: AsyncSession = Depends(get_db)
):
    """
    Keyset/cursor-paginated task listing for the dashboard's data grid.
    """
    tasks = await crud.get_tasks_cursor_paginated(db, last_seen_id=cursor, limit=limit)
    return {
        "items": [
            {
                "id": t.id,
                "status": t.status,
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
            for t in tasks
        ],
        "next_cursor": tasks[-1].id if len(tasks) == limit else None,
    }


@app.get("/api/v1/tasks/{job_id}")
async def get_task_status(job_id: str):
    """
    Polling endpoint for the frontend to check task status.
    In a full production scenario, this can be swapped with Server-Sent Events (SSE).
    """
    task_result = celery_app.AsyncResult(job_id)

    response = {
        "job_id": job_id,
        "status": task_result.status,
    }

    if task_result.ready():
        response["result"] = task_result.result

    return response


@app.get("/api/v1/tasks/{job_id}/stream")
async def stream_task(job_id: str, request: Request):
    """
    Server-Sent Events endpoint. Polls the Celery result backend for
    per-node progress (pushed via update_state in the worker) and forwards
    each new step to the client as it happens, closing on COMPLETED/FAILED
    or when the client disconnects.
    """

    async def event_generator():
        last_step = None
        while True:
            if await request.is_disconnected():
                break

            result = celery_app.AsyncResult(job_id)

            if result.state == "PROGRESS":
                meta = result.info or {}
                step = meta.get("step")
                if step != last_step:
                    last_step = step
                    yield f"data: {json.dumps({'level': 'INFO', 'node': step, 'message': meta.get('message', ''), 'status': 'PROCESSING'})}\n\n"

            elif result.state == "SUCCESS":
                yield f"data: {json.dumps({'level': 'SUCCESS', 'node': 'SYSTEM', 'message': 'Workflow completed.', 'status': 'COMPLETED'})}\n\n"
                break

            elif result.state == "FAILURE":
                yield f"data: {json.dumps({'level': 'ERROR', 'node': 'SYSTEM', 'message': str(result.info), 'status': 'FAILED'})}\n\n"
                break

            await asyncio.sleep(0.5)

    return StreamingResponse(event_generator(), media_type="text/event-stream")
