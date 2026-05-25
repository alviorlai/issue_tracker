import { Issue } from "../api";
import { boardStatuses, formatDate, getDisplayStatus } from "../lib/issueUtils";
import { cn } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { PriorityBadge } from "./ui/badge";

function BoardView({ issues, onSelectIssue }: { issues: Issue[]; onSelectIssue: (issue: Issue) => void }) {
  return (
    <div className="grid gap-4 xl:grid-cols-6">
      {boardStatuses.map((status) => {
        const group = issues.filter((issue) => getDisplayStatus(issue) === status);
        return (
          <Card key={status}>
            <CardHeader>
              <CardTitle>{status}</CardTitle>
              <span className="text-xs text-muted-foreground">{group.length}</span>
            </CardHeader>
            <CardContent className="grid gap-2">
              {group.length === 0 && <p className="text-sm text-muted-foreground">No issues</p>}
              {group.map((issue) => (
                <button
                  key={issue.issue_id}
                  className={cn(
                    "grid gap-3 rounded-md border bg-background p-3 text-left shadow-sm transition-colors hover:bg-muted",
                    status === "Delay" && "border-red-200 bg-red-50/60 hover:bg-red-50",
                  )}
                  onClick={() => onSelectIssue(issue)}
                >
                  <div>
                    <p className="font-medium">{issue.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{issue.issue_id}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <PriorityBadge priority={issue.priority} />
                    <span className="text-xs text-muted-foreground">{issue.owner ?? "Unassigned"}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Due {formatDate(issue.due_date)}</p>
                </button>
              ))}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default BoardView;
