// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StaffNewLeaveRequestModal from "./StaffNewLeaveRequestModal";

const uploadFileMock = vi
  .fn()
  .mockResolvedValue("https://cdn.example.com/sick-note.pdf");

vi.mock("@/api/fileApi", () => ({
  uploadFile: (...args: any[]) => uploadFileMock(...args),
}));

vi.mock("@/api/employeesApi", () => ({
  useEmployeeColleagues: () => ({
    data: {
      data: [
        {
          id: "emp-colleague",
          firstName: "Tunde",
          lastName: "Adeyemi",
          lifecycleStatus: "active",
          isDraft: false,
        },
      ],
    },
  }),
}));

vi.mock("@/api/leaveApi", () => ({
  toLeaveType: (v?: string) => v || "Annual",
  useLeaveTypes: () => ({
    data: [
      {
        id: "lt-sick",
        type: "Sick",
        code: "sick",
        name: "Sick Leave",
        requiresEvidenceOverDays: 2,
      },
    ],
  }),
  useLeaveBalances: () => ({
    data: [{ type: "Sick", available: 10 }],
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

describe("StaffNewLeaveRequestModal", () => {
  afterEach(() => {
    cleanup();
    uploadFileMock.mockClear();
  });

  it("uploads supporting document and sends supportingDocumentUrl on submit", async () => {
    const onSubmitRequest = vi.fn().mockResolvedValue(undefined);

    render(
      <StaffNewLeaveRequestModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitRequest={onSubmitRequest}
        employeeName="Ada Lovelace"
        currentEmployeeId="emp-self"
        defaultType="Sick"
      />,
    );

    fireEvent.change(
      screen.getByPlaceholderText("State the purpose of your leave request..."),
      { target: { value: "Flu recovery" } },
    );

    // Default date range is 5 days (> requiresEvidenceOverDays: 2), so submit without doc is blocked
    fireEvent.click(screen.getByRole("button", { name: /Submit request/i }));
    expect(onSubmitRequest).not.toHaveBeenCalled();

    const file = new File(["medical certificate"], "medical.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText("Supporting document"), {
      target: { files: [file] },
    });

    await vi.waitFor(() => expect(uploadFileMock).toHaveBeenCalledWith(file));
    await vi.waitFor(() =>
      expect(screen.getByText("medical.pdf")).toBeTruthy(),
    );

    fireEvent.click(screen.getByRole("button", { name: /Submit request/i }));

    await vi.waitFor(() => expect(onSubmitRequest).toHaveBeenCalledTimes(1));
    expect(onSubmitRequest.mock.calls[0][0]).toMatchObject({
      leaveTypeId: "lt-sick",
      reason: "Flu recovery",
      supportingDocumentUrl: "https://cdn.example.com/sick-note.pdf",
    });
  });
});
