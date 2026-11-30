// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
      ],
      insights: [
        {
          type: "hiring",
          message: "DevOP Department had the most new hires (4).",
        },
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
    expect(screen.getByText("Turnover is within the 8% target.")).toBeTruthy();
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

    expect(screen.getByText("Defensive object insight message")).toBeTruthy();
  });

  it("loads dynamic departments into the selector and shows empty chart/table placeholders", () => {
    const setDepartment = vi.fn();
    const emptyReport: ReportItem = {
      ...baseMock,
      chart: { ...baseMock.chart, data: [] },
      cols: [],
      rows: [],
      insights: [],
    };

    render(
      <ReportDetailView
        report={emptyReport}
        allReports={[baseMock]}
        onBack={() => {}}
        onSelectOtherReport={() => {}}
        timeframe="Last 6 months"
        setTimeframe={() => {}}
        department="dept-1"
        setDepartment={setDepartment}
        departments={[
          { id: "dept-1", name: "DevOP Department" },
          { id: "dept-2", name: "People Ops" },
        ]}
      />,
    );

    const select = screen.getByLabelText(
      "Filter by department",
    ) as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.text)).toEqual([
      "All departments",
      "DevOP Department",
      "People Ops",
    ]);

    expect(screen.getByText("No chart data available.")).toBeTruthy();
    expect(
      screen.getByText("No tabular data available for this report."),
    ).toBeTruthy();
    expect(
      screen.getByText("No insights available for this period."),
    ).toBeTruthy();
    expect(
      screen.getByText("DevOP Department", { selector: "span" }),
    ).toBeTruthy();

    fireEvent.change(select, { target: { value: "dept-2" } });
    expect(setDepartment).toHaveBeenCalledWith("dept-2");
  });

  it("renders performance cycle selector and switches cycles when provided", () => {
    const setCycleId = vi.fn();
    const perfMock = getReportBySlug("performance-distribution")!;

    render(
      <ReportDetailView
        report={perfMock}
        allReports={[perfMock]}
        onBack={() => {}}
        onSelectOtherReport={() => {}}
        timeframe="Last 6 months"
        setTimeframe={() => {}}
        department="All departments"
        setDepartment={() => {}}
        cycles={[
          { id: "cyc-1", name: "Q3 2026" },
          { id: "cyc-2", name: "Q4 2026" },
        ]}
        cycleId="cyc-1"
        setCycleId={setCycleId}
        showTimeframe={false}
      />,
    );

    const cycleSelect = screen.getByLabelText(
      "Filter by performance cycle",
    ) as HTMLSelectElement;
    expect(Array.from(cycleSelect.options).map((o) => o.text)).toEqual([
      "Q3 2026",
      "Q4 2026",
    ]);
    expect(screen.queryByText("Last 6 months")).toBeNull();
    expect(screen.getByText("Q3 2026", { selector: "span" })).toBeTruthy();

    fireEvent.change(cycleSelect, { target: { value: "cyc-2" } });
    expect(setCycleId).toHaveBeenCalledWith("cyc-2");
  });
});
