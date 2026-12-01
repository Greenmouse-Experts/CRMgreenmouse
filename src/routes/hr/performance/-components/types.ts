export type AppraisalStatus =
  | "Goal Setting"
  | "Completed"
  | "In Progress"
  | "Pending";

export function toAppraisalStatus(status?: string): AppraisalStatus {
  const s = (status ?? "").toLowerCase().replace(/[\s-]+/g, "_");
  if (!s) return "Pending";
  if (s.includes("goal")) return "Goal Setting";
  if (
    s.includes("complete") ||
    s === "signed_off" ||
    s === "closed" ||
    s === "done"
  ) {
    return "Completed";
  }
  if (
    s.includes("self") ||
    s.includes("manager") ||
    s.includes("calibrat") ||
    s.includes("progress") ||
    s.includes("review")
  ) {
    return "In Progress";
  }
  return "Pending";
}

export interface AppraisalRecord {
  id: string;
  employee: string;
  reviewer: string;
  rating: string;
  status: AppraisalStatus;
  rawStatus?: string;
  cycle: string;
  selfScore?: string;
  managerScore?: string;
  calibratedScore?: string;
  selfAssessment?: string;
  managerComments?: string;
  signOffFeedback?: string;
}

export interface TeamGoal {
  id: string;
  employeeId?: string;
  cycleId?: string;
  title: string;
  progress: number;
  assignedTo?: string;
  cycle?: string;
  category?: "Business" | "Customer" | "Process" | "Learning & growth";
  kpi?: string;
  target?: string;
  currentValue?: number;
  targetValue?: number;
  weight?: number;
  due?: string;
  description?: string;
}

export interface AssignGoalPayload {
  emp: string;
  cycle: string;
  title: string;
  category: "Business" | "Customer" | "Process" | "Learning & growth";
  kpi?: string;
  target: string;
  weight: number;
  start?: string;
  due: string;
  desc?: string;
}
