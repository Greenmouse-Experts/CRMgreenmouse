import { useEffect, useMemo, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import LocalSelect from "@/components/inputs/LocalSelect";
import { useEmployees } from "@/api/employeesApi";
import {
  useCreateCompensation,
  useEmployeeCompensations,
  type CompensationEntry,
  type PayrollCompensation,
} from "@/api/payrollApi";
import { formatCurrency } from "./payrollData";
import { extract_message } from "@/helpers/auth";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface EmployeeCompensationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const getTodayDate = () => new Date().toISOString().slice(0, 10);

const normalizeEntries = (entries?: CompensationEntry[]): CompensationEntry[] =>
  (entries ?? []).map((item) => ({
    name: item.name ?? "",
    amount: Number(item.amount) || 0,
  }));

export const getLatestCompensation = (
  records: PayrollCompensation[],
): PayrollCompensation | null => {
  if (records.length === 0) return null;
  return [...records].sort((a, b) => {
    const effCmp = String(b.effectiveFrom ?? "").localeCompare(
      String(a.effectiveFrom ?? ""),
    );
    if (effCmp !== 0) return effCmp;
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  })[0];
};

export default function EmployeeCompensationModal({
  isOpen,
  onClose,
}: EmployeeCompensationModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const prefilledKeyRef = useRef<string | null>(null);
  const employeesQuery = useEmployees();
  const employees = employeesQuery.data ?? [];

  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(getTodayDate);
  const [basicSalary, setBasicSalary] = useState("");
  const [allowances, setAllowances] = useState<CompensationEntry[]>([]);
  const [bonuses, setBonuses] = useState<CompensationEntry[]>([]);
  const [deductions, setDeductions] = useState<CompensationEntry[]>([]);

  const compensationsQuery = useEmployeeCompensations(
    isOpen && selectedEmployeeId ? selectedEmployeeId : undefined,
  );
  const createCompensationMutation = useCreateCompensation();

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
      prefilledKeyRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!selectedEmployeeId && employees.length > 0) {
      setSelectedEmployeeId(employees[0].id);
    }
  }, [employees, selectedEmployeeId]);

  const history = compensationsQuery.data ?? [];
  const latestCompensation = useMemo(
    () => getLatestCompensation(history),
    [history],
  );

  useEffect(() => {
    if (!isOpen || !selectedEmployeeId || compensationsQuery.isPending) {
      return;
    }

    const syncKey = `${selectedEmployeeId}:${latestCompensation?.id ?? "none"}:${latestCompensation?.createdAt ?? ""}`;
    if (prefilledKeyRef.current === syncKey) {
      return;
    }
    prefilledKeyRef.current = syncKey;

    if (latestCompensation) {
      setEffectiveFrom(
        latestCompensation.effectiveFrom
          ? String(latestCompensation.effectiveFrom).slice(0, 10)
          : getTodayDate(),
      );
      setBasicSalary(
        latestCompensation.basicSalary !== undefined &&
          latestCompensation.basicSalary !== null
          ? String(latestCompensation.basicSalary)
          : "",
      );
      setAllowances(normalizeEntries(latestCompensation.allowances));
      setBonuses(normalizeEntries(latestCompensation.bonuses));
      setDeductions(normalizeEntries(latestCompensation.deductions));
    } else {
      setEffectiveFrom(getTodayDate());
      setBasicSalary("");
      setAllowances([]);
      setBonuses([]);
      setDeductions([]);
    }
  }, [
    isOpen,
    selectedEmployeeId,
    compensationsQuery.isPending,
    latestCompensation,
  ]);

  const addLine = (
    setter: React.Dispatch<React.SetStateAction<CompensationEntry[]>>,
  ) => {
    setter((prev) => [...prev, { name: "", amount: 0 }]);
  };

  const updateLine = (
    setter: React.Dispatch<React.SetStateAction<CompensationEntry[]>>,
    index: number,
    patch: Partial<CompensationEntry>,
  ) => {
    setter((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  const removeLine = (
    setter: React.Dispatch<React.SetStateAction<CompensationEntry[]>>,
    index: number,
  ) => {
    setter((prev) => prev.filter((_, idx) => idx !== index));
  };

  const cleanEntries = (entries: CompensationEntry[]) =>
    entries
      .filter((e) => (e.name ?? "").trim().length > 0)
      .map((e) => ({
        name: (e.name ?? "").trim(),
        amount: Number(e.amount) || 0,
      }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      toast.error("Select an employee first");
      return;
    }

    try {
      await toast
        .promise(
          createCompensationMutation.mutateAsync({
            employeeId: selectedEmployeeId,
            effectiveFrom,
            basicSalary: Number(basicSalary) || 0,
            allowances: cleanEntries(allowances),
            bonuses: cleanEntries(bonuses),
            deductions: cleanEntries(deductions),
          }),
          {
            loading: "Saving compensation structure...",
            success: "Employee compensation saved",
            error: (err) => extract_message(err as never),
          },
        )
        .unwrap();
    } catch {
      // Handled by toast.promise
    }
  };

  const renderEntryGroup = (
    label: string,
    entries: CompensationEntry[],
    setter: React.Dispatch<React.SetStateAction<CompensationEntry[]>>,
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-base-content/80">
          {label}
        </span>
        <button
          type="button"
          onClick={() => addLine(setter)}
          className="btn btn-xs btn-ghost text-primary gap-1"
        >
          <Plus className="size-3" />
          Add
        </button>
      </div>
      {entries.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="text"
            value={entry.name ?? ""}
            onChange={(e) => updateLine(setter, idx, { name: e.target.value })}
            placeholder="Label (e.g. Housing)"
            className="input input-sm input-bordered flex-1 rounded-xl bg-base-200/80"
          />
          <input
            type="number"
            min={0}
            step="any"
            value={entry.amount ?? 0}
            onChange={(e) =>
              updateLine(setter, idx, { amount: Number(e.target.value) || 0 })
            }
            placeholder="Amount"
            className="input input-sm input-bordered w-32 rounded-xl bg-base-200/80"
          />
          <button
            type="button"
            onClick={() => removeLine(setter, idx)}
            className="btn btn-xs btn-ghost text-error"
            aria-label={`Remove ${label} item`}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <Modal
      ref={modalRef}
      title="Employee Compensation"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-5">
        <div>
          <label className="font-semibold text-base-content/80 mb-1 block text-sm">
            Employee
          </label>
          <LocalSelect
            aria-label="Employee"
            value={selectedEmployeeId}
            onChange={(e) => {
              prefilledKeyRef.current = null;
              setSelectedEmployeeId(e.target.value);
            }}
          >
            {employees.length === 0 && <option value="">No employees</option>}
            {employees.map((emp) => {
              const name =
                [emp.firstName, emp.lastName].filter(Boolean).join(" ") ||
                emp.email ||
                emp.id;
              return (
                <option key={emp.id} value={emp.id}>
                  {name}
                </option>
              );
            })}
          </LocalSelect>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-base-content">
              Compensation History ({history.length})
            </h4>
            {compensationsQuery.isFetching && (
              <span className="inline-flex items-center gap-1 text-xs text-base-content/70">
                <Loader2 className="size-3.5 animate-spin" />
                Loading...
              </span>
            )}
          </div>

          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-300 p-3 text-xs text-base-content/70">
              No compensation records found for this employee.
            </div>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {history.map((comp, idx) => (
                <div
                  key={comp.id ?? `${comp.effectiveFrom}-${idx}`}
                  className="rounded-xl border border-base-200 bg-base-200/40 p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-base-content">
                      Basic: {formatCurrency(Number(comp.basicSalary ?? 0))}
                    </div>
                    <div className="text-base-content/70">
                      Effective from {comp.effectiveFrom ?? "—"} ·{" "}
                      {comp.allowances?.length ?? 0} allowances ·{" "}
                      {comp.bonuses?.length ?? 0} bonuses ·{" "}
                      {comp.deductions?.length ?? 0} deductions
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-base-200 p-4 bg-base-100"
        >
          <h4 className="text-sm font-bold text-base-content">
            Set New Compensation Package
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-base-content/80 mb-1 block text-xs">
                Effective from <span className="text-error">*</span>
              </label>
              <input
                aria-label="Effective from"
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="input input-sm input-bordered w-full rounded-xl bg-base-200/80"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-base-content/80 mb-1 block text-xs">
                Basic salary <span className="text-error">*</span>
              </label>
              <input
                aria-label="Basic salary"
                type="number"
                min={0}
                step="any"
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                placeholder="e.g. 500000"
                className="input input-sm input-bordered w-full rounded-xl bg-base-200/80"
                required
              />
            </div>
          </div>

          {renderEntryGroup("Allowances", allowances, setAllowances)}
          {renderEntryGroup("Bonuses", bonuses, setBonuses)}
          {renderEntryGroup("Deductions", deductions, setDeductions)}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={
                createCompensationMutation.isPending || !selectedEmployeeId
              }
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4"
            >
              {createCompensationMutation.isPending
                ? "Saving..."
                : "Save compensation"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
