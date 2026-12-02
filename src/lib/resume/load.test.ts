import { describe, expect, it } from "vitest";
import { loadResume, loadSample, parseResume } from "./load";
import type { Resume } from "./schema";

const fr = loadResume("fr");
const en = loadResume("en");

// What must be identical in both languages: facts, not wording.
function facts(resume: Resume) {
  return {
    name: resume.basics.name,
    email: resume.basics.email,
    links: resume.basics.links.map((link) => link.url),
    skills: resume.skills.length,
    experience: resume.experience.map((job) => ({
      org: job.org,
      bullets: job.bullets.length,
      stack: job.stack,
    })),
    projects: resume.projects.map((project) => ({ title: project.title, stack: project.stack })),
    education: resume.education.map((entry) => ({ org: entry.org, hasNote: Boolean(entry.note) })),
    training: resume.training.map((entry) => ({ org: entry.org })),
  };
}

describe("resume content", () => {
  it("loads and validates the French and English files", () => {
    expect(fr.lang).toBe("fr");
    expect(en.lang).toBe("en");
  });

  it("tells the same facts in both languages", () => {
    expect(facts(fr)).toEqual(facts(en));
  });

  it("does not store a phone number", () => {
    expect(JSON.stringify([fr, en])).not.toMatch(/\+\d[\d\s]{7,}/);
  });
});

describe("parseResume", () => {
  it("reports every problem with its path and the file name", () => {
    expect(() => parseResume("lang: en\nsummary: ''\n", "resume.test.yml")).toThrowError(
      /resume\.test\.yml[\s\S]*summary/,
    );
  });
});

describe("sample resume (showcase demo)", () => {
  const sampleFr = loadSample("fr");
  const sampleEn = loadSample("en");

  it("loads and validates in both languages", () => {
    expect(sampleFr.resume.lang).toBe("fr");
    expect(sampleEn.resume.lang).toBe("en");
  });

  it("tells the same facts in both languages", () => {
    expect(facts(sampleFr.resume)).toEqual(facts(sampleEn.resume));
  });

  it("is fictional: example.com addresses only, no phone number", () => {
    const text = JSON.stringify([sampleFr.resume, sampleEn.resume]);
    expect(text).not.toMatch(/\+\d[\d\s]{7,}/);
    expect(sampleEn.resume.basics.email.endsWith("@example.com")).toBe(true);
    for (const url of sampleEn.resume.basics.links.map((link) => link.url)) {
      expect(new URL(url).hostname).toBe("example.com");
    }
    expect(sampleEn.resume.basics.name).not.toBe(en.basics.name);
  });
});
