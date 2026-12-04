import { applyChanges } from "../metamorphosis/apply";
import type { Change, Path } from "../metamorphosis/changes";
import type { Sources } from "../metamorphosis/engine";
import { resumeFacts } from "../resume/consistency";
import { parseResume } from "../resume/load";
import type { ResumeLang } from "../resume/schema";
import { diffResumes } from "./diff";

/** One text of the draft, in both languages. */
export interface Editable {
  path: string;
  fr: string;
  en: string;
}

const languages = ["fr", "en"] as const;

const keys = (path: string): Path =>
  path.split(".").map((key) => (/^\d+$/.test(key) ? Number(key) : key));

function valueAt(source: unknown, path: string): unknown {
  return keys(path).reduce<unknown>(
    (node, key) => (node as Record<string | number, unknown> | undefined)?.[key],
    source,
  );
}

/** The texts found at a path, which may name a whole entry. */
function leaves(source: unknown, path: string): string[] {
  const value = valueAt(source, path);
  if (typeof value === "string") return [path];
  if (!value || typeof value !== "object") return [];
  return Object.keys(value).flatMap((key) => leaves(source, `${path}.${key}`));
}

const parse = (sources: Sources, lang: ResumeLang) =>
  parseResume(sources[lang], `resume.${lang}.yml`);

/** What a draft added or changed, as texts that can be rewritten by hand. */
export function editables(base: Sources, draft: Sources): Editable[] {
  const [fr, en] = [parse(draft, "fr"), parse(draft, "en")];
  const paths = languages.flatMap((lang) => {
    const next = lang === "fr" ? fr : en;
    return diffResumes(parse(base, lang), next).after.flatMap((path) => leaves(next, path));
  });
  return [...new Set(paths)].flatMap((path) => {
    const [french, english] = [valueAt(fr, path), valueAt(en, path)];
    return typeof french === "string" && typeof english === "string"
      ? [{ path, fr: french, en: english }]
      : [];
  });
}

export type Edited = { sources: Sources } | { problem: string };

/**
 * The draft with texts rewritten by their owner. Only what the draft already changed can be
 * rewritten, and the result must still be a valid resume telling the same facts twice.
 */
export function editDraft(base: Sources, draft: Sources, edits: Editable[]): Edited {
  const known = new Map(editables(base, draft).map((item) => [item.path, item]));
  if (edits.some((edit) => !known.has(edit.path))) return { problem: "This text cannot be edited" };
  if (edits.some((edit) => languages.some((lang) => /^\s*$|\n/.test(edit[lang])))) {
    return { problem: "A text cannot be empty or take several lines" };
  }
  try {
    const next = { ...draft };
    for (const lang of languages) {
      const changes = edits.flatMap((edit): Change[] => {
        const before = known.get(edit.path)?.[lang] ?? "";
        const after = edit[lang].trim();
        return before === after ? [] : [{ kind: "set", path: keys(edit.path), before, after }];
      });
      next[lang] = applyChanges(draft[lang], changes);
    }
    const [fr, en] = [parse(next, "fr"), parse(next, "en")];
    if (JSON.stringify(resumeFacts(fr)) !== JSON.stringify(resumeFacts(en))) {
      return { problem: "French and English would no longer tell the same facts" };
    }
    return { sources: next };
  } catch (error) {
    return { problem: error instanceof Error ? error.message : "The changes cannot be applied" };
  }
}
