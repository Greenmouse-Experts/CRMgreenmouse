import { useMemo, useState } from "react";
import type { Candidate, PipelineStage } from "./types";
import { PIPELINE_STAGES } from "./recruitmentData";
import CustomTable, { type columnType } from "@/components/tables/CustomTable";
import { ChevronRight, Loader2, Search } from "lucide-react";

interface CandidatePipelineProps {
  candidates: Candidate[];
  onSelectCandidate: (candidate: Candidate) => void;
  onAdvanceStage: (
    candidateId: string,
    nextStage: PipelineStage,
  ) => Promise<boolean> | void;
  advancingCandidateId?: string | null;
}

const getNextStage = (currentStage: PipelineStage): PipelineStage | null => {
  const idx = PIPELINE_STAGES.indexOf(currentStage);
  if (idx >= 0 && idx < PIPELINE_STAGES.length - 1) {
    return PIPELINE_STAGES[idx + 1];
  }
  return null;
};

const getScoreColor = (score: number) => {
  if (score >= 85) return "text-emerald-600 bg-emerald-50 border-emerald-200";
  if (score >= 75) return "text-blue-600 bg-blue-50 border-blue-200";
  return "text-amber-600 bg-amber-50 border-amber-200";
};

const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const avatarColors = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
  "bg-violet-100 text-violet-700",
];

const getAvatarColor = (name: string, index: number) => {
  return avatarColors[(name.charCodeAt(0) + index) % avatarColors.length];
};

export default function CandidatePipeline({
  candidates,
  onSelectCandidate,
  onAdvanceStage,
  advancingCandidateId,
}: CandidatePipelineProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.stage.toLowerCase().includes(q),
    );
  }, [candidates, searchTerm]);

  const columns: columnType<Candidate>[] = [
    {
      key: "name",
      label: "Candidate",
      render: (_, candidate) => (
        <div
          className="flex items-center gap-3"
          onClick={() => onSelectCandidate(candidate)}
        >
          <div
            className={`size-8 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${getAvatarColor(candidate.name, 0)}`}
          >
            {getInitials(candidate.name)}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-base-content truncate hover:text-primary transition-colors cursor-pointer">
              {candidate.name}
            </p>
            <p className="text-sm text-base-content/60 truncate">
              {candidate.role}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "stage",
      label: "Stage",
      render: (_, candidate) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-base-200/80 border border-base-300/80 text-base-content/80">
          {candidate.stage}
        </span>
      ),
    },
    {
      key: "score",
      label: "Score",
      render: (_, candidate) => (
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 bg-base-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                candidate.score >= 85
                  ? "bg-emerald-500"
                  : candidate.score >= 75
                    ? "bg-blue-500"
                    : "bg-amber-500"
              }`}
              style={{ width: `${candidate.score}%` }}
            />
          </div>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded border ${getScoreColor(candidate.score)}`}
          >
            {candidate.score}%
          </span>
        </div>
      ),
    },
    {
      key: "appliedDate",
      label: "Applied",
      render: (_, candidate) => (
        <span className="text-sm text-base-content/60">
          {candidate.appliedDate
            ? new Date(candidate.appliedDate).toLocaleDateString()
            : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, candidate) => {
        const nextStage = getNextStage(candidate.stage);
        if (!nextStage) return null;

        const isAdvancing = advancingCandidateId === candidate.id;
        const isDisabled = Boolean(advancingCandidateId);
        const isOfferStep = nextStage === "Offer";
        const isApproveOfferStep =
          candidate.stage === "Offer" && nextStage === "Hired";

        return (
          <button
            type="button"
            disabled={isDisabled}
            onClick={(e) => {
              e.stopPropagation();
              void onAdvanceStage(candidate.id, nextStage);
            }}
            className="btn btn-ghost btn-sm text-base-content/80 hover:text-primary hover:bg-primary/10 rounded-lg px-2 py-1 flex items-center gap-1 disabled:opacity-50"
            title={
              isOfferStep
                ? "Create offer"
                : isApproveOfferStep
                  ? "Approve offer to move to Hired"
                  : `Advance to ${nextStage}`
            }
          >
            {isAdvancing ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <ChevronRight className="size-3" />
            )}
            <span>
              {isAdvancing
                ? isApproveOfferStep
                  ? "Approving..."
                  : "Advancing..."
                : isOfferStep
                  ? "Create offer"
                  : isApproveOfferStep
                    ? "Approve offer"
                    : "Advance"}
            </span>
          </button>
        );
      },
    },
  ];

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm">
      <div className="p-4 sm:p-6 border-b border-base-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-base-content">
              Candidate pipeline
            </h2>
            <p className="text-base-content/60">
              Track candidates across each stage of hiring and review
              evaluations
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-base-content/60" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search candidates..."
              aria-label="Search candidates"
              className="input input-sm w-full pl-9 bg-base-200/80 border-base-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      <CustomTable
        data={filteredCandidates}
        columns={columns}
        actions={[]}
        onRowClick={onSelectCandidate}
        ring={false}
      />
    </div>
  );
}
