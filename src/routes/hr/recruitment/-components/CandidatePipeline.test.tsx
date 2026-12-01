// @vitest-environment jsdom
import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ReactNode,
} from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CandidatePipeline from "./CandidatePipeline";
import CandidateDetailModal from "./CandidateDetailModal";
import CreateOfferModal from "./CreateOfferModal";
import OfferFlowModal from "./OfferFlowModal";
import ConvertToEmployeeModal from "./ConvertToEmployeeModal";
import type { Candidate } from "./types";
import type { OfferDetails } from "./mappers";

const toastSuccessMock = vi.fn();

vi.mock("@/components/DialogModal", () => ({
  default: forwardRef(
    (
      {
        children,
        title,
      }: {
        children: ReactNode;
        title?: ReactNode;
      },
      ref,
    ) => {
      const [open, setOpen] = useState(false);
      useImperativeHandle(ref, () => ({
        open: () => setOpen(true),
        close: () => setOpen(false),
      }));
      if (!open) return null;
      return (
        <div role="dialog">
          <div>{title}</div>
          {children}
        </div>
      );
    },
  ),
}));

vi.mock("@/components/inputs/SimpleSelect", () => ({
  default: ({
    route,
    value,
    onChange,
    label,
    render: renderItem,
  }: {
    route: string;
    value: string;
    onChange: (val: string) => void;
    label?: string;
    render: (item: any, index: number) => ReactNode;
  }) => {
    const items =
      route === "/employees"
        ? [{ id: "emp-mgr-1", firstName: "Grace", lastName: "Hopper" }]
        : [];
    return (
      <div>
        {label && <label>{label}</label>}
        <select
          data-route={route}
          aria-label={label ?? "Simple select"}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          {items.map((item, idx) => renderItem(item, idx))}
        </select>
      </div>
    );
  },
}));

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: vi.fn(),
  },
}));

const sampleCandidates: Candidate[] = [
  {
    id: "app-1",
    name: "Ada Lovelace",
    role: "QA Engineer",
    stage: "Applied",
    score: 88,
    email: "ada@example.com",
  },
  {
    id: "app-2",
    name: "Grace Hopper",
    role: "Backend Engineer",
    stage: "Screening",
    score: 92,
    email: "grace@example.com",
  },
];

