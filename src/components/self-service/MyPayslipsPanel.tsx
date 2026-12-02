import type { MyPayrollOverview, PayrollCompensation } from "@/api/payrollApi";
import PayslipsTable from "@/routes/staff/self-service/-components/PayslipsTable";
import { formatCurrency } from "@/routes/staff/self-service/-components/selfServiceData";
import type { Payslip } from "@/routes/staff/self-service/-components/types";
import { formatFullDate } from "./selfServiceUtils";

interface MyPayslipsPanelProps {
  payslips: Payslip[];
  overview?: MyPayrollOverview | null;
  compensation?: PayrollCompensation | null;
  onOpenDetail: (payslip: Payslip) => void;
}

export default function MyPayslipsPanel({
  payslips,
  overview,
  compensation,
  onOpenDetail,
}: MyPayslipsPanelProps) {
  const latestNetPay = Number(
    overview?.latestNetPay ??
      overview?.latest?.netPay ??
      payslips[0]?.netPay ??
      0,
  );
  const lastPayDate =
    overview?.lastPayDate ??
    overview?.latest?.payDate ??
    overview?.latest?.periodEnd;
  const ytdNetPay = Number(overview?.ytdNetPay ?? overview?.ytd?.net ?? 0);
  const ytdGross = Number(overview?.ytdGross ?? overview?.ytd?.gross ?? 0);
  const runsCount = overview?.payslipCount ?? overview?.ytd?.runs;
  const payFrequency = overview?.payFrequency ?? compensation?.payFrequency;
  const frequencyLabel = payFrequency
    ? `${payFrequency.charAt(0).toUpperCase()}${payFrequency.slice(1).toLowerCase()} pay cycle`
    : "Current salary structure";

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
                ? `Effective ${formatFullDate(compensation.effectiveFrom)}`
                : frequencyLabel}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
            <div className="text-xs text-base-content/70">Latest Net Pay</div>
            <div className="text-lg font-bold text-primary mt-0.5">
              {formatCurrency(latestNetPay)}
            </div>
            <div className="text-[11px] text-base-content/70 mt-0.5">
              {lastPayDate
                ? `Last paid ${formatFullDate(lastPayDate)}`
                : "Most recent statement"}
            </div>
          </div>
          <div className="rounded-xl border border-base-200 bg-base-200/30 p-4">
            <div className="text-xs text-base-content/70">YTD Net Pay</div>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">
              {formatCurrency(ytdNetPay)}
            </div>
            <div className="text-[11px] text-base-content/70 mt-0.5">
              YTD Gross: {formatCurrency(ytdGross)}
              {typeof runsCount === "number" && runsCount > 0
                ? ` · ${runsCount} ${runsCount === 1 ? "run" : "runs"}`
                : ""}
            </div>
          </div>
        </div>
      )}

      <PayslipsTable payslips={payslips} onOpenDetail={onOpenDetail} />
    </div>
  );
}
