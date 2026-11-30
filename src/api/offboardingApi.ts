import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import apiClient from "./simpleApi";
import { get_user_value } from "@/store/authStore";
import type {
  ClearanceDepartment,
  ClearanceItem,
  ClearanceStatus,
  OffboardingCase,
  OffboardingSettlement,
  OffboardingStatus,
  OffboardingStep,
  SeparationType,
} from "@/routes/hr/offboarding/-components/types";

/* -------------------------------------------------------------------------- */
/* Payloads                                                                   */
/* -------------------------------------------------------------------------- */

export interface OffboardingTaskInput {
  taskType: string;
  department: string;
  title: string;
  assignedTo: string;
  dueDate?: string;
  required?: boolean;
}

export interface InitiateOffboardingApiPayload {
  employeeId: string;
  category: string;
  noticeDate: string;
  lastWorkingDate: string;
  confidentialReason: string;
  tasks?: OffboardingTaskInput[];
}

export interface SettlementLineItem {
  name: string;
  amount: number;
}

export interface SaveSettlementPayload {
  caseId: string;
  earnings: SettlementLineItem[];
  deductions: SettlementLineItem[];
  notes?: string;
}

/* -------------------------------------------------------------------------- */
/* Helpers & Mappers                                                          */
/* -------------------------------------------------------------------------- */

const authConfig = () => {
  const token = get_user_value()?.accessToken;
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

export const unwrapList = <T>(data: any, keys: string[]): T[] => {
  if (Array.isArray(data)) return data as T[];
  if (Array.isArray(data?.data)) return data.data as T[];
  if (Array.isArray(data?.data?.data)) return data.data.data as T[];
  if (Array.isArray(data?.payload)) return data.payload as T[];
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key] as T[];
    if (Array.isArray(data?.data?.[key])) return data.data[key] as T[];
    if (Array.isArray(data?.data?.data?.[key]))
      return data.data.data[key] as T[];
  }
  return [];
};

export const unwrapOne = <T>(data: any): T =>
  (data?.data?.data ?? data?.data ?? data?.payload ?? data) as T;

const queryRoot = ["offboarding"] as const;

const useInvalidateOffboarding = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryRoot });
};

