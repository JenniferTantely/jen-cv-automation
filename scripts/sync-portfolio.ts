// Copies the built resume PDFs into the portfolio, which serves them from public/docs/.
//
//   CV_PHONE="..." bun run pdf && bun run sync
//   PORTFOLIO_DIR=/path/to/portfolio bun run sync     # default: ../portfolio-jennifer
//
// It only copies files: reviewing and committing the change in the portfolio stays manual.
import { copyFile, mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

const languages = ["fr", "en"] as const;
const source = join(process.cwd(), "out");
const portfolio = resolve(
  process.env.PORTFOLIO_DIR ?? join(process.cwd(), "..", "portfolio-jennifer"),
);
const target = join(portfolio, "public", "docs");

async function exists(path: string) {
  return stat(path).then(
    () => true,
    () => false,
  );
}

async function main() {
  if (!(await exists(join(portfolio, "package.json")))) {
    throw new Error(`No portfolio found at ${portfolio}. Set PORTFOLIO_DIR.`);
  }

  const files = languages.map((lang) => `cv_jennifer_${lang}.pdf`);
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
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
