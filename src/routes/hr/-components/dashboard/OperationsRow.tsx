import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import {
  useAttendanceSummaryReport,
  type AttendanceSummaryResponse,
} from "@/api/reportsApi";
import { ChartTooltip, DashboardPanel, hrPaths } from "./DashboardShared";

export interface PendingApprovalItem {
  type: string;
  person: string;
  detail: string;
  age: string;
  path: string;
  icon: ReactNode;
}

export interface AttendanceChartRow {
  day: string;
  averagePresent: number;
  averageLate: number;
  averageAbsent: number;
}

interface OperationsRowProps {
  pendingApprovals: PendingApprovalItem[];
  attendanceMetrics?: AttendanceSummaryResponse["summary"];
  attendanceData?: AttendanceChartRow[];
  openVacancies: number;
  recruitmentStages: Array<{ name: string; count: number }>;
}

const ATTENDANCE_PERIOD_OPTIONS = [
  { value: "this_month", label: "This month" },
  { value: "3_months", label: "Last 3 months" },
  { value: "6_months", label: "Last 6 months" },
  { value: "12_months", label: "Last 12 months" },
] as const;

export default function OperationsRow({
  pendingApprovals,
  attendanceMetrics: propMetrics,
  attendanceData: propData,
  openVacancies,
  recruitmentStages,
}: OperationsRowProps) {
  const [period, setPeriod] = useState<string>("6_months");
  const attendanceSummaryQuery = useAttendanceSummaryReport({ period });
  const attendanceSummary = attendanceSummaryQuery.data;

  const attendanceMetrics = attendanceSummary?.summary ?? propMetrics;
  const attendanceData: AttendanceChartRow[] =
    attendanceSummary?.dailyAttendance !== undefined
      ? [...attendanceSummary.dailyAttendance]
          .sort((a, b) => (a.dayOfWeek ?? 0) - (b.dayOfWeek ?? 0))
          .map((item) => ({
            day: item.day,
            averagePresent: Number(item.averagePresent ?? 0),
            averageLate: Number(item.averageLate ?? 0),
            averageAbsent: Number(item.averageAbsent ?? 0),
          }))
      : (propData ?? []);

  const attendanceRate = attendanceMetrics?.attendanceRate ?? 0;
  const expectedDays = attendanceMetrics?.expectedDays ?? 0;
  const attendedDays = attendanceMetrics?.attendedDays ?? 0;
  const absences = attendanceMetrics?.absences ?? 0;
  const lateDays = attendanceMetrics?.lateDays ?? 0;
  const overtimeHours = attendanceMetrics?.overtimeHours ?? 0;

  const insights = (attendanceSummary?.insights ?? [])
    .map((item) => (typeof item === "string" ? item : item?.message))
    .filter((msg): msg is string => Boolean(msg));

  const periodRange =
    attendanceSummary?.period?.from && attendanceSummary?.period?.to
      ? `${attendanceSummary.period.from} – ${attendanceSummary.period.to}`
      : null;

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <DashboardPanel
        title="Pending approvals"
        description="Items waiting for your review"
        action={
          <span className="badge badge-warning badge-sm">
            {pendingApprovals.length}
          </span>
        }
        className="xl:col-span-7"
      >
        <div className="mt-3 divide-y space-y-2 divide-base-200">
          {pendingApprovals.length > 0 ? (
            pendingApprovals.map((item, idx) => (
              <Link
                key={`${item.type}-${item.person}-${idx}`}
                to={item.path}
                className="group flex items-center gap-3 py-3 transition-colors focus-visible:rounded-box focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ring px-4 fade rounded-md hover:bg-primary/20"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-base-200 text-base-content/80">
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className=" font-medium text-base-content/80">
                      {item.type}:
                    </span>
                    <span className=" font-semibold text-base-content">
                      {item.person}
                    </span>
                  </span>
                  <span className="block truncate text-sm  text-base-content/80">
                    {item.detail}
                  </span>
                </span>
                <span className="shrink-0  text-base-content/80">
                  {item.age}
                </span>
              </Link>
            ))
          ) : (
            <p className="text-base-content/80 text-sm py-4 text-center">
              No pending approvals
            </p>
          )}
        </div>
      </DashboardPanel>

      <div className="space-y-4 xl:col-span-5">
        <DashboardPanel
          title="Attendance summary"
          description={
            attendanceMetrics
              ? `Rate ${attendanceRate}% · ${attendedDays}/${expectedDays} days · ${absences} absences`
              : "Daily attendance averages"
          }
          action={
            <div className="flex items-center gap-2">
              <select
                aria-label="Attendance summary period"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="select select-xs select-bordered bg-base-200/70 rounded-lg"
              >
                {ATTENDANCE_PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <Link
                to={hrPaths.attendance}
                className="link link-primary text-xs focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Open attendance
              </Link>
            </div>
          }
        >
          {periodRange && (
            <p className="mt-1 text-xs text-base-content/60">{periodRange}</p>
          )}

          {attendanceSummaryQuery.isLoading ? (
            <div className="mt-4 flex h-40 items-center justify-center">
              <span className="loading loading-spinner loading-sm text-primary" />
            </div>
          ) : (
            <>
              <div
                role="img"
                aria-label="Daily attendance averages"
                className="mt-4 h-40 w-full"
              >
                {attendanceData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={attendanceData}
                      margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        stroke="var(--color-base-300)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 10,
                          fill: "var(--color-base-content)",
                        }}
                      />
                      <YAxis
                        domain={[0, "auto"]}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 10,
                          fill: "var(--color-base-content)",
                        }}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar
                        dataKey="averagePresent"
                        name="Present"
                        fill="var(--color-primary)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={20}
                      />
                      <Bar
                        dataKey="averageLate"
                        name="Late"
                        fill="#f59e0b"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={20}
                      />
                      <Bar
                        dataKey="averageAbsent"
                        name="Absent"
                        fill="#ef4444"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={20}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-base-content/70">
                    No attendance summary data
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-base-200 pt-2.5 text-xs text-base-content/75">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-primary" />
                    Present
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-amber-500" />
                    Late ({lateDays})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-red-500" />
                    Absent ({absences})
                  </span>
                </div>
                <span>Overtime: {overtimeHours}h</span>
              </div>

              {insights.length > 0 && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                  <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>{insights[0]}</span>
                </div>
              )}
            </>
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Recruitment pipeline"
          description={`${openVacancies} published vacancies`}
          action={
            <Link
              to={hrPaths.recruitment}
              className="link link-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              View pipeline
            </Link>
          }
        >
          <div className="mt-4 space-y-3">
            {recruitmentStages.length > 0 ? (
              recruitmentStages.map((stage) => {
                const maxCount = Math.max(
                  ...recruitmentStages.map((s) => s.count),
                  1,
                );
                return (
                  <div
                    key={stage.name}
                    className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 "
                  >
                    <span className="truncate text-base-content/80">
                      {stage.name}
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-base-200">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{
                          width: `${(stage.count / maxCount) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="text-right font-medium tabular-nums">
                      {stage.count}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="text-base-content/80 text-sm py-4 text-center">
                No recruitment data
              </p>
            )}
          </div>
        </DashboardPanel>
      </div>
    </div>
  );
}
