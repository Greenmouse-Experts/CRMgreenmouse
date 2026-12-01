import { useEffect, useMemo, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { useUpdateGoalWeight } from "@/api/performanceApi";
import { extract_message } from "@/helpers/errors";
import { Save, Scale, Target } from "lucide-react";
import { toast } from "sonner";
import type { TeamGoal } from "./types";

interface EditGoalWeightModalProps {
  isOpen: boolean;
  goal: TeamGoal | null;
  allGoals: TeamGoal[];
  onClose: () => void;
}

const roundWeight = (value: number): number => Math.round(value * 100) / 100;

export default function EditGoalWeightModal({
  isOpen,
  goal,
  allGoals,
  onClose,
}: EditGoalWeightModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const updateGoalWeight = useUpdateGoalWeight();
  const [weightInput, setWeightInput] = useState("");

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !goal) return;
    setWeightInput(goal.weight != null ? String(goal.weight) : "");
  }, [isOpen, goal?.id, goal?.weight]);

  const otherEmployeeGoals = useMemo(() => {
    if (!goal) return [];
    return allGoals.filter((g) => {
      if (g.id === goal.id) return false;

      const sameEmployee =
        goal.employeeId && g.employeeId
          ? g.employeeId === goal.employeeId
          : Boolean(
              goal.assignedTo &&
                g.assignedTo &&
                g.assignedTo === goal.assignedTo,
            );

      if (!sameEmployee) return false;

      const sameCycle =
        goal.cycleId && g.cycleId
          ? g.cycleId === goal.cycleId
          : !goal.cycleId || !g.cycleId || g.cycle === goal.cycle;

      return sameCycle;
    });
  }, [allGoals, goal]);

  const otherAllocatedWeight = useMemo(
    () =>
      roundWeight(
        otherEmployeeGoals.reduce((sum, g) => sum + (Number(g.weight) || 0), 0),
      ),
    [otherEmployeeGoals],
  );

  const maxAllowedWeight = useMemo(
    () => Math.max(0, roundWeight(100 - otherAllocatedWeight)),
    [otherAllocatedWeight],
  );

  const hasInput = weightInput.trim() !== "";
  const numericWeight = Number(weightInput);
  const isWeightTooLow =
    hasInput && (!Number.isFinite(numericWeight) || numericWeight < 0.01);
  const exceedsMax =
    hasInput && Number.isFinite(numericWeight) && numericWeight > maxAllowedWeight;

  const projectedTotal = roundWeight(
    otherAllocatedWeight +
      (Number.isFinite(numericWeight) && numericWeight > 0 ? numericWeight : 0),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal || updateGoalWeight.isPending) return;

    if (!hasInput || !Number.isFinite(numericWeight) || numericWeight < 0.01) {
      toast.error("Goal weight must be at least 0.01%.");
      return;
    }

    if (numericWeight > maxAllowedWeight) {
      toast.error(
        `Weight cannot exceed ${maxAllowedWeight}% (${otherAllocatedWeight}% allocated to other goals).`,
      );
      return;
    }

    try {
      await toast
        .promise(
          updateGoalWeight.mutateAsync({
            goalId: goal.id,
            weight: roundWeight(numericWeight),
          }),
          {
            loading: "Updating goal weight...",
            success: "Goal weight updated",
            error: (error) => extract_message(error),
          },
        )
        .unwrap();
      onClose();
    } catch {
      // Handled by toast.promise
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="Edit Goal Weight"
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      {goal && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-base-200 bg-base-200/40 p-3.5 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-base-content text-sm">
                {goal.title}
              </p>
              {goal.weight != null && (
                <span className="badge badge-sm badge-ghost shrink-0">
                  Current: {goal.weight}%
                </span>
              )}
            </div>
            {(goal.assignedTo || goal.cycle) && (
              <p className="text-xs text-base-content/75">
                {[goal.assignedTo, goal.cycle].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-base-200 bg-base-200/35 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-base-content">
                <Target className="size-3.5 text-primary" />
                <span>Employee Cycle Weight Budget</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="badge badge-sm badge-ghost">
                  Other goals: {otherAllocatedWeight}%
                </span>
                <span
                  className={`badge badge-sm ${
                    maxAllowedWeight === 0
                      ? "badge-error text-white"
                      : "bg-primary/15 text-primary border-primary/20"
                  }`}
                >
                  Max allowed: {maxAllowedWeight}%
                </span>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-base-300/70 overflow-hidden flex">
              <div
                className="h-full bg-base-content/35 transition-all"
                style={{ width: `${Math.min(100, otherAllocatedWeight)}%` }}
              />
              {numericWeight > 0 && !exceedsMax && (
                <div
                  className="h-full bg-primary transition-all"
                  style={{
                    width: `${Math.min(
                      100 - Math.min(100, otherAllocatedWeight),
                      numericWeight,
                    )}%`,
                  }}
                />
              )}
            </div>

            {otherEmployeeGoals.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {otherEmployeeGoals.map((other) => (
                  <span
                    key={other.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-base-100 border border-base-200 px-2.5 py-1 text-xs"
                  >
                    <span className="truncate max-w-[180px] text-base-content/85">
                      {other.title}
                    </span>
                    <span className="font-bold text-base-content/70">
                      {Number(other.weight) || 0}%
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-goal-weight-input"
              className="font-semibold text-base-content/80 mb-1 flex items-center gap-1.5"
            >
              <Scale className="size-3.5 text-primary" />
              <span>
                New Weight (%) <span className="text-error">*</span>
              </span>
            </label>
            <input
              id="edit-goal-weight-input"
              type="number"
              min={0.01}
              max={maxAllowedWeight}
              step="any"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className={`input input-bordered w-full rounded-xl bg-base-200/80 ${
                exceedsMax || isWeightTooLow ? "input-error" : ""
              }`}
              disabled={updateGoalWeight.isPending}
              required
            />
            {exceedsMax ? (
              <span className="text-[11px] text-error mt-1 block">
                Exceeds available {maxAllowedWeight}% (total would be{" "}
                {projectedTotal}%)
              </span>
            ) : isWeightTooLow ? (
              <span className="text-[11px] text-error mt-1 block">
                Weight must be at least 0.01%
              </span>
            ) : (
              <span className="text-[11px] text-base-content/80 mt-1 block">
                Total with this update: {projectedTotal}% / 100%
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
            <button
              type="button"
              onClick={onClose}
              disabled={updateGoalWeight.isPending}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                updateGoalWeight.isPending ||
                !hasInput ||
                exceedsMax ||
                isWeightTooLow
              }
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
            >
              <Save className="size-3.5" />
              <span>
                {updateGoalWeight.isPending ? "Saving..." : "Save weight"}
              </span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
