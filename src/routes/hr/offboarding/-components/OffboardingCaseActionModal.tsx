import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { get_user_value } from "@/store/authStore";
import type { OffboardingCase } from "./types";
import { AlertTriangle, Ban, CheckCircle2, FileCheck2 } from "lucide-react";

export type OffboardingCaseActionType =
  | "accept"
  | "cancel"
  | "approve_settlement";

interface OffboardingCaseActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  action: OffboardingCaseActionType | null;
  targetCase: OffboardingCase | null;
  onConfirm: (noteOrReason?: string) => Promise<void> | void;
  isPending?: boolean;
}

const ACTION_CONFIG: Record<
  OffboardingCaseActionType,
  {
    title: string;
    description: string;
    confirmLabel: string;
    buttonClass: string;
    fieldLabel: string;
    placeholder: string;
    required: boolean;
  }
> = {
  accept: {
    title: "Accept Offboarding Notice",
    description:
      "Acknowledge the resignation or separation notice and move this case into active clearance.",
    confirmLabel: "Accept Notice",
    buttonClass: "bg-primary text-white hover:bg-primary/90 border-0",
    fieldLabel: "Acceptance Note (optional)",
    placeholder:
      "e.g. Resignation acknowledged; 30-day notice period confirmed.",
    required: false,
  },
  approve_settlement: {
    title: "Approve Final Settlement",
    description:
      "Approve the submitted final settlement earnings and deductions for payout.",
    confirmLabel: "Approve Settlement",
    buttonClass: "bg-primary text-white hover:bg-primary/90 border-0",
    fieldLabel: "Approval Note (optional)",
    placeholder:
      "e.g. Final payroll reconciliation verified and approved for payout.",
    required: false,
  },
  cancel: {
    title: "Cancel Offboarding",
    description:
      "Cancelling stops the offboarding pipeline for this employee. Provide a clear reason for the audit trail.",
    confirmLabel: "Cancel Offboarding",
    buttonClass: "btn-error text-white border-0",
    fieldLabel: "Cancellation Reason *",
    placeholder: "Explain why this offboarding case is being cancelled...",
    required: true,
  },
};

export default function OffboardingCaseActionModal({
  isOpen,
  onClose,
  action,
  targetCase,
  onConfirm,
  isPending = false,
}: OffboardingCaseActionModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [textValue, setTextValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && action) {
      setTextValue("");
      setError("");
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, action, targetCase?.id]);

  if (!action || !targetCase) return null;

  const cfg = ACTION_CONFIG[action];
  const currentUserId = get_user_value()?.user?.id;
  const isSamePreparer = Boolean(
    action === "approve_settlement" &&
    currentUserId &&
    targetCase.settlement?.preparedBy &&
    targetCase.settlement.preparedBy === currentUserId,
  );

  const renderIcon = () => {
    switch (action) {
      case "accept":
        return <CheckCircle2 className="size-4 text-primary" />;
      case "approve_settlement":
        return <FileCheck2 className="size-4 text-primary" />;
      case "cancel":
        return <Ban className="size-4 text-error" />;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textValue.trim();
    if (cfg.required && !trimmed) {
      setError("Please provide a cancellation reason before continuing.");
      return;
    }
    setError("");
    await onConfirm(trimmed || undefined);
  };

  return (
    <Modal
      ref={modalRef}
      title={
        <div className="flex items-center gap-2">
          {renderIcon()}
          <span>{cfg.title}</span>
        </div>
      }
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-base-200 bg-base-200/40 p-3.5 text-sm space-y-1">
          <p className="font-bold text-base-content">
            {targetCase.employee}
            <span className="font-normal text-base-content/70">
              {" "}
              · {targetCase.department}
            </span>
          </p>
          <p className="text-base-content/80">{cfg.description}</p>
        </div>

        {isSamePreparer && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              You prepared this settlement. A different authorized user must
              approve it.
            </span>
          </div>
        )}

        <div>
          <label
            htmlFor="offboarding-case-action-note"
            className="font-semibold text-sm text-base-content/80 block mb-1.5"
          >
            {cfg.fieldLabel}
          </label>
          <textarea
            id="offboarding-case-action-note"
            rows={3}
            value={textValue}
            onChange={(e) => {
              setTextValue(e.target.value);
              if (error) setError("");
            }}
            placeholder={cfg.placeholder}
            disabled={isPending}
            className="textarea textarea-bordered w-full rounded-xl bg-base-200/70"
          />
          {error && <p className="text-error text-xs mt-1">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className={`btn btn-sm rounded-xl px-4 gap-1.5 ${cfg.buttonClass}`}
          >
            {isPending && (
              <span className="loading loading-spinner loading-xs" />
            )}
            <span>{isPending ? "Processing..." : cfg.confirmLabel}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
