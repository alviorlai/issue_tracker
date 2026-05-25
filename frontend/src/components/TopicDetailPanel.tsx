import { useEffect, useState } from "react";
import { MailPlus, X } from "lucide-react";
import {
  Priority,
  ProcessStepState,
  Status,
  Topic,
  TopicEmail,
  TopicEmailCreate,
  TopicUpdate,
  Workflow,
  createTopicEmail,
  getTopicEmails,
  getWorkflow,
} from "../api";
import { formatDate, formatDateTime, priorities, statuses } from "../lib/topicUtils";
import { Button } from "./ui/button";
import { Input, Label, Select, Textarea } from "./ui/form";

interface Props {
  topic: Topic;
  saving: boolean;
  onClose: () => void;
  onSave: (topic: Topic, update: TopicUpdate) => Promise<void>;
}

function TopicDetailPanel({ topic, saving, onClose, onSave }: Props) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [emails, setEmails] = useState<TopicEmail[]>([]);
  const [processState, setProcessState] = useState<ProcessStepState[]>(topic.process_state ?? []);
  const [emailForm, setEmailForm] = useState({ email_subject: "", email_from: "", email_date: "", tags: "", email_summary: "", note: "" });
  const [form, setForm] = useState({
    topic_title: topic.topic_title ?? "",
    status: (topic.status ?? "Open") as Status,
    priority: (topic.priority ?? "Medium") as Priority,
    owner: topic.owner ?? "",
    tags: topic.tags ?? "",
    due_date: topic.due_date ?? "",
    progress: String(topic.progress ?? 0),
    summary: topic.summary ?? "",
    latest_note: topic.latest_note ?? "",
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      topic_title: topic.topic_title ?? "",
      status: (topic.status ?? "Open") as Status,
      priority: (topic.priority ?? "Medium") as Priority,
      owner: topic.owner ?? "",
      tags: topic.tags ?? "",
      due_date: topic.due_date ?? "",
      progress: String(topic.progress ?? 0),
      summary: topic.summary ?? "",
      latest_note: topic.latest_note ?? "",
    });
    setProcessState(topic.process_state ?? []);
    getTopicEmails(topic.topic_id).then(setEmails).catch((err) => setError(err instanceof Error ? err.message : "Unable to load emails."));
  }, [topic]);

  useEffect(() => {
    if (!topic.topic_type) {
      setWorkflow(null);
      return;
    }
    getWorkflow(topic.topic_type)
      .then((template) => {
        setWorkflow(template);
        setProcessState((current) => mergeProcessState(template, current));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load workflow."));
  }, [topic.topic_type]);

  const progress = Math.min(100, Math.max(0, Number(form.progress) || 0));

  function toggleStep(stepId: string, checked: boolean) {
    setProcessState((current) =>
      current.map((item) =>
        item.id === stepId
          ? {
              ...item,
              done: checked,
              completed_at: checked ? item.completed_at ?? new Date().toISOString() : null,
            }
          : item,
      ),
    );
  }

  async function addEmail() {
    if (!emailForm.email_subject.trim()) return;
    const payload: TopicEmailCreate = {
      email_subject: emailForm.email_subject.trim(),
      email_from: nullableText(emailForm.email_from),
      email_date: emailForm.email_date || null,
      tags: nullableText(emailForm.tags),
      email_summary: nullableText(emailForm.email_summary),
      note: nullableText(emailForm.note),
    };
    const created = await createTopicEmail(topic.topic_id, payload);
    setEmails((current) => [...current, created]);
    setEmailForm({ email_subject: "", email_from: "", email_date: "", tags: "", email_summary: "", note: "" });
  }

  const updatePayload = (): TopicUpdate => ({
    topic_title: form.topic_title,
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
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full max-w-3xl flex-col border-l bg-white shadow-2xl lg:w-[680px]">
      <div className="flex items-start justify-between gap-4 border-b p-5">
        <div>
          <p className="font-mono text-xs text-[#57A735]">{topic.topic_id}</p>
          <h2 className="mt-1 text-xl font-semibold leading-tight text-[#11190F]">{topic.topic_title}</h2>
          <p className="mt-2 text-sm text-[#545D49]">{topic.company || "No company"} · {topic.site_name || "No site"}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} title="Close topic panel">
          <X size={18} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <div className="grid gap-4">
          <Label>
            Topic title
            <Input value={form.topic_title} onChange={(event) => setForm({ ...form, topic_title: event.target.value })} />
          </Label>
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
            Tags
            <Input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} />
          </Label>
          <Label>
            Summary
            <Textarea value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} />
          </Label>
          <Label>
            Latest note
            <Textarea value={form.latest_note} onChange={(event) => setForm({ ...form, latest_note: event.target.value })} />
          </Label>

          {workflow && (
            <section className="rounded-lg border bg-[#f8fbf4] p-4">
              <h3 className="font-semibold text-[#11190F]">{workflow.name}</h3>
              <div className="mt-3 grid gap-2">
                {workflow.steps.map((step) => {
                  const state = processState.find((item) => item.id === step.id);
                  return (
                    <label key={step.id} className="flex items-start gap-3 rounded-md border bg-white p-3 text-sm">
                      <input className="mt-1" type="checkbox" checked={state?.done ?? false} onChange={(event) => toggleStep(step.id, event.target.checked)} />
                      <span>
                        <span className="block font-medium text-[#11190F]">{step.title}</span>
                        <span className="mt-1 block text-[#545D49]">{step.description}</span>
                        <span className="mt-1 block text-xs text-[#7b8372]">Owner: {step.owner_team} · {formatDateTime(state?.completed_at)}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          <section className="rounded-lg border bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-[#11190F]">Linked emails</h3>
              <span className="text-sm text-[#545D49]">{emails.length} records</span>
            </div>
            <div className="grid gap-2">
              {emails.map((email) => (
                <div key={email.email_id} className="rounded-md border bg-[#fbfcf7] p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-medium text-[#11190F]">{email.email_subject}</div>
                    <div className="text-xs text-[#545D49]">{formatDate(email.email_date)}</div>
                  </div>
                  <div className="mt-1 text-xs text-[#545D49]">From: {email.email_from || "Unknown"} · Tags: {email.tags || "None"}</div>
                  <div className="mt-2 text-[#545D49]">{email.email_summary || email.note || "No summary"}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 rounded-md border bg-[#f8fbf4] p-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#11190F]"><MailPlus size={16} /> Add related email</div>
              <Input placeholder="Email subject" value={emailForm.email_subject} onChange={(event) => setEmailForm({ ...emailForm, email_subject: event.target.value })} />
              <div className="grid gap-3 sm:grid-cols-3">
                <Input placeholder="From" value={emailForm.email_from} onChange={(event) => setEmailForm({ ...emailForm, email_from: event.target.value })} />
                <Input type="date" value={emailForm.email_date} onChange={(event) => setEmailForm({ ...emailForm, email_date: event.target.value })} />
                <Input placeholder="Tags" value={emailForm.tags} onChange={(event) => setEmailForm({ ...emailForm, tags: event.target.value })} />
              </div>
              <Textarea placeholder="Email summary" value={emailForm.email_summary} onChange={(event) => setEmailForm({ ...emailForm, email_summary: event.target.value })} />
              <Button type="button" variant="outline" onClick={addEmail}>Add email to topic</Button>
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between border-t p-4">
        <div className="text-xs text-[#545D49]">Last update: {formatDateTime(topic.last_update)}</div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={saving} onClick={() => onSave(topic, updatePayload())}>{saving ? "Saving..." : "Save changes"}</Button>
        </div>
      </div>
    </aside>
  );
}

function mergeProcessState(workflow: Workflow, current: ProcessStepState[]) {
  return workflow.steps.map((step) => {
    const existing = current.find((item) => item.id === step.id);
    return {
      id: step.id,
      done: existing?.done ?? false,
      completed_at: existing?.completed_at ?? null,
    };
  });
}

function nullableText(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export default TopicDetailPanel;
