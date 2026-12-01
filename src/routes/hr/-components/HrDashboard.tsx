import { Link } from "@tanstack/react-router";
import {
  CalendarCheck2,
  CircleAlert,
  FileText,
  UserPlus,
  Users,
} from "lucide-react";
import PageHeader from "@/components/Headers/PageHeader";
import StatCard from "@/components/StatCard";
import { useAttendanceDashboard } from "@/api/attendanceApi";
import {
  useEmployeeOrganization,
  useEmployeeRecentActivity,
  useEmployees,
  useUpcomingMilestones,
} from "@/api/employeesApi";
import { useHrDashboard } from "@/api/hrDashboardApi";
import { useLeaveRequests } from "@/api/leaveApi";
import { useRecruitmentDashboard } from "@/api/recruitmentApi";
import { useAttendanceSummaryReport } from "@/api/reportsApi";
import { get_user_value } from "@/store/authStore";
import { hrPaths } from "./dashboard/DashboardShared";
import DashboardMetricsGrid from "./dashboard/DashboardMetricsGrid";
import WorkforceChartsRow from "./dashboard/WorkforceChartsRow";
import OperationsRow from "./dashboard/OperationsRow";
import ActivityMilestonesRow from "./dashboard/ActivityMilestonesRow";
import QuickActionsPanel from "./dashboard/QuickActionsPanel";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function HrDashboard() {
  const today = new Date();
  const greeting =
    today.getHours() < 12
      ? "Good morning"
      : today.getHours() < 17
        ? "Good afternoon"
        : "Good evening";
  const dateLabel = today.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const firstName = get_user_value()?.user?.firstName || "Grace";

  const hrDashboardQuery = useHrDashboard();
  const employeesQuery = useEmployees();
  const attendanceDashboardQuery = useAttendanceDashboard();
  const attendanceSummaryQuery = useAttendanceSummaryReport({
    period: "6_months",
  });
  const recruitmentDashboardQuery = useRecruitmentDashboard();
  const leaveRequestsQuery = useLeaveRequests();
  const milestonesQuery = useUpcomingMilestones();
  const recentActivityQuery = useEmployeeRecentActivity();
  const organizationQuery = useEmployeeOrganization();

  const hrDashboard = hrDashboardQuery.data;
  const employees = employeesQuery.data ?? [];
  const totalEmployees = employees.length;

  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const newEmployees = employees.filter((e) => {
    const start = e.startDate || e.createdAt;
    if (!start) return false;
    const d = new Date(start);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).length;

  const attendanceRaw: Record<string, any> = (attendanceDashboardQuery.data ??
    {}) as Record<string, any>;
  const attendanceSummary = attendanceSummaryQuery.data;
  const attendanceMetrics = attendanceSummary?.summary;
  const recruitmentRaw: Record<string, any> = (recruitmentDashboardQuery.data ??
    {}) as Record<string, any>;

  const leaveRequests = leaveRequestsQuery.data ?? [];
  const pendingLeaveFromRequests = leaveRequests.filter(
    (l) =>
      String(l.status) === "Pending Manager Approval" ||
      String(l.status) === "Pending HR Approval",
  ).length;
  const approvedLeaveFromRequests = leaveRequests.filter(
    (l) => String(l.status) === "Approved",
  ).length;

  const openVacancies = Number(
    hrDashboard?.openVacancies?.count ??
      recruitmentRaw.openVacancies ??
      recruitmentRaw.openVacancyCount ??
      0,
  );
  const applicants = Number(
    recruitmentRaw.applicants ?? recruitmentRaw.applicantCount ?? 0,
  );
  const pipeline = recruitmentRaw.pipeline ?? [];

  const milestones = milestonesQuery.data ?? [];
  const upcomingBirthdays = milestones.filter((m) =>
    String(m.detail ?? "")
      .toLowerCase()
      .includes("birthday"),
  ).length;
  const upcomingReviews = milestones.filter((m) => {
    const detail = String(m.detail ?? "").toLowerCase();
    return detail.includes("review") || detail.includes("probation");
  }).length;

  const recentActivity = recentActivityQuery.data ?? [];

  const departments = organizationQuery.data?.departments ?? [];
  const departmentData = departments.map((dept) => {
    const deptName = String(dept.name ?? "");
    const count = employees.filter((e) => {
      const deptVal = e.department;
      const deptStr =
        typeof deptVal === "string" ? deptVal : (deptVal?.name ?? "");
      return deptStr === deptName;
    }).length;
    return { name: deptName, employees: count };
  });

  const pendingApprovals = leaveRequests
    .filter(
      (l) =>
        String(l.status) === "Pending Manager Approval" ||
        String(l.status) === "Pending HR Approval",
    )
    .slice(0, 5)
    .map((l) => ({
      type: "Leave",
      person: l.emp ?? "Employee",
      detail: `${String(l.type)} · ${l.from ?? ""}–${l.to ?? ""}`,
      age: l.startDate ?? "",
      path: hrPaths.leave,
      icon: <CalendarCheck2 className="size-4" />,
    }));

  const headcountData: Array<{ month: string; employees: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(today);
    d.setMonth(d.getMonth() - i);
    const mIdx = d.getMonth();
    const mLabel = MONTH_LABELS[mIdx];
    const count = employees.filter((e) => {
      const start = e.startDate || e.createdAt;
      if (!start) return false;
      const sd = new Date(start);
      return sd.getMonth() === mIdx && sd.getFullYear() === d.getFullYear();
    }).length;
    headcountData.push({ month: mLabel, employees: count });
  }

  const recruitmentStages: Array<{ name: string; count: number }> =
    pipeline.map((stage: any) => ({
      name: String(stage.stage ?? "Unknown"),
      count: Number(stage.count ?? 0),
    }));

  const attendanceData = [...(attendanceSummary?.dailyAttendance ?? [])]
    .sort((a, b) => (a.dayOfWeek ?? 0) - (b.dayOfWeek ?? 0))
    .map((item) => ({
      day: item.day,
      averagePresent: Number(item.averagePresent ?? 0),
      averageLate: Number(item.averageLate ?? 0),
      averageAbsent: Number(item.averageAbsent ?? 0),
    }));

  const isLoading =
    hrDashboardQuery.isLoading ||
    employeesQuery.isLoading ||
    attendanceDashboardQuery.isLoading ||
    attendanceSummaryQuery.isLoading ||
    recruitmentDashboardQuery.isLoading ||
    leaveRequestsQuery.isLoading ||
    milestonesQuery.isLoading ||
    recentActivityQuery.isLoading ||
    organizationQuery.isLoading;

  const headerActions = (
    <>
      <Link to={hrPaths.reports} className="btn btn-outline btn-sm sm:btn-md">
        <FileText className="size-4" />
        Generate report
      </Link>
      <Link to={hrPaths.employees} className="btn btn-primary btn-sm sm:btn-md">
        <UserPlus className="size-4" />
        Add employee
      </Link>
    </>
  );

  if (isLoading) {
    return (
      <div className="space-y-5 pb-8">
        <PageHeader
          title={`${greeting}, ${firstName}`}
          description="Here's what's happening across your workforce today."
        >
          {headerActions}
        </PageHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-base-content/65">{dateLabel}</p>
          <span className="badge badge-ghost gap-1.5 ">
            <CircleAlert className="size-3.5" />
            Loading workforce data…
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 2xl:grid-cols-5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <StatCard
              key={i}
              title={`Stat ${i}`}
              value="—"
              desc="Loading"
              icon={<Users className="size-5" />}
              variant="default"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={`${greeting}, ${firstName}`}
        description="Here's what's happening across your workforce today."
      >
        {headerActions}
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-base-content/65">{dateLabel}</p>
        <span className="badge badge-ghost gap-1.5 ">
          <CircleAlert className="size-3.5" />
          Live workforce data
        </span>
      </div>

      <DashboardMetricsGrid
        hrDashboard={hrDashboard}
        attendanceRaw={attendanceRaw}
        attendanceMetrics={attendanceMetrics}
        fallbackTotalEmployees={totalEmployees}
        fallbackNewEmployees={newEmployees}
        approvedLeaveFromRequests={approvedLeaveFromRequests}
        pendingLeaveFromRequests={pendingLeaveFromRequests}
        fallbackOpenVacancies={openVacancies}
        applicantsCount={applicants}
        fallbackUpcomingBirthdays={upcomingBirthdays}
        fallbackUpcomingReviews={upcomingReviews}
      />

      <WorkforceChartsRow
        headcountData={headcountData}
        departmentData={departmentData}
      />

      <OperationsRow
        pendingApprovals={pendingApprovals}
        attendanceMetrics={attendanceMetrics}
        attendanceData={attendanceData}
        openVacancies={openVacancies}
        recruitmentStages={recruitmentStages}
      />

      <ActivityMilestonesRow
        milestones={milestones}
        recentActivity={recentActivity}
      />

      <QuickActionsPanel />
    </div>
  );
}
