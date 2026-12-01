import { useState, useRef, useEffect } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { PIPELINE_STAGES } from "./recruitmentData";
import type { Candidate, PipelineStage } from "./types";
import { formatApplicationSource, formatVacancyDate } from "./mappers";
import { toast } from "sonner";
import {
  Mail,
  Phone,
  Calendar,
  Award,
  Send,
  ExternalLink,
  Globe,
} from "lucide-react";

interface CandidateDetailModalProps {
  candidate: Candidate | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStage: (
    candidateId: string,
    newStage: PipelineStage,
  ) => Promise<boolean> | void;
  isUpdatingStage?: boolean;
}

export default function CandidateDetailModal({
  candidate,
  isOpen,
  onClose,
  onUpdateStage,
  isUpdatingStage = false,
}: CandidateDetailModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [selectedStage, setSelectedStage] = useState<PipelineStage>(
    candidate?.stage || "Screening",
  );

  useEffect(() => {
    if (candidate) {
      setSelectedStage(candidate.stage);
    }
  }, [candidate?.id, candidate?.stage]);

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  if (!candidate) return null;

  const sourceLabel = formatApplicationSource(candidate.source);

  const handleStageChange = async (newStage: PipelineStage) => {
    if (newStage === candidate.stage || isUpdatingStage) return;
    const updated = await onUpdateStage(candidate.id, newStage);
    if (updated !== false) {
      setSelectedStage(newStage);
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="Candidate Profile"
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <div className="space-y-5 ">
        {/* Candidate Profile summary */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-base-200/80 border border-base-200">
          <div className="size-14 rounded-full bg-primary/20 text-primary font-bold text-lg flex items-center justify-center shrink-0">
            {candidate.name
              .split(" ")
              .filter(Boolean)
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-base-content truncate capitalize">
              {candidate.name}
            </h3>
            <p className=" text-base-content/80 mt-0.5">{candidate.role}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="badge badge-sm badge-primary font-semibold">
                {candidate.stage}
              </span>
              <span className="badge badge-sm badge-ghost font-mono">
                Score: {candidate.score}/100
              </span>
              {sourceLabel && (
                <span className="badge badge-sm badge-outline gap-1">
                  <Globe className="size-3" />
                  {sourceLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Contact & Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-base-200/30 p-3.5 rounded-xl border border-base-200">
          <div className="flex items-center gap-2 text-base-content/80">
            <Mail className="size-4 shrink-0 text-base-content/80" />
            <span className="truncate">{candidate.email || "No email"}</span>
          </div>
          <div className="flex items-center gap-2 text-base-content/80">
            <Phone className="size-4 shrink-0 text-base-content/80" />
            <span>{candidate.phone || "No phone"}</span>
          </div>
          <div className="flex items-center gap-2 text-base-content/80">
            <Calendar className="size-4 shrink-0 text-base-content/80" />
            <span>
              Applied:{" "}
              {candidate.appliedDate
                ? formatVacancyDate(candidate.appliedDate)
                : "Recent"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-base-content/80">
            <Award className="size-4 shrink-0 text-base-content/80" />
            {candidate.resumeUrl ? (
              <a
                href={candidate.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link link-primary inline-flex items-center gap-1 truncate"
              >
                <span>View Resume</span>
                <ExternalLink className="size-3.5 shrink-0" />
              </a>
            ) : (
              <span>{candidate.experience || "No resume attached"}</span>
            )}
          </div>
        </div>

        {candidate.notes && (
          <div className="rounded-xl border border-base-200 bg-base-200/20 p-3.5 text-sm text-base-content/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-base-content/60 mb-1">
              Notes
            </p>
            <p>{candidate.notes}</p>
          </div>
        )}

        {/* Pipeline Stage Movement */}
        <div>
          <label className=" font-bold text-base-content block mb-2">
            Update Pipeline Stage
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PIPELINE_STAGES.map((st) => (
              <button
                key={st}
                type="button"
                disabled={isUpdatingStage}
                onClick={() => void handleStageChange(st)}
                className={`px-3 py-2 rounded-xl font-semibold text-center transition-all disabled:opacity-60 ${
                  selectedStage === st
                    ? "bg-primary text-white shadow-xs"
                    : "bg-base-200 text-base-content/80 hover:bg-base-300"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Close
          </button>

          <button
            type="button"
            onClick={() => {
              toast.success(`Evaluation email sent to ${candidate.name}`);
              onClose();
            }}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 rounded-xl px-4 gap-1.5 shadow-sm shadow-primary/20"
          >
            <Send className="size-3.5" />
            <span>Send Email</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
