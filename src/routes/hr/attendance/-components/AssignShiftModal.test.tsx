// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AssignShiftModal from "./AssignShiftModal";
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

describe("AssignShiftModal", () => {
  afterEach(() => {
    cleanup();
  });

  const shifts: Shift[] = [
    {
      id: "shift-1",
      name: "Morning Shift",
      startTime: "09:00",
      endTime: "17:00",
      workingDays: [1, 2, 3, 4, 5],
      assignedStaffIds: ["staff-1"],
    },
  ];

  const staffOptions = [
    { id: "staff-1", name: "Ada Lovelace", email: "ada@example.com" },
    {
      id: "staff-2",
      name: "Grace Hopper",
      email: "grace@example.com",
      department: "Engineering",
    },
  ];

  const staffNameMap = new Map([
    ["staff-1", "Ada Lovelace"],
    ["staff-2", "Grace Hopper"],
  ]);

  it("displays assigned staff and submits selected staff assignment", async () => {
    const onAssign = vi.fn().mockResolvedValue(undefined);

    render(
      <AssignShiftModal
        isOpen={true}
        shift={shifts[0]}
        shifts={shifts}
        staffOptions={staffOptions}
        staffNameMap={staffNameMap}
        onClose={() => {}}
        onAssign={onAssign}
      />,
    );

    expect(screen.getByText("Currently assigned (1):")).toBeTruthy();

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[1], { target: { value: "staff-2" } });

    fireEvent.click(screen.getByRole("button", { name: /Assign shift/i }));

    await waitFor(() => {
      expect(onAssign).toHaveBeenCalledWith({
        id: "shift-1",
        staffId: "staff-2",
      });
    });
  });
});
