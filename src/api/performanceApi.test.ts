// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "./simpleApi";
import {
  toUiAppraisal,
  toUiCycle,
  toUiGoal,
  useBulkCreatePerformanceGoal,
  useCalibrateAppraisal,
  useCalibrationHistory,
  useCreatePerformanceGoal,
  useManagerReviewAppraisal,
  usePerformanceAppraisals,
  usePerformanceCycles,
  usePerformanceGoals,
  usePerformanceGoalsForCycles,
  usePerformanceMineOverview,
  useSelfAssessAppraisal,
  useSignOffAppraisal,
  useUpdateGoalWeight,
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

  it("fetches performance cycles and normalizes stage to status", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "cycle-1",
            name: "1st appraisal",
            startDate: "2026-11-30",
            endDate: "2026-11-30",
            dueDate: "2026-11-30",
            stage: "manager_review",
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
    expect(result.current.data?.[0]).toMatchObject({
      id: "cycle-1",
      stage: "manager_review",
      status: "manager_review",
    });

    expect(
      toUiCycle({
        id: "cycle-2",
        name: "Q1",
        startDate: "2027-01-01",
        endDate: "2027-03-31",
        dueDate: "2027-03-31",
        stage: "calibration",
      }),
    ).toMatchObject({
      stage: "calibration",
      status: "calibration",
    });
  });

  it("fetches goals, appraisals, and my overview using Postman endpoints", async () => {
    vi.mocked(apiClient.get)
      .mockResolvedValueOnce({
        data: {
          goals: [
            {
              id: "g-1",
              title: "Ship KPI module",
              employeeId: "emp-1",
              category: "Delivery",
            },
          ],
        },
      } as any)
      .mockResolvedValueOnce({
        data: {
          appraisals: [
            {
              id: "app-1",
              employee: "Ada Lovelace",
              reviewer: "Grace Hopper",
              status: "self_assessment",
            },
          ],
        },
      } as any)
      .mockResolvedValueOnce({
        data: { data: { goals: [], appraisals: [] } },
      } as any);

    const wrapper = createWrapper();
    const goalsHook = renderHook(() => usePerformanceGoals("cycle-1"), {
      wrapper,
    });
    const appraisalsHook = renderHook(() => usePerformanceAppraisals(), {
      wrapper,
    });
    const mineHook = renderHook(() => usePerformanceMineOverview(), {
      wrapper,
    });

    await waitFor(() => {
      expect(goalsHook.result.current.isSuccess).toBe(true);
      expect(appraisalsHook.result.current.isSuccess).toBe(true);
      expect(mineHook.result.current.isSuccess).toBe(true);
    });

    expect(apiClient.get).toHaveBeenCalledWith(
      "/performance/cycles/cycle-1/goals",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(apiClient.get).toHaveBeenCalledWith("/performance/appraisals", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(apiClient.get).toHaveBeenCalledWith("/performance/mine/overview", {
      headers: { Authorization: "Bearer test-token-123" },
    });
  });

  it("passes cycleId query param to /performance/appraisals and loads multi-cycle goals", async () => {
    vi.mocked(apiClient.get)
      .mockResolvedValueOnce({
        data: [
          {
            appraisal: {
              id: "app-1",
              cycleId: "cycle-1",
              employeeId: "emp-1",
              status: "manager_review_pending",
            },
            employeeName: "DANIEL NWANKWO",
            managerName: "",
            cycleName: "1st appraisal",
          },
        ],
      } as any)
      .mockResolvedValueOnce({
        data: [
          {
            goal: {
              id: "g-1",
              cycleId: "cycle-1",
              employeeId: "emp-1",
              title: "TESTING",
              category: "Business",
            },
            employeeName: "DANIEL NWANKWO",
          },
        ],
      } as any)
      .mockResolvedValueOnce({ data: [] } as any);

    const wrapper = createWrapper();
    const appraisalsHook = renderHook(
      () => usePerformanceAppraisals("cycle-1"),
      { wrapper },
    );
    const multiGoalsHook = renderHook(
      () =>
        usePerformanceGoalsForCycles([
          {
            id: "cycle-1",
            name: "1st appraisal",
            startDate: "2026-11-30",
            endDate: "2026-11-30",
            dueDate: "2026-11-30",
          },
          {
            id: "cycle-2",
            name: "Communication",
            startDate: "2026-12-02",
            endDate: "2026-12-02",
            dueDate: "2026-12-02",
          },
        ]),
      { wrapper },
    );

    await waitFor(() => {
      expect(appraisalsHook.result.current.isSuccess).toBe(true);
      expect(multiGoalsHook.result.current.isLoading).toBe(false);
    });

    expect(apiClient.get).toHaveBeenCalledWith("/performance/appraisals", {
      headers: { Authorization: "Bearer test-token-123" },
      params: { cycleId: "cycle-1" },
    });
    expect(apiClient.get).toHaveBeenCalledWith(
      "/performance/cycles/cycle-1/goals",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(apiClient.get).toHaveBeenCalledWith(
      "/performance/cycles/cycle-2/goals",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(multiGoalsHook.result.current.data).toMatchObject([
      {
        id: "g-1",
        cycleId: "cycle-1",
        cycle: "1st appraisal",
      },
    ]);
  });

  it("normalizes wrapped goals and extracts decimal target/current/weight strings cleanly", () => {
    const wrapped = toUiGoal({
      goal: {
        id: "g-9",
        cycleId: "c-1",
        employeeId: "e-1",
        title: "Increase NPS",
        category: "Customer",
        measure: "NPS",
        targetValue: "80.00",
        currentValue: "40.00",
        weight: "30.00",
      },
      employeeName: "Tunde Bakare",
    });

    expect(wrapped).toMatchObject({
      id: "g-9",
      cycleId: "c-1",
      employeeId: "e-1",
      employeeName: "Tunde Bakare",
      targetValue: 80,
      currentValue: 40,
      weight: 30,
      progress: 50,
    });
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

  it("flattens wrapped appraisal payload in toUiAppraisal including finalFeedback and empty managerName", () => {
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
        finalFeedback: "Acknowledged",
      },
      employeeName: "Amara Okafor",
      managerName: "",
      cycleName: "Q4 2026",
    });

    expect(flattened).toMatchObject({
      id: "app-42",
      employeeId: "emp-9",
      employee: "Amara Okafor",
      reviewer: undefined,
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

  it("bulk assigns a shared goal via POST /performance/cycles/:cycleId/goals/bulk", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { data: { createdCount: 5, cycleId: "cycle-1" } },
    } as any);

    const { result } = renderHook(() => useBulkCreatePerformanceGoal(), {
      wrapper: createWrapper(),
    });

    const created = await result.current.mutateAsync({
      cycleId: "cycle-1",
      title: "Company-wide CSAT Target",
      category: "Customer",
      measure: "CSAT",
      targetValue: 95,
      weight: 20,
      startDate: "2026-12-01",
      dueDate: "2026-12-31",
      description: "Achieve 95% customer satisfaction",
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/performance/cycles/cycle-1/goals/bulk",
      {
        title: "Company-wide CSAT Target",
        category: "Customer",
        measure: "CSAT",
        targetValue: 95,
        weight: 20,
        startDate: "2026-12-01",
        dueDate: "2026-12-31",
        description: "Achieve 95% customer satisfaction",
      },
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(created).toEqual({ createdCount: 5, cycleId: "cycle-1" });
  });

  it("updates a goal weight via PATCH /performance/goals/:goalId/weight", async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce({
      data: { data: { id: "goal-1", weight: 40 } },
    } as any);

    const { result } = renderHook(() => useUpdateGoalWeight(), {
      wrapper: createWrapper(),
    });

    const updated = await result.current.mutateAsync({
      goalId: "goal-1",
      weight: 40,
    });

    expect(apiClient.patch).toHaveBeenCalledWith(
      "/performance/goals/goal-1/weight",
      { weight: 40 },
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(updated).toEqual({ id: "goal-1", weight: 40 });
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