const normalizeClearanceStatus = (value?: string): ClearanceStatus => {
  const key = (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  switch (key) {
    case "completed":
    case "done":
      return "Completed";
    case "in_progress":
    case "inprogress":
      return "In Progress";
    case "scheduled":
      return "Scheduled";
    case "waived":
      return "Waived";
    case "pending":
    default:
      return "Pending";
  }
};

const normalizeDepartment = (value?: string): ClearanceDepartment => {
  const key = (value ?? "").trim().toLowerCase();
  if (key === "it") return "IT";
  if (key === "finance" || key === "payroll") return "Finance";
  if (key === "hr") return "HR";
  if (key === "manager") return "Manager";
  if (key === "operations") return "Operations";
  if (key === "admin") return "Admin";
  return (value ? value : "HR") as ClearanceDepartment;
};

const normalizeSeparationType = (value?: string): SeparationType => {
  const key = (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  switch (key) {
    case "end_of_contract":
    case "contract_end":
      return "End of Contract";
    case "redundancy":
      return "Redundancy";
    case "termination":
      return "Termination";
    case "retirement":
      return "Retirement";
    case "resignation":
    default:
      return "Resignation";
  }
};

const normalizeOffboardingStatus = (
  value?: string,
  context?: {
    hasAcceptedAtKey?: boolean;
    acceptedAt?: string | null;
    accessRevokedAt?: string | null;
    cancelledAt?: string | null;
  },
): OffboardingStatus => {
  const key = (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (key === "cancelled" || key === "canceled" || context?.cancelledAt) {
    return "Cancelled";
  }
  if (
    key === "completed" ||
    key === "closed" ||
    key === "exited" ||
    context?.accessRevokedAt
  ) {
    return "Completed";
  }
  if (key === "settlement_ready" || key === "settlement") {
    return "Settlement ready";
  }
  if (
    key === "clearance_in_progress" ||
    key === "clearance" ||
    key === "accepted"
  ) {
    return "Clearance in progress";
  }
  if (key === "in_progress") {
    if (context?.hasAcceptedAtKey && !context.acceptedAt) {
      return "Notice period";
    }
    return "Clearance in progress";
  }
  return "Notice period";
};

const normalizeStep = (value?: string): OffboardingStep => {
  const key = (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  switch (key) {
    case "acceptance":
    case "accepted":
      return "Acceptance";
    case "handover":
      return "Handover";
    case "asset_return":
      return "Asset return";
    case "clearance":
      return "Clearance";
    case "final_settlement":
    case "settlement":
      return "Final settlement";
    case "access_revoked":
    case "access_revocation":
    case "completed":
      return "Access revoked";
    case "exit_interview":
      return "Exit interview";
    case "exit_recorded":
    case "resignation":
    case "initiated":
    default:
      return "Resignation";
  }
};

const resolveId = (...candidates: unknown[]): string => {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return String(candidate);
    }
  }
  return "";
};

export const mapBackendOffboardingTask = (
  raw: any,
  fallbackCaseId = "",
): ClearanceItem => {
  const t = raw?.task && typeof raw.task === "object" ? raw.task : raw;
  const assignee =
    raw?.assignee ?? t?.assignee ?? raw?.assignedToUser ?? t?.assignedToUser;
  const ownerName =
    raw?.assignedToName ??
    t?.assignedToName ??
    raw?.ownerName ??
    t?.ownerName ??
    raw?.owner ??
    t?.owner ??
    (assignee && typeof assignee === "object"
      ? [assignee.firstName, assignee.lastName].filter(Boolean).join(" ") ||
        assignee.name ||
        assignee.email
      : undefined) ??
    "—";

  const dueDateRaw = t?.dueDate ?? raw?.dueDate;

  return {
    id: resolveId(t?.id, t?.taskId, t?._id, raw?.id, raw?.taskId, raw?._id),
    caseId: resolveId(
      t?.caseId,
      t?.offboardingCaseId,
      t?.case?.id,
      raw?.caseId,
      raw?.offboardingCaseId,
      raw?.case?.id,
      fallbackCaseId,
    ),
    department: normalizeDepartment(t?.department ?? raw?.department),
    item: String(
      t?.title ?? t?.item ?? raw?.title ?? raw?.item ?? "Untitled task",
    ),
    owner: String(ownerName),
    assignedToId:
      typeof t?.assignedTo === "string"
        ? t.assignedTo
        : typeof raw?.assignedTo === "string"
          ? raw.assignedTo
          : (assignee?.id ?? undefined),
    taskType: t?.taskType ?? raw?.taskType ?? undefined,
    required:
      typeof t?.required === "boolean"
        ? t.required
        : typeof raw?.required === "boolean"
          ? raw.required
          : undefined,
    status: normalizeClearanceStatus(t?.status ?? raw?.status),
    dueDate: dueDateRaw ? String(dueDateRaw).slice(0, 10) : undefined,
    notes:
      t?.notes ??
      t?.waiverReason ??
      t?.waiveReason ??
      raw?.notes ??
      raw?.waiverReason ??
      raw?.waiveReason ??
      undefined,
  };
};

export const mapBackendOffboardingCase = (raw: any): OffboardingCase => {
  const c =
    raw?.case && typeof raw.case === "object"
      ? raw.case
      : raw?.offboardingCase && typeof raw.offboardingCase === "object"
        ? raw.offboardingCase
        : raw;

  const emp = raw?.employee ?? c?.employee ?? raw?.staff ?? c?.staff;
  const empName =
    raw?.employeeName ??
    c?.employeeName ??
    (emp && typeof emp === "object"
      ? [emp.firstName, emp.lastName].filter(Boolean).join(" ") ||
        emp.name ||
        emp.fullName ||
        emp.email
      : typeof emp === "string"
        ? emp
        : undefined) ??
    "—";

  const dept =
    raw?.departmentName ??
    c?.departmentName ??
    (emp && typeof emp === "object"
      ? typeof emp.department === "object"
        ? emp.department?.name
        : emp.department
      : undefined) ??
    raw?.department ??
    c?.department ??
    "—";

  const role =
    raw?.jobTitle ??
    c?.jobTitle ??
    (emp && typeof emp === "object"
      ? (emp.jobTitle ?? emp.position?.name ?? emp.position?.title)
      : undefined) ??
    raw?.role ??
    c?.role ??
    "—";

  const caseId = resolveId(
    c?.id,
    c?.caseId,
    c?.offboardingCaseId,
    c?._id,
    c?.uuid,
    raw?.id,
    raw?.caseId,
    raw?.offboardingCaseId,
    raw?._id,
    raw?.uuid,
  );
  const rawTasks = Array.isArray(raw?.tasks)
    ? raw.tasks
    : Array.isArray(c?.tasks)
      ? c.tasks
      : undefined;

  const hasAcceptedAtKey =
    (c && typeof c === "object" && "acceptedAt" in c) ||
    (raw && typeof raw === "object" && "acceptedAt" in raw);
  const acceptedAt = c?.acceptedAt ?? raw?.acceptedAt ?? null;
  const accessRevocationAuthorizedAt =
    c?.accessRevocationAuthorizedAt ??
    raw?.accessRevocationAuthorizedAt ??
    null;
  const accessRevokedAt = c?.accessRevokedAt ?? raw?.accessRevokedAt ?? null;
  const cancelledAt = c?.cancelledAt ?? raw?.cancelledAt ?? null;

  const stages = Array.isArray(raw?.stages)
    ? raw.stages.map(String)
    : Array.isArray(c?.stages)
      ? c.stages.map(String)
      : undefined;

  const completedStages = Array.isArray(raw?.completedStages)
    ? raw.completedStages.map(String)
    : Array.isArray(c?.completedStages)
      ? c.completedStages.map(String)
      : undefined;

  const currentStageRaw =
    c?.currentStage ??
    c?.stage ??
    c?.currentStep ??
    raw?.currentStage ??
    raw?.stage ??
    raw?.currentStep;

  return {
    id: caseId,
    employee: String(empName),
    employeeId: resolveId(c?.employeeId, raw?.employeeId, emp?.id),
    department: String(dept || "—"),
    role: String(role || "—"),
    separationType: normalizeSeparationType(
      c?.category ?? c?.separationType ?? raw?.category ?? raw?.separationType,
    ),
    resignationDate: String(
      c?.noticeDate ??
        c?.resignationDate ??
        c?.createdAt ??
        raw?.noticeDate ??
        raw?.resignationDate ??
        raw?.createdAt ??
        "",
    ).slice(0, 10),
    lastWorkingDay: String(
      c?.lastWorkingDate ??
        c?.lastWorkingDay ??
        raw?.lastWorkingDate ??
        raw?.lastWorkingDay ??
        "",
    ).slice(0, 10),
    currentStep: normalizeStep(
      currentStageRaw ?? (acceptedAt ? "accepted" : undefined),
    ),
    status: normalizeOffboardingStatus(c?.status ?? raw?.status, {
      hasAcceptedAtKey,
      acceptedAt,
      accessRevokedAt,
      cancelledAt,
    }),
    handoverTo: String(
      raw?.handoverToName ??
        c?.handoverToName ??
        raw?.handoverTo ??
        c?.handoverTo ??
        "—",
    ),
    notes:
      c?.confidentialReason ??
      c?.notes ??
      raw?.confidentialReason ??
      raw?.notes ??
      undefined,
    stage: currentStageRaw,
    stages,
    completedStages,
    acceptedAt,
    accessRevocationAuthorizedAt,
    accessRevokedAt,
    settlementStatus:
      raw?.settlement?.status ??
      c?.settlement?.status ??
      raw?.settlementStatus ??
      c?.settlementStatus ??
      undefined,
    settlement: (() => {
      const s =
        raw?.settlement && typeof raw.settlement === "object"
          ? raw.settlement
          : c?.settlement && typeof c.settlement === "object"
            ? c.settlement
            : null;
      if (!s) return undefined;
      const mapLines = (list: unknown) =>
        Array.isArray(list)
          ? list.map((item: any) => ({
              name: String(item?.name ?? ""),
              amount: Number(item?.amount ?? 0) || 0,
            }))
          : [];
      const mapped: OffboardingSettlement = {
        status: s.status ?? undefined,
        earnings: mapLines(s.earnings),
        deductions: mapLines(s.deductions),
        notes: typeof s.notes === "string" ? s.notes : undefined,
        totalAmount:
          typeof s.netAmount === "number"
            ? s.netAmount
            : typeof s.totalAmount === "number"
              ? s.totalAmount
              : undefined,
        grossAmount:
          typeof s.grossAmount === "number" ? s.grossAmount : undefined,
        deductionAmount:
          typeof s.deductionAmount === "number" ? s.deductionAmount : undefined,
        preparedBy: typeof s.preparedBy === "string" ? s.preparedBy : undefined,
        approvalNotes:
          typeof s.approvalNotes === "string" ? s.approvalNotes : undefined,
      };
      return mapped;
    })(),
    tasks: rawTasks?.map((t: any) => mapBackendOffboardingTask(t, caseId)),
  };
};

/**
 * Combines list-endpoint case summary (which includes `employee`) with the
 * detail-endpoint case record (which includes `tasks`, `settlement`, `stages`,
 * `completedStages`, and `currentStage` without repeating `employee`).
 */
export const mergeOffboardingCase = (
  summaryCase: OffboardingCase,
  detailCase?: OffboardingCase | null,
): OffboardingCase => {
  if (!detailCase) return summaryCase;
  const pickText = (primary: string, fallback: string) =>
    primary && primary !== "—" ? primary : fallback;

  return {
    ...summaryCase,
    ...detailCase,
    employee: pickText(detailCase.employee, summaryCase.employee),
    employeeId: detailCase.employeeId || summaryCase.employeeId,
    department: pickText(detailCase.department, summaryCase.department),
    role: pickText(detailCase.role, summaryCase.role),
    handoverTo: pickText(detailCase.handoverTo, summaryCase.handoverTo),
    tasks: detailCase.tasks ?? summaryCase.tasks,
    settlement: detailCase.settlement ?? summaryCase.settlement,
    settlementStatus:
      detailCase.settlementStatus ?? summaryCase.settlementStatus,
  };
};

/* -------------------------------------------------------------------------- */
/* Queries                                                                    */
/* -------------------------------------------------------------------------- */

export const useOffboardingStages = () =>
  useQuery<any[]>({
    queryKey: [...queryRoot, "stages"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        "/offboarding/stages",
        authConfig(),
      );
      return unwrapList<any>(data, ["stages"]);
    },
  });

export const useOffboardingCases = () =>
  useQuery<OffboardingCase[]>({
    queryKey: [...queryRoot, "cases"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        "/offboarding/cases",
        authConfig(),
      );
      return unwrapList<any>(data, ["cases", "items", "records"]).map(
        mapBackendOffboardingCase,
      );
    },
  });

