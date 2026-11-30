// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/client/api";
import performanceApiClient from "@/api/simpleApi";
import { Route } from "../$slug";

const navigateMock = vi.fn();

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    createFileRoute: () => (config: { component: React.ComponentType }) => ({
      ...config,
      useParams: () => ({ slug: "performance-distribution" }),
    }),
    useNavigate: () => navigateMock,
    Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    ),
  };
});

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({ accessToken: "test-token-123" }),
}));

vi.mock("@/client/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock("@/api/simpleApi", () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock("@/api/employeesApi", () => ({
  useEmployeeOrganization: () => ({
    data: {
      departments: [{ id: "dept-1", name: "Engineering" }],
    },
  }),
}));

vi.mock("./ReportChartRenderer", () => ({
  default: ({ chart }: { chart: { title: string } }) => (
    <div data-testid="mock-chart">{chart.title}</div>
  ),
}));

const renderRoute = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const routeObj = Route as unknown as {
    component?: React.ComponentType;
    options?: { component?: React.ComponentType };
  };
  const Component = (routeObj.component ??
    routeObj.options?.component) as React.ComponentType;
  return render(
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<div>Route loading...</div>}>
        <Component />
      </Suspense>
    </QueryClientProvider>,
  );
};

describe("HR Report $slug - performance-distribution", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("loads cycles first, selects the first cycle, then loads performance distribution and switches cycles", async () => {
    vi.mocked(performanceApiClient.get).mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "cyc-1",
            name: "Q3 2026",
            startDate: "2026-07-01",
            endDate: "2026-09-30",
            dueDate: "2026-09-25",
          },
          {
            id: "cyc-2",
            name: "Q4 2026",
            startDate: "2026-10-01",
            endDate: "2026-12-31",
            dueDate: "2026-12-20",
          },
        ],
      },
    } as any);

    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url.includes("cycleId=cyc-1")) {
        return {
          data: {
            data: {
              summary: { ratedEmployees: 12 },
              distribution: [
                {
                  category: "exceeds",
                  label: "Exceeds",
                  employees: 5,
                  percentage: 41.7,
                },
              ],
              departments: [],
              insights: [{ type: "distribution", message: "Q3 cycle insight" }],
            },
          },
        } as any;
      }
      return {
        data: {
          data: {
            summary: { ratedEmployees: 20 },
            distribution: [
              {
                category: "meets",
                label: "Meets",
                employees: 15,
                percentage: 75,
              },
            ],
            departments: [],
            insights: [{ type: "distribution", message: "Q4 cycle insight" }],
          },
        },
      } as any;
    });

    renderRoute();

    expect(
      await screen.findByText("Q3 cycle insight", {}, { timeout: 3000 }),
    ).toBeTruthy();

    expect(performanceApiClient.get).toHaveBeenCalledWith(
      "/performance/cycles",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
    expect(apiClient.get).toHaveBeenCalledWith(
      "/reports/performance-distribution?cycleId=cyc-1",
      { headers: { Authorization: "Bearer test-token-123" } },
    );

    const cycleSelect = screen.getByLabelText(
      "Filter by performance cycle",
    ) as HTMLSelectElement;
    fireEvent.change(cycleSelect, { target: { value: "cyc-2" } });

    await waitFor(() => {
      expect(screen.getByText("Q4 cycle insight")).toBeTruthy();
    });

    expect(apiClient.get).toHaveBeenCalledWith(
      "/reports/performance-distribution?cycleId=cyc-2",
      { headers: { Authorization: "Bearer test-token-123" } },
    );
  });

  it("shows empty state and skips distribution fetch when no cycles exist", async () => {
    vi.mocked(performanceApiClient.get).mockResolvedValueOnce({
      data: { data: [] },
    } as any);

    renderRoute();

    expect(
      await screen.findByText(
        "No performance review cycles yet",
        {},
        { timeout: 3000 },
      ),
    ).toBeTruthy();
    expect(apiClient.get).not.toHaveBeenCalled();
  });
});
