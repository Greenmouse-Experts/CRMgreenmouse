import PayslipsTable from "@/routes/staff/self-service/-components/PayslipsTable";
import { formatCurrency } from "@/routes/staff/self-service/-components/selfServiceData";
import type { Payslip } from "@/routes/staff/self-service/-components/types";

interface PayrollOverviewSummary {
  latestNetPay?: number | string | null;
  lastPayDate?: string | null;
  ytdNetPay?: number | string | null;
  ytdGross?: number | string | null;
}

interface PayrollCompensationSummary {
  basicSalary?: number | string | null;
  effectiveFrom?: string | null;
}

interface MyPayslipsPanelProps {
  payslips: Payslip[];
  overview?: PayrollOverviewSummary | null;
  compensation?: PayrollCompensationSummary | null;
  onOpenDetail: (payslip: Payslip) => void;
}

export default function MyPayslipsPanel({
  payslips,
  overview,
  compensation,
  onOpenDetail,
}: MyPayslipsPanelProps) {
  return (
    <div className="space-y-5">
      {(overview || compensation) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
            <div className="text-xs text-base-content/70">Basic Salary</div>
            <div className="text-lg font-bold text-base-content mt-0.5">
              {formatCurrency(Number(compensation?.basicSalary ?? 0))}
            </div>
            <div className="text-[11px] text-base-content/70 mt-0.5">
              {compensation?.effectiveFrom
                ? `Effective ${compensation.effectiveFrom}`
                : "Current salary structure"}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
            <div className="text-xs text-base-content/70">Latest Net Pay</div>
            <div className="text-lg font-bold text-primary mt-0.5">
              {formatCurrency(
                Number(overview?.latestNetPay ?? payslips[0]?.netPay ?? 0),
              )}
            </div>
            <div className="text-[11px] text-base-content/70 mt-0.5">
              {overview?.lastPayDate
                ? `Last paid ${overview.lastPayDate}`
                : "Most recent statement"}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
            <div className="text-xs text-base-content/70">YTD Net Pay</div>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">
              {formatCurrency(Number(overview?.ytdNetPay ?? 0))}
            </div>
            <div className="text-[11px] text-base-content/70 mt-0.5">
              YTD Gross: {formatCurrency(Number(overview?.ytdGross ?? 0))}
            </div>
          </div>
        </div>
      )}

      <PayslipsTable payslips={payslips} onOpenDetail={onOpenDetail} />
    </div>
  );
}
