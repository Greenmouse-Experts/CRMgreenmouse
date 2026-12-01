import { useEffect, useRef } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import type { Candidate } from "./types";
import { formatVacancyDate, type OfferDetails } from "./mappers";
import {
  Check,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Send,
  UserCheck,
  XCircle,
} from "lucide-react";

interface OfferFlowModalProps {
  candidate: Candidate | null;
  offer: OfferDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onDecideOffer: (
    offerId: string,
    decision: "approve" | "send" | "accept" | "decline",
  ) => Promise<unknown>;
  onCreateOfferClick?: () => void;
  onConvertToEmployeeClick?: () => void;
  isPending?: boolean;
  isLoadingOffer?: boolean;
}

const normalizeOfferStatus = (status?: string) =>
  String(status ?? "")
    .trim()
    .toLowerCase();

const getOfferStatusBadge = (status: string) => {
  switch (status) {
    case "approved":
    case "approve":
      return {
        label: "Approved",
        className: "bg-sky-50 text-sky-700 border-sky-200",
      };
    case "sent":
    case "send":
      return {
        label: "Sent to candidate",
        className: "bg-indigo-50 text-indigo-700 border-indigo-200",
      };
    case "accepted":
    case "accept":
      return {
        label: "Accepted",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "declined":
    case "decline":
      return {
        label: "Declined",
        className: "bg-rose-50 text-rose-700 border-rose-200",
      };
    default:
      return {
        label: status ? status.replaceAll("_", " ") : "Pending approval",
        className: "bg-amber-50 text-amber-700 border-amber-200",
      };
  }
};

export default function OfferFlowModal({
  candidate,
  offer,
  isOpen,
  onClose,
  onDecideOffer,
  onCreateOfferClick,
  onConvertToEmployeeClick,
  isPending = false,
  isLoadingOffer = false,
}: OfferFlowModalProps) {
  const modalRef = useRef<ModalHandle>(null);

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  const status = normalizeOfferStatus(offer?.status);
  const isApproved = status === "approved" || status === "approve";
  const isSent = status === "sent" || status === "send";
  const isAccepted = status === "accepted" || status === "accept";
  const isDeclined = status === "declined" || status === "decline";
  const needsApproval = Boolean(
    offer && !isApproved && !isSent && !isAccepted && !isDeclined,
  );
  const isHired = candidate?.stage === "Hired";

  const steps = [
    {
      key: "create",
      label: "Create",
      done: Boolean(offer),
      active: !offer,
    },
    {
      key: "approve",
      label: "Approve",
      done: isApproved || isSent || isAccepted || isDeclined,
      active: needsApproval,
    },
    {
      key: "send",
      label: "Send",
      done: isSent || isAccepted || isDeclined,
      active: isApproved,
    },
    {
      key: "decision",
      label: "Decision",
      done: isAccepted || isDeclined,
      active: isSent,
    },
    {
      key: "convert",
      label: "Convert",
      done: isHired,
      active: isAccepted && !isHired,
    },
  ];

  const badge = offer
    ? getOfferStatusBadge(status)
    : {
        label: "Not created",
        className: "bg-base-200 text-base-content/70 border-base-300",
      };

  const formattedSalary =
    offer?.salaryAmount !== undefined && Number.isFinite(offer.salaryAmount)
      ? `${(offer.salaryCurrency || "NGN").toUpperCase()} ${offer.salaryAmount.toLocaleString()}${offer.salaryPeriod ? ` / ${offer.salaryPeriod}` : ""}`
      : "—";

  return (
    <Modal
      ref={modalRef}
      title={
        <div className="flex items-center gap-2">
          <FileCheck2 className="size-4 text-primary" />
          <span>Offer Workflow</span>
        </div>
      }
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <div className="space-y-5">
        {candidate && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-base-200/50 border border-base-200 px-3.5 py-2.5 text-sm">
            <div className="min-w-0">
              <p className="font-semibold text-base-content truncate capitalize">
                {candidate.name}
              </p>
              <p className="text-xs text-base-content/75 truncate">
                {candidate.role} · Stage: {candidate.stage}
              </p>
            </div>
            <span
              className={`badge badge-sm border font-semibold shrink-0 capitalize ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>
        )}

        {/* Stepper: Create -> Approve -> Send -> Decision -> Convert */}
        <div className="grid grid-cols-5 gap-2">
          {steps.map((step, idx) => (
            <div
              key={step.key}
              className="flex flex-col items-center gap-1.5 text-center"
            >
              <div
                className={`size-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors ${
                  step.done
                    ? "bg-primary text-white border-primary"
                    : step.active
                      ? "bg-primary/15 text-primary border-primary ring-2 ring-primary/20"
                      : "bg-base-200 text-base-content/60 border-base-300"
                }`}
              >
                {step.done ? <Check className="size-4" /> : idx + 1}
              </div>
              <span
                className={`text-xs font-medium ${
                  step.active
                    ? "text-primary font-bold"
                    : step.done
                      ? "text-base-content"
                      : "text-base-content/60"
                }`}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>

        {isLoadingOffer && !offer ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-base-content/70">
            <Loader2 className="size-4 animate-spin" />
            <span>Loading offer details...</span>
          </div>
        ) : !offer ? (
          <div className="rounded-xl border border-dashed border-base-300 bg-base-200/30 p-5 text-center space-y-3">
            <p className="text-sm text-base-content/80">
              No active offer was found for this application yet.
            </p>
            {onCreateOfferClick && (
              <button
                type="button"
                onClick={onCreateOfferClick}
                className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
              >
                <FileCheck2 className="size-3.5" />
                <span>Create offer</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-base-200 bg-base-200/20 p-3.5 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-base-content/70">Compensation</span>
                <span className="font-semibold text-base-content">
                  {formattedSalary}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base-content/70">Start date</span>
                <span className="font-medium text-base-content">
                  {formatVacancyDate(offer.startDate)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base-content/70">Expires at</span>
                <span className="font-medium text-base-content">
                  {formatVacancyDate(offer.expiresAt)}
                </span>
              </div>
              {offer.terms && (
                <div className="pt-2 border-t border-base-200">
                  <p className="text-xs font-semibold text-base-content/70 mb-0.5">
                    Offer terms
                  </p>
                  <p className="text-xs text-base-content/80 whitespace-pre-wrap">
                    {offer.terms}
                  </p>
                </div>
              )}
            </div>

            {needsApproval && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
                This offer has been created and is awaiting approval. Approve it
                next so it can be sent to the candidate.
              </div>
            )}

            {isApproved && (
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900">
                This offer is approved. Send the offer to the candidate to move
                to the next step.
              </div>
            )}

            {isSent && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-900">
                Offer has been sent to the candidate. Record whether the
                candidate accepted or declined it.
              </div>
            )}

            {isAccepted && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 font-medium">
                {isHired
                  ? "Offer accepted and candidate has been converted to an employee."
                  : "Offer accepted! This candidate is ready for final hiring and employee conversion."}
              </div>
            )}

            {isDeclined && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-900 flex items-center justify-between gap-3">
                <span>This offer was declined by the candidate.</span>
                {onCreateOfferClick && (
                  <button
                    type="button"
                    onClick={onCreateOfferClick}
                    className="btn btn-xs btn-outline rounded-lg shrink-0"
                  >
                    Create new offer
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Close
          </button>

          {offer && needsApproval && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => void onDecideOffer(offer.id, "approve")}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
            >
              {isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="size-3.5" />
              )}
              <span>{isPending ? "Approving..." : "Approve offer"}</span>
            </button>
          )}

          {offer && isApproved && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => void onDecideOffer(offer.id, "send")}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
            >
              {isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              <span>{isPending ? "Sending..." : "Send offer"}</span>
            </button>
          )}

          {offer && isSent && (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => void onDecideOffer(offer.id, "decline")}
                className="btn btn-sm btn-outline btn-error rounded-xl px-4 gap-1.5"
              >
                <XCircle className="size-3.5" />
                <span>Decline</span>
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => void onDecideOffer(offer.id, "accept")}
                className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
              >
                {isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                <span>{isPending ? "Updating..." : "Mark accepted"}</span>
              </button>
            </>
          )}

          {offer && isAccepted && !isHired && onConvertToEmployeeClick && (
            <button
              type="button"
              disabled={isPending}
              onClick={onConvertToEmployeeClick}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
            >
              <UserCheck className="size-3.5" />
              <span>Convert to employee</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
