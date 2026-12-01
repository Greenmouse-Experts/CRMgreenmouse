import { useMemo, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import type { Shift } from "@/api/attendanceApi";
import { WEEKDAY_OPTIONS } from "./attendanceData";
import {
  CalendarClock,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";

interface ShiftsSectionProps {
  shifts: Shift[];
  isLoading?: boolean;
  staffNameMap: Map<string, string>;
  onCreateShift: () => void;
  onEditShift: (shift: Shift) => void;
  onAssignShift: (shift: Shift) => void;
  onAssignUnassigned?: (shift: Shift) => Promise<void>;
  onDeleteShift: (shiftId: string) => Promise<void>;
}

const getAssignedStaffCount = (shift: Shift): number => {
  if (typeof shift.staffCount === "number") return shift.staffCount;
  if (typeof shift.assignedCount === "number") return shift.assignedCount;
  const ids = new Set<string>();
  for (const id of shift.assignedStaffIds ?? []) {
    if (id) ids.add(String(id));
  }
  for (const item of shift.assignments ?? []) {
    const id = item?.staffId ?? item?.staff?.id;
    if (id) ids.add(String(id));
  }
  for (const item of shift.staffs ?? shift.assignedStaff ?? []) {
    const id = item?.staffId ?? item?.id;
    if (id) ids.add(String(id));
  }
  return ids.size;
};

const getAssignedNames = (
  shift: Shift,
  staffNameMap: Map<string, string>,
): string[] => {
  const names = new Set<string>();
  for (const item of shift.assignments ??
    shift.staffs ??
    shift.assignedStaff ??
    []) {
    const staff = item?.staff ?? item;
    const directName =
      `${staff?.firstName ?? ""} ${staff?.lastName ?? ""}`.trim() ||
      staff?.name ||
      staff?.email;
    const id = item?.staffId ?? item?.id ?? staff?.id;
    const resolved =
      directName || (id ? staffNameMap.get(String(id)) : undefined);
    if (resolved) names.add(resolved);
  }
  for (const id of shift.assignedStaffIds ?? []) {
    const resolved = staffNameMap.get(String(id));
    if (resolved) names.add(resolved);
  }
  return Array.from(names);
};

export default function ShiftsSection({
  shifts,
  isLoading,
  staffNameMap,
  onCreateShift,
  onEditShift,
  onAssignShift,
  onAssignUnassigned,
  onDeleteShift,
}: ShiftsSectionProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Shift | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingAssignUnassigned, setPendingAssignUnassigned] =
    useState<Shift | null>(null);
  const [isAssigningUnassigned, setIsAssigningUnassigned] = useState(false);
  const deleteModalRef = useRef<ModalHandle>(null);
  const assignUnassignedModalRef = useRef<ModalHandle>(null);

  const filteredShifts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return shifts;
    return shifts.filter((shift) =>
      (shift.name ?? "").toLowerCase().includes(q),
    );
  }, [shifts, searchTerm]);

  const openDeleteConfirm = (shift: Shift) => {
    setPendingDelete(shift);
    deleteModalRef.current?.open();
  };

  const closeDeleteConfirm = () => {
    deleteModalRef.current?.close();
    setPendingDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteShift(pendingDelete.id);
      closeDeleteConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  const openAssignUnassignedConfirm = (shift: Shift) => {
    setPendingAssignUnassigned(shift);
    assignUnassignedModalRef.current?.open();
  };

  const closeAssignUnassignedConfirm = () => {
    assignUnassignedModalRef.current?.close();
    setPendingAssignUnassigned(null);
  };

  const handleConfirmAssignUnassigned = async () => {
    if (!pendingAssignUnassigned || !onAssignUnassigned) return;
    setIsAssigningUnassigned(true);
    try {
      await onAssignUnassigned(pendingAssignUnassigned);
      closeAssignUnassignedConfirm();
    } finally {
      setIsAssigningUnassigned(false);
    }
  };

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-base-content">
              Shifts &amp; Work Schedules
            </h2>
            <span className="badge badge-sm badge-ghost font-semibold">
              {shifts.length} {shifts.length === 1 ? "shift" : "shifts"}
            </span>
          </div>
          <p className="text-sm text-base-content/80 mt-0.5">
            Create work shifts, configure grace periods, and assign staff
            members to schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-48">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-base-content/70" />
            <input
              type="text"
              placeholder="Search shifts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input input-sm w-full pl-8 bg-base-200/80 border-base-300 rounded-lg"
            />
          </div>

          <button
            type="button"
            onClick={onCreateShift}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-3.5 font-medium gap-1.5 shadow-sm shadow-primary/20"
          >
            <Plus className="size-4" />
            <span>New shift</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-sm text-base-content/70">
          Loading shifts...
        </div>
      ) : filteredShifts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-300 bg-base-200/30 py-8 px-4 text-center space-y-3">
          <CalendarClock className="size-8 mx-auto text-base-content/40" />
          <div className="space-y-1">
            <p className="font-semibold text-base-content">
              {shifts.length === 0
                ? "No shifts configured yet"
                : "No shifts match your search"}
            </p>
            <p className="text-sm text-base-content/70">
              {shifts.length === 0
                ? "Create your first work shift to define schedules and assign staff."
                : "Try clearing the search query."}
            </p>
          </div>
          {shifts.length === 0 && (
            <button
              type="button"
              onClick={onCreateShift}
              className="btn btn-sm btn-outline border-primary/40 text-primary hover:bg-primary hover:text-white rounded-xl px-4 gap-1.5"
            >
              <Plus className="size-4" />
              <span>Create shift</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredShifts.map((shift) => {
            const assignedCount = getAssignedStaffCount(shift);
            const assignedNames = getAssignedNames(shift, staffNameMap);
            const workingDays = Array.isArray(shift.workingDays)
              ? shift.workingDays
              : [];

            return (
              <div
                key={shift.id}
                className="rounded-2xl border border-base-200 bg-base-200/30 hover:bg-base-200/50 hover:border-base-300 transition-all p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-base-content truncate">
                        {shift.name || "Unnamed Shift"}
                      </h3>
                      <div className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-primary mt-0.5">
                        <Clock className="size-3.5 shrink-0" />
                        <span>
                          {shift.startTime?.slice(0, 5) || "—"} –{" "}
                          {shift.endTime?.slice(0, 5) || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${shift.name || "shift"}`}
                        title="Edit shift"
                        onClick={() => onEditShift(shift)}
                        className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/75 hover:text-primary"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${shift.name || "shift"}`}
                        title="Delete shift"
                        onClick={() => openDeleteConfirm(shift)}
                        className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/75 hover:text-error"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Working days */}
                  <div className="flex flex-wrap gap-1">
                    {WEEKDAY_OPTIONS.map((day) => {
                      const active = workingDays.includes(day.value);
                      return (
                        <span
                          key={day.value}
                          className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                            active
                              ? "bg-primary/15 text-primary border border-primary/25"
                              : "bg-base-200/80 text-base-content/40"
                          }`}
                        >
                          {day.short}
                        </span>
                      );
                    })}
                  </div>

                  {/* Grace & Reminder details */}
                  <div className="grid grid-cols-3 gap-2 text-xs text-base-content/75 bg-base-100/80 rounded-xl p-2.5 border border-base-200">
                    <div>
                      <span className="block text-base-content/55">
                        Late grace
                      </span>
                      <span className="font-semibold text-base-content">
                        {shift.lateGraceMinutes ?? 0} min
                      </span>
                    </div>
                    <div>
                      <span className="block text-base-content/55">
                        OT grace
                      </span>
                      <span className="font-semibold text-base-content">
                        {shift.overtimeGraceMinutes ?? 0} min
                      </span>
                    </div>
                    <div>
                      <span className="block text-base-content/55">
                        Reminder
                      </span>
                      <span className="font-semibold text-base-content">
                        {shift.clockOutReminderIntervalMinutes ?? "—"}
                        {shift.clockOutReminderIntervalMinutes != null
                          ? " min"
                          : ""}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-base-200 space-y-2.5">
                  {/*<div className="flex items-center gap-1.5 text-xs text-base-content/75 min-w-0">
                    <Users className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate">
                      {assignedNames.length > 0
                        ? assignedNames.slice(0, 2).join(", ") +
                          (assignedNames.length > 2
                            ? ` +${assignedNames.length - 2}`
                            : "")
                        : assignedCount > 0
                          ? `${assignedCount} staff assigned`
                          : "No staff assigned"}
                    </span>
                  </div>*/}

                  <div className="flex flex-wrap items-center flex-1 gap-2">
                    {onAssignUnassigned && (
                      <button
                        type="button"
                        aria-label={`Assign unassigned employees to ${shift.name || "shift"}`}
                        onClick={() => openAssignUnassignedConfirm(shift)}
                        className="btn btn-sm flex-1 btn-ghost border border-base-300 hover:border-primary/40 hover:bg-primary/5 hover:text-primary rounded-xl px-3 gap-1.5"
                      >
                        <UserCheck className="size-3.5" />
                        <span>Assign unassigned</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onAssignShift(shift)}
                      className="btn btn-sm btn-outline border-primary/35 text-primary hover:bg-primary hover:text-white hover:border-primary rounded-xl px-3 gap-1.5 shrink-0"
                    >
                      <UserPlus className="size-3.5" />
                      <span>Assign staff</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        ref={assignUnassignedModalRef}
        title="Auto-Assign to all employees"
        maxWidth="max-w-md"
        onClose={() => setPendingAssignUnassigned(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-base-content/80">
            Assign{" "}
            <span className="font-semibold text-base-content">
              {pendingAssignUnassigned?.name || "this shift"}
            </span>{" "}
            to all employees who do not currently have a shift assigned?
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
            <button
              type="button"
              onClick={closeAssignUnassignedConfirm}
              disabled={isAssigningUnassigned}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isAssigningUnassigned}
              onClick={handleConfirmAssignUnassigned}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
            >
              <UserCheck className="size-3.5" />
              <span>
                {isAssigningUnassigned ? "Assigning..." : "Auto-assign"}
              </span>
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        ref={deleteModalRef}
        title="Delete Shift"
        maxWidth="max-w-md"
        onClose={() => setPendingDelete(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-base-content/80">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-base-content">
              {pendingDelete?.name || "this shift"}
            </span>
            ? Staff currently assigned to it may need to be reassigned to
            another shift.
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
            <button
              type="button"
              onClick={closeDeleteConfirm}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="btn btn-sm btn-error text-white rounded-xl px-4 gap-1.5"
            >
              <Trash2 className="size-3.5" />
              <span>{isDeleting ? "Deleting..." : "Delete shift"}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
