import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright";

/** Prints a page as "bun run pdf" does, and counts its pages. */
export async function printPage(url: string) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const response = await page.goto(url, { waitUntil: "networkidle" });
    if (!response?.ok()) throw new Error(`The page to print answered ${response?.status()}`);
    await page.locator(".resume").waitFor();
    await page.emulateMedia({ media: "print" });
    // The development badge of Next.js has no place on a resume.
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    return { pdf: new Uint8Array(pdf), pages: (await PDFDocument.load(pdf)).getPageCount() };
  } finally {
    await browser.close();
  }
}
