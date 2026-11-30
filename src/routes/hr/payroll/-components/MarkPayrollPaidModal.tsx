import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { formatCurrency } from "./payrollData";
import type { PayrollRun } from "./types";
import { Wallet } from "lucide-react";

interface MarkPayrollPaidModalProps {
  run: PayrollRun | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    id: string;
    paymentReference: string;
    paidAt: string;
  }) => Promise<void> | void;
}

export default function MarkPayrollPaidModal({
  run,
  isPending,
  onClose,
  onConfirm,
}: MarkPayrollPaidModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [paymentReference, setPaymentReference] = useState("");
  const [paidAt, setPaidAt] = useState("");

  useEffect(() => {
    if (run) {
      setPaymentReference(
        `PR-${run.id.slice(0, 8).toUpperCase()}-${new Date().toISOString().slice(0, 10)}`,
      );
      setPaidAt(new Date().toISOString().slice(0, 16));
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [run]);

  if (!run) {
    return <Modal ref={modalRef} title="Mark Payroll Paid" onClose={onClose} />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentReference.trim()) return;
    await onConfirm({
      id: run.id,
      paymentReference: paymentReference.trim(),
      paidAt: paidAt ? new Date(paidAt).toISOString() : new Date().toISOString(),
    });
  };

  return (
    <Modal
      ref={modalRef}
      title="Mark Payroll Run as Paid"
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-base-200 bg-base-200/50 p-3.5 text-sm">
          <div className="font-semibold text-base-content">
            {run.period} · {run.employees} staff
          </div>
          <div className="text-xs text-base-content/75 mt-0.5">
            Net payout:{" "}
            <span className="font-bold text-primary">
              {formatCurrency(run.net)}
            </span>
          </div>
        </div>

        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Payment reference <span className="text-error">*</span>
          </label>
          <input
            type="text"
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="e.g. BATCH-2026-11-001"
            className="input input-bordered w-full rounded-xl bg-base-200/80"
            required
          />
        </div>

        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Paid date &amp; time <span className="text-error">*</span>
          </label>
          <input
            type="datetime-local"
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            className="input input-bordered w-full rounded-xl bg-base-200/80"
            required
          />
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
            disabled={isPending || !paymentReference.trim()}
            className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 border-0 rounded-xl px-4 gap-1.5"
          >
            <Wallet className="size-3.5" />
            <span>{isPending ? "Recording..." : "Confirm payment"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
