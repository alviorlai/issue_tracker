import tempfile
import unittest
from pathlib import Path

from app import workflow_service


class WorkflowServiceTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = tempfile.TemporaryDirectory()
        self.workflow_dir = Path(self.tmpdir.name)
        workflow_service.WORKFLOW_DIR = self.workflow_dir
        (self.workflow_dir / "sample.yml").write_text(
            "\n".join(
                [
                    "id: sample",
                    "name: Sample Workflow",
                    "description: Sample workflow for reorder tests.",
                    "default_owner_team: Service",
                    "default_priority: Medium",
                    "steps:",
                    "  - id: first",
                    "    title: First",
                    "    description: First step.",
                    "    required: true",
                    "    owner_team: Service",
                    "  - id: second",
                    "    title: Second",
                    "    description: Second step.",
                    "    required: false",
                    "    owner_team: Sales",
                ]
            ),
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.tmpdir.cleanup()

    def test_update_workflow_steps_persists_reordered_steps(self) -> None:
        updated = workflow_service.update_workflow_steps(
            "sample",
            [
                {
                    "id": "second",
                    "title": "Second",
                    "description": "Second step.",
                    "required": False,
                    "owner_team": "Sales",
                },
                {
                    "id": "first",
                    "title": "First",
                    "description": "First step.",
                    "required": True,
                    "owner_team": "Service",
                },
            ],
        )

        self.assertEqual([step["id"] for step in updated["steps"]], ["second", "first"])
        reloaded = workflow_service.get_workflow("sample")
        self.assertEqual([step["id"] for step in reloaded["steps"]], ["second", "first"])


if __name__ == "__main__":
    unittest.main()
