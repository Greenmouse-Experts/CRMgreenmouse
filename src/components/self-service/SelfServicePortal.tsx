import { useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Receipt,
  UserCog,
} from "lucide-react";
import { get_user_value } from "@/store/authStore";
import { useMyEmployeeProfile } from "@/api/employeesApi";
import { useMyCorrectionRequests } from "@/api/attendanceApi";
import {
  useCancelLeaveRequest,
  useLeaveBalances,
  useMyLeaveRequests,
} from "@/api/leaveApi";
import {
  toUiPayslip,
  useDownloadMyPayslipPdf,
  useMyPayrollCompensation,
  useMyPayrollOverview,
  useMyPayslips,
} from "@/api/payrollApi";
import { extract_message } from "@/helpers/auth";
import type { AxiosError } from "axios";
import type { ApiResponse } from "@/api/simpleApi";
import LeaveRequestModal from "@/routes/staff/self-service/-components/LeaveRequestModal";
import PayslipModal from "@/routes/staff/self-service/-components/PayslipModal";
import PayslipsTable from "@/routes/staff/self-service/-components/PayslipsTable";
import {
  formatCurrency,
  getSelfServiceSummary,
  mapSelfServiceLeaveRequest,
} from "@/routes/staff/self-service/-components/selfServiceData";
import type {
  LeaveRequest,
  Payslip,
} from "@/routes/staff/self-service/-components/types";

interface SelfServicePortalProps {
  basePath: "/hr" | "/staff";
}

type ActivePanel = "requests" | "payslips" | "documents";

