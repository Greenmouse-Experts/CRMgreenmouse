// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OffboardingCasesTable from "./OffboardingCasesTable";
import type { OffboardingCase } from "./types";

const acceptMutateAsync = vi.fn().mockResolvedValue({});
const cancelMutateAsync = vi.fn().mockResolvedValue({});
const saveSettlementMutateAsync = vi.fn().mockResolvedValue({});
const submitSettlementMutateAsync = vi.fn().mockResolvedValue({});
const approveSettlementMutateAsync = vi.fn().mockResolvedValue({});

vi.mock("@/api/offboardingApi", () => ({
  useAcceptOffboardingCase: () => ({
    mutateAsync: acceptMutateAsync,
    isPending: false,
  }),
  useCancelOffboardingCase: () => ({
    mutateAsync: cancelMutateAsync,
    isPending: false,
  }),
  useSaveOffboardingSettlement: () => ({
    mutateAsync: saveSettlementMutateAsync,
    isPending: false,
  }),
  useSubmitOffboardingSettlement: () => ({
    mutateAsync: submitSettlementMutateAsync,
    isPending: false,
  }),
  useApproveOffboardingSettlement: () => ({
    mutateAsync: approveSettlementMutateAsync,
    isPending: false,
  }),
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock("@/components/DialogModal", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef(({ children, title }: any, _ref: any) => (
      <div data-testid="mock-modal">
        <div>{title}</div>
        {children}
      </div>
    )),
  };
});

vi.mock("@/components/tables/CustomTable", () => ({
  default: ({ data, columns, actions }: any) => (
    <table>
      <tbody>
        {data.map((row: OffboardingCase) => (
          <tr key={row.id} data-testid={`row-${row.id}`}>
            {columns.map((col: any) => (
              <td key={col.key}>
                {col.render
                  ? col.render(row[col.key as keyof OffboardingCase], row)
                  : null}
              </td>
            ))}
            <td>
              {actions
                .filter((a: any) => !(a.disabled && a.disabled(row)))
                .map((a: any) => (
                  <button
                    key={a.key}
                    type="button"
                    data-testid={`action-${row.id}-${a.key}`}
                    onClick={() => a.action(row)}
                  >
                    {a.label}
                  </button>
                ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
}));

const sampleCases: OffboardingCase[] = [
  {
    id: "case-notice",
    employee: "Ada Lovelace",
    employeeId: "emp-1",
    department: "Engineering",
    role: "Staff Engineer",
    separationType: "Resignation",
    resignationDate: "2026-11-01",
    lastWorkingDay: "2026-11-30",
    currentStep: "Resignation",
    status: "Notice period",
    handoverTo: "Grace Hopper",
  },
  {
    id: "case-clearance",
    employee: "Grace Hopper",
    employeeId: "emp-5",
    department: "Systems",
    role: "Principal Engineer",
    separationType: "Resignation",
    resignationDate: "2026-11-01",
    lastWorkingDay: "2026-11-30",
    currentStep: "Handover",
    status: "Clearance in progress",
    handoverTo: "Ada Lovelace",
  },
  {
    id: "case-settlement",
    employee: "Alan Turing",
    employeeId: "emp-2",
    department: "Research",
    role: "Lead Researcher",
    separationType: "Resignation",
    resignationDate: "2026-11-01",
    lastWorkingDay: "2026-11-30",
    currentStep: "Final settlement",
    status: "Settlement ready",
    settlementStatus: "submitted",
    settlement: {
      status: "submitted",
      earnings: [{ name: "Prorated salary", amount: 5000 }],
      deductions: [{ name: "Advance", amount: 500 }],
      notes: "Drafted by payroll",
    },
    handoverTo: "Grace Hopper",
  },
  {
    id: "case-completed",
    employee: "Katherine Johnson",
    employeeId: "emp-3",
    department: "Analytics",
    role: "Mathematician",
    separationType: "Retirement",
    resignationDate: "2026-10-01",
    lastWorkingDay: "2026-10-31",
    currentStep: "Access revoked",
    status: "Completed",
    settlementStatus: "approved",
    handoverTo: "—",
  },
  {
    id: "case-cancelled",
    employee: "Linus Torvalds",
    employeeId: "emp-4",
    department: "Platform",
    role: "Architect",
    separationType: "Resignation",
    resignationDate: "2026-11-05",
    lastWorkingDay: "2026-12-05",
    currentStep: "Resignation",
    status: "Cancelled",
    handoverTo: "—",
  },
];

describe("OffboardingCasesTable", () => {
  afterEach(() => {
    cleanup();
    acceptMutateAsync.mockClear();
    cancelMutateAsync.mockClear();
    saveSettlementMutateAsync.mockClear();
    submitSettlementMutateAsync.mockClear();
    approveSettlementMutateAsync.mockClear();
  });

  it("gates accept, settlement, and cancel actions by case status", () => {
    render(
      <OffboardingCasesTable
        cases={sampleCases}
        activeCaseId="case-notice"
        onSelectCase={vi.fn()}
      />,
    );

    // Settlement ready badge is rendered properly
    expect(
      screen.getAllByText("Settlement ready").length,
    ).toBeGreaterThanOrEqual(2);

    // Notice period: View, Accept, and Cancel are available; Settlement actions disabled until accepted
    expect(screen.getByTestId("action-case-notice-select_active")).toBeTruthy();
    expect(screen.getByTestId("action-case-notice-accept_case")).toBeTruthy();
    expect(
      screen.queryByTestId("action-case-notice-prepare_settlement"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-notice-submit_settlement"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-notice-approve_settlement"),
    ).toBeNull();
    expect(screen.getByTestId("action-case-notice-cancel_case")).toBeTruthy();

    // Clearance in progress: Accept disabled; Prepare/Submit Settlement and Cancel available
    expect(
      screen.queryByTestId("action-case-clearance-accept_case"),
    ).toBeNull();
    expect(
      screen.getByTestId("action-case-clearance-prepare_settlement"),
    ).toBeTruthy();
    expect(
      screen.getByTestId("action-case-clearance-submit_settlement"),
    ).toBeTruthy();
    expect(
      screen.queryByTestId("action-case-clearance-approve_settlement"),
    ).toBeNull();
    expect(
      screen.getByTestId("action-case-clearance-cancel_case"),
    ).toBeTruthy();

    // Settlement ready (submitted): Prepare & Approve available, Accept & Submit hidden
    expect(
      screen.queryByTestId("action-case-settlement-accept_case"),
    ).toBeNull();
    expect(
      screen.getByTestId("action-case-settlement-prepare_settlement"),
    ).toBeTruthy();
    expect(
      screen.queryByTestId("action-case-settlement-submit_settlement"),
    ).toBeNull();
    expect(
      screen.getByTestId("action-case-settlement-approve_settlement"),
    ).toBeTruthy();
    expect(
      screen.getByTestId("action-case-settlement-cancel_case"),
    ).toBeTruthy();

    // Completed & Cancelled: Settlement & Cancel actions are disabled
    expect(
      screen.queryByTestId("action-case-completed-prepare_settlement"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-completed-submit_settlement"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-completed-approve_settlement"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-completed-cancel_case"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-cancelled-prepare_settlement"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-cancelled-cancel_case"),
    ).toBeNull();

    // Filter by Settlement ready tab
    fireEvent.click(screen.getByRole("button", { name: "Settlement ready" }));
    expect(screen.getByTestId("row-case-settlement")).toBeTruthy();
    expect(screen.queryByTestId("row-case-notice")).toBeNull();
  });

  it("prompts for notes when accepting notice and sends notes to accept endpoint", async () => {
    render(
      <OffboardingCasesTable
        cases={sampleCases}
        activeCaseId="case-notice"
        onSelectCase={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId("action-case-notice-accept_case"));

    const modal = screen.getByTestId("mock-modal");
    const noteInput = within(modal).getByLabelText(
      "Acceptance Note (optional)",
    );
    fireEvent.change(noteInput, {
      target: { value: "Notice acknowledged by HR" },
    });

    fireEvent.click(
      within(modal).getByRole("button", { name: "Accept Notice" }),
    );

    await vi.waitFor(() =>
      expect(acceptMutateAsync).toHaveBeenCalledWith({
        id: "case-notice",
        notes: "Notice acknowledged by HR",
      }),
    );
  });

  it("saves and submits settlement from the settlement modal and approves with notes", async () => {
    render(
      <OffboardingCasesTable
        cases={sampleCases}
        activeCaseId="case-clearance"
        onSelectCase={vi.fn()}
      />,
    );

    // 1. Prepare & save+submit settlement on accepted case
    fireEvent.click(
      screen.getByTestId("action-case-clearance-prepare_settlement"),
    );

    const settlementModal = screen.getByTestId("mock-modal");
    fireEvent.change(
      within(settlementModal).getByPlaceholderText(
        "e.g. Prorated salary, Leave encashment",
      ),
      { target: { value: "Leave encashment" } },
    );
    fireEvent.change(
      within(settlementModal).getByLabelText("Earning amount 1"),
      {
        target: { value: "1200" },
      },
    );
    fireEvent.change(
      within(settlementModal).getByLabelText("Settlement Notes (optional)"),
      { target: { value: "Cleared by finance" } },
    );

    fireEvent.click(
      within(settlementModal).getByRole("button", { name: "Save & Submit" }),
    );

    await vi.waitFor(() =>
      expect(saveSettlementMutateAsync).toHaveBeenCalledWith({
        caseId: "case-clearance",
        earnings: [{ name: "Leave encashment", amount: 1200 }],
        deductions: [],
        notes: "Cleared by finance",
      }),
    );
    await vi.waitFor(() =>
      expect(submitSettlementMutateAsync).toHaveBeenCalledWith(
        "case-clearance",
      ),
    );

    // 2. Direct Submit Settlement row action
    submitSettlementMutateAsync.mockClear();
    fireEvent.click(
      screen.getByTestId("action-case-clearance-submit_settlement"),
    );
    await vi.waitFor(() =>
      expect(submitSettlementMutateAsync).toHaveBeenCalledWith(
        "case-clearance",
      ),
    );

    // 3. Approve Settlement with notes
    fireEvent.click(
      screen.getByTestId("action-case-settlement-approve_settlement"),
    );
    const actionModal = screen.getByTestId("mock-modal");
    fireEvent.change(
      within(actionModal).getByLabelText("Approval Note (optional)"),
      { target: { value: "Approved for payout" } },
    );
    fireEvent.click(
      within(actionModal).getByRole("button", { name: "Approve Settlement" }),
    );

    await vi.waitFor(() =>
      expect(approveSettlementMutateAsync).toHaveBeenCalledWith({
        caseId: "case-settlement",
        notes: "Approved for payout",
      }),
    );
  });

  it("requires a cancellation reason and sends it to cancel endpoint", async () => {
    render(
      <OffboardingCasesTable
        cases={sampleCases}
        activeCaseId="case-notice"
        onSelectCase={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId("action-case-notice-cancel_case"));

    const modal = screen.getByTestId("mock-modal");
    fireEvent.click(
      within(modal).getByRole("button", { name: "Cancel Offboarding" }),
    );
    expect(
      within(modal).getByText(
        "Please provide a cancellation reason before continuing.",
      ),
    ).toBeTruthy();
    expect(cancelMutateAsync).not.toHaveBeenCalled();

    const reasonInput = within(modal).getByLabelText("Cancellation Reason *");
    fireEvent.change(reasonInput, {
      target: { value: "Employee withdrew resignation" },
    });

    fireEvent.click(
      within(modal).getByRole("button", { name: "Cancel Offboarding" }),
    );

    await vi.waitFor(() =>
      expect(cancelMutateAsync).toHaveBeenCalledWith({
        id: "case-notice",
        reason: "Employee withdrew resignation",
      }),
    );
  });
});
