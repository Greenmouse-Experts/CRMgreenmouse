import { describe, expect, it } from "vitest";
import {
  normalizePublicVacancy,
  normalizePublicVacancyFeed,
} from "./publicCareersApi";

describe("publicCareersApi helpers", () => {
  it("normalizes a bare vacancy array", () => {
    const feed = normalizePublicVacancyFeed([
      { id: "v-1", jobTitle: "Designer" },
      { id: "v-2", jobTitle: "Engineer" },
    ]);

    expect(feed.vacancies).toHaveLength(2);
    expect(feed.company).toBeNull();
  });

  it("normalizes a wrapped company and vacancy payload", () => {
    const feed = normalizePublicVacancyFeed({
      data: {
        company: { id: "c-1", name: "Greenmouse", slug: "greenmouse" },
        vacancies: [{ id: "v-1", jobTitle: "Designer" }],
      },
    });

    expect(feed.company).toMatchObject({ name: "Greenmouse" });
    expect(feed.vacancies).toHaveLength(1);
  });

  it("ignores non-vacancy objects in a list", () => {
    const feed = normalizePublicVacancyFeed({
      vacancies: [{ id: "v-1", jobTitle: "Designer" }, { message: "nope" }],
    });

    expect(feed.vacancies).toHaveLength(1);
  });

  it("unwraps a vacancy detail payload", () => {
    const vacancy = normalizePublicVacancy({
      data: { vacancy: { id: "v-1", jobTitle: "Designer" } },
    });

    expect(vacancy).toMatchObject({ id: "v-1", jobTitle: "Designer" });
  });

  it("returns null when a detail payload has no vacancy", () => {
    expect(normalizePublicVacancy({ data: { message: "not found" } })).toBeNull();
  });
});
