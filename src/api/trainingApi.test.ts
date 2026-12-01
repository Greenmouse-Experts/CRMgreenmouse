// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "./simpleApi";
import {
  extractMyLearningDetail,
  extractMyLearningItems,
  normalizeMyLearningEntry,
  useMarkTrainingAttendance,
  useMyTrainingLearningDetail,
} from "./trainingApi";

vi.mock("./simpleApi", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

describe("trainingApi my-learning helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("extracts my-learning items from flat, nested, and keyed payload wrappers", () => {
    expect(
      extractMyLearningItems([{ id: "e-1", courseId: "c-1" }]),
    ).toHaveLength(1);
    expect(
      extractMyLearningItems({ data: [{ id: "e-2", courseId: "c-2" }] }),
    ).toHaveLength(1);
    expect(
      extractMyLearningItems({
        data: { enrollments: [{ id: "e-3", courseId: "c-3" }] },
      }),
    ).toHaveLength(1);
    expect(
      extractMyLearningItems({
        data: { data: [{ id: "e-4", courseId: "c-4" }] },
      }),
    ).toHaveLength(1);
    expect(extractMyLearningItems({ items: [{ id: "e-5" }] })).toHaveLength(1);
    expect(extractMyLearningItems(null)).toEqual([]);
  });

  it("extracts single my-learning detail from flat, wrapped, and nested wrappers", () => {
    expect(
      extractMyLearningDetail({
        data: {
          enrollment: { id: "enr-1", courseId: "course-1" },
          course: { id: "course-1", title: "Security" },
        },
      })?.enrollment?.id,
    ).toBe("enr-1");

    expect(
      extractMyLearningDetail({
        data: {
          data: { id: "enr-2", courseId: "course-2" },
        },
      })?.id,
    ).toBe("enr-2");

    expect(
      extractMyLearningDetail({
        payload: { item: { id: "enr-3", courseId: "course-3" } },
      })?.id,
    ).toBe("enr-3");

    expect(extractMyLearningDetail(null)).toBeNull();
  });

  it("normalizes both nested { enrollment, course, session } and flat my-learning items", () => {
    const nested = normalizeMyLearningEntry({
      enrollment: {
        id: "enr-1",
        courseId: "course-1",
        sessionId: "sess-1",
        status: "completed",
        attendanceStatus: "attended",
        certificateEligible: true,
        certificateUrl: "https://example.com/cert.pdf",
      },
      course: {
        id: "course-1",
        tenantId: "tenant-1",
        title: "Security Essentials",
        category: "compliance",
        defaultDeliveryMode: "virtual",
        learningObjectives: "<p>Protect data</p>",
        mandatory: true,
        certificateOnCompletion: true,
        targetType: "department",
        targetIds: ["dept-1"],
        status: "published",
        participants: [
          { id: "part-1", employeeId: "emp-1", sessionId: "sess-1" },
        ],
      },
      session: {
        id: "sess-1",
        tenantId: "tenant-1",
        courseId: "course-1",
        startsAt: "2026-12-01T09:00:00.000Z",
        endsAt: "2026-12-01T11:00:00.000Z",
        deliveryMode: "virtual",
        capacity: 30,
        trainerType: "internal",
        internalTrainerId: "staff-1",
        status: "scheduled",
      },
      materials: [{ id: "mat-1", title: "Handbook" }],
    });

    expect(nested).not.toBeNull();
    expect(nested?.enrollmentId).toBe("enr-1");
    expect(nested?.courseId).toBe("course-1");
    expect(nested?.courseTitle).toBe("Security Essentials");
    expect(nested?.status).toBe("completed");
    expect(nested?.certificateUrl).toBe("https://example.com/cert.pdf");
    expect(nested?.courseRecord.category).toBe("compliance");
    expect(nested?.courseRecord.targetIds).toEqual(["dept-1"]);
    expect(nested?.sessions).toHaveLength(1);
    expect(nested?.participants).toHaveLength(1);
    expect(nested?.materials).toHaveLength(1);

    const flat = normalizeMyLearningEntry({
      id: "enr-2",
      courseId: "course-2",
      courseTitle: "Customer Empathy",
      category: "sales",
      defaultDeliveryMode: "in_person",
      status: "enrolled",
    });

    expect(flat?.courseId).toBe("course-2");
    expect(flat?.courseTitle).toBe("Customer Empathy");
    expect(flat?.courseRecord.category).toBe("sales");
    expect(flat?.courseRecord.defaultDeliveryMode).toBe("in_person");
    expect(flat?.status).toBe("enrolled");
  });

  it("fetches single enrollment detail from /training/my-learning/:enrollmentId", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        data: {
          enrollment: {
            id: "enr-42",
            courseId: "course-42",
            status: "enrolled",
            attendanceStatus: "not_recorded",
          },
          course: {
            id: "course-42",
            title: "Leadership Foundations",
            category: "management",
            defaultDeliveryMode: "hybrid",
            learningObjectives: "<p>Lead effectively</p>",
            mandatory: false,
            certificateOnCompletion: true,
            targetType: "all",
            status: "published",
          },
          sessions: [
            {
              id: "sess-42",
              tenantId: "tenant-1",
              courseId: "course-42",
              startsAt: "2026-12-10T10:00:00.000Z",
              endsAt: "2026-12-10T12:00:00.000Z",
              deliveryMode: "hybrid",
              capacity: 20,
              trainerType: "external",
              externalProvider: "Acme Academy",
              status: "scheduled",
            },
          ],
          materials: [{ id: "mat-42", title: "Slides.pdf" }],
        },
      },
    });

    const { result } = renderHook(() => useMyTrainingLearningDetail("enr-42"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiClient.get).toHaveBeenCalledWith("/training/my-learning/enr-42");
    expect(result.current.data?.enrollmentId).toBe("enr-42");
    expect(result.current.data?.courseId).toBe("course-42");
    expect(result.current.data?.courseTitle).toBe("Leadership Foundations");
    expect(result.current.data?.sessions).toHaveLength(1);
    expect(result.current.data?.materials).toHaveLength(1);
  });

  it("does not request /training/my-learning/:enrollmentId when enrollmentId is missing", () => {
    const { result } = renderHook(
      () => useMyTrainingLearningDetail(undefined),
      { wrapper: createWrapper() },
    );

    expect(result.current.fetchStatus).toBe("idle");
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it("marks session attendance with trimmed required notes via PUT /training/sessions/:id/attendance/:enrollmentId", async () => {
    vi.mocked(apiClient.put).mockResolvedValueOnce({
      data: { data: { status: "attended" } },
    });

    const { result } = renderHook(() => useMarkTrainingAttendance(), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({
      sessionId: "sess-1",
      enrollmentId: "enr-1",
      status: "attended",
      notes: "  Arrived 5 mins early and completed lab  ",
    });

    expect(apiClient.put).toHaveBeenCalledWith(
      "/training/sessions/sess-1/attendance/enr-1",
      {
        status: "attended",
        notes: "Arrived 5 mins early and completed lab",
      },
    );
  });
});
