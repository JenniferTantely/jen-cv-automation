import { isMap, isNode, isSeq, parseDocument, stringify } from "yaml";
import type { Change, Path, Value } from "./changes";

// Rewriting the whole document would re-wrap lines that nobody changed, so only the text of
// the edited nodes is replaced.

const toYaml = (value: unknown) => stringify(value, { lineWidth: 0 }).trimEnd();

function indentation(source: string, offset: number) {
  const start = source.lastIndexOf("\n", offset - 1) + 1;
  return { start, spaces: /^ */.exec(source.slice(start))?.[0] ?? "" };
}

const indent = (block: string, spaces: string) =>
  block
    .split("\n")
    .map((text) => `${spaces}${text}`)
    .join("\n");

function nodeAt(source: string, path: Path) {
  const node = parseDocument(source).getIn(path, true);
  if (!isNode(node) || !node.range) throw new Error(`There is no ${path.join(".")} in the file`);
  return { node, start: node.range[0], end: node.range[1] };
}

const splice = (source: string, start: number, end: number, text: string) =>
  source.slice(0, start) + text + source.slice(end);

function addEntry(source: string, path: Path, entry: Value): string {
  const { node, start, end } = nodeAt(source, path);
  if (!isSeq(node)) throw new Error(`${path.join(".")} is not a list`);
  const first = node.items[0];
  if (!isMap(first) || !first.range) {
    return splice(source, start, end, `\n${indent(toYaml([entry]), "  ")}`).replace(/: +\n/, ":\n");
  }
  const line = indentation(source, first.range[0]);
  return splice(source, line.start, line.start, `${indent(toYaml([entry]), line.spaces)}\n`);
}

function removeEntry(source: string, path: Path): string {
  const list = path.slice(0, -1);
  const index = Number(path.at(-1));
  const { node, start, end } = nodeAt(source, list);
  if (!isSeq(node) || !isMap(node.items[index])) {
    throw new Error(`There is no ${path.join(".")} in the file`);
  }
  if (node.items.length === 1) {
    const trailing = source.slice(start, end).endsWith("\n") ? "\n" : "";
    const head = source.slice(0, start).replace(/:\s*$/, ": ");
    return `${head}[]${trailing}${source.slice(end)}`;
  }
  const lineOf = (i: number) => indentation(source, nodeAt(source, [...list, i]).start).start;
  const from = lineOf(index);
  const to = index + 1 < node.items.length ? lineOf(index + 1) : nodeAt(source, path).end;
  const rest = source.slice(to);
  // The last entry may stop before its line break.
  return (
    source.slice(0, from) + (to > 0 && source[to - 1] !== "\n" ? rest.replace(/^\n/, "") : rest)
  );
}

function setValue(source: string, path: Path, before: Value, after: Value): string {
  if (typeof after === "string") {
    const { start, end } = nodeAt(source, path);
    return splice(source, start, end, toYaml(after));
  }
  if (!Array.isArray(after) || !Array.isArray(before)) throw new Error("Unsupported change");

  if (after.length === before.length) {
    return after.reduce(
      (text, item, i) => (item === before[i] ? text : setValue(text, [...path, i], "", item)),
      source,
    );
  }
  const { start, end } = nodeAt(source, path);
  const line = indentation(source, start);
  const trailing = source.slice(start, end).endsWith("\n") ? "\n" : "";
  const block = indent(toYaml(after), line.spaces).slice(line.spaces.length);
  return splice(source, start, end, `${block}${trailing}`);
}

/** Applies the changes to the YAML text, one at a time, re-reading the positions each time. */
export function applyChanges(source: string, changes: Change[]): string {
  // Removals and additions shift the indexes the other changes point to: fields first, then
  // removals from the bottom up, then additions.
  const rank = { set: 0, remove: 1, add: 2 };
  const ordered = [...changes].sort((a, b) => {
    if (a.kind === "remove" && b.kind === "remove") return Number(b.path[1]) - Number(a.path[1]);
    return rank[a.kind] - rank[b.kind];
  });
  return ordered.reduce((text, change) => {
    if (change.kind === "add") return addEntry(text, change.path, change.after);
    if (change.kind === "remove") return removeEntry(text, change.path);
    return setValue(text, change.path, change.before, change.after);
  }, source);
}
