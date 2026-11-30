import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/Headers/PageHeader";
import PageLoader from "@/components/layout/PageLoader";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import CycleSelectorSection from "./-components/CycleSelectorSection";
import ReviewCycleStepper from "./-components/ReviewCycleStepper";
import TeamGoalsSection from "./-components/TeamGoalsSection";
import AppraisalsTable from "./-components/AppraisalsTable";
import AssignGoalModal from "./-components/AssignGoalModal";
import CreateCycleModal from "./-components/CreateCycleModal";
import { REVIEW_CYCLE_STEPS } from "./-components/performanceData";
import type { AppraisalRecord, TeamGoal } from "./-components/types";
import { CalendarPlus, Target } from "lucide-react";
import { toast } from "sonner";
import {
  useAdvancePerformanceCycle,
  usePerformanceAppraisals,
  usePerformanceCycles,
  usePerformanceGoals,
} from "@/api/performanceApi";
import { useEmployees } from "@/api/employeesApi";
import { employeeDisplayName } from "@/routes/hr/onboarding/-components/mappers";
import { extract_message } from "@/helpers/errors";

export const Route = createFileRoute("/hr/performance/")({
  component: RouteComponent,
});

function resolveStepIndex(cycleStatus?: string): number {
  const s = (cycleStatus ?? "").toLowerCase();
  if (!s) return 0;
  if (s.includes("goal")) return 0;
  if (s.includes("self")) return 1;
  if (s.includes("manager")) return 2;
  if (s.includes("calibrat")) return 3;
  if (s.includes("sign") || s.includes("feedback") || s.includes("closed")) {
    return REVIEW_CYCLE_STEPS.length - 1;
  }
  return 0;
}

/** Map the raw workflow status (e.g. "goal_setting") to the UI label. */
function toAppraisalStatus(status?: string): AppraisalRecord["status"] {
  const s = (status ?? "").toLowerCase().replace(/[\s-]+/g, "_");
  if (!s) return "Pending";
  if (s.includes("goal")) return "Goal Setting";
  if (
    s.includes("complete") ||
    s === "signed_off" ||
    s === "closed" ||
    s === "done"
  ) {
    return "Completed";
  }
  if (
    s.includes("self") ||
    s.includes("manager") ||
    s.includes("calibrat") ||
    s.includes("progress") ||
    s.includes("review")
  ) {
    return "In Progress";
  }
  return "Pending";
}

