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
    promise: (p: Promise<unknown>) =>
      Object.assign("toast-1", { unwrap: () => p }),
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
    URL.createObjectURL = vi.fn(() => "blob:mock-url");
    URL.revokeObjectURL = vi.fn();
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
                  reason: "Family travel",
                  createdAt: "2026-11-10T09:00:00.000Z",
                },
                leaveTypeName: "Annual",
                employeeName: "Amara Okafor",
              },
            ],
          },
        } as any;
      }
      if (url.includes("/attendance/corrections/mine")) {
        return {
          data: {
            data: [
              {
                request: {
                  id: "0cb46481-7920-412d-94ac-af0c46775bd0",
                  date: "2026-11-30",
                  correctionType: "missed_clock_in",
                  correctedClockInAt: "2026-11-30T09:00:00.000Z",
                  correctedClockOutAt: "2026-11-30T17:00:00.000Z",
                  reason: "I forgot",
                  evidenceUrl: null,
                  status: "approved",
                  reviewedAt: "2026-11-30T10:42:58.142Z",
                  rejectionReason: null,
                  createdAt: "2026-11-30T10:42:48.446Z",
                },
                staff: {
                  id: "6855262d-ef4d-484c-83d0-7e268478d4c4",
                  firstName: "DANIEL",
                  lastName: "NWANKWO",
                  email: "greenmousedev+pmemp@gmail.com",
                },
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
              latest: {
                netPay: 60390,
                periodEnd: "2027-01-31",
                payDate: "2027-01-31",
                status: "paid",
                currency: "NGN",
              },
              payFrequency: "monthly",
              recentPayslips: [
                { periodEnd: "2027-01-31", netPay: 60390, status: "paid" },
                { periodEnd: "2026-12-31", netPay: 60390, status: "paid" },
              ],
              ytd: {
                gross: 130780,
                net: 120780,
                runs: 2,
              },
            },
          },
        } as any;
      }
      if (url.includes("/payroll/my/payslips/") && url.endsWith("/pdf")) {
        return {
          data: new Blob(["%PDF-1.4"], { type: "application/pdf" }),
          headers: {
            "content-type": "application/pdf",
            "content-disposition":
              'attachment; filename="payslip-GREN_8993-2027-01.pdf"',
          },
        } as any;
      }
      if (url.includes("/payroll/my/payslips")) {
        return {
          data: {
            data: [
              {
                run: {
                  id: "2cae6fca-b566-4f8c-b9bb-65bb8ed5d1d2",
                  periodStart: "2027-01-01",
                  periodEnd: "2027-01-31",
                  payDate: "2027-01-31",
                  currency: "NGN",
                  status: "paid",
                },
                payslip: {
                  id: "da7edab0-f6be-448b-82bd-b32f0660a35a",
                  runId: "2cae6fca-b566-4f8c-b9bb-65bb8ed5d1d2",
                  employeeName: "DANIEL NWANKWO",
                  department: "QA Department",
                  bankName: "Access Bank",
                  bankAccountNumber: "0023028815",
                  basicSalary: 60000,
                  basicPay: 60000,
                  earnings: [
                    {
                      name: "House Allowance",
                      amount: 4590,
                      source: "allowance",
                    },
                    { name: "Bike", amount: 800, source: "bonus" },
                  ],
                  deductions: [
                    {
                      name: "Lateness",
                      amount: 5000,
                      source: "employee_deduction",
                    },
                  ],
                  grossPay: 65390,
                  totalDeductions: 5000,
                  netPay: 60390,
                },
              },
            ],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          },
        } as any;
      }
      return { data: { data: [] } } as any;
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders greeting banner, quick action tiles, My requests details, and opens correction modal", async () => {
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
    expect(screen.getByText(/5 days · Family travel/i)).toBeTruthy();

    const correctionRowTitle = await screen.findByText(
      /Attendance correction · Nov 30/i,
    );
    expect(correctionRowTitle).toBeTruthy();
    expect(screen.getByText(/Missed Clock In .* I forgot/i)).toBeTruthy();
    expect(screen.getByText("Approved")).toBeTruthy();

    fireEvent.click(correctionRowTitle);
    expect(
      await screen.findByText("0cb46481-7920-412d-94ac-af0c46775bd0"),
    ).toBeTruthy();
    expect(screen.getByText("DANIEL NWANKWO")).toBeTruthy();
    expect(screen.getByText("Corrected Clock In")).toBeTruthy();
    expect(screen.getByText("Corrected Clock Out")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Go to Attendance" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/staff/attendance" });

    fireEvent.click(screen.getByRole("button", { name: "Request leave" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/staff/leave" });

    fireEvent.click(screen.getAllByRole("button", { name: "My payslips" })[0]);
    const payslipIdCell = await screen.findByText(
      "da7edab0-f6be-448b-82bd-b32f0660a35a",
    );
    expect(payslipIdCell).toBeTruthy();
    expect(screen.getByText("Monthly pay cycle")).toBeTruthy();
    expect(screen.getByText("Last paid Jan 31, 2027")).toBeTruthy();
    expect(screen.getByText("₦120,780")).toBeTruthy();
    expect(screen.getByText(/YTD Gross: ₦130,780 · 2 runs/i)).toBeTruthy();
    expect(screen.getByText("Jan 2027")).toBeTruthy();
    expect(screen.getByText("₦65,390")).toBeTruthy();
    expect(screen.getAllByText("₦60,390").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Paid").length).toBeGreaterThanOrEqual(2);

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const appendSpy = vi.spyOn(document.body, "appendChild");

    fireEvent.click(payslipIdCell);
    const downloadBtn = await screen.findByRole("button", {
      name: /Download PDF/i,
    });
    fireEvent.click(downloadBtn);

    await waitFor(() => expect(anchorClickSpy).toHaveBeenCalledTimes(1));
    const appendedLink = appendSpy.mock.calls.find(
      ([node]) => node instanceof HTMLAnchorElement,
    )?.[0] as HTMLAnchorElement | undefined;
    expect(appendedLink?.download).toBe("payslip-GREN_8993-2027-01.pdf");
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);

    anchorClickSpy.mockRestore();
    appendSpy.mockRestore();

    fireEvent.click(screen.getAllByRole("button", { name: "HR documents" })[0]);
    expect(await screen.findByText("Amara-Offer-Letter.pdf")).toBeTruthy();
  });

  it("supports Load more when more than 5 requests exist", async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url.includes("/attendance/corrections/mine")) {
        return {
          data: {
            data: Array.from({ length: 7 }, (_, i) => ({
              request: {
                id: `corr-${i + 1}`,
                date: `2026-11-${String(10 + i).padStart(2, "0")}`,
                correctionType: "missed_clock_in",
                reason: `Reason ${i + 1}`,
                status: "pending",
                createdAt: `2026-11-${String(10 + i).padStart(2, "0")}T10:00:00.000Z`,
              },
            })),
          },
        } as any;
      }
      return { data: { data: [] } } as any;
    });

    renderPortal("/hr");

    expect(await screen.findByText("Showing 5 of 7 requests")).toBeTruthy();
    expect(screen.queryByText(/Reason 1$/)).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /Load more \(2 more\)/i }),
    );
    expect(await screen.findByText("Showing 7 of 7 requests")).toBeTruthy();
    expect(screen.getByText(/Reason 1$/)).toBeTruthy();
  });
});
