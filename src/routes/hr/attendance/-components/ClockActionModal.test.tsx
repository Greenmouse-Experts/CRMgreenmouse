// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ClockActionModal from "./ClockActionModal";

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

describe("ClockActionModal", () => {
  afterEach(() => {
    cleanup();
  });

  const today = "2026-11-30";
  const todayDates = new Set([today]);
  const staffOptions = [
    { id: "staff-1", name: "Ada Lovelace", email: "ada@example.com" },
    { id: "staff-2", name: "Grace Hopper", email: "grace@example.com" },
  ];

  const records = [
    {
      id: "rec-1",
      staffId: "staff-2",
      date: today,
      clockInAt: "2026-11-30T09:05:00.000Z",
    },
  ];

  it("allows clocking in a staff member without an open shift and clocking out one with an open shift", async () => {
    const onClockIn = vi.fn().mockResolvedValue(undefined);
    const onClockOut = vi.fn().mockResolvedValue(undefined);

    render(
      <ClockActionModal
        isOpen={true}
        staffOptions={staffOptions}
        records={records}
        todayDates={todayDates}
        defaultStaffId="staff-1"
        onClose={() => {}}
        onClockIn={onClockIn}
        onClockOut={onClockOut}
      />,
    );

    expect(screen.getByText("Not clocked in today")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Clock in/i }));

    await waitFor(() => {
      expect(onClockIn).toHaveBeenCalledWith("staff-1");
    });

    // Switch to Grace Hopper who already clocked in today
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "staff-2" },
    });

    expect(screen.getByText(/Clocked in today at/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Clock out/i }));

    await waitFor(() => {
      expect(onClockOut).toHaveBeenCalledWith("staff-2");
    });
  });
});
