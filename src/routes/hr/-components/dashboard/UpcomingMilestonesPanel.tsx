import { Link } from "@tanstack/react-router";
import { Cake, FileText } from "lucide-react";
import {
  useUpcomingMilestones,
  type UpcomingMilestone,
} from "@/api/employeesApi";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import { DashboardPanel, hrPaths } from "./DashboardShared";

function initialsFor(milestone: UpcomingMilestone): string {
  if (milestone.employee?.initials) return milestone.employee.initials;
  const parts = (milestone.employee?.name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function labelFor(milestone: UpcomingMilestone): string {
  const type = String(milestone.type ?? "milestone").replace(/_/g, " ");
  if (milestone.label) {
    const days = milestone.daysRemaining;
    return `${milestone.label}${days != null ? ` · in ${days} day${days === 1 ? "" : "s"}` : ""}`;
  }
  const date = milestone.date ? ` ${milestone.date}` : "";
  return `${type.charAt(0).toUpperCase()}${type.slice(1)}${date}`;
}

export default function UpcomingMilestonesPanel() {
  const milestonesQuery = useUpcomingMilestones();

  return (
    <QueryCompLayout query={milestonesQuery}>
      {(milestones) => (
        <DashboardPanel
          title="Upcoming milestones"
          description="Birthdays and important dates"
          action={
            <Link
              to={hrPaths.employees}
              className="link link-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              View employees
            </Link>
          }
        >
          <div className="mt-3 divide-y divide-base-200">
            {milestones.length > 0 ? (
              milestones.map((milestone, idx) => (
                <div
                  key={milestone.id ?? `${milestone.type}-${idx}`}
                  className="flex items-center gap-3 py-3"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10  font-semibold text-primary">
                    {initialsFor(milestone)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {milestone.employee?.name ?? "Employee"}
                    </span>
                    <span className="block  text-base-content/80">
                      {labelFor(milestone)}
                    </span>
                  </span>
                  {String(milestone.type).toLowerCase() === "birthday" ? (
                    <Cake className="size-4 text-secondary" />
                  ) : (
                    <FileText className="size-4 text-base-content/80" />
                  )}
                </div>
              ))
            ) : (
              <p className="text-base-content/80 text-sm py-4 text-center">
                No upcoming milestones
              </p>
            )}
          </div>
        </DashboardPanel>
      )}
    </QueryCompLayout>
  );
}
