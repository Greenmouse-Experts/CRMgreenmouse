import { useEffect, useRef } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import { toUiPayrollRun, usePayrollRun } from "@/api/payrollApi";
import { formatCurrency } from "./payrollData";
import type { PayrollRun } from "./types";
import {
  Calculator,
  Check,
  Download,
  Loader2,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";

interface PayrollRunDetailModalProps {
  run: PayrollRun | null;
  onClose: () => void;
  onCalculateRun: (id: string) => void;
  onSubmitRun: (id: string) => void;
  onApproveRun: (id: string) => void;
  onFinalizeRun: (id: string) => void;
  onRequestMarkPaid: (run: PayrollRun) => void;
  onDownloadAudit: (id: string) => void;
  isMutating?: boolean;
}

export default function PayrollRunDetailModal({
  run,
  onClose,
  onCalculateRun,
  onSubmitRun,
  onApproveRun,
  onFinalizeRun,
  onRequestMarkPaid,
  onDownloadAudit,
  isMutating = false,
}: PayrollRunDetailModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const detailQuery = usePayrollRun(run?.id);

  useEffect(() => {
    if (run) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [run]);

  if (!run) {
    return <Modal ref={modalRef} title="Payroll Run" onClose={onClose} />;
  }

  const detailedRun = detailQuery.data ? toUiPayrollRun(detailQuery.data) : run;
  const items = detailedRun.items ?? [];

  return (
    <Modal
      ref={modalRef}
      title={`Payroll Run · ${detailedRun.period}`}
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-base-200 bg-base-200/50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-xs text-base-content/70">
              {detailedRun.id}
            </div>
            <div className="text-base font-bold text-base-content mt-0.5">
              {detailedRun.period} · {detailedRun.cycle}
            </div>
            <div className="text-xs text-base-content/75 mt-0.5">
              Pay date: {detailedRun.payDate} · Prepared by:{" "}
              {detailedRun.preparedBy}
            </div>
            {detailedRun.paymentReference && (
              <div className="text-xs text-emerald-700 font-medium mt-1">
                Payment ref: {detailedRun.paymentReference}
              </div>
            )}
          </div>
          <span className="badge badge-outline font-semibold px-3 py-2.5">
            {detailedRun.status}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-base-200 p-3">
            <div className="text-[11px] text-base-content/70">Staff count</div>
            <div className="text-base font-bold text-base-content mt-0.5">
              {detailedRun.employees}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 p-3">
            <div className="text-[11px] text-base-content/70">Gross pay</div>
            <div className="text-base font-bold text-base-content mt-0.5">
              {formatCurrency(detailedRun.gross)}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 p-3">
            <div className="text-[11px] text-base-content/70">Deductions</div>
            <div className="text-base font-bold text-rose-600 mt-0.5">
              −{formatCurrency(detailedRun.deductions)}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 bg-primary/5 border-primary/20 p-3">
            <div className="text-[11px] text-base-content/70">Net payout</div>
            <div className="text-base font-bold text-primary mt-0.5">
              {formatCurrency(detailedRun.net)}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-base-content">
              Run Payslips ({items.length})
            </h4>
            {detailQuery.isFetching && (
              <span className="inline-flex items-center gap-1.5 text-xs text-base-content/70">
                <Loader2 className="size-3.5 animate-spin" />
                Refreshing...
              </span>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-base-content/70">
              {detailQuery.isLoading
                ? "Loading run line items..."
                : "No calculated payslip items returned for this run yet. Run Calculate first."}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-base-200 max-h-72">
              <table className="table table-xs w-full">
                <thead>
                  <tr className="bg-base-200/50 text-base-content/80">
                    <th>Employee</th>
                    <th>Gross</th>
                    <th>Deductions</th>
                    <th>Net Pay</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {items.map((item) => (
                    <tr key={item.id || item.employee}>
                      <td>
                        <div className="font-semibold text-base-content">
                          {item.employee}
                        </div>
                        <div className="text-[10px] text-base-content/70">
                          {item.employeeNumber
                            ? `${item.employeeNumber} · ${item.department}`
                            : `${item.role} · ${item.department}`}
                        </div>
                      </td>
                      <td>{formatCurrency(item.gross)}</td>
                      <td className="text-rose-600">
                        −{formatCurrency(item.deductions)}
                      </td>
                      <td className="font-semibold text-primary">
                        {formatCurrency(item.netPay)}
                      </td>
                      <td>{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={() => onDownloadAudit(detailedRun.id)}
            disabled={isMutating}
            className="btn btn-sm btn-outline rounded-xl gap-1.5"
          >
            <Download className="size-3.5" />
            <span>Download Audit</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {detailedRun.status === "Draft" && (
              <>
                <button
                  type="button"
                  onClick={() => onCalculateRun(detailedRun.id)}
                  disabled={isMutating}
                  className="btn btn-sm btn-outline rounded-xl gap-1.5"
                >
                  <Calculator className="size-3.5" />
                  <span>Calculate</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSubmitRun(detailedRun.id)}
                  disabled={isMutating}
                  className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5"
                >
                  <Send className="size-3.5" />
                  <span>Submit</span>
                </button>
              </>
            )}
            {detailedRun.status === "Calculated" && (
              <>
                <button
                  type="button"
                  onClick={() => onCalculateRun(detailedRun.id)}
                  disabled={isMutating}
                  className="btn btn-sm btn-outline rounded-xl gap-1.5"
                >
                  <Calculator className="size-3.5" />
                  <span>Recalculate</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSubmitRun(detailedRun.id)}
                  disabled={isMutating}
                  className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl gap-1.5"
                >
                  <Send className="size-3.5" />
                  <span>Submit</span>
                </button>
              </>
            )}
            {detailedRun.status === "Pending Approval" && (
              <button
                type="button"
                onClick={() => onApproveRun(detailedRun.id)}
                disabled={isMutating}
                className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 border-0 rounded-xl gap-1.5"
              >
                <Check className="size-3.5" />
                <span>Approve</span>
              </button>
            )}
            {detailedRun.status === "Approved" && (
              <button
                type="button"
                onClick={() => onFinalizeRun(detailedRun.id)}
                disabled={isMutating}
                className="btn btn-sm bg-indigo-600 text-white hover:bg-indigo-700 border-0 rounded-xl gap-1.5"
              >
                <ShieldCheck className="size-3.5" />
                <span>Finalize</span>
              </button>
            )}
            {detailedRun.status === "Finalized" && (
              <button
                type="button"
                onClick={() => onRequestMarkPaid(detailedRun)}
                disabled={isMutating}
                className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 border-0 rounded-xl gap-1.5"
              >
                <Wallet className="size-3.5" />
                <span>Mark Paid</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
