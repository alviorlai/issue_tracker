import tempfile
import unittest
from datetime import datetime
from pathlib import Path

from openpyxl import Workbook

from app import excel_service
from app.models import ProcessStepState, TopicCreate, TopicEmailCreate, TopicUpdate


class TopicExcelServiceTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = tempfile.TemporaryDirectory()
        root = Path(self.tmpdir.name)
        excel_service.DATA_DIR = root / "data"
        excel_service.BACKUP_DIR = root / "backups"
        excel_service.EXCEL_PATH = excel_service.DATA_DIR / "topics.xlsx"

    def tearDown(self) -> None:
        self.tmpdir.cleanup()

    def test_creates_topic_updates_process_timestamp_and_links_email(self) -> None:
        topic = excel_service.create_topic(
            TopicCreate(
                topic_title="Contract review for Site A",
                topic_type="contract",
                site_name="Site A",
                company="Northwind",
                owner="Ivan",
                tags="legal, urgent",
                process_state=[ProcessStepState(id="receive_request")],
            )
        )

        completed_at = datetime(2026, 5, 22, 14, 30)
        updated = excel_service.update_topic(
            topic["topic_id"],
            TopicUpdate(
                process_state=[
                    ProcessStepState(id="receive_request", done=True, completed_at=completed_at),
                ]
            ),
        )
        email = excel_service.create_topic_email(
            topic["topic_id"],
            TopicEmailCreate(
                email_subject="RE: Contract review for Site A",
                email_from="customer@example.com",
                email_date="2026-05-22",
                tags="legal",
                email_summary="Customer sent updated contract terms.",
            ),
        )

        self.assertEqual(topic["topic_id"], "TOP-004")
        self.assertEqual(updated["process_state"][0]["completed_at"], "2026-05-22T14:30:00")
        self.assertEqual(email["topic_id"], topic["topic_id"])
        self.assertEqual(excel_service.read_topic_emails(topic["topic_id"])[0]["email_id"], "EML-004")

    def test_imports_multiple_excel_files_with_updates_and_new_rows(self) -> None:
        excel_service.ensure_sample_workbook()
        first_file = Path(self.tmpdir.name) / "topic-import-1.xlsx"
        second_file = Path(self.tmpdir.name) / "topic-import-2.xlsx"

        wb = Workbook()
        ws = wb.active
        ws.title = excel_service.TOPICS_SHEET_NAME
        ws.append(excel_service.TOPIC_COLUMNS)
        ws.append([
            "TOP-001",
            "Updated contract review title",
            "contract",
            "Site A",
            "Northwind",
            "In Progress",
            "High",
            "Ivan",
            "legal, imported",
            "2026-05-20",
            "2026-05-30",
            None,
            55,
            "Updated from import.",
            "Imported latest note.",
            None,
            None,
        ])
        ws.append([
            None,
            "Imported order question",
            "order",
            "Site Z",
            "Globex",
            "Open",
            "Medium",
            "Lee",
            "imported, order",
            None,
            "2026-06-10",
            None,
            0,
            "New imported topic.",
            None,
            None,
            None,
        ])
        wb.save(first_file)

        wb = Workbook()
        ws = wb.active
        ws.title = excel_service.TOPIC_EMAILS_SHEET_NAME
        ws.append(excel_service.TOPIC_EMAIL_COLUMNS)
        ws.append([
            "EML-001",
            "TOP-001",
            "Updated imported email subject",
            "customer@example.com",
            "service@example.com",
            None,
            "2026-05-24",
            "company",
            None,
            None,
            None,
            "legal, imported",
            "Updated email summary.",
            None,
            None,
        ])
        ws.append([
            None,
            "TOP-001",
            "New related imported email",
            "legal@example.com",
            "service@example.com",
            None,
            "2026-05-24",
            "company",
            None,
            None,
            None,
            "legal",
            "New linked email from import.",
            None,
            None,
        ])
        wb.save(second_file)

        result = excel_service.import_excel_files([first_file, second_file])
        topics = excel_service.read_topics()
        emails = excel_service.read_topic_emails("TOP-001")

        self.assertEqual(result["files"], 2)
        self.assertEqual(result["topics_created"], 1)
        self.assertEqual(result["topics_updated"], 1)
        self.assertEqual(result["emails_created"], 1)
        self.assertEqual(result["emails_updated"], 1)
        self.assertEqual(excel_service.get_topic("TOP-001")["topic_title"], "Updated contract review title")
        self.assertTrue(any(topic["topic_id"] == "TOP-004" for topic in topics))
        self.assertTrue(any(email["email_id"] == "EML-004" for email in emails))


if __name__ == "__main__":
    unittest.main()
