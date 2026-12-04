// Chromium stamps every PDF with the time it was printed: two builds of the same resume
// differ by those two fields only. Everything else counts, including a link whose label
// did not change.
const dates = /\/(CreationDate|ModDate) \(D:[^)]*\)/g;

const withoutDates = (pdf: Buffer) => pdf.toString("latin1").replace(dates, "");

export function samePdf(a: Buffer, b: Buffer): boolean {
  return withoutDates(a) === withoutDates(b);
}
