import type { Resume } from "../resume/schema";
import type { Operation } from "./proposal";

/**
 * The fact guard: every number, month and name of a proposal must already be in the sentence
 * of the user or in the resume. It is plain code, so the model cannot talk it round. It does
 * not judge claims written in ordinary words: the before and after review is for that.
 */

const months = [
  ["january", "jan", "janvier", "janv"],
  ["february", "feb", "fevrier", "fevr", "fev"],
  ["march", "mar", "mars"],
  ["april", "apr", "avril", "avr"],
  ["may", "mai"],
  ["june", "jun", "juin"],
  ["july", "jul", "juillet", "juil"],
  ["august", "aug", "aout"],
  ["september", "sept", "sep", "septembre"],
  ["october", "oct", "octobre"],
  ["november", "nov", "novembre"],
  ["december", "dec", "decembre"],
];
const monthOf = new Map(months.flatMap((names, month) => names.map((name) => [name, month])));

/** The month, from 0, that a lower case word without accents names. */
export const monthNumber = (word: string) => monthOf.get(word);

/** Words that are translations of each other and are capitalised in English. */
const translations = [
  ["french", "francais", "francaise"],
  ["english", "anglais", "anglaise"],
  ["malagasy", "malgache"],
  ["spanish", "espagnol", "espagnole"],
  ["german", "allemand", "allemande"],
  ["italian", "italien", "italienne"],
  ["portuguese", "portugais", "portugaise"],
  ["chinese", "chinois", "chinoise"],
  ["mandarin"],
  ["japanese", "japonais", "japonaise"],
  ["korean", "coreen", "coreenne"],
  ["russian", "russe"],
  ["arabic", "arabe"],
  ["dutch", "neerlandais", "neerlandaise"],
  ["hindi"],
  ["turkish", "turc", "turque"],
  ["swahili"],
  ["france"],
  ["madagascar"],
  ["germany", "allemagne"],
  ["italy", "italie"],
  ["spain", "espagne"],
  ["china", "chine"],
  ["japan", "japon"],
  ["mauritius", "maurice"],
  ["morocco", "maroc"],
  ["switzerland", "suisse"],
  ["belgium", "belgique"],
];

/** "Still going on": the usual end of a period, which the sentence rarely spells out. */
const ongoing = ["present", "today", "aujourd", "hui"];

const plain = (word: string) =>
  word.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/\.js$/, "");

function words(text: string): string[] {
  return text
    .split(/[^\p{L}\p{N}.+#]+/u)
    .map((word) => word.replace(/^\.+(?=\p{N})|\.+$/gu, ""))
    .filter(Boolean);
}

interface Known {
  words: Set<string>;
  numbers: Set<string>;
  months: Set<number>;
}

function knownFrom(texts: string[]): Known {
  const known: Known = { words: new Set(ongoing), numbers: new Set(), months: new Set() };
  for (const word of texts.flatMap(words).map(plain)) {
    known.words.add(word);
    for (const number of word.match(/\d+/g) ?? []) known.numbers.add(number);
    const month = monthOf.get(word);
    if (month !== undefined) known.months.add(month);
  }
  for (const group of translations) {
    if (group.some((word) => known.words.has(word))) for (const w of group) known.words.add(w);
  }
  return known;
}

/**
 * `every`: each word is a fact (organisation, stack). `prose`: capitalised words are names,
 * except the one opening the text or a sentence. `title`: only unmistakable names such as
 * "GraphQL" or "Next.js", because English titles capitalise ordinary words.
 */
type Mode = "every" | "prose" | "title";

function unsupported(text: string, known: Known, mode: Mode): string[] {
  const found: string[] = [];
  const sentences = mode === "prose" ? text.split(/(?<=[.!?])\s+/) : [text];
  for (const sentence of sentences) {
    for (const [position, word] of words(sentence).entries()) {
      const key = plain(word);
      const month = monthOf.get(key);
      if (month !== undefined && !["may", "march"].includes(word)) {
        if (!known.months.has(month)) found.push(word);
        continue;
      }
      const numbers = key.match(/\d+/g);
      if (numbers) {
        if (numbers.some((number) => !known.numbers.has(number))) found.push(word);
        continue;
      }
      const unmistakable = /.\p{Lu}|\p{L}\.\p{L}|[+#]/u.test(word);
      const capitalised = /^\p{Lu}./u.test(word) && position > 0;
      const isFact = mode === "every" || unmistakable || (mode === "prose" && capitalised);
      const stem = key.replace(/s$/, "");
      if (isFact && ![key, stem, `${key}s`].some((form) => known.words.has(form))) {
        found.push(word);
      }
    }
  }
  return found;
}

const modes: Record<string, Mode> = {
  org: "every",
  stack: "every",
  items: "prose",
  title: "title",
  tag: "title",
  role: "title",
};

/** Whether every word of a text comes from what the owner said. */
export const isSaid = (text: string, said: string) =>
  unsupported(text, knownFrom([said]), "every").length === 0;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

/** Lists the words of the proposal that nothing supports, as "field: word". */
export function findUnsupportedFacts(
  operations: Operation[],
  sentence: string,
  resumes: Resume[],
): string[] {
  const everything = knownFrom([sentence, ...strings(resumes)]);

  const problems = operations.flatMap((operation) => {
    // A removal states nothing.
    if (operation.type === "remove") return [];
    // An entry only takes facts from the sentence and from itself: a technology used in
    // one job must not slip into another.
    const target =
      operation.type === "update"
        ? resumes.map((resume) => resume[operation.section][operation.index])
        : [];
    const own = knownFrom([sentence, ...strings(target)]);

    return (["fr", "en"] as const).flatMap((lang) => {
      if (operation.type === "text") {
        const mode = modes[operation.field] ?? "prose";
        return unsupported(operation[lang], everything, mode).map(
          (word) => `${operation.field} (${lang}): ${word}`,
        );
      }
      return Object.entries(operation[lang]).flatMap(([field, value]) => {
        const anywhere = operation.type === "skill" || field === "org";
        return strings(value)
          .flatMap((text) =>
            unsupported(text, anywhere ? everything : own, modes[field] ?? "prose"),
          )
          .map((word) => `${field} (${lang}): ${word}`);
      });
    });
  });
  return [...new Set(problems)];
}
