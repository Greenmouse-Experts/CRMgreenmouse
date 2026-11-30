// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "./simpleApi";
import {
  useCreatePerformanceGoal,
  usePerformanceAppraisals,
  usePerformanceCycles,
  usePerformanceGoals,
  usePerformanceMineOverview,
} from "./performanceApi";

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({ accessToken: "test-token-123" }),
}));

vi.mock("./simpleApi", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

describe("performanceApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches performance cycles with ES auth import (no CommonJS require)", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "cycle-1",
            name: "Q4 2026",
            startDate: "2026-10-01",
            endDate: "2026-12-31",
            dueDate: "2026-12-20",
            status: "goal_setting",
          },
        ],
      },
    } as any);

    const { result } = renderHook(() => usePerformanceCycles(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiClient.get).toHaveBeenCalledWith("/performance/cycles", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data?.[0].id).toBe("cycle-1");
  });

  it("fetches goals, appraisals, and my overview using Postman endpoints", async () => {
    vi.mocked(apiClient.get)
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              id: "goal-1",
              employeeId: "emp-1",
              title: "Ship v2",
              category: "Delivery",
            },
          ],
        },
      } as any)
      .mockResolvedValueOnce({
        data: {
          appraisals: [{ id: "app-1", employee: "Jane", status: "Pending" }],
        },
      } as any)
      .mockResolvedValueOnce({
        data: { data: { completedGoals: 3 } },
      } as any);

    const wrapper = createWrapper();
    const goalsHook = renderHook(() => usePerformanceGoals("cycle-1"), {
      wrapper,
    });
    const appraisalsHook = renderHook(() => usePerformanceAppraisals(), {
      wrapper,
    });
    const overviewHook = renderHook(() => usePerformanceMineOverview(), {
      wrapper,
    });

    await waitFor(() => {
      expect(goalsHook.result.current.isSuccess).toBe(true);
      expect(appraisalsHook.result.current.isSuccess).toBe(true);
      expect(overviewHook.result.current.isSuccess).toBe(true);
    });

    expect(apiClient.get).toHaveBeenCalledWith(
      "/performance/cycles/cycle-1/goals",
      {
        headers: { Authorization: "Bearer test-token-123" },
      },
    );
    expect(apiClient.get).toHaveBeenCalledWith("/performance/appraisals", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(apiClient.get).toHaveBeenCalledWith("/performance/mine/overview", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(overviewHook.result.current.data).toEqual({ completedGoals: 3 });
  });

  it("creates a goal for a cycle via POST /performance/cycles/:cycleId/goals", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { data: { id: "goal-new", title: "Close 10 Deals" } },
    } as any);

    const { result } = renderHook(() => useCreatePerformanceGoal(), {
      wrapper: createWrapper(),
    });

    const created = await result.current.mutateAsync({
      cycleId: "cycle-1",
      employeeId: "emp-1",
      title: "Close 10 Deals",
      category: "Sales",
      weight: 25,
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/performance/cycles/cycle-1/goals",
      {
        employeeId: "emp-1",
        title: "Close 10 Deals",
        category: "Sales",
        weight: 25,
      },
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(created).toEqual({ id: "goal-new", title: "Close 10 Deals" });
  });
});
