import { useState, useRef, useEffect, useMemo } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import LocalSelect from "@/components/inputs/LocalSelect";
import { GOAL_CATEGORIES } from "./performanceData";
import type { TeamGoal } from "./types";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import { AlertCircle, CalendarPlus, Loader2, Send, Target } from "lucide-react";
import {
  useCreatePerformanceGoal,
  usePerformanceGoals,
  type PerformanceCycle,
} from "@/api/performanceApi";

interface AssignGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAssignGoal?: (goal: TeamGoal) => void;
  cycles?: PerformanceCycle[];
  cycle?: PerformanceCycle | null;
  employees?: { id: string; name: string }[];
  isLoadingEmployees?: boolean;
  onOpenCreateCycle?: () => void;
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

export default function AssignGoalModal({
  isOpen,
  onClose,
  onAssignGoal,
  cycles = [],
  cycle,
  employees = [],
  isLoadingEmployees = false,
  onOpenCreateCycle,
}: AssignGoalModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const createGoal = useCreatePerformanceGoal();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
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
    due: cycle?.dueDate ?? cycles[0]?.dueDate ?? today,
    desc: "",
  });

  const activeCycleId = form.cycleId || undefined;
  const goalsQuery = usePerformanceGoals(isOpen ? activeCycleId : undefined);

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

  const goalsLoaded = Boolean(
    activeCycleId && !goalsQuery.isLoading && !goalsQuery.isError,
  );
  const noRemainingWeight = Boolean(
    goalsLoaded && form.empId && remainingWeight <= 0,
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
      due: prev.due || defaultCycle?.dueDate || today,
    }));
  }, [isOpen, cycle, cycles, employees, today]);

  useEffect(() => {
    if (!isOpen || !goalsLoaded || hasEditedWeight) return;
    const suggested = remainingWeight > 0 ? Math.min(25, remainingWeight) : 0;
    setForm((prev) => {
      const nextWeight = String(suggested);
      return prev.weight === nextWeight
        ? prev
        : { ...prev, weight: nextWeight };
    });
  }, [isOpen, goalsLoaded, hasEditedWeight, remainingWeight]);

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
      due: matched?.dueDate || prev.due,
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
    numericWeight > remainingWeight;
  const projectedTotal = roundWeight(
    allocatedWeight +
      (Number.isFinite(numericWeight) && numericWeight > 0 ? numericWeight : 0),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createGoal.isPending) return;

    if (!form.cycleId) {
      toast.error("Please select or create a review cycle first.");
      return;
    }

    if (!form.empId) {
      toast.error("Please select an employee to assign this goal to.");
      return;
    }

    if (goalsQuery.isLoading) {
      toast.error("Please wait for existing goals to finish loading.");
      return;
    }

    if (noRemainingWeight) {
      toast.error(
        "This employee already has 100% goal weight allocated in this cycle.",
      );
      return;
    }

    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      toast.error("Goal weight must be greater than 0%.");
      return;
    }

    if (goalsLoaded && numericWeight > remainingWeight) {
      toast.error(
        `Weight cannot exceed the remaining ${remainingWeight}% (${allocatedWeight}% already allocated).`,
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

    const selectedCycle = cycles.find((c) => c.id === form.cycleId);
    const selectedEmp = employees.find((emp) => emp.id === form.empId);

    try {
      const created = await toast
        .promise(
          createGoal.mutateAsync({
            cycleId: form.cycleId,
            employeeId: form.empId,
            title: form.title.trim(),
            category: form.category || "Business",
            measure: form.kpi.trim() || undefined,
            targetValue: numericTarget,
            weight: numericWeight,
            startDate: form.start || undefined,
            dueDate: form.due || undefined,
            description: form.desc.trim() || undefined,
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
        due: cycle?.dueDate ?? cycles[0]?.dueDate ?? today,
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
        <p className="text-base-content/80 -mt-1 mb-3">
          Goals should be specific, measurable, achievable, relevant and
          time-bound.
        </p>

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

          {form.empId && form.cycleId && (
            <div className="sm:col-span-2 rounded-xl border border-base-200 bg-base-200/35 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-base-content">
                  <Target className="size-3.5 text-primary" />
                  <span>Current Cycle Goal Weights</span>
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
                      Allocated: {allocatedWeight}%
                    </span>
                    <span
                      className={`badge badge-sm ${
                        remainingWeight === 0
                          ? "badge-error text-white"
                          : "bg-primary/15 text-primary border-primary/20"
                      }`}
                    >
                      Remaining: {remainingWeight}%
                    </span>
                  </div>
                )}
              </div>

              {goalsLoaded && (
                <>
                  <div className="w-full h-2 rounded-full bg-base-300/70 overflow-hidden flex">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, allocatedWeight)}%` }}
                    />
                    {numericWeight > 0 && !exceedsRemaining && (
                      <div
                        className="h-full bg-primary/40 transition-all"
                        style={{
                          width: `${Math.min(100 - Math.min(100, allocatedWeight), numericWeight)}%`,
                        }}
                      />
                    )}
                  </div>

                  {employeeCycleGoals.length === 0 ? (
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
                  )}

                  {noRemainingWeight && (
                    <p className="text-xs font-medium text-error">
                      100% weight is already allocated for this employee in this
                      cycle.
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
              disabled={createGoal.isPending}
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
              disabled={createGoal.isPending}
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
              disabled={createGoal.isPending}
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
              disabled={createGoal.isPending}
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
                goalsLoaded && remainingWeight > 0 && remainingWeight < 1
                  ? remainingWeight
                  : remainingWeight > 0
                    ? 1
                    : 0
              }
              max={goalsLoaded ? remainingWeight : 100}
              step="any"
              value={form.weight}
              onChange={(e) => handleChange("weight", e.target.value)}
              className={`input input-bordered w-full rounded-xl bg-base-200/80 ${
                exceedsRemaining || isWeightInvalid ? "input-error" : ""
              }`}
              disabled={
                createGoal.isPending ||
                goalsQuery.isLoading ||
                noRemainingWeight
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
                Exceeds remaining {remainingWeight}% (total would be{" "}
                {projectedTotal}%)
              </span>
            ) : isWeightInvalid ? (
              <span className="text-[11px] text-error mt-1 block">
                Weight must be greater than 0%
              </span>
            ) : (
              <span className="text-[11px] text-base-content/80 mt-1 block">
                {goalsLoaded
                  ? `Max ${remainingWeight}% available · Total with this goal: ${projectedTotal}% / 100%`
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
              disabled={createGoal.isPending}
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
              disabled={createGoal.isPending}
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
              disabled={createGoal.isPending}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={createGoal.isPending}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              createGoal.isPending ||
              cycles.length === 0 ||
              goalsQuery.isLoading ||
              noRemainingWeight ||
              exceedsRemaining ||
              isWeightInvalid
            }
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
          >
            <Send className="size-3.5" />
            <span>{createGoal.isPending ? "Assigning..." : "Assign goal"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
