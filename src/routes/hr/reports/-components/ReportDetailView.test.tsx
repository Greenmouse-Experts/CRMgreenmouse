// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ReportDetailView from "./ReportDetailView";
import { getReportBySlug } from "./reportsData";
import { normalizeReport } from "./normalizeReport";
import type { ReportItem } from "./types";

vi.mock("./ReportChartRenderer", () => ({
  default: ({ chart }: { chart: { title: string } }) => (
    <div data-testid="mock-chart">{chart.title}</div>
  ),
}));

vi.mock("@/components/tables/CustomTable", () => ({
  default: ({
    data,
    columns,
  }: {
    data: Array<Record<string, unknown>>;
    columns: Array<{
      key: string;
      label: string;
      render?: (val: unknown) => React.ReactNode;
    }>;
  }) => (
    <table>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, rIdx) => (
          <tr key={rIdx}>
            {columns.map((c) => (
              <td key={c.key}>
                {c.render ? c.render(row[c.key]) : String(row[c.key] ?? "")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
}));

describe("ReportDetailView", () => {
  afterEach(() => {
    cleanup();
  });

  const baseMock = getReportBySlug("headcount-and-turnover")!;

  it("renders normalized API payload with object insights and departments without crashing", () => {
    const apiPayload = {
      summary: {
        headcount: 6,
        hires: 6,
        exits: 0,
        turnoverRate: 0,
      },
      monthly: [
        { month: "2026-11", openingHeadcount: 0, headcount: 6, hires: 6, exits: 0 },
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
      ],
      insights: [
        { type: "hiring", message: "DevOP Department had the most new hires (4)." },
        { type: "target", message: "Turnover is within the 8% target." },
      ],
    };

    const report = normalizeReport(baseMock, apiPayload);

    render(
      <ReportDetailView
        report={report}
        allReports={[baseMock]}
        onBack={() => {}}
        onSelectOtherReport={() => {}}
        timeframe="Last 6 months"
        setTimeframe={() => {}}
        department="All departments"
        setDepartment={() => {}}
      />,
    );

    expect(
      screen.getByText("DevOP Department had the most new hires (4)."),
    ).toBeTruthy();
    expect(
      screen.getByText("Turnover is within the 8% target."),
    ).toBeTruthy();
    expect(screen.getByText("DevOP Department")).toBeTruthy();
  });

  it("safely renders even if unnormalized { type, message } insight objects reach the component", () => {
    const unsafeReport = {
      ...baseMock,
      insights: [
        { type: "hiring", message: "Defensive object insight message" },
      ] as unknown as string[],
    } satisfies ReportItem;

    render(
      <ReportDetailView
        report={unsafeReport}
        allReports={[baseMock]}
        onBack={() => {}}
        onSelectOtherReport={() => {}}
        timeframe="Last 6 months"
        setTimeframe={() => {}}
        department="All departments"
        setDepartment={() => {}}
      />,
    );

    expect(
      screen.getByText("Defensive object insight message"),
    ).toBeTruthy();
  });
});
