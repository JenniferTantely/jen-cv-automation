export interface Correction {
  from: string;
  to: string;
}

/** Finds a fragment as whole words: fixing "a" must not touch the "a" inside "data". */
function whole(fragment: string) {
  const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const before = /^[\p{L}\p{N}]/u.test(fragment) ? "(?<![\\p{L}\\p{N}])" : "";
  const after = /[\p{L}\p{N}]$/u.test(fragment) ? "(?![\\p{L}\\p{N}])" : "";
  return new RegExp(`${before}${escaped}${after}`, "u");
}

const quotes = (sentence: string, fragment: string) => whole(fragment).test(sentence);

/** Number of single character edits between two strings. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const swap = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(swap, (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const digits = (text: string) => (text.match(/\d+/g) ?? []).join(" ");

const abbreviatedMonth = /^(jan|janv|fev|fevr|avr|juil|sept|oct|nov|dec)\.?$/;

/** Not worth a remark in a chat: a capital to open a message, an accent in "dec". */
function trifle({ from, to }: Correction, sentence: string) {
  const capitalised = from.charAt(0).toUpperCase() + from.slice(1);
  if (sentence.startsWith(from) && to === capitalised) return true;
  return abbreviatedMonth.test(plain(from)) && plain(from) === plain(to).replace(/\.$/, "");
}

/**
 * An accepted correction becomes part of the sentence, and the sentence is where facts come
 * from. So a correction may only fix the writing: it quotes the sentence, keeps every number
 * and stays close to what was typed (accents and capitals cost nothing).
 */
export function usableCorrections(corrections: Correction[], sentence: string): Correction[] {
  return corrections.filter((correction) => {
    const { from, to } = correction;
    if (from === to || !quotes(sentence, from) || digits(from) !== digits(to)) return false;
    if (trifle(correction, sentence)) return false;
    const allowed = Math.max(2, Math.floor(from.length / 4));
    return distance(plain(from), plain(to)) <= allowed;
  });
}

export function applyCorrections(sentence: string, corrections: Correction[]): string {
  return corrections.reduce((text, { from, to }) => text.replace(whole(from), () => to), sentence);
}
