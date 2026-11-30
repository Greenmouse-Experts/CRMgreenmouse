export type LeaveType =
  | "Annual"
  | "Sick"
  | "Maternity"
  | "Paternity"
  | "Compassionate"
  | "Study"
  | "Unpaid";

export type LeaveStatus =
  | "Submitted"
  | "Pending Manager Approval"
  | "Pending HR Approval"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export interface LeaveRequest {
  id: string;
  employeeId?: string;
  emp: string;
  type: LeaveType;
  /** Raw display name of the leave type returned by the backend (e.g. "test", "Annual Leave"). */
  leaveTypeName?: string;
  from: string;
  to: string;
  days: number;
  status: LeaveStatus;
  reason?: string;
  rejectionReason?: string;
  cover?: string;
  phone?: string;
  address?: string;
  half?: "No" | "First half" | "Second half";
  /** ISO start/end dates sent to the backend with the create-request payload. */
  startDate?: string;
  endDate?: string;
  /** ID of the covering colleague (the backend's `coveringEmployeeId`). */
  coverId?: string;
  /** Backend leave type ID (or code) selected for the request. */
  leaveTypeId?: string;
  /** Uploaded supporting document URL sent with / returned from the backend. */
  supportingDocumentUrl?: string;
  createdAt?: string;
}

export interface LeaveTypeSummary {
  id?: string;
  type: LeaveType;
  entitlement: string;
  description: string;
  color: string;
  entitlementDays?: number;
  code?: string;
  name?: string;
  isPaid?: boolean;
  evidenceAlwaysRequired?: boolean;
  requiresEvidenceOverDays?: number;
  isActive?: boolean;
  year?: number;
}

export interface LeaveBalanceSummary {
  type?: LeaveType;
  annualEntitlement?: number;
  used?: number;
  pendingReservation?: number;
  available?: number;
}
