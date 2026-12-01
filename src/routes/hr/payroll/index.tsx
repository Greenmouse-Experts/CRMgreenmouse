import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/Headers/PageHeader";
import PayrollStats from "./-components/PayrollStats";
import PayrollRunsTable from "./-components/PayrollRunsTable";
import PayslipsTable from "./-components/PayslipsTable";
import PayrollConfigSection from "./-components/PayrollConfigSection";
import NewPayrollRunModal from "./-components/NewPayrollRunModal";
import PayrollRunDetailModal from "./-components/PayrollRunDetailModal";
import MarkPayrollPaidModal from "./-components/MarkPayrollPaidModal";
import PayslipModal from "./-components/PayslipModal";
import type { PayrollRun, Payslip } from "./-components/types";
import {
  usePayrollRuns,
  useMyPayslips,
  useCreatePayrollRun,
  useCalculatePayrollRun,
  useSubmitPayrollRun,
  useApprovePayrollRun,
  useFinalizePayrollRun,
  useMarkPayrollRunPaid,
  useDownloadPayrollAudit,
  useDownloadMyPayslipPdf,
  toUiPayrollRun,
  toUiPayslip,
} from "@/api/payrollApi";
import { extract_message } from "@/helpers/auth";
import { Download, Play, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/payroll/")({
  component: RouteComponent,
});

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function RouteComponent() {
  const [newRunOpen, setNewRunOpen] = useState(false);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [markPaidRun, setMarkPaidRun] = useState<PayrollRun | null>(null);
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);

  const runsQuery = usePayrollRuns();
  const payslipsQuery = useMyPayslips();

  const createRunMutation = useCreatePayrollRun();
  const calculateRunMutation = useCalculatePayrollRun();
  const submitRunMutation = useSubmitPayrollRun();
  const approveRunMutation = useApprovePayrollRun();
  const finalizeRunMutation = useFinalizePayrollRun();
  const markPaidMutation = useMarkPayrollRunPaid();
  const downloadAuditMutation = useDownloadPayrollAudit();
  const downloadPayslipPdfMutation = useDownloadMyPayslipPdf();

  const [cancelledRuns, setCancelledRuns] = useState<Record<string, boolean>>(
    {},
  );
  const [holds, setHolds] = useState<Record<string, boolean>>({});

  const runs = useMemo<PayrollRun[]>(() => {
    const base = (runsQuery.data ?? []).map((r) => toUiPayrollRun(r));
    return base.map((r) =>
      cancelledRuns[r.id] ? { ...r, status: "Cancelled" } : r,
    );
  }, [runsQuery.data, cancelledRuns]);

  const payslips = useMemo<Payslip[]>(() => {
    const base = (payslipsQuery.data ?? []).map((p) => toUiPayslip(p));
    return base.map((p) =>
      p.id in holds ? { ...p, status: holds[p.id] ? "On hold" : "Ready" } : p,
    );
  }, [payslipsQuery.data, holds]);

  const handleNewRun = async (payload: {
    periodStart: string;
    periodEnd: string;
    payDate: string;
    payFrequency: "monthly" | "weekly";
  }) => {
    try {
      await toast.promise(createRunMutation.mutateAsync(payload), {
        loading: "Creating payroll run...",
        success: "Payroll run created",
        error: (error) => extract_message(error as never),
      });
      setNewRunOpen(false);
      return true;
    } catch {
      return false;
    }
  };

  const handleCalculateRun = async (id: string) => {
    try {
      await toast.promise(calculateRunMutation.mutateAsync({ id }), {
        loading: "Calculating payroll run...",
        success: "Payroll run calculated",
        error: (error) => extract_message(error as never),
      });
    } catch {
      // Handled by toast.promise
    }
  };

  const handleProcessRun = () => {
    const activeRun = runs.find((r) =>
      ["Draft", "Calculated"].includes(r.status),
    );
    if (!activeRun) {
      toast.info("No draft payroll run available to calculate.");
      return;
    }
    void handleCalculateRun(activeRun.id);
  };

  const handleSubmitRun = async (id: string) => {
    try {
      await toast.promise(submitRunMutation.mutateAsync({ id }), {
        loading: "Submitting payroll run...",
        success: "Payroll run submitted for approval",
        error: (error) => extract_message(error as never),
      });
    } catch {
      // Handled by toast.promise
    }
  };

  const handleApproveRun = async (id: string) => {
    try {
      await toast.promise(approveRunMutation.mutateAsync({ id }), {
        loading: "Approving payroll run...",
        success: "Payroll run approved by finance",
        error: (error) => extract_message(error as never),
      });
    } catch {
      // Handled by toast.promise
    }
  };

  const handleFinalizeRun = async (id: string) => {
    try {
      await toast.promise(finalizeRunMutation.mutateAsync({ id }), {
        loading: "Finalizing payroll run...",
        success: "Payroll run finalized and locked for payment",
        error: (error) => extract_message(error as never),
      });
    } catch {
      // Handled by toast.promise
    }
  };

  const handleConfirmMarkPaid = async (payload: {
    id: string;
    paymentReference: string;
    paidAt: string;
  }) => {
    try {
      await toast.promise(markPaidMutation.mutateAsync(payload), {
        loading: "Recording payment...",
        success: "Payroll marked as paid and disbursed",
        error: (error) => extract_message(error as never),
      });
      setMarkPaidRun(null);
    } catch {
      // Handled by toast.promise
    }
  };

  const handleCancelRun = (id: string) => {
    setCancelledRuns((prev) => ({ ...prev, [id]: true }));
    toast.info("Payroll run cancelled");
  };

  const handleDownloadAudit = async (id: string) => {
    try {
      const promise = downloadAuditMutation.mutateAsync({ id });
      toast.promise(promise, {
        loading: "Downloading payroll audit schedule...",
        success: "Payroll audit downloaded",
        error: (error) => extract_message(error as never),
      });
      const blob = await promise;
      if (blob instanceof Blob) {
        triggerBlobDownload(blob, `payroll-audit-${id}.csv`);
      }
    } catch {
      // Handled by toast.promise
    }
  };

  const handleExportSchedule = () => {
    const targetRun =
      selectedRun ?? runs.find((r) => r.status !== "Cancelled") ?? runs[0];
    if (!targetRun) {
      toast.info("No payroll run available to export.");
      return;
    }
    void handleDownloadAudit(targetRun.id);
  };

  const handleToggleHold = (id: string) => {
    const slip = payslips.find((p) => p.id === id);
    const wasHeld = holds[id] ?? slip?.status === "On hold";
    setHolds((prev) => ({ ...prev, [id]: !wasHeld }));
    toast.info(
      wasHeld
        ? `Payslip for ${slip?.employee} marked ready`
        : `Payslip for ${slip?.employee} placed on hold`,
    );
  };

  const handleDownloadPayslipPdf = async (payslip: Payslip) => {
    try {
      const promise = downloadPayslipPdfMutation.mutateAsync({
        itemId: payslip.id,
      });
      toast.promise(promise, {
        loading: "Downloading payslip PDF...",
        success: "Payslip PDF downloaded",
        error: (error) => extract_message(error as never),
      });
      const { blob, filename } = await promise;
      if (blob instanceof Blob) {
        triggerBlobDownload(blob, filename || `payslip-${payslip.id}.pdf`);
      }
    } catch {
      // Handled by toast.promise
    }
  };

  const isRunMutating =
    calculateRunMutation.isPending ||
    submitRunMutation.isPending ||
    approveRunMutation.isPending ||
    finalizeRunMutation.isPending ||
    markPaidMutation.isPending ||
    downloadAuditMutation.isPending;

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Payroll"
        description="Salary processing, statutory deductions, payslips and pay schedules."
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportSchedule}
            disabled={downloadAuditMutation.isPending}
            className="btn btn-sm btn-ghost border border-base-200 rounded-xl px-3 font-medium gap-1.5"
          >
            <Download className="size-4" />
            <span className="hidden sm:inline">Export schedule</span>
          </button>
          <button
            type="button"
            onClick={() => setNewRunOpen(true)}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 gap-1.5 shadow-sm shadow-primary/20"
          >
            <Plus className="size-4" />
            <span>New run</span>
          </button>
          <button
            type="button"
            onClick={handleProcessRun}
            disabled={calculateRunMutation.isPending}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-4 font-medium gap-1.5 shadow-sm shadow-primary/20"
          >
            <Play className="size-4" />
            <span>Process run</span>
          </button>
        </div>
      </PageHeader>

      {/* Top 4 KPI Stat Cards */}
      <PayrollStats runs={runs} payslips={payslips} />

      {/* Payroll Runs History / Management */}
      <PayrollRunsTable
        runs={runs}
        onCalculateRun={handleCalculateRun}
        onSubmitRun={handleSubmitRun}
        onApproveRun={handleApproveRun}
        onFinalizeRun={handleFinalizeRun}
        onMarkPaid={setMarkPaidRun}
        onCancelRun={handleCancelRun}
        onViewRun={setSelectedRun}
        onDownloadAudit={handleDownloadAudit}
      />

      {/* 2-Column Responsive Layout: Payslips Breakdown & Config Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <PayslipsTable
            payslips={payslips}
            onViewPayslip={setSelectedPayslip}
            onToggleHold={handleToggleHold}
          />
        </div>
        <div className="lg:col-span-1">
          <PayrollConfigSection />
        </div>
      </div>

      <NewPayrollRunModal
        isOpen={newRunOpen}
        onClose={() => setNewRunOpen(false)}
        isPending={createRunMutation.isPending}
        onSubmitRun={handleNewRun}
      />

      <PayrollRunDetailModal
        run={selectedRun}
        onClose={() => setSelectedRun(null)}
        onCalculateRun={handleCalculateRun}
        onSubmitRun={handleSubmitRun}
        onApproveRun={handleApproveRun}
        onFinalizeRun={handleFinalizeRun}
        onRequestMarkPaid={setMarkPaidRun}
        onDownloadAudit={handleDownloadAudit}
        isMutating={isRunMutating}
      />

      <MarkPayrollPaidModal
        run={markPaidRun}
        isPending={markPaidMutation.isPending}
        onClose={() => setMarkPaidRun(null)}
        onConfirm={handleConfirmMarkPaid}
      />

      <PayslipModal
        payslip={selectedPayslip}
        onClose={() => setSelectedPayslip(null)}
        onDownload={handleDownloadPayslipPdf}
        isDownloading={downloadPayslipPdfMutation.isPending}
      />
    </div>
  );
}
