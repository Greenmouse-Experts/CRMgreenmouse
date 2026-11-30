import type { ChartType, ReportChart, ReportItem, ReportKpi } from "./types";

type Dict = Record<string, any>;

const isObj = (value: unknown): value is Dict =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isArrOfObj = (value: unknown): value is Dict[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => isObj(item));

/** "averageLateArrivalsPerDay" -> "Average Late Arrivals Per Day" */
export const humanizeKey = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([a-z])([0-9])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatKpiValue = (key: string, value: any): string => {
  if (value === null || value === undefined || value === "") return "—";
  const lower = key.toLowerCase();
  if (typeof value === "number") {
    if (
      lower.includes("rate") ||
      lower.includes("percent") ||
      lower.includes("percentage")
    ) {
      return `${value}%`;
    }
    if (lower.includes("hour")) return `${value} hrs`;
    if (Number.isInteger(value)) return value.toLocaleString();
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return "—";
  return String(value);
};

const summaryToKpis = (summary: Dict): ReportKpi[] =>
  Object.entries(summary)
    .filter(([, value]) => value === null || typeof value !== "object")
    .map(([key, value]) => ({
      label: humanizeKey(key),
      value: formatKpiValue(key, value),
    }));

const buildChart = (
  title: string,
  data: Dict[],
  preferredX?: string,
  preferredKeys?: string[],
): ReportChart | undefined => {
  if (!isArrOfObj(data)) return undefined;
  const sample = data[0];
  const keys = Object.keys(sample);
  const xKey =
    preferredX && keys.includes(preferredX)
      ? preferredX
      : keys.includes("label") && typeof sample.label === "string"
        ? "label"
        : (keys.find((key) => typeof sample[key] === "string") ?? keys[0]);
  const ordinalKeys =
    /^(dayOfWeek|index|order|id|staffId|departmentId|courseId|cycleId|vacancyId|employeeId|tenantId)$/i;
  const numericKeys = keys.filter(
    (key) =>
      key !== xKey && typeof sample[key] === "number" && !ordinalKeys.test(key),
  );
  const matchedPreferred =
    preferredKeys?.filter((key) => numericKeys.includes(key)) ?? [];
  const valueKeys =
    matchedPreferred.length > 0 ? matchedPreferred : numericKeys;
  if (!valueKeys.length) return undefined;
  const type: ChartType = "bar";
  return { type, title, data, x: xKey, keys: valueKeys };
};

const buildTable = (
  data: Dict[],
  options?: { drop?: string[]; rename?: Record<string, string> },
): { cols: string[]; rows: (string | number)[][] } | undefined => {
  if (!isArrOfObj(data)) return undefined;
  const drop = new Set(options?.drop ?? []);
  const sampleKeys = Object.keys(data[0]);
  // If both raw `category` and `categoryLabel` exist, prefer `categoryLabel`.
  if (sampleKeys.includes("category") && sampleKeys.includes("categoryLabel")) {
    drop.add("category");
  }
  const cols = sampleKeys.filter((key) => !drop.has(key));
  if (!cols.length) return undefined;
  const rows = data.map((item) =>
    cols.map((key) => {
      const value = item[key];
      if (value === null || value === undefined) return "";
      if (typeof value === "boolean") return value ? "Yes" : "No";
      if (typeof value === "number") {
        const lower = key.toLowerCase();
        if (lower.includes("rate") || lower.includes("percent")) {
          return `${value}%`;
        }
        return value;
      }
      if (typeof value === "object") return JSON.stringify(value);
      return value as string | number;
    }),
  );
  const labels = cols.map((key) => options?.rename?.[key] ?? humanizeKey(key));
  return { cols: labels, rows };
};

/**
 * Find the first non-empty array of objects under one of the given keys.
 * Falls back to `{ found: true, items: [] }` if at least one matching key was
 * explicitly present as an empty array.
 */
const pickArray = (
  source: Dict,
  keys: string[],
): { found: boolean; items: Dict[] } => {
  let emptyFound = false;
  for (const key of keys) {
    if (Array.isArray(source[key])) {
      if (isArrOfObj(source[key])) {
        return { found: true, items: source[key] as Dict[] };
      }
      if (source[key].length === 0) {
        emptyFound = true;
      }
    }
  }
  return { found: emptyFound, items: [] };
};

/**
 * Extract human-readable strings from `api.insights`, supporting both plain
 * strings and structured objects like `{ type, message }`.
 */
export const normalizeInsights = (
  raw: unknown,
  fallback: string[],
): string[] => {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (isObj(item)) {
        const text =
          item.message ??
          item.text ??
          item.description ??
          item.title ??
          item.summary ??
          item.label;
        if (typeof text === "string") return text.trim();
      }
      return "";
    })
    .filter((line) => line.length > 0);
};

