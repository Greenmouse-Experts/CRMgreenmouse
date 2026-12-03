import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/Headers/PageHeader";
import PageLoader from "@/components/layout/PageLoader";
import CycleSelectorSection from "@/routes/hr/performance/-components/CycleSelectorSection";
import ReviewCycleStepper from "@/routes/hr/performance/-components/ReviewCycleStepper";
import PersonalPerformanceStats from "./-components/PersonalPerformanceStats";
import PerformanceAnalysisCharts from "./-components/PerformanceAnalysisCharts";
import PersonalGoalsSection from "./-components/PersonalGoalsSection";
import PersonalAppraisalsSection, {
  type PersonalAppraisalItem,
} from "./-components/PersonalAppraisalsSection";
import AppraisalDetailModal from "./-components/AppraisalDetailModal";
import { useCurrentStaffIdentity } from "../-components/useCurrentStaffIdentity";
import {
  filterPersonalAppraisals,
  filterPersonalGoals,
} from "../-components/staffScoping";
import {
  toAppraisalStatus,
  type TeamGoal,
} from "@/routes/hr/performance/-components/types";
import {
  type PerformanceCycle,
  usePerformanceAppraisals,
  usePerformanceCycles,
  usePerformanceGoalsForCycles,
  useUpdateGoalProgress,
} from "@/api/performanceApi";
import { REVIEW_CYCLE_STEPS } from "@/routes/hr/performance/-components/performanceData";
import { extract_message } from "@/helpers/errors";

export const Route = createFileRoute("/staff/performance/")({
  component: RouteComponent,
});

function resolveStepIndex(cycleStage?: string): number {
  const s = (cycleStage ?? "").toLowerCase();
  if (!s) return 1;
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
  return 1;
}

function resolveLatestCycle(
  cycles: PerformanceCycle[],
): PerformanceCycle | null {
  if (cycles.length === 0) return null;
  return [...cycles].sort((a, b) => {
    const aTime = Date.parse(String(a.createdAt ?? a.startDate ?? "")) || 0;
    const bTime = Date.parse(String(b.createdAt ?? b.startDate ?? "")) || 0;
    return bTime - aTime;
  })[0];
}

