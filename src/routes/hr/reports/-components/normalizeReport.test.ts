import { describe, expect, it } from "vitest";
import { normalizeInsights, normalizeReport } from "./normalizeReport";
import { getReportBySlug } from "./reportsData";

describe("normalizeReport", () => {
  const mockHeadcount = getReportBySlug("headcount-and-turnover")!;
  const mockTraining = getReportBySlug("training-completion")!;
  const mockContracts = getReportBySlug("contract-expirations")!;
  const mockPerformance = getReportBySlug("performance-distribution")!;

  const livePayload = {
    period: { months: 6, from: "2026-06-01", to: "2026-11-30" },
    filters: { departmentId: null, department: null },
    summary: {
      headcount: 6,
      previousMonthHeadcount: 0,
      headcountChangePercent: null,
      hires: 6,
      exits: 0,
      openingHeadcount: 0,
      averageHeadcount: 3,
      turnoverRate: 0,
      targetRate: 8,
    },
    monthly: [
      {
        month: "2026-06",
        openingHeadcount: 0,
        headcount: 0,
        hires: 0,
        exits: 0,
      },
      {
        month: "2026-11",
        openingHeadcount: 0,
        headcount: 6,
        hires: 6,
        exits: 0,
      },
    ],
    departments: [
      {
        departmentId: "59a60a73-a82c-427a-87f7-21ce192f7503",
        department: "DevOP Department",
        openingHeadcount: 0,
        headcount: 4,
        hires: 4,
        exits: 0,
        averageHeadcount: 2,
        turnoverRate: 0,
      },
      {
        departmentId: "a26f3710-5431-479c-9b2a-3b9ccdc62e76",
        department: "dev ops",
        openingHeadcount: 0,
        headcount: 0,
        hires: 0,
        exits: 0,
        averageHeadcount: 0,
        turnoverRate: 0,
      },
    ],
    insights: [
      {
        type: "hiring",
        message: "DevOP Department had the most new hires (4).",
      },
      {
        type: "target",
        message: "Turnover is within the 8% target.",
      },
    ],
  };

  const liveTrainingPayload = {
    period: { months: 6, from: "2026-06-01", to: "2026-11-30" },
    filters: { department: null },
    summary: {
      enrolled: 1,
      completed: 0,
      completionRate: 0,
      trainingHours: 0,
      certificatesIssued: 0,
    },
    courses: [
      {
        courseId: "96873099-6dba-4fd2-9bfe-7dd010a03ba6",
        course: "QA Workshop",
        category: "technical",
        categoryLabel: "Technical",
        mandatory: true,
        enrolled: 1,
        completed: 0,
        completionRate: 0,
        trainingHours: 0,
        certificatesIssued: 0,
      },
    ],
    insights: [
      {
        type: "completion-gap",
        message: "QA Workshop is behind — 1 employees still need to finish.",
      },
    ],
  };

  it("extracts message strings from object insights", () => {
    const normalized = normalizeReport(mockHeadcount, livePayload);

    expect(normalized.insights).toEqual([
      "DevOP Department had the most new hires (4).",
      "Turnover is within the 8% target.",
    ]);
  });

  it("builds department table rows from `departments` and drops `departmentId`", () => {
    const normalized = normalizeReport(mockHeadcount, livePayload);

    expect(normalized.cols).not.toContain("Department Id");
    expect(normalized.cols[0]).toBe("Department");
    expect(normalized.rows).toHaveLength(2);
    expect(normalized.rows[0][0]).toBe("DevOP Department");
    expect(normalized.rows[0]).not.toContain(
      "59a60a73-a82c-427a-87f7-21ce192f7503",
    );
  });

  it("uses monthly series for chart while keeping report chart title", () => {
    const normalized = normalizeReport(mockHeadcount, livePayload);

    expect(normalized.chart.title).toBe(mockHeadcount.chart.title);
    expect(normalized.chart.x).toBe("month");
    expect(normalized.chart.data).toHaveLength(2);
  });

  it("normalizes live training-completion courses without leaking dummy data", () => {
    const normalized = normalizeReport(mockTraining, liveTrainingPayload);

    expect(normalized.kpis).toEqual([
      { label: "Enrolled", value: "1" },
      { label: "Completed", value: "0" },
      { label: "Completion Rate", value: "0%" },
      { label: "Training Hours", value: "0 hrs" },
      { label: "Certificates Issued", value: "0" },
    ]);

    expect(normalized.chart.x).toBe("course");
    expect(normalized.chart.keys).toEqual(["enrolled", "completed"]);
    expect(normalized.chart.data).toHaveLength(1);
    expect(normalized.chart.data[0].course).toBe("QA Workshop");

    expect(normalized.cols).toEqual([
      "Course",
      "Category",
      "Mandatory",
      "Enrolled",
      "Completed",
      "Completion rate",
      "Training hours",
      "Certificates issued",
    ]);
    expect(normalized.rows).toEqual([
      ["QA Workshop", "Technical", "Yes", 1, 0, "0%", 0, 0],
    ]);
    expect(JSON.stringify(normalized)).not.toContain("Data Privacy Essentials");
    expect(normalized.insights).toEqual([
      "QA Workshop is behind — 1 employees still need to finish.",
    ]);
  });

  it("does not fall back to dummy data when live payload returns empty arrays", () => {
    const emptyTrainingPayload = {
      period: { months: 6, from: "2026-06-01", to: "2026-11-30" },
      filters: { department: "Engineering" },
      summary: {
        enrolled: 0,
        completed: 0,
        completionRate: 0,
        trainingHours: 0,
        certificatesIssued: 0,
      },
      courses: [],
      insights: [],
    };

    const normalized = normalizeReport(mockTraining, emptyTrainingPayload);

    expect(normalized.chart.data).toEqual([]);
    expect(normalized.cols).toEqual([]);
    expect(normalized.rows).toEqual([]);
    expect(normalized.insights).toEqual([]);
  });

  it("normalizes empty live contract-expirations payload cleanly with zero dummy data", () => {
    const liveContractsPayload = {
      period: {
        months: 6,
        from: "2026-11-30",
        to: "2026-11-30",
        expirationWindowEnd: "2027-02-28",
      },
      filters: {
        departmentId: null,
        department: null,
      },
      summary: {
        expiringIn30Days: 0,
        expiringIn31To60Days: 0,
        expiringIn61To90Days: 0,
        probationsEnding: 0,
      },
      monthly: [],
      contracts: [],
      insights: [],
    };

    const normalized = normalizeReport(mockContracts, liveContractsPayload);

    expect(normalized.kpis).toEqual([
      { label: "Expiring In 30 Days", value: "0" },
      { label: "Expiring In 31 To 60 Days", value: "0" },
      { label: "Expiring In 61 To 90 Days", value: "0" },
      { label: "Probations Ending", value: "0" },
    ]);
    expect(normalized.chart.data).toEqual([]);
    expect(normalized.cols).toEqual([]);
    expect(normalized.rows).toEqual([]);
    expect(normalized.insights).toEqual([]);
  });

  it("normalizes performance-distribution with readable chart label and distribution table fallback", () => {
    const livePerfPayload = {
      cycle: {
        id: "cycle-1",
        name: "Q4 2026",
        startDate: "2026-10-01",
        endDate: "2026-12-31",
        stage: "calibration",
      },
      filters: { department: null },
      summary: {
        ratedEmployees: 10,
        averageRating: 4.2,
        highPerformers: 4,
        highPerformerRate: 40,
        needsImprovement: 1,
        needsImprovementRate: 10,
      },
      distribution: [
        {
          category: "exceeds",
          label: "Exceeds Expectations",
          range: "4.5 - 5.0",
          employees: 4,
          percentage: 40,
        },
        {
          category: "meets",
          label: "Meets Expectations",
          range: "3.0 - 4.4",
          employees: 5,
          percentage: 50,
        },
      ],
      departments: [],
      insights: [{ type: "distribution", message: "40% are high performers." }],
    };

    const normalized = normalizeReport(mockPerformance, livePerfPayload);

    expect(normalized.chart.x).toBe("label");
    expect(normalized.chart.keys).toEqual(["employees"]);
    expect(normalized.chart.data).toHaveLength(2);
    expect(normalized.cols).toEqual([
      "Category",
      "Label",
      "Range",
      "Employees",
      "Percentage",
    ]);
    expect(normalized.rows).toHaveLength(2);
    expect(normalized.insights).toEqual(["40% are high performers."]);
  });

  it("handles already-flat payloads that still return object insights", () => {
    const flatPayload = {
      kpis: [{ label: "Headcount", value: "6" }],
      chart: mockHeadcount.chart,
      cols: ["Department", "Headcount"],
      rows: [["DevOP Department", 4]],
      insights: [{ type: "info", message: "Flat shape object insight" }],
    };

    const normalized = normalizeReport(mockHeadcount, flatPayload);
    expect(normalized.insights).toEqual(["Flat shape object insight"]);
  });

  it("normalizes mixed insight formats and preserves fallback when missing", () => {
    expect(normalizeInsights(undefined, ["fallback"])).toEqual(["fallback"]);
    expect(normalizeInsights([], ["fallback"])).toEqual([]);
    expect(
      normalizeInsights(
        [
          "Plain insight",
          { type: "note", message: "Message insight" },
          { text: "Text insight" },
          { description: "Desc insight" },
          { unknown: "ignored" },
        ],
        ["fallback"],
      ),
    ).toEqual([
      "Plain insight",
      "Message insight",
      "Text insight",
      "Desc insight",
    ]);
  });
});
