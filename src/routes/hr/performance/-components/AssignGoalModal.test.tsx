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
import AssignGoalModal, { type AssignmentMode } from "./AssignGoalModal";
import type { PerformanceCycle } from "@/api/performanceApi";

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

const cycles: PerformanceCycle[] = [
  {
    id: "cyc-1",
    name: "Q4 2026 Review",
    startDate: "2026-10-01",
    endDate: "2026-12-31",
    dueDate: "2026-12-20",
  },
  {
    id: "cyc-2",
    name: "Q1 2027 Review",
    startDate: "2027-01-01",
    endDate: "2027-03-31",
    dueDate: "2027-03-20",
  },
];

const employees = [
  { id: "emp-1", name: "Ada Lovelace" },
  { id: "emp-2", name: "Grace Hopper" },
];

const renderModal = (
  onClose = vi.fn(),
  initialMode: AssignmentMode = "single",
) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AssignGoalModal
        isOpen={true}
        onClose={onClose}
        cycles={cycles}
        cycle={cycles[0]}
        employees={employees}
        initialMode={initialMode}
      />
    </QueryClientProvider>,
  );
};

describe("AssignGoalModal", () => {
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

  it("loads cycle goals, displays allocated/remaining weight per employee, limits weight field, and validates max", async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url === "/performance/cycles/cyc-1/goals") {
        return {
          data: [
            {
              goal: {
                id: "g-1",
                cycleId: "cyc-1",
                employeeId: "emp-1",
                title: "Deliver QA Suite",
                category: "Delivery",
                weight: 60,
              },
            },
            {
              goal: {
                id: "g-2",
                cycleId: "cyc-1",
                employeeId: "emp-1",
                title: "Reduce Bug Rate",
                category: "Quality",
                weight: 25,
              },
            },
            {
              goal: {
                id: "g-3",
                cycleId: "cyc-1",
                employeeId: "emp-2",
                title: "Backend Uptime",
                category: "Engineering",
                weight: 100,
              },
            },
          ],
        };
      }
      return { data: [] };
    });

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { id: "g-new" },
    });

    const onClose = vi.fn();
    renderModal(onClose);

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        "/performance/cycles/cyc-1/goals",
        expect.any(Object),
      );
    });

    // emp-1 has 60 + 25 = 85% allocated, 15% remaining
    expect(await screen.findByText("Allocated: 85%")).toBeTruthy();
    expect(screen.getByText("Remaining: 15%")).toBeTruthy();
    expect(screen.getByText("Deliver QA Suite")).toBeTruthy();
    expect(screen.getByText("Reduce Bug Rate")).toBeTruthy();

    const weightInput = screen.getByLabelText(
      /Weight \(%\)/i,
    ) as HTMLInputElement;
    expect(weightInput.max).toBe("15");
    // Default weight clamps from 25 down to 15 remaining
    expect(weightInput.value).toBe("15");

    // Trying to enter > remaining shows error and disables submit
    fireEvent.change(weightInput, { target: { value: "20" } });
    expect(
      screen.getByText(/Exceeds remaining 15% \(total would be 105%\)/i),
    ).toBeTruthy();
    const submitBtn = screen.getByRole("button", {
      name: /Assign goal/i,
    }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    // Switch to emp-2 who already has 100% allocated
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "emp-2" } });

    expect(await screen.findByText("Allocated: 100%")).toBeTruthy();
    expect(screen.getByText("Remaining: 0%")).toBeTruthy();
    expect(
      screen.getByText(/100% weight is already allocated for this employee/i),
    ).toBeTruthy();
    expect(weightInput.disabled).toBe(true);
    expect(submitBtn.disabled).toBe(true);

    // Switch back to emp-1 and submit valid remaining 15%
    fireEvent.change(selects[0], { target: { value: "emp-1" } });
    expect(await screen.findByText("Remaining: 15%")).toBeTruthy();
    expect(weightInput.value).toBe("15");

    fireEvent.change(
      screen.getByPlaceholderText(/Grow Q4 revenue to 180000000/i),
      { target: { value: "Mentor Junior QA" } },
    );
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 100 or 95/i), {
      target: { value: "100" },
    });

    expect(submitBtn.disabled).toBe(false);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/performance/cycles/cyc-1/goals",
        expect.objectContaining({
          employeeId: "emp-1",
          title: "Mentor Junior QA",
          targetValue: 100,
          weight: 15,
        }),
        expect.any(Object),
      );
    });

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("supports bulk mode, validates roster headroom, and submits POST /performance/cycles/:cycleId/goals/bulk without employeeId", async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url === "/performance/cycles/cyc-1/goals") {
        return {
          data: [
            {
              goal: {
                id: "g-1",
                cycleId: "cyc-1",
                employeeId: "emp-1",
                title: "Pipeline Growth",
                category: "Business",
                weight: 40,
              },
            },
            {
              goal: {
                id: "g-2",
                cycleId: "cyc-1",
                employeeId: "emp-2",
                title: "Uptime SLA",
                category: "Process",
                weight: 80,
              },
            },
          ],
        };
      }
      return { data: [] };
    });

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { data: { createdCount: 2 } },
    });

    const onClose = vi.fn();
    renderModal(onClose, "bulk");

    expect(await screen.findByText("Peak Allocated: 80%")).toBeTruthy();
    expect(screen.getByText("Max Shared Weight: 20%")).toBeTruthy();
    expect(screen.getByText("Every employee in cycle roster")).toBeTruthy();

    const weightInput = screen.getByLabelText(
      /Weight \(%\)/i,
    ) as HTMLInputElement;
    expect(weightInput.max).toBe("20");
    expect(weightInput.value).toBe("20");

    // Exceeding 20% highlights Grace Hopper (80%) as conflicting member and disables submit
    fireEvent.change(weightInput, { target: { value: "25" } });
    expect(
      screen.getByText(/Exceeds remaining 20% \(total would be 105%\)/i),
    ).toBeTruthy();
    expect(screen.getByText("Grace Hopper:")).toBeTruthy();

    const submitBtn = screen.getByRole("button", {
      name: /Assign to all employees/i,
    }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    // Adjust to valid shared weight 20% and submit
    fireEvent.change(weightInput, { target: { value: "20" } });
    fireEvent.change(
      screen.getByPlaceholderText(/Grow Q4 revenue to 180000000/i),
      { target: { value: "Security Compliance Training" } },
    );
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 100 or 95/i), {
      target: { value: "100" },
    });

    expect(submitBtn.disabled).toBe(false);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/performance/cycles/cyc-1/goals/bulk",
        expect.objectContaining({
          title: "Security Compliance Training",
          targetValue: 100,
          weight: 20,
        }),
        expect.any(Object),
      );
    });

    const bulkBody = vi.mocked(apiClient.post).mock.calls[0]?.[1] as Record<
      string,
      unknown
    >;
    expect(bulkBody.employeeId).toBeUndefined();

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
