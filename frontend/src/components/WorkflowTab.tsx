import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, GripVertical, MoreHorizontal, Pencil, Save, Settings2, Trash2, Workflow as WorkflowIcon } from "lucide-react";
import { Workflow, WorkflowStep, WorkflowSummary, getWorkflow, getWorkflows, updateWorkflowSteps } from "../api";
import { cn } from "../lib/utils";
import { Select } from "./ui/form";
import { Button } from "./ui/button";

const palette = {
  page: "#EFF3E8",
  surface: "#E8E8E8",
  pale: "#C1D7A6",
  olive: "#ADAF4D",
  ink: "#11190F",
  deep: "#186105",
  action: "#57A735",
  muted: "#A3A3A3",
  secondary: "#545D49",
};

function WorkflowTab() {
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [draggedStepId, setDraggedStepId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getWorkflows()
      .then((items) => {
        setWorkflows(items);
        setSelectedId((current) => current || items[0]?.id || "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load workflows."));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    getWorkflow(selectedId)
      .then((item) => {
        setWorkflow(item);
        setSteps(item.steps);
        setDirty(false);
        setMessage(null);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load workflow."));
  }, [selectedId]);

  const selectedSummary = useMemo(() => workflows.find((item) => item.id === selectedId), [selectedId, workflows]);

  function moveStep(sourceId: string, targetId: string) {
    if (sourceId === targetId) return;
    setSteps((current) => {
      const sourceIndex = current.findIndex((step) => step.id === sourceId);
      const targetIndex = current.findIndex((step) => step.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      const next = [...current];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDirty(true);
  }

  async function saveOrder() {
    if (!workflow) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateWorkflowSteps(workflow.id, steps);
      setWorkflow(updated);
      setSteps(updated.steps);
      setDirty(false);
      setMessage("Workflow step order saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save workflow order.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="grid gap-5">
      {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {message && <div className="rounded-md border border-[#C1D7A6] bg-[#f5faef] p-3 text-sm text-[#186105]">{message}</div>}

      <div className="overflow-hidden rounded-xl border shadow-sm" style={{ backgroundColor: palette.page, borderColor: "#dbe5cf" }}>
        <div className="flex flex-col gap-4 border-b p-5 lg:flex-row lg:items-center lg:justify-between" style={{ borderColor: palette.surface }}>
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-white" style={{ backgroundColor: palette.deep }}>
              <WorkflowIcon size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase" style={{ color: palette.deep }}>Workflow class</p>
              <h2 className="mt-1 text-2xl font-semibold" style={{ color: palette.ink }}>{workflow?.name ?? "Workflows"}</h2>
              <p className="mt-1 max-w-2xl text-sm" style={{ color: palette.secondary }}>{workflow?.description ?? selectedSummary?.description ?? "Select a workflow class to review process actions."}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <div className="grid min-w-64 gap-1">
              <span className="text-xs font-semibold uppercase" style={{ color: palette.secondary }}>Select-class</span>
              <Select className="border-0 bg-white" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                {workflows.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            </div>
            <Button disabled={!dirty || saving} onClick={saveOrder} className="min-w-32 whitespace-nowrap bg-[#186105] hover:bg-[#124803]">
              <Save size={16} />
              {saving ? "Saving..." : "Save order"}
            </Button>
          </div>
        </div>

        <div className="grid gap-4 p-5 xl:grid-cols-[280px_1fr]">
          <aside className="rounded-xl p-4 text-white" style={{ backgroundColor: palette.ink }}>
            <p className="text-xs font-semibold uppercase" style={{ color: palette.pale }}>Classes</p>
            <div className="mt-4 grid gap-2">
              {workflows.map((item) => (
                <button
                  key={item.id}
                  className={cn(
                    "rounded-lg px-3 py-3 text-left text-sm transition-transform hover:-translate-y-0.5",
                    selectedId === item.id ? "text-white" : "text-[#d7d2dc]",
                  )}
                  style={{ backgroundColor: selectedId === item.id ? palette.action : "rgba(255,255,255,0.07)" }}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className="block font-semibold">{item.name}</span>
                  <span className="mt-1 block text-xs opacity-75">{item.default_owner_team ?? "No owner team"} · {item.default_priority ?? "No priority"}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="grid gap-3">
            {steps.map((step, index) => (
              <article
                key={step.id}
                draggable
                className="group grid gap-3 rounded-xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg md:grid-cols-[44px_1fr_auto]"
                style={{
                  borderColor: draggedStepId === step.id ? palette.action : index === 0 ? palette.deep : "#dbe5cf",
                  opacity: draggedStepId === step.id ? 0.55 : 1,
                }}
                onDragStart={(event) => {
                  setDraggedStepId(step.id);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", step.id);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const sourceId = event.dataTransfer.getData("text/plain") || draggedStepId;
                  if (sourceId) moveStep(sourceId, step.id);
                  setDraggedStepId(null);
                }}
                onDragEnd={() => setDraggedStepId(null)}
              >
                <div className="grid h-11 w-11 place-items-center rounded-lg font-semibold text-white" style={{ backgroundColor: step.required ? palette.action : palette.olive }}>
                  {index + 1}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold" style={{ color: palette.ink }}>{step.title}</h3>
                    {step.required && <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: palette.pale, color: palette.deep }}>Required</span>}
                  </div>
                  <p className="mt-1 text-sm" style={{ color: palette.secondary }}>{step.description}</p>
                  <p className="mt-2 text-xs font-medium" style={{ color: palette.deep }}>Owner: {step.owner_team}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="grid h-8 w-8 cursor-grab place-items-center rounded-md hover:bg-[#EFF3E8]" title="Drag to move">
                    <GripVertical size={16} />
                  </button>
                  <button className="grid h-8 w-8 place-items-center rounded-md hover:bg-[#F1F3F6]" title="Configure">
                    <Settings2 size={15} />
                  </button>
                  <button className="grid h-8 w-8 place-items-center rounded-md hover:bg-[#F1F3F6]" title="Edit">
                    <Pencil size={15} />
                  </button>
                  <button className="grid h-8 w-8 place-items-center rounded-md hover:bg-[#F1F3F6]" title="Remove">
                    <Trash2 size={15} />
                  </button>
                  <button className="grid h-8 w-8 place-items-center rounded-md hover:bg-[#F1F3F6]" title="More">
                    <MoreHorizontal size={16} />
                  </button>
                </div>
              </article>
            ))}
            {workflow && (
              <div className="flex items-center gap-2 rounded-xl border border-dashed bg-white p-4 text-sm" style={{ borderColor: palette.pale, color: palette.secondary }}>
                <CheckCircle2 size={17} color={palette.deep} />
                {steps.length} actions in this workflow class. Drag a card onto another card, then save the order.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default WorkflowTab;
