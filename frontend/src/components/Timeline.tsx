import { Issue } from "../api";
import { cn } from "../lib/utils";
import { formatDate, isOverdue } from "../lib/issueUtils";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { IssueStatusBadge, PriorityBadge } from "./ui/badge";

interface Props {
  issues: Issue[];
  onSelectIssue: (issue: Issue) => void;
}

const groups = ["Overdue", "Today", "This week", "Next week", "Later"] as const;
type GroupName = (typeof groups)[number];

function Timeline({ issues, onSelectIssue }: Props) {
  const grouped = groupIssues(issues);

  return (
    <div className="grid gap-4">
      {groups.map((group) => (
        <Card key={group}>
          <CardHeader>
            <CardTitle>{group}</CardTitle>
            <span className="text-xs text-muted-foreground">{grouped[group].length}</span>
          </CardHeader>
          <CardContent className="grid gap-2">
            {grouped[group].length === 0 && <p className="text-sm text-muted-foreground">No issues</p>}
            {grouped[group].map((issue) => (
              <button
                key={issue.issue_id}
                className={cn(
                  "grid gap-2 rounded-md border bg-background p-3 text-left shadow-sm transition-colors hover:bg-muted",
                  group === "Overdue" && "border-red-200 bg-red-50/60",
                )}
                onClick={() => onSelectIssue(issue)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{issue.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {issue.issue_id} · {issue.customer ?? "No customer"}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-muted-foreground">{formatDate(issue.due_date)}</time>
                </div>
                <div className="flex flex-wrap gap-2">
                  <IssueStatusBadge issue={issue} />
                  <PriorityBadge priority={issue.priority} />
                  <span className="text-xs text-muted-foreground">{issue.owner ?? "Unassigned"}</span>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function groupIssues(issues: Issue[]) {
  const result: Record<GroupName, Issue[]> = {
    Overdue: [],
    Today: [],
    "This week": [],
    "Next week": [],
    Later: [],
  };

  const today = startOfDay(new Date());
  const endThisWeek = addDays(today, 7);
  const endNextWeek = addDays(today, 14);

  issues
    .filter((issue) => issue.due_date)
    .sort((a, b) => new Date(a.due_date ?? "").getTime() - new Date(b.due_date ?? "").getTime())
    .forEach((issue) => {
      const due = startOfDay(new Date(`${issue.due_date}T00:00:00`));
      if (isOverdue(issue)) result.Overdue.push(issue);
      else if (due.getTime() === today.getTime()) result.Today.push(issue);
      else if (due < endThisWeek) result["This week"].push(issue);
      else if (due < endNextWeek) result["Next week"].push(issue);
      else result.Later.push(issue);
    });

  return result;
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export default Timeline;
