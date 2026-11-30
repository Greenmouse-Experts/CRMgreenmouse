import type {
  ClearanceDepartment,
  ClearanceItem,
  OffboardingCase,
  OffboardingStep,
  SeparationType,
} from "./types";

export const OFFBOARDING_STEPS: OffboardingStep[] = [
  "Resignation",
  "Acceptance",
  "Handover",
  "Asset return",
  "Clearance",
  "Final settlement",
  "Access revoked",
];

export const OFFBOARDING_STAGE_KEYS: Record<string, string> = {
  Resignation: "exit_recorded",
  Acceptance: "accepted",
  Handover: "handover",
  "Asset return": "asset_return",
  Clearance: "clearance",
  "Final settlement": "final_settlement",
  "Access revoked": "access_revoked",
};

export const SEPARATION_TYPES: SeparationType[] = [
  "Resignation",
  "End of Contract",
  "Redundancy",
  "Termination",
  "Retirement",
];

export const CLEARANCE_DEPARTMENTS: ClearanceDepartment[] = [
  "IT",
  "Finance",
  "HR",
  "Manager",
  "Operations",
  "Admin",
];

export const INITIAL_OFFBOARDING_CASES: OffboardingCase[] = [
  {
    id: "OFF-001",
    employee: "Ngozi Obi",
    employeeId: "EMP-041",
    department: "Engineering",
    role: "Senior Frontend Engineer",
    separationType: "Resignation",
    resignationDate: "2026-10-28",
    lastWorkingDay: "2026-11-28",
    currentStep: "Asset return",
    status: "Notice period",
    handoverTo: "Babajide Sanwo",
    notes:
      "Accepted offer at international health-tech firm. Standard 1-month notice period.",
  },
  {
    id: "OFF-002",
    employee: "Chidi Eze",
    employeeId: "EMP-028",
    department: "Sales",
    role: "Account Executive",
    separationType: "Resignation",
    resignationDate: "2026-11-01",
    lastWorkingDay: "2026-12-01",
    currentStep: "Handover",
    status: "Notice period",
    handoverTo: "Tunde Adeyemi",
    notes: "Relocating abroad. Transferring key enterprise client accounts.",
  },
  {
    id: "OFF-003",
    employee: "Fatima Bello",
    employeeId: "EMP-019",
    department: "Design",
    role: "Lead UI/UX Designer",
    separationType: "End of Contract",
    resignationDate: "2026-09-30",
    lastWorkingDay: "2026-10-31",
    currentStep: "Access revoked",
    status: "Completed",
    handoverTo: "Folake Adeleke",
    notes: "12-month fixed-term design contract successfully fulfilled.",
  },
];

export const INITIAL_CLEARANCE_ITEMS: ClearanceItem[] = [
  {
    id: "CLR-01",
    caseId: "OFF-001",
    department: "IT",
    item: "Return laptop AST-0911",
    owner: "IT Admin",
    status: "Pending",
    dueDate: "2026-11-27",
    notes: 'MacBook Pro 16" M3 Max with original charger and dongles.',
  },
  {
    id: "CLR-02",
    caseId: "OFF-001",
    department: "Finance",
    item: "Clear salary advance",
    owner: "Payroll",
    status: "Completed",
    dueDate: "2026-11-20",
    notes:
      "October micro-advance reconciled against November payroll deductions.",
  },
  {
    id: "CLR-03",
    caseId: "OFF-001",
    department: "HR",
    item: "Exit interview",
    owner: "Grace Danjuma",
    status: "Scheduled",
    dueDate: "2026-11-26",
    notes: "Scheduled for Thursday 26 Nov at 14:00 via Google Meet.",
  },
  {
    id: "CLR-04",
    caseId: "OFF-001",
    department: "Manager",
    item: "Knowledge handover",
    owner: "Kwame Asante",
    status: "In Progress",
    dueDate: "2026-11-25",
    notes:
      "Architecture documentation and repository ownership transfer to Babajide.",
  },
  {
    id: "CLR-05",
    caseId: "OFF-001",
    department: "IT",
    item: "Revoke cloud & email access",
    owner: "IT Security",
    status: "Pending",
    dueDate: "2026-11-28",
    notes: "Scheduled for auto-suspension at 18:00 WAT on the final day.",
  },
  // Chidi Eze clearance
  {
    id: "CLR-06",
    caseId: "OFF-002",
    department: "Manager",
    item: "CRM pipeline & accounts handover",
    owner: "Tunde Adeyemi",
    status: "In Progress",
    dueDate: "2026-11-29",
    notes: "Reassign 24 active deal stages to incoming account representative.",
  },
  {
    id: "CLR-07",
    caseId: "OFF-002",
    department: "IT",
    item: "Return company mobile phone & SIM",
    owner: "IT Admin",
    status: "Pending",
    dueDate: "2026-11-30",
  },
  {
    id: "CLR-08",
    caseId: "OFF-002",
    department: "Finance",
    item: "Sales commission audit",
    owner: "Payroll",
    status: "In Progress",
    dueDate: "2026-11-28",
  },
];

export const EMPLOYEES_SELECTION = [
  "Ngozi Obi",
  "Chidi Eze",
  "Samuel Adekunle",
  "Folake Adeleke",
  "Babajide Sanwo",
  "Chioma Okonkwo",
  "Amara Okafor",
  "David Adeleke",
  "Ibrahim Bello",
  "Kwame Asante",
];
