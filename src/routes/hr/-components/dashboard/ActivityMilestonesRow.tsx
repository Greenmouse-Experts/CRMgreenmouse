import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Cake,
  Check,
  FileText,
} from "lucide-react";
import { DashboardPanel, hrPaths } from "./DashboardShared";

interface ActivityMilestonesRowProps {
  milestones: any[];
  recentActivity: any[];
}

export default function ActivityMilestonesRow({
  milestones,
  recentActivity,
}: ActivityMilestonesRowProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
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
                key={String(milestone.id ?? milestone.name ?? idx)}
                className="flex items-center gap-3 py-3"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10  font-semibold text-primary">
                  {String(
                    milestone.initials ?? milestone.name?.charAt(0) ?? "?",
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {milestone.name}
                  </span>
                  <span className="block  text-base-content/80">
                    {milestone.detail}
                  </span>
                </span>
                {String(milestone.icon).toLowerCase() === "cake" ? (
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

      <DashboardPanel
        title="Recent HR activity"
        description="Latest updates from your team"
        action={<Activity className="size-4 text-base-content/80" />}
      >
        <ol className="mt-3 divide-y divide-base-200">
          {recentActivity.length > 0 ? (
            recentActivity.map((item, index) => (
              <li
                key={String(item.id ?? item.text ?? index)}
                className="flex items-start gap-3 py-3"
              >
                <span
                  className={`mt-1 flex size-6 shrink-0 items-center justify-center rounded-full ${
                    index === 0
                      ? "bg-success/10 text-success"
                      : "bg-base-200 text-base-content/80"
                  }`}
                >
                  {index === 0 ? (
                    <Check className="size-3.5" />
                  ) : index === 2 ? (
                    <ArrowUpRight className="size-3.5" />
                  ) : (
                    <ArrowDownRight className="size-3.5" />
                  )}
                </span>
                <span className="min-w-0 flex-1 text-sm leading-5 text-base-content/80">
                  {item.text ?? item.description ?? String(item)}
                </span>
                <span className="shrink-0 pt-0.5  text-base-content/80">
                  {item.time ?? item.createdAt ?? ""}
                </span>
              </li>
            ))
          ) : (
            <li className="py-3">
              <p className="text-base-content/80 text-sm text-center">
                No recent activity
              </p>
            </li>
          )}
        </ol>
      </DashboardPanel>
    </div>
  );
}
