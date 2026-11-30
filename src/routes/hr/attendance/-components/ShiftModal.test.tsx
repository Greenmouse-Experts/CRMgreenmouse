// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShiftModal from "./ShiftModal";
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

describe("ShiftModal", () => {
  afterEach(() => {
    cleanup();
  });

  it("creates a shift with working days and reminder interval", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(
      <ShiftModal
        isOpen={true}
        shift={null}
        onClose={() => {}}
        onSave={onSave}
      />,
    );

    fireEvent.change(
      screen.getByPlaceholderText("e.g. Morning Shift (9am - 5pm)"),
      { target: { value: "Afternoon Shift" } },
    );

    // Toggle Saturday (6) on
    fireEvent.click(screen.getByRole("button", { name: "Sat" }));

    fireEvent.click(screen.getByRole("button", { name: /Create shift/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        {
          name: "Afternoon Shift",
          startTime: "09:00",
          endTime: "17:00",
          workingDays: [1, 2, 3, 4, 5, 6],
          lateGraceMinutes: 15,
          overtimeGraceMinutes: 15,
          clockOutReminderIntervalMinutes: 15,
        },
        undefined,
      );
    });
  });

  it("populates and updates an existing shift", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const existing: Shift = {
      id: "shift-9",
      name: "Core Hours",
      startTime: "08:30:00",
      endTime: "16:30:00",
      workingDays: [1, 2, 3],
      lateGraceMinutes: 10,
      overtimeGraceMinutes: 30,
      clockOutReminderIntervalMinutes: 20,
    };

    render(
      <ShiftModal
        isOpen={true}
        shift={existing}
        onClose={() => {}}
        onSave={onSave}
      />,
    );

    fireEvent.change(
      screen.getByDisplayValue("Core Hours"),
      { target: { value: "Core Hours Updated" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /Save shift/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        {
          name: "Core Hours Updated",
          startTime: "08:30",
          endTime: "16:30",
          workingDays: [1, 2, 3],
          lateGraceMinutes: 10,
          overtimeGraceMinutes: 30,
          clockOutReminderIntervalMinutes: 20,
        },
        "shift-9",
      );
    });
  });
});
