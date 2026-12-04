import type { Resume } from "../resume/schema";
import type { Operation } from "./proposal";

const plain = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
const years = (period: string) => (period.match(/\d{4}/g) ?? []).join(" ");

/**
 * New entries the resume already holds: same title, same organisation (or tag) and same years,
 * in either language.
 */
export function findDuplicates(operations: Operation[], resumes: Resume[]): string[] {
  const key = (entry: object) => {
    const { title, org, tag, period } = entry as Record<string, string | undefined>;
    return [plain(title ?? ""), plain(org ?? tag ?? ""), years(period ?? "")].join("|");
  };

  return operations.flatMap((operation) => {
    if (operation.type !== "add") return [];
    const proposed = new Set([key(operation.fr), key(operation.en)]);
    const existing = resumes
      .flatMap((resume) => [...resume[operation.section]])
      .find((entry) => proposed.has(key(entry)));
    return existing ? [`${existing.title} (${existing.period})`] : [];
  });
}
