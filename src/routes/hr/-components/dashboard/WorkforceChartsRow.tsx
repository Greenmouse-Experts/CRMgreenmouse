import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip, DashboardPanel } from "./DashboardShared";

interface WorkforceChartsRowProps {
  headcountData: Array<{ month: string; employees: number }>;
  departmentData: Array<{ name: string; employees: number }>;
}

export default function WorkforceChartsRow({
  headcountData,
  departmentData,
}: WorkforceChartsRowProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <DashboardPanel
        title="Headcount trend"
        description="Last 6 months · employee starts"
        className="xl:col-span-8"
      >
        <div
          role="img"
          aria-label="Headcount trend from employee start dates"
          className="mt-5 h-64 w-full"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={headcountData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--color-base-300)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "var(--color-base-content)" }}
              />
              <YAxis
                domain={[
                  0,
                  Math.max(...headcountData.map((d) => d.employees), 10) + 10,
                ]}
                ticks={
                  headcountData.length > 0
                    ? [0, Math.max(...headcountData.map((d) => d.employees))]
                    : [0, 10]
                }
                axisLine={false}
                tickLine={false}
                width={42}
                tick={{ fontSize: 11, fill: "var(--color-base-content)" }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="employees"
                name="headcount"
                stroke="var(--color-primary)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "var(--color-primary)" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </DashboardPanel>

      <DashboardPanel
        title="By department"
        description="Current workforce"
        className="xl:col-span-4"
      >
        <div
          role="img"
          aria-label="Employee count by department"
          className="mt-5 h-64 w-full"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={departmentData}
              layout="vertical"
              margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--color-base-300)"
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "var(--color-base-content)" }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={108}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "var(--color-base-content)" }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="employees"
                name="employees"
                fill="var(--color-primary)"
                radius={[0, 4, 4, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </DashboardPanel>
    </div>
  );
}
