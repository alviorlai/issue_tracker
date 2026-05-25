# Email Topic Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an Excel-backed email topic tracker website with linked emails, tags, workflow checklists with completion timestamps, and a dashboard UI inspired by the Agritech monitoring dashboard reference.

**Architecture:** Keep the existing FastAPI + React/Vite app. Replace the issue-centered workbook model with a topic-centered workbook containing `Topics` and `TopicEmails` sheets, while preserving the existing Excel backup and workflow YAML patterns. Redesign the frontend around an operations dashboard: left navigation, analytics cards, topic table, tag filters, and a right-side topic detail panel with process and linked email controls.

**Tech Stack:** FastAPI, Pydantic, pandas, openpyxl, React, TypeScript, Vite, Tailwind CSS, lucide-react, Recharts, Excel `.xlsx`.

---

### Task 1: Backend Topic Models

**Files:**
- Modify: `backend/app/models.py`

- [ ] **Step 1: Extend process state**

Add `completed_at` to `ProcessStepState`:

```python
class ProcessStepState(BaseModel):
    id: str
    done: bool = False
    completed_at: Optional[datetime] = None
```

- [ ] **Step 2: Add topic models**

Add `Topic`, `TopicCreate`, `TopicUpdate`, `TopicEmail`, `TopicEmailCreate`, and `TopicEmailUpdate` models using the spec column names. Keep existing issue models until the API is migrated.

- [ ] **Step 3: Validate locally**

Run: `cd backend && python -m compileall app`

Expected: command exits successfully.

### Task 2: Excel Service Sheets

**Files:**
- Modify: `backend/app/excel_service.py`

- [ ] **Step 1: Add sheet constants**

Add `TOPICS_SHEET_NAME = "Topics"` and `TOPIC_EMAILS_SHEET_NAME = "TopicEmails"` plus `TOPIC_COLUMNS` and `TOPIC_EMAIL_COLUMNS` matching the spec.

- [ ] **Step 2: Update workbook creation**

Create both sheets when the workbook is missing. Seed representative topic and linked-email rows so the redesigned UI has realistic content.

- [ ] **Step 3: Add topic read/write helpers**

Implement:

```python
def read_topics() -> list[dict[str, Any]]:
    return serialize_topics_df(read_topics_df())

def create_topic(topic: TopicCreate) -> dict[str, Any]:
    ensure_sample_workbook()
    wb = load_workbook(EXCEL_PATH)
    ws, header_map = _get_sheet(wb, TOPICS_SHEET_NAME, TOPIC_COLUMNS)
    topic_id = _next_prefixed_id(ws, header_map["topic_id"], "TOP")
    timestamp = datetime.now().replace(microsecond=0)
    _backup_workbook()
    # Write all TOPIC_COLUMNS, save, then return get_topic(topic_id).

def update_topic(topic_id: str, update: TopicUpdate) -> dict[str, Any]:
    ensure_sample_workbook()
    wb = load_workbook(EXCEL_PATH)
    ws, header_map = _get_sheet(wb, TOPICS_SHEET_NAME, TOPIC_COLUMNS)
    # Find topic_id, update editable cells, set last_update, save, return get_topic(topic_id).

def read_topic_emails(topic_id: str | None = None) -> list[dict[str, Any]]:
    emails = serialize_topic_emails_df(read_topic_emails_df())
    return [email for email in emails if email["topic_id"] == topic_id] if topic_id else emails

def create_topic_email(topic_id: str, email: TopicEmailCreate) -> dict[str, Any]:
    ensure_sample_workbook()
    # Validate topic_id exists, append an EML-prefixed row, save, return get_topic_email(email_id).

def update_topic_email(email_id: str, update: TopicEmailUpdate) -> dict[str, Any]:
    ensure_sample_workbook()
    # Find email_id, update editable cells, save, return get_topic_email(email_id).
```

- [ ] **Step 4: Preserve timestamp behavior**

When saving `process_state`, keep incoming `completed_at` values. Timestamp transitions from incomplete to complete in the frontend before save.

- [ ] **Step 5: Validate locally**

Run: `cd backend && python -m compileall app`

Expected: command exits successfully.

### Task 3: Topic API Endpoints

**Files:**
- Modify: `backend/app/main.py`

- [ ] **Step 1: Add topic endpoints**

Expose:

```python
@app.get("/api/topics")
@app.post("/api/topics")
@app.patch("/api/topics/{topic_id}")
@app.get("/api/topics/{topic_id}/emails")
@app.post("/api/topics/{topic_id}/emails")
@app.patch("/api/topic-emails/{email_id}")
```

- [ ] **Step 2: Keep export endpoint**

Keep `GET /api/export` returning the workbook.

- [ ] **Step 3: Validate import**

Run: `cd backend && python -c "from app.main import app; print(app.title)"`

Expected: prints app title without traceback.

