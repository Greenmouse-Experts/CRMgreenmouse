// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "./simpleApi";
import {
  downloadMyPayslipPdf,
  downloadPayrollRunAudit,
  parseContentDispositionFilename,
  toMyPayrollOverview,
  toPayrollRunStatus,
  toUiPayrollRun,
  toUiPayslip,
  useApprovePayrollRun,
  useCalculatePayrollRun,
  useCreateCompensation,
  useCreatePayrollRun,
  useCreateStatutoryRule,
  useEmployeeCompensations,
  useFinalizePayrollRun,
  useMarkPayrollRunPaid,
  useMyPayrollCompensation,
  useMyPayrollOverview,
  useMyPayslips,
  usePayrollRun,
  usePayrollRuns,
  usePayrollSettings,
  useStatutoryRules,
  useSubmitPayrollRun,
  useUpdatePayrollSettings,
  useUpdateStatutoryRule,
} from "./payrollApi";

vi.mock("./simpleApi", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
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

describe("payrollApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps backend run statuses including Calculated and Finalized", () => {
    expect(toPayrollRunStatus("draft")).toBe("Draft");
    expect(toPayrollRunStatus("calculated")).toBe("Calculated");
    expect(toPayrollRunStatus("submitted")).toBe("Pending Approval");
    expect(toPayrollRunStatus("pending_approval")).toBe("Pending Approval");
    expect(toPayrollRunStatus("approved")).toBe("Approved");
    expect(toPayrollRunStatus("finalized")).toBe("Finalized");
    expect(toPayrollRunStatus("paid")).toBe("Paid");
    expect(toPayrollRunStatus("cancelled")).toBe("Cancelled");
  });

  it("normalizes runs and payslips defensively", () => {
    const uiRun = toUiPayrollRun({
      id: "run-1",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      payDate: "2026-11-28",
      status: "finalized",
      totalGross: "9272000.00",
      totalNet: "7049440.00",
      employeeCount: 12,
      createdBy: { firstName: "Grace", lastName: "Danjuma" },
      items: [
        {
          id: "item-1",
          employee: { firstName: "Amara", lastName: "Okafor" },
          basicSalary: "780000",
          allowances: [{ name: "Housing", amount: 90000 }],
          gross: "870000",
          tax: "130000",
          pension: "69600",
          netPay: "670400",
          status: "ready",
        },
      ],
    });

    expect(uiRun.status).toBe("Finalized");
    expect(uiRun.gross).toBe(9272000);
    expect(uiRun.net).toBe(7049440);
    expect(uiRun.deductions).toBe(2222560);
    expect(uiRun.employees).toBe(12);
    expect(uiRun.preparedBy).toBe("Grace Danjuma");
    expect(uiRun.items?.[0].employee).toBe("Amara Okafor");
    expect(uiRun.items?.[0].allowances).toBe(90000);

    const uiSlip = toUiPayslip({
      itemId: "item-9",
      employeeName: "Tunde Adeyemi",
      periodStart: "2026-11-01",
      grossPay: 975000,
      totalDeductions: 224250,
      netPay: 750750,
      bankAccountNumber: "0123457734",
      status: "paid",
    });

    expect(uiSlip.id).toBe("item-9");
    expect(uiSlip.employee).toBe("Tunde Adeyemi");
    expect(uiSlip.status).toBe("Paid");
    expect(uiSlip.accountMasked).toBe("•••• 7734");
  });

  it("unwraps nested { run, payslip } entries from /payroll/my/payslips", async () => {
    const rawEntry = {
      run: {
        id: "2cae6fca-b566-4f8c-b9bb-65bb8ed5d1d2",
        periodStart: "2027-01-01",
        periodEnd: "2027-01-31",
        payDate: "2027-01-31",
        currency: "NGN",
        status: "paid",
        finalizedAt: "2026-12-01T16:05:20.472Z",
        paidAt: "2026-12-01T15:05:00.000Z",
      },
      payslip: {
        id: "da7edab0-f6be-448b-82bd-b32f0660a35a",
        tenantId: "da7457ab-612b-4e7e-a26f-18a912031e61",
        runId: "2cae6fca-b566-4f8c-b9bb-65bb8ed5d1d2",
        employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
        employeeNumber: "GREN_8993",
        employeeName: "DANIEL NWANKWO",
        department: "QA Department",
        bankName: "Access Bank",
        bankAccountNumber: "0023028815",
        basicSalary: 60000,
        basicPay: 60000,
        prorationNumerator: 31,
        prorationDenominator: 31,
        earnings: [
          { name: "House Allowance", amount: 4590, source: "allowance" },
          { name: "Bike", amount: 800, source: "bonus" },
        ],
        deductions: [
          { name: "Lateness", amount: 5000, source: "employee_deduction" },
        ],
        grossPay: 65390,
        totalDeductions: 5000,
        netPay: 60390,
      },
    };

    const mapped = toUiPayslip(rawEntry);
    expect(mapped).toMatchObject({
      id: "da7edab0-f6be-448b-82bd-b32f0660a35a",
      payrollRunId: "2cae6fca-b566-4f8c-b9bb-65bb8ed5d1d2",
      month: "Jan 2027",
      payDate: "31 Jan 2027",
      employee: "DANIEL NWANKWO",
      department: "QA Department",
      baseSalary: 60000,
      allowances: 4590,
      overtime: 0,
      bonus: 800,
      gross: 65390,
      totalDeductions: 5000,
      netPay: 60390,
      status: "Paid",
      bank: "Access Bank",
      accountMasked: "•••• 8815",
    });

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        data: [rawEntry],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
    } as any);

    const wrapper = createWrapper();
    const { result } = renderHook(() => useMyPayslips(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
    expect(toUiPayslip(result.current.data?.[0]).id).toBe(
      "da7edab0-f6be-448b-82bd-b32f0660a35a",
    );
  });

  it("normalizes /payroll/my/overview nested latest, ytd, payFrequency, and recentPayslips", async () => {
    const rawOverview = {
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
    };

    expect(toMyPayrollOverview(rawOverview)).toMatchObject({
      latestNetPay: 60390,
      lastPayDate: "2027-01-31",
      currency: "NGN",
      payFrequency: "monthly",
      ytdGross: 130780,
      ytdNetPay: 120780,
      ytdDeductions: 10000,
      payslipCount: 2,
    });

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: { data: rawOverview },
    } as any);

    const wrapper = createWrapper();
    const { result } = renderHook(() => useMyPayrollOverview(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.latestNetPay).toBe(60390);
    expect(result.current.data?.ytdNetPay).toBe(120780);
    expect(result.current.data?.ytdGross).toBe(130780);
    expect(result.current.data?.payslipCount).toBe(2);
  });

  it("extracts payslip PDF blob and content-disposition filename", async () => {
    expect(
      parseContentDispositionFilename(
        'attachment; filename="payslip-GREN_8993-2027-01.pdf"',
      ),
    ).toBe("payslip-GREN_8993-2027-01.pdf");
    expect(
      parseContentDispositionFilename(
        "attachment; filename*=UTF-8''payslip-GREN%208993.pdf",
      ),
    ).toBe("payslip-GREN 8993.pdf");

    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: pdfBlob,
      headers: {
        "content-type": "application/pdf",
        "content-disposition":
          'attachment; filename="payslip-GREN_8993-2027-01.pdf"',
      },
    } as any);

    const downloaded = await downloadMyPayslipPdf("item-42");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/payroll/my/payslips/item-42/pdf",
      { responseType: "blob" },
    );
    expect(downloaded.filename).toBe("payslip-GREN_8993-2027-01.pdf");
    expect(downloaded.blob).toBeInstanceOf(Blob);
    expect(downloaded.blob.type).toBe("application/pdf");
  });

  it("maps live run payload totals and item employee numbers", () => {
    const uiRun = toUiPayrollRun({
      id: "run-live",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      payDate: "2026-11-30",
      payFrequency: "monthly",
      status: "submitted",
      employeeCount: 3,
      grossTotal: 223333,
      deductionTotal: 0,
      netTotal: 223333,
      preparedBy: "44186fee-6ac8-480b-8c30-0195adf20f81",
      items: [
        {
          id: "item-live",
          employeeId: "7555aa9a-317c-4a75-8230-6c9113f1a3ee",
          employeeNumber: "EMP-A936B2FB",
          employeeName: "DANIEL HR",
          department: "QA Department",
          bankName: "Access Bank",
          bankAccountNumber: "9065808832",
          basicSalary: 500000,
          basicPay: 83333,
          grossPay: 83333,
          totalDeductions: 0,
          netPay: 83333,
        },
      ],
    });

    expect(uiRun.cycle).toBe("Monthly");
    expect(uiRun.status).toBe("Pending Approval");
    expect(uiRun.gross).toBe(223333);
    expect(uiRun.deductions).toBe(0);
    expect(uiRun.net).toBe(223333);
    expect(uiRun.employees).toBe(3);
    expect(uiRun.preparedBy).toBe("Payroll Admin");
    expect(uiRun.items?.[0].employeeNumber).toBe("EMP-A936B2FB");
    expect(uiRun.items?.[0].gross).toBe(83333);
    expect(uiRun.items?.[0].netPay).toBe(83333);
  });

  it("executes settings, rules, and compensation queries and mutations", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { data: [] } } as any);
    vi.mocked(apiClient.put).mockResolvedValue({ data: { data: {} } } as any);
    vi.mocked(apiClient.post).mockResolvedValue({ data: { data: {} } } as any);
    vi.mocked(apiClient.patch).mockResolvedValue({ data: { data: {} } } as any);

    const wrapper = createWrapper();
    renderHook(() => usePayrollSettings(), { wrapper });
    renderHook(() => useStatutoryRules(), { wrapper });
    renderHook(() => useEmployeeCompensations("emp-1"), { wrapper });

    const { result: updateSettings } = renderHook(
      () => useUpdatePayrollSettings(),
      { wrapper },
    );
    const { result: createRule } = renderHook(() => useCreateStatutoryRule(), {
      wrapper,
    });
    const { result: updateRule } = renderHook(() => useUpdateStatutoryRule(), {
      wrapper,
    });
    const { result: createComp } = renderHook(() => useCreateCompensation(), {
      wrapper,
    });

    await waitFor(() =>
      expect(apiClient.get).toHaveBeenCalledWith(
        "/payroll/employees/emp-1/compensations",
      ),
    );
    expect(apiClient.get).toHaveBeenCalledWith("/payroll/settings");
    expect(apiClient.get).toHaveBeenCalledWith("/payroll/statutory-rules");

    await updateSettings.current.mutateAsync({
      jurisdiction: "NG",
      currency: "NGN",
      payFrequency: "monthly",
    });
    expect(apiClient.put).toHaveBeenCalledWith("/payroll/settings", {
      jurisdiction: "NG",
      currency: "NGN",
      payFrequency: "monthly",
    });

    await createRule.current.mutateAsync({
      name: "Pension",
      calculationType: "percentage",
      basis: "basic",
      rate: "8",
      fixedAmount: 0,
      isActive: true,
    });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/statutory-rules", {
      name: "Pension",
      calculationType: "percentage",
      basis: "basic",
      rate: "8",
      fixedAmount: 0,
      isActive: true,
    });

    await updateRule.current.mutateAsync({
      id: "rule-1",
      name: "Pension Updated",
      isActive: false,
    });
    expect(apiClient.patch).toHaveBeenCalledWith(
      "/payroll/statutory-rules/rule-1",
      {
        name: "Pension Updated",
        isActive: false,
      },
    );

    await createComp.current.mutateAsync({
      employeeId: "emp-1",
      effectiveFrom: "2026-11-20",
      basicSalary: 500000,
    });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/compensations", {
      employeeId: "emp-1",
      effectiveFrom: "2026-11-20",
      basicSalary: 500000,
    });
  });

  it("executes complete run lifecycle and blob downloads", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { data: {} } } as any);
    vi.mocked(apiClient.post).mockResolvedValue({ data: { data: {} } } as any);

    const wrapper = createWrapper();
    renderHook(() => usePayrollRuns(), { wrapper });
    renderHook(() => usePayrollRun("run-1"), { wrapper });
    renderHook(() => useMyPayslips(), { wrapper });
    renderHook(() => useMyPayrollOverview(), { wrapper });
    renderHook(() => useMyPayrollCompensation(), { wrapper });

    const { result: createRun } = renderHook(() => useCreatePayrollRun(), {
      wrapper,
    });
    const { result: calculateRun } = renderHook(
      () => useCalculatePayrollRun(),
      { wrapper },
    );
    const { result: submitRun } = renderHook(() => useSubmitPayrollRun(), {
      wrapper,
    });
    const { result: approveRun } = renderHook(() => useApprovePayrollRun(), {
      wrapper,
    });
    const { result: finalizeRun } = renderHook(() => useFinalizePayrollRun(), {
      wrapper,
    });
    const { result: markPaid } = renderHook(() => useMarkPayrollRunPaid(), {
      wrapper,
    });

    await waitFor(() =>
      expect(apiClient.get).toHaveBeenCalledWith("/payroll/my/compensation"),
    );
    expect(apiClient.get).toHaveBeenCalledWith("/payroll/runs");
    expect(apiClient.get).toHaveBeenCalledWith("/payroll/runs/run-1");
    expect(apiClient.get).toHaveBeenCalledWith("/payroll/my/payslips");
    expect(apiClient.get).toHaveBeenCalledWith("/payroll/my/overview");

    await createRun.current.mutateAsync({
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      payDate: "2026-11-28",
    });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/runs", {
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      payDate: "2026-11-28",
    });

    await calculateRun.current.mutateAsync({ id: "run-1" });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/payroll/runs/run-1/calculate",
    );

    await submitRun.current.mutateAsync({ id: "run-1" });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/runs/run-1/submit");

    await approveRun.current.mutateAsync({ id: "run-1" });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/runs/run-1/approve");

    await finalizeRun.current.mutateAsync({ id: "run-1" });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/runs/run-1/finalize");

    await markPaid.current.mutateAsync({
      id: "run-1",
      paymentReference: "PR-1-PAY",
      paidAt: "2026-11-28T09:00:00.000Z",
    });
    expect(apiClient.post).toHaveBeenCalledWith("/payroll/runs/run-1/paid", {
      paymentReference: "PR-1-PAY",
      paidAt: "2026-11-28T09:00:00.000Z",
    });

    const blob = new Blob(["test"]);
    vi.mocked(apiClient.get).mockResolvedValue({ data: blob } as any);

    await downloadPayrollRunAudit("run-1");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/payroll/runs/run-1/download-audit",
      { responseType: "blob" },
    );

    const payslipRes = await downloadMyPayslipPdf("item-1");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/payroll/my/payslips/item-1/pdf",
      { responseType: "blob" },
    );
    expect(payslipRes.filename).toBe("payslip-item-1.pdf");
    expect(payslipRes.blob).toBeInstanceOf(Blob);
  });
});
