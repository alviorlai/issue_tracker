from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class Status(str, Enum):
    open = "Open"
    pending = "Pending"
    in_progress = "In Progress"
    blocked = "Blocked"
    closed = "Closed"


class Priority(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"
    critical = "Critical"


class ProcessStepState(BaseModel):
    id: str
    done: bool = False
    completed_at: Optional[datetime] = None


class Issue(BaseModel):
    issue_id: str
    title: Optional[str] = None
    customer: Optional[str] = None
    project: Optional[str] = None
    category: Optional[str] = None
    status: Optional[Status] = None
    priority: Optional[Priority] = None
    owner: Optional[str] = None
    created_date: Optional[date] = None
    due_date: Optional[date] = None
    closed_date: Optional[date] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    note: Optional[str] = None
    last_update: Optional[datetime] = None
    issue_type: Optional[str] = None
    process_state: Optional[list[ProcessStepState]] = None


class IssueUpdate(BaseModel):
    status: Optional[Status] = None
    priority: Optional[Priority] = None
    owner: Optional[str] = None
    due_date: Optional[date] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    note: Optional[str] = None
    process_state: Optional[list[ProcessStepState]] = None


class IssueCreate(BaseModel):
    title: str = Field(min_length=1)
    customer: Optional[str] = None
    project: Optional[str] = None
    category: Optional[str] = None
    status: Status = Status.open
    priority: Priority = Priority.medium
    owner: Optional[str] = None
    due_date: Optional[date] = None
    progress: int = Field(default=0, ge=0, le=100)
    note: Optional[str] = None
    issue_type: Optional[str] = None
    process_state: Optional[list[ProcessStepState]] = None


class Topic(BaseModel):
    topic_id: str
    topic_title: Optional[str] = None
    topic_type: Optional[str] = None
    site_name: Optional[str] = None
    company: Optional[str] = None
    status: Optional[Status] = None
    priority: Optional[Priority] = None
    owner: Optional[str] = None
    tags: Optional[str] = None
    created_date: Optional[date] = None
    due_date: Optional[date] = None
    closed_date: Optional[date] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    summary: Optional[str] = None
    latest_note: Optional[str] = None
    last_update: Optional[datetime] = None
    process_state: Optional[list[ProcessStepState]] = None


class TopicCreate(BaseModel):
    topic_title: str = Field(min_length=1)
    topic_type: Optional[str] = None
    site_name: Optional[str] = None
    company: Optional[str] = None
    status: Status = Status.open
    priority: Priority = Priority.medium
    owner: Optional[str] = None
    tags: Optional[str] = None
    due_date: Optional[date] = None
    progress: int = Field(default=0, ge=0, le=100)
    summary: Optional[str] = None
    latest_note: Optional[str] = None
    process_state: Optional[list[ProcessStepState]] = None


class TopicUpdate(BaseModel):
    topic_title: Optional[str] = None
    topic_type: Optional[str] = None
    site_name: Optional[str] = None
    company: Optional[str] = None
    status: Optional[Status] = None
    priority: Optional[Priority] = None
    owner: Optional[str] = None
    tags: Optional[str] = None
    due_date: Optional[date] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    summary: Optional[str] = None
    latest_note: Optional[str] = None
    process_state: Optional[list[ProcessStepState]] = None


class TopicEmail(BaseModel):
    email_id: str
    topic_id: str
    email_subject: Optional[str] = None
    email_from: Optional[str] = None
    email_to: Optional[str] = None
    email_cc: Optional[str] = None
    email_date: Optional[date] = None
    email_account: Optional[str] = None
    email_thread_id: Optional[str] = None
    email_message_id: Optional[str] = None
    email_link: Optional[str] = None
    tags: Optional[str] = None
    email_summary: Optional[str] = None
    added_date: Optional[datetime] = None
    note: Optional[str] = None


class TopicEmailCreate(BaseModel):
    email_subject: str = Field(min_length=1)
    email_from: Optional[str] = None
    email_to: Optional[str] = None
    email_cc: Optional[str] = None
    email_date: Optional[date] = None
    email_account: Optional[str] = None
    email_thread_id: Optional[str] = None
    email_message_id: Optional[str] = None
    email_link: Optional[str] = None
    tags: Optional[str] = None
    email_summary: Optional[str] = None
    note: Optional[str] = None


class TopicEmailUpdate(BaseModel):
    email_subject: Optional[str] = None
    email_from: Optional[str] = None
    email_to: Optional[str] = None
    email_cc: Optional[str] = None
    email_date: Optional[date] = None
    email_account: Optional[str] = None
    email_thread_id: Optional[str] = None
    email_message_id: Optional[str] = None
    email_link: Optional[str] = None
    tags: Optional[str] = None
    email_summary: Optional[str] = None
    note: Optional[str] = None


class Summary(BaseModel):
    total: int
    open: int
    pending: int
    in_progress: int
    blocked: int
    closed: int
    overdue: int


class ChartItem(BaseModel):
    name: str
    value: int
    percent: Optional[int] = None


class Dashboard(BaseModel):
    summary: Summary
    status_distribution: list[ChartItem]
    priority_distribution: list[ChartItem]


class Timeline(BaseModel):
    overdue: list[Issue]
    upcoming: list[Issue]


class WorkflowStepUpdate(BaseModel):
    id: str
    title: str
    description: str
    required: bool = False
    owner_team: str


class WorkflowStepsUpdate(BaseModel):
    steps: list[WorkflowStepUpdate] = Field(min_length=1)
