// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/client/api";
import { usePerformanceDistributionReport } from "./reportsApi";

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({ accessToken: "test-token-123" }),
}));

vi.mock("@/client/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

describe("reportsApi - usePerformanceDistributionReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not fetch when cycleId is missing", async () => {
    const { result } = renderHook(
      () => usePerformanceDistributionReport({ cycleId: undefined }),
      { wrapper: createWrapper() },
    );

    expect(result.current.fetchStatus).toBe("idle");
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it("fetches performance distribution once a cycleId is selected", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        data: {
          summary: { ratedEmployees: 8 },
          distribution: [],
          departments: [],
          insights: [],
        },
      },
    } as any);

    const { result } = renderHook(
      () =>
        usePerformanceDistributionReport({
          cycleId: "cycle-1",
          department: "Engineering",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiClient.get).toHaveBeenCalledWith(
      "/reports/performance-distribution?cycleId=cycle-1&department=Engineering",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
  });
});
