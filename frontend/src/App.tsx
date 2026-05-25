import { useEffect, useMemo, useState } from "react";
import { Download, FileUp, Filter, LayoutDashboard, Mail, Plus, RefreshCw, RotateCcw, Tags, Workflow } from "lucide-react";
import {
  Topic,
  TopicCreate,
  TopicUpdate,
  createTopic,
  exportUrl,
  getTopics,
  importExcelFiles,
  updateTopic,
} from "./api";
import AddTopicPanel from "./components/AddTopicPanel";
import { TopicCharts } from "./components/TopicCharts";
import TopicDetailPanel from "./components/TopicDetailPanel";
import TopicTable from "./components/TopicTable";
import WorkflowTab from "./components/WorkflowTab";
import TagMultiSelect from "./components/TagMultiSelect";
import Toast, { ToastState } from "./components/Toast";
import { Button } from "./components/ui/button";
import { Input, Select } from "./components/ui/form";
import {
  TopicFilters,
  emptyTopicFilters,
  filterTopics,
  topicSummary,
  uniqueTags,
  uniqueValues,
} from "./lib/topicUtils";
import { cn } from "./lib/utils";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Topics", icon: Mail },
  { label: "Workflows", icon: Workflow },
  { label: "Tags", icon: Tags },
] as const;

type ActiveView = (typeof navItems)[number]["label"];

