from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any
import math
import shutil
import json
from copy import copy

import pandas as pd
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.worksheet.table import Table, TableStyleInfo

from .models import IssueCreate, IssueUpdate, TopicCreate, TopicEmailCreate, TopicEmailUpdate, TopicUpdate


BACKEND_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BACKEND_DIR / "data"
BACKUP_DIR = BACKEND_DIR / "backups"
EXCEL_PATH = DATA_DIR / "issues.xlsx"
SHEET_NAME = "Issues"
TOPICS_SHEET_NAME = "Topics"
TOPIC_EMAILS_SHEET_NAME = "TopicEmails"

BASE_COLUMNS = [
    "issue_id",
    "title",
    "customer",
    "project",
    "category",
    "status",
    "priority",
    "owner",
    "created_date",
    "due_date",
    "closed_date",
    "progress",
    "note",
    "last_update",
]
OPTIONAL_COLUMNS = ["issue_type", "process_state"]
EXCEL_COLUMNS = BASE_COLUMNS + OPTIONAL_COLUMNS

TOPIC_COLUMNS = [
    "topic_id",
    "topic_title",
    "topic_type",
    "site_name",
    "company",
    "status",
    "priority",
    "owner",
    "tags",
    "created_date",
    "due_date",
    "closed_date",
    "progress",
    "summary",
    "latest_note",
    "last_update",
    "process_state",
]

TOPIC_EMAIL_COLUMNS = [
    "email_id",
    "topic_id",
    "email_subject",
    "email_from",
    "email_to",
    "email_cc",
    "email_date",
    "email_account",
    "email_thread_id",
    "email_message_id",
    "email_link",
    "tags",
    "email_summary",
    "added_date",
    "note",
]

EDITABLE_COLUMNS = {"status", "priority", "owner", "due_date", "progress", "note", "process_state"}
DATE_COLUMNS = {"created_date", "due_date", "closed_date"}
TOPIC_DATE_COLUMNS = {"created_date", "due_date", "closed_date"}
TOPIC_EMAIL_DATE_COLUMNS = {"email_date"}
TOPIC_EDITABLE_COLUMNS = {
    "topic_title",
    "topic_type",
    "site_name",
    "company",
    "status",
    "priority",
    "owner",
    "tags",
    "due_date",
    "progress",
    "summary",
    "latest_note",
    "process_state",
}
TOPIC_EMAIL_EDITABLE_COLUMNS = {
    "email_subject",
    "email_from",
    "email_to",
    "email_cc",
    "email_date",
    "email_account",
    "email_thread_id",
    "email_message_id",
    "email_link",
    "tags",
    "email_summary",
    "note",
}


class ExcelServiceError(Exception):
    pass


class IssueNotFoundError(ExcelServiceError):
    pass


class ExcelLockedError(ExcelServiceError):
    pass


