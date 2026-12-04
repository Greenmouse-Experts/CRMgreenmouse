import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import apiClient from "./simpleApi";
import { get_user_value } from "@/store/authStore";

export interface PerformanceCycle {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dueDate: string;
  stage?: string;
  status?: string;
  [key: string]: any;
}

export interface PerformanceGoal {
  id: string;
  cycleId?: string;
  employeeId: string;
  employeeName?: string;
  cycle?: string;
  title: string;
  category: string;
  measure?: string;
  targetValue?: number;
  currentValue?: number;
  weight?: number;
  startDate?: string;
  dueDate?: string;
  description?: string;
  progressNote?: string | null;
  evidenceUrl?: string | null;
  progress?: number;
  [key: string]: any;
}

export interface PerformanceAppraisal {
  id: string;
  employeeId?: string;
  employee?: string;
  reviewer?: string;
  rating?: number | string;
  status?: string;
  rawStatus?: string;
  cycle?: string;
  cycleId?: string;
  selfScore?: number | string;
  managerScore?: number | string;
  calibratedScore?: number | string;
  selfAssessment?: string;
  managerComments?: string;
  signOffFeedback?: string;
  [key: string]: any;
}

export interface CreateGoalFieldsPayload {
  title: string;
  category: string;
  measure?: string;
  targetValue?: number;
  weight?: number;
  startDate?: string;
  dueDate?: string;
  description?: string;
}

const queryRoot = ["performance"] as const;

const unwrapList = <T>(data: any, keys: string[]): T[] => {
  if (Array.isArray(data)) return data as T[];
  if (Array.isArray(data?.data)) return data.data as T[];
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key] as T[];
    if (Array.isArray(data?.data?.[key])) return data.data[key] as T[];
  }
  return [];
};

const unwrapOne = <T>(data: any): T =>
  (data?.data?.data ?? data?.data ?? data?.payload ?? data) as T;

const toNumericValue = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export function toUiCycle(raw: any): PerformanceCycle {
  const cycle = raw?.cycle ?? raw ?? {};
  const stage = cycle.stage ?? cycle.status ?? raw?.stage ?? raw?.status;
  return {
    ...cycle,
    stage,
    status: cycle.status ?? stage,
  };
}

/**
 * The goals endpoint returns each row wrapped as
 * `{ goal: {...}, employeeName }`, with decimal string fields.
 * Flatten and normalize it into `PerformanceGoal`.
 */
export function toUiGoal(raw: any): PerformanceGoal {
  const goal = raw?.goal ?? raw ?? {};
  const targetValue = toNumericValue(goal.targetValue ?? raw?.targetValue);
  const currentValue = toNumericValue(goal.currentValue ?? raw?.currentValue);
  const weight = toNumericValue(goal.weight ?? raw?.weight);
  const explicitProgress = toNumericValue(goal.progress ?? raw?.progress);

  const progress =
    explicitProgress !== undefined
      ? Math.min(100, Math.max(0, Math.round(explicitProgress)))
      : targetValue !== undefined &&
          targetValue > 0 &&
          currentValue !== undefined
        ? Math.min(
            100,
            Math.max(0, Math.round((currentValue / targetValue) * 100)),
          )
        : 0;

  return {
    ...goal,
    id: goal.id ?? raw?.id ?? "",
    cycleId: goal.cycleId ?? raw?.cycleId,
    employeeId: goal.employeeId ?? raw?.employeeId ?? "",
    employeeName:
      raw?.employeeName ?? goal.employeeName ?? goal.employee ?? raw?.employee,
    cycle: raw?.cycleName ?? goal.cycleName ?? goal.cycle ?? raw?.cycle,
    title: goal.title ?? raw?.title ?? "",
    category: goal.category ?? raw?.category ?? "Business",
    measure: goal.measure ?? raw?.measure,
    targetValue,
    currentValue,
    weight,
    startDate: goal.startDate ?? raw?.startDate,
    dueDate: goal.dueDate ?? raw?.dueDate,
    description: goal.description ?? raw?.description,
    progressNote: goal.progressNote ?? raw?.progressNote ?? null,
    evidenceUrl: goal.evidenceUrl ?? raw?.evidenceUrl ?? null,
    progress,
  };
}

/**
 * The appraisals endpoint returns each row wrapped as
 * `{ appraisal: {...}, employeeName, managerName, cycleName }`.
 * Flatten it into the UI's `PerformanceAppraisal` shape.
 */
