// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PayrollRunsTable from "./PayrollRunsTable";
import type { PayrollRun } from "./types";

describe("PayrollRunsTable", () => {
  afterEach(() => {
    cleanup();
  });

  const sampleRuns: PayrollRun[] = [
    {
      id: "run-draft",
      period: "Dec 2026",
      cycle: "Monthly",
      payDate: "28 Dec 2026",
      employees: 10,
      gross: 5000000,
      deductions: 1000000,
      net: 4000000,
      status: "Draft",
      preparedBy: "Grace Danjuma",
    },
    {
      id: "run-calculated",
      period: "Nov 2026",
      cycle: "Monthly",
      payDate: "28 Nov 2026",
      employees: 10,
      gross: 5000000,
      deductions: 1000000,
      net: 4000000,
      status: "Calculated",
      preparedBy: "Grace Danjuma",
    },
    {
      id: "run-pending",
      period: "Oct 2026",
      cycle: "Monthly",
      payDate: "28 Oct 2026",
      employees: 10,
      gross: 5000000,
      deductions: 1000000,
      net: 4000000,
      status: "Pending Approval",
      preparedBy: "Grace Danjuma",
    },
    {
      id: "run-approved",
      period: "Sep 2026",
      cycle: "Monthly",
      payDate: "28 Sep 2026",
      employees: 10,
      gross: 5000000,
      deductions: 1000000,
      net: 4000000,
      status: "Approved",
      preparedBy: "Grace Danjuma",
    },
    {
      id: "run-finalized",
      period: "Aug 2026",
      cycle: "Monthly",
      payDate: "28 Aug 2026",
      employees: 10,
      gross: 5000000,
      deductions: 1000000,
      net: 4000000,
      status: "Finalized",
      preparedBy: "Grace Danjuma",
    },
  ];

  it("renders lifecycle actions for Draft, Calculated, Pending, Approved, and Finalized runs", () => {
    const onCalculateRun = vi.fn();
    const onSubmitRun = vi.fn();
    const onApproveRun = vi.fn();
    const onFinalizeRun = vi.fn();
    const onMarkPaid = vi.fn();
    const onCancelRun = vi.fn();
    const onViewRun = vi.fn();
    const onDownloadAudit = vi.fn();

    render(
      <PayrollRunsTable
        runs={sampleRuns}
        onCalculateRun={onCalculateRun}
        onSubmitRun={onSubmitRun}
        onApproveRun={onApproveRun}
        onFinalizeRun={onFinalizeRun}
        onMarkPaid={onMarkPaid}
        onCancelRun={onCancelRun}
        onViewRun={onViewRun}
        onDownloadAudit={onDownloadAudit}
      />,
    );

    const openRowMenu = (rowIndex: number) => {
      const menus = document.querySelectorAll(".btn-circle.btn-ghost");
      fireEvent.click(menus[rowIndex]);
    };

    const clickAction = (label: string) => {
      fireEvent.click(screen.getByText(label));
    };

    openRowMenu(0);
    clickAction("Calculate");
    expect(onCalculateRun).toHaveBeenCalledWith("run-draft");

    openRowMenu(0);
    clickAction("Submit for approval");
    expect(onSubmitRun).toHaveBeenCalledWith("run-draft");

    openRowMenu(1);
    clickAction("Submit for approval");
    expect(onSubmitRun).toHaveBeenCalledWith("run-calculated");

    openRowMenu(2);
    clickAction("Approve");
    expect(onApproveRun).toHaveBeenCalledWith("run-pending");

    openRowMenu(3);
    clickAction("Finalize");
    expect(onFinalizeRun).toHaveBeenCalledWith("run-approved");

    openRowMenu(4);
    clickAction("Mark paid");
    expect(onMarkPaid).toHaveBeenCalledWith(sampleRuns[4]);

    openRowMenu(0);
    clickAction("Download audit");
    expect(onDownloadAudit).toHaveBeenCalledWith("run-draft");

    openRowMenu(3);
    clickAction("View details");
    expect(onViewRun).toHaveBeenCalledWith(sampleRuns[3]);
  });
});
