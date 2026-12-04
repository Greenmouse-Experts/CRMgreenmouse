import { ArrowRight, CheckCircle2, CircleDot, Clock, Info } from "lucide-react";
import { REVIEW_CYCLE_STEPS } from "./performanceData";

interface ReviewCycleStepperProps {
  currentStepIndex?: number;
  cycleName?: string;
  dueDate?: string;
  onAdvanceStage?: () => void;
  isAdvancing?: boolean;
}

export default function ReviewCycleStepper({
  currentStepIndex = 1, // 0-indexed: 1 = Self assessment
  cycleName,
  dueDate,
  onAdvanceStage,
  isAdvancing = false,
}: ReviewCycleStepperProps) {
  const isFinalStage = currentStepIndex >= REVIEW_CYCLE_STEPS.length - 1;

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-base-200 pb-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-base-content">
            {cycleName ? `Workflow · ${cycleName}` : "Review cycle"}
          </h2>
          <p className="text-sm text-base-content/80 mt-0.5">
            {dueDate
              ? `5-stage evaluation workflow · Due ${dueDate.slice(0, 10)}`
              : "5-stage evaluation workflow from goal assignment through sign-off."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs sm:text-sm font-semibold text-primary">
            <Clock className="size-3.5" />
            <span>
              Stage {currentStepIndex + 1} of {REVIEW_CYCLE_STEPS.length}:{" "}
              {REVIEW_CYCLE_STEPS[currentStepIndex]}
            </span>
          </div>

          {onAdvanceStage && !isFinalStage && (
            <button
              type="button"
              onClick={onAdvanceStage}
              disabled={isAdvancing}
              className="btn btn-xs sm:btn-sm btn-outline border-base-300 rounded-xl gap-1.5 font-medium"
            >
              <span>{isAdvancing ? "Advancing..." : "Advance stage"}</span>
              <ArrowRight className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Steps visualization */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
        {REVIEW_CYCLE_STEPS.map((step, idx) => {
          const isCompleted = idx < currentStepIndex;
          const isCurrent = idx === currentStepIndex;

          return (
            <div
              key={step}
              className={`relative flex sm:flex-col items-center gap-3 p-3 rounded-xl border transition-all ${
                isCurrent
                  ? "bg-primary/5 border-primary/80 shadow-xs ring-1 ring-primary/20"
                  : isCompleted
                    ? "bg-emerald-500/5 border-emerald-500/30"
                    : "bg-base-200/80 border-base-200 text-base-content/80"
              }`}
            >
              <div
                className={`size-8 rounded-full flex items-center justify-center font-bold shrink-0 transition-colors ${
                  isCurrent
                    ? "bg-primary text-white shadow-xs"
                    : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-base-200 text-base-content/80"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="size-4" />
                ) : isCurrent ? (
                  <CircleDot className="size-4 animate-pulse" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              <div className="min-w-0 sm:text-center">
                <span className="text-[10px] font-semibold uppercase tracking-wider block opacity-70">
                  Step {idx + 1}
                </span>
                <span
                  className={`font-bold leading-tight block ${
                    isCurrent
                      ? "text-primary"
                      : isCompleted
                        ? "text-base-content"
                        : "text-base-content/80"
                  }`}
                >
                  {step}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {onAdvanceStage && !isFinalStage && (
        <div
          role="note"
          className="flex items-center gap-2 p-3 rounded-xl bg-info/5 border border-info/20 text-xs sm:text-sm text-base-content/80"
        >
          <Info className="size-4 text-info shrink-0" />
          <span>
            All employees must have a goal assigned to them before progression
            can occur.
          </span>
        </div>
      )}
    </div>
  );
}
