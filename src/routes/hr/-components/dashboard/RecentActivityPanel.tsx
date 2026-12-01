import {
  Activity,
  ArrowUpRight,
  CalendarCheck2,
  UserPlus,
  UserRound,
  UserRoundCheck,
  UserRoundX,
} from "lucide-react";
import {
  useEmployeeRecentActivity,
  type EmployeeRecentActivity,
} from "@/api/employeesApi";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import { DashboardPanel } from "./DashboardShared";

function formatActivityTime(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function activityVisual(item: EmployeeRecentActivity) {
  const type = String(item.type ?? "").toLowerCase();
  const message = String(item.message ?? "").toLowerCase();

  if (type.includes("leave")) {
    return {
      icon: <CalendarCheck2 className="size-3.5" />,
      tone: "bg-success/10 text-success",
    };
  }
  if (type.includes("employee.created")) {
    return {
      icon: <UserPlus className="size-3.5" />,
      tone: "bg-primary/10 text-primary",
    };
  }
  if (type.includes("status_changed")) {
    if (message.includes("active")) {
      return {
        icon: <UserRoundCheck className="size-3.5" />,
        tone: "bg-success/10 text-success",
      };
    }
    if (
      message.includes("suspend") ||
      message.includes("deactivat") ||
      message.includes("terminat")
    ) {
      return {
        icon: <UserRoundX className="size-3.5" />,
        tone: "bg-error/10 text-error",
      };
    }
    return {
      icon: <ArrowUpRight className="size-3.5" />,
      tone: "bg-base-200 text-base-content/80",
    };
  }
  if (type.includes("profile")) {
    return {
      icon: <UserRound className="size-3.5" />,
      tone: "bg-base-200 text-base-content/80",
    };
  }
  return {
    icon: <Activity className="size-3.5" />,
    tone: "bg-base-200 text-base-content/80",
  };
}

export default function RecentActivityPanel() {
  const recentActivityQuery = useEmployeeRecentActivity();

  return (
    <QueryCompLayout query={recentActivityQuery}>
      {(recentActivity) => (
        <DashboardPanel
          title="Recent HR activity"
          description="Latest updates from your team"
          action={<Activity className="size-4 text-base-content/80" />}
        >
          <ol className="mt-3 divide-y divide-base-200">
            {recentActivity.length > 0 ? (
              recentActivity.slice(0, 5).map((item) => {
                const visual = activityVisual(item);
                const time = formatActivityTime(item.createdAt);

                return (
                  <li
                    key={item.id}
                    className="flex items-start gap-3 py-3"
                    title={item.createdAt}
                  >
                    <span
                      className={`mt-1 flex size-6 shrink-0 items-center justify-center rounded-full ${visual.tone}`}
                    >
                      {visual.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-5 text-base-content/80">
                        {item.message ?? "Activity recorded"}
                      </span>
                      {item.actor?.name && (
                        <span className="block text-xs text-base-content/60">
                          by {item.actor.name}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 pt-0.5 text-xs text-base-content/70">
                      {time}
                    </span>
                  </li>
                );
              })
            ) : (
              <li className="py-3">
                <p className="text-base-content/80 text-sm text-center">
                  No recent activity
                </p>
              </li>
            )}
          </ol>
        </DashboardPanel>
      )}
    </QueryCompLayout>
  );
}
