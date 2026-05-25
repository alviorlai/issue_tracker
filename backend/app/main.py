import tempfile
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .dashboard_service import get_dashboard, get_timeline
from .excel_service import (
    EXCEL_PATH,
    ExcelLockedError,
    ExcelServiceError,
    IssueNotFoundError,
    create_topic,
    create_topic_email,
    create_issue,
    ensure_sample_workbook,
    import_excel_files,
    read_issues,
    read_topic_emails,
    read_topics,
    update_issue,
    update_topic,
    update_topic_email,
)
from .models import Dashboard, Issue, IssueCreate, IssueUpdate, Timeline, Topic, TopicCreate, TopicEmail, TopicEmailCreate, TopicEmailUpdate, TopicUpdate, WorkflowStepsUpdate
from .workflow_service import WorkflowNotFoundError, get_workflow, list_workflows, update_workflow_steps


app = FastAPI(title="Excel Issue Dashboard")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    ensure_sample_workbook()


@app.get("/api/issues", response_model=list[Issue])
def api_get_issues() -> list[dict]:
    return read_issues()


@app.get("/api/topics", response_model=list[Topic])
def api_get_topics() -> list[dict]:
    return read_topics()


@app.post("/api/topics", response_model=Topic, status_code=201)
def api_create_topic(topic: TopicCreate) -> dict:
    try:
        return create_topic(topic)
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.patch("/api/topics/{topic_id}", response_model=Topic)
def api_update_topic(topic_id: str, update: TopicUpdate) -> dict:
    try:
        return update_topic(topic_id, update)
    except IssueNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/topics/{topic_id}/emails", response_model=list[TopicEmail])
def api_get_topic_emails(topic_id: str) -> list[dict]:
    try:
        return read_topic_emails(topic_id)
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/topics/{topic_id}/emails", response_model=TopicEmail, status_code=201)
def api_create_topic_email(topic_id: str, email: TopicEmailCreate) -> dict:
    try:
        return create_topic_email(topic_id, email)
    except IssueNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.patch("/api/topic-emails/{email_id}", response_model=TopicEmail)
def api_update_topic_email(email_id: str, update: TopicEmailUpdate) -> dict:
    try:
        return update_topic_email(email_id, update)
    except IssueNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/import/excel")
async def api_import_excel(files: list[UploadFile] = File(...)) -> dict:
    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one Excel file.")

    temp_paths: list[Path] = []
    try:
        for upload in files:
            filename = upload.filename or ""
            if not filename.lower().endswith((".xlsx", ".xlsm")):
                raise HTTPException(status_code=400, detail=f"'{filename}' is not a supported Excel file.")
            content = await upload.read()
            if not content:
                raise HTTPException(status_code=400, detail=f"'{filename}' is empty.")
            with tempfile.NamedTemporaryFile(delete=False, suffix=Path(filename).suffix) as temp_file:
                temp_file.write(content)
                temp_paths.append(Path(temp_file.name))
        return import_excel_files(temp_paths)
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    finally:
        for temp_path in temp_paths:
            temp_path.unlink(missing_ok=True)


@app.post("/api/issues", response_model=Issue, status_code=201)
def api_create_issue(issue: IssueCreate) -> dict:
    try:
        return create_issue(issue)
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/dashboard", response_model=Dashboard)
def api_get_dashboard() -> dict:
    return get_dashboard()


@app.get("/api/timeline", response_model=Timeline)
def api_get_timeline() -> dict:
    return get_timeline()


@app.get("/api/workflows")
def api_list_workflows() -> list[dict]:
    return list_workflows()


@app.get("/api/workflows/{workflow_id}")
def api_get_workflow(workflow_id: str) -> dict:
    try:
        return get_workflow(workflow_id)
    except WorkflowNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.patch("/api/workflows/{workflow_id}/steps")
def api_update_workflow_steps(workflow_id: str, update: WorkflowStepsUpdate) -> dict:
    try:
        return update_workflow_steps(workflow_id, [step.model_dump() for step in update.steps])
    except WorkflowNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.patch("/api/issues/{issue_id}", response_model=Issue)
def api_update_issue(issue_id: str, update: IssueUpdate) -> dict:
    try:
        return update_issue(issue_id, update)
    except IssueNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ExcelLockedError as exc:
        raise HTTPException(status_code=423, detail=str(exc)) from exc
    except ExcelServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/export")
def api_export() -> FileResponse:
    ensure_sample_workbook()
    return FileResponse(
        EXCEL_PATH,
        filename="issues.xlsx",
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