function RouteComponent() {
  const [isAssignGoalOpen, setIsAssignGoalOpen] = useState(false);
  const [isCreateCycleOpen, setIsCreateCycleOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);

  const cyclesQuery = usePerformanceCycles();
  const appraisalsQuery = usePerformanceAppraisals();
  const employeesQuery = useEmployees();
  const advanceCycle = useAdvancePerformanceCycle();

  const cycles = cyclesQuery.data ?? [];
  const currentCycle =
    cycles.find((c) => c.id === selectedCycleId) ?? cycles[0] ?? null;

  const goalsQuery = usePerformanceGoals(currentCycle?.id ?? undefined);

  const employeeOptions = useMemo(
    () =>
      (employeesQuery.data ?? []).map((emp) => ({
        id: emp.id,
        name: employeeDisplayName(emp),
      })),
    [employeesQuery.data],
  );

  const employeeNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const emp of employeeOptions) {
      map[emp.id] = emp.name;
    }
    return map;
  }, [employeeOptions]);

  const handleSelectAppraisal = (appraisal: AppraisalRecord) => {
    toast.info(`${appraisal.employee} · ${appraisal.cycle || "Review"}`, {
      description: `Reviewer: ${appraisal.reviewer} · Status: ${appraisal.status} · Rating: ${appraisal.rating}`,
    });
  };

  const handleAdvanceCycleStage = async (cycleId: string) => {
    if (advanceCycle.isPending) return;
    try {
      await toast
        .promise(advanceCycle.mutateAsync(cycleId), {
          loading: "Advancing review cycle stage...",
          success: "Review cycle moved to the next stage",
          error: (error) => extract_message(error),
        })
        .unwrap();
    } catch {
      // Handled by toast.promise
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Performance"
        description="Manage review cycles, assign team goals, and track employee appraisals."
      >
        <button
          type="button"
          onClick={() => setIsCreateCycleOpen(true)}
          className="btn btn-sm btn-outline border-base-300 rounded-xl px-3.5 font-medium gap-1.5"
        >
          <CalendarPlus className="size-4" />
          <span>New cycle</span>
        </button>

        <button
          type="button"
          onClick={() => setIsAssignGoalOpen(true)}
          className="btn btn-sm bg-primary text-primary-content hover:bg-primary/90 border-0 rounded-xl px-4 font-medium gap-1.5 shadow-sm shadow-primary/20"
        >
          <Target className="size-4" />
          <span>Assign goal</span>
        </button>
      </PageHeader>

      <PageLoader
        query={cyclesQuery}
        loadingText="Loading performance cycles..."
        emptyState={{
          title: "No review cycles yet",
          description:
            "Create your first performance review cycle to assign goals and track appraisals.",
          actionText: "Create Review Cycle",
          onAction: () => setIsCreateCycleOpen(true),
        }}
      >
        {(loadedCycles) => {
          const activeCycle =
            loadedCycles.find((c) => c.id === selectedCycleId) ??
            loadedCycles[0];

          return (
            <div className="space-y-6">
              <CycleSelectorSection
                cycles={loadedCycles}
                selectedCycleId={selectedCycleId}
                activeCycleId={activeCycle?.id}
                onSelectCycle={setSelectedCycleId}
              />

              {activeCycle && (
                <ReviewCycleStepper
                  currentStepIndex={resolveStepIndex(activeCycle.status)}
                  cycleName={activeCycle.name}
                  dueDate={activeCycle.dueDate}
                  onAdvanceStage={() => handleAdvanceCycleStage(activeCycle.id)}
                  isAdvancing={advanceCycle.isPending}
                />
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <QueryCompLayout query={goalsQuery}>
                  {(goalsData) => {
                    const teamGoals: TeamGoal[] = goalsData.map((g) => ({
                      id: g.id,
                      title: g.title,
                      progress: g.progress ?? 0,
                      assignedTo: employeeNameMap[g.employeeId] ?? g.employeeId,
                      cycle: g.cycle ?? activeCycle?.name ?? "",
                      category:
                        (g.category as TeamGoal["category"]) ?? "Business",
                      kpi: g.measure,
                      target:
                        g.targetValue != null
                          ? String(g.targetValue)
                          : undefined,
                      weight: g.weight,
                      due: g.dueDate,
                    }));
                    return <TeamGoalsSection goals={teamGoals} />;
                  }}
                </QueryCompLayout>

                <QueryCompLayout query={appraisalsQuery}>
                  {(appraisalsData) => {
                    const filteredAppraisals = selectedCycleId
                      ? appraisalsData.filter(
                          (a) =>
                            !a.cycle ||
                            !activeCycle?.name ||
                            a.cycle.toLowerCase() ===
                              activeCycle.name.toLowerCase() ||
                            a.cycleId === selectedCycleId,
                        )
                      : appraisalsData;

                    const appraisals: AppraisalRecord[] =
                      filteredAppraisals.map((a) => ({
                        id: a.id,
                        employee:
                          a.employee ||
                          (a.employeeId
                            ? employeeNameMap[a.employeeId]
                            : undefined) ||
                          a.employeeId ||
                          "Unknown",
                        reviewer: a.reviewer || "—",
                        rating:
                          a.rating === null ||
                          a.rating === undefined ||
                          a.rating === ""
                            ? "—"
                            : String(a.rating),
                        status: toAppraisalStatus(a.status),
                        cycle: a.cycle ?? "",
                        selfScore:
                          a.selfScore != null
                            ? String(a.selfScore)
                            : undefined,
                        managerScore:
                          a.managerScore != null
                            ? String(a.managerScore)
                            : undefined,
                      }));

                    return (
                      <AppraisalsTable
                        appraisals={appraisals}
                        onSelectAppraisal={handleSelectAppraisal}
                      />
                    );
                  }}
                </QueryCompLayout>
              </div>
            </div>
          );
        }}
      </PageLoader>

      <AssignGoalModal
        isOpen={isAssignGoalOpen}
        onClose={() => setIsAssignGoalOpen(false)}
        cycles={cycles}
        cycle={currentCycle}
        employees={employeeOptions}
        isLoadingEmployees={employeesQuery.isLoading}
        onOpenCreateCycle={() => setIsCreateCycleOpen(true)}
      />

      <CreateCycleModal
        isOpen={isCreateCycleOpen}
        onClose={() => setIsCreateCycleOpen(false)}
        onCreated={(cycleId) => {
          if (cycleId) setSelectedCycleId(cycleId);
        }}
      />
    </div>
  );
}
