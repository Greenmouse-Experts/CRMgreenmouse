// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HrDashboard from "./HrDashboard";

const attendanceSummaryMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  LineChart: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  BarChart: ({
    data,
    children,
  }: {
    data: unknown[];
    children: React.ReactNode;
  }) => (
    <div data-testid="recharts-bar" data-chart={JSON.stringify(data)}>
      {children}
    </div>
  ),
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  Line: () => null,
  Bar: () => null,
}));

vi.mock("@/api/employeesApi", () => ({
  useEmployees: () => ({ data: [], isLoading: false }),
  useUpcomingMilestones: () => ({ data: [], isLoading: false }),
  useEmployeeRecentActivity: () => ({ data: [], isLoading: false }),
  useEmployeeOrganization: () => ({
    data: { departments: [] },
    isLoading: false,
  }),
}));

vi.mock("@/api/attendanceApi", () => ({
  useAttendanceDashboard: () => ({ data: {}, isLoading: false }),
}));

vi.mock("@/api/recruitmentApi", () => ({
  useRecruitmentDashboard: () => ({ data: {}, isLoading: false }),
}));

vi.mock("@/api/leaveApi", () => ({
  useLeaveRequests: () => ({ data: [], isLoading: false }),
}));

vi.mock("@/api/reportsApi", () => ({
  useAttendanceSummaryReport: (params: unknown) =>
    attendanceSummaryMock(params),
}));

const renderDashboard = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <HrDashboard />
    </QueryClientProvider>,
  );
};

describe("HrDashboard - attendance summary integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders attendance summary metrics and dailyAttendance series from /reports/attendance-summary", () => {
    attendanceSummaryMock.mockReturnValue({
      isLoading: false,
      data: {
        period: { period: "6_months", from: "2026-06-01", to: "2026-11-30" },
        summary: {
          attendanceRate: 0,
          averageLateArrivalsPerDay: 0,
          absences: 3,
          overtimeHours: 0,
          expectedDays: 3,
          attendedDays: 0,
          lateDays: 0,
          overtimeMinutes: 0,
        },
        dailyAttendance: [
          {
            dayOfWeek: 1,
            day: "Mon",
            averagePresent: 0,
            averageLate: 0,
            averageAbsent: 0.1,
          },
          {
            dayOfWeek: 2,
            day: "Tue",
            averagePresent: 0,
            averageLate: 0,
            averageAbsent: 0,
          },
        ],
        employees: [],
        insights: [],
      },
    });

    renderDashboard();

    expect(attendanceSummaryMock).toHaveBeenCalledWith({ period: "6_months" });
    expect(screen.getByText("Rate 0% · 0/3 days · 3 absences")).toBeTruthy();
    expect(screen.getByText("Attended Days")).toBeTruthy();
    expect(screen.getByText("Absences")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();

    const charts = screen.getAllByTestId("recharts-bar");
    const attendanceChart = charts[charts.length - 1];
    expect(
      JSON.parse(attendanceChart.getAttribute("data-chart") || "[]"),
    ).toEqual([
      { day: "Mon", averagePresent: 0, averageLate: 0, averageAbsent: 0.1 },
      { day: "Tue", averagePresent: 0, averageLate: 0, averageAbsent: 0 },
    ]);
  });

  it("renders empty placeholder when dailyAttendance is empty without falling back to dummy numbers", () => {
    attendanceSummaryMock.mockReturnValue({
      isLoading: false,
      data: {
        summary: {
          attendanceRate: 0,
          absences: 0,
          expectedDays: 0,
          attendedDays: 0,
        },
        dailyAttendance: [],
        insights: [],
      },
    });

    renderDashboard();

    expect(screen.getByText("No attendance summary data")).toBeTruthy();
  });
});
