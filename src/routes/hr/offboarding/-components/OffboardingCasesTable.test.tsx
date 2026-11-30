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

vi.mock("@/api/offboardingApi", () => ({
  useAcceptOffboardingCase: () => ({
    mutateAsync: acceptMutateAsync,
    isPending: false,
  }),
  useCancelOffboardingCase: () => ({
    mutateAsync: cancelMutateAsync,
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
    currentStep: "Exit interview",
    status: "Completed",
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
  });

  it("gates row actions by case status and renders Settlement ready tab/badge", () => {
    render(
      <OffboardingCasesTable
        cases={sampleCases}
        activeCaseId="case-notice"
        onSelectCase={vi.fn()}
      />,
    );

    // Settlement ready badge is rendered properly (not falling back to Clearance in progress)
    expect(
      screen.getAllByText("Settlement ready").length,
    ).toBeGreaterThanOrEqual(2);

    // Notice period: View, Accept Notice, and Cancel Offboarding are all available
    expect(screen.getByTestId("action-case-notice-select_active")).toBeTruthy();
    expect(screen.getByTestId("action-case-notice-accept_case")).toBeTruthy();
    expect(screen.getByTestId("action-case-notice-cancel_case")).toBeTruthy();

    // Settlement ready: Accept Notice is disabled, Cancel Offboarding is available
    expect(
      screen.queryByTestId("action-case-settlement-accept_case"),
    ).toBeNull();
    expect(
      screen.getByTestId("action-case-settlement-cancel_case"),
    ).toBeTruthy();

    // Completed & Cancelled: neither Accept Notice nor Cancel Offboarding is available
    expect(
      screen.queryByTestId("action-case-completed-accept_case"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-completed-cancel_case"),
    ).toBeNull();
    expect(
      screen.queryByTestId("action-case-cancelled-accept_case"),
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
    // Submitting without a reason shows validation error and does not call API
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
