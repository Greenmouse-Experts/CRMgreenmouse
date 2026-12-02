import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/Headers/PageHeader";
import PageLoader from "@/components/layout/PageLoader";
import AttendanceStats from "./-components/AttendanceStats";
import TodayAttendanceLog from "./-components/TodayAttendanceLog";
import CorrectionRequests from "./-components/CorrectionRequests";
import RequestCorrectionModal from "./-components/RequestCorrectionModal";
import EditAttendanceModal from "./-components/EditAttendanceModal";
import ClockActionModal from "./-components/ClockActionModal";
import ShiftsSection from "./-components/ShiftsSection";
import ShiftModal from "./-components/ShiftModal";
import AssignShiftModal from "./-components/AssignShiftModal";
import { correctionLabel } from "./-components/attendanceData";
import type {
  AttendanceRecord,
  AttendanceStatus,
  CorrectionRequest,
  CorrectionStatus,
  StaffSelectOption,
} from "./-components/types";
import {
  useAssignShift,
  useAssignShiftToUnassigned,
  useAttendanceDashboard,
  useAttendanceRecords,
  useClockIn,
  useClockOut,
  useCorrectAttendanceRecord,
  useCorrectionRequests,
  useCreateCorrection,
  useCreateShift,
  useDecideCorrection,
  useDeleteShift,
  useMyAttendanceOverview,
  useShifts,
  useUpdateShift,
  type AttendanceRecordApi,
  type CorrectionApi,
  type CreateCorrectionPayload,
  type Shift,
  type ShiftPayload,
} from "@/api/attendanceApi";
import { useStaffs } from "@/api/tenantApi";
import { useEmployees } from "@/api/employeesApi";
import { employeeDisplayName } from "@/routes/hr/onboarding/-components/mappers";
import { useAuth } from "@/store/authStore";
import { extract_message } from "@/helpers/errors";
import { Clock, LogIn, LogOut, Users } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/attendance/")({
  component: RouteComponent,
});

const UNKNOWN = "—";

const STATUS_MAP: Record<string, AttendanceStatus> = {
  present: "Present",
  late: "Late",
  absent: "Absent",
  half_day: "Half-day",
  halfday: "Half-day",
};

const CORRECTION_STATUS_MAP: Record<string, CorrectionStatus> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

