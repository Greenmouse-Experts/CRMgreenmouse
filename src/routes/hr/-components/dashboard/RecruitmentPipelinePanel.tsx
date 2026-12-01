import { Link } from "@tanstack/react-router";
import { useHrDashboard } from "@/api/hrDashboardApi";
import { useRecruitmentDashboard } from "@/api/recruitmentApi";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import { DashboardPanel, hrPaths } from "./DashboardShared";

export default function RecruitmentPipelinePanel() {
  const hrDashboardQuery = useHrDashboard();
  const recruitmentDashboardQuery = useRecruitmentDashboard();

  return (
    <QueryCompLayout query={recruitmentDashboardQuery}>
      {(recruitmentDashboard) => {
        const openVacancies = Number(
          hrDashboardQuery.data?.openVacancies?.count ??
            recruitmentDashboard.openVacancies ??
            recruitmentDashboard.openVacancyCount ??
            0,
        );

        const recruitmentStages = (
          recruitmentDashboard.pipeline ?? []
        ).map((stage) => ({
          name: String(stage.stage ?? "Unknown"),
          count: Number(stage.count ?? 0),
        }));

        return (
          <DashboardPanel
            title="Recruitment pipeline"
            description={`${openVacancies} published vacancies`}
            action={
              <Link
                to={hrPaths.recruitment}
                className="link link-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                View pipeline
              </Link>
            }
          >
            <div className="mt-4 space-y-3">
              {recruitmentStages.length > 0 ? (
                recruitmentStages.map((stage) => {
                  const maxCount = Math.max(
                    ...recruitmentStages.map((s) => s.count),
                    1,
                  );
                  return (
                    <div
                      key={stage.name}
                      className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 "
                    >
                      <span className="truncate text-base-content/80">
                        {stage.name}
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-base-200">
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{
                            width: `${(stage.count / maxCount) * 100}%`,
                          }}
                        />
                      </span>
                      <span className="text-right font-medium tabular-nums">
                        {stage.count}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-base-content/80 text-sm py-4 text-center">
                  No recruitment data
                </p>
              )}
            </div>
          </DashboardPanel>
        );
      }}
    </QueryCompLayout>
  );
}
