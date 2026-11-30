import axios from "axios";
import { useMutation, useQuery } from "@tanstack/react-query";
import { new_url } from "./simpleApi";

/**
 * Public careers endpoints do not require a session, so they use their own
 * client. Reusing `apiClient` would attach the signed-in user's token and the
 * 401 refresh interceptor, neither of which belongs on a public page.
 */
export const publicCareersClient = axios.create({
  baseURL: new_url,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface PublicCompany {
  id?: string;
  name?: string;
  slug?: string;
  logo?: string | null;
  website?: string | null;
  description?: string | null;
  [key: string]: any;
}

export interface PublicVacancy {
  id?: string;
  vacancyNumber?: string;
  jobTitle?: string;
  title?: string;
  departmentId?: string;
  departmentName?: string;
  department?: string;
  employmentType?: string;
  workLocation?: string;
  workplaceType?: string;
  locationCity?: string;
  locationState?: string;
  locationCountryCode?: string;
  openings?: number;
  salaryMinimum?: number | null;
  salaryMaximum?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
  jobDescription?: string | null;
  closingDate?: string | null;
  publishedAt?: string | null;
  createdAt?: string | null;
  companyName?: string;
  [key: string]: any;
}

export interface PublicVacancyFeed {
  company: PublicCompany | null;
  vacancies: PublicVacancy[];
}

export interface PublicApplicationPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  resumeUrl?: string;
}

const asRecord = (value: unknown): Record<string, any> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : null;

const looksLikeVacancy = (value: Record<string, any>) =>
  Boolean(
    value.id ||
      value.vacancyNumber ||
      value.jobTitle ||
      value.title ||
      value.departmentName,
  );

const toVacancies = (value: unknown): PublicVacancy[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map(asRecord)
    .filter((item): item is Record<string, any> => Boolean(item))
    .filter(looksLikeVacancy) as PublicVacancy[];
};

/**
 * The public endpoint is documented without a response schema, and has been
 * observed both as a bare array and as an object wrapping `company` and
 * `vacancies`. Normalize every reasonable shape here so the page never crashes
 * on a payload change.
 */
export function normalizePublicVacancyFeed(payload: unknown): PublicVacancyFeed {
  const outer = asRecord(payload);
  const directData = asRecord(outer?.data);
  const nestedData = asRecord(directData?.data);
  const sources = [
    payload,
    outer?.data,
    directData,
    directData?.data,
    nestedData,
    nestedData?.data,
  ];

  let vacancies: PublicVacancy[] = [];
  let company: PublicCompany | null = null;

  for (const source of sources) {
    const list = toVacancies(source);
    if (list.length > 0) {
      vacancies = list;
      break;
    }

    const record = asRecord(source);
    if (!record) continue;

    company =
      company ??
      asRecord(record.company) ??
      asRecord(record.tenant) ??
      asRecord(record.organization) ??
      null;

    const wrappedList =
      record.vacancies ??
      record.jobs ??
      record.results ??
      record.items ??
      record.openings;
    const normalizedList = toVacancies(wrappedList);
    if (normalizedList.length > 0) {
      vacancies = normalizedList;
      break;
    }
  }

  return { company, vacancies };
}

export function normalizePublicVacancy(
  payload: unknown,
): PublicVacancy | null {
  const outer = asRecord(payload);
  const directData = asRecord(outer?.data);
  const nestedData = asRecord(directData?.data);
  const candidates = [
    outer?.vacancy,
    directData?.vacancy,
    nestedData?.vacancy,
    directData,
    nestedData,
    outer,
  ];

  for (const candidate of candidates) {
    const record = asRecord(candidate);
    if (record && looksLikeVacancy(record)) return record as PublicVacancy;
  }

  return null;
}

export const getHttpStatus = (error: unknown): number | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  return error.response?.status;
};

export async function fetchPublicVacancies(
  companySlug: string,
): Promise<PublicVacancyFeed> {
  const { data } = await publicCareersClient.get(
    `/recruitment/public/companies/${encodeURIComponent(companySlug)}/vacancies`,
  );
  return normalizePublicVacancyFeed(data);
}

export async function fetchPublicVacancy(
  companySlug: string,
  vacancyId: string,
): Promise<PublicVacancy | null> {
  const { data } = await publicCareersClient.get(
    `/recruitment/public/companies/${encodeURIComponent(companySlug)}/vacancies/${encodeURIComponent(vacancyId)}`,
  );
  return normalizePublicVacancy(data);
}

export async function submitPublicApplication(
  companySlug: string,
  vacancyId: string,
  payload: PublicApplicationPayload,
): Promise<any> {
  const { data } = await publicCareersClient.post(
    `/recruitment/public/companies/${encodeURIComponent(companySlug)}/vacancies/${encodeURIComponent(vacancyId)}/applications`,
    payload,
  );
  return data?.data ?? data;
}

const queryRoot = ["public-careers"] as const;

export const usePublicVacancies = (companySlug: string) =>
  useQuery<PublicVacancyFeed>({
    queryKey: [...queryRoot, "vacancies", companySlug],
    queryFn: () => fetchPublicVacancies(companySlug),
    enabled: Boolean(companySlug),
    staleTime: 60_000,
    retry: (failureCount, error) => {
      const status = getHttpStatus(error);
      if (status && status >= 400 && status < 500) return false;
      return failureCount < 2;
    },
  });

export const usePublicVacancy = (
  companySlug: string,
  vacancyId?: string,
  enabled = true,
) =>
  useQuery<PublicVacancy | null>({
    queryKey: [...queryRoot, "vacancy", companySlug, vacancyId],
    queryFn: () => fetchPublicVacancy(companySlug, vacancyId as string),
    enabled: Boolean(companySlug && vacancyId && enabled),
    staleTime: 60_000,
    retry: (failureCount, error) => {
      const status = getHttpStatus(error);
      if (status && status >= 400 && status < 500) return false;
      return failureCount < 2;
    },
  });

export const useSubmitPublicApplication = (companySlug: string) =>
  useMutation({
    mutationFn: async ({
      vacancyId,
      ...payload
    }: PublicApplicationPayload & { vacancyId: string }) => {
      return submitPublicApplication(companySlug, vacancyId, payload);
    },
  });
