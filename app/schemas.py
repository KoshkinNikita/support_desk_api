from pydantic import BaseModel, Field
from enum import Enum
from datetime import datetime

class TicketCreate(BaseModel):
    title: str
    description: str

class TicketStatus(str, Enum):
    new = "new"
    in_progress = "in_progress"
    resolved = "resolved"

class TicketRead(BaseModel):
    id: int
    title: str
    description: str
    status: TicketStatus
    created_at: datetime

    model_config = {"from_attributes": True}

class TicketStatusUpdate(BaseModel):
    status: TicketStatus

class TicketUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, min_length=1, max_length= 2000)


class CommentCreate(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class CommentRead(BaseModel):
    id: int
    ticket_id: int
    text: str
    created_at: datetime

    model_config = {"from_attributes": True}