def ensure_sample_workbook() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)

    if EXCEL_PATH.exists():
        try:
            wb = load_workbook(EXCEL_PATH)
        except (PermissionError, OSError) as exc:
            raise ExcelLockedError(_locked_message()) from exc
        changed = _ensure_topic_sheets(wb)
        if changed:
            try:
                wb.save(EXCEL_PATH)
            except (PermissionError, OSError) as exc:
                raise ExcelLockedError(_locked_message()) from exc
        return

    wb = Workbook()
    ws = wb.active
    ws.title = SHEET_NAME
    ws.append(EXCEL_COLUMNS)

    rows = [
        ["ISS-001", "Login timeout for customer portal", "Acme Corp", "Portal Refresh", "Bug", "Open", "High", "Maya", "2026-05-01", "2026-05-17", None, 25, "Reproduced in staging.", "2026-05-10 09:30:00"],
        ["ISS-002", "Add export columns for finance", "Northwind", "Reporting", "Enhancement", "In Progress", "Medium", "Lee", "2026-04-28", "2026-05-20", None, 60, "Waiting on column list.", "2026-05-12 14:15:00"],
        ["ISS-003", "API rate limit blocks nightly sync", "Globex", "Integrations", "Incident", "Blocked", "Critical", "Priya", "2026-04-20", "2026-05-09", None, 40, "Vendor ticket opened.", "2026-05-11 11:00:00"],
        ["ISS-004", "Archive old project dashboard", "Acme Corp", "Portal Refresh", "Task", "Closed", "Low", "Sam", "2026-04-05", "2026-04-25", "2026-04-24", 100, "Completed.", "2026-04-24 16:45:00"],
        ["ISS-005", "Mobile layout clips table actions", "Initech", "Mobile QA", "Bug", "Open", "Medium", "Maya", "2026-05-08", "2026-05-23", None, 10, "Needs CSS pass.", "2026-05-13 10:20:00"],
        ["ISS-006", "SLA report total mismatch", "Northwind", "Reporting", "Bug", "In Progress", "High", "Lee", "2026-05-03", "2026-05-15", None, 75, "Root cause identified.", "2026-05-14 08:05:00"],
    ]

    for row in rows:
        ws.append(row)

    header_fill = PatternFill("solid", fgColor="1F2937")
    header_font = Font(color="FFFFFF", bold=True)
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font

    widths = {
        "A": 12,
        "B": 34,
        "C": 18,
        "D": 20,
        "E": 16,
        "F": 16,
        "G": 12,
        "H": 14,
        "I": 14,
        "J": 14,
        "K": 14,
        "L": 10,
        "M": 32,
        "N": 20,
    }
    for column, width in widths.items():
        ws.column_dimensions[column].width = width

    table = Table(displayName="IssuesTable", ref=f"A1:P{len(rows) + 1}")
    style = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True, showColumnStripes=False)
    table.tableStyleInfo = style
    ws.add_table(table)
    ws.freeze_panes = "A2"

    wb.save(EXCEL_PATH)

    wb = load_workbook(EXCEL_PATH)
    _ensure_topic_sheets(wb)
    wb.save(EXCEL_PATH)


def _ensure_topic_sheets(wb: Any) -> bool:
    changed = False
    if TOPICS_SHEET_NAME not in wb.sheetnames:
        ws = wb.create_sheet(TOPICS_SHEET_NAME)
        ws.append(TOPIC_COLUMNS)
        for row in _sample_topic_rows():
            ws.append(row)
        _style_sheet(ws, "TopicsTable")
        changed = True
    else:
        ws = wb[TOPICS_SHEET_NAME]
        changed = _ensure_columns(ws, TOPIC_COLUMNS) or changed

    if TOPIC_EMAILS_SHEET_NAME not in wb.sheetnames:
        ws = wb.create_sheet(TOPIC_EMAILS_SHEET_NAME)
        ws.append(TOPIC_EMAIL_COLUMNS)
        for row in _sample_topic_email_rows():
            ws.append(row)
        _style_sheet(ws, "TopicEmailsTable")
        changed = True
    else:
        ws = wb[TOPIC_EMAILS_SHEET_NAME]
        changed = _ensure_columns(ws, TOPIC_EMAIL_COLUMNS) or changed

    return changed


def _sample_topic_rows() -> list[list[Any]]:
    process = [
        {"id": "receive_request", "done": True, "completed_at": "2026-05-21T09:15:00"},
        {"id": "create_oa", "done": True, "completed_at": "2026-05-21T10:45:00"},
        {"id": "notify_legal_team", "done": False, "completed_at": None},
    ]
    return [
        [
            "TOP-001",
            "Contract review for Site A expansion",
            "contract",
            "Site A",
            "Northwind",
            "In Progress",
            "High",
            "Ivan",
            "legal, urgent, site-a",
            "2026-05-20",
            "2026-05-29",
            None,
            45,
            "Customer needs contract review before PO release.",
            "Legal team reviewing liability clause.",
            "2026-05-22 09:30:00",
            json.dumps(process, ensure_ascii=False),
        ],
        [
            "TOP-002",
            "RMA request for inverter SN-88421",
            "rma",
            "Site B",
            "Acme Energy",
            "Pending",
            "Medium",
            "Maya",
            "rma, warranty, waiting-customer",
            "2026-05-18",
            "2026-05-27",
            None,
            30,
            "Customer reported intermittent inverter shutdown.",
            "Waiting for site photos and serial label.",
            "2026-05-21 15:20:00",
            None,
        ],
        [
            "TOP-003",
            "Order ETA question for Q3 delivery",
            "order",
            "Site C",
            "Globex",
            "Open",
            "Medium",
            "Lee",
            "order, q3, logistics",
            "2026-05-22",
            "2026-06-03",
            None,
            10,
            "Sales asked for updated ETA and shipment split.",
            "Need confirmation from operations.",
            "2026-05-22 11:10:00",
            None,
        ],
    ]


