import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { useVacancyPublication } from "@/api/recruitmentApi";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  RefreshCw,
  Share2,
} from "lucide-react";

interface ShareVacancyModalProps {
  vacancyId: string | null;
  vacancyTitle?: string;
  isOpen: boolean;
  onClose: () => void;
}

const SHARE_CHANNEL_META: Record<
  string,
  { label: string; description: string; badgeClass: string }
> = {
  linkedin: {
    label: "LinkedIn",
    description: "Share job post to your network",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  facebook: {
    label: "Facebook",
    description: "Post role on Facebook",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  x: {
    label: "X (Twitter)",
    description: "Tweet vacancy announcement",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
  },
  whatsapp: {
    label: "WhatsApp",
    description: "Send job link via WhatsApp",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  email: {
    label: "Email",
    description: "Compose email with role link",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
};

function getChannelIcon(channel: string) {
  switch (channel.toLowerCase()) {
    case "whatsapp":
      return <MessageCircle className="size-4" />;
    case "email":
      return <Mail className="size-4" />;
    default:
      return <Share2 className="size-4" />;
  }
}

export default function ShareVacancyModal({
  vacancyId,
  vacancyTitle,
  isOpen,
  onClose,
}: ShareVacancyModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const publicationQuery = useVacancyPublication(
    vacancyId ?? undefined,
    isOpen && Boolean(vacancyId),
  );

  useEffect(() => {
    if (isOpen) {
      setCopiedKey(null);
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  const publication = publicationQuery.data;
  const directUrl =
    publication?.canonicalUrl ||
    (publication?.canonicalPath && typeof window !== "undefined"
      ? `${window.location.origin}${publication.canonicalPath}`
      : "");

  const shareEntries = Object.entries(publication?.shareLinks ?? {}).filter(
    (entry): entry is [string, string] => Boolean(entry[1]),
  );

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard unavailable");
      }
      setCopiedKey(key);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      toast.error("Unable to copy automatically — please copy the link manually.");
    }
  };

  return (
    <Modal
      ref={modalRef}
      title={
        <span className="flex items-center gap-2">
          <Share2 className="size-5 text-primary" />
          <span>Share Vacancy Link</span>
        </span>
      }
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <div className="space-y-5">
        {publicationQuery.isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <span className="loading loading-spinner loading-md text-primary" />
            <p className="text-sm text-base-content/75">
              Loading publication and share links...
            </p>
          </div>
        ) : publicationQuery.isError ? (
          <div className="rounded-xl border border-error/30 bg-error/10 p-5 text-center space-y-3">
            <AlertCircle className="size-6 text-error mx-auto" />
            <div className="space-y-1">
              <p className="font-semibold text-sm text-error">
                Could not load share links
              </p>
              <p className="text-xs text-base-content/75">
                {extract_message(publicationQuery.error)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => publicationQuery.refetch()}
              disabled={publicationQuery.isFetching}
              className="btn btn-sm btn-outline rounded-xl gap-1.5"
            >
              <RefreshCw
                className={`size-3.5 ${publicationQuery.isFetching ? "animate-spin" : ""}`}
              />
              <span>Try again</span>
            </button>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-base-200 bg-base-200/40 p-4 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-base-content">
                  {publication?.jobTitle || vacancyTitle || "Published Vacancy"}
                </p>
                {publication?.status && (
                  <span className="badge badge-sm badge-success font-semibold capitalize">
                    {publication.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-base-content/75">
                {[
                  publication?.vacancyNumber,
                  publication?.companyName || publication?.company?.name,
                  publication?.departmentName,
                  publication?.workLocation,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            {directUrl && (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-base-content flex items-center gap-1.5">
                  <Globe className="size-4 text-primary" />
                  <span>Direct Job Link</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={directUrl}
                    aria-label="Direct job link"
                    onFocus={(e) => e.currentTarget.select()}
                    className="input input-sm input-bordered flex-1 bg-base-200/60 font-mono text-xs rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(directUrl, "canonical", "Job link")}
                    className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5 shrink-0"
                  >
                    {copiedKey === "canonical" ? (
                      <>
                        <Check className="size-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                  <a
                    href={directUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-outline rounded-xl gap-1 shrink-0"
                    title="Open public job listing"
                  >
                    <span>Open</span>
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-base-content">
                Share via Channel
              </p>
              {shareEntries.length === 0 ? (
                <p className="text-sm text-base-content/70 rounded-xl border border-dashed border-base-300 p-4 text-center">
                  No social share links were returned for this vacancy.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {shareEntries.map(([channel, url]) => {
                    const meta = SHARE_CHANNEL_META[channel.toLowerCase()] ?? {
                      label: channel.charAt(0).toUpperCase() + channel.slice(1),
                      description: `Share via ${channel}`,
                      badgeClass: "bg-base-200 text-base-content border-base-300",
                    };
                    const isEmail = channel.toLowerCase() === "email";

                    return (
                      <div
                        key={channel}
                        className="flex items-center justify-between gap-2 rounded-xl border border-base-200 bg-base-100 p-3 hover:border-primary/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`size-9 rounded-lg border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                          >
                            {getChannelIcon(channel)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-base-content truncate">
                              {meta.label}
                            </p>
                            <p className="text-xs text-base-content/70 truncate">
                              {meta.description}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopy(url, channel, `${meta.label} link`)}
                            className="btn btn-xs btn-ghost rounded-lg"
                            title={`Copy ${meta.label} link`}
                            aria-label={`Copy ${meta.label} link`}
                          >
                            {copiedKey === channel ? (
                              <Check className="size-3.5 text-success" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </button>
                          <a
                            href={url}
                            target={isEmail ? undefined : "_blank"}
                            rel={isEmail ? undefined : "noopener noreferrer"}
                            className="btn btn-xs btn-outline rounded-lg gap-1"
                            aria-label={`Share on ${meta.label}`}
                          >
                            <span>Share</span>
                            <ExternalLink className="size-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {publication?.googleJobs && (
              <div className="rounded-xl border border-base-200 bg-base-200/30 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-base-content">
                  {publication.googleJobs.eligible ? (
                    <>
                      <CheckCircle2 className="size-4 text-success" />
                      <span>Eligible for Google Jobs indexing</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="size-4 text-warning" />
                      <span>Google Jobs indexing notes</span>
                    </>
                  )}
                </div>
                {!publication.googleJobs.eligible &&
                  publication.googleJobs.issues &&
                  publication.googleJobs.issues.length > 0 && (
                    <ul className="list-disc pl-5 text-base-content/75 space-y-0.5">
                      {publication.googleJobs.issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  )}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-base-200">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-sm btn-ghost rounded-xl"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
