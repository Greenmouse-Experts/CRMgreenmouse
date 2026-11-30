import { useState, useRef, useEffect } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import LocalSelect from "@/components/inputs/LocalSelect";
import { GOAL_CATEGORIES } from "./performanceData";
import type { TeamGoal } from "./types";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import { AlertCircle, CalendarPlus, Send } from "lucide-react";
import {
  useCreatePerformanceGoal,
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
  weight: number;
  start: string;
  due: string;
  desc: string;
}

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
  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState<FormData>({
    empId: employees[0]?.id ?? "",
    cycleId: cycle?.id ?? cycles[0]?.id ?? "",
    title: "",
    category: "Business",
    kpi: "",
    target: "",
    weight: 25,
    start: today,
    due: cycle?.dueDate ?? cycles[0]?.dueDate ?? today,
    desc: "",
  });

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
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

  const handleChange = (field: keyof FormData, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCycleChange = (nextCycleId: string) => {
    const matched = cycles.find((c) => c.id === nextCycleId);
    setForm((prev) => ({
      ...prev,
      cycleId: nextCycleId,
      due: matched?.dueDate || prev.due,
    }));
  };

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
            weight: Number(form.weight) || 20,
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
        weight: Number(form.weight) || 20,
        due: form.due,
      });

      setForm({
        empId: employees[0]?.id ?? "",
        cycleId: cycle?.id ?? cycles[0]?.id ?? "",
        title: "",
        category: "Business",
        kpi: "",
        target: "",
        weight: 25,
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
            <label className="font-semibold text-base-content/80 mb-1 block">
              Weight (%) <span className="text-error">*</span>
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={form.weight}
              onChange={(e) => handleChange("weight", e.target.value)}
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              disabled={createGoal.isPending}
              required
            />
            <span className="text-[10px] text-base-content/80 mt-1 block">
              All goals for one person should total 100%
            </span>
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
            disabled={createGoal.isPending || cycles.length === 0}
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