def _sample_topic_email_rows() -> list[list[Any]]:
    return [
        [
            "EML-001",
            "TOP-001",
            "Contract review for Site A expansion",
            "sales@northwind.example",
            "service@example.com",
            "legal@example.com",
            "2026-05-20",
            "company",
            "thread-contract-site-a",
            "msg-001",
            "",
            "legal, site-a",
            "Customer requested contract review and deadline confirmation.",
            "2026-05-20 08:40:00",
            "Initial request.",
        ],
        [
            "EML-002",
            "TOP-001",
            "RE: Contract review for Site A expansion",
            "legal@example.com",
            "service@example.com",
            "",
            "2026-05-21",
            "company",
            "thread-contract-site-a",
            "msg-002",
            "",
            "legal",
            "Legal asked for liability clause background.",
            "2026-05-21 09:00:00",
            "Follow-up from legal.",
        ],
        [
            "EML-003",
            "TOP-002",
            "RMA request SN-88421",
            "maintenance@acme.example",
            "support@example.com",
            "",
            "2026-05-18",
            "company",
            "thread-rma-88421",
            "msg-003",
            "",
            "rma, warranty",
            "Customer reported inverter shutdown and asked for RMA process.",
            "2026-05-18 13:05:00",
            "Needs site evidence.",
        ],
    ]


def _style_sheet(ws: Any, table_name: str) -> None:
    header_fill = PatternFill("solid", fgColor="1F2937")
    header_font = Font(color="FFFFFF", bold=True)
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font
    for column_cells in ws.columns:
        column_letter = column_cells[0].column_letter
        ws.column_dimensions[column_letter].width = 18
    if ws.max_row >= 1 and not ws.tables:
        table = Table(displayName=table_name, ref=f"A1:{ws.cell(row=ws.max_row, column=ws.max_column).coordinate}")
        table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True, showColumnStripes=False)
        ws.add_table(table)
    ws.freeze_panes = "A2"


def _ensure_columns(ws: Any, columns: list[str]) -> bool:
    header_map = {
        str(cell.value).strip(): index
        for index, cell in enumerate(ws[1], start=1)
        if cell.value is not None
    }
    changed = False
    for column in columns:
        if column not in header_map:
            ws.cell(row=1, column=ws.max_column + 1).value = column
            changed = True
    if changed:
        _expand_tables(ws)
    return changed


def read_issues() -> list[dict[str, Any]]:
    return serialize_issues_df(read_issues_df())


def serialize_issues_df(df: pd.DataFrame) -> list[dict[str, Any]]:
    return [_serialize_record(record) for record in df.to_dict("records")]


def read_issues_df() -> pd.DataFrame:
    ensure_sample_workbook()
    try:
        df = pd.read_excel(EXCEL_PATH, sheet_name=SHEET_NAME, dtype={"issue_id": str})
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    for column in EXCEL_COLUMNS:
        if column not in df.columns:
            df[column] = None

    df = df[EXCEL_COLUMNS]

    for column in DATE_COLUMNS | {"last_update"}:
        df[column] = pd.to_datetime(df[column], errors="coerce")

    df["progress"] = pd.to_numeric(df["progress"], errors="coerce")
    return df


