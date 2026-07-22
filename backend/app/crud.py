from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import Any, Dict, Optional
from .models import TaskRecord


async def create_task(db: AsyncSession, task_id: str, payload: Dict[str, Any]) -> TaskRecord:
    task = TaskRecord(id=task_id, status="PENDING", payload=payload)
    db.add(task)
    await db.commit()
    return task


async def update_task_status(
    db: AsyncSession,
    task_id: str,
    status: str,
    result: Optional[Dict[str, Any]] = None,
) -> None:
    task = await db.get(TaskRecord, task_id)
    if task is None:
        return
    task.status = status
    if result is not None:
        task.result = result
    await db.commit()


async def get_tasks_cursor_paginated(
    db: AsyncSession, 
    last_seen_id: Optional[str] = None, 
    limit: int = 100
):
    """
    Retrieves tasks using efficient Keyset / Cursor-based pagination.
    Queries WHERE id > last_seen_id, ensuring index utilization even at 10M+ rows.
    """
    query = select(TaskRecord).order_by(TaskRecord.id).limit(limit)
    
    if last_seen_id:
        # Filter by the last seen ID from the previous page
        query = query.where(TaskRecord.id > last_seen_id)
        
    result = await db.execute(query)
    tasks = result.scalars().all()
    
    return tasks
