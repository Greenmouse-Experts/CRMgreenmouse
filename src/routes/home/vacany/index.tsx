import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Globe2,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import HomeNav from "../-components/HomeNav";
import LandingFooter from "../-components/LandingFooter";
import {
  getHttpStatus,
  usePublicVacancies,
} from "@/api/publicCareersApi";
import VacancyCard from "../-components/careers/VacancyCard";
import {
  DEFAULT_COMPANY_SLUG,
  employmentTypeLabel,
  uniqueValues,
  vacancyDepartment,
  vacancyLocation,
  vacancyTitle,
} from "../-components/careers/careersUtils";

export const Route = createFileRoute("/home/vacany/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { company?: string } => ({
    company: typeof search.company === "string" ? search.company : undefined,
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { company } = Route.useSearch();
  const companySlug = (company?.trim() || DEFAULT_COMPANY_SLUG).trim();

  const { data, isLoading, isError, error, refetch, isFetching } =
    usePublicVacancies(companySlug);
  const vacancies = useMemo(() => data?.vacancies ?? [], [data]);
  const companyInfo = data?.company ?? null;

  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [employmentType, setEmploymentType] = useState("all");
  const [location, setLocation] = useState("all");

  const departments = useMemo(
    () => uniqueValues(vacancies.map((vacancy) => vacancyDepartment(vacancy))),
    [vacancies],
  );
  const employmentTypes = useMemo(
    () =>
      uniqueValues(
        vacancies.map(
          (vacancy) =>
            vacancy.employmentType || employmentTypeLabel(vacancy),
        ),
      ),
    [vacancies],
  );
  const locations = useMemo(
    () =>
      uniqueValues(
        vacancies
          .map((vacancy) => vacancyLocation(vacancy))
          .filter((value) => value !== "Location not specified"),
      ),
    [vacancies],
  );

  const filteredVacancies = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return vacancies
      .filter((vacancy) => {
        if (department !== "all" && vacancyDepartment(vacancy) !== department) {
          return false;
        }
        if (
          employmentType !== "all" &&
          (vacancy.employmentType || employmentTypeLabel(vacancy)) !==
            employmentType
        ) {
          return false;
        }
        if (location !== "all" && vacancyLocation(vacancy) !== location) {
          return false;
        }
        if (!needle) return true;
        return [
          vacancyTitle(vacancy),
          vacancyDepartment(vacancy),
          vacancyLocation(vacancy),
          vacancy.employmentType,
          vacancy.jobDescription,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle));
      })
      .sort((a, b) => {
        const aDate = new Date(a.publishedAt || a.createdAt || 0).getTime();
        const bDate = new Date(b.publishedAt || b.createdAt || 0).getTime();
        return bDate - aDate;
      });
  }, [vacancies, query, department, employmentType, location]);

  const totalOpenings = vacancies.reduce(
    (total, vacancy) => total + (vacancy.openings ?? 1),
    0,
  );
  const companyName = companyInfo?.name || "KINOVIA";
  const hasFilters =
    Boolean(query.trim()) ||
    department !== "all" ||
    employmentType !== "all" ||
    location !== "all";
  const careersPageMissing = getHttpStatus(error) === 404;

  const clearFilters = () => {
    setQuery("");
    setDepartment("all");
    setEmploymentType("all");
    setLocation("all");
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-[#5958ed]/20 selection:text-[#5958ed]">
      <HomeNav />

      <main>
        <section className="relative overflow-hidden border-b border-[#e8e7fa] bg-gradient-to-b from-[#f7f7ff] via-[#fbfbff] to-white">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#5958ed]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/4 size-80 rounded-full bg-[#a9a6f5]/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-14 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#dedcfb] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5958ed] shadow-sm">
                <Sparkles className="size-3.5" />
                Careers at {companyName}
              </span>

              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[56px]">
                Do work that moves
                <br />
                the business{" "}
                <span className="text-[#5958ed]">forward.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600">
                Join a team that cares about clear thinking, thoughtful craft,
                and building tools people rely on every day. Explore our open
                roles and find where you fit.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#open-roles"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5958ed] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#5958ed]/25 transition-all hover:bg-[#4b4ad4]"
                >
                  View open roles
                  <ArrowRight className="size-4" />
                </a>
                <Link
                  to="/home/contact-us"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-[#cfcdfb] hover:text-[#5958ed]"
                >
                  Talk to us
                </Link>
              </div>
            </div>

            <div className="mt-10 grid max-w-2xl gap-3 sm:grid-cols-3">
              <Stat
                icon={<BriefcaseBusiness className="size-5" />}
                value={isLoading ? "—" : vacancies.length}
                label="Open roles"
              />
              <Stat
                icon={<Users className="size-5" />}
                value={isLoading ? "—" : totalOpenings}
                label="Openings"
              />
              <Stat
                icon={<MapPin className="size-5" />}
                value={isLoading ? "—" : locations.length || "—"}
                label="Locations"
              />
            </div>
          </div>
        </section>

        <section
          id="open-roles"
          className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
        >
          <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-3">
                  {companyInfo?.logo ? (
                    <img
                      src={companyInfo.logo}
                      alt={companyName}
                      className="size-11 rounded-xl border border-slate-100 object-cover"
                    />
                  ) : (
                    <span className="grid size-11 place-items-center rounded-xl bg-[#f1f0fe] text-[#5958ed]">
                      <Building2 className="size-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {companyName}
                    </p>
                    <p className="text-xs text-slate-500">Careers</p>
                  </div>
                </div>

                {companyInfo?.description && (
                  <p className="mt-4 text-sm leading-relaxed text-slate-500">
                    {companyInfo.description}
                  </p>
                )}

                {companyInfo?.website && (
                  <a
                    href={companyInfo.website}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5958ed] hover:text-[#4b4ad4]"
                  >
                    <Globe2 className="size-4" />
                    Company website
                  </a>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#fbfbff] p-5">
                <p className="text-sm font-bold text-slate-900">How we hire</p>
                <ol className="mt-4 space-y-4">
                  {[
                    "Apply with your details and a link to your work.",
                    "Meet the team for a conversation about the role.",
                    "Get a clear decision and next steps.",
                  ].map((step, index) => (
                    <li key={step} className="flex gap-3 text-sm text-slate-600">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-[#5958ed] ring-1 ring-[#dedcfb]">
                        {index + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>

            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                    Open roles
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {isLoading
                      ? "Loading opportunities…"
                      : `${filteredVacancies.length} of ${vacancies.length} role${vacancies.length === 1 ? "" : "s"} shown`}
                  </p>
                </div>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="self-start text-sm font-semibold text-[#5958ed] hover:text-[#4b4ad4]"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr]">
                <label className="relative block sm:col-span-2 xl:col-span-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search roles, teams, or locations"
                    aria-label="Search open roles"
                    className="input input-bordered h-11 w-full rounded-xl border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5958ed] focus:outline-none"
                  />
                </label>

                <FilterSelect
                  label="Department"
                  value={department}
                  onChange={setDepartment}
                  options={departments}
                />
                <FilterSelect
                  label="Employment type"
                  value={employmentType}
                  onChange={setEmploymentType}
                  options={employmentTypes}
                />
              </div>

              {locations.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <FilterPill
                    active={location === "all"}
                    onClick={() => setLocation("all")}
                  >
                    All locations
                  </FilterPill>
                  {locations.map((option) => (
                    <FilterPill
                      key={option}
                      active={location === option}
                      onClick={() => setLocation(option)}
                    >
                      {option}
                    </FilterPill>
                  ))}
                </div>
              )}

              <div className="mt-6">
                {isLoading ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[0, 1, 2, 3].map((index) => (
                      <div
                        key={index}
                        className="h-52 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
                      />
                    ))}
                  </div>
                ) : isError ? (
                  <EmptyState
                    title={
                      careersPageMissing
                        ? "Our careers page is being set up"
                        : "We couldn't load open roles"
                    }
                    description={
                      careersPageMissing
                        ? "There are no public openings available right now. Please check back soon or get in touch with our team."
                        : "Something went wrong while loading the latest roles. Try again in a moment."
                    }
                    action={
                      <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-[#cfcdfb] hover:text-[#5958ed] disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                        />
                        Try again
                      </button>
                    }
                  />
                ) : filteredVacancies.length === 0 ? (
                  <EmptyState
                    title={
                      vacancies.length === 0
                        ? "No open roles right now"
                        : "No roles match those filters"
                    }
                    description={
                      vacancies.length === 0
                        ? "We're not hiring at the moment, but we'd still love to hear from you. Check back soon or start a conversation with our team."
                        : "Try a different search term or clear the filters to see everything that's open."
                    }
                    action={
                      vacancies.length > 0 ? (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-[#cfcdfb] hover:text-[#5958ed]"
                        >
                          Clear filters
                        </button>
                      ) : (
                        <Link
                          to="/home/contact-us"
                          className="inline-flex items-center gap-2 rounded-xl bg-[#5958ed] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4b4ad4]"
                        >
                          Contact our team
                          <ArrowRight className="size-4" />
                        </Link>
                      )
                    }
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredVacancies.map((vacancy, index) => (
                      <VacancyCard
                        key={
                          vacancy.id ||
                          vacancy.vacancyNumber ||
                          `${vacancyTitle(vacancy)}-${index}`
                        }
                        vacancy={vacancy}
                        companySlug={companySlug}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-100 bg-[#fbfbff]">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-12 sm:px-6 sm:flex-row sm:items-center lg:px-8">
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Don't see the right role?
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
                Tell us what you're great at and what you'd like to build. We're
                always happy to meet thoughtful people.
              </p>
            </div>
            <Link
              to="/home/contact-us"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#5958ed] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#5958ed]/25 transition-all hover:bg-[#4b4ad4]"
            >
              Get in touch
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#e8e7fa] bg-white/80 px-4 py-3 shadow-sm backdrop-blur">
      <span className="grid size-10 place-items-center rounded-xl bg-[#f1f0fe] text-[#5958ed]">
        {icon}
      </span>
      <div>
        <p className="text-lg font-bold leading-none text-slate-900">{value}</p>
        <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="select select-bordered h-11 w-full rounded-xl border-slate-200 bg-white text-sm text-slate-700 focus:border-[#5958ed] focus:outline-none"
      >
        <option value="all">All {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? "border-[#5958ed] bg-[#5958ed] text-white"
          : "border-slate-200 bg-white text-slate-600 hover:border-[#cfcdfb] hover:text-[#5958ed]"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-[#fbfbff] px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-white text-[#5958ed] ring-1 ring-[#dedcfb]">
        <BriefcaseBusiness className="size-5" />
      </span>
      <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
