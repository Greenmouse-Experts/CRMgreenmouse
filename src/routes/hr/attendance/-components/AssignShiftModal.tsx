import { useEffect, useMemo, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import LocalSelect from "@/components/inputs/LocalSelect";
import type { Shift } from "@/api/attendanceApi";
import type { StaffSelectOption } from "./types";
import { WEEKDAY_OPTIONS } from "./attendanceData";
import { Clock, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";

interface AssignShiftModalProps {
  isOpen: boolean;
  shift: Shift | null;
  shifts: Shift[];
  staffOptions: StaffSelectOption[];
  staffNameMap: Map<string, string>;
  onClose: () => void;
  onAssign: (payload: { id: string; staffId: string }) => Promise<void>;
}

const formatDays = (days?: number[]) => {
  if (!Array.isArray(days) || days.length === 0) return "No working days set";
  return days
    .map(
      (d) => WEEKDAY_OPTIONS.find((w) => w.value === d)?.short ?? String(d),
    )
    .join(", ");
};

const extractAssignedIds = (shift?: Shift | null): string[] => {
  if (!shift) return [];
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
  return Array.from(ids);
};

export default function AssignShiftModal({
  isOpen,
  shift,
  shifts,
  staffOptions,
  staffNameMap,
  onClose,
  onAssign,
}: AssignShiftModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [selectedShiftId, setSelectedShiftId] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [staffSearch, setStaffSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffOptions;
    return staffOptions.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email?.toLowerCase().includes(q) ?? false) ||
        (s.department?.toLowerCase().includes(q) ?? false),
    );
  }, [staffOptions, staffSearch]);

  useEffect(() => {
    if (isOpen) {
      const initialShiftId = shift?.id ?? shifts[0]?.id ?? "";
      setSelectedShiftId(initialShiftId);
      setSelectedStaffId(staffOptions[0]?.id ?? "");
      setStaffSearch("");
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, shift, shifts, staffOptions]);

  const activeShift =
    shifts.find((s) => s.id === selectedShiftId) ?? shift ?? null;
  const assignedIds = useMemo(
    () => extractAssignedIds(activeShift),
    [activeShift],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShiftId) {
      toast.error("Please select a shift.");
      return;
    }
    if (!selectedStaffId) {
      toast.error("Please select a staff member to assign.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onAssign({ id: selectedShiftId, staffId: selectedStaffId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="Assign Shift to Staff"
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-base-content/75 -mt-1">
          Assign a configured work schedule to a staff member.
        </p>

        <LocalSelect
          label="Shift"
          value={selectedShiftId}
          onChange={(e) => setSelectedShiftId(e.target.value)}
          required
        >
          <option value="" disabled>
            Select a shift
          </option>
          {shifts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name ?? "Unnamed Shift"} ({item.startTime ?? "—"} –{" "}
              {item.endTime ?? "—"})
            </option>
          ))}
        </LocalSelect>

        {activeShift && (
          <div className="rounded-xl border border-base-200 bg-base-200/60 p-3 text-sm space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-base-content">
                {activeShift.name ?? "Shift"}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-primary font-semibold">
                <Clock className="size-3.5" />
                {activeShift.startTime ?? "—"} – {activeShift.endTime ?? "—"}
              </span>
            </div>
            <p className="text-xs text-base-content/70">
              Working days: {formatDays(activeShift.workingDays)}
            </p>
            {assignedIds.length > 0 && (
              <div className="pt-1 border-t border-base-300/60">
                <p className="text-xs font-medium text-base-content/75 mb-1">
                  Currently assigned ({assignedIds.length}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {assignedIds.map((id) => (
                    <span
                      key={id}
                      className="badge badge-sm bg-base-100 border-base-300 text-base-content"
                    >
                      {staffNameMap.get(id) ?? `Staff (${id.slice(0, 8)})`}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-base-content/60" />
            <input
              type="text"
              placeholder="Filter staff by name, email, or department..."
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
              className="input input-sm input-bordered w-full pl-9 rounded-xl bg-base-200/60"
            />
          </div>

          <LocalSelect
            label="Staff member"
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            required
          >
            <option value="" disabled>
              {filteredStaff.length === 0
                ? "No matching staff members"
                : "Select staff member"}
            </option>
            {filteredStaff.map((staff) => (
              <option key={staff.id} value={staff.id}>
                {staff.name}
                {staff.department ? ` · ${staff.department}` : ""}
                {staff.email ? ` (${staff.email})` : ""}
              </option>
            ))}
          </LocalSelect>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isSubmitting || !selectedShiftId || !selectedStaffId
            }
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
          >
            <UserCheck className="size-4" />
            <span>{isSubmitting ? "Assigning..." : "Assign shift"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
