import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/Headers/PageHeader";
import PageLoader from "@/components/layout/PageLoader";
import QueryCompLayout from "@/components/layout/QueryCompLayout";
import CycleSelectorSection from "./-components/CycleSelectorSection";
import ReviewCycleStepper from "./-components/ReviewCycleStepper";
import TeamGoalsSection from "./-components/TeamGoalsSection";
import AppraisalsTable from "./-components/AppraisalsTable";
import AssignGoalModal, {
  type AssignmentMode,
} from "./-components/AssignGoalModal";
import CreateCycleModal from "./-components/CreateCycleModal";
import EditGoalWeightModal from "./-components/EditGoalWeightModal";
import HrAppraisalModal from "./-components/HrAppraisalModal";
import { REVIEW_CYCLE_STEPS } from "./-components/performanceData";
import {
  toAppraisalStatus,
  type AppraisalRecord,
  type TeamGoal,
} from "./-components/types";
import { CalendarPlus, Target, Users } from "lucide-react";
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

function resolveStepIndex(cycleStage?: string): number {
  const s = (cycleStage ?? "").toLowerCase();
  if (!s) return 0;
  if (s.includes("goal")) return 0;
  if (s.includes("self")) return 1;
  if (s.includes("manager")) return 2;
  if (s.includes("calibrat")) return 3;
  if (
    s.includes("sign") ||
    s.includes("feedback") ||
    s.includes("closed") ||
    s.includes("complete")
  ) {
    return REVIEW_CYCLE_STEPS.length - 1;
  }
  return 0;
}

function RouteComponent() {
  const [isAssignGoalOpen, setIsAssignGoalOpen] = useState(false);
  const [assignGoalMode, setAssignGoalMode] =
    useState<AssignmentMode>("single");
  const [isCreateCycleOpen, setIsCreateCycleOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [selectedAppraisalId, setSelectedAppraisalId] = useState<string | null>(
    null,
  );
  const [editingWeightGoalId, setEditingWeightGoalId] = useState<string | null>(
    null,
  );

  const openAssignGoal = (mode: AssignmentMode) => {
    setAssignGoalMode(mode);
    setIsAssignGoalOpen(true);
  };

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

  const mappedTeamGoals = useMemo<TeamGoal[]>(() => {
    return (goalsQuery.data ?? []).map((g) => ({
      id: g.id,
      employeeId: g.employeeId,
      cycleId: g.cycleId ?? currentCycle?.id,
      title: g.title,
      progress: g.progress ?? 0,
      assignedTo:
        g.employeeName || employeeNameMap[g.employeeId] || g.employeeId,
      cycle: g.cycle ?? currentCycle?.name ?? "",
      category: (g.category as TeamGoal["category"]) ?? "Business",
      kpi: g.measure,
      target: g.targetValue != null ? String(g.targetValue) : undefined,
      currentValue: g.currentValue,
      targetValue: g.targetValue,
      weight: g.weight,
      due: g.dueDate,
      description: g.description,
    }));
  }, [goalsQuery.data, currentCycle?.id, currentCycle?.name, employeeNameMap]);

  const editingWeightGoal = useMemo(
    () => mappedTeamGoals.find((g) => g.id === editingWeightGoalId) ?? null,
    [mappedTeamGoals, editingWeightGoalId],
  );

  const mappedAppraisals = useMemo<AppraisalRecord[]>(() => {
    return (appraisalsQuery.data ?? []).map((a) => ({
      id: a.id,
      employee:
        a.employee ||
        (a.employeeId ? employeeNameMap[a.employeeId] : undefined) ||
        a.employeeId ||
        "Unknown",
      reviewer: a.reviewer || "—",
      rating:
        a.rating === null || a.rating === undefined || a.rating === ""
          ? "—"
          : String(a.rating),
      status: toAppraisalStatus(a.status),
      rawStatus: a.rawStatus ?? a.status,
      cycle: a.cycle ?? "",
      selfScore: a.selfScore != null ? String(a.selfScore) : undefined,
      managerScore: a.managerScore != null ? String(a.managerScore) : undefined,
      calibratedScore:
        a.calibratedScore != null ? String(a.calibratedScore) : undefined,
      selfAssessment: a.selfAssessment,
      managerComments: a.managerComments,
      signOffFeedback: a.signOffFeedback,
    }));
  }, [appraisalsQuery.data, employeeNameMap]);

  const selectedAppraisal = useMemo(
    () => mappedAppraisals.find((a) => a.id === selectedAppraisalId) ?? null,
    [mappedAppraisals, selectedAppraisalId],
  );

  const handleSelectAppraisal = (appraisal: AppraisalRecord) => {
    setSelectedAppraisalId(appraisal.id);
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
          onClick={() => openAssignGoal("bulk")}
          className="btn btn-sm btn-outline border-base-300 rounded-xl px-3.5 font-medium gap-1.5"
        >
          <Users className="size-4" />
          <span>Bulk assign</span>
        </button>

        <button
          type="button"
          onClick={() => openAssignGoal("single")}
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
                  currentStepIndex={resolveStepIndex(
                    activeCycle.stage ?? activeCycle.status,
                  )}
                  cycleName={activeCycle.name}
                  dueDate={activeCycle.dueDate}
                  onAdvanceStage={() => handleAdvanceCycleStage(activeCycle.id)}
                  isAdvancing={advanceCycle.isPending}
                />
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <QueryCompLayout query={goalsQuery}>
                  {() => (
                    <TeamGoalsSection
                      goals={mappedTeamGoals}
                      onEditWeight={(goal) => setEditingWeightGoalId(goal.id)}
                    />
                  )}
                </QueryCompLayout>

                <QueryCompLayout query={appraisalsQuery}>
                  {(appraisalsData) => {
                    const filteredIds = new Set(
                      (selectedCycleId
                        ? appraisalsData.filter(
                            (a) =>
                              !a.cycle ||
                              !activeCycle?.name ||
                              a.cycle.toLowerCase() ===
                                activeCycle.name.toLowerCase() ||
                              a.cycleId === selectedCycleId,
                          )
                        : appraisalsData
                      ).map((a) => a.id),
                    );

                    const appraisals = mappedAppraisals.filter((a) =>
                      filteredIds.has(a.id),
                    );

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
        initialMode={assignGoalMode}
      />

      <EditGoalWeightModal
        isOpen={Boolean(editingWeightGoal)}
        goal={editingWeightGoal}
        allGoals={mappedTeamGoals}
        onClose={() => setEditingWeightGoalId(null)}
      />

      <CreateCycleModal
        isOpen={isCreateCycleOpen}
        onClose={() => setIsCreateCycleOpen(false)}
        onCreated={(cycleId) => {
          if (cycleId) setSelectedCycleId(cycleId);
        }}
      />

      <HrAppraisalModal
        isOpen={Boolean(selectedAppraisal)}
        onClose={() => setSelectedAppraisalId(null)}
        appraisal={selectedAppraisal}
      />
    </div>
  );
}
