import type { Resume, ResumeLang } from "../resume/schema";
import type { Operation } from "./proposal";

export type Path = (string | number)[];
export type Value = string | string[] | Record<string, string | string[]>;

/** One edit of one language file. `add` puts a new entry at the top of a list. */
export type Change =
  | { kind: "add"; path: Path; after: Value }
  | { kind: "set"; path: Path; before: Value; after: Value };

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
    return Object.entries(operation[lang]).map(([field, after]) =>
      set(resume, [operation.section, operation.index, field], after as string | string[]),
    );
  });

  const targets = changes.filter((change) => change.kind === "set").map((c) => c.path.join("."));
  if (new Set(targets).size !== targets.length) throw new Error("The same field is changed twice");
  return changes.filter(
    (change) =>
      change.kind === "add" || JSON.stringify(change.before) !== JSON.stringify(change.after),
  );
}
