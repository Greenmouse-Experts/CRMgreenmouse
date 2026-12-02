import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./simpleApi";

/** Loose shapes — attendance responses have no examples in the collection. */
export interface AttendanceDashboard {
  [key: string]: any;
}

export type DerivedAttendanceStatus =
  | "Clocked In"
  | "Clocked Out"
  | "Missed Clock Out"
  | "Present"
  | "Late"
  | "Absent"
  | "Half-day";

export interface AttendanceRecordApi {
  id: string;
  staffId?: string;
  staff?: { id?: string; firstName?: string; lastName?: string; name?: string };
  staffName?: string;
  date?: string;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  markedAbsentAt?: string | null;
  absenceReason?: string | null;
  status?: string | null;
  shift?: { id?: string; name?: string } | string;
  workMode?: string;
  location?: string;
  [key: string]: any;
}

const EXPLICIT_ATTENDANCE_STATUS_MAP: Record<string, DerivedAttendanceStatus> =
  {
    present: "Present",
    late: "Late",
    absent: "Absent",
    half_day: "Half-day",
    halfday: "Half-day",
    missed_clock_out: "Missed Clock Out",
  };

export const deriveAttendanceStatus = (
  raw: Pick<
    AttendanceRecordApi,
    "status" | "absenceReason" | "markedAbsentAt" | "clockInAt" | "clockOutAt"
  >,
): DerivedAttendanceStatus => {
  const absenceReasonKey = raw.absenceReason?.trim().toLowerCase();
  const statusKey = raw.status?.trim().toLowerCase();

  if (
    absenceReasonKey === "missed_clock_out" ||
    statusKey === "missed_clock_out"
  ) {
    return "Missed Clock Out";
  }

  if (statusKey && EXPLICIT_ATTENDANCE_STATUS_MAP[statusKey]) {
    return EXPLICIT_ATTENDANCE_STATUS_MAP[statusKey];
  }

  if (raw.markedAbsentAt) {
    return "Absent";
  }

  if (raw.clockInAt && raw.clockOutAt) {
    return "Clocked Out";
  }

  if (raw.clockInAt) {
    return "Clocked In";
  }

  return "Absent";
};

export interface CorrectionApi {
  id: string;
  staffId?: string;
  staff?: { id?: string; firstName?: string; lastName?: string; name?: string };
  date?: string;
  correctionType?: string;
  correctedClockInAt?: string;
  correctedClockOutAt?: string;
  reason?: string;
  rejectionReason?: string;
  status?: string;
  [key: string]: any;
}

export interface ShiftAssignment {
  id?: string;
  staffId?: string;
  staff?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    email?: string;
  };
  [key: string]: any;
}

export interface Shift {
  id: string;
  name?: string;
  startTime?: string;
  endTime?: string;
  workingDays?: number[];
  lateGraceMinutes?: number;
  overtimeGraceMinutes?: number;
  clockOutReminderIntervalMinutes?: number;
  assignments?: ShiftAssignment[];
  staffs?: ShiftAssignment[];
  assignedStaff?: ShiftAssignment[];
  assignedStaffIds?: string[];
  [key: string]: any;
}

export interface ShiftPayload {
  name: string;
  startTime: string;
  endTime: string;
  workingDays: number[];
  lateGraceMinutes?: number;
  overtimeGraceMinutes?: number;
  clockOutReminderIntervalMinutes?: number;
}

export interface CreateCorrectionPayload {
  date: string;
  correctionType: string;
  correctedClockInAt?: string;
  correctedClockOutAt?: string;
  reason?: string;
  evidenceUrl?: string;
}

const unwrapList = <T>(data: any, keys: string[]): T[] => {
  if (Array.isArray(data)) return data as T[];
  if (Array.isArray(data?.data)) return data.data as T[];
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key] as T[];
    if (Array.isArray(data?.data?.[key])) return data.data[key] as T[];
  }
  return [];
};

const queryRoot = ["attendance"] as const;

/* -------------------------------------------------------------------------- */
/* Queries                                                                     */
/* -------------------------------------------------------------------------- */

export const useAttendanceDashboard = () =>
  useQuery<AttendanceDashboard>({
    queryKey: [...queryRoot, "dashboard"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance/dashboard");
      return (data?.data ?? data) as AttendanceDashboard;
    },
  });

