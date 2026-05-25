from __future__ import annotations

from datetime import date
from typing import Any

import pandas as pd

from .excel_service import read_issues_df, serialize_issues_df


STATUSES = ["Delay", "Open", "Pending", "In Progress", "Blocked", "Closed"]
PRIORITIES = ["Critical", "High", "Medium", "Low"]


def get_dashboard() -> dict[str, Any]:
    df = read_issues_df()
    today = pd.Timestamp(date.today())
    open_mask = df["status"].fillna("") != "Closed"
    overdue_mask = open_mask & df["due_date"].notna() & (df["due_date"] < today)

    display_status = df.apply(_display_status, axis=1)
    status_counts = display_status.value_counts(dropna=True).to_dict()
    priority_counts = df["priority"].value_counts(dropna=True).to_dict()
    total = int(len(df))

    return {
        "summary": {
            "total": int(len(df)),
            "open": int((df["status"] == "Open").sum()),
            "pending": int((df["status"] == "Pending").sum()),
            "in_progress": int((df["status"] == "In Progress").sum()),
            "blocked": int((df["status"] == "Blocked").sum()),
            "closed": int((df["status"] == "Closed").sum()),
            "overdue": int(overdue_mask.sum()),
        },
        "status_distribution": [
            _chart_item(status, int(status_counts.get(status, 0)), total)
            for status in STATUSES
        ],
        "priority_distribution": [
            _chart_item(priority, int(priority_counts.get(priority, 0)), total)
            for priority in PRIORITIES
        ],
    }


def get_timeline() -> dict[str, Any]:
    df = read_issues_df()
    today = pd.Timestamp(date.today())
    active = df[df["status"].fillna("") != "Closed"].copy()
    active = active[active["due_date"].notna()]

    overdue = active[active["due_date"] < today].sort_values("due_date")
    upcoming = active[active["due_date"] >= today].sort_values("due_date")

    return {
        "overdue": _serialize_df(overdue),
        "upcoming": _serialize_df(upcoming),
    }


def _serialize_df(df: pd.DataFrame) -> list[dict[str, Any]]:
    if df.empty:
        return []

    return serialize_issues_df(df)


def _display_status(row: pd.Series) -> str:
    if row.get("status") != "Closed" and pd.notna(row.get("due_date")):
        today = pd.Timestamp(date.today())
        if row["due_date"] < today:
            return "Delay"
    return row.get("status") or "Open"


def _chart_item(name: str, value: int, total: int) -> dict[str, Any]:
    return {
        "name": name,
        "value": value,
        "percent": 0 if total == 0 else round((value / total) * 100),
    }
