import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import LocalSelect from "@/components/inputs/LocalSelect";
import type { PayrollSettings } from "@/api/payrollApi";

interface PayrollSettingsModalProps {
  isOpen: boolean;
  settings?: PayrollSettings;
  isPending: boolean;
  onClose: () => void;
  onSave: (settings: {
    jurisdiction: string;
    currency: string;
    payFrequency: string;
  }) => Promise<void> | void;
}

export default function PayrollSettingsModal({
  isOpen,
  settings,
  isPending,
  onClose,
  onSave,
}: PayrollSettingsModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [jurisdiction, setJurisdiction] = useState("NG");
  const [currency, setCurrency] = useState("NGN");
  const [payFrequency, setPayFrequency] = useState("monthly");

  useEffect(() => {
    if (isOpen) {
      setJurisdiction(String(settings?.jurisdiction ?? "NG"));
      setCurrency(String(settings?.currency ?? "NGN"));
      setPayFrequency(
        String(settings?.payFrequency ?? "monthly")
          .toLowerCase()
          .includes("week")
          ? "weekly"
          : "monthly",
      );
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      jurisdiction: jurisdiction.trim() || "NG",
      currency: currency.trim().toUpperCase() || "NGN",
      payFrequency,
    });
  };

  return (
    <Modal
      ref={modalRef}
      title="Payroll Settings"
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Jurisdiction <span className="text-error">*</span>
          </label>
          <input
            type="text"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="e.g. NG"
            className="input input-bordered w-full rounded-xl bg-base-200/80"
            required
          />
        </div>

        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Currency <span className="text-error">*</span>
          </label>
          <input
            type="text"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            placeholder="e.g. NGN"
            className="input input-bordered w-full rounded-xl bg-base-200/80"
            required
          />
        </div>

        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Pay frequency <span className="text-error">*</span>
          </label>
          <LocalSelect
            value={payFrequency}
            onChange={(e) => setPayFrequency(e.target.value)}
          >
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
          </LocalSelect>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5"
          >
            {isPending ? "Saving..." : "Save settings"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
