import { useMemo } from "react";
import {
  ArrowRight,
  Banknote,
  Building2,
  CalendarClock,
  MapPin,
  Users,
} from "lucide-react";
import type { PublicCompany, PublicVacancy } from "@/api/publicCareersApi";
import {
  daysUntil,
  employmentTypeLabel,
  formatDate,
  formatSalaryRange,
  sanitizeJobDescription,
  vacancyDepartment,
  vacancyLocation,
  vacancyTitle,
} from "./careersUtils";

interface VacancyDetailContentProps {
  vacancy: PublicVacancy;
  company: PublicCompany | null;
  loading?: boolean;
  onApply: () => void;
}

export default function VacancyDetailContent({
  vacancy,
  company,
  loading,
  onApply,
}: VacancyDetailContentProps) {
  const safeDescription = useMemo(
    () => sanitizeJobDescription(vacancy.jobDescription || ""),
    [vacancy.jobDescription],
  );
  const salary = formatSalaryRange(vacancy);
  const closingDate = formatDate(vacancy.closingDate);
  const remainingDays = daysUntil(vacancy.closingDate);
  const canApply =
    Boolean(vacancy.id) && (remainingDays === null || remainingDays >= 0);
  const companyName = company?.name || vacancy.companyName || "Our team";

  return (
    <div className="space-y-6">
      <div className="card bg-base-200/60">
        <div className="card-body gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                {vacancyDepartment(vacancy)}
              </p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight">
                {vacancyTitle(vacancy)}
              </h3>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-base-content/60">
                <Building2 className="size-4" />
                {companyName}
              </p>
            </div>
            <span className="badge badge-primary badge-outline gap-1.5 py-3">
              <Users className="size-3.5" />
              {vacancy.openings ?? 1} opening
              {(vacancy.openings ?? 1) > 1 ? "s" : ""}
            </span>
          </div>

          <div className="grid gap-3 text-sm text-base-content/70 sm:grid-cols-2">
            <p className="inline-flex items-center gap-2">
              <MapPin className="size-4 text-base-content/40" />
              {vacancyLocation(vacancy)}
            </p>
            <p className="inline-flex items-center gap-2">
              <CalendarClock className="size-4 text-base-content/40" />
              {employmentTypeLabel(vacancy)}
            </p>
            {salary && (
              <p className="inline-flex items-center gap-2">
                <Banknote className="size-4 text-base-content/40" />
                {salary}
              </p>
            )}
            {closingDate && (
              <p className="inline-flex items-center gap-2">
                <CalendarClock className="size-4 text-base-content/40" />
                Apply by {closingDate}
              </p>
            )}
          </div>
        </div>
      </div>

      {loading && (
        <div className="space-y-2" aria-label="Loading job details">
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-11/12" />
          <div className="skeleton h-4 w-9/12" />
        </div>
      )}

      {safeDescription ? (
        <div
          className="max-w-none space-y-3 text-sm leading-relaxed text-base-content/70 [&_blockquote]:border-l-4 [&_blockquote]:border-base-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-base-content [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-base-content [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-base-content [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:text-base-content [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_strong]:font-semibold [&_strong]:text-base-content [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: safeDescription }}
        />
      ) : (
        !loading && (
          <p className="text-sm leading-relaxed text-base-content/60">
            The full job description will be shared during the hiring process.
            Apply below and the team will follow up with the next steps.
          </p>
        )
      )}

      {remainingDays !== null && remainingDays >= 0 && remainingDays <= 7 && (
        <div className="alert alert-warning text-sm">
          <CalendarClock className="size-4" />
          <span>
            Applications close in{" "}
            {remainingDays === 0
              ? "less than a day"
              : `${remainingDays} day${remainingDays === 1 ? "" : "s"}`}
            .
          </span>
        </div>
      )}

      <div className="divider my-0" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-base-content/50">
          {canApply
            ? "Ready to apply? Share a few details and a link to your resume."
            : "Applications for this role are currently closed."}
        </p>
        {canApply && (
          <button
            type="button"
            onClick={onApply}
            className="btn btn-primary shrink-0"
          >
            Apply for this role
            <ArrowRight className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
