import { useState } from "react";
import { BriefcaseBusiness, Edit3, Info, Plus, Settings2 } from "lucide-react";
import {
  useCreateStatutoryRule,
  usePayrollSettings,
  useStatutoryRules,
  useUpdatePayrollSettings,
  useUpdateStatutoryRule,
  type StatutoryRule,
} from "@/api/payrollApi";
import { extract_message } from "@/helpers/auth";
import { toast } from "sonner";
import PayrollSettingsModal from "./PayrollSettingsModal";
import StatutoryRuleModal from "./StatutoryRuleModal";
import EmployeeCompensationModal from "./EmployeeCompensationModal";

export default function PayrollConfigSection() {
  const settingsQuery = usePayrollSettings();
  const rulesQuery = useStatutoryRules();
  const updateSettingsMutation = useUpdatePayrollSettings();
  const createRuleMutation = useCreateStatutoryRule();
  const updateRuleMutation = useUpdateStatutoryRule();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<StatutoryRule | null>(null);
  const [compensationOpen, setCompensationOpen] = useState(false);

  const settings = settingsQuery.data;
  const rules = rulesQuery.data ?? [];

  const handleSaveSettings = async (payload: {
    jurisdiction: string;
    currency: string;
    payFrequency: string;
  }) => {
    try {
      await toast.promise(updateSettingsMutation.mutateAsync(payload), {
        loading: "Saving payroll settings...",
        success: "Payroll settings updated",
        error: (err) => extract_message(err as never),
      });
      setSettingsOpen(false);
    } catch {
      // Handled by toast.promise
    }
  };

  const handleSaveRule = async (payload: {
    id?: string;
    name: string;
    calculationType: string;
    basis: string;
    rate: string;
    fixedAmount: number;
    isActive: boolean;
  }) => {
    try {
      if (payload.id) {
        const { id, ...rest } = payload;
        await toast.promise(updateRuleMutation.mutateAsync({ id, ...rest }), {
          loading: "Updating statutory rule...",
          success: "Statutory rule updated",
          error: (err) => extract_message(err as never),
        });
      } else {
        const { id: _ignored, ...rest } = payload;
        await toast.promise(createRuleMutation.mutateAsync(rest), {
          loading: "Creating statutory rule...",
          success: "Statutory rule created",
          error: (err) => extract_message(err as never),
        });
      }
      setRuleModalOpen(false);
      setEditingRule(null);
    } catch {
      // Handled by toast.promise
    }
  };

  const handleToggleRuleActive = async (rule: StatutoryRule) => {
    try {
      await toast.promise(
        updateRuleMutation.mutateAsync({
          id: rule.id,
          name: rule.name,
          calculationType: rule.calculationType,
          basis: rule.basis,
          rate: rule.rate,
          fixedAmount: rule.fixedAmount,
          isActive: !(rule.isActive ?? true),
        }),
        {
          loading: "Updating rule status...",
          success: rule.isActive ? "Rule paused" : "Rule activated",
          error: (err) => extract_message(err as never),
        },
      );
    } catch {
      // Handled by toast.promise
    }
  };

  return (
    <div className="card bg-base-100 border border-base-200 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-base-content">
              Deduction &amp; earning rules
            </h2>
            <span className="badge badge-sm badge-ghost font-semibold">
              {rules.length}
            </span>
          </div>
          <p className="text-base-content/80 mt-0.5 text-sm">
            Statutory and company rules applied during payroll calculation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingRule(null);
            setRuleModalOpen(true);
          }}
          className="btn btn-xs bg-primary text-white hover:bg-primary/90 border-0 rounded-lg gap-1 shrink-0"
        >
          <Plus className="size-3.5" />
          <span>Add rule</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {rules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-base-300 p-4 text-center text-xs text-base-content/75">
            No statutory rules configured on the server yet. Click{" "}
            <span className="font-semibold text-base-content">Add rule</span> to
            create one.
          </div>
        ) : (
          rules.map((rule) => {
            const active = rule.isActive ?? true;
            const rateLabel =
              rule.calculationType === "fixed"
                ? `${settings?.currency ?? "NGN"} ${rule.fixedAmount ?? 0}`
                : `${rule.rate ?? 0}%`;

            return (
              <div
                key={rule.id}
                className="flex items-start justify-between gap-3 p-3 rounded-xl border border-base-200 bg-base-200/30 hover:bg-base-200/60 transition-all"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-base-content text-sm">
                      {rule.name ?? "Unnamed rule"}
                    </span>
                    <span className="rounded-full border border-base-300 bg-base-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-base-content/80">
                      {rule.basis ?? "basic"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleRuleActive(rule)}
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold border cursor-pointer ${
                        active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {active ? "Active" : "Paused"}
                    </button>
                  </div>
                  <p className="text-[11px] text-base-content/75 capitalize">
                    {rule.calculationType ?? "percentage"} calculation on{" "}
                    {rule.basis ?? "basic"}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-semibold text-primary">
                    {rateLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRule(rule);
                      setRuleModalOpen(true);
                    }}
                    className="btn btn-xs btn-ghost btn-square"
                    title="Edit rule"
                    aria-label={`Edit ${rule.name ?? "rule"}`}
                  >
                    <Edit3 className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-2.5 rounded-xl border border-base-200 bg-base-200/30 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-base-content text-sm">
            <Settings2 className="size-4 text-base-content/80" />
            <span>Payroll settings</span>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="btn btn-xs btn-ghost text-primary gap-1"
          >
            <Edit3 className="size-3" />
            <span>Edit</span>
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-[11px] text-base-content/80">
          <div>
            <dt className="text-base-content/70">Frequency</dt>
            <dd className="font-semibold text-base-content capitalize">
              {String(settings?.payFrequency ?? "monthly").replace("_", "-")}
            </dd>
          </div>
          <div>
            <dt className="text-base-content/70">Jurisdiction</dt>
            <dd className="font-semibold text-base-content">
              {settings?.jurisdiction ?? "NG"}
            </dd>
          </div>
          <div>
            <dt className="text-base-content/70">Currency</dt>
            <dd className="font-semibold text-base-content">
              {settings?.currency ?? "NGN"}
            </dd>
          </div>
          <div>
            <dt className="text-base-content/70">Active rules</dt>
            <dd className="font-semibold text-base-content">
              {rules.filter((r) => r.isActive ?? true).length} / {rules.length}
            </dd>
          </div>
        </dl>
      </div>

      <button
        type="button"
        onClick={() => setCompensationOpen(true)}
        className="btn btn-sm btn-outline w-full rounded-xl gap-2"
      >
        <BriefcaseBusiness className="size-4" />
        <span>Manage employee compensations</span>
      </button>

      <div className="flex items-center gap-2 p-3 rounded-xl bg-info/5 border border-info/20 text-xs text-base-content/80">
        <Info className="size-4 text-info shrink-0" />
        <span>
          Statutory remittances (PAYE, pension, NHF) are exported with each
          payroll run audit schedule.
        </span>
      </div>

      <PayrollSettingsModal
        isOpen={settingsOpen}
        settings={settings}
        isPending={updateSettingsMutation.isPending}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      <StatutoryRuleModal
        isOpen={ruleModalOpen}
        rule={editingRule}
        isPending={createRuleMutation.isPending || updateRuleMutation.isPending}
        onClose={() => {
          setRuleModalOpen(false);
          setEditingRule(null);
        }}
        onSave={handleSaveRule}
      />

      <EmployeeCompensationModal
        isOpen={compensationOpen}
        onClose={() => setCompensationOpen(false)}
      />
    </div>
  );
}
