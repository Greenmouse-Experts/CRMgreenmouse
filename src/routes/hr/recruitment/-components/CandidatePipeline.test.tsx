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
import type { Candidate } from "./types";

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

describe("CandidatePipeline & CandidateDetailModal API sync", () => {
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

  it("renders 'Approve offer' action for candidates in Offer stage and advances to Hired", () => {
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
        advancingCandidateId="app-4"
      />,
    );

    const approvingBtn = screen.getByRole("button", { name: /Approving/i });
    expect((approvingBtn as HTMLButtonElement).disabled).toBe(true);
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
});
