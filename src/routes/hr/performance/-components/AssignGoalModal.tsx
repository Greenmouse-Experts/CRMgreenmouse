import { useState, useRef, useEffect, useMemo } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import LocalSelect from "@/components/inputs/LocalSelect";
import { GOAL_CATEGORIES } from "./performanceData";
import type { TeamGoal } from "./types";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  Loader2,
  Send,
  Target,
  User,
  Users,
} from "lucide-react";
import {
  useBulkCreatePerformanceGoal,
  useCreatePerformanceGoal,
  usePerformanceGoals,
  type PerformanceCycle,
} from "@/api/performanceApi";

export type AssignmentMode = "single" | "bulk";

interface AssignGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAssignGoal?: (goal: TeamGoal) => void;
  cycles?: PerformanceCycle[];
  cycle?: PerformanceCycle | null;
  employees?: { id: string; name: string }[];
  isLoadingEmployees?: boolean;
  onOpenCreateCycle?: () => void;
  initialMode?: AssignmentMode;
}

interface FormData {
  empId: string;
  cycleId: string;
  title: string;
  category: TeamGoal["category"];
  kpi: string;
  target: string;
  weight: string;
  start: string;
  due: string;
  desc: string;
}

const roundWeight = (value: number): number => Math.round(value * 100) / 100;

const toDateInput = (value?: string, fallback = ""): string =>
  value ? value.slice(0, 10) : fallback;