export const useOffboardingCase = (id?: string) =>
  useQuery<OffboardingCase>({
    queryKey: [...queryRoot, "cases", id],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        `/offboarding/cases/${id}`,
        authConfig(),
      );
      return mapBackendOffboardingCase(unwrapOne<any>(data));
    },
    enabled: Boolean(id),
  });

export const useOffboardingCaseDetails = (ids: string[]) =>
  useQueries({
    queries: ids.filter(Boolean).map((id) => ({
      queryKey: [...queryRoot, "cases", id],
      queryFn: async () => {
        const { data } = await apiClient.get<any>(
          `/offboarding/cases/${id}`,
          authConfig(),
        );
        return mapBackendOffboardingCase(unwrapOne<any>(data));
      },
      staleTime: 30_000,
    })),
  });

export const useMyOffboardingTasks = () =>
  useQuery<ClearanceItem[]>({
    queryKey: [...queryRoot, "tasks", "mine"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        "/offboarding/tasks/mine",
        authConfig(),
      );
      return unwrapList<any>(data, ["tasks"]).map((t) =>
        mapBackendOffboardingTask(t),
      );
    },
  });

export const useOffboardingCaseHistory = (id?: string) =>
  useQuery<any[]>({
    queryKey: [...queryRoot, "cases", id, "history"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        `/offboarding/cases/${id}/history`,
        authConfig(),
      );
      return unwrapList<any>(data, ["history", "events"]);
    },
    enabled: Boolean(id),
  });

