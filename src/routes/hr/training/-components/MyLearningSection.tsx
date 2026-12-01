import { useState } from "react";
import {
  normalizeMyLearningEntry,
  useDeclineTrainingEnrollment,
  useMyTrainingLearning,
} from "@/api/trainingApi";
import { extract_message } from "@/helpers/errors";
import { Award, BookOpen, ExternalLink, XCircle } from "lucide-react";
import { toast } from "sonner";

const NON_DECLINABLE_STATUSES = new Set([
  "completed",
  "cancelled",
  "canceled",
  "declined",
  "withdrawn",
  "rejected",
]);

interface MyLearningSectionProps {
  /** Show a Decline action for the current user's active enrollments. */
  allowDecline?: boolean;
}

export default function MyLearningSection({
  allowDecline = false,
}: MyLearningSectionProps) {
  const myLearningQuery = useMyTrainingLearning();
  const declineMutation = useDeclineTrainingEnrollment();
  const [decliningId, setDecliningId] = useState<string | null>(null);

  const items = (myLearningQuery.data ?? [])
    .map(normalizeMyLearningEntry)
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  if (myLearningQuery.isLoading || items.length === 0) {
    return null;
  }

  const handleDecline = async (enrollmentId: string, courseTitle: string) => {
    if (
      !confirm(
        `Decline your enrollment in "${courseTitle}"? This cannot be undone.`,
      )
    ) {
      return;
    }

    setDecliningId(enrollmentId);
    try {
      await declineMutation.mutateAsync({ enrollmentId });
      toast.success("Training enrollment declined");
    } catch (error) {
      toast.error(extract_message(error));
    } finally {
      setDecliningId(null);
    }
  };

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="size-5 text-primary" />
          <h2 className="text-lg font-bold text-base-content">My Learning</h2>
        </div>
        <span className="badge badge-sm badge-ghost font-semibold">
          {items.length} enrolled
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item) => {
          const status = item.status.replace(/_/g, " ");
          const canDecline =
            allowDecline &&
            !NON_DECLINABLE_STATUSES.has(item.status.toLowerCase());

          return (
            <div
              key={item.id}
              className="rounded-xl border border-base-200 bg-base-200/30 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-semibold text-base-content truncate">
                  {item.courseTitle}
                </p>
                <p className="text-sm text-base-content/70 capitalize">
                  {status}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.certificateUrl && (
                  <a
                    href={item.certificateUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline btn-success rounded-lg gap-1"
                  >
                    <Award className="size-3.5" />
                    <span>Certificate</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}

                {canDecline && (
                  <button
                    type="button"
                    onClick={() => handleDecline(item.enrollmentId, item.courseTitle)}
                    disabled={decliningId === item.enrollmentId}
                    className="btn btn-sm btn-ghost text-error hover:bg-error/10 rounded-lg gap-1"
                  >
                    {decliningId === item.enrollmentId ? (
                      <span className="loading loading-spinner loading-xs" />
                    ) : (
                      <XCircle className="size-3.5" />
                    )}
                    <span>Decline</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
