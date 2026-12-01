import { useEffect, useRef } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { ExternalLink, FileText } from "lucide-react";
import {
  formatFullDate,
  formatTimeShort,
  statusBadgeForRequest,
} from "./selfServiceUtils";
import type { CorrectionRequestDetail } from "./types";

interface CorrectionRequestModalProps {
  request: CorrectionRequestDetail | null;
  onClose: () => void;
  onViewAttendance?: () => void;
}

export default function CorrectionRequestModal({
  request,
  onClose,
  onViewAttendance,
}: CorrectionRequestModalProps) {
  const modalRef = useRef<ModalHandle>(null);

  useEffect(() => {
    if (request) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [request]);

  if (!request) {
    return (
      <Modal
        ref={modalRef}
        title="Attendance Correction Request"
        onClose={onClose}
      />
    );
  }

  return (
    <Modal
      ref={modalRef}
      title={`Attendance Correction · ${formatFullDate(request.date)}`}
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-base-200 bg-base-200/80 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="font-mono text-xs sm:text-sm font-semibold text-base-content truncate">
              {request.id}
            </div>
            {statusBadgeForRequest(request.statusLabel, request.tone)}
          </div>
          <div className="mt-1 text-sm text-base-content/80">
            {request.correctionTypeLabel} · {formatFullDate(request.date)}
          </div>
        </div>

        <div className="space-y-1.5 text-sm">
          {request.staffName && (
            <div className="flex items-center justify-between py-1">
              <span className="text-base-content/80">Staff</span>
              <span className="font-medium text-base-content">
                {request.staffName}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between py-1">
            <span className="text-base-content/80">Corrected Clock In</span>
            <span className="text-base-content">
              {formatTimeShort(request.correctedClockInAt)}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-base-content/80">Corrected Clock Out</span>
            <span className="text-base-content">
              {formatTimeShort(request.correctedClockOutAt)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-base-200 py-1.5 gap-4">
            <span className="font-semibold text-base-content">Reason</span>
            <span className="text-right text-base-content/80">
              {request.reason || "—"}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-base-200 py-1.5">
            <span className="font-semibold text-base-content">Submitted</span>
            <span className="text-base-content/80">
              {formatFullDate(request.createdAt ?? request.date)}
            </span>
          </div>
          {request.reviewedAt && (
            <div className="flex items-center justify-between border-t border-base-200 py-1.5">
              <span className="font-semibold text-base-content">Reviewed</span>
              <span className="text-base-content/80">
                {formatFullDate(request.reviewedAt)}
              </span>
            </div>
          )}
          {request.rejectionReason && (
            <div className="flex items-center justify-between border-t border-base-200 py-1.5 gap-4">
              <span className="font-semibold text-rose-600">
                Rejection Reason
              </span>
              <span className="text-right text-rose-600">
                {request.rejectionReason}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-base-200 py-1.5">
            <span className="font-semibold text-base-content">Evidence</span>
            {request.evidenceUrl ? (
              <a
                href={request.evidenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <FileText className="size-3.5" />
                <span>View evidence</span>
                <ExternalLink className="size-3" />
              </a>
            ) : (
              <span className="text-base-content/60">None attached</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
        {onViewAttendance && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewAttendance();
            }}
            className="btn btn-sm btn-outline rounded-xl"
          >
            Go to Attendance
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="btn btn-sm btn-ghost rounded-xl"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}
