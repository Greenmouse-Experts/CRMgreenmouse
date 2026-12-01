import type { ComponentProps } from "react";
import {
  BriefcaseBusiness,
  Cake,
  CalendarCheck2,
  CalendarClock,
  ClipboardCheck,
  UserPlus,
  UserRoundCheck,
  UserRoundX,
  Users,
  WalletCards,
} from "lucide-react";
import StatCard from "@/components/StatCard";
import type { HrDashboardOverview } from "@/api/hrDashboardApi";
import type { AttendanceSummaryResponse } from "@/api/reportsApi";

interface DashboardMetricsGridProps {
  hrDashboard?: HrDashboardOverview;
  attendanceRaw: Record<string, any>;
  attendanceMetrics?: AttendanceSummaryResponse["summary"];
  fallbackTotalEmployees: number;
  fallbackNewEmployees: number;
  approvedLeaveFromRequests: number;
  pendingLeaveFromRequests: number;
  fallbackOpenVacancies: number;
  applicantsCount: number;
  fallbackUpcomingBirthdays: number;
  fallbackUpcomingReviews: number;
}

function formatPayrollStatus(status?: string): string {
  if (!status) return "Review";
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatPayrollPeriod(
  period?: { start?: string; end?: string } | null,
): string {
  if (!period?.start) return "Current cycle";
  const parsed = new Date(period.start);
  if (Number.isNaN(parsed.getTime())) {
    return period.end ? `${period.start} – ${period.end}` : period.start;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export default function DashboardMetricsGrid({
  hrDashboard,
  attendanceRaw,
  attendanceMetrics,
  fallbackTotalEmployees,
  fallbackNewEmployees,
  approvedLeaveFromRequests,
  pendingLeaveFromRequests,
  fallbackOpenVacancies,
  applicantsCount,
  fallbackUpcomingBirthdays,
  fallbackUpcomingReviews,
}: DashboardMetricsGridProps) {
  const totalEmployees =
    hrDashboard?.totalEmployees?.count ?? fallbackTotalEmployees;
  const totalChangePercent = hrDashboard?.totalEmployees?.changePercent;
  const newEmployees =
    hrDashboard?.newEmployees?.count ?? fallbackNewEmployees;

  const hasDashboardAttendance = hrDashboard?.attendance?.present != null;
  const hasTodayPresent =
    hasDashboardAttendance ||
    attendanceRaw.presentToday != null ||
    attendanceRaw.present != null ||
    attendanceRaw.presentCount != null;
  const hasTodayAbsent =
    hrDashboard?.attendance?.absent != null ||
    attendanceRaw.absentToday != null ||
    attendanceRaw.absent != null ||
    attendanceRaw.absentCount != null;

  const presentValue = Number(
    hrDashboard?.attendance?.present ??
      (attendanceRaw.presentToday ??
        attendanceRaw.present ??
        attendanceRaw.presentCount ??
        attendanceMetrics?.attendedDays ??
        0),
  );
  const absentValue = Number(
    hrDashboard?.attendance?.absent ??
      (attendanceRaw.absentToday ??
        attendanceRaw.absent ??
        attendanceRaw.absentCount ??
        attendanceMetrics?.absences ??
        0),
  );
  const onLeaveValue = Number(
    hrDashboard?.attendance?.onLeave ??
      (approvedLeaveFromRequests ||
        (attendanceRaw.onLeave ?? attendanceRaw.onLeaveCount ?? 0)),
  );
  const pendingLeaveValue = Number(
    hrDashboard?.pendingLeave?.count ??
      (pendingLeaveFromRequests ||
        (attendanceRaw.pendingLeave ?? attendanceRaw.pendingLeaveCount ?? 0)),
  );
  const openVacanciesValue = Number(
    hrDashboard?.openVacancies?.count ?? fallbackOpenVacancies,
  );
  const upcomingBirthdaysValue = Number(
    hrDashboard?.upcomingBirthdays?.count ?? fallbackUpcomingBirthdays,
  );
  const birthdayDays = hrDashboard?.upcomingBirthdays?.window?.days ?? 14;
  const upcomingReviewsValue = Number(
    hrDashboard?.upcomingReviews?.count ?? fallbackUpcomingReviews,
  );
  const reviewCycle = hrDashboard?.upcomingReviews?.cycle;
  const payrollStatus = formatPayrollStatus(hrDashboard?.payroll?.status);
  const payrollDesc = hrDashboard?.payroll?.period
    ? formatPayrollPeriod(hrDashboard.payroll.period)
    : "Current payroll cycle";

  const attendanceRate = attendanceMetrics?.attendanceRate ?? 0;
  const expectedDays = attendanceMetrics?.expectedDays ?? 0;

  const metrics: ComponentProps<typeof StatCard>[] = [
    {
      title: "Total Employees",
      value: String(totalEmployees),
      desc:
        totalChangePercent != null
          ? `${totalChangePercent >= 0 ? "+" : ""}${totalChangePercent}% vs last month`
          : "Workforce headcount",
      icon: <Users className="size-5" />,
      variant: "primary",
    },
    {
      title: "New Employees",
      value: String(newEmployees),
      desc: hrDashboard?.newEmployees?.period ?? "This month",
      icon: <UserPlus className="size-5" />,
      variant: "info",
    },
    {
      title: hasTodayPresent ? "Present Today" : "Attended Days",
      value: String(presentValue),
      desc: hrDashboard?.attendance?.date
        ? `As of ${hrDashboard.attendance.date}`
        : attendanceMetrics
          ? `${attendanceRate}% attendance rate`
          : "Attendance",
      icon: <UserRoundCheck className="size-5" />,
      variant: "success",
    },
    {
      title: hasTodayAbsent ? "Absent Today" : "Absences",
      value: String(absentValue),
      desc: attendanceMetrics ? `${expectedDays} expected days` : "No record",
      icon: <UserRoundX className="size-5" />,
      variant: "error",
    },
    {
      title: "On Leave",
      value: String(onLeaveValue),
      desc: "Approved leave",
      icon: <CalendarCheck2 className="size-5" />,
      variant: "warning",
    },
    {
      title: "Pending Leave",
      value: String(pendingLeaveValue),
      desc: "Awaiting decision",
      icon: <CalendarClock className="size-5" />,
      variant: "warning",
    },
    {
      title: "Open Vacancies",
      value: String(openVacanciesValue),
      desc: `${applicantsCount} applicants`,
      icon: <BriefcaseBusiness className="size-5" />,
      variant: "info",
    },
    {
      title: "Upcoming Birthdays",
      value: String(upcomingBirthdaysValue),
      desc: `Next ${birthdayDays} days`,
      icon: <Cake className="size-5" />,
      variant: "primary",
    },
    {
      title: "Upcoming Reviews",
      value: String(upcomingReviewsValue),
      desc: reviewCycle?.name
        ? `${reviewCycle.name}${reviewCycle.dueDate ? ` · due ${reviewCycle.dueDate}` : ""}`
        : "This cycle",
      icon: <ClipboardCheck className="size-5" />,
      variant: "default",
    },
    {
      title: "Payroll Status",
      value: payrollStatus,
      desc: payrollDesc,
      icon: <WalletCards className="size-5" />,
      variant:
        hrDashboard?.payroll?.status?.toLowerCase() === "paid" ||
        hrDashboard?.payroll?.status?.toLowerCase() === "approved"
          ? "success"
          : "warning",
    },
  ];

  return (
    <section
      aria-label="Workforce summary"
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4"
    >
      {metrics.map((metric) => (
        <StatCard key={metric.title} {...metric} />
      ))}
    </section>
  );
}
