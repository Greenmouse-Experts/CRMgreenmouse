import { describe, expect, it } from "vitest";
import { deriveAttendanceStatus } from "./attendanceApi";

describe("deriveAttendanceStatus", () => {
  it("returns 'Clocked In' when clocked in without clock-out or absence marker", () => {
    expect(
      deriveAttendanceStatus({
        clockInAt: "2026-12-02T15:21:59.745Z",
        clockOutAt: null,
        markedAbsentAt: null,
        absenceReason: null,
      }),
    ).toBe("Clocked In");
  });

  it("returns 'Missed Clock Out' when absenceReason is missed_clock_out", () => {
    expect(
      deriveAttendanceStatus({
        clockInAt: "2026-12-01T08:56:02.182Z",
        clockOutAt: null,
        markedAbsentAt: "2026-12-02T15:21:59.745Z",
        absenceReason: "missed_clock_out",
      }),
    ).toBe("Missed Clock Out");
  });

  it("returns 'Clocked Out' when both clockInAt and clockOutAt are present", () => {
    expect(
      deriveAttendanceStatus({
        clockInAt: "2026-11-30T09:00:00.000Z",
        clockOutAt: "2026-11-30T17:00:00.000Z",
        markedAbsentAt: null,
        absenceReason: null,
      }),
    ).toBe("Clocked Out");
  });

  it("returns 'Absent' when markedAbsentAt is set without missed_clock_out reason", () => {
    expect(
      deriveAttendanceStatus({
        clockInAt: null,
        clockOutAt: null,
        markedAbsentAt: "2026-12-02T15:21:59.745Z",
        absenceReason: "no_show",
      }),
    ).toBe("Absent");
  });
});
