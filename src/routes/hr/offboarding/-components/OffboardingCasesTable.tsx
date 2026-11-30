import { useState } from "react";
import CustomTable, { type columnType } from "@/components/tables/CustomTable";
import type { Actions } from "@/components/tables/pop-up";
import type { OffboardingCase, OffboardingStatus } from "./types";
import {
  useAcceptOffboardingCase,
  useApproveOffboardingSettlement,
  useCancelOffboardingCase,
  useSubmitOffboardingSettlement,
} from "@/api/offboardingApi";
import OffboardingCaseActionModal, {
  type OffboardingCaseActionType,
} from "./OffboardingCaseActionModal";
import SettlementModal from "./SettlementModal";
import { extract_message } from "@/helpers/errors";
import { Search } from "lucide-react";
import { toast } from "sonner";

interface OffboardingCasesTableProps {
  cases: OffboardingCase[];
  activeCaseId: string;
  onSelectCase: (caseItem: OffboardingCase) => void;
}

const TABS: (OffboardingStatus | "All")[] = [
  "All",
  "Notice period",
  "Clearance in progress",
  "Settlement ready",
  "Completed",
  "Cancelled",
];

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export default function OffboardingCasesTable({
  cases,
  activeCaseId,
  onSelectCase,
}: OffboardingCasesTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTab, setSelectedTab] = useState<OffboardingStatus | "All">(
    "All",
  );
  const [pendingAction, setPendingAction] = useState<{
    type: OffboardingCaseActionType;
    target: OffboardingCase;
  } | null>(null);
  const [settlementCase, setSettlementCase] = useState<OffboardingCase | null>(
    null,
  );

  const acceptCase = useAcceptOffboardingCase();
  const cancelCase = useCancelOffboardingCase();
  const submitSettlement = useSubmitOffboardingSettlement();
  const approveSettlement = useApproveOffboardingSettlement();

  const filteredCases = cases.filter((c) => {
    if (selectedTab !== "All" && c.status !== selectedTab) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        c.employee.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.separationType.toLowerCase().includes(q) ||
        c.currentStep.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: OffboardingStatus) => {
    switch (status) {
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5  font-semibold text-emerald-700 border border-emerald-200">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Completed
          </span>
        );
      case "Cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700 border border-slate-200">
            <span className="size-1.5 rounded-full bg-slate-500" />
            Cancelled
          </span>
        );
      case "Notice period":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5  font-semibold text-amber-700 border border-amber-200">
            <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
            Notice period
          </span>
        );
      case "Settlement ready":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 border border-indigo-200">
            <span className="size-1.5 rounded-full bg-indigo-500" />
            Settlement ready
          </span>
        );
      case "Clearance in progress":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5  font-semibold text-blue-700 border border-blue-200">
            <span className="size-1.5 rounded-full bg-blue-500" />
            Clearance in progress
          </span>
        );
    }
  };

  const columns: columnType<OffboardingCase>[] = [
    {
      key: "employee",
      label: "Employee",
      render: (_: string, row: OffboardingCase) => {
        const isActive = row.id === activeCaseId;
        return (
          <div className="flex items-center gap-2.5">
            <div
              className={`size-8 rounded-full font-bold flex items-center justify-center text-sm ${
                isActive
                  ? "bg-primary text-white"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {getInitials(row.employee)}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold  text-base-content">
                  {row.employee}
                </span>
                {isActive && (
                  <span className="badge badge-sm badge-primary text-sm font-bold">
                    Active
                  </span>
                )}
              </div>
              <div className="text-sm text-base-content/80">
                {row.role} · {row.department}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "separationType",
      label: "Separation Type",
      render: (type: string) => (
        <span className="badge badge-sm badge-ghost  font-medium">{type}</span>
      ),
    },
    {
      key: "lastWorkingDay",
      label: "Last Working Day",
      render: (date: string) => {
        const parsed = date ? new Date(date) : null;
        const formatted =
          parsed && !Number.isNaN(parsed.getTime())
            ? parsed.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "—";
        return (
          <span className=" font-medium text-base-content">{formatted}</span>
        );
      },
    },
    {
      key: "currentStep",
      label: "Current Milestone",
      render: (step: string) => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-base-200/80 text-base-content  font-medium border border-base-300">
          {step}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (status: OffboardingStatus, row: OffboardingCase) => (
        <div className="flex flex-col items-start gap-1">
          {getStatusBadge(status)}
          {row.settlementStatus && (
            <span className="text-xs text-base-content/70 capitalize">
              Settlement: {row.settlementStatus}
            </span>
          )}
        </div>
      ),
    },
  ];

  const handleConfirmAction = async (noteOrReason?: string) => {
    if (!pendingAction) return;
    const { type, target } = pendingAction;
    if (!target.id) {
      toast.error("Cannot proceed: case ID is missing");
      return;
    }

    try {
      if (type === "accept") {
        await acceptCase.mutateAsync({
          id: target.id,
          ...(noteOrReason ? { notes: noteOrReason } : {}),
        });
        toast.success(`Accepted offboarding notice for ${target.employee}`);
      } else if (type === "approve_settlement") {
        await approveSettlement.mutateAsync({
          caseId: target.id,
          ...(noteOrReason ? { notes: noteOrReason } : {}),
        });
        toast.success(`Final settlement approved for ${target.employee}`);
      } else {
        await cancelCase.mutateAsync({
          id: target.id,
          reason: noteOrReason || "Cancelled by HR",
        });
        toast.info(`Offboarding cancelled for ${target.employee}`);
      }
      setPendingAction(null);
    } catch (error) {
      toast.error(extract_message(error));
    }
  };

  const actions: Actions<OffboardingCase>[] = [
    {
      key: "select_active",
      label: "View Clearance Checklist",
      action: (item) => {
        onSelectCase(item);
        toast.info(`Switched active view to ${item.employee}`);
      },
    },
    {
      key: "accept_case",
      label: "Accept Notice",
      disabled: (item) => !item.id || item.status !== "Notice period",
      action: (item) => {
        if (!item.id) {
          toast.error("Cannot accept: case ID is missing");
          return;
        }
        setPendingAction({ type: "accept", target: item });
      },
    },
    {
      key: "prepare_settlement",
      label: "Prepare Settlement",
      disabled: (item) =>
        !item.id ||
        item.status === "Notice period" ||
        item.status === "Completed" ||
        item.status === "Cancelled" ||
        item.settlementStatus === "submitted" ||
        item.settlementStatus === "approved",
      render: (item) =>
        item.settlement || item.settlementStatus
          ? "Edit Settlement"
          : "Prepare Settlement",
      action: (item) => {
        if (!item.id) {
          toast.error("Cannot prepare settlement: case ID is missing");
          return;
        }
        setSettlementCase(item);
      },
    },
    {
      key: "submit_settlement",
      label: "Submit Settlement",
      disabled: (item) =>
        !item.id ||
        item.status === "Notice period" ||
        item.status === "Completed" ||
        item.status === "Cancelled" ||
        item.settlementStatus === "submitted" ||
        item.settlementStatus === "approved",
      action: async (item) => {
        if (!item.id) {
          toast.error("Cannot submit settlement: case ID is missing");
          return;
        }
        try {
          await submitSettlement.mutateAsync(item.id);
          toast.success(`Final settlement submitted for ${item.employee}`);
        } catch (error) {
          toast.error(extract_message(error));
        }
      },
    },
    {
      key: "approve_settlement",
      label: "Approve Settlement",
      disabled: (item) =>
        !item.id ||
        item.status === "Notice period" ||
        item.status === "Completed" ||
        item.status === "Cancelled" ||
        item.settlementStatus === "approved" ||
        (item.settlementStatus !== "submitted" &&
          item.status !== "Settlement ready"),
      action: (item) => {
        if (!item.id) {
          toast.error("Cannot approve settlement: case ID is missing");
          return;
        }
        setPendingAction({ type: "approve_settlement", target: item });
      },
    },
    {
      key: "cancel_case",
      label: "Cancel Offboarding",
      disabled: (item) =>
        !item.id || item.status === "Completed" || item.status === "Cancelled",
      render: () => (
        <span className="text-error font-medium">Cancel Offboarding</span>
      ),
      action: (item) => {
        if (!item.id) {
          toast.error("Cannot cancel: case ID is missing");
          return;
        }
        setPendingAction({ type: "cancel", target: item });
      },
    },
  ];

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-base-content">
              All Offboarding Records
            </h2>
            <span className="badge badge-sm badge-ghost  font-semibold">
              {filteredCases.length}
            </span>
          </div>
          <p className=" text-base-content/80 mt-0.5">
            Archival records and status tracking for all exiting and departed
            staff.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/80" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search employee, department..."
            className="input input-sm input-bordered w-full pl-9  rounded-xl bg-base-200/80"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-base-200 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSelectedTab(tab)}
            className={`px-3 py-1  font-semibold rounded-lg transition-all ${
              selectedTab === tab
                ? "bg-primary text-white shadow-2xs"
                : "text-base-content/80 hover:bg-base-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* CustomTable */}
      <div className="overflow-hidden rounded-xl border border-base-200">
        <CustomTable
          ring={false}
          data={filteredCases}
          columns={columns}
          actions={actions}
          onRowClick={(item) => onSelectCase(item)}
        />
      </div>

      <OffboardingCaseActionModal
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        action={pendingAction?.type ?? null}
        targetCase={pendingAction?.target ?? null}
        onConfirm={handleConfirmAction}
        isPending={
          acceptCase.isPending ||
          cancelCase.isPending ||
          approveSettlement.isPending
        }
      />

      <SettlementModal
        isOpen={Boolean(settlementCase)}
        onClose={() => setSettlementCase(null)}
        targetCase={settlementCase}
      />
    </div>
  );
}
