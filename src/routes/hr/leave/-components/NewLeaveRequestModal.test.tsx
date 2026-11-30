// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import NewLeaveRequestModal from "./NewLeaveRequestModal";

const uploadFileMock = vi
  .fn()
  .mockResolvedValue("https://cdn.example.com/doc.pdf");

vi.mock("@/api/fileApi", () => ({
  uploadFile: (...args: any[]) => uploadFileMock(...args),
}));

const mockEmployees = [
  {
    id: "emp-1",
    firstName: "Amara",
    lastName: "Okafor",
    departmentId: "dept-eng",
    departmentName: "Engineering",
    lifecycleStatus: "active",
    isDraft: false,
  },
  {
    id: "emp-2",
    firstName: "Tunde",
    lastName: "Adeyemi",
    departmentId: "dept-eng",
    departmentName: "Engineering",
    lifecycleStatus: "active",
    isDraft: false,
  },
  {
    id: "emp-3",
    firstName: "Grace",
    lastName: "Danjuma",
    departmentId: "dept-sales",
    departmentName: "Sales",
    lifecycleStatus: "active",
    isDraft: false,
  },
  {
    id: "emp-draft",
    firstName: "Draft",
    lastName: "User",
    departmentId: "dept-eng",
    lifecycleStatus: "draft",
    isDraft: true,
  },
  {
    id: "emp-exited",
    firstName: "Exited",
    lastName: "User",
    departmentId: "dept-eng",
    lifecycleStatus: "exited",
    isDraft: false,
  },
];

vi.mock("@/api/employeesApi", () => ({
  useEmployees: () => ({
    data: mockEmployees,
    isLoading: false,
  }),
}));

vi.mock("@/api/leaveApi", () => ({
  toLeaveType: (v?: string) => v || "Annual",
  useLeaveTypes: () => ({
    data: [
      { id: "lt-annual", type: "Annual", code: "annual", name: "Annual Leave" },
      {
        id: "lt-sick",
        type: "Sick",
        code: "sick",
        name: "Sick Leave",
        evidenceAlwaysRequired: true,
      },
    ],
  }),
  useLeaveBalances: () => ({
    data: [{ type: "Annual", available: 15 }],
  }),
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

vi.mock("@/components/inputs/SimpleSelect", () => ({
  default: ({ value, onChange }: any) => (
    <select
      aria-label="Leave type"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="lt-annual">Annual Leave</option>
      <option value="lt-sick">Sick Leave</option>
    </select>
  ),
}));

describe("NewLeaveRequestModal", () => {
  afterEach(() => {
    cleanup();
    uploadFileMock.mockClear();
  });

  it("loads active employees from useEmployees and filters covering colleagues by selected employee department", () => {
    render(
      <NewLeaveRequestModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitRequest={vi.fn()}
      />,
    );

    const selects = screen.getAllByRole("combobox");
    const employeeSelect = selects[0];
    const coveringSelect = selects[3];

    // Employee select includes all active employees, excludes draft/exited
    expect(within(employeeSelect).queryByText("Amara Okafor")).toBeTruthy();
    expect(within(employeeSelect).queryByText("Tunde Adeyemi")).toBeTruthy();
    expect(within(employeeSelect).queryByText("Grace Danjuma")).toBeTruthy();
    expect(within(employeeSelect).queryByText("Draft User")).toBeNull();
    expect(within(employeeSelect).queryByText("Exited User")).toBeNull();

    // Default employee is Amara Okafor (Engineering): covering list only shows Tunde Adeyemi
    expect(within(coveringSelect).queryByText("Tunde Adeyemi")).toBeTruthy();
    expect(within(coveringSelect).queryByText("Amara Okafor")).toBeNull();
    expect(within(coveringSelect).queryByText("Grace Danjuma")).toBeNull();

    // Switch employee to Grace Danjuma (Sales, sole member): covering list shows no colleagues in same department
    fireEvent.change(employeeSelect, { target: { value: "emp-3" } });
    expect(
      within(coveringSelect).queryByText("No colleagues in same department"),
    ).toBeTruthy();
    expect(within(coveringSelect).queryByText("Tunde Adeyemi")).toBeNull();
  });

  it("submits selected employee and covering employee IDs from same department", async () => {
    const onSubmitRequest = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <NewLeaveRequestModal
        isOpen={true}
        onClose={onClose}
        onSubmitRequest={onSubmitRequest}
      />,
    );

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "emp-1" } });
    fireEvent.change(selects[3], { target: { value: "emp-2" } });
    fireEvent.change(
      screen.getByPlaceholderText("State the purpose of this leave request..."),
      { target: { value: "Family vacation" } },
    );

    fireEvent.click(screen.getByRole("button", { name: /Submit request/i }));

    await vi.waitFor(() => expect(onSubmitRequest).toHaveBeenCalledTimes(1));

    expect(onSubmitRequest.mock.calls[0][0]).toMatchObject({
      employeeId: "emp-1",
      emp: "Amara Okafor",
      coverId: "emp-2",
      cover: "Tunde Adeyemi",
      reason: "Family vacation",
    });
  });

  it("uploads supporting document and blocks required leave type without attachment", async () => {
    const onSubmitRequest = vi.fn().mockResolvedValue(undefined);

    render(
      <NewLeaveRequestModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitRequest={onSubmitRequest}
      />,
    );

    fireEvent.change(screen.getByLabelText("Leave type"), {
      target: { value: "lt-sick" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("State the purpose of this leave request..."),
      { target: { value: "Medical recovery" } },
    );

    // Without document, submission is blocked
    fireEvent.click(screen.getByRole("button", { name: /Submit request/i }));
    expect(onSubmitRequest).not.toHaveBeenCalled();

    // Attach & upload supporting document
    const file = new File(["doctor note"], "note.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText("Supporting document"), {
      target: { files: [file] },
    });

    await vi.waitFor(() => expect(uploadFileMock).toHaveBeenCalledWith(file));
    await vi.waitFor(() => expect(screen.getByText("note.pdf")).toBeTruthy());

    fireEvent.click(screen.getByRole("button", { name: /Submit request/i }));

    await vi.waitFor(() => expect(onSubmitRequest).toHaveBeenCalledTimes(1));
    expect(onSubmitRequest.mock.calls[0][0]).toMatchObject({
      supportingDocumentUrl: "https://cdn.example.com/doc.pdf",
    });
  });
});
