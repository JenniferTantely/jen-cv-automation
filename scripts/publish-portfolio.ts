// Proposes the built PDFs to the portfolio. Run by the "Portfolio PDFs" workflow, after
// "bun run pdf", with a full clone of the portfolio in ./portfolio and GH_TOKEN set.
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import config from "../cv.config";
import { pdfFileName } from "../src/lib/pdf-name";
import { publishPdfs } from "../src/lib/portfolio/publish";

const { portfolio, resume } = config;
if (!portfolio) throw new Error("No portfolio is set in cv.config.ts.");

const outcome = publishPdfs({
  portfolioDir: resolve("portfolio"),
  repository: portfolio.repository,
  baseBranch: portfolio.branch,
  pdfFolder: portfolio.pdfFolder,
  pdfs: (["fr", "en"] as const).map((lang) =>
    resolve(join("out", pdfFileName(resume.pdfName, lang))),
  ),
  source: process.env.SOURCE ?? "unknown",
  gh: (args) =>
    execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }),
});

console.log(`::notice::Portfolio: ${outcome}`);
