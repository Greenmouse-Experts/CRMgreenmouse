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
import { toast } from "sonner";
import EditGoalWeightModal from "./EditGoalWeightModal";
import type { TeamGoal } from "./types";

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

const sampleGoals: TeamGoal[] = [
  {
    id: "g-1",
    employeeId: "emp-1",
    cycleId: "cyc-1",
    title: "Deliver QA Suite",
    progress: 50,
    assignedTo: "Ada Lovelace",
    cycle: "Q4 2026 Review",
    weight: 30,
  },
  {
    id: "g-2",
    employeeId: "emp-1",
    cycleId: "cyc-1",
    title: "Reduce Bug Rate",
    progress: 20,
    assignedTo: "Ada Lovelace",
    cycle: "Q4 2026 Review",
    weight: 45,
  },
  {
    id: "g-3",
    employeeId: "emp-2",
    cycleId: "cyc-1",
    title: "Another Employee Goal",
    progress: 10,
    assignedTo: "Grace Hopper",
    cycle: "Q4 2026 Review",
    weight: 80,
  },
];

const renderModal = (
  goal: TeamGoal | null = sampleGoals[0],
  onClose = vi.fn(),
) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return {
    onClose,
    ...render(
      <QueryClientProvider client={queryClient}>
        <EditGoalWeightModal
          isOpen={Boolean(goal)}
          goal={goal}
          allGoals={sampleGoals}
          onClose={onClose}
        />
      </QueryClientProvider>,
    ),
  };
};

describe("EditGoalWeightModal", () => {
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

  it("computes remaining budget from same employee goals, validates limits, and submits PATCH weight", async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce({
      data: { data: { id: "g-1", weight: 55 } },
    } as any);

    const { onClose } = renderModal();

    expect(screen.getByText("Other goals: 45%")).toBeTruthy();
    expect(screen.getByText("Max allowed: 55%")).toBeTruthy();
    expect(screen.getByText("Reduce Bug Rate")).toBeTruthy();
    expect(screen.queryByText("Another Employee Goal")).toBeNull();

    const input = screen.getByLabelText(/New Weight/i) as HTMLInputElement;
    expect(input.value).toBe("30");

    fireEvent.change(input, { target: { value: "60" } });
    expect(
      screen.getByText(/Exceeds available 55% \(total would be 105%\)/i),
    ).toBeTruthy();

    fireEvent.change(input, { target: { value: "0" } });
    expect(screen.getByText(/Weight must be at least 0\.01%/i)).toBeTruthy();

    fireEvent.change(input, { target: { value: "55" } });
    expect(
      screen.getByText(/Total with this update: 100% \/ 100%/i),
    ).toBeTruthy();

    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith(
        "/performance/goals/g-1/weight",
        { weight: 55 },
        { headers: { Authorization: "Bearer test-token-123" } },
      );
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("shows validation error toast if submitted with invalid weight directly", async () => {
    renderModal();

    const input = screen.getByLabelText(/New Weight/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "70" } });
    fireEvent.submit(input.closest("form")!);

    expect(toast.error).toHaveBeenCalledWith(
      "Weight cannot exceed 55% (45% allocated to other goals).",
    );
    expect(apiClient.patch).not.toHaveBeenCalled();
  });
});
