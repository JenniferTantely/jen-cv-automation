// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyCorrections, usableCorrections } from "./corrections";

const sentence = "En octobre j'ai efectué une formation en cybersecurite chez orange digital";

describe("corrections", () => {
  it("keeps the fixes of spelling, accents and capitals, and applies them", () => {
    const fixes = [
      { from: "efectué", to: "effectué" },
      { from: "cybersecurite", to: "cybersécurité" },
      { from: "orange digital", to: "Orange Digital" },
    ];
    expect(usableCorrections(fixes, sentence)).toEqual(fixes);
    expect(applyCorrections(sentence, fixes)).toBe(
      "En octobre j'ai effectué une formation en cybersécurité chez Orange Digital",
    );
  });

  it("lets a month abbreviation and the first capital pass", () => {
    const text = "je comprends pas, le 10 dec 2026";
    expect(
      usableCorrections(
        [
          { from: "je comprends pas", to: "Je comprends pas" },
          { from: "dec", to: "déc." },
        ],
        text,
      ),
    ).toEqual([]);
  });

  it("fixes whole words only", () => {
    expect(
      applyCorrections("Data (a) ajouter a outil.", [{ from: "a outil", to: "à outil" }]),
    ).toBe("Data (a) ajouter à outil.");
    expect(applyCorrections("data a moi", [{ from: "a", to: "à" }])).toBe("data à moi");
    expect(usableCorrections([{ from: "forma", to: "Forma" }], sentence)).toEqual([]);
  });

  it.each([
    ["a text that is not in the sentence", { from: "Contoso", to: "Contoso." }],
    ["an added number", { from: "octobre", to: "octobre 2026" }],
    ["an added fact", { from: "orange digital", to: "Orange Digital Center" }],
    ["another word", { from: "formation", to: "certification" }],
    ["no change", { from: "octobre", to: "octobre" }],
  ])("refuses %s", (_name, correction) => {
    expect(usableCorrections([correction], sentence)).toEqual([]);
  });
});
