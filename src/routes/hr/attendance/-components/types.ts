import type { DerivedAttendanceStatus } from "@/api/attendanceApi";

export type AttendanceStatus = DerivedAttendanceStatus;

export type CorrectionStatus = "Pending" | "Approved" | "Rejected";

export interface StaffSelectOption {
  id: string;
  name: string;
  email?: string;
  department?: string;
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  name: string;
  date: string;
  rawDate?: string;
  rawClockInAt?: string | null;
  rawClockOutAt?: string | null;
  clockInAt: string;
  clockOutAt: string;
  shiftName?: string;
  status: AttendanceStatus;
}

export interface CorrectionRequest {
  id: string;
  employeeName: string;
  date: string;
  type: string;
  detail: string;
  status: CorrectionStatus;
  correctIn?: string;
  correctOut?: string;
  reason?: string;
}
