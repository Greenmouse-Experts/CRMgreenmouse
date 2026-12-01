import type { TeamGoal } from "./types";
import { Calendar, Pencil, Target, TrendingUp, User } from "lucide-react";

interface TeamGoalsSectionProps {
  goals: TeamGoal[];
  onEditWeight?: (goal: TeamGoal) => void;
}

function formatMetricNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatGoalTarget(goal: TeamGoal): string {
  const unit = goal.kpi ? ` ${goal.kpi}` : "";
  if (goal.targetValue != null) {
    if (goal.currentValue != null) {
      return `${formatMetricNumber(goal.currentValue)} / ${formatMetricNumber(goal.targetValue)}${unit}`;
    }
    return `${formatMetricNumber(goal.targetValue)}${unit}`;
  }
  if (goal.target) {
    return `${goal.target}${unit}`;
  }
  return "100%";
}

export default function TeamGoalsSection({
  goals,
  onEditWeight,
}: TeamGoalsSectionProps) {
  const getProgressColor = (progress: number) => {
    if (progress >= 80) return "progress-success";
    if (progress >= 60) return "progress-primary";
    if (progress >= 40) return "progress-warning";
    return "progress-error";
  };

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Target className="size-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-base-content">
              Team goals
            </h2>
            <p className="text-xs sm:text-sm text-base-content/80">
              Strategic objectives, target metrics, and real-time pace.
            </p>
          </div>
        </div>

        <span className="badge badge-sm badge-ghost font-semibold">
          {goals.length} active
        </span>
      </div>

      <div className="space-y-4 pt-1">
        {goals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-base-300 p-8 text-center text-sm text-base-content/70">
            No goals assigned in this review cycle yet.
          </div>
        ) : (
          goals.map((goal) => {
            return (
              <div
                key={goal.id}
                className="p-3.5 rounded-xl border border-base-200/80 bg-base-200/30 hover:bg-base-200/80 transition-colors space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-sm sm:text-base text-base-content font-semibold block truncate">
                      {goal.title}
                    </span>
                    {goal.description && (
                      <p className="text-xs text-base-content/70 line-clamp-2">
                        {goal.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onEditWeight ? (
                      <button
                        type="button"
                        onClick={() => onEditWeight(goal)}
                        aria-label={`Edit weight for ${goal.title}`}
                        title="Edit goal weight"
                        className="badge badge-xs badge-ghost font-medium gap-1 cursor-pointer hover:bg-primary/15 hover:text-primary transition-colors"
                      >
                        <span>
                          {goal.weight != null
                            ? `Weight: ${formatMetricNumber(goal.weight)}%`
                            : "Set weight"}
                        </span>
                        <Pencil className="size-2.5" />
                      </button>
                    ) : (
                      goal.weight != null && (
                        <span className="badge badge-xs badge-ghost font-medium">
                          Weight: {formatMetricNumber(goal.weight)}%
                        </span>
                      )
                    )}
                    <span className="text-sm font-bold text-primary">
                      {goal.progress}%
                    </span>
                  </div>
                </div>

                <progress
                  className={`progress w-full h-2 ${getProgressColor(goal.progress)}`}
                  value={goal.progress}
                  max="100"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/80 pt-0.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <TrendingUp className="size-3.5 text-base-content/70" />
                      <span>
                        Target: <strong>{formatGoalTarget(goal)}</strong>
                      </span>
                    </span>
                    {goal.assignedTo && (
                      <span className="inline-flex items-center gap-1 text-base-content/75">
                        <User className="size-3 text-base-content/60" />
                        <span>{goal.assignedTo}</span>
                      </span>
                    )}
                    {goal.due && (
                      <span className="inline-flex items-center gap-1 text-base-content/75">
                        <Calendar className="size-3 text-base-content/60" />
                        <span>Due {goal.due}</span>
                      </span>
                    )}
                  </div>
                  {goal.category && (
                    <span className="badge badge-sm badge-ghost font-medium">
                      {goal.category}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
