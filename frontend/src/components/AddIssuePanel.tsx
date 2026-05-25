import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Issue, IssueCreate, Priority, ProcessStepState, Status, Workflow, WorkflowSummary, getWorkflow, getWorkflows } from "../api";
import { priorities, statuses } from "../lib/issueUtils";
import { Button } from "./ui/button";
import { Input, Label, Select, Textarea } from "./ui/form";

interface Props {
  saving: boolean;
  onClose: () => void;
  onCreate: (issue: IssueCreate) => Promise<Issue | void>;
}

function AddIssuePanel({ saving, onClose, onCreate }: Props) {
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [processState, setProcessState] = useState<ProcessStepState[]>([]);
  const [form, setForm] = useState({
    title: "",
    customer: "",
    project: "",
    category: "",
    status: "Open" as Status,
    priority: "Medium" as Priority,
    owner: "",
    due_date: "",
    progress: "0",
    note: "",
    issue_type: "",
  });

  useEffect(() => {
    getWorkflows()
      .then((items) => setWorkflows(items))
      .catch((error) => setWorkflowError(error instanceof Error ? error.message : "Unable to load workflows."));
  }, []);

  useEffect(() => {
    if (!form.issue_type) {
      setWorkflow(null);
      setProcessState([]);
      return;
    }

    getWorkflow(form.issue_type)
      .then((template) => {
        setWorkflow(template);
        setWorkflowError(null);
        setProcessState(template.steps.map((step) => ({ id: step.id, done: false })));
        if (template.default_priority) {
          setForm((current) => ({ ...current, priority: template.default_priority as Priority }));
        }
      })
      .catch((error) => setWorkflowError(error instanceof Error ? error.message : "Unable to load workflow."));
  }, [form.issue_type]);

  const progress = Math.min(100, Math.max(0, Number(form.progress) || 0));
  const canSubmit = form.title.trim().length > 0 && !saving;
  const createPayload = (): IssueCreate => ({
    title: form.title.trim(),
    customer: nullableText(form.customer),
    project: nullableText(form.project),
    category: nullableText(form.category),
    status: form.status,
    priority: form.priority,
    owner: nullableText(form.owner),
    due_date: form.due_date || null,
    progress,
    note: nullableText(form.note),
    issue_type: nullableText(form.issue_type),
    process_state: processState.length > 0 ? processState : null,
  });

  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full max-w-xl flex-col border-l bg-card shadow-2xl sm:w-[460px]">
      <div className="flex items-start justify-between gap-4 border-b p-5">
        <div>
          <p className="text-xs font-medium uppercase text-muted-foreground">New issue</p>
          <h2 className="mt-1 text-xl font-semibold">Add issue</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} title="Close add issue panel">
          <X size={18} />
        </Button>
      </div>

      <form
        className="flex-1 overflow-y-auto p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit) return;
          onCreate(createPayload());
        }}
      >
        <div className="grid gap-4">
          <Label>
            Issue type
            <Select value={form.issue_type} onChange={(event) => setForm({ ...form, issue_type: event.target.value })}>
              <option value="">No workflow</option>
              {workflows.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Label>

          <Label>
            Title
            <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} autoFocus />
          </Label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Label>
              Customer
              <Input value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })} />
            </Label>
            <Label>
              Project
              <Input value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })} />
            </Label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Label>
              Category
              <Input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
            </Label>
            <Label>
              Owner
              <Input value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} />
            </Label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Label>
              Due date
              <Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
            </Label>
            <Label>
              Progress
              <Input type="number" min="0" max="100" value={form.progress} onChange={(event) => setForm({ ...form, progress: event.target.value })} />
            </Label>
          </div>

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

      <div className="flex justify-end gap-2 border-t p-4">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!canSubmit}
          onClick={() => onCreate(createPayload())}
        >
          {saving ? "Adding..." : "Add issue"}
        </Button>
      </div>
    </aside>
  );
}

function nullableText(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export default AddIssuePanel;
