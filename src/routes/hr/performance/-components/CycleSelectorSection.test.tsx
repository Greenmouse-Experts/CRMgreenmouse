// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CycleSelectorSection from "./CycleSelectorSection";
import type { PerformanceCycle } from "@/api/performanceApi";

const sampleCycles: PerformanceCycle[] = [
  {
    id: "cycle-1",
    name: "fire",
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    dueDate: "2026-12-09",
    status: "goal_setting",
  },
  {
    id: "cycle-2",
    name: "test",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    dueDate: "2027-01-10",
    status: "self_assessment",
  },
];

describe("CycleSelectorSection", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders review cycle cards with dates and stage badges", () => {
    const onSelectCycle = vi.fn();

    render(
      <CycleSelectorSection
        cycles={sampleCycles}
        selectedCycleId={null}
        activeCycleId="cycle-1"
        onSelectCycle={onSelectCycle}
      />,
    );

    expect(screen.getByText("Review cycles")).toBeTruthy();
    expect(screen.getByText("2 cycles")).toBeTruthy();
    expect(screen.getByText("fire")).toBeTruthy();
    expect(screen.getByText("test")).toBeTruthy();
    expect(screen.getByText("Goal setting")).toBeTruthy();
    expect(screen.getByText("Self assessment")).toBeTruthy();
    expect(screen.getByText("Due 2026-12-09")).toBeTruthy();
    expect(screen.getByText("Latest")).toBeTruthy();
  });

  it("selects a cycle on click and clears selection when clicking All cycles or toggling active cycle", () => {
    const onSelectCycle = vi.fn();

    const { rerender } = render(
      <CycleSelectorSection
        cycles={sampleCycles}
        selectedCycleId={null}
        activeCycleId="cycle-1"
        onSelectCycle={onSelectCycle}
      />,
    );

    fireEvent.click(screen.getByText("test"));
    expect(onSelectCycle).toHaveBeenCalledWith("cycle-2");

    rerender(
      <CycleSelectorSection
        cycles={sampleCycles}
        selectedCycleId="cycle-2"
        activeCycleId="cycle-2"
        onSelectCycle={onSelectCycle}
      />,
    );

    fireEvent.click(screen.getByText("test"));
    expect(onSelectCycle).toHaveBeenCalledWith(null);

    fireEvent.click(screen.getByText("All cycles"));
    expect(onSelectCycle).toHaveBeenCalledWith(null);
  });
});
