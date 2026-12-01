// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/api/simpleApi";
import SessionDetailModal from "./SessionDetailModal";
import type { TrainingSession } from "./types";

vi.mock("@/api/simpleApi", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: any) => <a {...props}>{children}</a>,
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  Toaster: () => null,
}));

const sampleSession: TrainingSession = {
  id: "sess-1",
  courseId: "course-1",
  course: "Workplace Safety",
  date: "Dec 1, 2026",
  mode: "Virtual",
  trainer: "Ada Lovelace",
  capacity: 20,
  enrolled: 2,
  status: "In Progress",
};

const renderModal = (onClose = vi.fn()) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return {
    onClose,
    ...render(
      <QueryClientProvider client={queryClient}>
        <SessionDetailModal isOpen onClose={onClose} session={sampleSession} />
      </QueryClientProvider>,
    ),
  };
};

describe("SessionDetailModal attendance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute("open");
    });

    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url === "/training/sessions/sess-1/participants") {
        return {
          data: {
            data: [
              {
                enrollment: {
                  id: "enr-unrecorded",
                  courseId: "course-1",
                  sessionId: "sess-1",
                  employeeId: "emp-1",
                  status: "enrolled",
                  attendanceStatus: "not_recorded",
                  attendanceNotes: null,
                  attendanceRecordedBy: null,
                  attendanceRecordedAt: null,
                },
                employee: {
                  id: "emp-1",
                  firstName: "Grace",
                  lastName: "Hopper",
                  employeeNumber: "EMP-001",
                  department: "Engineering",
                },
              },
              {
                enrollment: {
                  id: "366d9afe-5db1-4a89-9883-9f6e0b75f7d8",
                  courseId: "course-1",
                  sessionId: "sess-1",
                  employeeId: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
                  status: "enrolled",
                  attendanceStatus: "attended",
                  attendanceNotes: "asdad",
                  attendanceRecordedBy: "44186fee-6ac8-480b-8c30-0195adf20f81",
                  attendanceRecordedAt: "2026-12-01T15:42:06.976Z",
                },
                employee: {
                  id: "1b4daa9d-2e37-4377-8acc-2255b44052f6",
                  firstName: "DANIEL",
                  lastName: "NWANKWO",
                  employeeNumber: "GREN_8993",
                  department: "QA Department",
                },
              },
            ],
          },
        } as any;
      }
      return {
        data: {
          data: {
            id: "course-1",
            title: "Workplace Safety",
            sessions: [],
          },
        },
      } as any;
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("requires non-empty notes before saving, hides attendance buttons once recorded, and hides Move/Complete/Certificate buttons", async () => {
    vi.mocked(apiClient.put).mockResolvedValueOnce({
      data: { data: { status: "excused" } },
    } as any);

    renderModal();

    await screen.findByText("Grace Hopper");
    await screen.findByText("DANIEL NWANKWO");

    // Move, Complete, and Certificate buttons are hidden
    expect(screen.queryByRole("button", { name: /^Move$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Complete$/i })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Certificate|Update cert/i }),
    ).toBeNull();

    // Recorded participant shows note & recorded date, and has no attendance action buttons
    expect(screen.getByText("Note: asdad")).toBeTruthy();
    expect(screen.getByText(/Recorded Dec 1, 2026/i)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Attended/i })).toHaveLength(
      1,
    );
    expect(screen.getAllByRole("button", { name: /Absent/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Excused/i })).toHaveLength(1);

    // Click Excused on unrecorded participant
    fireEvent.click(screen.getByRole("button", { name: /Excused/i }));

    const noteInput = screen.getByLabelText(
      "Attendance notes for Grace Hopper",
    ) as HTMLInputElement;
    const saveButton = screen.getByRole("button", {
      name: /Save attendance/i,
    }) as HTMLButtonElement;

    expect(noteInput.required).toBe(true);
    expect(saveButton.disabled).toBe(true);

    // Whitespace-only still keeps Save disabled
    fireEvent.change(noteInput, { target: { value: "   " } });
    expect(saveButton.disabled).toBe(true);

    fireEvent.change(noteInput, {
      target: { value: "Approved medical leave" },
    });
    expect(saveButton.disabled).toBe(false);

    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        "/training/sessions/sess-1/attendance/enr-unrecorded",
        {
          status: "excused",
          notes: "Approved medical leave",
        },
      );
    });
  });
});
