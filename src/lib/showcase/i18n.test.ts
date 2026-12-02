import { describe, expect, it } from "vitest";
import { en } from "./dictionaries/en";
import { fr } from "./dictionaries/fr";
import { getDictionary, isLocale, locales, otherLocale, pickLocale } from "./i18n";

function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, i) => leaves(item, `${path}[${i}]`));
  return Object.entries(value as object).flatMap(([key, child]) =>
    leaves(child, path ? `${path}.${key}` : key),
  );
}

describe("dictionaries", () => {
  it("have the same keys in every language", () => {
    expect(leaves(fr).map(([path]) => path)).toEqual(leaves(en).map(([path]) => path));
  });

  it("have no empty text", () => {
    for (const locale of locales) {
      for (const [path, text] of leaves(getDictionary(locale))) {
        expect(text.trim(), `${locale}:${path}`).not.toBe("");
      }
    }
  });
});

describe("locale helpers", () => {
  it("recognises the supported locales only", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("resume")).toBe(false);
  });

  it("switches to the other locale", () => {
    expect(otherLocale("en")).toBe("fr");
    expect(otherLocale("fr")).toBe("en");
  });

  it("picks a locale from Accept-Language", () => {
    expect(pickLocale("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(pickLocale("de-DE,en;q=0.5")).toBe("en");
    expect(pickLocale("de-DE")).toBe("en");
    expect(pickLocale(null)).toBe("en");
  });
});