export default function AssignGoalModal({
  isOpen,
  onClose,
  onAssignGoal,
  cycles = [],
  cycle,
  employees = [],
  isLoadingEmployees = false,
  onOpenCreateCycle,
  initialMode = "single",
}: AssignGoalModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const createGoal = useCreatePerformanceGoal();
  const bulkCreateGoal = useBulkCreatePerformanceGoal();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [mode, setMode] = useState<AssignmentMode>(initialMode);
  const [hasEditedWeight, setHasEditedWeight] = useState(false);

  const [form, setForm] = useState<FormData>({
    empId: employees[0]?.id ?? "",
    cycleId: cycle?.id ?? cycles[0]?.id ?? "",
    title: "",
    category: "Business",
    kpi: "",
    target: "",
    weight: "25",
    start: today,
    due: toDateInput(cycle?.dueDate ?? cycles[0]?.dueDate, today),
    desc: "",
  });

  const isSubmitting = createGoal.isPending || bulkCreateGoal.isPending;
  const activeCycleId = form.cycleId || undefined;
  const goalsQuery = usePerformanceGoals(isOpen ? activeCycleId : undefined);

  const selectedCycle = useMemo(
    () => cycles.find((c) => c.id === form.cycleId) ?? null,
    [cycles, form.cycleId],
  );

  const employeeCycleGoals = useMemo(() => {
    const list = goalsQuery.data ?? [];
    if (!form.empId || !form.cycleId) return [];
    return list.filter(
      (g) =>
        g.employeeId === form.empId &&
        (!g.cycleId || g.cycleId === form.cycleId),
    );
  }, [goalsQuery.data, form.empId, form.cycleId]);

  const allocatedWeight = useMemo(
    () =>
      roundWeight(
        employeeCycleGoals.reduce((sum, g) => sum + (Number(g.weight) || 0), 0),
      ),
    [employeeCycleGoals],
  );

  const remainingWeight = useMemo(
    () => Math.max(0, roundWeight(100 - allocatedWeight)),
    [allocatedWeight],
  );

  const bulkWeightStats = useMemo(() => {
    const list = goalsQuery.data ?? [];
    const relevantGoals = form.cycleId
      ? list.filter((g) => !g.cycleId || g.cycleId === form.cycleId)
      : [];

    const byEmployee = new Map<
      string,
      { employeeId: string; name: string; allocated: number }
    >();

    for (const emp of employees) {
      byEmployee.set(emp.id, {
        employeeId: emp.id,
        name: emp.name,
        allocated: 0,
      });
    }

    for (const g of relevantGoals) {
      if (!g.employeeId) continue;
      const existing = byEmployee.get(g.employeeId);
      const nextAllocated = roundWeight(
        (existing?.allocated ?? 0) + (Number(g.weight) || 0),
      );
      byEmployee.set(g.employeeId, {
        employeeId: g.employeeId,
        name: existing?.name || g.employeeName || g.employeeId,
        allocated: nextAllocated,
      });
    }

    const entries = Array.from(byEmployee.values());
    const maxAllocated = entries.reduce(
      (max, entry) => Math.max(max, entry.allocated),
      0,
    );
    const minRemaining = Math.max(0, roundWeight(100 - maxAllocated));

    return {
      entries,
      maxAllocated,
      minRemaining,
      fullMembers: entries.filter((entry) => entry.allocated >= 100),
    };
  }, [goalsQuery.data, form.cycleId, employees]);

  const goalsLoaded = Boolean(
    activeCycleId && !goalsQuery.isLoading && !goalsQuery.isError,
  );
  const activeAllocatedWeight =
    mode === "bulk" ? bulkWeightStats.maxAllocated : allocatedWeight;
  const activeRemainingWeight =
    mode === "bulk" ? bulkWeightStats.minRemaining : remainingWeight;

  const noRemainingWeight = Boolean(
    goalsLoaded &&
    (mode === "bulk"
      ? activeRemainingWeight <= 0
      : form.empId && activeRemainingWeight <= 0),
  );

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setHasEditedWeight(false);
    const defaultCycle = cycle ?? cycles[0] ?? null;
    setForm((prev) => ({
      ...prev,
      empId: employees.some((e) => e.id === prev.empId)
        ? prev.empId
        : (employees[0]?.id ?? ""),
      cycleId: cycles.some((c) => c.id === prev.cycleId)
        ? prev.cycleId
        : (defaultCycle?.id ?? ""),
      due: prev.due || toDateInput(defaultCycle?.dueDate, today),
    }));
  }, [isOpen, initialMode, cycle, cycles, employees, today]);

  useEffect(() => {
    if (!isOpen || !goalsLoaded || hasEditedWeight) return;
    const suggested =
      activeRemainingWeight > 0 ? Math.min(25, activeRemainingWeight) : 0;
    setForm((prev) => {
      const nextWeight = String(suggested);
      return prev.weight === nextWeight
        ? prev
        : { ...prev, weight: nextWeight };
    });
  }, [isOpen, goalsLoaded, hasEditedWeight, activeRemainingWeight]);

  const handleModeChange = (nextMode: AssignmentMode) => {
    if (nextMode === mode) return;
    setHasEditedWeight(false);
    setMode(nextMode);
  };

  const handleChange = (field: keyof FormData, value: string) => {
    if (field === "empId") {
      setHasEditedWeight(false);
    }
    if (field === "weight") {
      setHasEditedWeight(true);
    }
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCycleChange = (nextCycleId: string) => {
    const matched = cycles.find((c) => c.id === nextCycleId);
    setHasEditedWeight(false);
    setForm((prev) => ({
      ...prev,
      cycleId: nextCycleId,
      due: toDateInput(matched?.dueDate) || prev.due,
    }));
  };

  const numericWeight = Number(form.weight);
  const hasWeightInput = form.weight.trim() !== "";
  const isWeightInvalid =
    hasWeightInput && (!Number.isFinite(numericWeight) || numericWeight <= 0);
  const exceedsRemaining =
    goalsLoaded &&
    hasWeightInput &&
    Number.isFinite(numericWeight) &&
    numericWeight > activeRemainingWeight;
  const projectedTotal = roundWeight(
    activeAllocatedWeight +
      (Number.isFinite(numericWeight) && numericWeight > 0 ? numericWeight : 0),
  );

  const conflictingBulkMembers = useMemo(() => {
    if (
      mode !== "bulk" ||
      !goalsLoaded ||
      !Number.isFinite(numericWeight) ||
      numericWeight <= 0
    ) {
      return [];
    }
    return bulkWeightStats.entries.filter(
      (entry) => roundWeight(entry.allocated + numericWeight) > 100,
    );
  }, [mode, goalsLoaded, numericWeight, bulkWeightStats.entries]);

  const cycleStage = (
    selectedCycle?.stage ??
    selectedCycle?.status ??
    ""
  ).toLowerCase();
  const isNotGoalSettingStage = Boolean(
    cycleStage && !cycleStage.includes("goal"),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!form.cycleId) {
      toast.error("Please select or create a review cycle first.");
      return;
    }

    if (mode === "single" && !form.empId) {
      toast.error("Please select an employee to assign this goal to.");
      return;
    }

    if (goalsQuery.isLoading) {
      toast.error("Please wait for existing goals to finish loading.");
      return;
    }

    if (noRemainingWeight) {
      toast.error(
        mode === "bulk"
          ? "At least one employee in this cycle already has 100% goal weight allocated."
          : "This employee already has 100% goal weight allocated in this cycle.",
      );
      return;
    }

    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      toast.error("Goal weight must be greater than 0%.");
      return;
    }

    if (goalsLoaded && numericWeight > activeRemainingWeight) {
      toast.error(
        mode === "bulk"
          ? `Shared weight cannot exceed ${activeRemainingWeight}% (some roster members already have ${activeAllocatedWeight}% allocated).`
          : `Weight cannot exceed the remaining ${activeRemainingWeight}% (${activeAllocatedWeight}% already allocated).`,
      );
      return;
    }

    if (!form.title.trim() || !form.target.trim()) {
      toast.error("Please provide a goal title and target value.");
      return;
    }

    const numericTarget = Number(form.target.replace(/,/g, "").trim());
    if (!Number.isFinite(numericTarget)) {
      toast.error("Target value must be a valid number.");
      return;
    }

    const basePayload = {
      cycleId: form.cycleId,
      title: form.title.trim(),
      category: form.category || "Business",
      measure: form.kpi.trim() || undefined,
      targetValue: numericTarget,
      weight: numericWeight,
      startDate: form.start || undefined,
      dueDate: form.due || undefined,
      description: form.desc.trim() || undefined,
    };

    try {
      if (mode === "bulk") {
        await toast
          .promise(bulkCreateGoal.mutateAsync(basePayload), {
            loading: "Assigning shared goal to cycle roster...",
            success: (res) => {
              const count =
                res?.createdCount ??
                res?.count ??
                (Array.isArray(res?.goals)
                  ? res.goals.length
                  : Array.isArray(res)
                    ? res.length
                    : undefined);
              return typeof count === "number" && count > 0
                ? `Shared goal assigned to ${count} employees`
                : "Shared goal assigned to all employees in cycle roster";
            },
            error: (error) => extract_message(error),
          })
          .unwrap();
      } else {
        const selectedEmp = employees.find((emp) => emp.id === form.empId);
        const created = await toast
          .promise(
            createGoal.mutateAsync({
              ...basePayload,
              employeeId: form.empId,
            }),
            {
              loading: "Assigning goal...",
              success: `Goal assigned${selectedEmp ? ` to ${selectedEmp.name}` : ""}`,
              error: (error) => extract_message(error),
            },
          )
          .unwrap();

        onAssignGoal?.({
          id: created?.id ?? `GOAL-${Date.now()}`,
          title: form.title.trim(),
          progress: 0,
          assignedTo: selectedEmp?.name ?? form.empId,
          cycle: selectedCycle?.name ?? "",
          category: form.category,
          kpi: form.kpi.trim() || undefined,
          target: String(numericTarget),
          weight: numericWeight,
          due: form.due,
        });
      }

      setHasEditedWeight(false);
      setForm({
        empId: employees[0]?.id ?? "",
        cycleId: cycle?.id ?? cycles[0]?.id ?? "",
        title: "",
        category: "Business",
        kpi: "",
        target: "",
        weight: "25",
        start: today,
        due: toDateInput(cycle?.dueDate ?? cycles[0]?.dueDate, today),
        desc: "",
      });
      onClose();
    } catch {
      // Error toast already shown by toast.promise
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="Assign Goal"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-base-content/80 -mt-1">
          Goals should be specific, measurable, achievable, relevant and
          time-bound.
        </p>

        {/* Assignment Mode Selector */}
        <div
          role="group"
          aria-label="Assignment scope"
          className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-base-200/70 border border-base-200"
        >
          <button
            type="button"
            onClick={() => handleModeChange("single")}
            disabled={isSubmitting}
            aria-pressed={mode === "single"}
            className={`btn btn-sm rounded-lg border-0 gap-1.5 font-medium transition-all ${
              mode === "single"
                ? "bg-base-100 text-primary shadow-xs"
                : "bg-transparent text-base-content/75 hover:text-base-content"
            }`}
          >
            <User className="size-3.5" />
            <span>Single employee</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange("bulk")}
            disabled={isSubmitting}
            aria-pressed={mode === "bulk"}
            className={`btn btn-sm rounded-lg border-0 gap-1.5 font-medium transition-all ${
              mode === "bulk"
                ? "bg-base-100 text-primary shadow-xs"
                : "bg-transparent text-base-content/75 hover:text-base-content"
            }`}
          >
            <Users className="size-3.5" />
            <span>All employees (Bulk)</span>
          </button>
        </div>

        {cycles.length === 0 && (
          <div className="alert alert-warning rounded-xl text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>
                No review cycles exist yet. Create a review cycle before
                assigning a goal.
              </span>
            </div>
            {onOpenCreateCycle && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateCycle();
                }}
                className="btn btn-xs btn-neutral rounded-lg gap-1 shrink-0"
              >
                <CalendarPlus className="size-3.5" />
                New cycle
              </button>
            )}
          </div>
        )}

        {mode === "bulk" && isNotGoalSettingStage && (
          <div className="alert alert-warning rounded-xl text-xs sm:text-sm flex items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              Bulk goal assignment is only permitted while a cycle is in the{" "}
              <strong>Goal setting</strong> stage.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mode === "single" ? (
            <div>
              <label className="font-semibold text-base-content/80 mb-1 block">
                Assign to <span className="text-error">*</span>
              </label>
              <LocalSelect
                value={form.empId}
                onChange={(e) => handleChange("empId", e.target.value)}
                disabled={isLoadingEmployees || employees.length === 0}
                required
              >
                {employees.length === 0 ? (
                  <option value="">
                    {isLoadingEmployees
                      ? "Loading employees..."
                      : "No employees available"}
                  </option>
                ) : (
                  employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))
                )}
              </LocalSelect>
            </div>
          ) : (
            <div>
              <label className="font-semibold text-base-content/80 mb-1 block">
                Assign to
              </label>
              <div className="input input-bordered w-full rounded-xl bg-base-200/50 flex items-center gap-2 text-sm text-base-content/85">
                <Users className="size-4 text-primary shrink-0" />
                <span className="truncate font-medium">
                  Every employee in cycle roster
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Review cycle <span className="text-error">*</span>
            </label>
            <LocalSelect
              value={form.cycleId}
              onChange={(e) => handleCycleChange(e.target.value)}
              disabled={cycles.length === 0}
              required
            >
              {cycles.length === 0 ? (
                <option value="">No review cycles available</option>
              ) : (
                cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </LocalSelect>
          </div>

          {form.cycleId && (mode === "bulk" || Boolean(form.empId)) && (
            <div className="sm:col-span-2 rounded-xl border border-base-200 bg-base-200/35 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-base-content">
                  <Target className="size-3.5 text-primary" />
                  <span>
                    {mode === "bulk"
                      ? "Cycle Roster Weight Headroom"
                      : "Current Cycle Goal Weights"}
                  </span>
                </div>
                {goalsQuery.isLoading ? (
                  <span className="inline-flex items-center gap-1 text-xs text-base-content/70">
                    <Loader2 className="size-3 animate-spin" />
                    <span>Loading existing goals...</span>
                  </span>
                ) : goalsQuery.isError ? (
                  <span className="text-xs text-error">
                    Unable to load existing goal weights
                  </span>
                ) : (
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="badge badge-sm badge-ghost">
                      {mode === "bulk"
                        ? `Peak Allocated: ${activeAllocatedWeight}%`
                        : `Allocated: ${activeAllocatedWeight}%`}
                    </span>
                    <span
                      className={`badge badge-sm ${
                        activeRemainingWeight === 0
                          ? "badge-error text-white"
                          : "bg-primary/15 text-primary border-primary/20"
                      }`}
                    >
                      {mode === "bulk"
                        ? `Max Shared Weight: ${activeRemainingWeight}%`
                        : `Remaining: ${activeRemainingWeight}%`}
                    </span>
                  </div>
                )}
              </div>

              {goalsLoaded && (
                <>
                  <div className="w-full h-2 rounded-full bg-base-300/70 overflow-hidden flex">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{
                        width: `${Math.min(100, activeAllocatedWeight)}%`,
                      }}
                    />
                    {numericWeight > 0 && !exceedsRemaining && (
                      <div
                        className="h-full bg-primary/40 transition-all"
                        style={{
                          width: `${Math.min(100 - Math.min(100, activeAllocatedWeight), numericWeight)}%`,
                        }}
                      />
                    )}
                  </div>

                  {mode === "single" ? (
                    employeeCycleGoals.length === 0 ? (
                      <p className="text-xs text-base-content/70">
                        No goals assigned yet for this employee in this cycle
                        (100% available).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {employeeCycleGoals.map((goal) => (
                          <span
                            key={goal.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-base-100 border border-base-200 px-2.5 py-1 text-xs"
                          >
                            <span className="truncate max-w-[180px] text-base-content/85">
                              {goal.title}
                            </span>
                            <span className="font-bold text-primary">
                              {Number(goal.weight) || 0}%
                            </span>
                          </span>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-xs text-base-content/75">
                        Creates this goal for every employee in the cycle roster
                        atomically. No goals are created if any member is
                        inactive/deleted or would exceed 100% total weight.
                      </p>
                      {conflictingBulkMembers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {conflictingBulkMembers.slice(0, 4).map((member) => (
                            <span
                              key={member.employeeId}
                              className="inline-flex items-center gap-1 rounded-lg bg-error/10 border border-error/25 px-2 py-0.5 text-[11px] text-error font-medium"
                            >
                              <span>{member.name}:</span>
                              <strong>{member.allocated}%</strong>
                            </span>
                          ))}
                          {conflictingBulkMembers.length > 4 && (
                            <span className="text-[11px] text-error font-medium self-center">
                              +{conflictingBulkMembers.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {noRemainingWeight && (
                    <p className="text-xs font-medium text-error">
                      {mode === "bulk"
                        ? "At least one roster member already has 100% weight allocated in this cycle."
                        : "100% weight is already allocated for this employee in this cycle."}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="font-semibold text-base-content/80 mb-1 block">
              Goal title <span className="text-error">*</span>
            </label>
            <SimpleInput
              value={form.title}
              onChange={(e) => handleChange("title", e.target.value)}
              placeholder="e.g. Grow Q4 revenue to 180000000"
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Category <span className="text-error">*</span>
            </label>
            <LocalSelect
              value={form.category}
              onChange={(e) => handleChange("category", e.target.value)}
              disabled={isSubmitting}
            >
              {GOAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </LocalSelect>
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Measure (KPI)
            </label>
            <SimpleInput
              value={form.kpi}
              onChange={(e) => handleChange("kpi", e.target.value)}
              placeholder="e.g. Revenue closed or CSAT"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Target value <span className="text-error">*</span>
            </label>
            <SimpleInput
              type="number"
              step="any"
              value={form.target}
              onChange={(e) => handleChange("target", e.target.value)}
              placeholder="e.g. 100 or 95"
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <label
              htmlFor="goal-weight-input"
              className="font-semibold text-base-content/80 mb-1 block"
            >
              Weight (%) <span className="text-error">*</span>
            </label>
            <input
              id="goal-weight-input"
              type="number"
              min={
                goalsLoaded &&
                activeRemainingWeight > 0 &&
                activeRemainingWeight < 1
                  ? activeRemainingWeight
                  : activeRemainingWeight > 0
                    ? 1
                    : 0
              }
              max={goalsLoaded ? activeRemainingWeight : 100}
              step="any"
              value={form.weight}
              onChange={(e) => handleChange("weight", e.target.value)}
              className={`input input-bordered w-full rounded-xl bg-base-200/80 ${
                exceedsRemaining || isWeightInvalid ? "input-error" : ""
              }`}
              disabled={
                isSubmitting || goalsQuery.isLoading || noRemainingWeight
              }
              required
            />
            {goalsQuery.isLoading ? (
              <span className="text-[11px] text-base-content/70 mt-1 block">
                Calculating available weight...
              </span>
            ) : noRemainingWeight ? (
              <span className="text-[11px] text-error mt-1 block">
                0% remaining — all 100% allocated
              </span>
            ) : exceedsRemaining ? (
              <span className="text-[11px] text-error mt-1 block">
                Exceeds remaining {activeRemainingWeight}% (total would be{" "}
                {projectedTotal}%)
              </span>
            ) : isWeightInvalid ? (
              <span className="text-[11px] text-error mt-1 block">
                Weight must be greater than 0%
              </span>
            ) : (
              <span className="text-[11px] text-base-content/80 mt-1 block">
                {goalsLoaded
                  ? mode === "bulk"
                    ? `Max ${activeRemainingWeight}% shared weight available across roster`
                    : `Max ${activeRemainingWeight}% available · Total with this goal: ${projectedTotal}% / 100%`
                  : "All goals for one person should total 100%"}
              </span>
            )}
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Start date
            </label>
            <input
              type="date"
              value={form.start}
              onChange={(e) => handleChange("start", e.target.value)}
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Due date <span className="text-error">*</span>
            </label>
            <input
              type="date"
              value={form.due}
              onChange={(e) => handleChange("due", e.target.value)}
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-base-content/80 mb-1 block">
              Description & success criteria
            </label>
            <textarea
              value={form.desc}
              onChange={(e) => handleChange("desc", e.target.value)}
              placeholder="Detail expected milestones, quality standards, and dependencies..."
              rows={3}
              className="textarea textarea-bordered w-full rounded-xl bg-base-200/80"
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isSubmitting ||
              cycles.length === 0 ||
              goalsQuery.isLoading ||
              noRemainingWeight ||
              exceedsRemaining ||
              isWeightInvalid
            }
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
          >
            <Send className="size-3.5" />
            <span>
              {isSubmitting
                ? "Assigning..."
                : mode === "bulk"
                  ? "Assign to all employees"
                  : "Assign goal"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
