from sqlalchemy import Column, String, JSON, DateTime, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
import uuid

Base = declarative_base()

class TaskRecord(Base):
    """
    Stores the metadata and state of an ongoing or completed LangGraph execution.
    """
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    status = Column(String(50), nullable=False, default="PENDING", index=True) # PENDING, RUNNING, HITL, COMPLETED, FAILED
    payload = Column(JSON, nullable=False) # The input data
    result = Column(JSON, nullable=True) # Final LangGraph output
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # GIN index for fast searching within large JSON payloads
    __table_args__ = (
        Index('ix_tasks_payload_gin', payload, postgresql_using='gin'),
    )
