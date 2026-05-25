import { Priority, Status, Topic } from "../api";

export const statuses: Status[] = ["Open", "Pending", "In Progress", "Blocked", "Closed"];
export const priorities: Priority[] = ["Low", "Medium", "High", "Critical"];

export interface TopicFilters {
  status: string;
  topicType: string;
  owner: string;
  tags: string[];
}

export const emptyTopicFilters: TopicFilters = {
  status: "",
  topicType: "",
  owner: "",
  tags: [],
};

export function splitTags(value?: string | null) {
  return (value ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function formatDate(value?: string | null) {
  if (!value) return "None";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function formatDateTime(value?: string | null) {
  if (!value) return "Not completed";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function processPercent(topic: Topic) {
  const steps = topic.process_state ?? [];
  if (steps.length === 0) return 0;
  return Math.round((steps.filter((step) => step.done).length / steps.length) * 100);
}

export function isOverdue(topic: Topic) {
  if (!topic.due_date || topic.status === "Closed") return false;
  const due = new Date(`${topic.due_date}T23:59:59`);
  return due.getTime() < Date.now();
}

export function filterTopics(topics: Topic[], search: string, filters: TopicFilters) {
  const needle = search.trim().toLowerCase();
  return topics.filter((topic) => {
    const haystack = [
      topic.topic_id,
      topic.topic_title,
      topic.topic_type,
      topic.site_name,
      topic.company,
      topic.owner,
      topic.tags,
      topic.summary,
      topic.latest_note,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (needle && !haystack.includes(needle)) return false;
    if (filters.status && topic.status !== filters.status) return false;
    if (filters.topicType && topic.topic_type !== filters.topicType) return false;
    if (filters.owner && topic.owner !== filters.owner) return false;
    if (filters.tags.length > 0) {
      const topicTags = splitTags(topic.tags);
      if (!filters.tags.every((tag) => topicTags.includes(tag))) return false;
    }
    return true;
  });
}

export function topicSummary(topics: Topic[]) {
  return {
    total: topics.length,
    open: topics.filter((topic) => topic.status !== "Closed").length,
    overdue: topics.filter(isOverdue).length,
    blocked: topics.filter((topic) => topic.status === "Blocked").length,
    dueSoon: topics.filter((topic) => {
      if (!topic.due_date || topic.status === "Closed") return false;
      const due = new Date(`${topic.due_date}T12:00:00`);
      const days = (due.getTime() - Date.now()) / 86400000;
      return days >= 0 && days <= 7;
    }).length,
    waitingCustomer: topics.filter((topic) => splitTags(topic.tags).includes("waiting-customer")).length,
  };
}

export function uniqueValues(topics: Topic[], key: keyof Topic) {
  return Array.from(new Set(topics.map((topic) => topic[key]).filter(Boolean) as string[])).sort();
}

export function uniqueTags(topics: Topic[]) {
  return Array.from(new Set(topics.flatMap((topic) => splitTags(topic.tags)))).sort();
}

export function distribution(topics: Topic[], key: keyof Topic) {
  const counts = new Map<string, number>();
  topics.forEach((topic) => {
    const value = String(topic[key] || "None");
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });
  return Array.from(counts, ([name, value]) => ({ name, value }));
}
