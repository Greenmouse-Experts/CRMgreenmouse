// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProbationReviewsCard from "./ProbationReviewsCard";
import type { ProbationReview } from "@/api/onboardingApi";

const sampleReviews: ProbationReview[] = [
  {
    id: "rev-1",
    title: "30-day check-in",
    status: "pending",
    completed: false,
  },
  {
    id: "rev-2",
    title: "60-day review",
    status: "completed",
    completed: true,
    notes: "On track",
  },
];

describe("ProbationReviewsCard", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders reviews alongside Extend and Confirm Permanent actions", () => {
    const onCompleteReview = vi.fn();
    const onConfirmProbation = vi.fn();
    const onExtendProbation = vi.fn();

    render(
      <ProbationReviewsCard
        hireName="Ada Lovelace"
        reviews={sampleReviews}
        onCompleteReview={onCompleteReview}
        onConfirmProbation={onConfirmProbation}
        onExtendProbation={onExtendProbation}
      />,
    );

    expect(screen.getByText("1 of 2 done")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Complete" }));
    expect(onCompleteReview).toHaveBeenCalledWith(sampleReviews[0]);

    fireEvent.click(screen.getByRole("button", { name: "Extend" }));
    expect(onExtendProbation).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Confirm Permanent" }));
    expect(onConfirmProbation).toHaveBeenCalledTimes(1);
  });
});
