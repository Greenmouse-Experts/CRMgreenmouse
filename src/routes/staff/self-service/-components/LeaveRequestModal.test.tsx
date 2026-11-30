// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LeaveRequestModal from "./LeaveRequestModal";

vi.mock("@/components/DialogModal", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef(({ children, title }: any, _ref: any) => (
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    )),
  };
});

describe("LeaveRequestModal", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders supporting document link when attached", () => {
    render(
      <LeaveRequestModal
        request={{
          id: "req-1",
          employee: "Ada Lovelace",
          type: "Sick",
          startDate: "2026-11-20",
          endDate: "2026-11-24",
          days: 5,
          status: "Pending",
          reason: "Medical recovery",
          supportingDocumentUrl: "https://cdn.example.com/sick-note.pdf",
        }}
        onClose={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    const link = screen.getByRole("link", { name: /View document/i });
    expect(link.getAttribute("href")).toBe(
      "https://cdn.example.com/sick-note.pdf",
    );
  });

  it("shows None attached when supportingDocumentUrl is missing", () => {
    render(
      <LeaveRequestModal
        request={{
          id: "req-2",
          employee: "Ada Lovelace",
          type: "Annual",
          startDate: "2026-11-20",
          endDate: "2026-11-21",
          days: 2,
          status: "Approved",
          reason: "Time off",
        }}
        onClose={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText("None attached")).toBeTruthy();
  });
});
