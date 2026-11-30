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
import SelfServicePortal from "./SelfServicePortal";

const mockNavigate = vi.fn();

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@/store/authStore", () => ({
  get_user_value: () => ({
    accessToken: "test-token",
    user: { firstName: "Amara", lastName: "Okafor" },
  }),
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
    promise: (p: Promise<unknown>) => p,
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
  Toaster: () => null,
}));

vi.mock("@/components/DialogModal", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef(({ children, title }: any, _ref: any) => (
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    )),
  };
});

const renderPortal = (basePath: "/hr" | "/staff" = "/staff") => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SelfServicePortal basePath={basePath} />
    </QueryClientProvider>,
  );
};

describe("SelfServicePortal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url.includes("/employees/me")) {
        return {
          data: {
            data: {
              firstName: "Amara",
              lastName: "Okafor",
              documents: [
                {
                  kind: "offer_letter",
                  fileName: "Amara-Offer-Letter.pdf",
                  url: "https://cdn.example.com/offer.pdf",
                },
              ],
            },
          },
        } as any;
      }
      if (url.includes("/leave/balances/mine")) {
        return {
          data: {
            data: [{ type: "Annual", available: 13, annualEntitlement: 20 }],
          },
        } as any;
      }
      if (url.includes("/leave/requests/mine")) {
        return {
          data: {
            data: [
              {
                request: {
                  id: "lv-1",
                  startDate: "2026-11-18",
                  endDate: "2026-11-22",
                  daysRequested: "5.00",
                  status: "manager_pending",
                  createdAt: "2026-11-10T09:00:00.000Z",
                },
                leaveTypeName: "Annual",
                employeeName: "Amara Okafor",
              },
            ],
          },
        } as any;
      }
      if (url.includes("/payroll/my/overview")) {
        return {
          data: {
            data: {
              nextPayDate: "2026-11-28",
              latestNetPay: 650000,
              ytdNetPay: 6500000,
              ytdGross: 7800000,
            },
          },
        } as any;
      }
      if (url.includes("/payroll/my/payslips")) {
        return {
          data: {
            data: [
              {
                id: "ps-1",
                periodStart: "2026-11-01",
                gross: 780000,
                totalDeductions: 130000,
                netPay: 650000,
                status: "ready",
                bankName: "GTBank",
              },
            ],
          },
        } as any;
      }
      return { data: { data: [] } } as any;
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders greeting banner, quick action tiles, and My requests table", async () => {
    renderPortal("/staff");

    expect(await screen.findByText(/Hi Amara/)).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByText(/13 leave days available · next payday Nov 28/i),
      ).toBeTruthy(),
    );

    expect(screen.getByRole("button", { name: "Request leave" })).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: "My payslips" }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("button", { name: "Attendance correction" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "My training" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Update my profile" }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: "HR documents" }).length,
    ).toBeGreaterThanOrEqual(1);

    expect(await screen.findByText(/Annual leave Nov 18–22/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Request leave" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/staff/leave" });

    fireEvent.click(screen.getAllByRole("button", { name: "My payslips" })[0]);
    expect(await screen.findByText("ps-1")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "HR documents" })[0]);
    expect(await screen.findByText("Amara-Offer-Letter.pdf")).toBeTruthy();
  });
});
