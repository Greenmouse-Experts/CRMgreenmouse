import { describe, expect, it } from "vitest";
import {
  findOfferDetailsForApplication,
  findOfferForApplication,
  formatApplicationSource,
  formatVacancySalaryRange,
  mapBackendVacancyStatus,
  toUiCandidate,
  toUiVacancy,
} from "./mappers";

describe("recruitment mappers", () => {
  it("maps all backend vacancy statuses accurately without collapsing approved into published", () => {
    expect(mapBackendVacancyStatus("draft")).toBe("Draft");
    expect(mapBackendVacancyStatus("pending_approval")).toBe(
      "Pending Approval",
    );
    expect(mapBackendVacancyStatus("approved")).toBe("Approved");
    expect(mapBackendVacancyStatus("published")).toBe("Published");
    expect(mapBackendVacancyStatus("unpublished")).toBe("Unpublished");
    expect(mapBackendVacancyStatus("rejected")).toBe("Rejected");
    expect(mapBackendVacancyStatus("closed")).toBe("Closed");
    expect(mapBackendVacancyStatus("archived")).toBe("Archived");
  });

  it("maps RecruitmentVacancy applicantCount, vacancyNumber, workLocation, and lookup names", () => {
    const ui = toUiVacancy(
      {
        id: "vac-uuid-1",
        vacancyNumber: "VAC-FD403910",
        jobTitle: "QA Engineer",
        departmentName: "qa",
        openings: 2,
        applicantCount: 7,
        closingDate: "2026-12-24",
        status: "pending_approval",
        workLocation: "Lagos",
        salaryMinimum: 400000,
        salaryMaximum: 500000,
        salaryCurrency: "NGN",
        salaryPeriod: "monthly",
        hiringManagerId: "mgr-1",
        approverId: "app-1",
      },
      { "mgr-1": "Ada Okafor", "app-1": "Daniel HR" },
    );

    expect(ui.vacancyNumber).toBe("VAC-FD403910");
    expect(ui.applicants).toBe(7);
    expect(ui.location).toBe("Lagos");
    expect(ui.status).toBe("Pending Approval");
    expect(ui.manager).toBe("Ada Okafor");
    expect(ui.approver).toBe("Daniel HR");
    expect(ui.budget).toBe("NGN 400,000 – NGN 500,000 / monthly");
  });

  it("formats salary ranges gracefully for missing values", () => {
    expect(formatVacancySalaryRange({})).toBe("Not specified");
    expect(
      formatVacancySalaryRange({
        salaryMinimum: 100000,
        salaryCurrency: "NGN",
        salaryPeriod: "monthly",
      }),
    ).toBe("From NGN 100,000 / monthly");
  });

  it("unwraps nested application and candidate objects from /recruitment/applications", () => {
    const candidate = toUiCandidate({
      application: {
        id: "5e830875-69e2-46da-97be-8fa3b42288b6",
        tenantId: "a3ccb66a-4a44-40e6-b0b0-5ffcd7ce8c51",
        vacancyId: "2f58546b-9b1d-441b-a2f5-9a288416fa50",
        candidateId: "d9299b53-de5a-44be-aadc-8f04d4551389",
        stage: "applied",
        score: null,
        notes: null,
        source: "careers_page",
        appliedAt: "2026-12-01T08:57:02.815Z",
        updatedAt: "2026-12-01T08:57:02.815Z",
      },
      candidate: {
        id: "d9299b53-de5a-44be-aadc-8f04d4551389",
        tenantId: "a3ccb66a-4a44-40e6-b0b0-5ffcd7ce8c51",
        firstName: "destiny",
        lastName: "osuoha",
        email: "greenmousetest+dezz@gmail.com",
        phone: "2349065808832",
        resumeUrl: "https://example.com",
        source: null,
        createdAt: "2026-12-01T08:57:02.815Z",
      },
      vacancyTitle: "qa",
      vacancyNumber: "VAC-FD403910",
    });

    expect(candidate).toEqual({
      id: "5e830875-69e2-46da-97be-8fa3b42288b6",
      name: "destiny osuoha",
      role: "qa",
      stage: "Applied",
      score: 0,
      email: "greenmousetest+dezz@gmail.com",
      phone: "2349065808832",
      appliedDate: "2026-12-01T08:57:02.815Z",
      notes: undefined,
      resumeUrl: "https://example.com",
      source: "careers_page",
    });
    expect(formatApplicationSource(candidate.source)).toBe("Careers Page");
  });

  it("still maps flat application objects for backward compatibility", () => {
    const candidate = toUiCandidate({
      id: "app-flat-1",
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@example.com",
      stage: "interview",
      score: 88,
      vacancyTitle: "Backend Engineer",
      appliedAt: "2026-11-28T10:00:00.000Z",
    });

    expect(candidate.id).toBe("app-flat-1");
    expect(candidate.name).toBe("Ada Okafor");
    expect(candidate.stage).toBe("Interview");
    expect(candidate.score).toBe(88);
    expect(candidate.role).toBe("Backend Engineer");
  });

  it("finds active offer and offer details by applicationId from flat or nested offer records", () => {
    const offers = [
      {
        id: "offer-old",
        applicationId: "app-1",
        status: "declined",
        createdAt: "2026-12-01T09:00:00Z",
      },
      {
        offer: {
          id: "offer-active",
          status: "approved",
          salaryAmount: 450000,
          salaryCurrency: "NGN",
          salaryPeriod: "monthly",
          startDate: "2026-12-15",
          expiresAt: "2026-12-20",
          terms: "3-month probation",
          createdAt: "2026-12-01T10:00:00Z",
        },
        application: { id: "app-1" },
      },
      {
        id: "offer-other",
        applicationId: "app-2",
        status: "pending",
      },
    ];

    expect(findOfferForApplication(offers, "app-1")).toEqual({
      id: "offer-active",
      status: "approved",
    });
    expect(findOfferDetailsForApplication(offers, "app-1")).toEqual({
      id: "offer-active",
      applicationId: "app-1",
      status: "approved",
      salaryAmount: 450000,
      salaryCurrency: "NGN",
      salaryPeriod: "monthly",
      startDate: "2026-12-15",
      expiresAt: "2026-12-20",
      terms: "3-month probation",
      createdAt: "2026-12-01T10:00:00Z",
    });
    expect(findOfferForApplication(offers, "app-2")).toEqual({
      id: "offer-other",
      status: "pending",
    });
    expect(findOfferForApplication(offers, "missing")).toBeNull();
  });
});
