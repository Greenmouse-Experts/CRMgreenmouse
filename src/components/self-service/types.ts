import type { LeaveRequest } from "@/routes/staff/self-service/-components/types";

export type SelfServiceBasePath = "/hr" | "/staff";

export type ActivePanel = "requests" | "payslips" | "documents";

export type StatusTone = "amber" | "emerald" | "rose" | "slate";

export interface CorrectionRequestDetail {
  id: string;
  date?: string;
  correctionType: string;
  correctionTypeLabel: string;
  correctedClockInAt?: string | null;
  correctedClockOutAt?: string | null;
  reason?: string | null;
  evidenceUrl?: string | null;
  status: string;
  statusLabel: string;
  tone: StatusTone;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  createdAt?: string | null;
  staffName?: string;
}

export interface UnifiedRequestRow {
  id: string;
  kind: "leave" | "correction";
  title: string;
  detailSummary?: string;
  submittedLabel: string;
  sortTime: number;
  statusLabel: string;
  tone: StatusTone;
  leaveRequest?: LeaveRequest;
  correctionRequest?: CorrectionRequestDetail;
}
