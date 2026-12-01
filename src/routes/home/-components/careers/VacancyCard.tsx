import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  MapPin,
} from "lucide-react";
import type { PublicVacancy } from "@/api/publicCareersApi";
import {
  employmentTypeLabel,
  formatSalaryRange,
  vacancyDepartment,
  vacancyLocation,
  vacancyPostedDate,
  vacancyTitle,
} from "./careersUtils";

interface VacancyCardProps {
  vacancy: PublicVacancy;
  companySlug: string;
}

export default function VacancyCard({
  vacancy,
  companySlug,
}: VacancyCardProps) {
  const salary = formatSalaryRange(vacancy);
  const posted = vacancyPostedDate(vacancy);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#cfcdfb] hover:shadow-xl hover:shadow-[#5958ed]/10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5958ed]">
            {vacancyDepartment(vacancy)}
          </p>
          <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">
            {vacancyTitle(vacancy)}
          </h3>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f1f0fe] text-[#5958ed]">
          <BriefcaseBusiness className="size-5" />
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-4 text-slate-400" />
          {vacancyLocation(vacancy)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-4 text-slate-400" />
          {employmentTypeLabel(vacancy)}
        </span>
      </div>

      {salary && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
          <Banknote className="size-4 text-slate-400" />
          {salary}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-4 pt-6">
        <span className="text-xs text-slate-400">
          {posted || "Open until filled"}
        </span>
        {vacancy.id ? (
          <Link
            to="/home/careers/$slug/jobs/$id"
            params={{ slug: companySlug, id: vacancy.id }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors group-hover:border-[#5958ed] group-hover:bg-[#5958ed] group-hover:text-white"
          >
            View role
            <ArrowUpRight className="size-3.5" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-400">
            View role
            <ArrowUpRight className="size-3.5" />
          </span>
        )}
      </div>
    </article>
  );
}
