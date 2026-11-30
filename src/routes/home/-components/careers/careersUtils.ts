import type { PublicVacancy } from "@/api/publicCareersApi";

export const DEFAULT_COMPANY_SLUG =
  (import.meta.env.VITE_COMPANY_SLUG as string | undefined)?.trim() ||
  "greenmouse";

export function vacancyTitle(vacancy: PublicVacancy): string {
  return vacancy.jobTitle || vacancy.title || "Untitled role";
}

const ALLOWED_DESCRIPTION_TAGS = new Set([
  "P",
  "DIV",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "UL",
  "OL",
  "LI",
  "H1",
  "H2",
  "H3",
  "H4",
  "BLOCKQUOTE",
  "CODE",
  "PRE",
  "HR",
]);

const DISCARDED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "SVG",
  "IMG",
  "FORM",
  "INPUT",
  "BUTTON",
]);

/**
 * Public job descriptions are rich text authored in the HR portal. Keep the
 * formatting the page understands and drop everything else, including links
 * and inline attributes, before rendering with dangerouslySetInnerHTML.
 */
export function sanitizeJobDescription(value?: string | null): string {
  if (!value?.trim() || typeof document === "undefined") return "";

  const template = document.createElement("template");
  template.innerHTML = value;

  const clean = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent || "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;

    const element = node as Element;
    if (DISCARDED_TAGS.has(element.tagName)) return null;

    const output: Node = ALLOWED_DESCRIPTION_TAGS.has(element.tagName)
      ? document.createElement(element.tagName.toLowerCase())
      : document.createDocumentFragment();

    element.childNodes.forEach((child) => {
      const safeChild = clean(child);
      if (safeChild) output.appendChild(safeChild);
    });

    return output;
  };

  const safe = document.createElement("div");
  template.content.childNodes.forEach((node) => {
    const safeNode = clean(node);
    if (safeNode) safe.appendChild(safeNode);
  });

  return safe.textContent?.trim() ? safe.innerHTML : "";
}

export function vacancyDepartment(vacancy: PublicVacancy): string {
  return vacancy.departmentName || vacancy.department || "General";
}

export function vacancyLocation(vacancy: PublicVacancy): string {
  const parts = [
    vacancy.workLocation,
    vacancy.locationCity,
    vacancy.locationState,
    vacancy.locationCountryCode,
  ]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);

  return [...new Set(parts)].join(", ") || "Location not specified";
}

export function vacancyWorkplace(vacancy: PublicVacancy): string | null {
  const value = vacancy.workplaceType;
  if (!value) return null;
  const key = value.toLowerCase();
  if (key === "onsite") return "On-site";
  if (key === "remote") return "Remote";
  if (key === "hybrid") return "Hybrid";
  return value;
}

export function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function relativePostedDate(value?: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const days = Math.floor((Date.now() - parsed.getTime()) / 86_400_000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted ${formatDate(value)}`;
}

export function vacancyPostedDate(vacancy: PublicVacancy): string | null {
  return relativePostedDate(
    vacancy.publishedAt || vacancy.createdAt || null,
  );
}

export function formatSalaryRange(vacancy: PublicVacancy): string | null {
  const minimum = vacancy.salaryMinimum;
  const maximum = vacancy.salaryMaximum;
  const hasMinimum = typeof minimum === "number" && Number.isFinite(minimum);
  const hasMaximum = typeof maximum === "number" && Number.isFinite(maximum);
  if (!hasMinimum && !hasMaximum) return null;

  const currency = (vacancy.salaryCurrency || "NGN").toUpperCase();
  const formatter = (amount: number) => {
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  };

  const range =
    hasMinimum && hasMaximum
      ? `${formatter(minimum as number)} – ${formatter(maximum as number)}`
      : hasMinimum
        ? `From ${formatter(minimum as number)}`
        : `Up to ${formatter(maximum as number)}`;

  const period = vacancy.salaryPeriod?.toLowerCase();
  const periodLabel =
    period === "hourly"
      ? "hour"
      : period === "weekly"
        ? "week"
        : period === "monthly"
          ? "month"
          : period === "annual"
            ? "year"
            : null;

  return periodLabel ? `${range} / ${periodLabel}` : range;
}

export function employmentTypeLabel(vacancy: PublicVacancy): string {
  const type = vacancy.employmentType?.trim();
  const workplace = vacancyWorkplace(vacancy);
  if (type && workplace) return `${type} · ${workplace}`;
  return type || workplace || "Full-time";
}

export function uniqueValues(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.map((value) => value?.trim()).filter(Boolean))] as string[];
}

export function daysUntil(value?: string | null): number | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.ceil((parsed.getTime() - Date.now()) / 86_400_000);
}
