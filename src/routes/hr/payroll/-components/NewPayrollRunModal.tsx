import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import LocalSelect from "@/components/inputs/LocalSelect";
import type { NewPayrollRunForm } from "./types";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";

interface NewPayrollRunModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** True while the create-run mutation is in flight. */
  isPending: boolean;
  /** Called with the run payload for `POST /v1/payroll/runs`. */
  onSubmitRun: (payload: {
    periodStart: string;
    periodEnd: string;
    payDate: string;
    payFrequency: "monthly" | "weekly";
  }) => Promise<boolean | void> | void;
}

const toDateInput = (date: Date) => date.toISOString().slice(0, 10);

const currentMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    periodStart: toDateInput(start),
    periodEnd: toDateInput(end),
    payDate: toDateInput(end),
  };
};

const initialForm = (): NewPayrollRunForm => ({
  ...currentMonthRange(),
  payFrequency: "monthly",
});

export default function NewPayrollRunModal({
  isOpen,
  onClose,
  isPending,
  onSubmitRun,
}: NewPayrollRunModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [form, setForm] = useState<NewPayrollRunForm>(initialForm);

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.periodStart || !form.periodEnd || !form.payDate) {
      toast.error("Select the period start, period end and pay date");
      return;
    }
    if (form.periodEnd < form.periodStart) {
      toast.error("Period end cannot be before period start");
      return;
    }

    const ok = await onSubmitRun({
      periodStart: form.periodStart,
      periodEnd: form.periodEnd,
      payDate: form.payDate,
      payFrequency: form.payFrequency,
    });
    if (ok !== false) {
      setForm(initialForm());
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="New Payroll Run"
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-base-content/80 -mt-1">
          The run is created as a draft. Figures are provisional until Finance
          approval.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Period start <span className="text-error">*</span>
            </label>
            <input
              type="date"
              value={form.periodStart}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, periodStart: e.target.value }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Period end <span className="text-error">*</span>
            </label>
            <input
              type="date"
              value={form.periodEnd}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, periodEnd: e.target.value }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Pay date <span className="text-error">*</span>
            </label>
            <input
              type="date"
              value={form.payDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, payDate: e.target.value }))
              }
              className="input input-bordered w-full rounded-xl bg-base-200/80"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block">
              Pay frequency <span className="text-error">*</span>
            </label>
            <LocalSelect
              value={form.payFrequency}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  payFrequency: e.target.value as NewPayrollRunForm["payFrequency"],
                }))
              }
            >
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
            </LocalSelect>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-base-content/80">
          <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
          <span>
            Runs move through calculate → submit → approve → finalize → paid.
            Only monthly and weekly frequencies are supported.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost rounded-xl"
            disabled={isPending}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 rounded-xl px-5"
          >
            <span>{isPending ? "Creating..." : "Create draft"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