export function toUiAppraisal(raw: any): PerformanceAppraisal {
  const appraisal = raw?.appraisal ?? raw ?? {};
  const status = appraisal.status ?? raw?.status;
  return {
    ...appraisal,
    id: appraisal.id ?? raw?.id ?? "",
    employeeId: appraisal.employeeId ?? raw?.employeeId,
    employee:
      raw?.employeeName ||
      appraisal.employeeName ||
      appraisal.employee ||
      undefined,
    reviewer:
      raw?.managerName ||
      appraisal.managerName ||
      appraisal.reviewer ||
      undefined,
    rating:
      appraisal.calibratedRating ??
      appraisal.managerRating ??
      appraisal.selfRating ??
      raw?.rating,
    status,
    rawStatus: status,
    cycle:
      raw?.cycleName || appraisal.cycleName || appraisal.cycle || undefined,
    cycleId: appraisal.cycleId ?? raw?.cycleId,
    selfScore: appraisal.selfRating ?? raw?.selfScore,
    managerScore: appraisal.managerRating ?? raw?.managerScore,
    calibratedScore:
      appraisal.calibratedRating ??
      raw?.calibratedRating ??
      raw?.calibratedScore,
    selfAssessment: appraisal.selfAssessment ?? raw?.selfAssessment,
    managerComments: appraisal.managerComments ?? raw?.managerComments,
    signOffFeedback:
      appraisal.signOffFeedback ??
      appraisal.finalFeedback ??
      appraisal.feedback ??
      raw?.signOffFeedback ??
      raw?.finalFeedback ??
      raw?.feedback,
  };
}

const authConfig = () => {
  const token = get_user_value()?.accessToken;
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const useInvalidatePerformance = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryRoot });
};

/* -------------------------------------------------------------------------- */
/* Overview                                                                   */
/* -------------------------------------------------------------------------- */

export const usePerformanceMineOverview = () =>
  useQuery<any>({
    queryKey: [...queryRoot, "mine", "overview"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        "/performance/mine/overview",
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
  });

/* -------------------------------------------------------------------------- */
/* Cycles                                                                     */
/* -------------------------------------------------------------------------- */

export const usePerformanceCycles = (options?: { enabled?: boolean }) =>
  useQuery<PerformanceCycle[]>({
    queryKey: [...queryRoot, "cycles"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        "/performance/cycles",
        authConfig(),
      );
      return unwrapList<any>(data, ["cycles", "items"]).map(toUiCycle);
    },
    enabled: options?.enabled ?? true,
  });

