import { Issue, Priority, Status } from "../api";

export const statuses: Status[] = ["Open", "Pending", "In Progress", "Blocked", "Closed"];
export type DisplayStatus = "Delay" | Status;
export const displayStatuses: DisplayStatus[] = ["Delay", "Open", "Pending", "In Progress", "Blocked", "Closed"];
export const priorities: Priority[] = ["Critical", "High", "Medium", "Low"];
export const boardStatuses: DisplayStatus[] = ["Delay", "Open", "Pending", "In Progress", "Blocked", "Closed"];
export const dueDateOptions: Array<{ value: DueDateFilter; label: string }> = [
  { value: "all", label: "All due dates" },
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Today" },
  { value: "this_week", label: "This week" },
  { value: "later", label: "Later" },
];

export type SortKey = "due_date" | "priority" | "status" | "last_update";
export type DueDateFilter = "all" | "overdue" | "today" | "this_week" | "later";

export interface Filters {
  status: DisplayStatus | "";
  priority: Priority | "";
  owner: string;
  customer: string;
  project: string;
  dueDate: DueDateFilter;
}

export const emptyFilters: Filters = {
  status: "",
  priority: "",
  owner: "",
  customer: "",
  project: "",
  dueDate: "all",
};

const priorityRank: Record<Priority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const statusRank: Record<Status, number> = {
  Blocked: 0,
  Open: 1,
  Pending: 2,
  "In Progress": 3,
  Closed: 4,
};

export function filterIssues(issues: Issue[], search: string, filters: Filters) {
  const needle = search.trim().toLowerCase();

  return issues.filter((issue) => {
    const matchesSearch =
      !needle ||
      [issue.title, issue.customer, issue.project, issue.owner]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);

    return (
      matchesSearch &&
      (!filters.status || getDisplayStatus(issue) === filters.status) &&
      (!filters.priority || issue.priority === filters.priority) &&
      (!filters.owner || issue.owner === filters.owner) &&
      (!filters.customer || issue.customer === filters.customer) &&
      (!filters.project || issue.project === filters.project) &&
      matchesDueDate(issue, filters.dueDate)
    );
  });
}

export function getIssueSummary(issues: Issue[]) {
  return {
    total: issues.length,
    open: issues.filter((issue) => issue.status === "Open").length,
    pending: issues.filter((issue) => issue.status === "Pending").length,
    in_progress: issues.filter((issue) => issue.status === "In Progress").length,
    blocked: issues.filter((issue) => issue.status === "Blocked").length,
    closed: issues.filter((issue) => issue.status === "Closed").length,
    overdue: issues.filter(isOverdue).length,
  };
}

export function getDistribution<T extends string>(items: Issue[], values: T[], key: "status" | "priority") {
  return values.map((value) => ({
    name: value,
    value: items.filter((issue) => issue[key] === value).length,
  }));
}

export function getStatusDistribution(items: Issue[]) {
  const total = items.length;
  return displayStatuses.map((status) => {
    const value = items.filter((issue) => getDisplayStatus(issue) === status).length;
    return {
      name: status,
      value,
      percent: total === 0 ? 0 : Math.round((value / total) * 100),
    };
  });
}

export function sortIssues(issues: Issue[], sortKey: SortKey) {
  return [...issues].sort((a, b) => {
    if (sortKey === "priority") {
      return rankPriority(a.priority) - rankPriority(b.priority);
    }
    if (sortKey === "status") {
      return rankStatus(a.status) - rankStatus(b.status);
    }
    return dateValue(a[sortKey]) - dateValue(b[sortKey]);
  });
}

export function uniqueValues(values: Array<string | null>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort();
}

export function formatDate(value: string | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat(undefined, options ?? { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(`${value.slice(0, 10)}T00:00:00`),
  );
}

export function isOverdue(issue: Issue) {
  if (!issue.due_date || issue.status === "Closed") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${issue.due_date}T00:00:00`) < today;
}

export function getDisplayStatus(issue: Issue): DisplayStatus {
  return isOverdue(issue) ? "Delay" : issue.status ?? "Open";
}

export function matchesDueDate(issue: Issue, filter: DueDateFilter) {
  if (filter === "all") return true;
  if (!issue.due_date) return false;

  const due = startOfDay(new Date(`${issue.due_date}T00:00:00`));
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const nextWeek = addDays(today, 7);

  if (filter === "overdue") return isOverdue(issue);
  if (filter === "today") return due.getTime() === today.getTime();
  if (filter === "this_week") return due >= tomorrow && due < nextWeek;
  return due >= nextWeek;
}

export function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function rankPriority(priority: Priority | null) {
  return priority ? priorityRank[priority] : 99;
}

function rankStatus(status: Status | null) {
  return status ? statusRank[status] : 99;
}

function dateValue(value: string | null) {
  if (!value) return Number.MAX_SAFE_INTEGER;
  return new Date(value).getTime();
}
