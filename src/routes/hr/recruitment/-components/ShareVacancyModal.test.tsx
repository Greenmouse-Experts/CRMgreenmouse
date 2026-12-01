// @vitest-environment jsdom
import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ReactNode,
} from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ShareVacancyModal from "./ShareVacancyModal";

const publicationMock = vi.fn();

vi.mock("@/components/DialogModal", () => ({
  default: forwardRef(
    (
      {
        children,
        title,
      }: {
        children: ReactNode;
        title?: ReactNode;
      },
      ref,
    ) => {
      const [open, setOpen] = useState(false);
      useImperativeHandle(ref, () => ({
        open: () => setOpen(true),
        close: () => setOpen(false),
      }));
      if (!open) return null;
      return (
        <div role="dialog">
          <div>{title}</div>
          {children}
        </div>
      );
    },
  ),
}));

vi.mock("@/api/recruitmentApi", () => ({
  useVacancyPublication: (id?: string, enabled?: boolean) =>
    publicationMock(id, enabled),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("ShareVacancyModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("loads /recruitment/vacancies/:id/publication and renders canonical + social share links", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    publicationMock.mockReturnValue({
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
      data: {
        id: "2f58546b-9b1d-441b-a2f5-9a288416fa50",
        vacancyNumber: "VAC-FD403910",
        jobTitle: "qa",
        departmentName: "dev ops",
        workLocation: "Lagos",
        status: "published",
        companyName: "DANDYTECH",
        canonicalPath:
          "/careers/dandytech-a3ccb66a/jobs/2f58546b-9b1d-441b-a2f5-9a288416fa50",
        canonicalUrl:
          "https://crmgreenmouse.netlify.app/careers/dandytech-a3ccb66a/jobs/2f58546b-9b1d-441b-a2f5-9a288416fa50",
        shareLinks: {
          linkedin:
            "https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fcrmgreenmouse.netlify.app",
          facebook:
            "https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fcrmgreenmouse.netlify.app",
          x: "https://twitter.com/intent/tweet?url=https%3A%2F%2Fcrmgreenmouse.netlify.app",
          whatsapp: "https://wa.me/?text=qa",
          email: "mailto:?subject=qa&body=link",
        },
        googleJobs: {
          eligible: false,
          issues: ["Structured workplace type is required"],
        },
      },
    });

    render(
      <ShareVacancyModal
        vacancyId="2f58546b-9b1d-441b-a2f5-9a288416fa50"
        vacancyTitle="qa"
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(publicationMock).toHaveBeenCalledWith(
      "2f58546b-9b1d-441b-a2f5-9a288416fa50",
      true,
    );

    const input = screen.getByLabelText("Direct job link") as HTMLInputElement;
    expect(input.value).toBe(
      "https://crmgreenmouse.netlify.app/careers/dandytech-a3ccb66a/jobs/2f58546b-9b1d-441b-a2f5-9a288416fa50",
    );

    fireEvent.click(screen.getByRole("button", { name: /^Copy link$/i }));
    expect(writeText).toHaveBeenCalledWith(input.value);

    expect(
      screen
        .getByRole("link", { name: "Share on LinkedIn" })
        .getAttribute("href"),
    ).toContain("linkedin.com");
    expect(
      screen
        .getByRole("link", { name: "Share on Facebook" })
        .getAttribute("href"),
    ).toContain("facebook.com");
    expect(
      screen
        .getByRole("link", { name: "Share on X (Twitter)" })
        .getAttribute("href"),
    ).toContain("twitter.com");
    expect(
      screen
        .getByRole("link", { name: "Share on WhatsApp" })
        .getAttribute("href"),
    ).toContain("wa.me");
    expect(
      screen.getByRole("link", { name: "Share on Email" }).getAttribute("href"),
    ).toContain("mailto:");

    expect(
      screen.getByText("Structured workplace type is required"),
    ).toBeTruthy();
  });

  it("shows error state and retries on failure", () => {
    const refetch = vi.fn();
    publicationMock.mockReturnValue({
      isLoading: false,
      isError: true,
      isFetching: false,
      error: new Error("Vacancy not published"),
      refetch,
    });

    render(
      <ShareVacancyModal
        vacancyId="vac-1"
        vacancyTitle="qa"
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Could not load share links")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Try again/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
