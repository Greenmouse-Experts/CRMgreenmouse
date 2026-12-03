import { useMemo, useState } from "react";
import type { PerformanceCycle } from "@/api/performanceApi";
import {
  Calendar,
  CalendarRange,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  X,
} from "lucide-react";

interface CycleSelectorSectionProps {
  cycles: PerformanceCycle[];
  selectedCycleId: string | null;
  activeCycleId?: string | null;
  onSelectCycle: (cycleId: string | null) => void;
  allCyclesDescription?: string;
}

function formatCycleStage(stage?: string): string {
  const raw = (stage ?? "").trim();
  if (!raw) return "Active";
  const s = raw.toLowerCase();
  if (s.includes("goal")) return "Goal setting";
  if (s.includes("self")) return "Self assessment";
  if (s.includes("manager")) return "Manager review";
  if (s.includes("calibrat")) return "Calibration";
  if (s.includes("sign") || s.includes("feedback"))
    return "Feedback & sign-off";
  if (s.includes("closed") || s.includes("complete")) return "Completed";
  return raw.replace(/[_-]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getStageBadgeClass(stage?: string): string {
  const s = (stage ?? "").toLowerCase();
  if (s.includes("closed") || s.includes("complete") || s.includes("sign")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (s.includes("calibrat") || s.includes("manager")) {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  if (s.includes("self")) {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-primary/10 text-primary border-primary/20";
}

function formatDateLabel(value?: string): string {
  if (!value) return "—";
  return value.slice(0, 10);
}

export default function CycleSelectorSection({
  cycles,
  selectedCycleId,
  activeCycleId,
  onSelectCycle,
  allCyclesDescription,
}: CycleSelectorSectionProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredCycles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return cycles;
    return cycles.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.stage ?? c.status ?? "").toLowerCase().includes(q),
    );
  }, [cycles, searchTerm]);

  const activeCycle =
    cycles.find((c) => c.id === (selectedCycleId ?? activeCycleId)) ??
    cycles[0];

  return (
    <section className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-base-200 pb-3.5">
        <div className="flex items-start sm:items-center gap-2.5">
          <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <CalendarRange className="size-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-base-content">
                Review cycles
              </h2>
              <span className="badge badge-sm badge-ghost font-semibold">
                {cycles.length} {cycles.length === 1 ? "cycle" : "cycles"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-base-content/75 mt-0.5">
              {selectedCycleId && activeCycle
                ? `Filtered to ${activeCycle.name} for goals, workflow stage, and appraisals.`
                : (allCyclesDescription ??
                  (activeCycle
                    ? `Showing appraisals across all cycles · Goals & workflow reflect ${activeCycle.name}.`
                    : "Select a review cycle to filter goals, stage progress, and appraisals."))}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cycles.length > 3 && (
            <label className="input input-sm input-bordered rounded-xl flex items-center gap-2 bg-base-100 w-full sm:w-52">
              <Search className="size-3.5 text-base-content/50 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search cycles..."
                className="grow text-xs"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear cycle search"
                  className="text-base-content/50 hover:text-base-content"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </label>
          )}

          <button
            type="button"
            onClick={() => onSelectCycle(null)}
            className={`btn btn-sm rounded-xl gap-1.5 font-medium transition-all ${
              selectedCycleId === null
                ? "bg-primary text-primary-content border-0 shadow-xs"
                : "btn-outline border-base-300 text-base-content/80 hover:bg-base-200/70"
            }`}
          >
            <Layers className="size-3.5" />
            <span>All cycles</span>
          </button>
        </div>
      </div>

      {filteredCycles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-base-content/70">
          No review cycles match &ldquo;{searchTerm}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredCycles.map((cycle) => {
            const isExplicitlySelected = selectedCycleId === cycle.id;
            const isImplicitActive =
              selectedCycleId === null && activeCycle?.id === cycle.id;
            const cycleStage = cycle.stage ?? cycle.status;

            return (
              <button
                key={cycle.id}
                type="button"
                onClick={() =>
                  onSelectCycle(isExplicitlySelected ? null : cycle.id)
                }
                aria-pressed={isExplicitlySelected}
                className={`group text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                  isExplicitlySelected
                    ? "bg-primary/5 border-primary shadow-xs ring-1 ring-primary/25"
                    : isImplicitActive
                      ? "bg-base-200/40 border-base-300 hover:border-primary/50 hover:bg-base-200/70"
                      : "bg-base-100 border-base-200 hover:border-base-300 hover:bg-base-200/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-bold text-sm truncate ${
                          isExplicitlySelected
                            ? "text-primary"
                            : "text-base-content"
                        }`}
                      >
                        {cycle.name}
                      </span>
                      {isExplicitlySelected && (
                        <CheckCircle2 className="size-4 text-primary shrink-0" />
                      )}
                      {isImplicitActive && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-base-200 text-base-content/70 shrink-0">
                          Latest
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold shrink-0 ${getStageBadgeClass(
                      cycleStage,
                    )}`}
                  >
                    {formatCycleStage(cycleStage)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70 pt-1 border-t border-base-200/70 w-full">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-base-content/50 shrink-0" />
                    <span>
                      {formatDateLabel(cycle.startDate)} –{" "}
                      {formatDateLabel(cycle.endDate)}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1 font-medium text-base-content/80">
                    <Clock className="size-3.5 text-base-content/50 shrink-0" />
                    <span>Due {formatDateLabel(cycle.dueDate)}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
