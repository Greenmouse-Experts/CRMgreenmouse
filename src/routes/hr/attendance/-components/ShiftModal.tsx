import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import type { Shift, ShiftPayload } from "@/api/attendanceApi";
import { WEEKDAY_OPTIONS } from "./attendanceData";
import { CalendarClock, Save } from "lucide-react";
import { toast } from "sonner";

interface ShiftModalProps {
  isOpen: boolean;
  shift: Shift | null;
  onClose: () => void;
  onSave: (payload: ShiftPayload, shiftId?: string) => Promise<void>;
}

interface ShiftFormState {
  name: string;
  startTime: string;
  endTime: string;
  workingDays: number[];
  lateGraceMinutes: number;
  overtimeGraceMinutes: number;
  clockOutReminderIntervalMinutes: number;
}

const DEFAULT_FORM: ShiftFormState = {
  name: "",
  startTime: "09:00",
  endTime: "17:00",
  workingDays: [1, 2, 3, 4, 5],
  lateGraceMinutes: 15,
  overtimeGraceMinutes: 15,
  clockOutReminderIntervalMinutes: 15,
};

const toTimeValue = (value?: string, fallback = "09:00") => {
  if (!value) return fallback;
  return /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : fallback;
};

export default function ShiftModal({
  isOpen,
  shift,
  onClose,
  onSave,
}: ShiftModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [form, setForm] = useState<ShiftFormState>(DEFAULT_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (shift) {
        setForm({
          name: shift.name ?? "",
          startTime: toTimeValue(shift.startTime, "09:00"),
          endTime: toTimeValue(shift.endTime, "17:00"),
          workingDays:
            Array.isArray(shift.workingDays) && shift.workingDays.length > 0
              ? shift.workingDays
              : [1, 2, 3, 4, 5],
          lateGraceMinutes: Number(shift.lateGraceMinutes ?? 0),
          overtimeGraceMinutes: Number(shift.overtimeGraceMinutes ?? 0),
          clockOutReminderIntervalMinutes: Number(
            shift.clockOutReminderIntervalMinutes ?? 15,
          ),
        });
      } else {
        setForm(DEFAULT_FORM);
      }
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, shift]);

  const toggleDay = (day: number) => {
    setForm((prev) => {
      const exists = prev.workingDays.includes(day);
      const next = exists
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day].sort((a, b) => a - b);
      return { ...prev, workingDays: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("Please enter a shift name.");
      return;
    }
    if (!form.startTime || !form.endTime) {
      toast.error("Please specify both start and end times.");
      return;
    }
    if (form.workingDays.length === 0) {
      toast.error("Select at least one working day.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(
        {
          name: trimmedName,
          startTime: form.startTime,
          endTime: form.endTime,
          workingDays: form.workingDays,
          lateGraceMinutes: Math.max(0, Number(form.lateGraceMinutes) || 0),
          overtimeGraceMinutes: Math.max(
            0,
            Number(form.overtimeGraceMinutes) || 0,
          ),
          clockOutReminderIntervalMinutes: Math.max(
            1,
            Number(form.clockOutReminderIntervalMinutes) || 1,
          ),
        },
        shift?.id,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEdit = Boolean(shift?.id);

  return (
    <Modal
      ref={modalRef}
      title={isEdit ? "Edit Shift" : "Create Shift"}
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-base-content/75 -mt-1">
          Configure shift hours, working days, grace windows, and clock-out
          reminder intervals.
        </p>

        <SimpleInput
          label="Shift name *"
          placeholder="e.g. Morning Shift (9am - 5pm)"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-sm text-base-content/80 mb-1.5 block">
              Start time <span className="text-error">*</span>
            </label>
            <input
              type="time"
              value={form.startTime}
              onChange={(e) =>
                setForm((p) => ({ ...p, startTime: e.target.value }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-base-content/80 mb-1.5 block">
              End time <span className="text-error">*</span>
            </label>
            <input
              type="time"
              value={form.endTime}
              onChange={(e) =>
                setForm((p) => ({ ...p, endTime: e.target.value }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              required
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="font-semibold text-sm text-base-content/80">
              Working days <span className="text-error">*</span>
            </label>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, workingDays: [1, 2, 3, 4, 5] }))
                }
                className="link link-primary no-underline hover:underline"
              >
                Mon–Fri
              </button>
              <span className="text-base-content/30">·</span>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    workingDays: [0, 1, 2, 3, 4, 5, 6],
                  }))
                }
                className="link link-primary no-underline hover:underline"
              >
                All days
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {WEEKDAY_OPTIONS.map((day) => {
              const selected = form.workingDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleDay(day.value)}
                  className={`btn btn-sm rounded-xl px-3.5 transition-all ${
                    selected
                      ? "bg-primary text-white border-primary hover:bg-primary/90"
                      : "btn-outline border-base-300 text-base-content/80 hover:bg-base-200"
                  }`}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="font-semibold text-sm text-base-content/80 mb-1.5 block">
              Late grace (min)
            </label>
            <input
              type="number"
              min={0}
              value={form.lateGraceMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  lateGraceMinutes: Number(e.target.value),
                }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-base-content/80 mb-1.5 block">
              Overtime grace (min)
            </label>
            <input
              type="number"
              min={0}
              value={form.overtimeGraceMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  overtimeGraceMinutes: Number(e.target.value),
                }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-base-content/80 mb-1.5 block">
              Clock-out reminder (min)
            </label>
            <input
              type="number"
              min={1}
              value={form.clockOutReminderIntervalMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  clockOutReminderIntervalMinutes: Number(e.target.value),
                }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
            />
          </div>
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
            disabled={isSubmitting}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
          >
            {isEdit ? (
              <Save className="size-4" />
            ) : (
              <CalendarClock className="size-4" />
            )}
            <span>
              {isSubmitting
                ? "Saving..."
                : isEdit
                  ? "Save shift"
                  : "Create shift"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
