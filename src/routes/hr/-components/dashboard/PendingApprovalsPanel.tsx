import { Link } from "@tanstack/react-router";
import { CalendarCheck2 } from "lucide-react";
import { useLeaveRequests } from "@/api/leaveApi";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import { DashboardPanel, hrPaths } from "./DashboardShared";

const PENDING_STATUSES = new Set([
  "Pending Manager Approval",
  "Pending HR Approval",
]);

export default function PendingApprovalsPanel() {
  const leaveRequestsQuery = useLeaveRequests();

  return (
    <QueryCompLayout query={leaveRequestsQuery}>
      {(requests) => {
        const pendingApprovals = requests
          .filter((request) => PENDING_STATUSES.has(String(request.status)))
          .slice(0, 5)
          .map((request) => ({
            type: "Leave",
            person: request.emp ?? "Employee",
            detail: `${String(request.type)} · ${request.from ?? ""}–${request.to ?? ""}`,
            age: request.startDate ?? "",
            path: hrPaths.leave,
            icon: <CalendarCheck2 className="size-4" />,
          }));

        return (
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
        );
      }}
    </QueryCompLayout>
  );
}
