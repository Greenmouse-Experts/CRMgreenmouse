import { describe, expect, it } from "vitest";
import { normalizeInsights, normalizeReport } from "./normalizeReport";
import { getReportBySlug } from "./reportsData";

describe("normalizeReport", () => {
  const mockHeadcount = getReportBySlug("headcount-and-turnover")!;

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