const formatTime = (value?: string | null) => {
  if (!value) return UNKNOWN;
  if (!value.includes("T")) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? UNKNOWN
    : date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

const formatDate = (value?: string) => {
  if (!value) return UNKNOWN;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const staffName = (raw: {
  staff?: { firstName?: string; lastName?: string; name?: string };
  staffName?: string;
}) =>
  `${raw.staff?.firstName ?? ""} ${raw.staff?.lastName ?? ""}`.trim() ||
  raw.staff?.name ||
  raw.staffName ||
  UNKNOWN;

const departmentLabel = (dept: unknown): string | undefined => {
  if (!dept) return undefined;
  if (typeof dept === "string") return dept;
  if (typeof dept === "object" && dept !== null && "name" in dept) {
    const name = (dept as { name?: unknown }).name;
    return typeof name === "string" ? name : undefined;
  }
  return undefined;
};

const toUiCorrection = (
  raw: CorrectionApi,
  staffNameMap?: Map<string, string>,
): CorrectionRequest => {
  const item =
    raw?.correction ?? raw?.request ?? raw?.attendanceCorrection ?? raw;
  const date = formatDate(item?.date ?? raw?.date);
  const label = correctionLabel(item?.correctionType ?? raw?.correctionType);
  const statusKey = (item?.status ?? raw?.status)?.toLowerCase();
  const resolvedStaffId = item?.staffId ?? raw?.staffId ?? "";
  const resolvedName =
    staffName(raw) !== UNKNOWN
      ? staffName(raw)
      : staffName(item) !== UNKNOWN
        ? staffName(item)
        : staffNameMap?.get(resolvedStaffId) || UNKNOWN;

  return {
    id: String(item?.id ?? raw?.id ?? raw?.correctionId ?? ""),
    employeeName: resolvedName,
    date,
    type: label,
    detail: `${date} · ${label.toLowerCase()}`,
    status: (statusKey && CORRECTION_STATUS_MAP[statusKey]) || "Pending",
    correctIn: formatTime(item?.correctedClockInAt ?? raw?.correctedClockInAt),
    correctOut: formatTime(
      item?.correctedClockOutAt ?? raw?.correctedClockOutAt,
    ),
    reason: item?.reason ?? raw?.reason,
  };
};

function RouteComponent() {
  const [auth] = useAuth();
  const currentUserId = auth?.user?.id;

  const dashboardQuery = useAttendanceDashboard();
  const recordsQuery = useAttendanceRecords();
  const correctionsQuery = useCorrectionRequests();
  const shiftsQuery = useShifts();
  const myOverviewQuery = useMyAttendanceOverview({
    enabled: Boolean(currentUserId),
  });
  const staffQuery = useStaffs();
  const employeesQuery = useEmployees();

  const clockInMutation = useClockIn();
  const clockOutMutation = useClockOut();
  const correctRecordMutation = useCorrectAttendanceRecord();
  const createCorrectionMutation = useCreateCorrection();
  const decideCorrectionMutation = useDecideCorrection();
  const createShiftMutation = useCreateShift();
  const updateShiftMutation = useUpdateShift();
  const deleteShiftMutation = useDeleteShift();
  const assignShiftMutation = useAssignShift();
  const assignUnassignedMutation = useAssignShiftToUnassigned();

  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false);
  const [isClockModalOpen, setIsClockModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(
    null,
  );
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [assigningShift, setAssigningShift] = useState<Shift | null>(null);

  const { staffNameMap, staffOptions } = useMemo(() => {
    const nameMap = new Map<string, string>();
    const optionsMap = new Map<string, StaffSelectOption>();

    for (const member of staffQuery.data ?? []) {
      const fullName =
        `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() ||
        member.email;
      if (member.id && fullName) {
        nameMap.set(member.id, fullName);
        optionsMap.set(member.id, {
          id: member.id,
          name: fullName,
          email: member.email,
        });
      }
    }

    for (const emp of employeesQuery.data ?? []) {
      const displayName = employeeDisplayName(emp);
      const dept = emp.departmentName ?? departmentLabel(emp.department);
      if (emp.id && displayName && !nameMap.has(emp.id)) {
        nameMap.set(emp.id, displayName);
      }
      if (emp.staffId && displayName) {
        nameMap.set(emp.staffId, displayName);
        const existing = optionsMap.get(emp.staffId);
        optionsMap.set(emp.staffId, {
          id: emp.staffId,
          name: existing?.name || displayName,
          email: existing?.email || emp.email,
          department: dept ?? existing?.department,
        });
      }
    }

    if (auth?.user?.id) {
      const selfName =
        `${auth.user.firstName ?? ""} ${auth.user.lastName ?? ""}`.trim() ||
        auth.user.email;
      if (selfName) {
        if (!nameMap.has(auth.user.id)) {
          nameMap.set(auth.user.id, selfName);
        }
        if (!optionsMap.has(auth.user.id)) {
          optionsMap.set(auth.user.id, {
            id: auth.user.id,
            name: selfName,
            email: auth.user.email,
          });
        }
      }
    }

    return {
      staffNameMap: nameMap,
      staffOptions: Array.from(optionsMap.values()),
    };
  }, [staffQuery.data, employeesQuery.data, auth?.user]);

  const logs = useMemo<AttendanceRecord[]>(() => {
    return (recordsQuery.data ?? []).map((raw: AttendanceRecordApi) => {
      const statusKey = raw.status?.toLowerCase();
      const resolvedName =
        staffNameMap.get(raw.staffId ?? "") ||
        (staffName(raw) !== UNKNOWN ? staffName(raw) : undefined) ||
        (raw.staffId ? `Staff (${raw.staffId.slice(0, 8)})` : UNKNOWN);

      const derivedStatus: AttendanceStatus =
        (statusKey && STATUS_MAP[statusKey]) ||
        (raw.clockInAt && raw.clockOutAt
          ? "Clocked Out"
          : raw.clockInAt
            ? "Clocked In"
            : "Absent");

      const shiftName =
        typeof raw.shift === "string" ? raw.shift : raw.shift?.name;

      return {
        id: raw.id,
        staffId: raw.staffId ?? "",
        name: resolvedName,
        date: formatDate(raw.date ?? raw.clockInAt),
        rawDate: raw.date ?? raw.clockInAt,
        rawClockInAt: raw.clockInAt ?? null,
        rawClockOutAt: raw.clockOutAt ?? null,
        clockInAt: formatTime(raw.clockInAt),
        clockOutAt: formatTime(raw.clockOutAt),
        shiftName,
        status: derivedStatus,
      };
    });
  }, [recordsQuery.data, staffNameMap]);

  const todayDates = useMemo(() => {
    const now = new Date();
    const utcToday = now.toISOString().slice(0, 10);
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return new Set([utcToday, localToday]);
  }, []);

  const hasOpenShiftToday = useMemo(() => {
    const overview = myOverviewQuery.data;
    if (overview && typeof overview === "object") {
      if (typeof overview.isClockedIn === "boolean")
        return overview.isClockedIn;
      if (typeof overview.clockedIn === "boolean") return overview.clockedIn;
      const openRecord =
        overview.openRecord ?? overview.currentRecord ?? overview.activeRecord;
      if (openRecord && typeof openRecord === "object") {
        return Boolean(openRecord.clockInAt) && !openRecord.clockOutAt;
      }
    }
    return Boolean(
      currentUserId &&
      (recordsQuery.data ?? []).some((r) => {
        if (r.staffId !== currentUserId) return false;
        const recordDate = String(r.date ?? r.clockInAt ?? "").slice(0, 10);
        return (
          (!r.date || todayDates.has(recordDate)) &&
          Boolean(r.clockInAt) &&
          !r.clockOutAt
        );
      }),
    );
  }, [myOverviewQuery.data, recordsQuery.data, currentUserId, todayDates]);

  const corrections = useMemo(
    () =>
      (correctionsQuery.data ?? []).map((raw) =>
        toUiCorrection(raw, staffNameMap),
      ),
    [correctionsQuery.data, staffNameMap],
  );

  const shifts = shiftsQuery.data ?? [];

  const todayFormatted = `Today · ${new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date())}`;

  const handleClockIn = async (staffId = currentUserId) => {
    if (!staffId) {
      toast.error("Unable to identify the staff member.");
      return;
    }
    try {
      await clockInMutation.mutateAsync(staffId);
      const label = staffNameMap.get(staffId);
      toast.success(
        staffId === currentUserId || !label
          ? "Clocked in successfully"
          : `Clocked in ${label}`,
      );
      setIsClockModalOpen(false);
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleClockOut = async (staffId = currentUserId) => {
    if (!staffId) {
      toast.error("Unable to identify the staff member.");
      return;
    }
    try {
      await clockOutMutation.mutateAsync(staffId);
      const label = staffNameMap.get(staffId);
      toast.success(
        staffId === currentUserId || !label
          ? "Clocked out successfully"
          : `Clocked out ${label}`,
      );
      setIsClockModalOpen(false);
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleSaveRecordEdit = async (payload: {
    id: string;
    clockInAt: string;
    clockOutAt: string;
  }) => {
    try {
      await correctRecordMutation.mutateAsync(payload);
      toast.success("Attendance record updated");
      setEditingRecord(null);
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleCreateCorrection = async (payload: CreateCorrectionPayload) => {
    try {
      await createCorrectionMutation.mutateAsync(payload);
      setIsCorrectionOpen(false);
      toast.success("Correction request submitted");
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleDecide = async (id: string, decision: "approve" | "reject") => {
    if (!id) {
      toast.error("Unable to determine correction request ID.");
      return;
    }
    try {
      await decideCorrectionMutation.mutateAsync({ id, decision });
      toast.success(
        decision === "approve" ? "Correction approved" : "Correction rejected",
      );
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleSaveShift = async (payload: ShiftPayload, shiftId?: string) => {
    try {
      if (shiftId) {
        await updateShiftMutation.mutateAsync({ id: shiftId, ...payload });
        toast.success("Shift updated successfully");
      } else {
        await createShiftMutation.mutateAsync(payload);
        toast.success("Shift created successfully");
      }
      setIsShiftModalOpen(false);
      setEditingShift(null);
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    try {
      await deleteShiftMutation.mutateAsync(shiftId);
      toast.success("Shift deleted");
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleAssignShift = async (payload: {
    id: string;
    staffId: string;
  }) => {
    try {
      await assignShiftMutation.mutateAsync(payload);
      const assigneeName = staffNameMap.get(payload.staffId) ?? "staff member";
      toast.success(`Shift assigned to ${assigneeName}`);
      setAssigningShift(null);
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  const handleAssignUnassignedShift = async (shift: Shift) => {
    try {
      const result = await assignUnassignedMutation.mutateAsync(shift.id);
      const count =
        typeof result?.assignedCount === "number"
          ? result.assignedCount
          : typeof result?.count === "number"
            ? result.count
            : Array.isArray(result?.assignments)
              ? result.assignments.length
              : Array.isArray(result?.assigned)
                ? result.assigned.length
                : Array.isArray(result)
                  ? result.length
                  : undefined;
      const shiftLabel = shift.name || "shift";
      if (typeof count === "number") {
        toast.success(
          count === 0
            ? "All active employees already have a shift assigned"
            : `Assigned ${shiftLabel} to ${count} unassigned ${count === 1 ? "employee" : "employees"}`,
        );
      } else {
        toast.success(`Auto-assigned ${shiftLabel} to unassigned employees`);
      }
    } catch (error) {
      toast.error(extract_message(error as any));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader title="Attendance & Time" description={todayFormatted}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCorrectionOpen(true)}
            className="btn btn-sm btn-outline border-base-300 hover:bg-base-200 text-base-content rounded-xl px-4 font-medium gap-1.5"
          >
            <Clock className="size-4" />
            <span>Request correction</span>
          </button>

          {/*<button
            type="button"
            onClick={() => setIsClockModalOpen(true)}
            className="btn btn-sm btn-outline border-primary/35 text-primary hover:bg-primary hover:text-white hover:border-primary rounded-xl px-4 font-medium gap-1.5"
          >
            <Users className="size-4" />
            <span>Staff clock in/out</span>
          </button>*/}

          {hasOpenShiftToday ? (
            <button
              type="button"
              onClick={() => handleClockOut(currentUserId)}
              disabled={clockOutMutation.isPending}
              className="btn btn-sm btn-outline border-error/40 text-error hover:bg-error/10 rounded-xl px-4 font-medium gap-1.5"
            >
              <LogOut className="size-4" />
              <span>
                {clockOutMutation.isPending ? "Clocking out..." : "Clock out"}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleClockIn(currentUserId)}
              disabled={clockInMutation.isPending || !currentUserId}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 font-medium gap-1.5 shadow-sm shadow-primary/20"
            >
              <LogIn className="size-4" />
              <span>
                {clockInMutation.isPending ? "Clocking in..." : "Clock in"}
              </span>
            </button>
          )}
        </div>
      </PageHeader>

      <PageLoader
        query={dashboardQuery}
        loadingText="Loading attendance overview..."
      >
        {(dashboard) => <AttendanceStats stats={dashboard} />}
      </PageLoader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <PageLoader
            query={recordsQuery}
            emptyState={{
              title: "No attendance records",
              description: "Clock in to start tracking attendance.",
            }}
          >
            <TodayAttendanceLog
              logs={logs}
              onClockOut={(staffId) => handleClockOut(staffId)}
              onEditRecord={(record) => setEditingRecord(record)}
            />
          </PageLoader>
        </div>
        <div className="lg:col-span-4">
          <PageLoader
            query={correctionsQuery}
            emptyState={{
              title: "No correction requests",
              description: "Correction requests will appear here.",
            }}
          >
            <CorrectionRequests
              requests={corrections}
              onApprove={(id) => handleDecide(id, "approve")}
              onReject={(id) => handleDecide(id, "reject")}
            />
          </PageLoader>
        </div>
      </div>

      <ShiftsSection
        shifts={shifts}
        isLoading={shiftsQuery.isLoading}
        staffNameMap={staffNameMap}
        onCreateShift={() => {
          setEditingShift(null);
          setIsShiftModalOpen(true);
        }}
        onEditShift={(shift) => {
          setEditingShift(shift);
          setIsShiftModalOpen(true);
        }}
        onAssignShift={(shift) => setAssigningShift(shift)}
        onAssignUnassigned={handleAssignUnassignedShift}
        onDeleteShift={handleDeleteShift}
      />

      <ClockActionModal
        isOpen={isClockModalOpen}
        staffOptions={staffOptions}
        records={recordsQuery.data ?? []}
        todayDates={todayDates}
        defaultStaffId={currentUserId}
        onClose={() => setIsClockModalOpen(false)}
        onClockIn={(staffId) => handleClockIn(staffId)}
        onClockOut={(staffId) => handleClockOut(staffId)}
      />

      <RequestCorrectionModal
        isOpen={isCorrectionOpen}
        onClose={() => setIsCorrectionOpen(false)}
        onSubmitCorrection={handleCreateCorrection}
      />

      <EditAttendanceModal
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSave={handleSaveRecordEdit}
      />

      <ShiftModal
        isOpen={isShiftModalOpen}
        shift={editingShift}
        onClose={() => {
          setIsShiftModalOpen(false);
          setEditingShift(null);
        }}
        onSave={handleSaveShift}
      />

      <AssignShiftModal
        isOpen={Boolean(assigningShift)}
        shift={assigningShift}
        shifts={shifts}
        staffOptions={staffOptions}
        staffNameMap={staffNameMap}
        onClose={() => setAssigningShift(null)}
        onAssign={handleAssignShift}
      />
    </div>
  );
}
