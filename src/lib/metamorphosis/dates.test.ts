// @vitest-environment node
import { describe, expect, it } from "vitest";
import { relativeDates } from "./dates";

const now = new Date(2027, 0, 31);

describe("relativeDates", () => {
  it.each([
    ["Aujourd'hui j'ai fini.", "today = 31 janvier 2027 / 31 January 2027"],
    ["Aujourd’hui j'ai fini.", "today = 31 janvier 2027 / 31 January 2027"],
    ["I finished yesterday.", "yesterday = 30 janvier 2027 / 30 January 2027"],
    ["J'ai commencé ce mois-ci.", "this month = janvier 2027 / January 2027"],
    ["J'ai fini le mois dernier.", "last month = décembre 2026 / December 2026"],
    ["J'ai fini l'année dernière.", "last year = 2026 / 2026"],
    ["I started this year.", "this year = 2027 / 2027"],
  ])("writes out the date meant by %s", (sentence, expected) => {
    expect(relativeDates(sentence, now)).toEqual([expected]);
  });

  it("adds nothing to a sentence that names no day", () => {
    expect(relativeDates("J'ai fini en mars 2026.", now)).toEqual([]);
  });
});
