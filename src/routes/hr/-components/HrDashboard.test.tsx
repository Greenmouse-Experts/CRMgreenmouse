// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HrDashboard from "./HrDashboard";

const hrDashboardMock = vi.fn();
const attendanceSummaryMock = vi.fn();
const milestonesMock = vi.fn();
const recentActivityMock = vi.fn();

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

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({ user: { firstName: "Grace" } }),
}));

vi.mock("@/api/hrDashboardApi", () => ({
  useHrDashboard: () => hrDashboardMock(),
}));

vi.mock("@/api/employeesApi", () => ({
  useEmployees: () => ({ data: [], isLoading: false }),
  useUpcomingMilestones: () => milestonesMock(),
  useEmployeeRecentActivity: () => recentActivityMock(),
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

describe("HrDashboard - /hr/dashboard and attendance summary integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hrDashboardMock.mockReturnValue({ isLoading: false, data: undefined });
    milestonesMock.mockReturnValue({ isLoading: false, data: [] });
    recentActivityMock.mockReturnValue({ isLoading: false, data: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders KPI metrics from /v1/hr/dashboard", () => {
    hrDashboardMock.mockReturnValue({
      isLoading: false,
      data: {
        totalEmployees: {
          count: 6,
          previousMonthCount: 0,
          changePercent: null,
        },
        newEmployees: { count: 6, period: "2026-11" },
        attendance: { date: "2026-11-30", present: 0, absent: 3, onLeave: 0 },
        pendingLeave: { count: 1 },
        openVacancies: { count: 0 },
        upcomingBirthdays: {
          count: 0,
          window: { from: "2026-11-30", to: "2026-12-14", days: 14 },
        },
        upcomingReviews: {
          count: 3,
          cycle: {
            id: "742ae701-d8bc-452d-a073-b6cb0a542819",
            name: "test",
            dueDate: "2026-11-30",
          },
        },
        payroll: {
          status: "calculated",
          period: { start: "2026-12-01", end: "2026-12-31" },
        },
      },
    });
    attendanceSummaryMock.mockReturnValue({
      isLoading: false,
      data: {
        summary: {
          attendanceRate: 0,
          expectedDays: 3,
          attendedDays: 0,
          absences: 3,
        },
        dailyAttendance: [],
        insights: [],
      },
    });

    renderDashboard();

    expect(screen.getByText("Total Employees")).toBeTruthy();
    expect(screen.getAllByText("6").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Present Today")).toBeTruthy();
    expect(screen.getByText("Absent Today")).toBeTruthy();
    expect(screen.getByText("Pending Leave")).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("Upcoming Reviews")).toBeTruthy();
    expect(screen.getByText("Payroll Status")).toBeTruthy();
    expect(screen.getByText("Calculated")).toBeTruthy();
  });

  it("renders attendance summary metrics, dailyAttendance series, period selector, and insights from /reports/attendance-summary", () => {
    attendanceSummaryMock.mockReturnValue({
      isLoading: false,
      data: {
        period: { period: "6_months", from: "2026-07-01", to: "2026-12-01" },
        summary: {
          attendanceRate: 0,
          averageLateArrivalsPerDay: 0,
          absences: 6,
          overtimeHours: 2,
          expectedDays: 6,
          attendedDays: 0,
          lateDays: 1,
          overtimeMinutes: 120,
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
            averageAbsent: 0.1,
          },
        ],
        employees: [],
        insights: [
          {
            type: "repeated-absences",
            message: "3 employees recorded more than one unexplained absence.",
          },
        ],
      },
    });

    renderDashboard();

    expect(attendanceSummaryMock).toHaveBeenCalledWith({ period: "6_months" });
    expect(screen.getByText("Rate 0% · 0/6 days · 6 absences")).toBeTruthy();
    expect(screen.getByText("2026-07-01 – 2026-12-01")).toBeTruthy();
    expect(screen.getByText("Late (1)")).toBeTruthy();
    expect(screen.getByText("Absent (6)")).toBeTruthy();
    expect(screen.getByText("Overtime: 2h")).toBeTruthy();
    expect(
      screen.getByText(
        "3 employees recorded more than one unexplained absence.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Attended Days")).toBeTruthy();
    expect(screen.getByText("Absences")).toBeTruthy();
    expect(screen.getByText("6")).toBeTruthy();

    const charts = screen.getAllByTestId("recharts-bar");
    const attendanceChart = charts[charts.length - 1];
    expect(
      JSON.parse(attendanceChart.getAttribute("data-chart") || "[]"),
    ).toEqual([
      { day: "Mon", averagePresent: 0, averageLate: 0, averageAbsent: 0.1 },
      { day: "Tue", averagePresent: 0, averageLate: 0, averageAbsent: 0.1 },
    ]);

    const periodSelect = screen.getByLabelText("Attendance summary period");
    fireEvent.change(periodSelect, { target: { value: "3_months" } });
    expect(attendanceSummaryMock).toHaveBeenCalledWith({ period: "3_months" });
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

  it("renders upcoming milestones from the { items } payload shape", () => {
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
    milestonesMock.mockReturnValue({
      isLoading: false,
      data: [
        {
          id: "665d86f1-92f8-4f0a-9d01-d57d835d379f:birthday:2026-12-15",
          type: "birthday",
          employee: {
            id: "665d86f1-92f8-4f0a-9d01-d57d835d379f",
            name: "JAMES GREEN",
            initials: "JG",
          },
          date: "2026-12-15",
          label: "Birthday Dec 15",
          daysRemaining: 14,
        },
      ],
    });

    renderDashboard();

    expect(screen.getByText("JAMES GREEN")).toBeTruthy();
    expect(screen.getByText("JG")).toBeTruthy();
    expect(screen.getByText("Birthday Dec 15 · in 14 days")).toBeTruthy();
  });

  it("renders recent HR activity from the { items } payload shape", () => {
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
    recentActivityMock.mockReturnValue({
      isLoading: false,
      data: [
        {
          id: "619914df-319c-4cbf-9a0f-74fd7668c3b8",
          type: "employment.status_changed",
          message: "JAMES GREEN moved to active",
          employee: {
            id: "665d86f1-92f8-4f0a-9d01-d57d835d379f",
            name: "JAMES GREEN",
          },
          actor: {
            id: "44186fee-6ac8-480b-8c30-0195adf20f81",
            name: "DANIEL HR",
          },
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
      ],
    });

    renderDashboard();

    expect(screen.getByText("JAMES GREEN moved to active")).toBeTruthy();
    expect(screen.getByText("by DANIEL HR")).toBeTruthy();
    expect(screen.getByText("2h ago")).toBeTruthy();
  });
});
