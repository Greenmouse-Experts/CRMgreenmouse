import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { useEmployeeRecentActivity } from "@/api/employeesApi";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import { DashboardPanel } from "./DashboardShared";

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
      )}
    </QueryCompLayout>
  );
}
