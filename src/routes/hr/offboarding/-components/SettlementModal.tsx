import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import type { OffboardingCase } from "./types";
import {
  useSaveOffboardingSettlement,
  useSubmitOffboardingSettlement,
  type SettlementLineItem,
} from "@/api/offboardingApi";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import { Plus, Receipt, Send, Trash2 } from "lucide-react";

interface SettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetCase: OffboardingCase | null;
}

const emptyLine = (): SettlementLineItem => ({ name: "", amount: 0 });

export default function SettlementModal({
  isOpen,
  onClose,
  targetCase,
}: SettlementModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const saveSettlement = useSaveOffboardingSettlement();
  const submitSettlement = useSubmitOffboardingSettlement();

  const [earnings, setEarnings] = useState<SettlementLineItem[]>([emptyLine()]);
  const [deductions, setDeductions] = useState<SettlementLineItem[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && targetCase) {
      const existing = targetCase.settlement;
      setEarnings(
        existing?.earnings && existing.earnings.length > 0
          ? existing.earnings.map((e) => ({ name: e.name, amount: e.amount }))
          : [emptyLine()],
      );
      setDeductions(
        existing?.deductions && existing.deductions.length > 0
          ? existing.deductions.map((d) => ({ name: d.name, amount: d.amount }))
          : [],
      );
      setNotes(existing?.notes ?? "");
      setError("");
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, targetCase]);

  if (!targetCase) return null;

  const isPending = saveSettlement.isPending || submitSettlement.isPending;

  const totalEarnings = earnings.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0,
  );
  const totalDeductions = deductions.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0,
  );
  const netSettlement = totalEarnings - totalDeductions;

  const normalizeLines = (items: SettlementLineItem[]): SettlementLineItem[] =>
    items
      .filter((item) => item.name.trim() !== "" || Number(item.amount) > 0)
      .map((item) => ({
        name: item.name.trim(),
        amount: Math.max(0, Number(item.amount) || 0),
      }));

  const validateLines = (
    cleanEarnings: SettlementLineItem[],
    cleanDeductions: SettlementLineItem[],
  ) => {
    for (const row of [...cleanEarnings, ...cleanDeductions]) {
      if (!row.name) {
        return "Every earning and deduction line item must have a name.";
      }
      if (!Number.isFinite(row.amount) || row.amount < 0) {
        return "Amounts must be zero or greater.";
      }
    }
    return "";
  };

  const handleSave = async (shouldSubmit: boolean) => {
    if (!targetCase.id) {
      toast.error("Cannot save settlement: case ID is missing");
      return;
    }

    const cleanEarnings = normalizeLines(earnings);
    const cleanDeductions = normalizeLines(deductions);
    const validationError = validateLines(cleanEarnings, cleanDeductions);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");

    try {
      await saveSettlement.mutateAsync({
        caseId: targetCase.id,
        earnings: cleanEarnings,
        deductions: cleanDeductions,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });

      if (shouldSubmit) {
        await submitSettlement.mutateAsync(targetCase.id);
        toast.success(`Settlement saved & submitted for ${targetCase.employee}`);
      } else {
        toast.success(`Settlement saved for ${targetCase.employee}`);
      }
      onClose();
    } catch (err) {
      toast.error(extract_message(err));
    }
  };

  return (
    <Modal
      ref={modalRef}
      title={
        <div className="flex items-center gap-2">
          <Receipt className="size-4 text-primary" />
          <span>Final Settlement</span>
        </div>
      }
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-base-200 bg-base-200/40 p-3.5 text-sm flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-bold text-base-content">
              {targetCase.employee}
              <span className="font-normal text-base-content/70">
                {" "}
                · {targetCase.department}
              </span>
            </p>
            <p className="text-base-content/70 text-xs mt-0.5">
              Status: {targetCase.status}
              {targetCase.settlementStatus
                ? ` · Settlement: ${targetCase.settlementStatus}`
                : ""}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-base-content/70 block">
              Net Total
            </span>
            <span className="text-base font-bold text-primary">
              {netSettlement.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>

        {/* Earnings */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm text-base-content">
              Earnings
            </h4>
            <button
              type="button"
              onClick={() => setEarnings((prev) => [...prev, emptyLine()])}
              disabled={isPending}
              className="btn btn-xs btn-outline rounded-lg gap-1"
            >
              <Plus className="size-3" />
              <span>Add earning</span>
            </button>
          </div>

          {earnings.length === 0 ? (
            <p className="text-xs text-base-content/70">
              No earning items added.
            </p>
          ) : (
            <div className="space-y-2">
              {earnings.map((row, idx) => (
                <div
                  key={`earning-${idx}`}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEarnings((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, name: val } : item,
                        ),
                      );
                    }}
                    placeholder="e.g. Prorated salary, Leave encashment"
                    disabled={isPending}
                    className="input input-bordered input-sm col-span-7 rounded-xl bg-base-200/60"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={row.amount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEarnings((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, amount: Number.isNaN(val) ? 0 : val }
                            : item,
                        ),
                      );
                    }}
                    aria-label={`Earning amount ${idx + 1}`}
                    disabled={isPending}
                    className="input input-bordered input-sm col-span-4 rounded-xl bg-base-200/60"
                  />
                  <button
                    type="button"
                    aria-label={`Remove earning ${idx + 1}`}
                    onClick={() =>
                      setEarnings((prev) => prev.filter((_, i) => i !== idx))
                    }
                    disabled={isPending}
                    className="btn btn-ghost btn-sm btn-square col-span-1 text-error"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Deductions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm text-base-content">
              Deductions
            </h4>
            <button
              type="button"
              onClick={() => setDeductions((prev) => [...prev, emptyLine()])}
              disabled={isPending}
              className="btn btn-xs btn-outline rounded-lg gap-1"
            >
              <Plus className="size-3" />
              <span>Add deduction</span>
            </button>
          </div>

          {deductions.length === 0 ? (
            <p className="text-xs text-base-content/70">
              No deductions added.
            </p>
          ) : (
            <div className="space-y-2">
              {deductions.map((row, idx) => (
                <div
                  key={`deduction-${idx}`}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDeductions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, name: val } : item,
                        ),
                      );
                    }}
                    placeholder="e.g. Salary advance, Unreturned asset"
                    disabled={isPending}
                    className="input input-bordered input-sm col-span-7 rounded-xl bg-base-200/60"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={row.amount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDeductions((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, amount: Number.isNaN(val) ? 0 : val }
                            : item,
                        ),
                      );
                    }}
                    aria-label={`Deduction amount ${idx + 1}`}
                    disabled={isPending}
                    className="input input-bordered input-sm col-span-4 rounded-xl bg-base-200/60"
                  />
                  <button
                    type="button"
                    aria-label={`Remove deduction ${idx + 1}`}
                    onClick={() =>
                      setDeductions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    disabled={isPending}
                    className="btn btn-ghost btn-sm btn-square col-span-1 text-error"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="offboarding-settlement-notes"
            className="font-semibold text-sm text-base-content/80 block mb-1.5"
          >
            Settlement Notes (optional)
          </label>
          <textarea
            id="offboarding-settlement-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Final payroll & leave balance settlement details"
            disabled={isPending}
            className="textarea textarea-bordered w-full rounded-xl bg-base-200/70"
          />
        </div>

        {error && <p className="text-error text-xs">{error}</p>}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={isPending}
            className="btn btn-sm btn-outline rounded-xl px-4"
          >
            {saveSettlement.isPending && !submitSettlement.isPending
              ? "Saving..."
              : "Save Settlement"}
          </button>
          {targetCase.settlementStatus !== "submitted" &&
            targetCase.settlementStatus !== "approved" && (
              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={isPending}
                className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5"
              >
                <Send className="size-3.5" />
                <span>
                  {submitSettlement.isPending
                    ? "Submitting..."
                    : "Save & Submit"}
                </span>
              </button>
            )}
        </div>
      </div>
    </Modal>
  );
}