/**
 * Normalize a raw reports API response into the flat `ReportItem` shape the
 * detail view renders. When an API payload object is supplied, never falls
 * back to mock KPIs, chart data, table rows, or insights.
 */
export function normalizeReport(mock: ReportItem, api: unknown): ReportItem {
  if (!isObj(api)) return mock;

  // Already in the expected shape — trust it, but normalize insights cleanly.
  if (
    Array.isArray(api.kpis) &&
    isObj(api.chart) &&
    Array.isArray(api.cols) &&
    Array.isArray(api.rows)
  ) {
    return {
      ...mock,
      kpis: api.kpis as ReportKpi[],
      chart: api.chart as ReportChart,
      cols: api.cols as string[],
      rows: api.rows as (string | number)[][],
      insights: normalizeInsights(api.insights, []),
    };
  }

  // KPIs from a summary object (or an explicit kpis array).
  const kpis: ReportKpi[] = Array.isArray(api.kpis)
    ? (api.kpis as ReportKpi[])
    : isObj(api.summary)
      ? summaryToKpis(api.summary)
      : [];

  // Chart from the first known series array.
  const chartPick = pickArray(api, [
    "dailyAttendance",
    "byMonth",
    "byDepartment",
    "byCategory",
    "byLocation",
    "byLeaveType",
    "trend",
    "series",
    "monthly",
    "daily",
    "courses",
    "vacancies",
    "stages",
    "ratings",
    "distribution",
    "contracts",
    "expirations",
    "leaveTypes",
    "locations",
    "departments",
    "data",
  ]);
  const chart =
    (isObj(api.chart) ? (api.chart as ReportChart) : undefined) ??
    (chartPick.found
      ? chartPick.items.length > 0
        ? buildChart(
            mock.chart?.title || "Breakdown",
            chartPick.items,
            mock.chart?.x,
            mock.chart?.keys,
          )
        : { ...mock.chart, data: [] }
      : undefined);

  // Table from the first known tabular array.
  const tablePick = pickArray(api, [
    "courses",
    "employees",
    "departments",
    "vacancies",
    "contracts",
    "expirations",
    "leaveTypes",
    "ratings",
    "distribution",
    "locations",
    "rows",
    "items",
    "records",
    "breakdown",
    "details",
    "topCustomers",
    "topVendors",
    "byDepartment",
    "byCategory",
    "byLocation",
    "monthly",
  ]);
  const table =
    (Array.isArray(api.cols) &&
    Array.isArray(api.rows) &&
    (api.rows as any[]).every((row) => Array.isArray(row))
      ? {
          cols: api.cols as string[],
          rows: api.rows as (string | number)[][],
        }
      : undefined) ??
    (tablePick.found
      ? tablePick.items.length > 0
        ? buildTable(tablePick.items, {
            // Drop identifiers that are not meaningful to end users.
            drop: [
              "staffId",
              "id",
              "employeeId",
              "tenantId",
              "departmentId",
              "courseId",
              "cycleId",
              "vacancyId",
              "jobId",
              "contractId",
              "leaveTypeId",
            ],
            rename: {
              employee: "Employee",
              department: "Department",
              course: "Course",
              categoryLabel: "Category",
              mandatory: "Mandatory",
              enrolled: "Enrolled",
              completed: "Completed",
              completionRate: "Completion rate",
              trainingHours: "Training hours",
              certificatesIssued: "Certificates issued",
              expectedDays: "Expected days",
              presentDays: "Present days",
              attendedDays: "Attended days",
              lateDays: "Late days",
              absentDays: "Absent days",
              overtimeMinutes: "Overtime (min)",
              overtimeHours: "Overtime (h)",
              scheduleConfigured: "Schedule configured",
            },
          })
        : { cols: [], rows: [] }
      : undefined);

  return {
    ...mock,
    kpis,
    chart: chart ?? { ...mock.chart, data: [] },
    cols: table?.cols ?? [],
    rows: table?.rows ?? [],
    insights: normalizeInsights(api.insights, []),
  };
}
