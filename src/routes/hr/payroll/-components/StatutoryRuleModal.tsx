import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import LocalSelect from "@/components/inputs/LocalSelect";
import type { StatutoryRule } from "@/api/payrollApi";

interface StatutoryRuleModalProps {
  isOpen: boolean;
  rule?: StatutoryRule | null;
  isPending: boolean;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    calculationType: string;
    basis: string;
    rate: string;
    fixedAmount: number;
    isActive: boolean;
  }) => Promise<void> | void;
}

export default function StatutoryRuleModal({
  isOpen,
  rule,
  isPending,
  onClose,
  onSave,
}: StatutoryRuleModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const [name, setName] = useState("");
  const [calculationType, setCalculationType] = useState("percentage");
  const [basis, setBasis] = useState("basic");
  const [rate, setRate] = useState("10");
  const [fixedAmount, setFixedAmount] = useState("0");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setName(rule?.name ?? "");
      setCalculationType(rule?.calculationType ?? "percentage");
      setBasis(rule?.basis ?? "basic");
      setRate(String(rule?.rate ?? "10"));
      setFixedAmount(String(rule?.fixedAmount ?? 0));
      setIsActive(rule?.isActive ?? true);
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, rule]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSave({
      ...(rule?.id ? { id: rule.id } : {}),
      name: name.trim(),
      calculationType,
      basis,
      rate: rate.trim() || "0",
      fixedAmount: Number(fixedAmount) || 0,
      isActive,
    });
  };

  return (
    <Modal
      ref={modalRef}
      title={rule ? "Edit Statutory Rule" : "Add Statutory Rule"}
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Rule name <span className="text-error">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Employee Pension"
            className="input input-bordered w-full rounded-xl bg-base-200/80"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-base-content/80 mb-1 block text-sm">
              Calculation type
            </label>
            <LocalSelect
              value={calculationType}
              onChange={(e) => setCalculationType(e.target.value)}
            >
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed amount</option>
            </LocalSelect>
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block text-sm">
              Basis
            </label>
            <LocalSelect
              value={basis}
              onChange={(e) => setBasis(e.target.value)}
            >
              <option value="basic">Basic salary</option>
              <option value="gross">Gross pay</option>
            </LocalSelect>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-base-content/80 mb-1 block text-sm">
              Rate (%)
            </label>
            <input
              type="text"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="e.g. 8"
              className="input input-bordered w-full rounded-xl bg-base-200/80"
            />
          </div>

          <div>
            <label className="font-semibold text-base-content/80 mb-1 block text-sm">
              Fixed amount
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={fixedAmount}
              onChange={(e) => setFixedAmount(e.target.value)}
              className="input input-bordered w-full rounded-xl bg-base-200/80"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="checkbox checkbox-sm checkbox-primary"
          />
          <span className="font-medium text-base-content">Rule is active</span>
        </label>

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
            disabled={isPending || !name.trim()}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5"
          >
            {isPending ? "Saving..." : rule ? "Update rule" : "Create rule"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
