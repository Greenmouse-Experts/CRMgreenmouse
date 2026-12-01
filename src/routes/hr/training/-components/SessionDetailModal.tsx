import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import CancelSessionModal from "./CancelSessionModal";
import type { TrainingSession } from "./types";
import {
  formatSessionDate,
  isParticipantAttendanceRecorded,
  normalizeTrainingParticipant,
} from "./mappers";
import {
  useMarkTrainingAttendance,
  useTrainingSessionParticipants,
} from "@/api/trainingApi";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import {
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  MinusCircle,
  Play,
  Users,
  X,
  XCircle,
} from "lucide-react";

interface SessionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: TrainingSession | null;
  onAdvanceStatus?: (
    sessionId: string,
    status: "in_progress" | "completed",
  ) => void;
  onCancelSession?: (sessionId: string, reason: string) => Promise<void> | void;
}

export default function SessionDetailModal({
  isOpen,
  onClose,
  session,
  onAdvanceStatus,
  onCancelSession,
}: SessionDetailModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [attendanceTarget, setAttendanceTarget] = useState<{
    enrollmentId: string;
    status: "attended" | "absent" | "excused";
  } | null>(null);
  const [attendanceNotes, setAttendanceNotes] = useState("");
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const participantsQuery = useTrainingSessionParticipants(
    isOpen ? session?.id : undefined,
  );
  const markAttendanceMutation = useMarkTrainingAttendance();

  useEffect(() => {
    if (isOpen) {
      setAttendanceTarget(null);
      setAttendanceNotes("");
      setIsCancelModalOpen(false);
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  if (!session) return null;

  const participants = (participantsQuery.data ?? []).map(
    normalizeTrainingParticipant,
  );

  const handleAttendance = async (
    enrollmentId: string,
    status: "attended" | "absent" | "excused",
    notes: string,
  ) => {
    const trimmedNotes = notes.trim();
    if (!trimmedNotes) {
      toast.error("Please enter attendance notes.");
      return;
    }
    try {
      await markAttendanceMutation.mutateAsync({
        sessionId: session.id,
        enrollmentId,
        status,
        notes: trimmedNotes,
      });
      toast.success(`Marked as ${status}`);
      setAttendanceTarget(null);
      setAttendanceNotes("");
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const attendanceBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "attended":
        return "badge-success badge-outline";
      case "absent":
        return "badge-error badge-outline";
      case "excused":
        return "badge-warning badge-outline";
      default:
        return "badge-ghost";
    }
  };

  return (
    <>
      <Modal
        ref={modalRef}
        title={
          <div className="flex items-center gap-2">
            <Calendar className="size-5 text-primary" />
            <span>{session.course}</span>
          </div>
        }
        maxWidth="max-w-3xl"
        onClose={onClose}
      >
        <div className="space-y-5">
          <div className="rounded-xl border border-base-200 bg-base-200/30 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <span className="text-base-content/70 block">Date</span>
              <span className="font-semibold text-base-content">
                {session.date}
              </span>
            </div>
            <div>
              <span className="text-base-content/70 block">Trainer</span>
              <span className="font-semibold text-base-content">
                {session.trainer}
              </span>
            </div>
            <div>
              <span className="text-base-content/70 block">Mode</span>
              <span className="font-semibold text-base-content">
                {session.mode}
              </span>
            </div>
            <div>
              <span className="text-base-content/70 block">Status</span>
              <span className="badge badge-sm badge-info font-semibold">
                {session.status}
              </span>
            </div>
          </div>

          {session.cancellationReason && (
            <div className="rounded-xl border border-error/30 bg-error/5 px-3.5 py-2.5 text-xs text-error">
              <span className="font-semibold">Cancellation reason:</span>{" "}
              {session.cancellationReason}
            </div>
          )}

          {/* Participants */}
          <div className="space-y-2.5">
            <h4 className="font-bold uppercase tracking-wider text-xs text-base-content/80 flex items-center gap-1.5">
              <Users className="size-4 text-primary" />
              <span>Participants ({participants.length})</span>
            </h4>

            {participantsQuery.isLoading ? (
              <p className="text-sm text-base-content/70">
                Loading participants...
              </p>
            ) : participants.length === 0 ? (
              <p className="text-sm text-base-content/70">
                No participants enrolled in this session yet.
              </p>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {participants.map((p) => {
                  const attendanceRecorded = isParticipantAttendanceRecorded(p);
                  const isEditingAttendance =
                    !attendanceRecorded &&
                    attendanceTarget?.enrollmentId === p.enrollmentId;
                  const activeAttendanceStatus = isEditingAttendance
                    ? attendanceTarget.status
                    : p.attendanceStatus;

                  return (
                    <li
                      key={p.enrollmentId || p.name}
                      className="rounded-xl border border-base-200 bg-base-100 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-sm text-base-content">
                              {p.name}
                            </p>
                            {p.employeeNumber && (
                              <span className="badge badge-sm badge-ghost font-mono">
                                {p.employeeNumber}
                              </span>
                            )}
                            <span
                              className={`badge badge-sm font-semibold capitalize ${attendanceBadgeClass(
                                p.attendanceStatus,
                              )}`}
                            >
                              {p.attendanceStatus.replace(/_/g, " ")}
                            </span>
                          </div>
                          <p className="text-xs text-base-content/70 capitalize">
                            {p.department ? `${p.department} • ` : ""}
                            Enrollment: {p.status.replace(/_/g, " ")}
                            {p.attendanceRecordedAt
                              ? ` • Recorded ${formatSessionDate(p.attendanceRecordedAt)}`
                              : ""}
                          </p>
                          {p.attendanceNotes && (
                            <p className="text-xs text-base-content/75 mt-0.5">
                              Note: {p.attendanceNotes}
                            </p>
                          )}
                        </div>

                        {p.enrollmentId && !attendanceRecorded && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAttendanceTarget({
                                  enrollmentId: p.enrollmentId,
                                  status: "attended",
                                });
                                if (!isEditingAttendance) {
                                  setAttendanceNotes("");
                                }
                              }}
                              disabled={markAttendanceMutation.isPending}
                              className={`btn btn-sm rounded-lg gap-1 ${
                                activeAttendanceStatus === "attended"
                                  ? "btn-success text-white"
                                  : "btn-outline btn-success"
                              }`}
                            >
                              <Check className="size-3" />
                              <span>Attended</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAttendanceTarget({
                                  enrollmentId: p.enrollmentId,
                                  status: "absent",
                                });
                                if (!isEditingAttendance) {
                                  setAttendanceNotes("");
                                }
                              }}
                              disabled={markAttendanceMutation.isPending}
                              className={`btn btn-sm rounded-lg gap-1 ${
                                activeAttendanceStatus === "absent"
                                  ? "btn-error text-white"
                                  : "btn-outline btn-error"
                              }`}
                            >
                              <X className="size-3" />
                              <span>Absent</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAttendanceTarget({
                                  enrollmentId: p.enrollmentId,
                                  status: "excused",
                                });
                                if (!isEditingAttendance) {
                                  setAttendanceNotes("");
                                }
                              }}
                              disabled={markAttendanceMutation.isPending}
                              className={`btn btn-sm rounded-lg gap-1 ${
                                activeAttendanceStatus === "excused"
                                  ? "btn-warning text-white"
                                  : "btn-outline btn-warning"
                              }`}
                            >
                              <MinusCircle className="size-3" />
                              <span>Excused</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditingAttendance && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
                          <span className="badge badge-sm badge-ghost capitalize font-semibold shrink-0">
                            {attendanceTarget.status}
                          </span>
                          <input
                            type="text"
                            required
                            value={attendanceNotes}
                            onChange={(e) => setAttendanceNotes(e.target.value)}
                            placeholder="Attendance notes (required)..."
                            aria-label={`Attendance notes for ${p.name}`}
                            className="input input-bordered input-xs flex-1 min-w-[180px] rounded-lg bg-base-200/80"
                          />
                          <button
                            type="button"
                            disabled={
                              markAttendanceMutation.isPending ||
                              !attendanceNotes.trim()
                            }
                            onClick={() =>
                              handleAttendance(
                                attendanceTarget.enrollmentId,
                                attendanceTarget.status,
                                attendanceNotes,
                              )
                            }
                            className="btn btn-sm bg-primary text-white rounded-lg"
                          >
                            {markAttendanceMutation.isPending
                              ? "Saving..."
                              : "Save attendance"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAttendanceTarget(null);
                              setAttendanceNotes("");
                            }}
                            className="btn btn-sm btn-ghost rounded-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-base-200">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-sm btn-ghost rounded-xl"
              >
                Close
              </button>
              {session.courseId && (
                <Link
                  to="/hr/training/$id"
                  params={{ id: session.courseId }}
                  onClick={onClose}
                  className="btn btn-sm btn-ghost text-primary rounded-xl gap-1"
                >
                  <span>View course page</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2">
              {session.status === "Scheduled" && onAdvanceStatus && (
                <button
                  type="button"
                  onClick={() => {
                    onAdvanceStatus(session.id, "in_progress");
                    onClose();
                  }}
                  className="btn btn-sm bg-primary text-white hover:bg-primary/90 rounded-xl gap-1.5"
                >
                  <Play className="size-4" />
                  <span>Start session</span>
                </button>
              )}
              {session.status === "In Progress" && onAdvanceStatus && (
                <button
                  type="button"
                  onClick={() => {
                    onAdvanceStatus(session.id, "completed");
                    onClose();
                  }}
                  className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl gap-1.5"
                >
                  <CheckCircle2 className="size-4" />
                  <span>Complete session</span>
                </button>
              )}
              {session.status === "Scheduled" && onCancelSession && (
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="btn btn-sm btn-outline btn-error rounded-xl gap-1.5"
                >
                  <XCircle className="size-4" />
                  <span>Cancel session</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <CancelSessionModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        sessionLabel={`${session.course} (${session.date})`}
        onConfirm={async (reason) => {
          if (onCancelSession) {
            await onCancelSession(session.id, reason);
            setIsCancelModalOpen(false);
            onClose();
          }
        }}
      />
    </>
  );
}
