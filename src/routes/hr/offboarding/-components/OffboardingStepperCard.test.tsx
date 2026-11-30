// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OffboardingStepperCard from "./OffboardingStepperCard";
import type { OffboardingCase } from "./types";

const acceptMutateAsync = vi.fn().mockResolvedValue({});
const submitSettlementMutateAsync = vi.fn().mockResolvedValue({});
const approveSettlementMutateAsync = vi.fn().mockResolvedValue({});
const authorizeRevocationMutateAsync = vi.fn().mockResolvedValue({});

vi.mock("@/api/offboardingApi", () => ({
  useAcceptOffboardingCase: () => ({
    mutateAsync: acceptMutateAsync,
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
  useAuthorizeOffboardingRevocation: () => ({
    mutateAsync: authorizeRevocationMutateAsync,
    isPending: false,
  }),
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

const noticeCase: OffboardingCase = {
  id: "case-notice",
  employee: "Grace Hopper",
  employeeId: "emp-2",
  department: "Engineering",
  role: "Principal Engineer",
  separationType: "Resignation",
  resignationDate: "2026-11-01",
  lastWorkingDay: "2026-11-30",
  currentStep: "Resignation",
  status: "Notice period",
  handoverTo: "Ada Lovelace",
};

const submittedSettlementCase: OffboardingCase = {
  id: "case-1",
  employee: "Ada Lovelace",
  employeeId: "emp-1",
  department: "Engineering",
  role: "Staff Engineer",
  separationType: "Resignation",
  resignationDate: "2026-11-01",
  lastWorkingDay: "2026-11-30",
  currentStep: "Final settlement",
  status: "Settlement ready",
  settlementStatus: "submitted",
  completedStages: ["exit_recorded", "accepted"],
  handoverTo: "Grace Hopper",
};

const approvedSettlementCase: OffboardingCase = {
  ...submittedSettlementCase,
  settlementStatus: "approved",
  completedStages: [
    "exit_recorded",
    "accepted",
    "handover",
    "asset_return",
    "clearance",
    "final_settlement",
  ],
  currentStep: "Access revoked",
};

describe("OffboardingStepperCard", () => {
  afterEach(() => {
    cleanup();
    acceptMutateAsync.mockClear();
    submitSettlementMutateAsync.mockClear();
    approveSettlementMutateAsync.mockClear();
    authorizeRevocationMutateAsync.mockClear();
  });

  it("opens notes modal when accepting notice and hides settlement/revocation until accepted", async () => {
    render(
      <OffboardingStepperCard
        activeCase={noticeCase}
        allCases={[noticeCase]}
        onSelectCase={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Submit Settlement" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Authorize Revocation" }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Accept Notice" }));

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

  it("opens notes modal when approving settlement and gates revocation until approved", async () => {
    const { rerender } = render(
      <OffboardingStepperCard
        activeCase={submittedSettlementCase}
        allCases={[submittedSettlementCase]}
        onSelectCase={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Authorize Revocation" }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Approve Settlement" }));

    const modal = screen.getByTestId("mock-modal");
    const noteInput = within(modal).getByLabelText("Approval Note (optional)");
    fireEvent.change(noteInput, {
      target: { value: "Verified final payroll and leave payout" },
    });

    fireEvent.click(
      within(modal).getByRole("button", { name: "Approve Settlement" }),
    );

    await vi.waitFor(() =>
      expect(approveSettlementMutateAsync).toHaveBeenCalledWith({
        caseId: "case-1",
        notes: "Verified final payroll and leave payout",
      }),
    );

    rerender(
      <OffboardingStepperCard
        activeCase={approvedSettlementCase}
        allCases={[approvedSettlementCase]}
        onSelectCase={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Authorize Revocation" }),
    ).toBeTruthy();
  });
});