function RouteComponent() {
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [selectedAppraisalId, setSelectedAppraisalId] = useState<string | null>(
    null,
  );

  const { identity, isLoading: identityLoading } = useCurrentStaffIdentity();
  const cyclesQuery = usePerformanceCycles();
  const appraisalsQuery = usePerformanceAppraisals(
    selectedCycleId ?? undefined,
  );
  const updateGoalProgress = useUpdateGoalProgress();

  const cycles = cyclesQuery.data ?? [];
  const selectedCycle = useMemo(
    () =>
      selectedCycleId
        ? (cycles.find((c) => c.id === selectedCycleId) ?? null)
        : null,
    [cycles, selectedCycleId],
  );
  const latestCycle = useMemo(() => resolveLatestCycle(cycles), [cycles]);
  const displayCycle = selectedCycle ?? latestCycle;

  const targetGoalCycles = useMemo(() => {
    if (selectedCycle) return [selectedCycle];
    if (selectedCycleId) return [{ id: selectedCycleId } as PerformanceCycle];
    return cycles;
  }, [cycles, selectedCycle, selectedCycleId]);

  const goalsQuery = usePerformanceGoalsForCycles(targetGoalCycles);

  const personalGoals = useMemo(() => {
    const scoped = filterPersonalGoals(goalsQuery.data ?? [], identity);
    return scoped.map((g) => ({
      id: g.id,
      title: g.title,
      progress: g.progress ?? 0,
      assignedTo: g.employeeName || g.employeeId,
      cycle: g.cycle || selectedCycle?.name || "",
      category: (g.category as TeamGoal["category"]) ?? "Business",
      kpi: g.measure,
      target: g.targetValue != null ? String(g.targetValue) : undefined,
      weight: g.weight,
      due: g.dueDate,
      currentValue: g.currentValue,
      targetValue: g.targetValue,
      description: g.description,
    }));
  }, [goalsQuery.data, identity, selectedCycle?.name]);

  const personalAppraisals: PersonalAppraisalItem[] = useMemo(() => {
    const scoped = filterPersonalAppraisals(
      appraisalsQuery.data ?? [],
      identity,
    );
    const filteredByCycle = selectedCycleId
      ? scoped.filter((a) => {
          if (a.cycleId) return a.cycleId === selectedCycleId;
          if (a.cycle && selectedCycle?.name) {
            return a.cycle.toLowerCase() === selectedCycle.name.toLowerCase();
          }
          return false;
        })
      : scoped;

    return filteredByCycle.map((a) => ({
      id: a.id,
      employee: a.employee || identity.fullName,
      reviewer: a.reviewer || "Line Manager",
      rating: a.rating != null && a.rating !== "" ? String(a.rating) : "—",
      status: toAppraisalStatus(a.status),
      rawStatus: a.rawStatus ?? a.status,
      cycle: a.cycle || selectedCycle?.name || "Current Cycle",
      selfScore: a.selfScore != null ? String(a.selfScore) : undefined,
      managerScore: a.managerScore != null ? String(a.managerScore) : undefined,
      calibratedScore:
        a.calibratedScore != null ? String(a.calibratedScore) : undefined,
      selfAssessment: a.selfAssessment,
      managerComments: a.managerComments,
      signOffFeedback: a.signOffFeedback,
    }));
  }, [appraisalsQuery.data, identity, selectedCycleId, selectedCycle?.name]);

  const selectedAppraisal = useMemo(
    () => personalAppraisals.find((a) => a.id === selectedAppraisalId) ?? null,
    [personalAppraisals, selectedAppraisalId],
  );

  const handleUpdateGoalProgress = async ({
    goalId,
    currentValue,
    progressNote,
  }: {
    goalId: string;
    currentValue: number;
    progressNote?: string;
  }) => {
    await updateGoalProgress.mutateAsync({
      goalId,
      currentValue,
      progressNote,
    });
  };

  if (identityLoading) {
    return (
      <div className="space-y-6 pb-12">
        <PageHeader
          title="My Performance"
          description="Loading your performance analysis and reviews..."
        />
        <div className="card bg-base-100 border border-base-200 p-12 text-center max-w-lg mx-auto">
          <span className="loading loading-spinner loading-lg mx-auto mb-4" />
          <p className="text-base-content/80">Loading performance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="My Performance"
        description={
          selectedCycle
            ? `${selectedCycle.name} review cycle · due ${selectedCycle.dueDate}`
            : displayCycle
              ? `Showing goals & reviews across ${cycles.length} ${cycles.length === 1 ? "cycle" : "cycles"} · Latest: ${displayCycle.name}`
              : "Personal goal attainment, KPI analysis, and appraisal reviews."
        }
      />

      <PageLoader
        query={cyclesQuery}
        loadingText="Loading performance cycles..."
        emptyState={{
          title: "No review cycles yet",
          description:
            "Performance review cycles created by HR will appear here once active.",
        }}
      >
        {(loadedCycles) => (
          <div className="space-y-6">
            <CycleSelectorSection
              cycles={loadedCycles}
              selectedCycleId={selectedCycleId}
              activeCycleId={displayCycle?.id}
              onSelectCycle={setSelectedCycleId}
              allCyclesDescription="Showing your goals and appraisals across all review cycles. Select a cycle card to filter."
            />

            <PersonalPerformanceStats
              goals={personalGoals}
              appraisals={personalAppraisals}
            />

            {displayCycle && (
              <ReviewCycleStepper
                currentStepIndex={resolveStepIndex(
                  displayCycle.stage ?? displayCycle.status,
                )}
                cycleName={displayCycle.name}
                dueDate={displayCycle.dueDate}
              />
            )}

            <PerformanceAnalysisCharts
              goals={personalGoals}
              appraisals={personalAppraisals}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <PersonalGoalsSection
                goals={personalGoals}
                isLoading={goalsQuery.isLoading}
                error={
                  goalsQuery.isError && goalsQuery.error
                    ? extract_message(goalsQuery.error)
                    : null
                }
                onRetry={() => {
                  void goalsQuery.refetch();
                }}
                onUpdateProgress={handleUpdateGoalProgress}
              />
              <PersonalAppraisalsSection
                appraisals={personalAppraisals}
                isLoading={appraisalsQuery.isLoading}
                error={
                  appraisalsQuery.isError && appraisalsQuery.error
                    ? extract_message(appraisalsQuery.error)
                    : null
                }
                onRetry={() => {
                  void appraisalsQuery.refetch();
                }}
                onSelectAppraisal={(a) => setSelectedAppraisalId(a.id)}
              />
            </div>
          </div>
        )}
      </PageLoader>

      <AppraisalDetailModal
        isOpen={Boolean(selectedAppraisal)}
        onClose={() => setSelectedAppraisalId(null)}
        appraisal={selectedAppraisal}
      />
    </div>
  );
}
