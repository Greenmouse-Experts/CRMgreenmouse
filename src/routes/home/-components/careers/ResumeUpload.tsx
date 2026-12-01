import { FileText, UploadCloud, X } from "lucide-react";
import { useId } from "react";

export const RESUME_ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

export const isResumeFile = (file: File) => {
  const name = file.name.toLowerCase();
  return (
    file.type === "application/pdf" ||
    file.type === "application/msword" ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    /\.(pdf|docx?)$/.test(name)
  );
};

interface ResumeUploadProps {
  value?: string;
  fileName?: string;
  uploading?: boolean;
  disabled?: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
  onUseLink: () => void;
}

export default function ResumeUpload({
  value,
  fileName,
  uploading = false,
  disabled = false,
  onSelect,
  onRemove,
  onUseLink,
}: ResumeUploadProps) {
  const inputId = useId();

  const pickFile = (file: File | undefined) => {
    if (file) onSelect(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-base-content/80">
          Resume / CV
        </span>
        <button
          type="button"
          onClick={onUseLink}
          className="link link-primary text-xs"
          disabled={disabled || uploading}
        >
          Paste a link instead
        </button>
      </div>

      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/50 p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {fileName || "Resume uploaded"}
              </p>
              <a
                href={value}
                target="_blank"
                rel="noreferrer noopener"
                className="link link-primary text-xs"
              >
                View file
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={onRemove}
            className="btn btn-ghost btn-sm btn-circle"
            disabled={disabled || uploading}
            aria-label="Remove resume"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(event) => {
            if (disabled || uploading) return;
            event.preventDefault();
          }}
          onDrop={(event) => {
            if (disabled || uploading) return;
            event.preventDefault();
            pickFile(event.dataTransfer.files?.[0]);
          }}
          className="rounded-box border-2 border-dashed border-base-300 p-4 transition-colors hover:border-primary focus-within:border-primary"
        >
          <input
            id={inputId}
            type="file"
            accept={RESUME_ACCEPT}
            className="sr-only"
            disabled={disabled || uploading}
            onChange={(event) => {
              pickFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <label
            htmlFor={inputId}
            className={`flex cursor-pointer flex-col items-center justify-center text-center ${
              disabled || uploading ? "cursor-not-allowed opacity-60" : ""
            }`}
          >
            {uploading ? (
              <>
                <span className="loading loading-spinner loading-md text-primary" />
                <span className="mt-2 text-sm font-semibold">Uploading…</span>
              </>
            ) : (
              <>
                <UploadCloud className="size-8 text-primary" aria-hidden="true" />
                <span className="mt-2 text-sm font-semibold">
                  Upload resume
                </span>
                <span className="text-xs text-base-content/60">
                  PDF or Word, up to 5 MB
                </span>
              </>
            )}
          </label>
        </div>
      )}
    </div>
  );
}
