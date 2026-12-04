// @vitest-environment node
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config from "../../cv.config";
import { type Config, defineConfig } from "./config";
import { pdfFileName } from "./pdf-name";

const valid: Config = {
  author: { name: "Jane Doe" },
  repositoryUrl: "https://github.com/jane/resume",
  resume: { photo: null, accentColor: "#123456", pdfName: "resume_{lang}.pdf" },
  portfolio: null,
};
const portfolio = {
  repository: "jane/site",
  branch: "main",
  pdfFolder: "public/docs",
  localPath: "../site",
};

describe("cv.config.ts", () => {
  it("points to a photo that exists", () => {
    if (config.resume.photo) expect(existsSync(`public${config.resume.photo}`)).toBe(true);
  });

  it("names one PDF per language", () => {
    expect(pdfFileName(config.resume.pdfName, "fr")).not.toBe(
      pdfFileName(config.resume.pdfName, "en"),
    );
  });
});

describe("defineConfig", () => {
  it("accepts a minimal configuration, without links, photo or portfolio", () => {
    expect(defineConfig(valid)).toEqual(valid);
  });

  it.each([
    ["a PDF name without a language", { resume: { ...valid.resume, pdfName: "resume.pdf" } }],
    ["a PDF name with a path", { resume: { ...valid.resume, pdfName: "../{lang}.pdf" } }],
    ["a color name", { resume: { ...valid.resume, accentColor: "purple" } }],
    ["a folder outside the portfolio", { portfolio: { ...portfolio, pdfFolder: "../docs" } }],
    [
      "a repository that could run a command",
      { portfolio: { ...portfolio, repository: "a/$(x)" } },
    ],
  ])("refuses %s", (_label, change) => {
    expect(() => defineConfig({ ...valid, ...change })).toThrow("Invalid cv.config.ts");
  });
});
