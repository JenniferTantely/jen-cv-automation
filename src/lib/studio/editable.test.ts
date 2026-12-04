// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyChanges } from "../metamorphosis/apply";
import { parseResume } from "../resume/load";
import { editables, editDraft } from "./editable";

const read = (name: string) => readFileSync(`content/sample/${name}`, "utf8");
const base = { fr: read("resume.fr.yml"), en: read("resume.en.yml") };
const added = (title: string) => ({
  kind: "add" as const,
  path: ["training"],
  after: { title, org: "Contoso", period: "2026" },
});
const draft = {
  fr: applyChanges(base.fr, [added("en gestion")]),
  en: applyChanges(base.en, [added("in management")]),
};

describe("editing a draft by hand", () => {
  it("offers the texts the draft changed, in both languages", () => {
    expect(editables(base, draft)).toEqual([
      { path: "training.0.title", fr: "en gestion", en: "in management" },
      { path: "training.0.org", fr: "Contoso", en: "Contoso" },
      { path: "training.0.period", fr: "2026", en: "2026" },
    ]);
    expect(editables(base, base)).toEqual([]);
  });

  it("rewrites a text and nothing else, keeping what YAML would misread", () => {
    const title = { path: "training.0.title", fr: "Gestion : niveau 1", en: "Management #1" };
    const edited = editDraft(base, draft, [title]);
    if (!("sources" in edited)) throw new Error(edited.problem);

    expect(parseResume(edited.sources.fr, "fr").training[0]?.title).toBe("Gestion : niveau 1");
    expect(parseResume(edited.sources.en, "en").training[0]?.title).toBe("Management #1");
    expect(parseResume(edited.sources.en, "en").training.slice(1)).toEqual(
      parseResume(base.en, "en").training,
    );
  });

  it.each([
    ["a text the draft did not change", { path: "summary", fr: "Autre", en: "Other" }],
    ["an empty text", { path: "training.0.title", fr: " ", en: "x" }],
    ["two lines", { path: "training.0.title", fr: "a\nb", en: "x" }],
    ["different organisations", { path: "training.0.org", fr: "IBM", en: "Contoso" }],
  ])("refuses %s", (_name, edit) => {
    expect(editDraft(base, draft, [edit])).toHaveProperty("problem");
  });
});
