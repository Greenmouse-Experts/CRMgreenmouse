import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./simpleApi";
import type {
  PayrollCycle,
  PayrollRun as UiPayrollRun,
  PayrollRunItem as UiPayrollRunItem,
  PayrollRunStatus,
  Payslip as UiPayslip,
  PayslipStatus,
} from "@/routes/hr/payroll/-components/types";

/**
 * Payroll controller endpoints (`Greenmouse CRM API.postman_collection.json`
 * → "Payroll Controller …", paths under `/v1/payroll/`).
 *
 * Responses are defensively unwrapped (`data` / domain keys).
 */

export interface PayrollSettings {
  jurisdiction?: string;
  currency?: string;
  payFrequency?: string;
  [key: string]: unknown;
}

export interface StatutoryRule {
  id: string;
  name?: string;
  calculationType?: string; // "percentage" | "fixed"
  basis?: string; // "basic" | "gross"
  rate?: string;
  fixedAmount?: number;
  isActive?: boolean;
  [key: string]: unknown;
}

export interface CompensationEntry {
  name?: string;
  amount?: number;
}

export interface PayrollCompensation {
  id?: string;
  employeeId: string;
  effectiveFrom?: string;
  basicSalary?: number;
  allowances?: CompensationEntry[];
  bonuses?: CompensationEntry[];
  deductions?: CompensationEntry[];
  currency?: string;
  payFrequency?: string;
  [key: string]: unknown;
}

export interface PayrollRun {
  id: string;
  periodStart?: string;
  periodEnd?: string;
  payDate?: string;
  status?: string;
  /** Optional display fields (used by the UI table and stats cards). */
  period?: string;
  cycle?: string;
  employees?: number;
  gross?: number;
  deductions?: number;
  net?: number;
  preparedBy?: string;
  paymentReference?: string;
  paidAt?: string;
  notes?: string;
  items?: any[];
  [key: string]: any;
}

export interface Payslip {
  id: string;
  itemId?: string;
  employee?: string | Record<string, any>;
  periodStart?: string;
  periodEnd?: string;
  payDate?: string;
  gross?: number;
  netPay?: number;
  [key: string]: any;
}

export interface MyPayrollOverview {
  latest?: {
    netPay?: number;
    periodEnd?: string;
    payDate?: string;
    status?: string;
    currency?: string;
  } | null;
  payFrequency?: string;
  recentPayslips?: Array<{
    periodEnd?: string;
    netPay?: number;
    status?: string;
  }>;
  ytd?: {
    gross?: number;
    net?: number;
    deductions?: number;
    runs?: number;
  } | null;
  latestNetPay?: number;
  ytdGross?: number;
  ytdDeductions?: number;
  ytdNetPay?: number;
  lastPayDate?: string;
  nextPayDate?: string;
  payslipCount?: number;
  currency?: string;
  [key: string]: any;
}

export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

const getResponseHeader = (headers: any, name: string): string | undefined => {
  if (!headers) return undefined;
  if (typeof headers.get === "function") {
    const val = headers.get(name);
    return typeof val === "string" ? val : undefined;
  }
  const direct = headers[name] ?? headers[name.toLowerCase()];
  return typeof direct === "string" ? direct : undefined;
};

export const parseContentDispositionFilename = (
  disposition?: string | null,
): string | undefined => {
  if (!disposition) return undefined;
  const utf8Match = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(disposition);
  if (utf8Match?.[1]) {
    const cleaned = utf8Match[1].trim().replace(/^["']|["']$/g, "");
    try {
      return decodeURIComponent(cleaned) || undefined;
    } catch {
      return cleaned || undefined;
    }
  }
  const match = /filename\s*=\s*(?:"([^"]+)"|'([^']+)'|([^;\s]+))/i.exec(
    disposition,
  );
  return (match?.[1] ?? match?.[2] ?? match?.[3])?.trim() || undefined;
};

const rethrowReadableBlobError = async (error: any): Promise<never> => {
  if (error?.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) {
        const message = Array.isArray(parsed.message)
          ? parsed.message.join(", ")
          : String(parsed.message);
        throw new Error(message);
      }
    } catch (parseErr) {
      if (
        parseErr instanceof Error &&
        parseErr.message &&
        !(parseErr instanceof SyntaxError)
      ) {
        throw parseErr;
      }
    }
  }
  throw error;
};

const unwrapList = (data: any, keys: string[]): any[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data?.items)) return data.data.items;
  return [];
};

const unwrapOne = (data: any) => data?.data ?? data;

