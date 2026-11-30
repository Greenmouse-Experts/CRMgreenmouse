import { useState } from "react";
import {
  Calculator,
  Check,
  Download,
  Eye,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import CustomTable, { type columnType } from "@/components/tables/CustomTable";
import type { Actions } from "@/components/tables/pop-up";
import { formatCurrency } from "./payrollData";
import type { PayrollRun, PayrollRunStatus } from "./types";

interface PayrollRunsTableProps {
  runs: PayrollRun[];
  onCalculateRun: (id: string) => void;
  onSubmitRun: (id: string) => void;
  onApproveRun: (id: string) => void;
  onFinalizeRun: (id: string) => void;
  onMarkPaid: (run: PayrollRun) => void;
  onCancelRun: (id: string) => void;
  onViewRun: (run: PayrollRun) => void;
  onDownloadAudit: (id: string) => void;
}

const TABS = [
  "All",
  "Draft",
  "Calculated",
  "Pending",
  "Approved",
  "Finalized",
  "Paid",
] as const;

function getStatusBadge(status: PayrollRunStatus) {
  switch (status) {
    case "Paid":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Paid
        </span>
      );
    case "Finalized":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 border border-indigo-200">
          <span className="size-1.5 rounded-full bg-indigo-500" />
          Finalized
        </span>
      );
    case "Approved":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-700 border border-teal-200">
          <span className="size-1.5 rounded-full bg-teal-500" />
          Approved
        </span>
      );
    case "Calculated":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-700 border border-sky-200">
          <span className="size-1.5 rounded-full bg-sky-500" />
          Calculated
        </span>
      );
    case "Cancelled":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600 border border-slate-200">
          Cancelled
        </span>
      );
    case "Draft":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-base-200 px-2.5 py-0.5 font-semibold text-base-content/80 border border-base-300">
          Draft
        </span>
      );
    case "Pending Approval":
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700 border border-amber-200">
          <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
          Pending approval
        </span>
      );
  }
}

export default function PayrollRunsTable({
  runs,
  onCalculateRun,
  onSubmitRun,
  onApproveRun,
  onFinalizeRun,
  onMarkPaid,
  onCancelRun,
  onViewRun,
  onDownloadAudit,
}: PayrollRunsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<(typeof TABS)[number]>("All");

  const filteredRuns = runs.filter((run) => {
    if (statusFilter === "Pending") {
      if (run.status !== "Pending Approval") return false;
    } else if (statusFilter !== "All" && run.status !== statusFilter) {
      return false;
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        run.id.toLowerCase().includes(q) ||
        run.period.toLowerCase().includes(q) ||
        (run.preparedBy ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const columns: columnType<PayrollRun>[] = [
    {
      key: "id",
      label: "Run",
      render: (value) => (
        <span className="font-mono font-medium text-base-content/80">
          {value}
        </span>
      ),
    },
    {
      key: "period",
      label: "Period",
      render: (_value, run) => (
        <div>
          <div className="font-semibold text-base-content">{run.period}</div>
          <div className="text-[11px] text-base-content/80">
            {run.cycle} · {run.preparedBy || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "payDate",
      label: "Pay date",
      render: (value) => (
        <span className="text-base-content/80">{value || "—"}</span>
      ),
    },
    {
      key: "employees",
      label: "Staff",
      render: (value) => (
        <span className="text-base-content/80">{value ?? 0}</span>
      ),
    },
    {
      key: "gross",
      label: "Gross",
      render: (value) => (
        <span className="font-medium text-base-content">
          {formatCurrency(Number(value) || 0)}
        </span>
      ),
    },
    {
      key: "net",
      label: "Net",
      render: (value) => (
        <span className="font-semibold text-base-content">
          {formatCurrency(Number(value) || 0)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (value) => getStatusBadge(value as PayrollRunStatus),
    },
  ];

  // Each action is shown only for the statuses where it applies; `disabled`
  // makes PopUp skip the item entirely.
  const actions: Actions<PayrollRun>[] = [
    {
      key: "calculate",
      label: "Calculate",
      render: () => (
        <span className="flex items-center gap-1.5">
          <Calculator className="size-3.5" /> Calculate
        </span>
      ),
      disabled: (run) => run.status !== "Draft",
      action: (run) => onCalculateRun(run.id),
    },
    {
      key: "submit",
      label: "Submit for approval",
      render: () => (
        <span className="flex items-center gap-1.5">
          <Send className="size-3.5" /> Submit for approval
        </span>
      ),
      disabled: (run) => run.status !== "Draft" && run.status !== "Calculated",
      action: (run) => onSubmitRun(run.id),
    },
    {
      key: "approve",
      label: "Approve",
      render: () => (
        <span className="flex items-center gap-1.5 text-emerald-600">
          <Check className="size-3.5" /> Approve
        </span>
      ),
      disabled: (run) => run.status !== "Pending Approval",
      action: (run) => onApproveRun(run.id),
    },
    {
      key: "finalize",
      label: "Finalize",
      render: () => (
        <span className="flex items-center gap-1.5 text-indigo-600">
          <ShieldCheck className="size-3.5" /> Finalize
        </span>
      ),
      disabled: (run) => run.status !== "Approved",
      action: (run) => onFinalizeRun(run.id),
    },
    {
      key: "mark-paid",
      label: "Mark paid",
      render: () => (
        <span className="flex items-center gap-1.5 text-emerald-600">
          <Wallet className="size-3.5" /> Mark paid
        </span>
      ),
      disabled: (run) => run.status !== "Finalized",
      action: (run) => onMarkPaid(run),
    },
    {
      key: "cancel",
      label: "Cancel run",
      render: () => (
        <span className="flex items-center gap-1.5 text-error">
          <X className="size-3.5" /> Cancel run
        </span>
      ),
      disabled: (run) => run.status !== "Pending Approval",
      action: (run) => onCancelRun(run.id),
    },
    {
      key: "details",
      label: "View details",
      render: () => (
        <span className="flex items-center gap-1.5">
          <Eye className="size-3.5" /> View details
        </span>
      ),
      action: (run) => onViewRun(run),
    },
    {
      key: "audit",
      label: "Download audit",
      render: () => (
        <span className="flex items-center gap-1.5">
          <Download className="size-3.5" /> Download audit
        </span>
      ),
      disabled: (run) => run.status === "Cancelled",
      action: (run) => onDownloadAudit(run.id),
    },
  ];

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-base-content">
              Payroll runs
            </h2>
            <span className="badge badge-sm badge-ghost font-semibold">
              {filteredRuns.length}
            </span>
          </div>
          <p className="text-base-content/80 mt-0.5">
            Calculate, submit, approve, finalize, and settle each pay period.
          </p>
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/80" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search run, period, preparer..."
            className="input input-sm input-bordered w-full pl-9 rounded-xl bg-base-200/80"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-base-200 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1 font-semibold rounded-lg transition-all ${
              statusFilter === tab
                ? "bg-primary text-white shadow-2xs"
                : "text-base-content/80 hover:bg-base-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filteredRuns.length === 0 ? (
        <div className="py-8 text-center text-base-content/80 italic">
          No payroll runs match this filter.
        </div>
      ) : (
        <CustomTable
          ring={false}
          data={filteredRuns}
          columns={columns}
          actions={actions}
          onRowClick={(run: PayrollRun) => onViewRun(run)}
        />
      )}
    </div>
  );
}
