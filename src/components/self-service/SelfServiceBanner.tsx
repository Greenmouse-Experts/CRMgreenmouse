interface SelfServiceBannerProps {
  firstName: string;
  availableLeaveDays: number;
  nextPayday: string;
}

export default function SelfServiceBanner({
  firstName,
  availableLeaveDays,
  nextPayday,
}: SelfServiceBannerProps) {
  return (
    <div className="rounded-2xl bg-[#0e241f] px-6 py-7 sm:px-8 sm:py-8 text-white shadow-sm">
      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4a359]">
        SELF-SERVICE
      </div>
      <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
        Hi {firstName} <span aria-hidden="true">👋</span>
      </h1>
      <p className="mt-1.5 text-sm text-white/75">
        {availableLeaveDays} leave days available · next payday {nextPayday}
      </p>
    </div>
  );
}
