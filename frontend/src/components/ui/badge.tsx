import * as React from "react";
import { Issue } from "../../api";
import { DisplayStatus, getDisplayStatus } from "../../lib/issueUtils";
import { cn } from "../../lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        className,
      )}
      {...props}
    />
  );
}

export function StatusBadge({ status }: { status: DisplayStatus | Issue["status"] }) {
  return (
    <Badge
      className={cn(
        status === "Delay" && "border-red-300 bg-red-100 text-red-800",
        status === "Open" && "border-sky-200 bg-sky-50 text-sky-700",
        status === "Pending" && "border-violet-200 bg-violet-50 text-violet-700",
        status === "In Progress" && "border-amber-200 bg-amber-50 text-amber-800",
        status === "Blocked" && "border-red-200 bg-red-50 text-red-700",
        status === "Closed" && "border-emerald-200 bg-emerald-50 text-emerald-700",
      )}
    >
      {status ?? "None"}
    </Badge>
  );
}

export function IssueStatusBadge({ issue }: { issue: Issue }) {
  return <StatusBadge status={getDisplayStatus(issue)} />;
}

export function PriorityBadge({ priority }: { priority: Issue["priority"] }) {
  return (
    <Badge
      className={cn(
        priority === "Critical" && "border-red-200 bg-red-50 text-red-700",
        priority === "High" && "border-orange-200 bg-orange-50 text-orange-700",
        priority === "Medium" && "border-blue-200 bg-blue-50 text-blue-700",
        priority === "Low" && "border-slate-200 bg-slate-50 text-slate-600",
      )}
    >
      {priority ?? "None"}
    </Badge>
  );
}