### Task 4: Frontend API Types

**Files:**
- Modify: `frontend/src/api.ts`

- [ ] **Step 1: Add topic types**

Define `Topic`, `TopicCreate`, `TopicUpdate`, `TopicEmail`, `TopicEmailCreate`, and `TopicEmailUpdate`.

- [ ] **Step 2: Add topic API functions**

Add:

```ts
export function getTopics() {
  return request<Topic[]>("/api/topics");
}

export function createTopic(topic: TopicCreate) {
  return request<Topic>("/api/topics", { method: "POST", body: JSON.stringify(topic) });
}

export function updateTopic(topicId: string, update: TopicUpdate) {
  return request<Topic>(`/api/topics/${encodeURIComponent(topicId)}`, { method: "PATCH", body: JSON.stringify(update) });
}

export function getTopicEmails(topicId: string) {
  return request<TopicEmail[]>(`/api/topics/${encodeURIComponent(topicId)}/emails`);
}

export function createTopicEmail(topicId: string, email: TopicEmailCreate) {
  return request<TopicEmail>(`/api/topics/${encodeURIComponent(topicId)}/emails`, { method: "POST", body: JSON.stringify(email) });
}

export function updateTopicEmail(emailId: string, update: TopicEmailUpdate) {
  return request<TopicEmail>(`/api/topic-emails/${encodeURIComponent(emailId)}`, { method: "PATCH", body: JSON.stringify(update) });
}
```

- [ ] **Step 3: Typecheck**

Run: `cd frontend && npm run build`

Expected: build succeeds after Tasks 5-7 are complete. If run at this checkpoint, failures must be limited to missing imports for files named in Tasks 5-7.

### Task 5: Frontend Topic Utilities

**Files:**
- Create: `frontend/src/lib/topicUtils.ts`

- [ ] **Step 1: Add constants and helpers**

Implement statuses, priorities, tag parsing, date formatting, topic summary, filtering, sorting, and process completion percentage helpers.

- [ ] **Step 2: Build**

Run: `cd frontend && npm run build`

Expected: build succeeds after Tasks 6-7 import this file.

### Task 6: Dashboard UI Components

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/styles.css`

- [ ] **Step 1: Replace issue UI with topic UI**

Use topic-oriented state, fetch topics, compute dashboard summaries, and render left navigation, top metrics, chart/table regions, and action buttons.

- [ ] **Step 2: Apply visual direction**

Use the reference-inspired palette: near-black, deep green, action green, pale green, olive, muted grays, and light surfaces. Keep the UI dense, calm, and operational.

- [ ] **Step 3: Build**

Run: `cd frontend && npm run build`

Expected: build succeeds after dependent components are updated.

### Task 7: Topic Detail and Add Panels

**Files:**
- Create: `frontend/src/components/TopicDetailPanel.tsx`
- Create: `frontend/src/components/AddTopicPanel.tsx`
- Create: `frontend/src/components/TopicTable.tsx`
- Create: `frontend/src/components/TopicCharts.tsx`

- [ ] **Step 1: Add topic table**

Render searchable/filterable topics with title, type, site, company, status, priority, owner, tags, due date, and process completion.

- [ ] **Step 2: Add topic creation**

Allow creating topic fields and selecting a workflow. Initialize process state from workflow steps with `done: false` and `completed_at: null`.

- [ ] **Step 3: Add topic detail**

Render editable status fields, workflow checklist, completion timestamps, and linked email records.

- [ ] **Step 4: Add linked email creation**

Allow manual entry of subject, sender, recipients, date, account, link, tags, summary, and note.

- [ ] **Step 5: Build**

Run: `cd frontend && npm run build`

Expected: build succeeds.

### Task 8: Workflow Templates

**Files:**
- Create or modify files under `src/workflows/`

- [ ] **Step 1: Add initial topic workflows**

Create workflow YAML files for project development, business development, questions, issues, RMA, order, and internal process. Keep `contract.yml`.

- [ ] **Step 2: Validate backend reads workflows**

Run backend and call `GET /api/workflows`.

Expected: all workflow ids appear.

### Task 9: Verification

**Files:**
- No new files required

- [ ] **Step 1: Backend smoke test**

Run: `cd backend && python -m compileall app`

Expected: success.

- [ ] **Step 2: Frontend build**

Run: `cd frontend && npm run build`

Expected: success.

- [ ] **Step 3: Start app**

Run backend with `.venv/bin/uvicorn app.main:app --reload` and frontend with `npm run dev`.

Expected: backend on `http://127.0.0.1:8000`, frontend on `http://127.0.0.1:5173`.

- [ ] **Step 4: Browser check**

Open the frontend and verify:

- Dashboard loads.
- Topic table has rows.
- Add topic panel opens.
- Topic detail panel opens.
- Workflow checklist displays.
- Linked email section displays.