export const useMyAttendanceOverview = (options?: { enabled?: boolean }) =>
  useQuery<Record<string, any>>({
    queryKey: [...queryRoot, "mine", "overview"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance/mine/overview");
      return (data?.data ?? data ?? {}) as Record<string, any>;
    },
    enabled: options?.enabled ?? true,
  });

export const useAttendanceRecords = (
  params?: {
    staffId?: string;
    from?: string;
    to?: string;
  },
  options?: { enabled?: boolean },
) =>
  useQuery<AttendanceRecordApi[]>({
    queryKey: [...queryRoot, "records", params],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance", { params });
      return unwrapList<AttendanceRecordApi>(data, [
        "attendance",
        "records",
        "items",
      ]);
    },
    enabled: options?.enabled ?? true,
  });

export const useCorrectionRequests = () =>
  useQuery<CorrectionApi[]>({
    queryKey: [...queryRoot, "corrections"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance/corrections");
      return unwrapList<CorrectionApi>(data, [
        "corrections",
        "requests",
        "items",
      ]);
    },
  });

export const useMyCorrectionRequests = (options?: { enabled?: boolean }) =>
  useQuery<CorrectionApi[]>({
    queryKey: [...queryRoot, "corrections", "mine"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance/corrections/mine");
      return unwrapList<CorrectionApi>(data, [
        "corrections",
        "requests",
        "items",
      ]);
    },
    enabled: options?.enabled ?? true,
  });

export const useShifts = () =>
  useQuery<Shift[]>({
    queryKey: [...queryRoot, "shifts"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance/shifts");
      return unwrapList<Shift>(data, ["shifts", "items"]);
    },
  });

export const useTimezone = () =>
  useQuery<{ timezone?: string; [key: string]: any }>({
    queryKey: [...queryRoot, "timezone"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/attendance/timezone");
      return data?.data ?? data ?? {};
    },
  });

/* -------------------------------------------------------------------------- */
/* Mutations                                                                   */
/* -------------------------------------------------------------------------- */

const useInvalidateAttendance = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryRoot });
};

export const useClockIn = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (staffId?: string) => {
      const { data } = await apiClient.post<any>(
        "/attendance/clock-in",
        staffId ? { staffId } : {},
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useClockOut = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (staffId?: string) => {
      const { data } = await apiClient.post<any>(
        "/attendance/clock-out",
        staffId ? { staffId } : {},
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useCreateCorrection = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (payload: CreateCorrectionPayload) => {
      const { data } = await apiClient.post<any>(
        "/attendance/corrections",
        payload,
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useDecideCorrection = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async ({
      id,
      decision,
      rejectionReason,
    }: {
      id: string;
      decision: "approve" | "reject";
      rejectionReason?: string;
    }) => {
      const { data } = await apiClient.patch<any>(
        `/attendance/corrections/${id}/decision`,
        { decision, rejectionReason },
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useCreateShift = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (payload: ShiftPayload) => {
      const { data } = await apiClient.post<any>("/attendance/shifts", payload);
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useUpdateShift = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: string;
    } & Partial<ShiftPayload>) => {
      const { data } = await apiClient.patch<any>(
        `/attendance/shifts/${id}`,
        payload,
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useDeleteShift = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete<any>(`/attendance/shifts/${id}`);
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useAssignShift = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async ({ id, staffId }: { id: string; staffId: string }) => {
      const { data } = await apiClient.put<any>(
        `/attendance/shifts/${id}/assignment`,
        { staffId },
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useAssignShiftToUnassigned = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.put<any>(
        `/attendance/shifts/${id}/assignments/unassigned`,
      );
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useUpdateTimezone = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async (timezone: string) => {
      const { data } = await apiClient.put<any>("/attendance/timezone", {
        timezone,
      });
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};

export const useCorrectAttendanceRecord = () => {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: async ({
      id,
      clockInAt,
      clockOutAt,
    }: {
      id: string;
      clockInAt: string;
      clockOutAt: string;
    }) => {
      const { data } = await apiClient.patch<any>(`/attendance/${id}`, {
        clockInAt,
        clockOutAt,
      });
      return data?.data ?? data;
    },
    onSuccess: invalidate,
  });
};