def update_issue(issue_id: str, update: IssueUpdate) -> dict[str, Any]:
    ensure_sample_workbook()
    values = update.model_dump(exclude_unset=True)
    values = {key: value for key, value in values.items() if key in EDITABLE_COLUMNS}

    try:
        wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    ws, header_map = _get_issues_sheet(wb, ensure_optional=True)

    target_row = None
    issue_column = header_map["issue_id"]
    for row_index in range(2, ws.max_row + 1):
        if str(ws.cell(row=row_index, column=issue_column).value) == issue_id:
            target_row = row_index
            break

    if target_row is None:
        raise IssueNotFoundError(f"Issue '{issue_id}' was not found.")

    timestamp = datetime.now().replace(microsecond=0)
    _backup_workbook()

    for column, value in values.items():
        cell = ws.cell(row=target_row, column=header_map[column])
        if hasattr(value, "value"):
            value = value.value
        if column == "process_state":
            value = _process_state_to_cell(value)
        cell.value = value

    ws.cell(row=target_row, column=header_map["last_update"]).value = timestamp

    try:
        wb.save(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    return get_issue(issue_id)


def create_issue(issue: IssueCreate) -> dict[str, Any]:
    ensure_sample_workbook()

    try:
        wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    ws, header_map = _get_issues_sheet(wb, ensure_optional=True)
    timestamp = datetime.now().replace(microsecond=0)
    issue_id = _next_issue_id(ws, header_map["issue_id"])
    new_row = ws.max_row + 1

    _backup_workbook()
    _copy_row_style(ws, new_row - 1, new_row)

    values = {
        "issue_id": issue_id,
        "title": issue.title,
        "customer": issue.customer,
        "project": issue.project,
        "category": issue.category,
        "status": issue.status.value,
        "priority": issue.priority.value,
        "owner": issue.owner,
        "created_date": timestamp.date(),
        "due_date": issue.due_date,
        "closed_date": None,
        "progress": issue.progress,
        "note": issue.note,
        "last_update": timestamp,
        "issue_type": issue.issue_type,
        "process_state": _process_state_to_cell(issue.process_state),
    }

    for column, value in values.items():
        ws.cell(row=new_row, column=header_map[column]).value = value

    _expand_tables(ws)

    try:
        wb.save(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    return get_issue(issue_id)


def get_issue(issue_id: str) -> dict[str, Any]:
    for issue in read_issues():
        if issue["issue_id"] == issue_id:
            return issue
    raise IssueNotFoundError(f"Issue '{issue_id}' was not found.")


def read_topics() -> list[dict[str, Any]]:
    return [_serialize_topic_record(record) for record in read_topics_df().to_dict("records")]


def read_topics_df() -> pd.DataFrame:
    ensure_sample_workbook()
    try:
        df = pd.read_excel(EXCEL_PATH, sheet_name=TOPICS_SHEET_NAME, dtype={"topic_id": str})
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    for column in TOPIC_COLUMNS:
        if column not in df.columns:
            df[column] = None
    df = df[TOPIC_COLUMNS]
    for column in TOPIC_DATE_COLUMNS | {"last_update"}:
        df[column] = pd.to_datetime(df[column], errors="coerce")
    df["progress"] = pd.to_numeric(df["progress"], errors="coerce")
    return df


def create_topic(topic: TopicCreate) -> dict[str, Any]:
    ensure_sample_workbook()
    try:
        wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    ws, header_map = _get_required_sheet(wb, TOPICS_SHEET_NAME, TOPIC_COLUMNS)
    timestamp = datetime.now().replace(microsecond=0)
    topic_id = _next_prefixed_id(ws, header_map["topic_id"], "TOP")
    new_row = ws.max_row + 1
    _backup_workbook()
    _copy_row_style(ws, new_row - 1, new_row)

    values = {
        "topic_id": topic_id,
        "topic_title": topic.topic_title,
        "topic_type": topic.topic_type,
        "site_name": topic.site_name,
        "company": topic.company,
        "status": topic.status.value,
        "priority": topic.priority.value,
        "owner": topic.owner,
        "tags": topic.tags,
        "created_date": timestamp.date(),
        "due_date": topic.due_date,
        "closed_date": None,
        "progress": topic.progress,
        "summary": topic.summary,
        "latest_note": topic.latest_note,
        "last_update": timestamp,
        "process_state": _process_state_to_cell(topic.process_state),
    }
    for column, value in values.items():
        ws.cell(row=new_row, column=header_map[column]).value = value
    _expand_tables(ws)
    try:
        wb.save(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc
    return get_topic(topic_id)


def update_topic(topic_id: str, update: TopicUpdate) -> dict[str, Any]:
    ensure_sample_workbook()
    values = update.model_dump(exclude_unset=True)
    values = {key: value for key, value in values.items() if key in TOPIC_EDITABLE_COLUMNS}
    try:
        wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    ws, header_map = _get_required_sheet(wb, TOPICS_SHEET_NAME, TOPIC_COLUMNS)
    target_row = _find_row_by_id(ws, header_map["topic_id"], topic_id)
    if target_row is None:
        raise IssueNotFoundError(f"Topic '{topic_id}' was not found.")

    timestamp = datetime.now().replace(microsecond=0)
    _backup_workbook()
    for column, value in values.items():
        if hasattr(value, "value"):
            value = value.value
        if column == "process_state":
            value = _process_state_to_cell(value)
        ws.cell(row=target_row, column=header_map[column]).value = value
    ws.cell(row=target_row, column=header_map["last_update"]).value = timestamp

    try:
        wb.save(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc
    return get_topic(topic_id)


def get_topic(topic_id: str) -> dict[str, Any]:
    for topic in read_topics():
        if topic["topic_id"] == topic_id:
            return topic
    raise IssueNotFoundError(f"Topic '{topic_id}' was not found.")


def read_topic_emails(topic_id: str | None = None) -> list[dict[str, Any]]:
    emails = [_serialize_topic_email_record(record) for record in read_topic_emails_df().to_dict("records")]
    if topic_id is None:
        return emails
    return [email for email in emails if email["topic_id"] == topic_id]


def read_topic_emails_df() -> pd.DataFrame:
    ensure_sample_workbook()
    try:
        df = pd.read_excel(EXCEL_PATH, sheet_name=TOPIC_EMAILS_SHEET_NAME, dtype={"email_id": str, "topic_id": str})
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    for column in TOPIC_EMAIL_COLUMNS:
        if column not in df.columns:
            df[column] = None
    df = df[TOPIC_EMAIL_COLUMNS]
    for column in TOPIC_EMAIL_DATE_COLUMNS | {"added_date"}:
        df[column] = pd.to_datetime(df[column], errors="coerce")
    return df


def create_topic_email(topic_id: str, email: TopicEmailCreate) -> dict[str, Any]:
    get_topic(topic_id)
    ensure_sample_workbook()
    try:
        wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    ws, header_map = _get_required_sheet(wb, TOPIC_EMAILS_SHEET_NAME, TOPIC_EMAIL_COLUMNS)
    timestamp = datetime.now().replace(microsecond=0)
    email_id = _next_prefixed_id(ws, header_map["email_id"], "EML")
    new_row = ws.max_row + 1
    _backup_workbook()
    _copy_row_style(ws, new_row - 1, new_row)

    values = {
        "email_id": email_id,
        "topic_id": topic_id,
        "email_subject": email.email_subject,
        "email_from": email.email_from,
        "email_to": email.email_to,
        "email_cc": email.email_cc,
        "email_date": email.email_date,
        "email_account": email.email_account,
        "email_thread_id": email.email_thread_id,
        "email_message_id": email.email_message_id,
        "email_link": email.email_link,
        "tags": email.tags,
        "email_summary": email.email_summary,
        "added_date": timestamp,
        "note": email.note,
    }
    for column, value in values.items():
        ws.cell(row=new_row, column=header_map[column]).value = value
    _expand_tables(ws)
    try:
        wb.save(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc
    return get_topic_email(email_id)


def update_topic_email(email_id: str, update: TopicEmailUpdate) -> dict[str, Any]:
    ensure_sample_workbook()
    values = update.model_dump(exclude_unset=True)
    values = {key: value for key, value in values.items() if key in TOPIC_EMAIL_EDITABLE_COLUMNS}
    try:
        wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    ws, header_map = _get_required_sheet(wb, TOPIC_EMAILS_SHEET_NAME, TOPIC_EMAIL_COLUMNS)
    target_row = _find_row_by_id(ws, header_map["email_id"], email_id)
    if target_row is None:
        raise IssueNotFoundError(f"Email '{email_id}' was not found.")

    _backup_workbook()
    for column, value in values.items():
        ws.cell(row=target_row, column=header_map[column]).value = value
    try:
        wb.save(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc
    return get_topic_email(email_id)


def get_topic_email(email_id: str) -> dict[str, Any]:
    for email in read_topic_emails():
        if email["email_id"] == email_id:
            return email
    raise IssueNotFoundError(f"Email '{email_id}' was not found.")


def import_excel_files(file_paths: list[Path]) -> dict[str, Any]:
    ensure_sample_workbook()
    summary = {
        "files": 0,
        "topics_created": 0,
        "topics_updated": 0,
        "emails_created": 0,
        "emails_updated": 0,
        "skipped": 0,
    }

    try:
        target_wb = load_workbook(EXCEL_PATH)
    except (PermissionError, OSError) as exc:
        raise ExcelLockedError(_locked_message()) from exc

    topic_ws, topic_headers = _get_required_sheet(target_wb, TOPICS_SHEET_NAME, TOPIC_COLUMNS)
    email_ws, email_headers = _get_required_sheet(target_wb, TOPIC_EMAILS_SHEET_NAME, TOPIC_EMAIL_COLUMNS)
    timestamp = datetime.now().replace(microsecond=0)
    changed = False

    for file_path in file_paths:
        summary["files"] += 1
        try:
            import_wb = load_workbook(file_path, data_only=True)
        except Exception as exc:
            raise ExcelServiceError(f"Could not read import file '{Path(file_path).name}'.") from exc

        if TOPICS_SHEET_NAME in import_wb.sheetnames:
            changed = _import_topic_rows(import_wb[TOPICS_SHEET_NAME], topic_ws, topic_headers, timestamp, summary) or changed
        if TOPIC_EMAILS_SHEET_NAME in import_wb.sheetnames:
            changed = _import_topic_email_rows(import_wb[TOPIC_EMAILS_SHEET_NAME], email_ws, email_headers, topic_ws, topic_headers, timestamp, summary) or changed

    if changed:
        _backup_workbook()
        _expand_tables(topic_ws)
        _expand_tables(email_ws)
        try:
            target_wb.save(EXCEL_PATH)
        except (PermissionError, OSError) as exc:
            raise ExcelLockedError(_locked_message()) from exc

    return summary


def _import_topic_rows(import_ws: Any, target_ws: Any, target_headers: dict[str, int], timestamp: datetime, summary: dict[str, Any]) -> bool:
    import_headers = _header_map(import_ws)
    if "topic_title" not in import_headers:
        return False
    changed = False
    for row_index in range(2, import_ws.max_row + 1):
        row = _row_dict(import_ws, import_headers, TOPIC_COLUMNS, row_index)
        if not _has_import_values(row):
            continue
        topic_id = _clean_cell(row.get("topic_id"))
        topic_title = _clean_cell(row.get("topic_title"))
        if not topic_id and not topic_title:
            summary["skipped"] += 1
            continue
        if topic_id:
            target_row = _find_row_by_id(target_ws, target_headers["topic_id"], topic_id)
        else:
            target_row = None
        if target_row is None:
            topic_id = topic_id or _next_prefixed_id(target_ws, target_headers["topic_id"], "TOP")
            target_row = target_ws.max_row + 1
            _copy_row_style(target_ws, target_row - 1, target_row)
            target_ws.cell(row=target_row, column=target_headers["topic_id"]).value = topic_id
            target_ws.cell(row=target_row, column=target_headers["created_date"]).value = _coalesce(row.get("created_date"), timestamp.date())
            summary["topics_created"] += 1
        else:
            summary["topics_updated"] += 1

        for column in TOPIC_COLUMNS:
            if column in {"topic_id", "created_date", "last_update"}:
                continue
            if column not in import_headers:
                continue
            value = _normalize_import_value(column, row.get(column))
            if value is not None:
                target_ws.cell(row=target_row, column=target_headers[column]).value = value
        target_ws.cell(row=target_row, column=target_headers["last_update"]).value = timestamp
        changed = True
    return changed


def _import_topic_email_rows(
    import_ws: Any,
    target_ws: Any,
    target_headers: dict[str, int],
    topic_ws: Any,
    topic_headers: dict[str, int],
    timestamp: datetime,
    summary: dict[str, Any],
) -> bool:
    import_headers = _header_map(import_ws)
    if "topic_id" not in import_headers or "email_subject" not in import_headers:
        return False
    changed = False
    for row_index in range(2, import_ws.max_row + 1):
        row = _row_dict(import_ws, import_headers, TOPIC_EMAIL_COLUMNS, row_index)
        if not _has_import_values(row):
            continue
        topic_id = _clean_cell(row.get("topic_id"))
        email_id = _clean_cell(row.get("email_id"))
        email_subject = _clean_cell(row.get("email_subject"))
        if not topic_id or not email_subject or _find_row_by_id(topic_ws, topic_headers["topic_id"], topic_id) is None:
            summary["skipped"] += 1
            continue
        if email_id:
            target_row = _find_row_by_id(target_ws, target_headers["email_id"], email_id)
        else:
            target_row = None
        if target_row is None:
            email_id = email_id or _next_prefixed_id(target_ws, target_headers["email_id"], "EML")
            target_row = target_ws.max_row + 1
            _copy_row_style(target_ws, target_row - 1, target_row)
            target_ws.cell(row=target_row, column=target_headers["email_id"]).value = email_id
            target_ws.cell(row=target_row, column=target_headers["topic_id"]).value = topic_id
            target_ws.cell(row=target_row, column=target_headers["added_date"]).value = _coalesce(row.get("added_date"), timestamp)
            summary["emails_created"] += 1
        else:
            summary["emails_updated"] += 1

        for column in TOPIC_EMAIL_COLUMNS:
            if column in {"email_id", "topic_id", "added_date"}:
                continue
            if column not in import_headers:
                continue
            value = _normalize_import_value(column, row.get(column))
            if value is not None:
                target_ws.cell(row=target_row, column=target_headers[column]).value = value
        changed = True
    return changed


def _get_issues_sheet(wb: Any, ensure_optional: bool = False) -> tuple[Any, dict[str, int]]:
    if SHEET_NAME not in wb.sheetnames:
        raise ExcelServiceError(f"Sheet '{SHEET_NAME}' was not found in {EXCEL_PATH}.")

    ws = wb[SHEET_NAME]
    header_map = {
        str(cell.value).strip(): index
        for index, cell in enumerate(ws[1], start=1)
        if cell.value is not None
    }

    missing = [column for column in BASE_COLUMNS if column not in header_map]
    if missing:
        raise ExcelServiceError(f"Excel file is missing required columns: {', '.join(missing)}.")

    if ensure_optional:
        for column in OPTIONAL_COLUMNS:
            if column not in header_map:
                next_column = ws.max_column + 1
                cell = ws.cell(row=1, column=next_column)
                cell.value = column
                if ws.cell(row=1, column=1).has_style:
                    cell._style = copy(ws.cell(row=1, column=1)._style)
                header_map[column] = next_column
        _expand_tables(ws)

    return ws, header_map


def _get_required_sheet(wb: Any, sheet_name: str, columns: list[str]) -> tuple[Any, dict[str, int]]:
    if sheet_name not in wb.sheetnames:
        raise ExcelServiceError(f"Sheet '{sheet_name}' was not found in {EXCEL_PATH}.")
    ws = wb[sheet_name]
    _ensure_columns(ws, columns)
    header_map = {
        str(cell.value).strip(): index
        for index, cell in enumerate(ws[1], start=1)
        if cell.value is not None
    }
    missing = [column for column in columns if column not in header_map]
    if missing:
        raise ExcelServiceError(f"Sheet '{sheet_name}' is missing required columns: {', '.join(missing)}.")
    return ws, header_map


def _header_map(ws: Any) -> dict[str, int]:
    return {
        str(cell.value).strip(): index
        for index, cell in enumerate(ws[1], start=1)
        if cell.value is not None
    }


def _row_dict(ws: Any, header_map: dict[str, int], columns: list[str], row_index: int) -> dict[str, Any]:
    return {
        column: ws.cell(row=row_index, column=header_map[column]).value if column in header_map else None
        for column in columns
    }


def _has_import_values(row: dict[str, Any]) -> bool:
    return any(_clean_cell(value) for value in row.values())


def _clean_cell(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and math.isnan(value):
        return ""
    return str(value).strip()


def _normalize_import_value(column: str, value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, float) and math.isnan(value):
        return None
    if hasattr(value, "value"):
        value = value.value
    if column == "process_state":
        if isinstance(value, str):
            return value
        return _process_state_to_cell(value)
    return value


def _coalesce(value: Any, fallback: Any) -> Any:
    return value if _clean_cell(value) else fallback


def _next_issue_id(ws: Any, issue_column: int) -> str:
    highest = 0
    for row_index in range(2, ws.max_row + 1):
        value = ws.cell(row=row_index, column=issue_column).value
        if not value:
            continue
        text = str(value)
        if text.startswith("ISS-") and text[4:].isdigit():
            highest = max(highest, int(text[4:]))
    return f"ISS-{highest + 1:03d}"


def _next_prefixed_id(ws: Any, id_column: int, prefix: str) -> str:
    highest = 0
    marker = f"{prefix}-"
    for row_index in range(2, ws.max_row + 1):
        value = ws.cell(row=row_index, column=id_column).value
        if not value:
            continue
        text = str(value)
        if text.startswith(marker) and text[len(marker):].isdigit():
            highest = max(highest, int(text[len(marker):]))
    return f"{prefix}-{highest + 1:03d}"


def _find_row_by_id(ws: Any, id_column: int, item_id: str) -> int | None:
    for row_index in range(2, ws.max_row + 1):
        if str(ws.cell(row=row_index, column=id_column).value) == item_id:
            return row_index
    return None


def _copy_row_style(ws: Any, source_row: int, target_row: int) -> None:
    if source_row < 2:
        return
    for column in range(1, ws.max_column + 1):
        source = ws.cell(row=source_row, column=column)
        target = ws.cell(row=target_row, column=column)
        if source.has_style:
            target._style = copy(source._style)
        if source.number_format:
            target.number_format = source.number_format
        if source.alignment:
            target.alignment = copy(source.alignment)


def _expand_tables(ws: Any) -> None:
    for table in ws.tables.values():
        start, _end = table.ref.split(":")
        table.ref = f"{start}:{ws.cell(row=ws.max_row, column=ws.max_column).coordinate}"


def _backup_workbook() -> None:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    shutil.copy2(EXCEL_PATH, BACKUP_DIR / f"issues-{stamp}.xlsx")


def _serialize_record(record: dict[str, Any]) -> dict[str, Any]:
    serialized: dict[str, Any] = {}
    for key, value in record.items():
        serialized[key] = _serialize_value(key, value)
    return serialized


def _serialize_value(key: str, value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, float) and math.isnan(value):
        return None
    if key == "process_state":
        return _process_state_from_cell(value)
    if pd.isna(value):
        return None
    if key in DATE_COLUMNS:
        return pd.Timestamp(value).date().isoformat()
    if key == "last_update":
        return pd.Timestamp(value).to_pydatetime().replace(microsecond=0).isoformat()
    if key == "progress":
        return int(value)
    return value


def _serialize_topic_record(record: dict[str, Any]) -> dict[str, Any]:
    return {key: _serialize_topic_value(key, value) for key, value in record.items()}


def _serialize_topic_email_record(record: dict[str, Any]) -> dict[str, Any]:
    return {key: _serialize_topic_email_value(key, value) for key, value in record.items()}


def _serialize_topic_value(key: str, value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, float) and math.isnan(value):
        return None
    if key == "process_state":
        return _process_state_from_cell(value)
    if pd.isna(value):
        return None
    if key in TOPIC_DATE_COLUMNS:
        return pd.Timestamp(value).date().isoformat()
    if key == "last_update":
        return pd.Timestamp(value).to_pydatetime().replace(microsecond=0).isoformat()
    if key == "progress":
        return int(value)
    return value


def _serialize_topic_email_value(key: str, value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, float) and math.isnan(value):
        return None
    if pd.isna(value):
        return None
    if key in TOPIC_EMAIL_DATE_COLUMNS:
        return pd.Timestamp(value).date().isoformat()
    if key == "added_date":
        return pd.Timestamp(value).to_pydatetime().replace(microsecond=0).isoformat()
    return value


def _process_state_to_cell(value: Any) -> str | None:
    if value is None:
        return None
    return json.dumps([_model_to_dict(item) for item in value], ensure_ascii=False)


def _process_state_from_cell(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, float) and math.isnan(value):
        return None
    if isinstance(value, list):
        return value
    if pd.isna(value):
        return None
    try:
        parsed = json.loads(str(value))
    except json.JSONDecodeError:
        return None
    return parsed if isinstance(parsed, list) else None


def _model_to_dict(value: Any) -> dict[str, Any]:
    if hasattr(value, "model_dump"):
        return value.model_dump(mode="json")
    result = dict(value)
    for key, item in list(result.items()):
        if isinstance(item, datetime):
            result[key] = item.replace(microsecond=0).isoformat()
    return result


def _locked_message() -> str:
    return "Could not read or save the Excel file. Close issues.xlsx in Excel and try again."
