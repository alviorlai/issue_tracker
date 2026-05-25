export type Status = "Open" | "Pending" | "In Progress" | "Blocked" | "Closed";
export type Priority = "Low" | "Medium" | "High" | "Critical";

export interface Issue {
  issue_id: string;
  title: string | null;
  customer: string | null;
  project: string | null;
  category: string | null;
  status: Status | null;
  priority: Priority | null;
  owner: string | null;
  created_date: string | null;
  due_date: string | null;
  closed_date: string | null;
  progress: number | null;
  note: string | null;
  last_update: string | null;
  issue_type: string | null;
  process_state: ProcessStepState[] | null;
}

export interface ProcessStepState {
  id: string;
  done: boolean;
  completed_at?: string | null;
}

export interface WorkflowStep {
  id: string;
  title: string;
  description: string;
  required: boolean;
  owner_team: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  default_owner_team?: string | null;
  default_priority?: Priority | null;
  steps: WorkflowStep[];
}

export type WorkflowSummary = Omit<Workflow, "steps">;

export interface Dashboard {
  summary: {
    total: number;
    open: number;
    pending: number;
    in_progress: number;
    blocked: number;
    closed: number;
    overdue: number;
  };
  status_distribution: ChartItem[];
  priority_distribution: ChartItem[];
}

export interface TimelineData {
  overdue: Issue[];
  upcoming: Issue[];
}

export interface ChartItem {
  name: string;
  value: number;
  percent?: number;
}

export type IssueUpdate = Partial<
  Pick<Issue, "status" | "priority" | "owner" | "due_date" | "progress" | "note">
> & {
  process_state?: ProcessStepState[] | null;
};

export interface IssueCreate {
  title: string;
  customer?: string | null;
  project?: string | null;
  category?: string | null;
  status: Status;
  priority: Priority;
  owner?: string | null;
  due_date?: string | null;
  progress: number;
  note?: string | null;
  issue_type?: string | null;
  process_state?: ProcessStepState[] | null;
}

export interface Topic {
  topic_id: string;
  topic_title: string | null;
  topic_type: string | null;
  site_name: string | null;
  company: string | null;
  status: Status | null;
  priority: Priority | null;
  owner: string | null;
  tags: string | null;
  created_date: string | null;
  due_date: string | null;
  closed_date: string | null;
  progress: number | null;
  summary: string | null;
  latest_note: string | null;
  last_update: string | null;
  process_state: ProcessStepState[] | null;
}

export interface TopicCreate {
  topic_title: string;
  topic_type?: string | null;
  site_name?: string | null;
  company?: string | null;
  status: Status;
  priority: Priority;
  owner?: string | null;
  tags?: string | null;
  due_date?: string | null;
  progress: number;
  summary?: string | null;
  latest_note?: string | null;
  process_state?: ProcessStepState[] | null;
}

export type TopicUpdate = Partial<Omit<TopicCreate, "status" | "priority">> & {
  status?: Status | null;
  priority?: Priority | null;
};

export interface TopicEmail {
  email_id: string;
  topic_id: string;
  email_subject: string | null;
  email_from: string | null;
  email_to: string | null;
  email_cc: string | null;
  email_date: string | null;
  email_account: string | null;
  email_thread_id: string | null;
  email_message_id: string | null;
  email_link: string | null;
  tags: string | null;
  email_summary: string | null;
  added_date: string | null;
  note: string | null;
}

export interface TopicEmailCreate {
  email_subject: string;
  email_from?: string | null;
  email_to?: string | null;
  email_cc?: string | null;
  email_date?: string | null;
  email_account?: string | null;
  email_thread_id?: string | null;
  email_message_id?: string | null;
  email_link?: string | null;
  tags?: string | null;
  email_summary?: string | null;
  note?: string | null;
}

export type TopicEmailUpdate = Partial<TopicEmailCreate>;

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    try {
      const body = await response.json();
      message = body.detail ?? message;
    } catch {
      // Keep default message.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export function getIssues() {
  return request<Issue[]>("/api/issues");
}

export function getTopics() {
  return request<Topic[]>("/api/topics");
}

export function createTopic(topic: TopicCreate) {
  return request<Topic>("/api/topics", {
    method: "POST",
    body: JSON.stringify(topic),
  });
}

export function updateTopic(topicId: string, update: TopicUpdate) {
  return request<Topic>(`/api/topics/${encodeURIComponent(topicId)}`, {
    method: "PATCH",
    body: JSON.stringify(update),
  });
}

export function getTopicEmails(topicId: string) {
  return request<TopicEmail[]>(`/api/topics/${encodeURIComponent(topicId)}/emails`);
}

export function createTopicEmail(topicId: string, email: TopicEmailCreate) {
  return request<TopicEmail>(`/api/topics/${encodeURIComponent(topicId)}/emails`, {
    method: "POST",
    body: JSON.stringify(email),
  });
}

export function updateTopicEmail(emailId: string, update: TopicEmailUpdate) {
  return request<TopicEmail>(`/api/topic-emails/${encodeURIComponent(emailId)}`, {
    method: "PATCH",
    body: JSON.stringify(update),
  });
}

export interface ImportSummary {
  files: number;
  topics_created: number;
  topics_updated: number;
  emails_created: number;
  emails_updated: number;
  skipped: number;
}

export async function importExcelFiles(files: File[]) {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));
  const response = await fetch(`${API_BASE}/api/import/excel`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    let message = `Import failed with status ${response.status}.`;
    try {
      const body = await response.json();
      message = body.detail ?? message;
    } catch {
      // Keep default message.
    }
    throw new Error(message);
  }
  return response.json() as Promise<ImportSummary>;
}

export function getDashboard() {
  return request<Dashboard>("/api/dashboard");
}

export function getTimeline() {
  return request<TimelineData>("/api/timeline");
}

export function getWorkflows() {
  return request<WorkflowSummary[]>("/api/workflows");
}

export function getWorkflow(workflowId: string) {
  return request<Workflow>(`/api/workflows/${encodeURIComponent(workflowId)}`);
}

export function updateWorkflowSteps(workflowId: string, steps: WorkflowStep[]) {
  return request<Workflow>(`/api/workflows/${encodeURIComponent(workflowId)}/steps`, {
    method: "PATCH",
    body: JSON.stringify({ steps }),
  });
}

export function updateIssue(issueId: string, update: IssueUpdate) {
  return request<Issue>(`/api/issues/${encodeURIComponent(issueId)}`, {
    method: "PATCH",
    body: JSON.stringify(update),
  });
}

export function createIssue(issue: IssueCreate) {
  return request<Issue>("/api/issues", {
    method: "POST",
    body: JSON.stringify(issue),
  });
}

export function exportUrl() {
  return `${API_BASE}/api/export`;
}
