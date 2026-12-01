import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  CalendarCheck2,
  FileText,
  UserPlus,
  WalletCards,
} from "lucide-react";

export const hrPaths: Record<
  "employees" | "reports" | "attendance" | "recruitment" | "leave" | "payroll",
  string
> = {
  employees: "/hr/staffs",
  reports: "/hr/reports",
  attendance: "/hr/attendance",
  recruitment: "/hr/recruitment",
  leave: "/hr/leave",
  payroll: "/hr/payroll",
};

export const quickActions = [
  { label: "Add employee", path: hrPaths.employees, icon: <UserPlus /> },
  {
    label: "Create vacancy",
    path: hrPaths.recruitment,
    icon: <BriefcaseBusiness />,
  },
  { label: "Review leave", path: hrPaths.leave, icon: <CalendarCheck2 /> },
  { label: "Open payroll", path: hrPaths.payroll, icon: <WalletCards /> },
  { label: "Generate reports", path: hrPaths.reports, icon: <FileText /> },
];

export function DashboardPanel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl bg-base-100 p-4 shadow-sm sm:p-5 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-base-content">{title}</h2>
          {description && (
            <p className="mt-1  text-base-content/80">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number; name?: string; color?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-base-300 bg-base-100 px-3 py-2  shadow-lg">
      <p className="mb-1 font-medium text-base-content">{label}</p>
      {payload.map((item) => {
        const isAttendanceSeries =
          item.name === "Present" ||
          item.name === "Late" ||
          item.name === "Absent";
        return (
          <p key={item.name} style={{ color: item.color }}>
            {isAttendanceSeries
              ? `${item.name}: ${item.value ?? 0}`
              : `${item.value ?? 0}${item.name === "attendance" ? "%" : " employees"}`}
          </p>
        );
      })}
    </div>
  );
}
