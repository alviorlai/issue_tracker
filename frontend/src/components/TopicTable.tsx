import { Topic } from "../api";
import { formatDate, isOverdue, processPercent, splitTags } from "../lib/topicUtils";
import { cn } from "../lib/utils";

interface Props {
  topics: Topic[];
  loading: boolean;
  onSelectTopic: (topic: Topic) => void;
}

function TopicTable({ topics, loading, onSelectTopic }: Props) {
  if (loading) {
    return <div className="rounded-lg border bg-white p-8 text-sm text-muted-foreground">Loading topics...</div>;
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-white shadow-sm">
      <table className="w-full min-w-[980px] border-collapse text-sm">
        <thead className="bg-[#f5f8ef] text-xs uppercase text-[#545D49]">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">Topic</th>
            <th className="px-4 py-3 text-left font-semibold">Type</th>
            <th className="px-4 py-3 text-left font-semibold">Site</th>
            <th className="px-4 py-3 text-left font-semibold">Company</th>
            <th className="px-4 py-3 text-left font-semibold">Status</th>
            <th className="px-4 py-3 text-left font-semibold">Owner</th>
            <th className="px-4 py-3 text-left font-semibold">Due</th>
            <th className="px-4 py-3 text-left font-semibold">Process</th>
            <th className="px-4 py-3 text-left font-semibold">Tags</th>
          </tr>
        </thead>
        <tbody>
          {topics.map((topic) => {
            const percent = processPercent(topic);
            return (
              <tr
                key={topic.topic_id}
                className="cursor-pointer border-t transition-colors hover:bg-[#fbfcf7]"
                onClick={() => onSelectTopic(topic)}
              >
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#11190F]">{topic.topic_title}</div>
                  <div className="mt-1 font-mono text-xs text-[#7b8372]">{topic.topic_id}</div>
                </td>
                <td className="px-4 py-3 capitalize text-[#545D49]">{topic.topic_type?.replace(/-/g, " ") || "None"}</td>
                <td className="px-4 py-3 text-[#545D49]">{topic.site_name || "None"}</td>
                <td className="px-4 py-3 text-[#545D49]">{topic.company || "None"}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusClass(topic.status))}>{topic.status || "None"}</span>
                </td>
                <td className="px-4 py-3 text-[#545D49]">{topic.owner || "Unassigned"}</td>
                <td className={cn("px-4 py-3 text-[#545D49]", isOverdue(topic) && "font-semibold text-red-700")}>{formatDate(topic.due_date)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-[#e2ead5]">
                      <div className="h-full rounded-full bg-[#57A735]" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="text-xs text-[#545D49]">{percent}%</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex max-w-60 flex-wrap gap-1">
                    {splitTags(topic.tags).slice(0, 3).map((tag) => (
                      <span key={tag} className="rounded-full bg-[#eef4e6] px-2 py-0.5 text-xs text-[#186105]">
                        {tag}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
          {topics.length === 0 && (
            <tr>
              <td className="px-4 py-8 text-center text-muted-foreground" colSpan={9}>
                No topics match the current filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function statusClass(status: Topic["status"]) {
  if (status === "Closed") return "bg-emerald-50 text-emerald-700";
  if (status === "Blocked") return "bg-red-50 text-red-700";
  if (status === "In Progress") return "bg-amber-50 text-amber-800";
  if (status === "Pending") return "bg-[#f0f3d8] text-[#6a6d25]";
  return "bg-[#e8f4df] text-[#186105]";
}

export default TopicTable;
