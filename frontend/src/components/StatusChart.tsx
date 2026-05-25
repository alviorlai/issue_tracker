import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartItem } from "../api";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

const COLORS = ["#b91c1c", "#0284c7", "#7c3aed", "#d97706", "#dc2626", "#059669"];

function StatusChart({ data }: { data: ChartItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={44}
                outerRadius={86}
                paddingAngle={2}
                label={({ name, payload }) => `${name} ${payload.percent ?? 0}%`}
              >
                {data.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, _name, item) => [`${value} (${item.payload.percent ?? 0}%)`, "Issues"]} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export default StatusChart;
