// Copies the built resume PDFs into the portfolio set in cv.config.ts.
//
//   bun run pdf && bun run sync
//   PORTFOLIO_DIR=/path/to/portfolio bun run sync     # default: portfolio.localPath
//
// It only copies files: reviewing and committing the change in the portfolio stays manual.
// It then reminds you of the commits to make, and warns if content/ is not committed here.
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import config from "../cv.config";
import { pdfFileName } from "../src/lib/pdf-name";

const languages = ["fr", "en"] as const;
const source = join(process.cwd(), "out");
async function exists(path: string) {
  return stat(path).then(
    () => true,
    () => false,
  );
}

async function main() {
  if (!config.portfolio) throw new Error("No portfolio is set in cv.config.ts.");
  const portfolio = resolve(process.env.PORTFOLIO_DIR ?? config.portfolio.localPath);
  const target = join(portfolio, config.portfolio.pdfFolder);

  if (!(await exists(join(portfolio, ".git")))) {
    throw new Error(`No portfolio found at ${portfolio}. Set PORTFOLIO_DIR.`);
  }

  const files = languages.map((lang) => pdfFileName(config.resume.pdfName, lang));
  for (const file of files) {
    if (!(await exists(join(source, file)))) {
      throw new Error(`${file} not found in out/. Run "bun run pdf" first.`);
    }
  }

  await mkdir(target, { recursive: true });
  for (const file of files) {
    await copyFile(join(source, file), join(target, file));
    console.log(`copied ${file} -> ${target}`);
  }

  const pending = execFileSync("git", ["status", "--porcelain", "--", "content"], {
    encoding: "utf8",
  }).trim();
  if (pending) {
    console.warn(
      "\nWarning: content/ has uncommitted changes. Commit and push them in this repository too,\n" +
        "otherwise the source of the PDFs is behind the portfolio:\n" +
        pending,
    );
  }
  console.log(
    `\nNext: commit and push the new PDFs in the portfolio (${portfolio}), then open the PR.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
