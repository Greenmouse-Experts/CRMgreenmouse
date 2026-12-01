// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TeamGoalsSection from "./TeamGoalsSection";
import type { TeamGoal } from "./types";

describe("TeamGoalsSection", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders normalized goal details cleanly", () => {
    const goals: TeamGoal[] = [
      {
        id: "d4709797-d971-4862-aeaa-25ae16559614",
        title: "test",
        description: "test tes",
        progress: 0,
        assignedTo: "emp new",
        category: "Business",
        kpi: "csat",
        target: "50",
        currentValue: 0,
        targetValue: 50,
        weight: 25,
        due: "2026-11-30",
      },
    ];

    render(<TeamGoalsSection goals={goals} />);

    expect(screen.getByText("1 active")).toBeTruthy();
    expect(screen.getByText("test")).toBeTruthy();
    expect(screen.getByText("test tes")).toBeTruthy();
    expect(screen.getByText("0%")).toBeTruthy();
    expect(screen.getByText("Weight: 25%")).toBeTruthy();
    expect(screen.getByText("0 / 50 csat")).toBeTruthy();
    expect(screen.getByText("emp new")).toBeTruthy();
    expect(screen.getByText("Due 2026-11-30")).toBeTruthy();
    expect(screen.getByText("Business")).toBeTruthy();
  });

  it("renders an edit weight trigger and calls onEditWeight when clicked", () => {
    const onEditWeight = vi.fn();
    const goal: TeamGoal = {
      id: "goal-1",
      title: "Launch V2 Portal",
      progress: 40,
      assignedTo: "Ada Lovelace",
      category: "Business",
      weight: 35,
    };

    render(<TeamGoalsSection goals={[goal]} onEditWeight={onEditWeight} />);

    const editButton = screen.getByRole("button", {
      name: "Edit weight for Launch V2 Portal",
    });
    expect(screen.getByText("Weight: 35%")).toBeTruthy();

    fireEvent.click(editButton);

    expect(onEditWeight).toHaveBeenCalledTimes(1);
    expect(onEditWeight).toHaveBeenCalledWith(goal);
  });
});
