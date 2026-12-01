import { describe, expect, it } from "vitest";
import { RESUME_MAX_BYTES, isResumeFile } from "./ResumeUpload";

const makeFile = (name: string, type = "") =>
  new File(["resume"], name, { type });

describe("ResumeUpload helpers", () => {
  it("accepts PDF and Word documents", () => {
    expect(isResumeFile(makeFile("cv.pdf", "application/pdf"))).toBe(true);
    expect(isResumeFile(makeFile("cv.doc", "application/msword"))).toBe(true);
    expect(
      isResumeFile(
        makeFile(
          "cv.docx",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ),
      ),
    ).toBe(true);
  });

  it("accepts documents by extension when the browser omits the type", () => {
    expect(isResumeFile(makeFile("CV.PDF"))).toBe(true);
    expect(isResumeFile(makeFile("cv.docx"))).toBe(true);
  });

  it("rejects images and other file types", () => {
    expect(isResumeFile(makeFile("photo.png", "image/png"))).toBe(false);
    expect(isResumeFile(makeFile("notes.txt", "text/plain"))).toBe(false);
  });

  it("uses a 5 MB limit", () => {
    expect(RESUME_MAX_BYTES).toBe(5 * 1024 * 1024);
  });
});
