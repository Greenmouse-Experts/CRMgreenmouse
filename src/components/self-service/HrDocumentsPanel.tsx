import { Download, ExternalLink, FileText } from "lucide-react";

export interface HrDocumentItem {
  url: string;
  fileName?: string;
  kind?: string;
}

interface HrDocumentsPanelProps {
  documents: HrDocumentItem[];
  onGoToPayslips: () => void;
}

export default function HrDocumentsPanel({
  documents,
  onGoToPayslips,
}: HrDocumentsPanelProps) {
  return (
    <div className="space-y-3">
      {documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-300 p-8 text-center text-sm text-base-content/70">
          No HR documents attached to your employee profile yet.
        </div>
      ) : (
        <div className="divide-y divide-base-200 rounded-xl border border-base-200">
          {documents.map((doc, idx) => (
            <div
              key={`${doc.url}-${idx}`}
              className="flex items-center justify-between gap-3 p-3.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <FileText className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-base-content truncate">
                    {doc.fileName || doc.kind || "HR Document"}
                  </div>
                  {doc.kind && (
                    <div className="text-xs text-base-content/65 capitalize">
                      {doc.kind.replace(/_/g, " ")}
                    </div>
                  )}
                </div>
              </div>
              <a
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-xs btn-outline rounded-lg gap-1 shrink-0"
              >
                <ExternalLink className="size-3" />
                <span>Open</span>
              </a>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl bg-base-200/40 p-3 text-xs text-base-content/75">
        <span>Need payslip PDFs or official pay statements?</span>
        <button
          type="button"
          onClick={onGoToPayslips}
          className="btn btn-xs btn-ghost text-primary gap-1"
        >
          <Download className="size-3" />
          <span>Go to My payslips</span>
        </button>
      </div>
    </div>
  );
}
