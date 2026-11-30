import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import {
  useCalibrateAppraisal,
  useCalibrationHistory,
  useManagerReviewAppraisal,
  useSelfAssessAppraisal,
  useSignOffAppraisal,
} from "@/api/performanceApi";
import type { AppraisalRecord } from "./types";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  History,
  Scale,
  Send,
  UserCheck,
} from "lucide-react";

type ModalTab = "overview" | "self" | "manager" | "calibrate" | "signoff";

interface HrAppraisalModalProps {
  isOpen: boolean;
  onClose: () => void;
  appraisal: AppraisalRecord | null;
}

const VALID_RATING_ERROR = "Rating must be a number between 1 and 5.";

export default function HrAppraisalModal({
  isOpen,
  onClose,
  appraisal,
}: HrAppraisalModalProps) {
  const modalRef = useRef<ModalHandle>(null);

  const selfAssessMutation = useSelfAssessAppraisal();
  const managerReviewMutation = useManagerReviewAppraisal();
  const calibrateMutation = useCalibrateAppraisal();
  const signOffMutation = useSignOffAppraisal();

  const calibrationQuery = useCalibrationHistory(
    isOpen && appraisal?.id ? appraisal.id : undefined,
  );

  const [activeTab, setActiveTab] = useState<ModalTab>("overview");
  const [selfRating, setSelfRating] = useState("4");
  const [selfAssessment, setSelfAssessment] = useState("");
  const [managerRating, setManagerRating] = useState("4");
  const [managerComments, setManagerComments] = useState("");
  const [calibratedRating, setCalibratedRating] = useState("4");
  const [calibrationReason, setCalibrationReason] = useState("");
  const [signOffFeedback, setSignOffFeedback] = useState("");

  useEffect(() => {
    if (isOpen && appraisal) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, appraisal?.id]);

  useEffect(() => {
    if (!isOpen || !appraisal) return;
    setActiveTab("overview");
    setSelfRating(appraisal.selfScore ? String(appraisal.selfScore) : "4");
    setSelfAssessment(appraisal.selfAssessment ?? "");
    setManagerRating(
      appraisal.managerScore ? String(appraisal.managerScore) : "4",
    );
    setManagerComments(appraisal.managerComments ?? "");
    const defaultCalibrated =
      appraisal.calibratedScore ??
      appraisal.managerScore ??
      (appraisal.rating !== "—" ? appraisal.rating : undefined);
    setCalibratedRating(defaultCalibrated ? String(defaultCalibrated) : "4");
    setCalibrationReason("");
    setSignOffFeedback(appraisal.signOffFeedback ?? "");
  }, [isOpen, appraisal?.id]);

  if (!appraisal) {
    return (
      <Modal ref={modalRef} title="Appraisal Review" onClose={onClose} />
    );
  }

  const calibrationHistory = calibrationQuery.data ?? [];
  const isCompleted = appraisal.status === "Completed";
  const isMutating =
    selfAssessMutation.isPending ||
    managerReviewMutation.isPending ||
    calibrateMutation.isPending ||
    signOffMutation.isPending;

  const parseRating = (raw: string): number | null => {
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 1 || val > 5) return null;
    return val;
  };

  const handleSelfAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    const rating = parseRating(selfRating);
    if (rating === null) {
      toast.error(VALID_RATING_ERROR);
      return;
    }
    try {
      await toast
        .promise(
          selfAssessMutation.mutateAsync({
            appraisalId: appraisal.id,
            rating,
            assessment: selfAssessment.trim() || undefined,
          }),
          {
            loading: "Submitting self-assessment...",
            success: "Self-assessment submitted",
            error: (err) => extract_message(err),
          },
        )
        .unwrap();
      setActiveTab("overview");
    } catch {
      // Handled by toast.promise
    }
  };

  const handleManagerReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const rating = parseRating(managerRating);
    if (rating === null) {
      toast.error(VALID_RATING_ERROR);
      return;
    }
    try {
      await toast
        .promise(
          managerReviewMutation.mutateAsync({
            appraisalId: appraisal.id,
            rating,
            comments: managerComments.trim() || undefined,
          }),
          {
            loading: "Submitting manager review...",
            success: "Manager review submitted",
            error: (err) => extract_message(err),
          },
        )
        .unwrap();
      setActiveTab("overview");
    } catch {
      // Handled by toast.promise
    }
  };

  const handleCalibrate = async (e: React.FormEvent) => {
    e.preventDefault();
    const rating = parseRating(calibratedRating);
    if (rating === null) {
      toast.error(VALID_RATING_ERROR);
      return;
    }
    try {
      await toast
        .promise(
          calibrateMutation.mutateAsync({
            appraisalId: appraisal.id,
            rating,
            reason: calibrationReason.trim() || undefined,
          }),
          {
            loading: "Calibrating appraisal rating...",
            success: "Appraisal rating calibrated",
            error: (err) => extract_message(err),
          },
        )
        .unwrap();
      setCalibrationReason("");
      setActiveTab("overview");
    } catch {
      // Handled by toast.promise
    }
  };

  const handleSignOff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await toast
        .promise(
          signOffMutation.mutateAsync({
            appraisalId: appraisal.id,
            feedback: signOffFeedback.trim() || undefined,
          }),
          {
            loading: "Signing off appraisal...",
            success: "Appraisal signed off",
            error: (err) => extract_message(err),
          },
        )
        .unwrap();
      setActiveTab("overview");
    } catch {
      // Handled by toast.promise
    }
  };

  const tabs: { id: ModalTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "self", label: "Self-Assessment" },
    { id: "manager", label: "Manager Review" },
    { id: "calibrate", label: "Calibration" },
    { id: "signoff", label: "Sign-Off" },
  ];

  return (
    <Modal
      ref={modalRef}
      title={`${appraisal.employee} · ${appraisal.cycle || "Appraisal"}`}
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Top Metrics Banner */}
        <div className="rounded-xl border border-base-200 bg-base-200/40 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div>
            <span className="text-xs text-base-content/70 block">Reviewer</span>
            <span className="font-semibold text-base-content">
              {appraisal.reviewer || "—"}
            </span>
          </div>
          <div>
            <span className="text-xs text-base-content/70 block">
              Self Score
            </span>
            <span className="font-semibold text-base-content">
              {appraisal.selfScore ? `${appraisal.selfScore} / 5.0` : "—"}
            </span>
          </div>
          <div>
            <span className="text-xs text-base-content/70 block">
              Manager Score
            </span>
            <span className="font-semibold text-base-content">
              {appraisal.managerScore
                ? `${appraisal.managerScore} / 5.0`
                : "—"}
            </span>
          </div>
          <div>
            <span className="text-xs text-base-content/70 block">
              Final / Calibrated
            </span>
            <span className="font-bold text-primary inline-flex items-center gap-1">
              <Award className="size-3.5" />
              {appraisal.rating !== "—" ? `${appraisal.rating} / 5.0` : "Pending"}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          className="flex flex-wrap gap-1.5 border-b border-base-200 pb-3"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`btn btn-xs sm:btn-sm rounded-xl font-medium ${
                activeTab === tab.id
                  ? "bg-primary text-white border-0"
                  : "btn-ghost border border-base-200 text-base-content/80"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/75">
              <span>
                Status:{" "}
                <strong className="text-base-content">
                  {appraisal.status}
                </strong>
                {appraisal.rawStatus &&
                appraisal.rawStatus !== appraisal.status
                  ? ` (${appraisal.rawStatus.replace(/_/g, " ")})`
                  : ""}
              </span>
              {appraisal.calibratedScore && (
                <span>
                  Calibrated Score:{" "}
                  <strong className="text-primary">
                    {appraisal.calibratedScore} / 5.0
                  </strong>
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold uppercase tracking-wider text-xs text-base-content/75 flex items-center gap-1.5">
                <UserCheck className="size-4 text-primary" />
                <span>Employee Self-Assessment</span>
              </h4>
              <div className="p-3.5 rounded-xl border border-base-200 bg-base-100 text-sm text-base-content/85">
                {appraisal.selfAssessment ||
                  "No self-assessment notes recorded yet."}
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold uppercase tracking-wider text-xs text-base-content/75 flex items-center gap-1.5">
                <ClipboardCheck className="size-4 text-primary" />
                <span>Manager Evaluation & Comments</span>
              </h4>
              <div className="p-3.5 rounded-xl border border-base-200 bg-base-100 text-sm text-base-content/85">
                {appraisal.managerComments ||
                  "No manager evaluation comments recorded yet."}
              </div>
            </div>

            {appraisal.signOffFeedback && (
              <div className="space-y-1.5">
                <h4 className="font-bold uppercase tracking-wider text-xs text-base-content/75 flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <span>Sign-Off Feedback</span>
                </h4>
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 text-sm text-base-content/85">
                  {appraisal.signOffFeedback}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="font-bold uppercase tracking-wider text-xs text-base-content/75 flex items-center gap-1.5">
                <History className="size-4 text-primary" />
                <span>Calibration History</span>
              </h4>
              {calibrationQuery.isLoading ? (
                <div className="text-xs text-base-content/60">
                  Loading calibration history...
                </div>
              ) : calibrationHistory.length === 0 ? (
                <div className="text-xs text-base-content/60 rounded-xl border border-dashed border-base-300 p-3">
                  No calibration adjustments recorded yet.
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                  {calibrationHistory.map((item: any, idx: number) => (
                    <li
                      key={item.id ?? idx}
                      className="rounded-lg border border-base-200 bg-base-200/30 px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <span>
                        Adjusted to{" "}
                        <strong>
                          {item.rating ?? item.newRating ?? item.calibratedRating}
                        </strong>
                        {item.reason ? ` — ${item.reason}` : ""}
                      </span>
                      <span className="text-base-content/60 shrink-0">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {!isCompleted && (
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("manager")}
                  className="btn btn-xs sm:btn-sm btn-outline border-base-300 rounded-xl"
                >
                  Submit Manager Review
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("calibrate")}
                  className="btn btn-xs sm:btn-sm btn-outline border-base-300 rounded-xl"
                >
                  Calibrate Rating
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("signoff")}
                  className="btn btn-xs sm:btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl"
                >
                  Sign Off
                </button>
              </div>
            )}
          </div>
        )}

        {/* Self-Assessment Tab */}
        {activeTab === "self" && (
          <form onSubmit={handleSelfAssessment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="hr-self-rating"
                  className="text-xs font-semibold text-base-content/80 block mb-1"
                >
                  Self Rating (1–5)
                </label>
                <input
                  id="hr-self-rating"
                  type="number"
                  min={1}
                  max={5}
                  step="0.1"
                  value={selfRating}
                  onChange={(e) => setSelfRating(e.target.value)}
                  disabled={isMutating}
                  className="input input-sm input-bordered w-full rounded-xl bg-base-100"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="hr-self-notes"
                  className="text-xs font-semibold text-base-content/80 block mb-1"
                >
                  Self-Assessment Notes
                </label>
                <textarea
                  id="hr-self-notes"
                  rows={3}
                  value={selfAssessment}
                  onChange={(e) => setSelfAssessment(e.target.value)}
                  disabled={isMutating}
                  placeholder="Summarize achievements, challenges, and self reflections..."
                  className="textarea textarea-bordered w-full rounded-xl bg-base-100 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isMutating}
                className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5"
              >
                <Send className="size-3.5" />
                <span>
                  {selfAssessMutation.isPending
                    ? "Submitting..."
                    : "Submit Self-Assessment"}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Manager Review Tab */}
        {activeTab === "manager" && (
          <form onSubmit={handleManagerReview} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="hr-manager-rating"
                  className="text-xs font-semibold text-base-content/80 block mb-1"
                >
                  Manager Rating (1–5)
                </label>
                <input
                  id="hr-manager-rating"
                  type="number"
                  min={1}
                  max={5}
                  step="0.1"
                  value={managerRating}
                  onChange={(e) => setManagerRating(e.target.value)}
                  disabled={isMutating}
                  className="input input-sm input-bordered w-full rounded-xl bg-base-100"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="hr-manager-comments"
                  className="text-xs font-semibold text-base-content/80 block mb-1"
                >
                  Manager Comments
                </label>
                <textarea
                  id="hr-manager-comments"
                  rows={3}
                  value={managerComments}
                  onChange={(e) => setManagerComments(e.target.value)}
                  disabled={isMutating}
                  placeholder="Provide structured evaluation feedback on goals and competencies..."
                  className="textarea textarea-bordered w-full rounded-xl bg-base-100 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isMutating}
                className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5"
              >
                <ClipboardCheck className="size-3.5" />
                <span>
                  {managerReviewMutation.isPending
                    ? "Submitting..."
                    : "Submit Manager Review"}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Calibration Tab */}
        {activeTab === "calibrate" && (
          <div className="space-y-4">
            <form onSubmit={handleCalibrate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="hr-calibrated-rating"
                    className="text-xs font-semibold text-base-content/80 block mb-1"
                  >
                    Calibrated Rating (1–5)
                  </label>
                  <input
                    id="hr-calibrated-rating"
                    type="number"
                    min={1}
                    max={5}
                    step="0.1"
                    value={calibratedRating}
                    onChange={(e) => setCalibratedRating(e.target.value)}
                    disabled={isMutating}
                    className="input input-sm input-bordered w-full rounded-xl bg-base-100"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="hr-calibration-reason"
                    className="text-xs font-semibold text-base-content/80 block mb-1"
                  >
                    Calibration Reason
                  </label>
                  <textarea
                    id="hr-calibration-reason"
                    rows={3}
                    value={calibrationReason}
                    onChange={(e) => setCalibrationReason(e.target.value)}
                    disabled={isMutating}
                    placeholder="Document reason for calibration adjustment across peer group..."
                    className="textarea textarea-bordered w-full rounded-xl bg-base-100 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isMutating}
                  className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5"
                >
                  <Scale className="size-3.5" />
                  <span>
                    {calibrateMutation.isPending
                      ? "Calibrating..."
                      : "Save Calibration"}
                  </span>
                </button>
              </div>
            </form>

            {calibrationHistory.length > 0 && (
              <div className="space-y-2 border-t border-base-200 pt-3">
                <h4 className="font-bold uppercase tracking-wider text-xs text-base-content/75 flex items-center gap-1.5">
                  <History className="size-4 text-primary" />
                  <span>Calibration History</span>
                </h4>
                <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                  {calibrationHistory.map((item: any, idx: number) => (
                    <li
                      key={item.id ?? idx}
                      className="rounded-lg border border-base-200 bg-base-200/30 px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <span>
                        Adjusted to{" "}
                        <strong>
                          {item.rating ?? item.newRating ?? item.calibratedRating}
                        </strong>
                        {item.reason ? ` — ${item.reason}` : ""}
                      </span>
                      <span className="text-base-content/60 shrink-0">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Sign-Off Tab */}
        {activeTab === "signoff" && (
          <form onSubmit={handleSignOff} className="space-y-4">
            <div>
              <label
                htmlFor="hr-signoff-feedback"
                className="text-xs font-semibold text-base-content/80 block mb-1"
              >
                Final Sign-Off Feedback
              </label>
              <textarea
                id="hr-signoff-feedback"
                rows={3}
                value={signOffFeedback}
                onChange={(e) => setSignOffFeedback(e.target.value)}
                disabled={isMutating}
                placeholder="Optional final sign-off remarks or acknowledgement feedback..."
                className="textarea textarea-bordered w-full rounded-xl bg-base-100 text-sm"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isMutating}
                className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5"
              >
                <CheckCircle2 className="size-3.5" />
                <span>
                  {signOffMutation.isPending ? "Signing off..." : "Sign Off Review"}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