export const useCreatePerformanceCycle = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      startDate: string;
      endDate: string;
      dueDate: string;
    }) => {
      const { data } = await apiClient.post<any>(
        "/performance/cycles",
        payload,
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useAdvancePerformanceCycle = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async (cycleId: string) => {
      const { data } = await apiClient.patch<any>(
        `/performance/cycles/${cycleId}/advance`,
        {},
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

/* -------------------------------------------------------------------------- */
/* Goals                                                                      */
/* -------------------------------------------------------------------------- */

const fetchGoalsForCycle = async (
  cycleId: string,
): Promise<PerformanceGoal[]> => {
  const { data } = await apiClient.get<any>(
    `/performance/cycles/${cycleId}/goals`,
    authConfig(),
  );
  return unwrapList<any>(data, ["goals", "items"]).map((row) => {
    const mapped = toUiGoal(row);
    return {
      ...mapped,
      cycleId: mapped.cycleId ?? cycleId,
    };
  });
};

export const usePerformanceGoals = (cycleId?: string) =>
  useQuery<PerformanceGoal[]>({
    queryKey: [...queryRoot, "goals", cycleId],
    queryFn: () => fetchGoalsForCycle(cycleId!),
    enabled: Boolean(cycleId),
  });

export const usePerformanceGoalsForCycles = (cycles: PerformanceCycle[]) => {
  const queries = useQueries({
    queries: cycles.map((cycle) => ({
      queryKey: [...queryRoot, "goals", cycle.id],
      queryFn: async () => {
        const list = await fetchGoalsForCycle(cycle.id);
        return list.map((g) => ({
          ...g,
          cycleId: g.cycleId ?? cycle.id,
          cycle: g.cycle ?? cycle.name,
        }));
      },
      enabled: Boolean(cycle.id),
    })),
  });

  const goals: PerformanceGoal[] = [];
  const seen = new Set<string>();
  cycles.forEach((cycle, idx) => {
    const rows = queries[idx]?.data ?? [];
    for (const row of rows) {
      if (row.id && seen.has(row.id)) continue;
      if (row.id) seen.add(row.id);
      goals.push({
        ...row,
        cycleId: row.cycleId ?? cycle.id,
        cycle: row.cycle ?? cycle.name,
      });
    }
  });

  const isLoading = cycles.length > 0 && queries.some((q) => q.isLoading);
  const isFetching = queries.some((q) => q.isFetching);
  const firstError = queries.find((q) => q.error)?.error ?? null;
  const isError = queries.some((q) => q.isError);
  const refetch = () => Promise.all(queries.map((q) => q.refetch()));

  return {
    data: goals,
    isLoading,
    isFetching,
    isError,
    error: firstError,
    refetch,
  };
};

export const useCreatePerformanceGoal = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      cycleId,
      ...payload
    }: CreateGoalFieldsPayload & {
      cycleId: string;
      employeeId: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/performance/cycles/${cycleId}/goals`,
        payload,
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useBulkCreatePerformanceGoal = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      cycleId,
      ...payload
    }: CreateGoalFieldsPayload & {
      cycleId: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/performance/cycles/${cycleId}/goals/bulk`,
        payload,
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useUpdateGoalProgress = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      goalId,
      currentValue,
      progressNote,
      evidenceUrl,
    }: {
      goalId: string;
      currentValue: number;
      progressNote?: string;
      evidenceUrl?: string;
    }) => {
      const { data } = await apiClient.patch<any>(
        `/performance/goals/${goalId}/progress`,
        { currentValue, progressNote, evidenceUrl },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useUpdateGoalWeight = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      goalId,
      weight,
    }: {
      goalId: string;
      weight: number;
    }) => {
      const { data } = await apiClient.patch<any>(
        `/performance/goals/${goalId}/weight`,
        { weight },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

/* -------------------------------------------------------------------------- */
/* Appraisals                                                                 */
/* -------------------------------------------------------------------------- */

export const usePerformanceAppraisals = (cycleId?: string) =>
  useQuery<PerformanceAppraisal[]>({
    queryKey: [...queryRoot, "appraisals", cycleId ?? "all"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/performance/appraisals", {
        ...authConfig(),
        ...(cycleId ? { params: { cycleId } } : {}),
      });
      return unwrapList<any>(data, ["appraisals", "items"]).map(toUiAppraisal);
    },
  });

export const useSelfAssessAppraisal = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      appraisalId,
      rating,
      assessment,
    }: {
      appraisalId: string;
      rating: number;
      assessment?: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/performance/appraisals/${appraisalId}/self-assessment`,
        { rating, assessment },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useManagerReviewAppraisal = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      appraisalId,
      rating,
      comments,
    }: {
      appraisalId: string;
      rating: number;
      comments?: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/performance/appraisals/${appraisalId}/manager-review`,
        { rating, comments },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useCalibrateAppraisal = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      appraisalId,
      rating,
      reason,
    }: {
      appraisalId: string;
      rating: number;
      reason?: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/performance/appraisals/${appraisalId}/calibration`,
        { rating, reason },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};

export const useCalibrationHistory = (appraisalId?: string) =>
  useQuery<any[]>({
    queryKey: [...queryRoot, "calibration-history", appraisalId],
    queryFn: async () => {
      const { data } = await apiClient.get<any>(
        `/performance/appraisals/${appraisalId}/calibration-history`,
        authConfig(),
      );
      return unwrapList<any>(data, [
        "history",
        "items",
        "calibrations",
        "records",
      ]);
    },
    enabled: Boolean(appraisalId),
  });

export const useSignOffAppraisal = () => {
  const invalidate = useInvalidatePerformance();
  return useMutation({
    mutationFn: async ({
      appraisalId,
      feedback,
    }: {
      appraisalId: string;
      feedback?: string;
    }) => {
      const { data } = await apiClient.post<any>(
        `/performance/appraisals/${appraisalId}/sign-off`,
        { feedback },
        authConfig(),
      );
      return unwrapOne<any>(data);
    },
    onSuccess: invalidate,
  });
};
