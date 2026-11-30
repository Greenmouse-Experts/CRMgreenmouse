import { useEffect, useMemo, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import LocalSelect from "@/components/inputs/LocalSelect";
import type { AttendanceRecordApi } from "@/api/attendanceApi";
import type { StaffSelectOption } from "./types";
import { Clock, LogIn, LogOut, Search } from "lucide-react";
import { toast } from "sonner";

interface ClockActionModalProps {
  isOpen: boolean;
  staffOptions: StaffSelectOption[];
  records: AttendanceRecordApi[];
  todayDates: Set<string>;
  defaultStaffId?: string;
  onClose: () => void;
  onClockIn: (staffId: string) => Promise<void>;
  onClockOut: (staffId: string) => Promise<void>;
}

const formatRecordTime = (value?: string | null) => {
  if (!value) return "—";
  if (!value.includes("T")) return value;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

export default function ClockActionModal({
  isOpen,
  staffOptions,
  records,
  todayDates,
  defaultStaffId,
  onClose,
  onClockIn,
  onClockOut,
}: ClockActionModalProps) {
  const modalRef = useRef<ModalHandle>(null);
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
      const initialId =
        (defaultStaffId &&
          staffOptions.some((s) => s.id === defaultStaffId) &&
          defaultStaffId) ||
        staffOptions[0]?.id ||
        "";
      setSelectedStaffId(initialId);
      setStaffSearch("");
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, defaultStaffId, staffOptions]);

  const todayRecord = useMemo(() => {
    if (!selectedStaffId) return undefined;
    return records.find((r) => {
      if (r.staffId !== selectedStaffId) return false;
      const recordDate = String(r.date ?? r.clockInAt ?? "").slice(0, 10);
      return Boolean(recordDate && todayDates.has(recordDate));
    });
  }, [records, selectedStaffId, todayDates]);

  const hasOpenShift = Boolean(todayRecord?.clockInAt && !todayRecord?.clockOutAt);
  const hasCompletedToday = Boolean(
    todayRecord?.clockInAt && todayRecord?.clockOutAt,
  );

  const handleClockIn = async () => {
    if (!selectedStaffId) {
      toast.error("Please select a staff member.");
      return;
    }
    setIsSubmitting(true);
    try {
      await onClockIn(selectedStaffId);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClockOut = async () => {
    if (!selectedStaffId) {
      toast.error("Please select a staff member.");
      return;
    }
    setIsSubmitting(true);
    try {
      await onClockOut(selectedStaffId);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="Staff Clock In / Clock Out"
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <div className="space-y-4">
        <p className="text-sm text-base-content/75 -mt-1">
          Record a clock-in or close an open shift on behalf of any staff
          member.
        </p>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-base-content/60" />
          <input
            type="text"
            placeholder="Search staff by name, email, or department..."
            value={staffSearch}
            onChange={(e) => setStaffSearch(e.target.value)}
            className="input input-sm input-bordered w-full pl-9 rounded-xl bg-base-200/60"
          />
        </div>

        <LocalSelect
          label="Staff member"
          value={selectedStaffId}
          onChange={(e) => setSelectedStaffId(e.target.value)}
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

        {selectedStaffId && (
          <div className="rounded-xl border border-base-200 bg-base-200/60 p-3 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-base-content/80">
              <Clock className="size-4 text-primary shrink-0" />
              <span>
                {hasOpenShift
                  ? `Clocked in today at ${formatRecordTime(todayRecord?.clockInAt)}`
                  : hasCompletedToday
                    ? `Completed today (${formatRecordTime(todayRecord?.clockInAt)} – ${formatRecordTime(todayRecord?.clockOutAt)})`
                    : "Not clocked in today"}
              </span>
            </div>
            <span
              className={`badge badge-sm font-semibold ${
                hasOpenShift
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : hasCompletedToday
                    ? "bg-slate-100 text-slate-700 border-slate-200"
                    : "badge-ghost"
              }`}
            >
              {hasOpenShift
                ? "Clocked In"
                : hasCompletedToday
                  ? "Clocked Out"
                  : "Pending"}
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>

          {hasOpenShift ? (
            <button
              type="button"
              disabled={isSubmitting || !selectedStaffId}
              onClick={handleClockOut}
              className="btn btn-sm btn-outline border-error/40 text-error hover:bg-error/10 rounded-xl px-4 font-medium gap-1.5"
            >
              <LogOut className="size-4" />
              <span>{isSubmitting ? "Clocking out..." : "Clock out"}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || !selectedStaffId}
              onClick={handleClockIn}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 font-medium gap-1.5 shadow-sm shadow-primary/20"
            >
              <LogIn className="size-4" />
              <span>{isSubmitting ? "Clocking in..." : "Clock in"}</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
