import { useState } from "react";
import type {
  LeaveRequest,
  LeaveStatus,
} from "@/routes/hr/leave/-components/types";
import {
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  MapPin,
  Phone,
  Search,
  User,
  XCircle,
} from "lucide-react";

interface PersonalLeaveHistoryTableProps {
  requests: LeaveRequest[];
  onCancelRequest?: (id: string) => Promise<void> | void;
  cancellingId?: string | null;
}

const formatCreatedAt = (value?: string): string | null => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function PersonalLeaveHistoryTable({
  requests,
  onCancelRequest,
  cancellingId,
}: PersonalLeaveHistoryTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredRequests = requests.filter((r) => {
    if (statusFilter !== "All") {
      if (statusFilter === "Pending") {
        if (!r.status.startsWith("Pending") && r.status !== "Submitted") {
          return false;
        }
      } else if (r.status !== statusFilter) {
        return false;
      }
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const displayType = (r.leaveTypeName || r.type).toLowerCase();
      return (
        r.id.toLowerCase().includes(q) ||
        displayType.includes(q) ||
        r.type.toLowerCase().includes(q) ||
        (r.cover && r.cover.toLowerCase().includes(q)) ||
        (r.reason && r.reason.toLowerCase().includes(q)) ||
        r.status.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: LeaveStatus) => {
    switch (status) {
      case "Approved":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Approved
          </span>
        );
      case "Rejected":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700 border border-rose-200">
            <span className="size-1.5 rounded-full bg-rose-500" />
            Rejected
          </span>
        );
      case "Cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600 border border-slate-200">
            Cancelled
          </span>
        );
      case "Submitted":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700 border border-blue-200">
            <span className="size-1.5 rounded-full bg-blue-500 animate-pulse" />
            Submitted
          </span>
        );
      case "Pending Manager Approval":
      case "Pending HR Approval":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700 border border-amber-200">
            <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-base-content">
              My Leave History
            </h2>
            <span className="badge badge-sm badge-ghost font-semibold">
              {filteredRequests.length}
            </span>
          </div>
          <p className="text-sm text-base-content/80 mt-0.5">
            Track your submitted leave requests, approval stage, and historical
            time off.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/80" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search type, reason, status..."
            className="input input-sm input-bordered w-full pl-9 rounded-xl bg-base-200/80"
          />
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-base-200 pb-2">
        {["All", "Pending", "Approved", "Rejected", "Cancelled"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1 font-semibold rounded-lg transition-all ${
              statusFilter === tab
                ? "bg-primary text-white shadow-2xs"
                : "text-base-content/80 hover:bg-base-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="table table-sm w-full">
          <thead>
            <tr className="border-b border-base-200 font-semibold text-base-content/80">
              <th>Leave Type</th>
              <th>Dates</th>
              <th>Duration</th>
              <th>Half Day</th>
              <th>Handover Cover</th>
              <th>Document</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200">
            {filteredRequests.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-10 text-center text-base-content/80"
                >
                  <Calendar className="size-8 mx-auto mb-2 opacity-30" />
                  <p className="font-medium text-sm">
                    No personal leave requests found.
                  </p>
                  <p className="text-xs text-base-content/60 mt-0.5">
                    Click &quot;Request leave&quot; above to submit a new
                    time-off request.
                  </p>
                </td>
              </tr>
            ) : (
              filteredRequests.map((req) => {
                const isPending =
                  req.status.startsWith("Pending") ||
                  req.status === "Submitted";
                const isExpanded = expandedId === req.id;
                const displayType = req.leaveTypeName || req.type;
                const displayCover =
                  req.cover || (req.coverId ? "Assigned colleague" : "—");

                return (
                  <tr
                    key={req.id}
                    onClick={() => setExpandedId(isExpanded ? null : req.id)}
                    className="hover:bg-base-200/80 cursor-pointer transition-colors"
                  >
                    <td>
                      <span className="font-semibold text-base-content">
                        {displayType}
                      </span>
                    </td>

                    <td className="text-base-content/80 whitespace-nowrap">
                      {req.from} – {req.to}
                    </td>

                    <td className="font-semibold text-base-content whitespace-nowrap">
                      {req.days} {req.days === 1 ? "day" : "days"}
                    </td>

                    <td className="text-base-content/80">{req.half || "No"}</td>

                    <td className="text-base-content/80">{displayCover}</td>

                    <td onClick={(e) => e.stopPropagation()}>
                      {req.supportingDocumentUrl ? (
                        <a
                          href={req.supportingDocumentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <FileText className="size-3.5" />
                          <span>View</span>
                          <ExternalLink className="size-3" />
                        </a>
                      ) : (
                        <span className="text-base-content/50">—</span>
                      )}
                    </td>

                    <td>{getStatusBadge(req.status)}</td>

                    <td
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : req.id)
                          }
                          className="btn btn-sm btn-ghost rounded-lg gap-1 text-base-content/80"
                        >
                          <Eye className="size-3.5" />
                          <span>{isExpanded ? "Hide" : "Details"}</span>
                        </button>
                        {isPending && onCancelRequest && (
                          <button
                            type="button"
                            disabled={cancellingId === req.id}
                            onClick={() => onCancelRequest(req.id)}
                            className="btn btn-sm btn-outline btn-error rounded-lg gap-1"
                          >
                            <XCircle className="size-3.5" />
                            <span>
                              {cancellingId === req.id
                                ? "Cancelling..."
                                : "Cancel"}
                            </span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Expanded Details Drawer */}
      {expandedId && (
        <div className="p-4 rounded-xl bg-base-200/60 border border-base-200 space-y-2">
          {(() => {
            const req = requests.find((r) => r.id === expandedId);
            if (!req) return null;
            const displayType = req.leaveTypeName || req.type;
            const submittedLabel = formatCreatedAt(req.createdAt);

            return (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-base-content">
                      Leave Details · {displayType} ({req.from} – {req.to})
                    </span>
                    {submittedLabel && (
                      <span className="text-xs text-base-content/60">
                        Submitted {submittedLabel}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(null)}
                    className="text-sm text-base-content/80 hover:text-base-content"
                  >
                    Dismiss
                  </button>
                </div>
                {req.reason && (
                  <p className="text-sm text-base-content/80">
                    <span className="font-semibold">Reason:</span> {req.reason}
                  </p>
                )}
                {req.rejectionReason && (
                  <p className="text-sm text-error">
                    <span className="font-semibold">Rejection reason:</span>{" "}
                    {req.rejectionReason}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-base-content/80 pt-1">
                  {(req.cover || req.coverId) && (
                    <div className="flex items-center gap-1.5">
                      <User className="size-3.5 text-base-content/80 shrink-0" />
                      <span>
                        Handover cover:{" "}
                        <strong>{req.cover || "Assigned colleague"}</strong>
                      </span>
                    </div>
                  )}
                  {req.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="size-3.5 text-base-content/80 shrink-0" />
                      <span>
                        Contact while away: <strong>{req.phone}</strong>
                      </span>
                    </div>
                  )}
                  {req.address && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-base-content/80 shrink-0" />
                      <span>
                        Address while away: <strong>{req.address}</strong>
                      </span>
                    </div>
                  )}
                  {req.supportingDocumentUrl && (
                    <div className="flex items-center gap-1.5">
                      <FileText className="size-3.5 text-primary shrink-0" />
                      <a
                        href={req.supportingDocumentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <span>View supporting document</span>
                        <ExternalLink className="size-3" />
                      </a>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