/* -------------------------------------------------------------------------- */
/* Mutations                                                                  */
/* -------------------------------------------------------------------------- */

export const useInitiateOffboarding = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async (payload: InitiateOffboardingApiPayload) => {
      const { data } = await apiClient.post<any>(
        "/offboarding/cases",
        payload,
        authConfig(),
      );
      return mapBackendOffboardingCase(unwrapOne<any>(data));
    },
    onSuccess: invalidate,
  });
};

export const useAcceptOffboardingCase = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      const { data } = await apiClient.post<any>(
        `/offboarding/cases/${id}/accept`,
        notes ? { notes } : {},
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useAddOffboardingTask = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({
      caseId,
      ...payload
    }: { caseId: string } & OffboardingTaskInput) => {
      const { data } = await apiClient.post<any>(
        `/offboarding/cases/${caseId}/tasks`,
        payload,
        authConfig(),
      );
      return mapBackendOffboardingTask(unwrapOne<any>(data), caseId);
    },
    onSuccess: invalidate,
  });
};

export const useUpdateOffboardingTask = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: "pending" | "in_progress" | "completed" | "scheduled";
      notes?: string;
    }) => {
      const { data } = await apiClient.patch<any>(
        `/offboarding/tasks/${id}`,
        { status, ...(notes ? { notes } : {}) },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useWaiveOffboardingTask = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data } = await apiClient.patch<any>(
        `/offboarding/tasks/${id}/waive`,
        { reason },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useReassignOffboardingTask = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({
      id,
      assignedTo,
    }: {
      id: string;
      assignedTo: string;
    }) => {
      const { data } = await apiClient.patch<any>(
        `/offboarding/tasks/${id}/assignment`,
        { assignedTo },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useSaveOffboardingSettlement = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({ caseId, ...payload }: SaveSettlementPayload) => {
      const { data } = await apiClient.put<any>(
        `/offboarding/cases/${caseId}/settlement`,
        payload,
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useSubmitOffboardingSettlement = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async (caseId: string) => {
      const { data } = await apiClient.post<any>(
        `/offboarding/cases/${caseId}/settlement/submit`,
        {},
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useApproveOffboardingSettlement = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({
      caseId,
      notes,
    }: {
      caseId: string;
      notes?: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/offboarding/cases/${caseId}/settlement/approve`,
        notes ? { notes } : {},
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useAuthorizeOffboardingRevocation = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({
      caseId,
      revokeAt,
      reason,
    }: {
      caseId: string;
      revokeAt: string;
      reason?: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/offboarding/cases/${caseId}/access-revocation`,
        { revokeAt, ...(reason ? { reason } : {}) },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useCancelOffboardingCase = () => {
  const invalidate = useInvalidateOffboarding();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data } = await apiClient.post<any>(
        `/offboarding/cases/${id}/cancel`,
        { reason },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};