const toNumber = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (Array.isArray(value)) {
    return value.reduce(
      (sum, entry) => sum + toNumber(entry?.amount ?? entry),
      0,
    );
  }
  return 0;
};

const formatPeriodLabel = (
  period?: string,
  periodStart?: string,
  periodEnd?: string,
): string => {
  if (period && period.trim()) return period.trim();
  const source = periodStart || periodEnd;
  if (!source) return "—";
  const d = new Date(source);
  if (Number.isNaN(d.getTime())) return source;
  return d.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const formatShortDate = (value?: string): string => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const toCycleLabel = (cycle?: string): PayrollCycle => {
  const s = String(cycle ?? "")
    .trim()
    .toLowerCase();
  if (s.includes("week")) return "Weekly";
  return "Monthly";
};

const toNameLabel = (val: any, fallback = "—"): string => {
  if (!val) return fallback;
  if (typeof val === "string") return val.trim() || fallback;
  if (typeof val === "object") {
    const joined = [val.firstName, val.lastName]
      .filter((part): part is string => Boolean(part))
      .join(" ")
      .trim();
    return val.fullName || val.name || joined || val.email || fallback;
  }
  return fallback;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * `preparedBy` is a user id on live runs and a user object on some legacy
 * responses. Never surface a raw uuid in the UI.
 */
const toPreparedByLabel = (val: any): string => {
  if (typeof val === "string" && UUID_PATTERN.test(val.trim())) {
    return "Payroll Admin";
  }
  return toNameLabel(val, "Payroll Admin");
};

const maskAccount = (acct?: string): string => {
  if (!acct) return "";
  const trimmed = String(acct).trim();
  if (trimmed.includes("•") || trimmed.includes("*")) return trimmed;
  if (trimmed.length >= 4) return `•••• ${trimmed.slice(-4)}`;
  return trimmed;
};

export const toPayslipStatus = (status?: string): PayslipStatus => {
  const s = String(status ?? "")
    .trim()
    .toLowerCase();
  if (s === "paid" || s === "disbursed") return "Paid";
  if (s === "on_hold" || s === "on hold" || s === "held" || s === "hold") {
    return "On hold";
  }
  return "Ready";
};

export const toMyPayrollOverview = (raw: any): MyPayrollOverview => {
  const r = unwrapOne(raw) ?? {};
  const latest = r.latest && typeof r.latest === "object" ? r.latest : null;
  const ytd = r.ytd && typeof r.ytd === "object" ? r.ytd : null;
  const recentPayslips = Array.isArray(r.recentPayslips)
    ? r.recentPayslips
    : [];

  const latestNetPay =
    latest?.netPay !== undefined || r.latestNetPay !== undefined
      ? toNumber(latest?.netPay ?? r.latestNetPay)
      : undefined;
  const ytdGross =
    ytd?.gross !== undefined || r.ytdGross !== undefined
      ? toNumber(ytd?.gross ?? r.ytdGross)
      : undefined;
  const ytdNetPay =
    ytd?.net !== undefined || r.ytdNetPay !== undefined
      ? toNumber(ytd?.net ?? r.ytdNetPay)
      : undefined;
  const ytdDeductions =
    ytd?.deductions !== undefined || r.ytdDeductions !== undefined
      ? toNumber(ytd?.deductions ?? r.ytdDeductions)
      : ytdGross !== undefined && ytdNetPay !== undefined
        ? Math.max(0, ytdGross - ytdNetPay)
        : undefined;
  const lastPayDate =
    latest?.payDate ?? latest?.periodEnd ?? r.lastPayDate ?? undefined;
  const payslipCount =
    ytd?.runs !== undefined || r.payslipCount !== undefined
      ? toNumber(ytd?.runs ?? r.payslipCount)
      : recentPayslips.length > 0
        ? recentPayslips.length
        : undefined;

  return {
    ...r,
    latest,
    ytd,
    recentPayslips,
    payFrequency: r.payFrequency ?? undefined,
    currency: latest?.currency ?? r.currency ?? undefined,
    latestNetPay,
    ytdGross,
    ytdNetPay,
    ytdDeductions,
    lastPayDate,
    nextPayDate: r.nextPayDate ?? undefined,
    payslipCount,
  };
};

export const toUiPayslip = (raw: any): UiPayslip => {
  const r = raw?.payslip ?? raw?.item ?? raw ?? {};
  const run = raw?.run ?? r?.run ?? {};
  const empObj =
    typeof r.employee === "object"
      ? r.employee
      : typeof raw?.employee === "object"
        ? raw.employee
        : undefined;

  const earningsList = Array.isArray(r.earnings) ? r.earnings : [];
  const sumEarningsBySource = (sources: string[]) =>
    earningsList.reduce((sum: number, entry: any) => {
      const src = String(entry?.source ?? entry?.type ?? "").toLowerCase();
      return sources.includes(src) ? sum + toNumber(entry?.amount ?? 0) : sum;
    }, 0);

  const deductionsList = Array.isArray(r.deductions) ? r.deductions : [];
  const sumDeductionsByKeyword = (keywords: string[]) =>
    deductionsList.reduce((sum: number, entry: any) => {
      const label =
        `${entry?.source ?? ""} ${entry?.type ?? ""} ${entry?.name ?? ""}`.toLowerCase();
      return keywords.some((kw) => label.includes(kw))
        ? sum + toNumber(entry?.amount ?? 0)
        : sum;
    }, 0);

  const baseSalary = toNumber(
    r.baseSalary ?? r.basicSalary ?? r.basicPay ?? r.basic ?? 0,
  );
  const allowances =
    toNumber(r.allowancesTotal ?? r.totalAllowances ?? r.allowances) ||
    sumEarningsBySource(["allowance", "allowances"]);
  const overtime =
    toNumber(r.overtime ?? r.overtimeAmount) ||
    sumEarningsBySource(["overtime"]);
  const bonus =
    toNumber(r.bonus ?? r.bonusesTotal ?? r.bonuses) ||
    sumEarningsBySource(["bonus", "bonuses"]);
  const gross =
    toNumber(r.gross ?? r.grossPay ?? r.totalGross) ||
    baseSalary + allowances + overtime + bonus;

  const tax =
    toNumber(r.tax ?? r.paye ?? r.payeTax) ||
    sumDeductionsByKeyword(["tax", "paye"]);
  const pension =
    toNumber(r.pension ?? r.pensionDeduction) ||
    sumDeductionsByKeyword(["pension"]);
  const loan =
    toNumber(r.loan ?? r.loanRecovery ?? r.loanDeduction) ||
    sumDeductionsByKeyword(["loan"]);
  const explicitDeductions = toNumber(
    r.totalDeductions ?? r.deductionsTotal ?? r.deductions,
  );
  const netPay =
    toNumber(r.netPay ?? r.net ?? r.totalNet) ||
    Math.max(0, gross - (explicitDeductions || tax + pension + loan));
  const totalDeductions =
    explicitDeductions || tax + pension + loan || Math.max(0, gross - netPay);

  const deptName =
    r.departmentName ??
    (typeof r.department === "string" ? r.department : r.department?.name) ??
    (typeof empObj?.department === "string"
      ? empObj.department
      : empObj?.department?.name) ??
    empObj?.departmentName ??
    "—";

  const roleName =
    r.roleName ??
    r.jobTitle ??
    (typeof r.position === "string"
      ? r.position
      : (r.position?.name ?? r.position?.title)) ??
    empObj?.jobTitle ??
    empObj?.positionName ??
    "Staff";

  const employeeName =
    r.employeeName ||
    toNameLabel(r.employee) ||
    toNameLabel(empObj) ||
    "Employee";

  const bankName = r.bankName ?? r.bank ?? empObj?.bankName ?? "—";

  const acct =
    r.accountMasked ??
    r.bankAccountNumber ??
    r.accountNumber ??
    empObj?.bankAccountNumber ??
    "";

  return {
    id: String(r.id ?? r.itemId ?? ""),
    payrollRunId: r.payrollRunId ?? r.runId ?? run?.id,
    month:
      r.month ??
      formatPeriodLabel(
        r.period ?? run?.period,
        r.periodStart ?? run?.periodStart,
        r.periodEnd ?? run?.periodEnd,
      ),
    payDate: formatShortDate(r.payDate ?? run?.payDate),
    employee: employeeName,
    department: deptName,
    role: roleName,
    baseSalary,
    allowances,
    overtime,
    bonus,
    gross,
    tax,
    pension,
    loan,
    totalDeductions,
    netPay,
    status: toPayslipStatus(r.status ?? run?.status),
    bank: bankName,
    accountMasked: maskAccount(acct),
  };
};

export const toUiPayrollRun = (raw: any): UiPayrollRun => {
  const r = raw?.run ?? raw ?? {};
  const rawItems: any[] = Array.isArray(r.items)
    ? r.items
    : Array.isArray(r.payslips)
      ? r.payslips
      : Array.isArray(raw?.items)
        ? raw.items
        : [];
  const items: UiPayrollRunItem[] = rawItems.map((item) => {
    const mapped = toUiPayslip(item);
    return {
      ...mapped,
      employeeId: item?.employeeId ?? item?.employee?.id,
      employeeNumber: item?.employeeNumber ?? undefined,
      deductions:
        mapped.totalDeductions ?? mapped.tax + mapped.pension + mapped.loan,
    };
  });

  const gross = toNumber(
    r.gross ?? r.grossTotal ?? r.totalGross ?? r.grossPay ?? r.totalGrossPay,
  );
  const net = toNumber(
    r.net ?? r.netTotal ?? r.netPay ?? r.totalNet ?? r.totalNetPay,
  );
  const deductions =
    toNumber(r.deductions ?? r.deductionTotal ?? r.totalDeductions) ||
    Math.max(0, gross - net);

  return {
    id: String(r.id ?? ""),
    period: formatPeriodLabel(r.period, r.periodStart, r.periodEnd),
    periodStart: r.periodStart,
    periodEnd: r.periodEnd,
    cycle: toCycleLabel(r.cycle ?? r.payFrequency),
    payDate: formatShortDate(r.payDate),
    employees: toNumber(
      r.employees ??
        r.employeeCount ??
        r.staffCount ??
        r.totalEmployees ??
        items.length,
    ),
    gross,
    deductions,
    net,
    status: toPayrollRunStatus(r.status),
    preparedBy: toPreparedByLabel(
      r.preparedBy ?? r.createdByName ?? r.createdBy,
    ),
    paymentReference: r.paymentReference ?? undefined,
    paidAt: r.paidAt ?? undefined,
    notes: r.notes ?? undefined,
    items: items.length > 0 ? items : undefined,
  };
};

const queryRoot = ["payroll"] as const;

/* -------------------------------------------------------------------------- */
/* Settings                                                                    */
/* -------------------------------------------------------------------------- */

export const usePayrollSettings = () =>
  useQuery<PayrollSettings>({
    queryKey: [...queryRoot, "settings"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/payroll/settings");
      return unwrapOne(data) ?? {};
    },
  });

export const useUpdatePayrollSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: Partial<PayrollSettings>) => {
      const { data } = await apiClient.put<any>("/payroll/settings", settings);
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

/* -------------------------------------------------------------------------- */
/* Statutory rules                                                             */
/* -------------------------------------------------------------------------- */

export const useStatutoryRules = () =>
  useQuery<StatutoryRule[]>({
    queryKey: [...queryRoot, "statutory-rules"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/payroll/statutory-rules");
      return unwrapList(data, ["rules"]);
    },
  });

export const useCreateStatutoryRule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rule: Omit<StatutoryRule, "id">) => {
      const { data } = await apiClient.post<any>(
        "/payroll/statutory-rules",
        rule,
      );
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const useUpdateStatutoryRule = (defaultId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<StatutoryRule> & { id?: string }) => {
      const { id, ...rule } = payload;
      const targetId = id ?? defaultId;
      if (!targetId) {
        throw new Error("Statutory rule ID is required");
      }
      const { data } = await apiClient.patch<any>(
        `/payroll/statutory-rules/${targetId}`,
        rule,
      );
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

/* -------------------------------------------------------------------------- */
/* Compensations                                                               */
/* -------------------------------------------------------------------------- */

export const useEmployeeCompensations = (employeeId?: string) =>
  useQuery<PayrollCompensation[]>({
    queryKey: [...queryRoot, "compensations", employeeId],
    queryFn: async () => {
      if (!employeeId) return [];
      const { data } = await apiClient.get<any>(
        `/payroll/employees/${employeeId}/compensations`,
      );
      return unwrapList(data, ["compensations"]);
    },
    enabled: Boolean(employeeId),
  });

export const useCreateCompensation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (compensation: PayrollCompensation) => {
      const { data } = await apiClient.post<any>(
        "/payroll/compensations",
        compensation,
      );
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

/* -------------------------------------------------------------------------- */
/* Runs                                                                        */
/* -------------------------------------------------------------------------- */

export const usePayrollRuns = () =>
  useQuery<PayrollRun[]>({
    queryKey: [...queryRoot, "runs"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/payroll/runs");
      return unwrapList(data, ["runs"]);
    },
  });

export const usePayrollRun = (id?: string) =>
  useQuery<PayrollRun>({
    queryKey: [...queryRoot, "runs", id],
    queryFn: async () => {
      if (!id) throw new Error("Payroll run ID required");
      const { data } = await apiClient.get<any>(`/payroll/runs/${id}`);
      return unwrapOne(data);
    },
    enabled: Boolean(id),
  });

/** Map a server run status onto the UI vocabulary in `types.ts`. */
export const toPayrollRunStatus = (status?: string): PayrollRunStatus => {
  const s = String(status ?? "")
    .trim()
    .toLowerCase();
  switch (s) {
    case "draft":
    case "created":
    case "new":
    case "":
      return "Draft";
    case "calculated":
      return "Calculated";
    case "submitted":
    case "pending":
    case "pending_approval":
    case "awaiting_approval":
      return "Pending Approval";
    case "approved":
      return "Approved";
    case "finalized":
    case "finalised":
      return "Finalized";
    case "paid":
    case "completed":
    case "done":
      return "Paid";
    case "cancelled":
    case "canceled":
      return "Cancelled";
    default:
      return "Draft";
  }
};

export const useCreatePayrollRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (run: {
      periodStart: string;
      periodEnd: string;
      payDate: string;
      payFrequency?: "monthly" | "weekly";
    }) => {
      const { data } = await apiClient.post<any>("/payroll/runs", run);
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const useCalculatePayrollRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const { data } = await apiClient.post<any>(
        `/payroll/runs/${id}/calculate`,
      );
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const useSubmitPayrollRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const { data } = await apiClient.post<any>(`/payroll/runs/${id}/submit`);
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const useApprovePayrollRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const { data } = await apiClient.post<any>(`/payroll/runs/${id}/approve`);
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const useFinalizePayrollRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const { data } = await apiClient.post<any>(
        `/payroll/runs/${id}/finalize`,
      );
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const useMarkPayrollRunPaid = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      paymentReference,
      paidAt,
    }: {
      id: string;
      paymentReference: string;
      paidAt: string;
    }) => {
      const { data } = await apiClient.post<any>(`/payroll/runs/${id}/paid`, {
        paymentReference,
        paidAt,
      });
      return unwrapOne(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryRoot }),
  });
};

