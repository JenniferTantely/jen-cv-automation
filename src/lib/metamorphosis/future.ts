import type { Change } from "./changes";
import { monthNumber } from "./facts";

const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** Whether a period, in either language, reaches past today. */
export function isFuture(period: string, now: Date) {
  const text = plain(period);
  const year = Math.max(...(text.match(/\b(?:19|20)\d\d\b/g) ?? []).map(Number));
  if (!Number.isFinite(year)) return false;
  if (year !== now.getFullYear()) return year > now.getFullYear();
  const months = (text.match(/\p{L}+/gu) ?? []).flatMap((word) => monthNumber(word) ?? []);
  if (months.length === 0) return false;
  const month = Math.max(...months);
  if (month !== now.getMonth()) return month > now.getMonth();
  const days = (text.match(/\b\d{1,2}\b/g) ?? []).map(Number);
  return days.length > 0 && Math.max(...days) > now.getDate();
}

/** The periods written by the changes that are still to come. */
export function futurePeriods(changes: Change[], now: Date): string[] {
  const periods = changes.flatMap((change) => {
    if (change.kind === "add") return [(change.after as { period?: string }).period ?? ""];
    if (change.kind === "set" && change.path.at(-1) === "period") return [String(change.after)];
    return [];
  });
  return periods.filter((period) => isFuture(period, now));
}
