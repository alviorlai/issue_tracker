import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Topic } from "../api";
import { distribution, splitTags } from "../lib/topicUtils";

const COLORS = ["#57A735", "#186105", "#ADAF4D", "#C1D7A6", "#545D49", "#A3A3A3"];

export function TopicCharts({ topics }: { topics: Topic[] }) {
  const statusData = distribution(topics, "status");
  const typeData = distribution(topics, "topic_type");
  const tagCounts = new Map<string, number>();
  topics.forEach((topic) => splitTags(topic.tags).forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)));
  const tagData = Array.from(tagCounts, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 7);

  return (
    <section className="grid gap-4 xl:grid-cols-[1fr_1fr_1.1fr]">
      <Panel title="Status distribution">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={4}>
              {statusData.map((item, index) => (
                <Cell key={item.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </Panel>
      <Panel title="Topic type mix">
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={typeData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="value" radius={[5, 5, 0, 0]} fill="#57A735" />
          </BarChart>
        </ResponsiveContainer>
      </Panel>
      <Panel title="Active tags">
        <div className="grid gap-2">
          {tagData.map((tag, index) => (
            <div key={tag.name} className="grid grid-cols-[100px_1fr_32px] items-center gap-3 text-sm">
              <span className="truncate text-[#545D49]">{tag.name}</span>
              <div className="h-2 overflow-hidden rounded-full bg-[#e2ead5]">
                <div className="h-full rounded-full" style={{ width: `${Math.max(16, (tag.value / Math.max(...tagData.map((item) => item.value))) * 100)}%`, backgroundColor: COLORS[index % COLORS.length] }} />
              </div>
              <span className="text-right font-semibold text-[#11190F]">{tag.value}</span>
            </div>
          ))}
          {tagData.length === 0 && <p className="text-sm text-muted-foreground">No tags yet.</p>}
        </div>
      </Panel>
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#11190F]">{title}</h3>
      {children}
    </div>
  );
}
