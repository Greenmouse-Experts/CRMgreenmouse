import { useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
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
import {
  getSelfServiceSummary,
  mapSelfServiceLeaveRequest,
} from "@/routes/staff/self-service/-components/selfServiceData";
import type {
  LeaveRequest,
  Payslip,
} from "@/routes/staff/self-service/-components/types";
import CorrectionRequestModal from "./CorrectionRequestModal";
import HrDocumentsPanel from "./HrDocumentsPanel";
import MyPayslipsPanel from "./MyPayslipsPanel";
import MyRequestsPanel from "./MyRequestsPanel";
import QuickActionsGrid, { type QuickActionItem } from "./QuickActionsGrid";
import SelfServiceBanner from "./SelfServiceBanner";
import {
  formatDateRangeShort,
  formatMonthDay,
  formatRequestStatusLabel,
  formatTimeShort,
  getToneFromStatus,
  normalizeCorrectionItem,
  triggerBlobDownload,
} from "./selfServiceUtils";
import type {
  ActivePanel,
  CorrectionRequestDetail,
  SelfServiceBasePath,
  UnifiedRequestRow,
} from "./types";

interface SelfServicePortalProps {
  basePath: SelfServiceBasePath;
}

export default function SelfServicePortal({
  basePath,
}: SelfServicePortalProps) {
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement>(null);

  const [activePanel, setActivePanel] = useState<ActivePanel>("requests");
  const [selectedLeaveRequest, setSelectedLeaveRequest] =
    useState<LeaveRequest | null>(null);
  const [selectedCorrectionRequest, setSelectedCorrectionRequest] =
    useState<CorrectionRequestDetail | null>(null);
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
      const daysLabel =
        mapped.days > 0
          ? `${mapped.days} ${mapped.days === 1 ? "day" : "days"}`
          : undefined;
      const detailSummary = [daysLabel, mapped.reason?.trim()]
        .filter(Boolean)
        .join(" · ");

      return {
        id: `leave-${mapped.id}`,
        kind: "leave",
        title,
        detailSummary: detailSummary || undefined,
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
      const normalized = normalizeCorrectionItem(corr);
      const submittedAt = normalized.createdAt ?? normalized.date;
      const timeRange =
        normalized.correctedClockInAt || normalized.correctedClockOutAt
          ? `${formatTimeShort(normalized.correctedClockInAt)} – ${formatTimeShort(normalized.correctedClockOutAt)}`
          : undefined;
      const detailSummary = [
        normalized.correctionTypeLabel,
        timeRange,
        normalized.reason?.trim(),
      ]
        .filter(Boolean)
        .join(" · ");

      return {
        id: `corr-${normalized.id || submittedAt || "item"}`,
        kind: "correction",
        title: `Attendance correction${normalized.date ? ` · ${formatMonthDay(normalized.date)}` : ""}`,
        detailSummary: detailSummary || undefined,
        submittedLabel: formatMonthDay(submittedAt),
        sortTime: submittedAt ? new Date(submittedAt).getTime() || 0 : 0,
        statusLabel: normalized.statusLabel,
        tone: normalized.tone,
        correctionRequest: normalized,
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
      const promise = downloadPayslipPdfMutation.mutateAsync({
        itemId: payslip.id,
      });
      toast.promise(promise, {
        loading: "Downloading payslip PDF...",
        success: "Payslip PDF downloaded",
        error: (error) => extract_message(error as AxiosError<ApiResponse>),
      });
      const { blob, filename } = await promise;
      if (blob instanceof Blob) {
        triggerBlobDownload(blob, filename || `payslip-${payslip.id}.pdf`);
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

  const quickActions: QuickActionItem[] = [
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
      <SelfServiceBanner
        firstName={firstName}
        availableLeaveDays={availableLeaveDays}
        nextPayday={nextPayday}
      />

      <QuickActionsGrid items={quickActions} />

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
          <MyRequestsPanel
            rows={requestRows}
            isLoading={
              leaveRequestsQuery.isLoading || correctionsQuery.isLoading
            }
            onSelectRow={(row) => {
              if (row.leaveRequest) {
                setSelectedLeaveRequest(row.leaveRequest);
              } else if (row.correctionRequest) {
                setSelectedCorrectionRequest(row.correctionRequest);
              } else {
                navigate({ to: `${basePath}/attendance` });
              }
            }}
          />
        )}

        {activePanel === "payslips" && (
          <MyPayslipsPanel
            payslips={payslips}
            overview={overview}
            compensation={compensation}
            onOpenDetail={setSelectedPayslip}
          />
        )}

        {activePanel === "documents" && (
          <HrDocumentsPanel
            documents={documents}
            onGoToPayslips={() => setActivePanel("payslips")}
          />
        )}
      </div>

      <LeaveRequestModal
        request={selectedLeaveRequest}
        onClose={() => setSelectedLeaveRequest(null)}
        onCancel={handleCancelLeaveRequest}
      />

      <CorrectionRequestModal
        request={selectedCorrectionRequest}
        onClose={() => setSelectedCorrectionRequest(null)}
        onViewAttendance={() => navigate({ to: `${basePath}/attendance` })}
      />

      <PayslipModal
        payslip={selectedPayslip}
        onClose={() => setSelectedPayslip(null)}
        onDownload={handleDownloadPayslip}
        isDownloading={downloadPayslipPdfMutation.isPending}
      />
    </div>
  );
}
