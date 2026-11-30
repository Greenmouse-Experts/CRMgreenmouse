// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/api/simpleApi";
import HrAppraisalModal from "./HrAppraisalModal";
import type { AppraisalRecord } from "./types";

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({ accessToken: "test-token-123" }),
}));

vi.mock("@/api/simpleApi", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock("sonner", () => ({
  toast: {
    promise: (p: Promise<unknown>) => ({
      unwrap: () => p,
    }),
    success: vi.fn(),
    error: vi.fn(),
  },
  Toaster: () => null,
}));

const renderModal = (appraisal: AppraisalRecord) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <HrAppraisalModal isOpen onClose={() => {}} appraisal={appraisal} />
    </QueryClientProvider>,
  );
};

describe("HrAppraisalModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute("open");
    });
  });

  afterEach(() => {
    cleanup();
  });

  const sampleAppraisal: AppraisalRecord = {
    id: "apr-101",
    employee: "Amara Okafor",
    reviewer: "Grace Danjuma",
    rating: "4.2",
    status: "In Progress",
    rawStatus: "manager_review",
    cycle: "Q4 2026",
    selfScore: "4.0",
    managerScore: "4.2",
    selfAssessment: "Completed Q4 deliverables",
    managerComments: "Consistent delivery",
  };

  it("loads calibration history and submits manager review, calibration, self-assessment, and sign-off", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        data: [
          {
            id: "cal-1",
            rating: 4.3,
            reason: "Departmental benchmark alignment",
            createdAt: "2026-11-28T10:00:00Z",
          },
        ],
      },
    } as any);
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { data: { ok: true } },
    } as any);

    renderModal(sampleAppraisal);

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        "/performance/appraisals/apr-101/calibration-history",
        { headers: { Authorization: "Bearer test-token-123" } },
      );
    });
    expect(
      await screen.findByText(/Departmental benchmark alignment/),
    ).toBeTruthy();

    // 1. Manager review
    fireEvent.click(screen.getByRole("tab", { name: "Manager Review" }));
    fireEvent.change(screen.getByLabelText("Manager Rating (1–5)"), {
      target: { value: "4.5" },
    });
    fireEvent.change(screen.getByLabelText("Manager Comments"), {
      target: { value: "Strong leadership" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Submit Manager Review" }),
    );
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/performance/appraisals/apr-101/manager-review",
        { rating: 4.5, comments: "Strong leadership" },
        { headers: { Authorization: "Bearer test-token-123" } },
      );
    });

    // 2. Calibration
    fireEvent.click(screen.getByRole("tab", { name: "Calibration" }));
    fireEvent.change(screen.getByLabelText("Calibrated Rating (1–5)"), {
      target: { value: "4.4" },
    });
    fireEvent.change(screen.getByLabelText("Calibration Reason"), {
      target: { value: "Cross-team normalization" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Calibration" }));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/performance/appraisals/apr-101/calibration",
        { rating: 4.4, reason: "Cross-team normalization" },
        { headers: { Authorization: "Bearer test-token-123" } },
      );
    });

    // 3. Self-Assessment
    fireEvent.click(screen.getByRole("tab", { name: "Self-Assessment" }));
    fireEvent.change(screen.getByLabelText("Self Rating (1–5)"), {
      target: { value: "4.1" },
    });
    fireEvent.change(screen.getByLabelText("Self-Assessment Notes"), {
      target: { value: "Delivered all key results" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Submit Self-Assessment" }),
    );
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/performance/appraisals/apr-101/self-assessment",
        { rating: 4.1, assessment: "Delivered all key results" },
        { headers: { Authorization: "Bearer test-token-123" } },
      );
    });

    // 4. Sign-Off
    fireEvent.click(screen.getByRole("tab", { name: "Sign-Off" }));
    fireEvent.change(screen.getByLabelText("Final Sign-Off Feedback"), {
      target: { value: "Approved and closed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign Off Review" }));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/performance/appraisals/apr-101/sign-off",
        { feedback: "Approved and closed" },
        { headers: { Authorization: "Bearer test-token-123" } },
      );
    });
  });
});
