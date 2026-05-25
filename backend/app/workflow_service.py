from pathlib import Path
from typing import Any

import yaml


WORKFLOW_DIR = Path(__file__).resolve().parents[2] / "src" / "workflows"


class WorkflowNotFoundError(Exception):
    pass


def list_workflows() -> list[dict[str, Any]]:
    WORKFLOW_DIR.mkdir(parents=True, exist_ok=True)
    workflows = []
    for path in sorted(WORKFLOW_DIR.glob("*.yml")):
        workflow = _read_workflow(path)
        workflows.append(
            {
                "id": workflow.get("id") or path.stem,
                "name": workflow.get("name") or path.stem,
                "description": workflow.get("description"),
                "default_owner_team": workflow.get("default_owner_team"),
                "default_priority": workflow.get("default_priority"),
            }
        )
    return workflows


def get_workflow(workflow_id: str) -> dict[str, Any]:
    path = WORKFLOW_DIR / f"{workflow_id}.yml"
    if not path.exists():
        raise WorkflowNotFoundError(f"Workflow '{workflow_id}' was not found.")
    return _read_workflow(path)


def update_workflow_steps(workflow_id: str, steps: list[dict[str, Any]]) -> dict[str, Any]:
    path = WORKFLOW_DIR / f"{workflow_id}.yml"
    if not path.exists():
        raise WorkflowNotFoundError(f"Workflow '{workflow_id}' was not found.")
    if not steps:
        raise ValueError("Workflow must contain at least one step.")

    workflow = _read_workflow(path)
    workflow["steps"] = [_normalize_step(step) for step in steps]
    with path.open("w", encoding="utf-8") as file:
        yaml.safe_dump(workflow, file, sort_keys=False, allow_unicode=True)
    return workflow


def _read_workflow(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as file:
        data = yaml.safe_load(file) or {}
    if not isinstance(data, dict):
        raise ValueError(f"Workflow file '{path.name}' must contain a YAML object.")
    return data


def _normalize_step(step: dict[str, Any]) -> dict[str, Any]:
    required_keys = ["id", "title", "description", "required", "owner_team"]
    missing = [key for key in required_keys if key not in step]
    if missing:
        raise ValueError(f"Workflow step is missing required fields: {', '.join(missing)}.")
    return {
        "id": str(step["id"]),
        "title": str(step["title"]),
        "description": str(step["description"]),
        "required": bool(step["required"]),
        "owner_team": str(step["owner_team"]),
    }
