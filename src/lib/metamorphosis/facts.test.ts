// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseResume } from "../resume/load";
import { findUnsupportedFacts } from "./facts";
import type { Operation } from "./proposal";

const resumes = (["fr", "en"] as const).map((lang) =>
  parseResume(readFileSync(`content/sample/resume.${lang}.yml`, "utf8"), lang),
);

const summary = (fr: string, en = fr): Operation => ({ type: "text", field: "summary", fr, en });
const check = (operation: Operation, sentence = "") =>
  findUnsupportedFacts([operation], sentence, resumes);

describe("fact guard", () => {
  it.each([
    ["a number", "Une équipe de 12 personnes.", "12"],
    ["a year", "Depuis 2031.", "2031"],
    ["a month", "Depuis septembre.", "septembre"],
    ["a name", "Un passage chez Globex.", "Globex"],
    ["a technology", "Des services en GraphQL.", "GraphQL"],
  ])("refuses %s that nothing supports", (_label, text, word) => {
    expect(check(summary(text, "Fine."))).toEqual([`summary (fr): ${word}`]);
  });

  it("accepts a month written in the other language", () => {
    expect(check(summary("Depuis août.", "Since August."), "depuis août")).toEqual([]);
  });

  it("accepts language names translated into English", () => {
    const languages: Operation = {
      type: "text",
      field: "languages",
      fr: "Anglais, allemand",
      en: "English, German",
    };
    expect(check(languages, "je parle anglais et allemand")).toEqual([]);
  });

  it("does not move a technology from one job to another", () => {
    const stack = resumes[0]?.experience[0]?.stack ?? "";
    const operation: Operation = {
      type: "update",
      section: "experience",
      index: 1,
      fr: { stack },
      en: { stack },
    };
    expect(check(operation)).toContain("stack (fr): Docker");
  });
});
