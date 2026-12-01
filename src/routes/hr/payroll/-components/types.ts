export type PayrollCycle = "Monthly" | "Weekly";

/** `payFrequency` values accepted by `POST /v1/payroll/runs`. */
export type PayFrequency = "monthly" | "weekly";

export type PayrollRunStatus =
  | "Draft"
  | "Calculated"
  | "Pending Approval"
  | "Approved"
  | "Finalized"
  | "Paid"
  | "Cancelled";

export interface PayrollRunItem {
  id: string;
  employeeId?: string;
  employeeNumber?: string;
  employee: string;
  department: string;
  role: string;
  baseSalary: number;
  allowances: number;
  overtime: number;
  bonus: number;
  gross: number;
  tax: number;
  pension: number;
  loan: number;
  deductions: number;
  netPay: number;
  status: PayslipStatus;
  bank: string;
  accountMasked: string;
}

export interface PayrollRun {
  id: string;
  period: string;
  periodStart?: string;
  periodEnd?: string;
  cycle: PayrollCycle;
  payDate: string;
  employees: number;
  gross: number;
  deductions: number;
  net: number;
  status: PayrollRunStatus;
  preparedBy: string;
  paymentReference?: string;
  paidAt?: string;
  notes?: string;
  items?: PayrollRunItem[];
}

export type PayslipStatus = "Ready" | "On hold" | "Paid";

export interface Payslip {
  id: string;
  payrollRunId?: string;
  month?: string;
  payDate?: string;
  employee: string;
  department: string;
  role: string;
  baseSalary: number;
  allowances: number;
  overtime: number;
  bonus: number;
  gross: number;
  tax: number;
  pension: number;
  loan: number;
  totalDeductions?: number;
  netPay: number;
  status: PayslipStatus;
  bank: string;
  accountMasked: string;
}

export interface PayrollPolicy {
  name: string;
  rate: string;
  basis: "Statutory" | "Company";
  description: string;
  color: string;
}

export interface NewPayrollRunForm {
  periodStart: string;
  periodEnd: string;
  payDate: string;
  payFrequency: PayFrequency;
}
