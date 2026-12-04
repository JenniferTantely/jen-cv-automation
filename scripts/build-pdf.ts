// Prints the resume pages to A4 PDFs in out/.
//
//   bun run build && bun run pdf
//   CV_PHONE=... in .env.local      # adds a phone number to the PDF only (see .env.example)
//
// The phone number is injected into the page in the browser: it is never in the repository,
// in the data files, in a URL or on the web page itself.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright";
import config from "../cv.config";
import { pdfFileName } from "../src/lib/pdf-name";

const languages = ["fr", "en"] as const;
const outDir = join(process.cwd(), "out");
const phone = process.env.CV_PHONE?.trim();

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === "object") resolve(address.port);
        else reject(new Error("Could not find a free port"));
      });
    });
  });
}

async function waitFor(url: string, server: ChildProcess) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) throw new Error("The Next.js server stopped unexpectedly");
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Timed out waiting for ${url}. Did you run "bun run build" first?`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const port = await freePort();
  const base = `http://localhost:${port}`;

  // Its own process group, so the whole server stops with it.
  const server = spawn(
    join(process.cwd(), "node_modules", ".bin", "next"),
    ["start", "-p", `${port}`],
    {
      stdio: "ignore",
      detached: true,
    },
  );
  const stopServer = () => {
    if (server.pid && server.exitCode === null) process.kill(-server.pid);
  };
  process.on("exit", stopServer);

  const browser = await chromium.launch();
  try {
    await waitFor(`${base}/resume/fr`, server);
    const page = await browser.newPage();

    for (const lang of languages) {
      await page.goto(`${base}/resume/${lang}`, { waitUntil: "networkidle" });
      await page.emulateMedia({ media: "print" });

      if (phone) {
        await page.evaluate((number) => {
          const slot = document.querySelector("[data-phone-slot]");
          if (!slot) throw new Error("Phone slot not found");
          const separator = document.createElement("span");
          separator.className = "sep";
          separator.textContent = "|";
          slot.append(document.createTextNode(number), separator);
        }, phone);
      }

      const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
      const pages = (await PDFDocument.load(pdf)).getPageCount();
      if (pages !== 1) {
        throw new Error(
          `The ${lang} resume takes ${pages} pages instead of 1: shorten the content.`,
        );
      }

      const file = join(outDir, pdfFileName(config.resume.pdfName, lang));
      await writeFile(file, pdf);
      console.log(`ok ${file}`);
    }
  } finally {
    await browser.close();
    stopServer();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
