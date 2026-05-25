# Excel Issue Dashboard

A lightweight internal dashboard that reads issue data from `backend/data/issues.xlsx`, shows summary charts, table/timeline/board views, and writes simple edits back to Excel.

## Requirements

- macOS
- Python 3.11+
- Node.js 20+

## Backend Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`.

If `backend/data/issues.xlsx` is missing, the backend creates a sample workbook on startup.

## Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The website runs at `http://localhost:5173`.

## Frontend

- React + Vite + TypeScript
- Tailwind CSS
- Local shadcn/ui-style components
- lucide-react icons
- Recharts charts

Views:

- Dashboard: summary cards, status chart, priority chart, upcoming due dates
- Table: database-style issue table with search, filters, and sorting
- Timeline: issues grouped by overdue, today, this week, next week, and later
- Board: issues grouped by status, without drag-and-drop

Click a table row, timeline item, or board card to open the right-side issue detail panel.

## Excel File

Expected file:

```text
backend/data/issues.xlsx
```

Expected sheet:

```text
Issues
```

Required columns:

```text
issue_id
title
customer
project
category
status
priority
owner
created_date
due_date
closed_date
progress
note
last_update
```

Optional workflow columns are added automatically when workflow state is saved:

```text
issue_type
process_state
```

## API

- `GET /api/issues`
- `POST /api/issues`
- `GET /api/dashboard`
- `GET /api/timeline`
- `GET /api/workflows`
- `GET /api/workflows/{workflow_id}`
- `PATCH /api/issues/{issue_id}`
- `GET /api/export`

Create fields:

- `title`
- `customer`
- `project`
- `category`
- `status`
- `priority`
- `owner`
- `due_date`
- `progress`
- `note`

The backend generates `issue_id`, `created_date`, and `last_update` when creating a new issue.

Editable fields:

- `status`
- `priority`
- `owner`
- `due_date`
- `progress`
- `note`

Valid statuses:

- `Open`
- `Pending`
- `In Progress`
- `Blocked`
- `Closed`

The backend updates `last_update` automatically and creates timestamped backups in `backend/backups` before saving.

## Important rules

- Do not hardcode workflow steps inside React components.
- All process templates must live under `src/workflows/`.
- Each issue type should map to one workflow file.
- When adding a new issue type, create or update the corresponding workflow YAML file.
- The app should allow users to check/uncheck each process step.
- The issue data is stored in Excel for now.
- Preserve backward compatibility with existing Excel columns.

## UI behavior

When user creates a new issue:

1. User selects issue type.
2. App loads the matching workflow template.
3. App displays process steps as checkboxes.
4. User can mark steps as done.
5. Saved issue stores both the selected type and the current completion state of every process step.
