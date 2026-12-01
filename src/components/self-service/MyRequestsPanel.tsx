import { useState } from "react";
import { statusBadgeForRequest } from "./selfServiceUtils";
import type { UnifiedRequestRow } from "./types";

const PAGE_SIZE = 5;

interface MyRequestsPanelProps {
  rows: UnifiedRequestRow[];
  isLoading: boolean;
  onSelectRow: (row: UnifiedRequestRow) => void;
}

export default function MyRequestsPanel({
  rows,
  isLoading,
  onSelectRow,
}: MyRequestsPanelProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const visibleRows = rows.slice(0, visibleCount);
  const remainingCount = Math.max(0, rows.length - visibleRows.length);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead>
            <tr className="border-b border-base-200 text-[11px] font-semibold uppercase tracking-wider text-base-content/60">
              <th className="pl-0">Request</th>
              <th>Submitted</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-sm">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="py-8 text-center text-base-content/65"
                >
                  {isLoading
                    ? "Loading your requests..."
                    : "You have no leave or attendance correction requests yet."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelectRow(row)}
                  className="hover:bg-base-200/40 cursor-pointer transition-colors"
                >
                  <td className="pl-0">
                    <div className="font-medium text-base-content">
                      {row.title}
                    </div>
                    {row.detailSummary && (
                      <div className="text-xs text-base-content/65 mt-0.5 line-clamp-1">
                        {row.detailSummary}
                      </div>
                    )}
                  </td>
                  <td className="text-base-content/75 whitespace-nowrap">
                    {row.submittedLabel}
                  </td>
                  <td>{statusBadgeForRequest(row.statusLabel, row.tone)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {rows.length > PAGE_SIZE && (
        <div className="flex items-center justify-between pt-2 border-t border-base-200/70 text-xs text-base-content/70">
          <span>
            Showing {visibleRows.length} of {rows.length} requests
          </span>
          {remainingCount > 0 ? (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="btn btn-xs btn-ghost text-primary font-semibold"
            >
              Load more ({remainingCount} more)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVisibleCount(PAGE_SIZE)}
              className="btn btn-xs btn-ghost font-semibold"
            >
              Show fewer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