export const downloadPayrollRunAudit = async (id: string): Promise<Blob> => {
  try {
    const { data } = await apiClient.get(`/payroll/runs/${id}/download-audit`, {
      responseType: "blob",
    });
    return data as Blob;
  } catch (error) {
    return rethrowReadableBlobError(error);
  }
};

export const useDownloadPayrollAudit = () =>
  useMutation({
    mutationFn: async ({ id }: { id: string }) => downloadPayrollRunAudit(id),
  });

/* -------------------------------------------------------------------------- */
/* Self-service Payslips, Overview & Compensation                              */
/* -------------------------------------------------------------------------- */

export const useMyPayslips = () =>
  useQuery<Payslip[]>({
    queryKey: [...queryRoot, "my-payslips"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/payroll/my/payslips");
      return unwrapList(data, ["payslips"]);
    },
  });

export const downloadMyPayslipPdf = async (
  itemId: string,
): Promise<DownloadedFile> => {
  try {
    const response = await apiClient.get(`/payroll/my/payslips/${itemId}/pdf`, {
      responseType: "blob",
    });
    const contentType =
      getResponseHeader(response.headers, "content-type") || "application/pdf";
    const disposition = getResponseHeader(
      response.headers,
      "content-disposition",
    );
    const filename =
      parseContentDispositionFilename(disposition) || `payslip-${itemId}.pdf`;
    const rawData = response.data;
    const blob =
      rawData instanceof Blob
        ? rawData.type
          ? rawData
          : new Blob([rawData], { type: contentType })
        : new Blob([rawData], { type: contentType });

    return { blob, filename };
  } catch (error) {
    return rethrowReadableBlobError(error);
  }
};

export const useDownloadMyPayslipPdf = () =>
  useMutation({
    mutationFn: async ({ itemId }: { itemId: string }) =>
      downloadMyPayslipPdf(itemId),
  });

export const useMyPayrollOverview = () =>
  useQuery<MyPayrollOverview>({
    queryKey: [...queryRoot, "my-overview"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/payroll/my/overview");
      return toMyPayrollOverview(data);
    },
  });

export const useMyPayrollCompensation = () =>
  useQuery<PayrollCompensation | null>({
    queryKey: [...queryRoot, "my-compensation"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/payroll/my/compensation");
      return unwrapOne(data) ?? null;
    },
  });
