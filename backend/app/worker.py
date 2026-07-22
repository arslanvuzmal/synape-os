import asyncio
import logging
import os

from celery import Celery

from .database import async_session
from . import crud
from .graph import app as workflow  # The LangGraph workflow

celery_app = Celery(
    "synapse_tasks",
    broker=os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
    backend=os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
)

logger = logging.getLogger(__name__)


async def _mark_running(task_id: str) -> None:
    async with async_session() as db:
        await crud.update_task_status(db, task_id, "RUNNING")


async def _persist_result(task_id: str, status: str, result: dict) -> None:
    async with async_session() as db:
        await crud.update_task_status(db, task_id, status, result=result)


@celery_app.task(bind=True, max_retries=3, default_retry_delay=10)
def execute_agent_workflow_task(self, payload: dict):
    """
    Executes the heavy LangGraph multi-agent workflow in the background,
    reporting per-node progress via Celery task state so the API can
    stream it to the frontend over SSE.
    """
    task_id = self.request.id
    logger.info(f"Starting job {task_id} with payload: {payload}")
    asyncio.run(_mark_running(task_id))

    initial_state = {"messages": [], "current_step": "init", "agent_state": payload}
    final_state: dict = {}

    try:
        # workflow.stream() yields the output of each node as it completes,
        # instead of blocking until the whole graph finishes (workflow.invoke()).
        # That per-node output is what lets the /stream endpoint report real
        # progress rather than a single start/end event.
        # stream_mode="updates" is required to get {node_name: partial_result}
        # per step -- the default ("values") yields the whole accumulated
        # state instead, which would break the node_name/message extraction below.
        for step_output in workflow.stream(initial_state, stream_mode="updates"):
            for node_name, node_result in step_output.items():
                final_state.update(node_result)
                messages = node_result.get("messages", [])
                last_message = messages[-1].content if messages else node_result.get("current_step", "")
                self.update_state(
                    state="PROGRESS",
                    meta={"step": node_name, "message": last_message},
                )

        asyncio.run(_persist_result(task_id, "COMPLETED", final_state))
        logger.info(f"Job {task_id} completed successfully.")
        return final_state

    except Exception as e:
        logger.error(f"Job {task_id} failed: {str(e)}")
        asyncio.run(_persist_result(task_id, "FAILED", {"error": str(e)}))
        raise self.retry(exc=e)
