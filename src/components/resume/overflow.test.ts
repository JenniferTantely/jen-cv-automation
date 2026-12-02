import { describe, expect, it } from "vitest";
import { A4_HEIGHT_MM, overflowMm } from "./overflow";

const mmToPx = (mm: number) => (mm * 96) / 25.4;

describe("overflowMm", () => {
  it("is 0 for a sheet that fits on one page", () => {
    expect(overflowMm(mmToPx(250))).toBe(0);
    expect(overflowMm(mmToPx(A4_HEIGHT_MM))).toBe(0);
  });

  it("ignores the rounding of the minimum height", () => {
    expect(overflowMm(Math.ceil(mmToPx(A4_HEIGHT_MM)))).toBe(0);
  });

  it("returns how many millimetres go past the page", () => {
    expect(overflowMm(mmToPx(A4_HEIGHT_MM + 12))).toBe(12);
  });
});
