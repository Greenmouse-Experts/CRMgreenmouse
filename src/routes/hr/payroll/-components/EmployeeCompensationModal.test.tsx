// @vitest-environment jsdom
import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ReactNode,
} from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EmployeeCompensationModal, {
  getLatestCompensation,
} from "./EmployeeCompensationModal";
import type { PayrollCompensation } from "@/api/payrollApi";

const employeesList = [
  {
    id: "665d86f1-92f8-4f0a-9d01-d57d835d379f",
    firstName: "Ada",
    lastName: "Okafor",
    email: "ada@example.com",
  },
  {
    id: "emp-no-comp",
    firstName: "Chidi",
    lastName: "Bello",
    email: "chidi@example.com",
  },
  {
    id: "emp-other",
    firstName: "Ngozi",
    lastName: "Eze",
    email: "ngozi@example.com",
  },
];

const compensationsByEmployee: Record<string, PayrollCompensation[]> = {
  "665d86f1-92f8-4f0a-9d01-d57d835d379f": [
    {
      id: "c8f69a87-9154-4835-ba48-c193e8d6d412",
      tenantId: "da7457ab-612b-4e7e-a26f-18a912031e61",
      employeeId: "665d86f1-92f8-4f0a-9d01-d57d835d379f",
      effectiveFrom: "2026-12-01",
      basicSalary: 540000,
      allowances: [{ name: "House", amount: 25000 }],
      bonuses: [{ name: "Puntuality", amount: 12000 }],
      deductions: [{ name: "Lateness", amount: 2000 }],
      createdAt: "2026-12-01T10:13:37.229Z",
    },
  ],
  "emp-no-comp": [],
  "emp-other": [
    {
      id: "comp-old",
      employeeId: "emp-other",
      effectiveFrom: "2026-06-01",
      basicSalary: 300000,
      allowances: [],
      bonuses: [],
      deductions: [],
      createdAt: "2026-06-01T09:00:00.000Z",
    },
    {
      id: "comp-new",
      employeeId: "emp-other",
      effectiveFrom: "2026-11-15",
      basicSalary: 450000,
      allowances: [{ name: "Transport", amount: 40000 }],
      bonuses: [],
      deductions: [{ name: "Loan", amount: 15000 }],
      createdAt: "2026-11-15T09:00:00.000Z",
    },
  ],
};

const mutateAsyncMock = vi.fn();

vi.mock("@/components/DialogModal", () => ({
  default: forwardRef(
    (
      {
        children,
        title,
      }: {
        children: ReactNode;
        title?: ReactNode;
      },
      ref,
    ) => {
      const [open, setOpen] = useState(false);
      useImperativeHandle(ref, () => ({
        open: () => setOpen(true),
        close: () => setOpen(false),
      }));
      if (!open) return null;
      return (
        <div role="dialog">
          <div>{title}</div>
          {children}
        </div>
      );
    },
  ),
}));

vi.mock("@/api/employeesApi", () => ({
  useEmployees: () => ({
    data: employeesList,
    isLoading: false,
  }),
}));

vi.mock("@/api/payrollApi", () => ({
  useEmployeeCompensations: (employeeId?: string) => ({
    data: employeeId ? (compensationsByEmployee[employeeId] ?? []) : [],
    isPending: !employeeId,
    isFetching: false,
  }),
  useCreateCompensation: () => ({
    mutateAsync: mutateAsyncMock,
    isPending: false,
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    promise: vi.fn((promise: Promise<unknown>) => ({
      unwrap: () => promise,
    })),
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe("EmployeeCompensationModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("picks the latest compensation record by effectiveFrom then createdAt", () => {
    const latest = getLatestCompensation(compensationsByEmployee["emp-other"]);
    expect(latest?.id).toBe("comp-new");
    expect(getLatestCompensation([])).toBeNull();
  });

  it("auto-prefills compensation fields when an employee is selected and updates/resets on change", async () => {
    render(<EmployeeCompensationModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(
        (screen.getByLabelText("Basic salary") as HTMLInputElement).value,
      ).toBe("540000");
    });

    expect(
      (screen.getByLabelText("Effective from") as HTMLInputElement).value,
    ).toBe("2026-12-01");
    expect(screen.getByDisplayValue("House")).toBeTruthy();
    expect(screen.getByDisplayValue("25000")).toBeTruthy();
    expect(screen.getByDisplayValue("Puntuality")).toBeTruthy();
    expect(screen.getByDisplayValue("12000")).toBeTruthy();
    expect(screen.getByDisplayValue("Lateness")).toBeTruthy();
    expect(screen.getByDisplayValue("2000")).toBeTruthy();

    const employeeSelect = screen.getByLabelText("Employee") as HTMLSelectElement;

    // Switch to employee with no prior compensation -> resets form cleanly
    fireEvent.change(employeeSelect, { target: { value: "emp-no-comp" } });

    await waitFor(() => {
      expect(
        (screen.getByLabelText("Basic salary") as HTMLInputElement).value,
      ).toBe("");
    });
    expect(screen.queryByDisplayValue("House")).toBeNull();

    // Switch to employee with multiple compensations -> prefills newest record
    fireEvent.change(employeeSelect, { target: { value: "emp-other" } });

    await waitFor(() => {
      expect(
        (screen.getByLabelText("Basic salary") as HTMLInputElement).value,
      ).toBe("450000");
    });
    expect(
      (screen.getByLabelText("Effective from") as HTMLInputElement).value,
    ).toBe("2026-11-15");
    expect(screen.getByDisplayValue("Transport")).toBeTruthy();
    expect(screen.getByDisplayValue("40000")).toBeTruthy();
    expect(screen.getByDisplayValue("Loan")).toBeTruthy();
    expect(screen.getByDisplayValue("15000")).toBeTruthy();
  });
});