interface UnifiedRequestRow {
  id: string;
  kind: "leave" | "correction";
  title: string;
  submittedLabel: string;
  sortTime: number;
  statusLabel: string;
  tone: "amber" | "emerald" | "rose" | "slate";
  leaveRequest?: LeaveRequest;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatMonthDay(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatDateRangeShort(start?: string, end?: string): string {
  if (!start) return "";
  const s = new Date(start);
  if (Number.isNaN(s.getTime())) return start;
  const sMonth = s.toLocaleDateString("en-US", { month: "short" });
  const sDay = s.getDate();
  if (!end || end === start) return `${sMonth} ${sDay}`;
  const e = new Date(end);
  if (Number.isNaN(e.getTime())) return `${sMonth} ${sDay}`;
  const eMonth = e.toLocaleDateString("en-US", { month: "short" });
  const eDay = e.getDate();
  return sMonth === eMonth
    ? `${sMonth} ${sDay}–${eDay}`
    : `${sMonth} ${sDay}–${eMonth} ${eDay}`;
}

function formatRequestStatusLabel(status?: string): string {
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

function statusBadgeForRequest(label: string, tone: UnifiedRequestRow["tone"]) {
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

function getToneFromStatus(status?: string): UnifiedRequestRow["tone"] {
  const s = String(status ?? "").toLowerCase();
  if (s.includes("approve") || s === "resolved" || s === "completed") {
    return "emerald";
  }
  if (s.includes("reject") || s.includes("declin")) return "rose";
  if (s.includes("cancel")) return "slate";
  return "amber";
}

export default function SelfServicePortal({
  basePath,
}: SelfServicePortalProps) {
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement>(null);

  const [activePanel, setActivePanel] = useState<ActivePanel>("requests");
  const [selectedLeaveRequest, setSelectedLeaveRequest] =
    useState<LeaveRequest | null>(null);
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);

  const authUser = get_user_value()?.user;
  const profileQuery = useMyEmployeeProfile();
  const leaveRequestsQuery = useMyLeaveRequests();
  const correctionsQuery = useMyCorrectionRequests();
  const cancelLeaveRequest = useCancelLeaveRequest();
  const { data: balances = [] } = useLeaveBalances();
  const payslipsQuery = useMyPayslips();
  const payrollOverviewQuery = useMyPayrollOverview();
  const payrollCompQuery = useMyPayrollCompensation();
  const downloadPayslipPdfMutation = useDownloadMyPayslipPdf();

  const profile = profileQuery.data;
  const firstName = profile?.firstName || authUser?.firstName || "there";

  const fullName = [
    profile?.firstName ?? authUser?.firstName,
    profile?.lastName ?? authUser?.lastName,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .trim();

  const leaveRequests = useMemo(
    () =>
      (leaveRequestsQuery.data ?? []).map((request) => {
        const mapped = mapSelfServiceLeaveRequest(request);
        return { ...mapped, employee: mapped.employee || fullName };
      }),
    [leaveRequestsQuery.data, fullName],
  );

  const payslips = useMemo<Payslip[]>(
    () =>
      (payslipsQuery.data ?? []).map((raw) => {
        const mapped = toUiPayslip(raw);
        return {
          id: mapped.id,
          month: mapped.month ?? mapped.payDate ?? "—",
          gross: mapped.gross,
          deductions:
            mapped.totalDeductions ?? mapped.tax + mapped.pension + mapped.loan,
          netPay: mapped.netPay,
          status: mapped.status,
          bank:
            [mapped.bank, mapped.accountMasked].filter(Boolean).join(" ") ||
            "—",
        };
      }),
    [payslipsQuery.data],
  );

  const annualBalance =
    balances.find((b) => b.type?.toLowerCase().includes("annual")) ??
    balances[0];

  const summary = getSelfServiceSummary(
    leaveRequests,
    payslips,
    annualBalance?.annualEntitlement ?? annualBalance?.available,
  );

  const availableLeaveDays =
    annualBalance?.available ?? summary.leaveBalance ?? 0;

  const overview = payrollOverviewQuery.data;
  const compensation = payrollCompQuery.data;
  const nextPayday = overview?.nextPayDate
    ? formatMonthDay(overview.nextPayDate)
    : "Not scheduled";

  const requestRows = useMemo<UnifiedRequestRow[]>(() => {
    const rawLeave = leaveRequestsQuery.data ?? [];
    const leaveRows: UnifiedRequestRow[] = rawLeave.map((req) => {
      const mapped = mapSelfServiceLeaveRequest(req);
      const enriched = { ...mapped, employee: mapped.employee || fullName };
      const range = formatDateRangeShort(
        req.startDate ?? mapped.startDate,
        req.endDate ?? mapped.endDate,
      );
      const typeLabel = mapped.type || "Leave";
      const title = typeLabel.toLowerCase().includes("leave")
        ? `${typeLabel} ${range}`.trim()
        : `${typeLabel} leave ${range}`.trim();
      const submittedAt = (req as any).createdAt ?? mapped.startDate;
      const statusDisplay = formatRequestStatusLabel(
        req.status || mapped.status,
      );

      return {
        id: `leave-${mapped.id}`,
        kind: "leave",
        title,
        submittedLabel: formatMonthDay(submittedAt),
        sortTime: submittedAt ? new Date(submittedAt).getTime() || 0 : 0,
        statusLabel: statusDisplay,
        tone: getToneFromStatus(req.status || mapped.status),
        leaveRequest: enriched,
      };
    });

    const correctionRows: UnifiedRequestRow[] = (
      correctionsQuery.data ?? []
    ).map((corr) => {
      const dateStr = corr.date ?? corr.createdAt;
      const statusDisplay = formatRequestStatusLabel(corr.status);
      return {
        id: `corr-${corr.id}`,
        kind: "correction",
        title: `Attendance correction${dateStr ? ` · ${formatMonthDay(dateStr)}` : ""}`,
        submittedLabel: formatMonthDay(corr.createdAt ?? corr.date),
        sortTime:
          (corr.createdAt ?? corr.date)
            ? new Date(corr.createdAt ?? corr.date).getTime() || 0
            : 0,
        statusLabel: statusDisplay,
        tone: getToneFromStatus(corr.status),
      };
    });

    return [...leaveRows, ...correctionRows].sort(
      (a, b) => b.sortTime - a.sortTime,
    );
  }, [leaveRequestsQuery.data, correctionsQuery.data, fullName]);

  const handleCancelLeaveRequest = async (request: LeaveRequest) => {
    try {
      await cancelLeaveRequest.mutateAsync(request.id);
      toast.info(`Leave request ${request.id} cancelled`);
      setSelectedLeaveRequest(null);
    } catch (error) {
      toast.error(extract_message(error as AxiosError<ApiResponse>));
    }
  };

  const handleDownloadPayslip = async (payslip: Payslip) => {
    try {
      const blob = await toast.promise(
        downloadPayslipPdfMutation.mutateAsync({ itemId: payslip.id }),
        {
          loading: "Downloading payslip PDF...",
          success: "Payslip PDF downloaded",
          error: (error) => extract_message(error as AxiosError<ApiResponse>),
        },
      );
      if (blob instanceof Blob) {
        triggerBlobDownload(blob, `payslip-${payslip.id}.pdf`);
      }
    } catch {
      // Handled by toast.promise
    }
  };

  const openPanel = (panel: ActivePanel) => {
    setActivePanel(panel);
    contentRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  const quickActions = [
    {
      label: "Request leave",
      icon: Calendar,
      onClick: () => navigate({ to: `${basePath}/leave` }),
      active: false,
    },
    {
      label: "My payslips",
      icon: Receipt,
      onClick: () => openPanel("payslips"),
      active: activePanel === "payslips",
    },
    {
      label: "Attendance correction",
      icon: Clock,
      onClick: () => navigate({ to: `${basePath}/attendance` }),
      active: false,
    },
    {
      label: "My training",
      icon: GraduationCap,
      onClick: () => navigate({ to: `${basePath}/training` }),
      active: false,
    },
    {
      label: "Update my profile",
      icon: UserCog,
      onClick: () => navigate({ to: `${basePath}/settings/profile` }),
      active: false,
    },
    {
      label: "HR documents",
      icon: FileText,
      onClick: () => openPanel("documents"),
      active: activePanel === "documents",
    },
  ];

  const documents = profile?.documents ?? [];

  return (
    <div className="space-y-6 pb-16">
      {/* Dark Greeting Banner */}
      <div className="rounded-2xl bg-[#0e241f] px-6 py-7 sm:px-8 sm:py-8 text-white shadow-sm">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4a359]">
          SELF-SERVICE
        </div>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Hi {firstName} <span aria-hidden="true">👋</span>
        </h1>
        <p className="mt-1.5 text-sm text-white/75">
          {availableLeaveDays} leave days available · next payday {nextPayday}
        </p>
      </div>

      {/* 2x3 Quick Action Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`flex items-center gap-3.5 rounded-2xl bg-base-100 border px-5 py-4 shadow-xs hover:shadow-md transition-all text-left cursor-pointer ${
                item.active
                  ? "border-primary ring-1 ring-primary/20"
                  : "border-base-200/90 hover:border-primary/30"
              }`}
            >
              <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Icon className="size-5" />
              </div>
              <span className="font-semibold text-sm text-base-content">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content Card */}
      <div
        ref={contentRef}
        className="card bg-base-100 border border-base-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-base-content">
            {activePanel === "requests"
              ? "My requests"
              : activePanel === "payslips"
                ? "My payslips"
                : "HR documents"}
          </h2>

          <div className="flex items-center gap-1 rounded-xl bg-base-200/60 p-1">
            {(
              [
                { key: "requests", label: "My requests" },
                { key: "payslips", label: "My payslips" },
                { key: "documents", label: "HR documents" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActivePanel(tab.key)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  activePanel === tab.key
                    ? "bg-base-100 text-base-content shadow-xs"
                    : "text-base-content/70 hover:text-base-content"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activePanel === "requests" && (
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
                {requestRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-8 text-center text-base-content/65"
                    >
                      {leaveRequestsQuery.isLoading ||
                      correctionsQuery.isLoading
                        ? "Loading your requests..."
                        : "You have no leave or attendance correction requests yet."}
                    </td>
                  </tr>
                ) : (
                  requestRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => {
                        if (row.leaveRequest) {
                          setSelectedLeaveRequest(row.leaveRequest);
                        } else {
                          navigate({ to: `${basePath}/attendance` });
                        }
                      }}
                      className="hover:bg-base-200/40 cursor-pointer transition-colors"
                    >
                      <td className="pl-0 font-medium text-base-content">
                        {row.title}
                      </td>
                      <td className="text-base-content/75">
                        {row.submittedLabel}
                      </td>
                      <td>
                        {statusBadgeForRequest(row.statusLabel, row.tone)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activePanel === "payslips" && (
          <div className="space-y-5">
            {(overview || compensation) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
                  <div className="text-xs text-base-content/70">
                    Basic Salary
                  </div>
                  <div className="text-lg font-bold text-base-content mt-0.5">
                    {formatCurrency(Number(compensation?.basicSalary ?? 0))}
                  </div>
                  <div className="text-[11px] text-base-content/70 mt-0.5">
                    {compensation?.effectiveFrom
                      ? `Effective ${compensation.effectiveFrom}`
                      : "Current salary structure"}
                  </div>
                </div>
                <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
                  <div className="text-xs text-base-content/70">
                    Latest Net Pay
                  </div>
                  <div className="text-lg font-bold text-primary mt-0.5">
                    {formatCurrency(
                      Number(
                        overview?.latestNetPay ?? payslips[0]?.netPay ?? 0,
                      ),
                    )}
                  </div>
                  <div className="text-[11px] text-base-content/70 mt-0.5">
                    {overview?.lastPayDate
                      ? `Last paid ${overview.lastPayDate}`
                      : "Most recent statement"}
                  </div>
                </div>
                <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
                  <div className="text-xs text-base-content/70">
                    YTD Net Pay
                  </div>
                  <div className="text-lg font-bold text-emerald-700 mt-0.5">
                    {formatCurrency(Number(overview?.ytdNetPay ?? 0))}
                  </div>
                  <div className="text-[11px] text-base-content/70 mt-0.5">
                    YTD Gross: {formatCurrency(Number(overview?.ytdGross ?? 0))}
                  </div>
                </div>
              </div>
            )}

            <PayslipsTable
              payslips={payslips}
              onOpenDetail={setSelectedPayslip}
            />
          </div>
        )}

        {activePanel === "documents" && (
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
                onClick={() => setActivePanel("payslips")}
                className="btn btn-xs btn-ghost text-primary gap-1"
              >
                <Download className="size-3" />
                <span>Go to My payslips</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <LeaveRequestModal
        request={selectedLeaveRequest}
        onClose={() => setSelectedLeaveRequest(null)}
        onCancel={handleCancelLeaveRequest}
      />

      <PayslipModal
        payslip={selectedPayslip}
        onClose={() => setSelectedPayslip(null)}
        onDownload={handleDownloadPayslip}
      />
    </div>
  );
}
