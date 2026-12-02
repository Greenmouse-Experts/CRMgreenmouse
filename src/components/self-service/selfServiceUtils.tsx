import type { CorrectionApi } from "@/api/attendanceApi";
import type { CorrectionRequestDetail, StatusTone } from "./types";

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatMonthDay(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatFullDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatTimeShort(value?: string | null): string {
  if (!value) return "—";
  if (!value.includes("T")) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateRangeShort(start?: string, end?: string): string {
  if (!start) return "";
  const s = new Date(start);
  if (Number.isNaN(s.getTime())) return start;
  const sMonth = s.toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const sDay = s.getUTCDate();
  if (!end || end === start) return `${sMonth} ${sDay}`;
  const e = new Date(end);
  if (Number.isNaN(e.getTime())) return `${sMonth} ${sDay}`;
  const eMonth = e.toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const eDay = e.getUTCDate();
  return sMonth === eMonth
    ? `${sMonth} ${sDay}–${eDay}`
    : `${sMonth} ${sDay}–${eMonth} ${eDay}`;
}

export function formatCorrectionTypeLabel(correctionType?: string): string {
  const normalized = String(correctionType ?? "")
    .trim()
    .toLowerCase();
  switch (normalized) {
    case "missed_clock_in":
      return "Missed Clock In";
    case "missed_clock_out":
      return "Missed Clock Out";
    case "wrong_time":
      return "Wrong Clock Time";
    case "other":
      return "Other Correction";
    default:
      return correctionType
        ? correctionType
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : "Attendance Correction";
  }
}

export function formatRequestStatusLabel(status?: string): string {
  const s = String(status ?? "")
    .trim()
    .toLowerCase();
  switch (s) {
    case "manager_pending":
    case "pending_manager_approval":
      return "Pending Manager Approval";
    case "hr_pending":
    case "pending_hr_approval":
      return "Pending HR Approval";
    case "pending":
      return "Pending";
    case "submitted":
      return "Submitted";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    case "cancelled":
    case "canceled":
      return "Cancelled";
    default:
      return status
        ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : "Pending";
  }
}

export function getToneFromStatus(status?: string): StatusTone {
  const s = String(status ?? "").toLowerCase();
  if (s.includes("approve") || s === "resolved" || s === "completed") {
    return "emerald";
  }
  if (s.includes("reject") || s.includes("declin")) return "rose";
  if (s.includes("cancel")) return "slate";
  return "amber";
}

export function statusBadgeForRequest(label: string, tone: StatusTone) {
  const palette = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    amber: "bg-amber-50 text-amber-700 border-amber-200/80",
    rose: "bg-rose-50 text-rose-700 border-rose-200/80",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
  }[tone];

  const dot = {
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    rose: "bg-rose-500",
    slate: "bg-slate-400",
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${palette}`}
    >
      <span className={`size-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

export function normalizeCorrectionItem(
  raw: CorrectionApi,
): CorrectionRequestDetail {
  const item =
    raw?.request ?? raw?.correction ?? raw?.attendanceCorrection ?? raw;
  const staff = raw?.staff ?? item?.staff;
  const staffName = staff
    ? `${staff.firstName ?? ""} ${staff.lastName ?? ""}`.trim() ||
      staff.name ||
      staff.email ||
      undefined
    : undefined;
  const status = String(item?.status ?? raw?.status ?? "pending");
  const correctionType = String(
    item?.correctionType ?? raw?.correctionType ?? "",
  );

  return {
    id: String(item?.id ?? raw?.id ?? raw?.correctionId ?? ""),
    date: item?.date ?? raw?.date,
    correctionType,
    correctionTypeLabel: formatCorrectionTypeLabel(correctionType),
    correctedClockInAt:
      item?.correctedClockInAt ?? raw?.correctedClockInAt ?? null,
    correctedClockOutAt:
      item?.correctedClockOutAt ?? raw?.correctedClockOutAt ?? null,
    reason: item?.reason ?? raw?.reason ?? null,
    evidenceUrl: item?.evidenceUrl ?? raw?.evidenceUrl ?? null,
    status,
    statusLabel: formatRequestStatusLabel(status),
    tone: getToneFromStatus(status),
    reviewedAt: item?.reviewedAt ?? raw?.reviewedAt ?? null,
    rejectionReason: item?.rejectionReason ?? raw?.rejectionReason ?? null,
    createdAt: item?.createdAt ?? raw?.createdAt ?? null,
    staffName,
  };
}
