// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isFuture } from "./future";

const now = new Date(2026, 11, 4);

describe("isFuture", () => {
  it.each([
    ["10 déc. 2026", true],
    ["Dec. 10, 2026", true],
    ["Mars 2027", true],
    ["4 déc. 2026", false],
    ["6 – 8 oct. 2026", false],
    ["Déc. 2026 – présent", false],
    ["Juin – Août 2026", false],
    ["2021 – 2023", false],
    ["2026", false],
    ["présent", false],
  ])("reads %s as to come: %s", (period, expected) => {
    expect(isFuture(period, now)).toBe(expected);
  });
});
