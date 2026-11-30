// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mapBackendLeaveRequest } from "@/api/leaveApi";
import PersonalLeaveHistoryTable from "./PersonalLeaveHistoryTable";

describe("mapBackendLeaveRequest + PersonalLeaveHistoryTable", () => {
  afterEach(() => {
    cleanup();
  });

  const sampleBackendItem = {
    request: {
      id: "05e77e9c-c8bf-49a5-a2d5-f557584c7fb1",
      tenantId: "a3ccb66a-4a44-40e6-b0b0-5ffcd7ce8c51",
      employeeId: "3da2631c-03c3-4a27-96f6-a799ff487eed",
      leaveTypeId: "96da954d-374e-4b38-938c-c29524bd106e",
      coveringEmployeeId: "b5bba8ae-dda9-4c24-9ee3-53818318f031",
      startDate: "2026-11-30",
      endDate: "2026-12-04",
      isHalfDay: false,
      halfDayPeriod: null,
      daysRequested: "5.00",
      reason: "no reason",
      contactPhone: "234 9065808832",
      contactAddress: "lagos",
      supportingDocumentUrl:
        "https://res.cloudinary.com/greenmouse-tech/image/upload/v1796037878/CRM/%5Bobject%20Object%5D/uvmcryclypdkmfh457tv.jpg",
      status: "manager_pending",
      rejectionReason: null,
      createdAt: "2026-11-30T11:24:40.225Z",
    },
    leaveTypeName: "test",
    employeeName: "emp new",
  };

  it("maps nested { request, leaveTypeName, employeeName } payload accurately", () => {
    const mapped = mapBackendLeaveRequest(sampleBackendItem);

    expect(mapped).toMatchObject({
      id: "05e77e9c-c8bf-49a5-a2d5-f557584c7fb1",
      employeeId: "3da2631c-03c3-4a27-96f6-a799ff487eed",
      emp: "emp new",
      leaveTypeId: "96da954d-374e-4b38-938c-c29524bd106e",
      leaveTypeName: "test",
      coverId: "b5bba8ae-dda9-4c24-9ee3-53818318f031",
      days: 5,
      status: "Pending Manager Approval",
      reason: "no reason",
      phone: "234 9065808832",
      address: "lagos",
      half: "No",
      startDate: "2026-11-30",
      endDate: "2026-12-04",
      supportingDocumentUrl:
        "https://res.cloudinary.com/greenmouse-tech/image/upload/v1796037878/CRM/%5Bobject%20Object%5D/uvmcryclypdkmfh457tv.jpg",
    });
  });

  it("renders mapped request fields, document link, and expanded details in PersonalLeaveHistoryTable", () => {
    const mapped = {
      ...mapBackendLeaveRequest(sampleBackendItem),
      cover: "Tunde Adeyemi",
    };

    render(
      <PersonalLeaveHistoryTable
        requests={[mapped]}
        onCancelRequest={vi.fn()}
      />,
    );

    expect(screen.getByText("test")).toBeTruthy();
    expect(screen.getByText("5 days")).toBeTruthy();
    expect(screen.getByText("Tunde Adeyemi")).toBeTruthy();
    expect(screen.getByText("Pending Manager Approval")).toBeTruthy();

    const docLink = screen.getByRole("link", { name: /View/i });
    expect(docLink.getAttribute("href")).toBe(
      sampleBackendItem.request.supportingDocumentUrl,
    );

    fireEvent.click(screen.getByRole("button", { name: /Details/i }));

    expect(screen.getByText("no reason")).toBeTruthy();
    expect(screen.getByText("234 9065808832")).toBeTruthy();
    expect(screen.getByText("lagos")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /View supporting document/i }),
    ).toBeTruthy();
  });
});
