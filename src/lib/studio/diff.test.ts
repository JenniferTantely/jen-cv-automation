// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadSample } from "../resume/load";
import { diffResumes } from "./diff";

const { resume } = loadSample("en");
const [first, ...others] = resume.experience;
if (!first) throw new Error("The sample has no experience");
const added = { ...first, title: "New role", org: "Contoso", period: "2027" };

describe("diffResumes", () => {
  it("finds nothing between a resume and itself", () => {
    expect(diffResumes(resume, structuredClone(resume))).toEqual({ before: [], after: [] });
  });

  it("marks a new entry and a removed one, without marking those that only moved", () => {
    const next = { ...resume, experience: [added, ...others] };
    expect(diffResumes(resume, next)).toEqual({
      before: ["experience.0"],
      after: ["experience.0"],
    });
    const pushed = { ...resume, experience: [added, first, ...others] };
    expect(diffResumes(resume, pushed)).toEqual({ before: [], after: ["experience.0"] });
  });

  it("marks fields, and only the bullets that differ", () => {
    const edited = { ...first, period: "2027", bullets: [...first.bullets, "A new bullet."] };
    const next = { ...resume, summary: "Short.", experience: [edited, ...others] };
    expect(diffResumes(resume, next).after).toEqual([
      "summary",
      "experience.0.period",
      `experience.0.bullets.${first.bullets.length}`,
    ]);
  });
});
