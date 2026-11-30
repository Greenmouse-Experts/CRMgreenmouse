// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShiftsSection from "./ShiftsSection";
import type { Shift } from "@/api/attendanceApi";

vi.mock("@/components/DialogModal", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef(({ children, title }: any, ref: any) => {
      const [open, setOpen] = React.useState(false);
      React.useImperativeHandle(ref, () => ({
        open: () => setOpen(true),
        close: () => setOpen(false),
      }));
      if (!open) return null;
      return (
        <div data-testid="mock-modal">
          <div>{title}</div>
          {children}
        </div>
      );
    }),
  };
});

const shifts: Shift[] = [
  {
    id: "shift-1",
    name: "Morning Shift",
    startTime: "09:00",
    endTime: "17:00",
    workingDays: [1, 2, 3, 4, 5],
    lateGraceMinutes: 15,
    overtimeGraceMinutes: 20,
    clockOutReminderIntervalMinutes: 10,
    assignedStaffIds: ["staff-1"],
  },
  {
    id: "shift-2",
    name: "Night Shift",
    startTime: "21:00",
    endTime: "05:00",
    workingDays: [1, 2, 3, 4],
    lateGraceMinutes: 10,
    overtimeGraceMinutes: 15,
    clockOutReminderIntervalMinutes: 15,
  },
];

describe("ShiftsSection", () => {
  afterEach(() => {
    cleanup();
  });

  const staffNameMap = new Map<string, string>([["staff-1", "Ada Lovelace"]]);

  it("renders shifts and triggers create, edit, assign, assign-unassigned, and delete actions", async () => {
    const onCreateShift = vi.fn();
    const onEditShift = vi.fn();
    const onAssignShift = vi.fn();
    const onAssignUnassigned = vi.fn().mockResolvedValue(undefined);
    const onDeleteShift = vi.fn().mockResolvedValue(undefined);

    render(
      <ShiftsSection
        shifts={shifts}
        staffNameMap={staffNameMap}
        onCreateShift={onCreateShift}
        onEditShift={onEditShift}
        onAssignShift={onAssignShift}
        onAssignUnassigned={onAssignUnassigned}
        onDeleteShift={onDeleteShift}
      />,
    );

    expect(screen.getByText("Morning Shift")).toBeTruthy();
    expect(screen.getByText("Night Shift")).toBeTruthy();
    expect(screen.getByText("Ada Lovelace")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /New shift/i }));
    expect(onCreateShift).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Edit Morning Shift" }));
    expect(onEditShift).toHaveBeenCalledWith(shifts[0]);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Assign staff/i })[0],
    );
    expect(onAssignShift).toHaveBeenCalledWith(shifts[0]);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Assign unassigned employees to Morning Shift",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Auto-assign" }));

    await waitFor(() => {
      expect(onAssignUnassigned).toHaveBeenCalledWith(shifts[0]);
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Morning Shift" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete shift" }));

    await waitFor(() => {
      expect(onDeleteShift).toHaveBeenCalledWith("shift-1");
    });
  });

  it("filters shifts by search input", () => {
    render(
      <ShiftsSection
        shifts={shifts}
        staffNameMap={staffNameMap}
        onCreateShift={() => {}}
        onEditShift={() => {}}
        onAssignShift={() => {}}
        onDeleteShift={async () => {}}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Search shifts..."), {
      target: { value: "Night" },
    });

    expect(screen.queryByText("Morning Shift")).toBeNull();
    expect(screen.getByText("Night Shift")).toBeTruthy();
  });
});
