// Prints the portfolio settings of cv.config.ts for the "Portfolio PDFs" workflow, as
// GitHub Actions outputs.
import config from "../cv.config";
import { pdfFileName } from "../src/lib/pdf-name";

const { portfolio, resume } = config;
const outputs: Record<string, string> = portfolio
  ? {
      enabled: "true",
      repository: portfolio.repository,
      branch: portfolio.branch,
      folder: portfolio.pdfFolder,
      files: [pdfFileName(resume.pdfName, "fr"), pdfFileName(resume.pdfName, "en")].join(" "),
    }
  : { enabled: "false" };

for (const [name, value] of Object.entries(outputs)) console.log(`${name}=${value}`);
