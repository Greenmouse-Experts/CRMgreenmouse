import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/Headers/PageHeader";
import PageLoader from "@/components/layout/PageLoader";
import OffboardingStats from "./-components/OffboardingStats";
import OffboardingStepperCard from "./-components/OffboardingStepperCard";
import ClearanceSection from "./-components/ClearanceSection";
import OffboardingCasesTable from "./-components/OffboardingCasesTable";
import InitiateOffboardingModal from "./-components/InitiateOffboardingModal";
import AddClearanceItemModal from "./-components/AddClearanceItemModal";
import {
  mergeOffboardingCase,
  useOffboardingCase,
  useOffboardingCaseDetails,
  useOffboardingCases,
} from "@/api/offboardingApi";
import { useEmployees, useStaffs } from "@/api/employeesApi";
import { Plus, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/hr/offboarding/")({
  component: RouteComponent,
});

function RouteComponent() {
  const casesQuery = useOffboardingCases();
  const staffsQuery = useStaffs();
  const employeesQuery = useEmployees();
  const [selectedCaseId, setSelectedCaseId] = useState<string>("");
  const [isInitiateModalOpen, setIsInitiateModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);

  const cases = casesQuery.data ?? [];
  const detailQueries = useOffboardingCaseDetails(cases.map((c) => c.id));

  const enrichedCases = useMemo(
    () =>
      cases.map((summaryCase, index) =>
        mergeOffboardingCase(summaryCase, detailQueries[index]?.data),
      ),
    [cases, detailQueries],
  );

  const activeCase =
    enrichedCases.find((c) => c.id === selectedCaseId) ??
    enrichedCases[0] ??
    null;

  const activeCaseDetailQuery = useOffboardingCase(activeCase?.id);
  const resolvedActiveCase = activeCase
    ? mergeOffboardingCase(activeCase, activeCaseDetailQuery.data)
    : null;
  const activeCaseClearanceItems = resolvedActiveCase?.tasks ?? [];
  const allClearanceItems = enrichedCases.flatMap((c) => c.tasks ?? []);

  const assigneeNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const emp of employeesQuery.data ?? []) {
      const fullName =
        [emp.firstName, emp.lastName].filter(Boolean).join(" ") || emp.email;
      if (emp.id && fullName) map[emp.id] = fullName;
      if (emp.staffId && fullName) map[emp.staffId] = fullName;
    }
    for (const staff of staffsQuery.data ?? []) {
      if (staff.id && staff.name) map[staff.id] = staff.name;
    }
    return map;
  }, [employeesQuery.data, staffsQuery.data]);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Offboarding"
        description="Compliance · Resignation, clearance, asset return and final settlement."
      >
        <button
          type="button"
          onClick={() => setIsInitiateModalOpen(true)}
          className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 font-medium gap-1.5 shadow-sm shadow-primary/20"
        >
          <Plus className="size-4" />
          <span>Initiate offboarding</span>
        </button>
      </PageHeader>

      <div className="flex items-center gap-3 rounded-xl bg-info border border-blue-500/20 p-4 sm:text-sm font-medium text-info-content dark:text-blue-200 shadow-2xs">
        <ShieldCheck className="size-5 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>
          Records are retained after exit; access to company services is
          scheduled for revocation at the authorized time.
        </span>
      </div>

      <PageLoader
        query={casesQuery}
        emptyState={{
          title: "No offboarding cases yet",
          description:
            "Initiate an offboarding case to manage clearance tasks, asset return, and final settlement.",
          actionText: "Initiate offboarding",
          onAction: () => setIsInitiateModalOpen(true),
        }}
      >
        {(loadedCases) => {
          const tableCases =
            enrichedCases.length === loadedCases.length
              ? enrichedCases
              : loadedCases;
          const currentActive =
            tableCases.find((c) => c.id === selectedCaseId) ?? tableCases[0];
          const detailCase = currentActive
            ? mergeOffboardingCase(currentActive, activeCaseDetailQuery.data)
            : null;
          const clearanceList =
            detailCase?.tasks ??
            currentActive?.tasks ??
            activeCaseClearanceItems;
          const canAddTask = Boolean(
            detailCase &&
            detailCase.status !== "Notice period" &&
            detailCase.status !== "Completed" &&
            detailCase.status !== "Cancelled",
          );

          return (
            <div className="space-y-6">
              <OffboardingStats
                cases={tableCases}
                clearanceItems={
                  allClearanceItems.length > 0
                    ? allClearanceItems
                    : clearanceList
                }
              />

              {detailCase && (
                <OffboardingStepperCard
                  activeCase={detailCase}
                  allCases={tableCases}
                  onSelectCase={(c) => setSelectedCaseId(c.id)}
                />
              )}

              {detailCase && (
                <ClearanceSection
                  items={clearanceList}
                  employeeName={detailCase.employee}
                  canAddTask={canAddTask}
                  assigneeNames={assigneeNames}
                  onOpenAddItemModal={() => setIsAddItemModalOpen(true)}
                />
              )}

              <OffboardingCasesTable
                cases={tableCases}
                activeCaseId={detailCase?.id ?? ""}
                onSelectCase={(c) => setSelectedCaseId(c.id)}
              />
            </div>
          );
        }}
      </PageLoader>

      <InitiateOffboardingModal
        isOpen={isInitiateModalOpen}
        onClose={() => setIsInitiateModalOpen(false)}
        onSuccess={(created) => {
          if (created.id) setSelectedCaseId(created.id);
        }}
      />

      <AddClearanceItemModal
        isOpen={isAddItemModalOpen}
        onClose={() => setIsAddItemModalOpen(false)}
        caseId={resolvedActiveCase?.id ?? ""}
      />
    </div>
  );
}
