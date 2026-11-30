import type { ReportItem } from "./types";

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const formatNaira = (val: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(val);

export const HR_REPORTS: ReportItem[] = [
  {
    slug: "headcount-and-turnover",
    title: "Headcount & turnover",
    desc: "Workforce size, hires and exits over the last 6 months.",
    category: "People",
    kpis: [],
    chart: {
      type: "line",
      title: "Headcount, hires and exits",
      data: [],
      x: "month",
      keys: ["headcount", "hires", "exits"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "attendance-summary",
    title: "Attendance summary",
    desc: "Present, late and absent counts for this week.",
    category: "Operations",
    kpis: [],
    chart: {
      type: "bar",
      title: "Daily attendance",
      data: [],
      x: "day",
      keys: ["present", "late", "absent"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "leave-utilization",
    title: "Leave utilization",
    desc: "Leave taken by type and remaining balances.",
    category: "Operations",
    kpis: [],
    chart: {
      type: "pie",
      title: "Days taken by leave type",
      data: [],
      x: "type",
      keys: ["days"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "payroll-summary",
    title: "Payroll summary",
    desc: "Gross pay, deductions and net pay by month.",
    category: "Finance",
    kpis: [],
    chart: {
      type: "area",
      title: "Payroll cost (₦m)",
      data: [],
      x: "month",
      keys: ["gross", "net"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "recruitment-funnel",
    title: "Recruitment funnel",
    desc: "Candidates at each hiring stage and conversion.",
    category: "People",
    kpis: [],
    chart: {
      type: "bar",
      title: "Candidates per stage",
      data: [],
      x: "stage",
      keys: ["candidates"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "performance-distribution",
    title: "Performance distribution",
    desc: "Appraisal ratings for the current review cycle.",
    category: "Growth",
    kpis: [],
    chart: {
      type: "bar",
      title: "Employees by rating",
      data: [],
      x: "rating",
      keys: ["employees"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "training-completion",
    title: "Training completion",
    desc: "Enrollment and completion for active courses.",
    category: "Growth",
    kpis: [],
    chart: {
      type: "bar",
      title: "Enrolled vs completed",
      data: [],
      x: "course",
      keys: ["enrolled", "completed"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "diversity-overview",
    title: "Diversity overview",
    desc: "Workforce mix by gender, age group and location.",
    category: "People",
    kpis: [],
    chart: {
      type: "pie",
      title: "Employees by location",
      data: [],
      x: "location",
      keys: ["employees"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
  {
    slug: "contract-expirations",
    title: "Contract expirations",
    desc: "Contracts and probation periods ending in the next 90 days.",
    category: "Compliance",
    kpis: [],
    chart: {
      type: "bar",
      title: "Expirations by month",
      data: [],
      x: "month",
      keys: ["contracts"],
    },
    cols: [],
    rows: [],
    insights: [],
  },
];

export const getReportBySlug = (slug: string): ReportItem | undefined => {
  return HR_REPORTS.find((r) => r.slug === slug);
};

export const exportReportToCsv = (report: ReportItem) => {
  const cols = report.cols ?? [];
  const rows = report.rows ?? [];
  if (cols.length === 0 && rows.length === 0) {
    return false;
  }
  const csvRows = [cols, ...rows];
  const csvContent = csvRows
    .map((row) =>
      row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${report.slug}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
};
