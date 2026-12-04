import type { Value } from "../metamorphosis/changes";
import type { Resume } from "../resume/schema";

export type Side = "before" | "after";

type Entry = Record<string, string | string[] | undefined>;

const lists = ["skills", "experience", "projects", "education", "training"] as const;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** How much two entries look like the same one: shared fields, which must include a name. */
function likeness(a: Entry, b: Entry) {
  const named = ["category", "title", "org", "tag"].some((key) => a[key] && a[key] === b[key]);
  return named ? Object.keys(a).filter((key) => same(a[key], b[key])).length : 0;
}

/** Pairs the entries of the old list with those of the new one, identical ones first. */
function pair(before: Entry[], after: Entry[]) {
  const pairs = new Map<number, number>();
  const taken = new Set<number>();
  const candidates = after.flatMap((entry, j) =>
    before.map((old, i) => ({ i, j, score: same(old, entry) ? 100 : likeness(old, entry) })),
  );
  for (const { i, j, score } of candidates.sort((a, b) => b.score - a.score)) {
    if (score === 0 || pairs.has(j) || taken.has(i)) continue;
    pairs.set(j, i);
    taken.add(i);
  }
  return { pairs, taken };
}

/** The places that differ between two versions of a resume, as dotted paths in each. */
export function diffResumes(before: Resume, after: Resume): Record<Side, string[]> {
  const marks: Record<Side, string[]> = { before: [], after: [] };
  const both = (path: string) => {
    marks.before.push(path);
    marks.after.push(path);
  };

  if (before.basics.role !== after.basics.role) both("basics.role");
  if (before.summary !== after.summary) both("summary");
  if (before.languages !== after.languages) both("languages");

  for (const section of lists) {
    const old = before[section] as Entry[];
    const now = after[section] as Entry[];
    const { pairs, taken } = pair(old, now);
    for (const [j, entry] of now.entries()) {
      const i = pairs.get(j);
      if (i === undefined) {
        marks.after.push(`${section}.${j}`);
        continue;
      }
      const previous = old[i] ?? {};
      for (const key of new Set([...Object.keys(previous), ...Object.keys(entry)])) {
        const [from, to] = [previous[key], entry[key] as Value | undefined];
        if (same(from, to)) continue;
        if (Array.isArray(from) && Array.isArray(to)) {
          // In a list of bullets, only those the other version does not have.
          for (const [n, item] of from.entries()) {
            if (!to.includes(item)) marks.before.push(`${section}.${i}.${key}.${n}`);
          }
          for (const [n, item] of to.entries()) {
            if (!from.includes(item as string)) marks.after.push(`${section}.${j}.${key}.${n}`);
          }
          continue;
        }
        marks.before.push(`${section}.${i}.${key}`);
        marks.after.push(`${section}.${j}.${key}`);
      }
    }
    for (const i of old.keys()) if (!taken.has(i)) marks.before.push(`${section}.${i}`);
  }
  return marks;
}