describe("CandidatePipeline & Offer Flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows loading state while advancing and keeps server stage when parent state does not change", () => {
    const onAdvanceStage = vi.fn();
    const { rerender } = render(
      <CandidatePipeline
        candidates={sampleCandidates}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
        advancingCandidateId={null}
      />,
    );

    const advanceButtons = screen.getAllByRole("button", { name: /Advance/i });
    fireEvent.click(advanceButtons[0]);
    expect(onAdvanceStage).toHaveBeenCalledWith("app-1", "Screening");

    rerender(
      <CandidatePipeline
        candidates={sampleCandidates}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
        advancingCandidateId="app-1"
      />,
    );

    const advancingBtn = screen.getByRole("button", { name: /Advancing/i });
    expect((advancingBtn as HTMLButtonElement).disabled).toBe(true);
    const otherBtn = screen.getByRole("button", { name: /^Advance$/i });
    expect((otherBtn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText("Applied").length).toBe(2);
  });

  it("renders 'Create offer' action for candidates in Assessment stage", () => {
    const onAdvanceStage = vi.fn();
    const assessmentCandidate: Candidate = {
      id: "app-3",
      name: "Alan Turing",
      role: "Security Engineer",
      stage: "Assessment",
      score: 95,
      email: "alan@example.com",
    };

    render(
      <CandidatePipeline
        candidates={[...sampleCandidates, assessmentCandidate]}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
      />,
    );

    const createOfferBtn = screen.getByRole("button", {
      name: /Create offer/i,
    });
    fireEvent.click(createOfferBtn);
    expect(onAdvanceStage).toHaveBeenCalledWith("app-3", "Offer");
  });

  it("renders status-aware offer actions ('Approve offer', 'Send offer', 'Offer decision', 'Convert to employee') in CandidatePipeline", () => {
    const onAdvanceStage = vi.fn();
    const offerCandidate: Candidate = {
      id: "app-4",
      name: "Margaret Hamilton",
      role: "Systems Architect",
      stage: "Offer",
      score: 98,
      email: "margaret@example.com",
    };

    const { rerender } = render(
      <CandidatePipeline
        candidates={[offerCandidate]}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
      />,
    );

    const approveBtn = screen.getByRole("button", {
      name: /Approve offer/i,
    });
    fireEvent.click(approveBtn);
    expect(onAdvanceStage).toHaveBeenCalledWith("app-4", "Hired");

    rerender(
      <CandidatePipeline
        candidates={[offerCandidate]}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
        offerStatusByCandidateId={{ "app-4": "approved" }}
      />,
    );

    expect(screen.getByText("Approved")).toBeTruthy();
    const sendBtn = screen.getByRole("button", { name: /Send offer/i });
    fireEvent.click(sendBtn);
    expect(onAdvanceStage).toHaveBeenCalledWith("app-4", "Hired");

    rerender(
      <CandidatePipeline
        candidates={[offerCandidate]}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
        offerStatusByCandidateId={{ "app-4": "sent" }}
      />,
    );

    expect(screen.getByText("Sent")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Offer decision/i }),
    ).toBeTruthy();

    rerender(
      <CandidatePipeline
        candidates={[offerCandidate]}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={onAdvanceStage}
        offerStatusByCandidateId={{ "app-4": "accepted" }}
      />,
    );

    expect(screen.getByText("Accepted")).toBeTruthy();
    const convertBtn = screen.getByRole("button", {
      name: /Convert to employee/i,
    });
    fireEvent.click(convertBtn);
    expect(onAdvanceStage).toHaveBeenCalledWith("app-4", "Hired");
  });

  it("filters candidates by search term", () => {
    render(
      <CandidatePipeline
        candidates={sampleCandidates}
        onSelectCandidate={vi.fn()}
        onAdvanceStage={vi.fn()}
      />,
    );

    const input = screen.getByLabelText("Search candidates");
    fireEvent.change(input, { target: { value: "Grace" } });

    expect(screen.queryByText("Ada Lovelace")).toBeNull();
    expect(screen.getByText("Grace Hopper")).toBeTruthy();
  });

  it("keeps current stage highlighted and avoids success toast when stage update fails in CandidateDetailModal", async () => {
    const onUpdateStage = vi.fn().mockResolvedValue(false);

    render(
      <CandidateDetailModal
        candidate={sampleCandidates[0]}
        isOpen={true}
        onClose={vi.fn()}
        onUpdateStage={onUpdateStage}
      />,
    );

    const interviewBtn = screen.getByRole("button", { name: "Interview" });
    fireEvent.click(interviewBtn);

    await waitFor(() => {
      expect(onUpdateStage).toHaveBeenCalledWith("app-1", "Interview");
    });

    expect(toastSuccessMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Applied" }).className).toContain(
      "bg-primary",
    );
    expect(interviewBtn.className).not.toContain("bg-primary");
  });

  it("submits create offer payload and closes on success, or stays open on error", async () => {
    const assessmentCandidate: Candidate = {
      id: "app-3",
      name: "Alan Turing",
      role: "Security Engineer",
      stage: "Assessment",
      score: 95,
    };

    const onClose = vi.fn();
    const onCreateOffer = vi.fn().mockRejectedValueOnce(new Error("API error"));

    const { container } = render(
      <CreateOfferModal
        candidate={assessmentCandidate}
        isOpen={true}
        onClose={onClose}
        onCreateOffer={onCreateOffer}
      />,
    );

    expect(screen.getByText("Alan Turing")).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText("e.g. 250000"), {
      target: { value: "350000" },
    });

    const dateInputs = container.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: "2026-12-01" } });
    fireEvent.change(dateInputs[1], { target: { value: "2026-12-15" } });

    fireEvent.change(
      screen.getByPlaceholderText(/Probation period, benefits/i),
      { target: { value: "Standard 3-month probation" } },
    );

    const submitBtn = screen.getByRole("button", { name: /Create offer/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onCreateOffer).toHaveBeenCalledWith({
        applicationId: "app-3",
        salaryAmount: 350000,
        salaryCurrency: "NGN",
        salaryPeriod: "monthly",
        startDate: "2026-12-01",
        expiresAt: "2026-12-15",
        terms: "Standard 3-month probation",
      });
    });

    expect(onClose).not.toHaveBeenCalled();

    onCreateOffer.mockResolvedValueOnce({ id: "offer-1" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("progresses OfferFlowModal through approve -> send -> accept/decline -> convert to employee", async () => {
    const offerCandidate: Candidate = {
      id: "app-4",
      name: "Margaret Hamilton",
      role: "Systems Architect",
      stage: "Offer",
      score: 98,
    };

    const baseOffer: OfferDetails = {
      id: "offer-4",
      applicationId: "app-4",
      status: "pending",
      salaryAmount: 500000,
      salaryCurrency: "NGN",
      salaryPeriod: "monthly",
      startDate: "2026-12-10",
      expiresAt: "2026-12-24",
      terms: "Standard probation",
    };

    const onDecideOffer = vi.fn().mockResolvedValue({});
    const onConvertToEmployeeClick = vi.fn();

    const { rerender } = render(
      <OfferFlowModal
        candidate={offerCandidate}
        offer={baseOffer}
        isOpen={true}
        onClose={vi.fn()}
        onDecideOffer={onDecideOffer}
        onConvertToEmployeeClick={onConvertToEmployeeClick}
      />,
    );

    expect(screen.getByText("NGN 500,000 / monthly")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Approve offer/i }));
    expect(onDecideOffer).toHaveBeenCalledWith("offer-4", "approve");

    rerender(
      <OfferFlowModal
        candidate={offerCandidate}
        offer={{ ...baseOffer, status: "approved" }}
        isOpen={true}
        onClose={vi.fn()}
        onDecideOffer={onDecideOffer}
        onConvertToEmployeeClick={onConvertToEmployeeClick}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Send offer/i }));
    expect(onDecideOffer).toHaveBeenCalledWith("offer-4", "send");

    rerender(
      <OfferFlowModal
        candidate={offerCandidate}
        offer={{ ...baseOffer, status: "sent" }}
        isOpen={true}
        onClose={vi.fn()}
        onDecideOffer={onDecideOffer}
        onConvertToEmployeeClick={onConvertToEmployeeClick}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Mark accepted/i }));
    expect(onDecideOffer).toHaveBeenCalledWith("offer-4", "accept");

    fireEvent.click(screen.getByRole("button", { name: /Decline/i }));
    expect(onDecideOffer).toHaveBeenCalledWith("offer-4", "decline");

    rerender(
      <OfferFlowModal
        candidate={offerCandidate}
        offer={{ ...baseOffer, status: "accepted" }}
        isOpen={true}
        onClose={vi.fn()}
        onDecideOffer={onDecideOffer}
        onConvertToEmployeeClick={onConvertToEmployeeClick}
      />,
    );

    const convertBtn = screen.getByRole("button", {
      name: /Convert to employee/i,
    });
    fireEvent.click(convertBtn);
    expect(onConvertToEmployeeClick).toHaveBeenCalledTimes(1);
  });

  it("submits ConvertToEmployeeModal payload prefilled from offer, loads employees via SimpleSelect, and handles success/error", async () => {
    const acceptedCandidate: Candidate = {
      id: "app-4",
      name: "Margaret Hamilton",
      role: "Systems Architect",
      stage: "Offer",
      score: 98,
    };

    const acceptedOffer: OfferDetails = {
      id: "offer-4",
      applicationId: "app-4",
      status: "accepted",
      startDate: "2026-12-10T00:00:00.000Z",
    };

    const onClose = vi.fn();
    const onConvertToEmployee = vi
      .fn()
      .mockRejectedValueOnce(new Error("Convert failed"));

    const { container } = render(
      <ConvertToEmployeeModal
        candidate={acceptedCandidate}
        offer={acceptedOffer}
        isOpen={true}
        onClose={onClose}
        onConvertToEmployee={onConvertToEmployee}
        defaultWorkLocation="Lagos"
      />,
    );

    const dateInput = container.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    expect(dateInput.value).toBe("2026-12-10");

    const managerSelect = screen.getByLabelText(
      "Manager (optional)",
    ) as HTMLSelectElement;
    expect(managerSelect.getAttribute("data-route")).toBe("/employees");

    const selects = container.querySelectorAll("select");
    fireEvent.change(selects[0], { target: { value: "Contract" } });
    fireEvent.change(managerSelect, { target: { value: "emp-mgr-1" } });

    const locationInput = screen.getByPlaceholderText("e.g. Lagos, Remote");
    fireEvent.change(locationInput, { target: { value: "Abuja" } });

    const checkbox = container.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(false);

    const submitBtn = screen.getByRole("button", {
      name: /Convert to employee/i,
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onConvertToEmployee).toHaveBeenCalledWith({
        id: "app-4",
        startDate: "2026-12-10",
        contractType: "Contract",
        managerId: "emp-mgr-1",
        workLocation: "Abuja",
        needsSystemAccount: false,
      });
    });

    expect(onClose).not.toHaveBeenCalled();

    onConvertToEmployee.mockResolvedValueOnce({ id: "emp-1" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
