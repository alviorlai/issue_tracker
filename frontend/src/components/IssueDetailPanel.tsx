import { useEffect, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { Issue, IssueUpdate, Priority, ProcessStepState, Status, Workflow, getWorkflow } from "../api";
import { formatDate, priorities, statuses } from "../lib/issueUtils";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { Input, Label, Select, Textarea } from "./ui/form";
import { IssueStatusBadge, PriorityBadge } from "./ui/badge";

interface Props {
  issue: Issue | null;
  saving: boolean;
  onClose: () => void;
  onSave: (issue: Issue, update: IssueUpdate) => Promise<void>;
}

function IssueDetailPanel({ issue, saving, onClose, onSave }: Props) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [processState, setProcessState] = useState<ProcessStepState[]>([]);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [form, setForm] = useState({
    status: "Open" as Status,
    priority: "Medium" as Priority,
    owner: "",
    due_date: "",
    progress: "0",
    note: "",
  });

  useEffect(() => {
    if (!issue) return;
    setForm({
      status: issue.status ?? "Open",
      priority: issue.priority ?? "Medium",
      owner: issue.owner ?? "",
      due_date: issue.due_date ?? "",
      progress: String(issue.progress ?? 0),
      note: issue.note ?? "",
    });
    setProcessState(issue.process_state ?? []);
  }, [issue]);

  useEffect(() => {
    if (!issue?.issue_type) {
      setWorkflow(null);
      setWorkflowError(null);
      return;
    }

    getWorkflow(issue.issue_type)
      .then((template) => {
        setWorkflow(template);
        setWorkflowError(null);
        setProcessState((current) => mergeProcessState(template, current));
      })
      .catch((error) => {
        setWorkflow(null);
        setWorkflowError(error instanceof Error ? error.message : "Unable to load workflow.");
      });
  }, [issue?.issue_type]);

  if (!issue) return null;

  const progress = Math.min(100, Math.max(0, Number(form.progress) || 0));

  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full max-w-xl flex-col border-l bg-card shadow-2xl sm:w-[460px]">
      <div className="flex items-start justify-between gap-4 border-b p-5">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{issue.issue_id}</p>
          <h2 className="mt-1 text-xl font-semibold leading-tight">{issue.title}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <IssueStatusBadge issue={issue} />
            <PriorityBadge priority={issue.priority} />
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} title="Close detail panel">
          <X size={18} />
        </Button>
      </div>

      <form
        className="flex-1 overflow-y-auto p-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(issue, {
            status: form.status,
            priority: form.priority,
            owner: form.owner,
            due_date: form.due_date || null,
            progress,
            note: form.note,
            process_state: processState.length > 0 ? processState : null,
          });
        }}
      >
        <div className="grid grid-cols-2 gap-3 text-sm">
          <ReadOnlyField label="Issue ID" value={issue.issue_id} />
          <ReadOnlyField label="Created" value={formatDate(issue.created_date)} />
          <ReadOnlyField label="Customer" value={issue.customer ?? ""} />
          <ReadOnlyField label="Project" value={issue.project ?? ""} />
          <ReadOnlyField label="Category" value={issue.category ?? ""} />
          <ReadOnlyField label="Issue Type" value={issue.issue_type ?? ""} />
          <ReadOnlyField label="Closed" value={formatDate(issue.closed_date)} />
        </div>

        <div className="mt-6 grid gap-4">
          <Label>
            Status
            <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Status })}>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Label>

          <Label>
            Priority
            <Select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })}>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </Select>
          </Label>

          <Label>
            Owner
            <Input value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} />
          </Label>

          <Label>
            Due date
            <Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
          </Label>

          <Label>
            Progress
            <Input type="number" min="0" max="100" value={form.progress} onChange={(event) => setForm({ ...form, progress: event.target.value })} />
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-slate-700" style={{ width: `${progress}%` }} />
            </div>
          </Label>

          <Label>
            Note
            <Textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
          </Label>

          {workflowError && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{workflowError}</div>}

          {workflow && (
            <section className="rounded-md border bg-muted/20 p-3">
              <div className="mb-3">
                <h3 className="font-medium">{workflow.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{workflow.description}</p>
              </div>
              <div className="grid gap-2">
                {workflow.steps.map((step) => {
                  const checked = processState.find((item) => item.id === step.id)?.done ?? false;
                  return (
                    <label key={step.id} className="flex items-start gap-3 rounded-md border bg-card p-3 text-sm">
                      <input
                        className="mt-1"
                        type="checkbox"
                        checked={checked}
                        onChange={(event) =>
                          setProcessState((current) =>
                            current.map((item) => (item.id === step.id ? { ...item, done: event.target.checked } : item)),
                          )
                        }
                      />
                      <span>
                        <span className="block font-medium">
                          {step.title}
                          {step.required && <span className="ml-1 text-red-600">*</span>}
                        </span>
                        <span className="mt-1 block text-muted-foreground">{step.description}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">Owner: {step.owner_team}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </form>

      <div className="border-t p-4">
        <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays size={14} />
          Last update: {formatDate(issue.last_update)}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={saving}
            onClick={() =>
              onSave(issue, {
                status: form.status,
                priority: form.priority,
                owner: form.owner,
                due_date: form.due_date || null,
                progress,
                note: form.note,
                process_state: processState.length > 0 ? processState : null,
              })
            }
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </div>
    </aside>
  );
}

function mergeProcessState(workflow: Workflow, current: ProcessStepState[]) {
  return workflow.steps.map((step) => ({
    id: step.id,
    done: current.find((item) => item.id === step.id)?.done ?? false,
  }));
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className={cn("rounded-md border bg-muted/40 p-3")}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 min-h-5 truncate">{value || "None"}</p>
    </div>
  );
}

export default IssueDetailPanel;
