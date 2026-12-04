import type { Resume, ResumeLang } from "../resume/schema";
import type { Operation } from "./proposal";

export type Path = (string | number)[];
export type Value = string | string[] | Record<string, string | string[]>;

/** One edit of one language file: `add` puts an entry at the top of a list, `remove` takes
 * one out. */
export type Change =
  | { kind: "add"; path: Path; after: Value }
  | { kind: "set"; path: Path; before: Value; after: Value }
  | { kind: "remove"; path: Path; before: Value };

function valueAt(resume: Resume, path: Path): Value | undefined {
  let current: unknown = resume;
  for (const key of path) current = (current as Record<string | number, unknown>)?.[key];
  return current as Value | undefined;
}

function set(resume: Resume, path: Path, after: Value): Change {
  const before = valueAt(resume, path);
  if (before === undefined) throw new Error(`There is no ${path.join(".")} in the resume`);
  return { kind: "set", path, before, after };
}

/** Turns the operations into edits of one language. Throws on a target that does not exist. */
export function toChanges(resume: Resume, lang: ResumeLang, operations: Operation[]): Change[] {
  const changes = operations.flatMap((operation): Change[] => {
    if (operation.type === "text") {
      const path = operation.field === "role" ? ["basics", "role"] : [operation.field];
      return [set(resume, path, operation[lang])];
    }
    if (operation.type === "skill") {
      return [set(resume, ["skills", operation.index, "items"], operation[lang].items)];
    }
    if (operation.type === "add") {
      return [{ kind: "add", path: [operation.section], after: operation[lang] as Value }];
    }
    if (operation.type === "remove") {
      const path = [operation.section, operation.index];
      const before = valueAt(resume, path);
      if (before === undefined) throw new Error(`There is no ${path.join(".")} in the resume`);
      return [{ kind: "remove", path, before }];
    }
    return Object.entries(operation[lang]).map(([field, after]) =>
      set(resume, [operation.section, operation.index, field], after as string | string[]),
    );
  });

  const targets = changes.flatMap((change) => (change.kind === "add" ? [] : [change.path]));
  const names = targets.map((path) => path.join("."));
  const removed = changes.flatMap((c) => (c.kind === "remove" ? [`${c.path.join(".")}`] : []));
  const touchesRemoved = names.some((name) => removed.some((gone) => name.startsWith(`${gone}.`)));
  if (new Set(names).size !== names.length || touchesRemoved) {
    throw new Error("The same field is changed twice");
  }
  return changes.filter(
    (change) =>
      change.kind !== "set" || JSON.stringify(change.before) !== JSON.stringify(change.after),
  );
}
