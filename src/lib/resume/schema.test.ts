import { describe, expect, it } from "vitest";
import { type Resume, resumeSchema } from "./schema";

const valid: Resume = {
  lang: "en",
  basics: {
    name: "Jane Doe",
    role: "Developer",
    email: "jane@example.com",
    location: "Somewhere",
    links: [{ label: "example.com", url: "https://example.com" }],
  },
  summary: "A short summary.",
  skills: [{ category: "Frontend", items: "React" }],
  experience: [
    { title: "Developer", org: "Acme", period: "2026", bullets: ["Built things."], stack: "React" },
  ],
  projects: [{ title: "Tool", tag: "CLI", period: "2026", text: "A tool.", stack: "Bun" }],
  education: [{ title: "Degree", org: "School", period: "2020 - 2023", note: "Honours" }],
  training: [],
  languages: "English",
};

describe("resumeSchema", () => {
  it("accepts a complete resume", () => {
    expect(resumeSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a missing required field", () => {
    const { summary: _summary, ...withoutSummary } = valid;
    expect(resumeSchema.safeParse(withoutSummary).success).toBe(false);
  });

  it("rejects an empty text", () => {
    expect(resumeSchema.safeParse({ ...valid, summary: "   " }).success).toBe(false);
  });

  it("rejects an unknown field, such as a phone number", () => {
    const withPhone = { ...valid, basics: { ...valid.basics, phone: "+000 00 000 00" } };
    expect(resumeSchema.safeParse(withPhone).success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const badEmail = { ...valid, basics: { ...valid.basics, email: "not-an-email" } };
    expect(resumeSchema.safeParse(badEmail).success).toBe(false);
  });

  it("rejects a link that is not https", () => {
    const badLink = {
      ...valid,
      basics: { ...valid.basics, links: [{ label: "site", url: "http://example.com" }] },
    };
    expect(resumeSchema.safeParse(badLink).success).toBe(false);
  });

  it("rejects an unsupported language", () => {
    expect(resumeSchema.safeParse({ ...valid, lang: "es" }).success).toBe(false);
  });

  it("lets an education entry omit its note", () => {
    const { note: _note, ...withoutNote } = valid.education[0] as NonNullable<
      Resume["education"][number]
    >;
    expect(resumeSchema.safeParse({ ...valid, education: [withoutNote] }).success).toBe(true);
  });
});
