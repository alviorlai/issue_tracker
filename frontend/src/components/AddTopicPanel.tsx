import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Priority, ProcessStepState, Status, Topic, TopicCreate, Workflow, WorkflowSummary, getWorkflow, getWorkflows } from "../api";
import { priorities, statuses } from "../lib/topicUtils";
import { Button } from "./ui/button";
import { Input, Label, Select, Textarea } from "./ui/form";

interface Props {
  saving: boolean;
  onClose: () => void;
  onCreate: (topic: TopicCreate) => Promise<Topic | void>;
}

function AddTopicPanel({ saving, onClose, onCreate }: Props) {
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [processState, setProcessState] = useState<ProcessStepState[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    topic_title: "",
    topic_type: "",
    site_name: "",
    company: "",
    status: "Open" as Status,
    priority: "Medium" as Priority,
    owner: "",
    tags: "",
    due_date: "",
    progress: "0",
    summary: "",
    latest_note: "",
  });

  useEffect(() => {
    getWorkflows().then(setWorkflows).catch((err) => setError(err instanceof Error ? err.message : "Unable to load workflows."));
  }, []);

  useEffect(() => {
    if (!form.topic_type) {
      setWorkflow(null);
      setProcessState([]);
      return;
    }
    getWorkflow(form.topic_type)
      .then((template) => {
        setWorkflow(template);
        setError(null);
        setProcessState(template.steps.map((step) => ({ id: step.id, done: false, completed_at: null })));
        if (template.default_priority) {
          setForm((current) => ({ ...current, priority: template.default_priority as Priority }));
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load workflow."));
  }, [form.topic_type]);

  const progress = Math.min(100, Math.max(0, Number(form.progress) || 0));
  const canSubmit = form.topic_title.trim().length > 0 && !saving;
  const payload = (): TopicCreate => ({
    topic_title: form.topic_title.trim(),
    topic_type: nullableText(form.topic_type),
    site_name: nullableText(form.site_name),
    company: nullableText(form.company),
    status: form.status,
    priority: form.priority,
    owner: nullableText(form.owner),
    tags: nullableText(form.tags),
    due_date: form.due_date || null,
    progress,
    summary: nullableText(form.summary),
    latest_note: nullableText(form.latest_note),
    process_state: processState.length ? processState : null,
  });

  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full max-w-2xl flex-col border-l bg-white shadow-2xl sm:w-[560px]">
      <div className="flex items-start justify-between gap-4 border-b p-5">
        <div>
          <p className="text-xs font-semibold uppercase text-[#57A735]">New topic</p>
          <h2 className="mt-1 text-xl font-semibold text-[#11190F]">Track an email topic</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} title="Close add topic panel">
          <X size={18} />
        </Button>
      </div>

      <form
        className="flex-1 overflow-y-auto p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onCreate(payload());
        }}
      >
        <div className="grid gap-4">
          <Label>
            Topic title
            <Input value={form.topic_title} onChange={(event) => setForm({ ...form, topic_title: event.target.value })} autoFocus />
          </Label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label>
              Topic type
              <Select value={form.topic_type} onChange={(event) => setForm({ ...form, topic_type: event.target.value })}>
                <option value="">No workflow</option>
                {workflows.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Label>
            <Label>
              Tags
              <Input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} placeholder="urgent, legal, site-a" />
            </Label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label>
              Site name
              <Input value={form.site_name} onChange={(event) => setForm({ ...form, site_name: event.target.value })} />
            </Label>
            <Label>
              Company
              <Input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
            </Label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label>
              Status
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Status })}>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </Select>
            </Label>
            <Label>
              Priority
              <Select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })}>
                {priorities.map((priority) => <option key={priority}>{priority}</option>)}
              </Select>
            </Label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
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
            </Label>
          </div>
          <Label>
            Summary
            <Textarea value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} />
          </Label>
          <Label>
            Latest note
            <Textarea value={form.latest_note} onChange={(event) => setForm({ ...form, latest_note: event.target.value })} />
          </Label>
          {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {workflow && (
            <section className="rounded-lg border bg-[#f8fbf4] p-4">
              <h3 className="font-semibold text-[#11190F]">{workflow.name}</h3>
              <p className="mt-1 text-sm text-[#545D49]">{workflow.description}</p>
              <div className="mt-3 grid gap-2">
                {workflow.steps.map((step) => (
                  <div key={step.id} className="rounded-md border bg-white p-3 text-sm">
                    <div className="font-medium text-[#11190F]">{step.title}</div>
                    <div className="mt-1 text-[#545D49]">{step.description}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </form>

      <div className="flex justify-end gap-2 border-t p-4">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button disabled={!canSubmit} onClick={() => onCreate(payload())}>{saving ? "Adding..." : "Add topic"}</Button>
      </div>
    </aside>
  );
}

function nullableText(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export default AddTopicPanel;