function App() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [activeView, setActiveView] = useState<ActiveView>("Dashboard");
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [addingTopic, setAddingTopic] = useState(false);
  const [filters, setFilters] = useState<TopicFilters>(emptyTopicFilters);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [draggingImport, setDraggingImport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const result = await getTopics();
      setTopics(result);
      setSelectedTopic((current) => (current ? result.find((topic) => topic.topic_id === current.topic_id) ?? null : null));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load topics.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const visibleTopics = useMemo(() => filterTopics(topics, search, filters), [filters, search, topics]);
  const summary = useMemo(() => topicSummary(visibleTopics), [visibleTopics]);
  const topicTypes = useMemo(() => uniqueValues(topics, "topic_type"), [topics]);
  const owners = useMemo(() => uniqueValues(topics, "owner"), [topics]);
  const tags = useMemo(() => uniqueTags(topics), [topics]);

  async function handleCreate(payload: TopicCreate) {
    setSaving(true);
    setError(null);
    try {
      const created = await createTopic(payload);
      setAddingTopic(false);
      await loadData();
      setSelectedTopic(created);
      setToast({ type: "success", message: `${created.topic_id} added to Excel.` });
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to add topic.";
      setError(message);
      setToast({ type: "error", message });
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(topic: Topic, update: TopicUpdate) {
    setSaving(true);
    setError(null);
    try {
      await updateTopic(topic.topic_id, update);
      await loadData();
      setToast({ type: "success", message: `${topic.topic_id} saved to Excel.` });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save topic.";
      setError(message);
      setToast({ type: "error", message });
    } finally {
      setSaving(false);
    }
  }

  async function handleImport(files: FileList | File[]) {
    const excelFiles = Array.from(files).filter((file) => /\.(xlsx|xlsm)$/i.test(file.name));
    if (excelFiles.length === 0) {
      setToast({ type: "error", message: "Choose one or more .xlsx or .xlsm files." });
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const result = await importExcelFiles(excelFiles);
      await loadData();
      setToast({
        type: "success",
        message: `Imported ${result.files} file(s): ${result.topics_created} new topics, ${result.topics_updated} updated, ${result.emails_created} new emails, ${result.emails_updated} updated.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to import Excel files.";
      setError(message);
      setToast({ type: "error", message });
    } finally {
      setImporting(false);
      setDraggingImport(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#EFF3E8] text-[#11190F]">
      <aside className="hidden w-64 shrink-0 border-r border-[#dbe5cf] bg-[#11190F] p-4 text-white lg:block">
        <div className="mb-8 rounded-lg bg-[#1a2517] p-4">
          <p className="text-xs font-semibold uppercase text-[#C1D7A6]">Company account</p>
          <h1 className="mt-2 text-xl font-semibold">Email Topics</h1>
          <p className="mt-2 text-sm text-[#aeb9a2]">Excel-backed operations tracker</p>
        </div>
        <nav className="grid gap-1">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium text-[#cbd6c0] transition-colors hover:bg-[#23301f] hover:text-white",
                activeView === label && "bg-[#57A735] text-white",
              )}
              onClick={() => setActiveView(label)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-[#dbe5cf] bg-[#EFF3E8]/95 px-4 py-4 backdrop-blur md:px-6">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-[#186105]">Topic monitoring dashboard</p>
              <h2 className="mt-1 text-2xl font-semibold">Track email work across teams and processes</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={exportUrl()}>
                <Button variant="outline" className="bg-white">
                  <Download size={16} />
                  Export Excel
                </Button>
              </a>
              <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-white px-3 text-sm font-medium shadow-sm transition-colors hover:bg-muted">
                <FileUp size={16} />
                {importing ? "Importing..." : "Import Excel"}
                <input
                  className="sr-only"
                  type="file"
                  accept=".xlsx,.xlsm"
                  multiple
                  disabled={importing}
                  onChange={(event) => {
                    if (event.target.files) handleImport(event.target.files);
                    event.currentTarget.value = "";
                  }}
                />
              </label>
              <Button variant="outline" className="bg-white" onClick={() => setAddingTopic(true)}>
                <Plus size={16} />
                Add topic
              </Button>
              <Button onClick={loadData} disabled={loading} className="bg-[#186105] hover:bg-[#124803]">
                <RefreshCw size={16} />
                Refresh
              </Button>
            </div>
          </div>
        </header>

        <div className="grid gap-5 p-4 md:p-6">
          {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

          {activeView === "Workflows" ? (
            <WorkflowTab />
          ) : (
            <>
              <section
                className={cn(
                  "rounded-lg border border-dashed bg-white p-4 shadow-sm transition-colors",
                  draggingImport ? "border-[#57A735] bg-[#f5faef]" : "border-[#cddbc2]",
                )}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDraggingImport(true);
                }}
                onDragLeave={() => setDraggingImport(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  handleImport(event.dataTransfer.files);
                }}
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#e8f4df] text-[#186105]">
                      <FileUp size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#11190F]">Import topics and emails from Excel</h3>
                      <p className="mt-1 text-sm text-[#545D49]">
                        Multi-select files or drag several workbooks here. Supported sheets: Topics and TopicEmails.
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#186105] px-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#124803]">
                    <FileUp size={16} />
                    Select files
                    <input
                      className="sr-only"
                      type="file"
                      accept=".xlsx,.xlsm"
                      multiple
                      disabled={importing}
                      onChange={(event) => {
                        if (event.target.files) handleImport(event.target.files);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>
              </section>

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <Metric label="Open topics" value={summary.open} tone="green" />
                <Metric label="Overdue" value={summary.overdue} tone="red" />
                <Metric label="Waiting customer" value={summary.waitingCustomer} tone="olive" />
                <Metric label="Blocked" value={summary.blocked} tone="dark" />
                <Metric label="Due soon" value={summary.dueSoon} tone="pale" />
              </section>

              <section className="rounded-lg border border-[#dbe5cf] bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#11190F]">
                    <Filter size={16} />
                    Topic filters
                  </div>
                  <Button
                    variant="outline"
                    className="w-fit bg-white"
                    onClick={() => {
                      setSearch("");
                      setFilters(emptyTopicFilters);
                    }}
                  >
                    <RotateCcw size={15} />
                    Clear selection
                  </Button>
                </div>
                <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
                  <Input placeholder="Search topics, companies, notes..." value={search} onChange={(event) => setSearch(event.target.value)} />
                  <Select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
                    <option value="">All statuses</option>
                    {["Open", "Pending", "In Progress", "Blocked", "Closed"].map((status) => <option key={status}>{status}</option>)}
                  </Select>
                  <Select value={filters.topicType} onChange={(event) => setFilters({ ...filters, topicType: event.target.value })}>
                    <option value="">All types</option>
                    {topicTypes.map((type) => <option key={type} value={type}>{type.replace(/-/g, " ")}</option>)}
                  </Select>
                  <Select value={filters.owner} onChange={(event) => setFilters({ ...filters, owner: event.target.value })}>
                    <option value="">All owners</option>
                    {owners.map((owner) => <option key={owner}>{owner}</option>)}
                  </Select>
                </div>
                <div className="mt-3">
                  <TagMultiSelect
                    tags={tags}
                    selectedTags={filters.tags}
                    onChange={(selectedTags) => setFilters({ ...filters, tags: selectedTags })}
                  />
                </div>
              </section>

              {activeView === "Dashboard" && <TopicCharts topics={visibleTopics} />}
              <TopicTable topics={visibleTopics} loading={loading} onSelectTopic={setSelectedTopic} />
            </>
          )}
        </div>
      </main>

      {selectedTopic && (
        <>
          <div className="fixed inset-0 z-20 bg-[#11190F]/20 lg:hidden" onClick={() => setSelectedTopic(null)} />
          <TopicDetailPanel topic={selectedTopic} saving={saving} onClose={() => setSelectedTopic(null)} onSave={handleSave} />
        </>
      )}

      {addingTopic && (
        <>
          <div className="fixed inset-0 z-20 bg-[#11190F]/20 lg:hidden" onClick={() => setAddingTopic(false)} />
          <AddTopicPanel saving={saving} onClose={() => setAddingTopic(false)} onCreate={handleCreate} />
        </>
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone: "green" | "red" | "olive" | "dark" | "pale" }) {
  const classes = {
    green: "bg-[#186105] text-white",
    red: "bg-red-50 text-red-800",
    olive: "bg-[#f0f3d8] text-[#62651d]",
    dark: "bg-[#11190F] text-white",
    pale: "bg-[#C1D7A6] text-[#11190F]",
  };
  return (
    <div className={cn("rounded-lg border border-[#dbe5cf] p-4 shadow-sm", classes[tone])}>
      <p className="text-xs font-semibold uppercase opacity-75">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  );
}

export default App;
