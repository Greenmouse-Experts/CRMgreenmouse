// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "./simpleApi";
import {
  toUiAppraisal,
  toUiGoal,
  useCalibrateAppraisal,
  useCalibrationHistory,
  useCreatePerformanceGoal,
  useManagerReviewAppraisal,
  usePerformanceAppraisals,
  usePerformanceCycles,
  usePerformanceGoals,
  usePerformanceMineOverview,
  useSelfAssessAppraisal,
  useSignOffAppraisal,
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
              goal: {
                id: "goal-1",
                cycleId: "cycle-1",
                employeeId: "emp-1",
                title: "Ship v2",
                category: "Delivery",
                measure: "csat",
                targetValue: "50.0000",
                currentValue: "25.0000",
                weight: "25.00",
                dueDate: "2026-11-30",
              },
              employeeName: "emp new",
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
    expect(goalsHook.result.current.data?.[0]).toMatchObject({
      id: "goal-1",
      title: "Ship v2",
      employeeName: "emp new",
      targetValue: 50,
      currentValue: 25,
      weight: 25,
      progress: 50,
    });
    expect(apiClient.get).toHaveBeenCalledWith("/performance/appraisals", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(apiClient.get).toHaveBeenCalledWith("/performance/mine/overview", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(overviewHook.result.current.data).toEqual({ completedGoals: 3 });
  });

  it("flattens wrapped goal payload and normalizes decimal strings in toUiGoal", () => {
    const flattened = toUiGoal({
      goal: {
        id: "d4709797-d971-4862-aeaa-25ae16559614",
        tenantId: "a3ccb66a-4a44-40e6-b0b0-5ffcd7ce8c51",
        cycleId: "4302f4be-69eb-4add-a040-a28c7f975bcc",
        employeeId: "3da2631c-03c3-4a27-96f6-a799ff487eed",
        title: "test",
        category: "Business",
        measure: "csat",
        targetValue: "50.0000",
        currentValue: "0.0000",
        weight: "25.00",
        startDate: "2026-11-30",
        dueDate: "2026-11-30",
        description: "test tes",
        progressNote: null,
        evidenceUrl: null,
      },
      employeeName: "emp new",
    });

    expect(flattened).toMatchObject({
      id: "d4709797-d971-4862-aeaa-25ae16559614",
      cycleId: "4302f4be-69eb-4add-a040-a28c7f975bcc",
      employeeId: "3da2631c-03c3-4a27-96f6-a799ff487eed",
      employeeName: "emp new",
      title: "test",
      category: "Business",
      measure: "csat",
      targetValue: 50,
      currentValue: 0,
      weight: 25,
      startDate: "2026-11-30",
      dueDate: "2026-11-30",
      description: "test tes",
      progress: 0,
    });
  });

  it("flattens wrapped appraisal payload in toUiAppraisal", () => {
    const flattened = toUiAppraisal({
      appraisal: {
        id: "app-42",
        employeeId: "emp-9",
        cycleId: "cyc-1",
        status: "calibration",
        selfRating: 4,
        managerRating: 4.2,
        calibratedRating: 4.5,
        selfAssessment: "Delivered Q4 roadmap",
        managerComments: "Strong execution",
        feedback: "Acknowledged",
      },
      employeeName: "Amara Okafor",
      managerName: "Grace Danjuma",
      cycleName: "Q4 2026",
    });

    expect(flattened).toMatchObject({
      id: "app-42",
      employeeId: "emp-9",
      employee: "Amara Okafor",
      reviewer: "Grace Danjuma",
      cycle: "Q4 2026",
      cycleId: "cyc-1",
      rating: 4.5,
      selfScore: 4,
      managerScore: 4.2,
      calibratedScore: 4.5,
      status: "calibration",
      rawStatus: "calibration",
      selfAssessment: "Delivered Q4 roadmap",
      managerComments: "Strong execution",
      signOffFeedback: "Acknowledged",
    });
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

  it("calls self-assessment, manager-review, calibration, calibration-history, and sign-off endpoints", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { data: { ok: true } },
    } as any);
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        data: [{ id: "cal-1", rating: 4.5, reason: "Normalized" }],
      },
    } as any);

    const wrapper = createWrapper();
    const selfAssess = renderHook(() => useSelfAssessAppraisal(), { wrapper });
    const managerReview = renderHook(() => useManagerReviewAppraisal(), {
      wrapper,
    });
    const calibrate = renderHook(() => useCalibrateAppraisal(), { wrapper });
    const signOff = renderHook(() => useSignOffAppraisal(), { wrapper });
    const history = renderHook(() => useCalibrationHistory("app-1"), {
      wrapper,
    });

    await selfAssess.result.current.mutateAsync({
      appraisalId: "app-1",
      rating: 4,
      assessment: "Solid quarter",
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/performance/appraisals/app-1/self-assessment",
      { rating: 4, assessment: "Solid quarter" },
      { headers: { Authorization: "Bearer test-token-123" } },
    );

    await managerReview.result.current.mutateAsync({
      appraisalId: "app-1",
      rating: 4.5,
      comments: "Exceeded targets",
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/performance/appraisals/app-1/manager-review",
      { rating: 4.5, comments: "Exceeded targets" },
      { headers: { Authorization: "Bearer test-token-123" } },
    );

    await calibrate.result.current.mutateAsync({
      appraisalId: "app-1",
      rating: 4.2,
      reason: "Peer calibration",
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/performance/appraisals/app-1/calibration",
      { rating: 4.2, reason: "Peer calibration" },
      { headers: { Authorization: "Bearer test-token-123" } },
    );

    await signOff.result.current.mutateAsync({
      appraisalId: "app-1",
      feedback: "Agreed and finalized",
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/performance/appraisals/app-1/sign-off",
      { feedback: "Agreed and finalized" },
      { headers: { Authorization: "Bearer test-token-123" } },
    );

    await waitFor(() => expect(history.result.current.isSuccess).toBe(true));
    expect(apiClient.get).toHaveBeenCalledWith(
      "/performance/appraisals/app-1/calibration-history",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(history.result.current.data).toEqual([
      { id: "cal-1", rating: 4.5, reason: "Normalized" },
    ]);
  });
});
