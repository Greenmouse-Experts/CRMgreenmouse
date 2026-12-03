// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/api/simpleApi";
import { Route } from "../index";

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({
    accessToken: "staff-token-123",
    user: {
      id: "6855262d-ef4d-484c-83d0-7e268478d4c4",
      email: "greenmousedev+pmemp@gmail.com",
      firstName: "DANIEL",
      lastName: "NWANKWO",
    },
  }),
  useAuth: () => [
    {
      accessToken: "staff-token-123",
      user: {
        id: "6855262d-ef4d-484c-83d0-7e268478d4c4",
        email: "greenmousedev+pmemp@gmail.com",
        firstName: "DANIEL",
        lastName: "NWANKWO",
      },
    },
  ],
}));

vi.mock("@/api/simpleApi", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock("../../-components/useCurrentStaffIdentity", () => ({
  useCurrentStaffIdentity: () => ({
    isLoading: false,
    identity: {
      authUserId: "6855262d-ef4d-484c-83d0-7e268478d4c4",
      employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
      staffId: "6855262d-ef4d-484c-83d0-7e268478d4c4",
      email: "greenmousedev+pmemp@gmail.com",
      fullName: "DANIEL NWANKWO",
      employeeNumber: "GREN_8993",
      idCandidates: new Set([
        "1b4daa9d-2e37-4377-8acc-2255b44052f6",
        "6855262d-ef4d-484c-83d0-7e268478d4c4",
        "GREN_8993",
      ]),
      nameCandidates: new Set(["daniel nwankwo", "daniel amaechi nwankwo"]),
    },
  }),
}));

vi.mock("./PerformanceAnalysisCharts", () => ({
  default: () => <div data-testid="performance-charts" />,
}));

vi.mock("./AppraisalDetailModal", () => ({
  default: () => null,
}));

const cyclesFixture = [
  {
    id: "bbf9aba7-1071-48fd-a913-62eb43252a37",
    name: "1st appraisal",
    startDate: "2026-11-30",
    endDate: "2026-11-30",
    dueDate: "2026-11-30",
    stage: "manager_review",
    createdAt: "2026-11-30T10:50:58.955Z",
  },
  {
    id: "fdb67eee-bd40-45db-afcd-fc83ccef2209",
    name: "Communication",
    startDate: "2026-12-02",
    endDate: "2026-12-02",
    dueDate: "2026-12-02",
    stage: "goal_setting",
    createdAt: "2026-12-02T15:27:04.409Z",
  },
  {
    id: "e1678db0-433f-4885-afe2-68622a8fea5a",
    name: "Punctuality",
    startDate: "2026-12-03",
    endDate: "2026-12-31",
    dueDate: "2026-12-31",
    stage: "goal_setting",
    createdAt: "2026-12-03T08:55:34.109Z",
  },
  {
    id: "10c4406d-71b1-4f32-8f24-421fcf505bcd",
    name: "2nd Appraisal",
    startDate: "2026-12-03",
    endDate: "2026-12-31",
    dueDate: "2026-12-31",
    stage: "goal_setting",
    createdAt: "2026-12-03T09:01:55.395Z",
  },
];

const goalsByCycle: Record<string, any[]> = {
  "bbf9aba7-1071-48fd-a913-62eb43252a37": [
    {
      goal: {
        id: "038ec4b3-e4bb-47ff-8a2e-ad53b64ea463",
        cycleId: "bbf9aba7-1071-48fd-a913-62eb43252a37",
        employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
        title: "TESTING",
        category: "Business",
        measure: "9096",
        targetValue: "7000.0000",
        currentValue: "55.0000",
        weight: "55.00",
        dueDate: "2026-11-30",
      },
      employeeName: "DANIEL NWANKWO",
    },
  ],
  "fdb67eee-bd40-45db-afcd-fc83ccef2209": [],
  "e1678db0-433f-4885-afe2-68622a8fea5a": [],
  "10c4406d-71b1-4f32-8f24-421fcf505bcd": [
    {
      goal: {
        id: "goal-2nd-1",
        cycleId: "10c4406d-71b1-4f32-8f24-421fcf505bcd",
        employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
        title: "Improve Response SLA",
        category: "Customer",
        measure: "%",
        targetValue: "100.0000",
        currentValue: "80.0000",
        weight: "50.00",
        dueDate: "2026-12-31",
      },
      employeeName: "DANIEL NWANKWO",
    },
  ],
};

const appraisalsFixture = [
  {
    appraisal: {
      id: "89f1d2e5-9045-4e78-8c83-2171755c51ad",
      cycleId: "bbf9aba7-1071-48fd-a913-62eb43252a37",
      employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
      status: "manager_review_pending",
      selfRating: "4.0",
    },
    employeeName: "DANIEL NWANKWO",
    managerName: "",
    cycleName: "1st appraisal",
  },
  {
    appraisal: {
      id: "4bd77156-8a3b-4152-b05b-de208f0820ae",
      cycleId: "e1678db0-433f-4885-afe2-68622a8fea5a",
      employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
      status: "goal_setting",
      selfRating: null,
    },
    employeeName: "DANIEL NWANKWO",
    managerName: "",
    cycleName: "Punctuality",
  },
  {
    appraisal: {
      id: "87afd23a-d3cf-45bf-b233-4f8cff04819f",
      cycleId: "10c4406d-71b1-4f32-8f24-421fcf505bcd",
      employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
      status: "goal_setting",
      selfRating: null,
    },
    employeeName: "DANIEL NWANKWO",
    managerName: "",
    cycleName: "2nd Appraisal",
  },
];

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

describe("/staff/performance/ route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiClient.get).mockImplementation(async (url: string, config?: any) => {
      if (url === "/performance/cycles") {
        return { data: cyclesFixture } as any;
      }
      if (url === "/performance/appraisals") {
        const cycleId = config?.params?.cycleId;
        const list = cycleId
          ? appraisalsFixture.filter((a) => a.appraisal.cycleId === cycleId)
          : appraisalsFixture;
        return { data: list } as any;
      }
      const goalsMatch = url.match(/^\/performance\/cycles\/([^/]+)\/goals$/);
      if (goalsMatch) {
        return { data: goalsByCycle[goalsMatch[1]] ?? [] } as any;
      }
      return { data: [] } as any;
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("loads all cycles, goals across cycles, and appraisals, then filters goals and appraisals for a selected cycle", async () => {
    const StaffPerformanceComponent = Route.options.component!;
    const Wrapper = createWrapper();
    render(
      <Wrapper>
        <StaffPerformanceComponent />
      </Wrapper>,
    );

    await waitFor(
      () => {
        expect(screen.getByText("TESTING")).toBeTruthy();
        expect(screen.getByText("Improve Response SLA")).toBeTruthy();
      },
      { timeout: 3000 },
    );

    expect(screen.getByText("4 cycles")).toBeTruthy();
    expect(screen.getByText("2 active")).toBeTruthy();
    expect(screen.getByText("3 reviews")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /1st appraisal/i }));

    await waitFor(
      () => {
        expect(apiClient.get).toHaveBeenCalledWith("/performance/appraisals", {
          headers: { Authorization: "Bearer staff-token-123" },
          params: { cycleId: "bbf9aba7-1071-48fd-a913-62eb43252a37" },
        });
        expect(screen.getByText("1 active")).toBeTruthy();
        expect(screen.getByText("1 reviews")).toBeTruthy();
      },
      { timeout: 3000 },
    );

    expect(screen.getByText("TESTING")).toBeTruthy();
    expect(screen.queryByText("Improve Response SLA")).toBeNull();
  });
});
