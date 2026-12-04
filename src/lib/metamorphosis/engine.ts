import { z } from "zod";
import { resumeFacts } from "../resume/consistency";
import { parseResume } from "../resume/load";
import type { ResumeLang } from "../resume/schema";
import { type Ai, AiError, type Message } from "./ai";
import { applyChanges } from "./apply";
import { type Change, toChanges } from "./changes";
import { type Correction, usableCorrections } from "./corrections";
import { relativeDates } from "./dates";
import { findDuplicates } from "./duplicates";
import { findUnsupportedFacts, isSaid } from "./facts";
import { futurePeriods } from "./future";
import { buildMessages } from "./prompt";
import { answerSchema, type Field, type Operation } from "./proposal";

export type Sources = Record<ResumeLang, string>;

/** An earlier message of the same conversation. */
export interface Turn {
  from: "owner" | "assistant";
  text: string;
}

const asksToRemove = /\b(enl[eè]v|retir|supprim|effac|vire[rz]?\b|sans\b|remove|delete|drop)/i;

export interface Options {
  now?: Date;
  history?: Turn[];
  /** The language of the interface: questions are asked in it, whatever the message looks like. */
  language?: ResumeLang;
  /** The question the sentence answers, if it is an answer. */
  answering?: string;
  /** How the sentence is shown to the model when it came from a form: with its labels. */
  wording?: string;
}

// "en client management" is how a reply is worded, not a title.
const dangling = /^(?:(?:en|de|des|du|sur|in|on|about)\s|d['’])/i;

function badTitles(operations: Operation[]) {
  return operations.flatMap((operation) => {
    if (operation.type !== "add" && operation.type !== "update") return [];
    return [operation.fr, operation.en].flatMap((entry) =>
      "title" in entry && typeof entry.title === "string" && dangling.test(entry.title)
        ? [entry.title]
        : [],
    );
  });
}

// Models like to name a box after the property it fills.
const boxNames: Record<ResumeLang, Record<string, string>> = {
  fr: { title: "Titre", org: "Organisme", period: "Période", tag: "Type", stack: "Technologies" },
  en: { title: "Title", org: "Organisation", period: "Period", tag: "Kind", stack: "Stack" },
};

export type Outcome =
  | { status: "question"; question: string; fields: Field[]; corrections: Correction[] }
  | {
      status: "proposal";
      changes: Record<ResumeLang, Change[]>;
      sources: Sources;
      corrections: Correction[];
      /** New periods that are still to come, for the owner to confirm. */
      future: Record<ResumeLang, string[]>;
    }
  | { status: "rejected"; problems: string[] };

const ATTEMPTS = 2;

function evaluate(
  answer: string,
  sentence: string,
  facts: string,
  sources: Sources,
  now: Date,
  language?: ResumeLang,
): Outcome {
  const reject = (...problems: string[]): Outcome => ({ status: "rejected", problems });

  let json: unknown;
  try {
    json = JSON.parse(answer);
  } catch {
    return reject("The answer is not JSON");
  }
  const parsed = answerSchema.safeParse(json);
  if (!parsed.success) return reject(z.prettifyError(parsed.error));
  const corrections = usableCorrections(parsed.data.corrections ?? [], sentence);
  if ("question" in parsed.data) {
    // A box already filled would be sent back as the owner's own words: only theirs may be.
    const fields = (parsed.data.fields ?? []).map(({ value, label, ...rest }) => {
      const named = boxNames[language ?? "en"][label.toLowerCase()] ?? label;
      const field = { ...rest, label: named.charAt(0).toUpperCase() + named.slice(1) };
      return value && isSaid(value, facts) ? { ...field, value } : field;
    });
    return { status: "question", question: parsed.data.question, fields, corrections };
  }

  const { operations } = parsed.data;
  const resumes = {
    fr: parseResume(sources.fr, "resume.fr.yml"),
    en: parseResume(sources.en, "resume.en.yml"),
  };
  if (operations.some((operation) => operation.type === "remove") && !asksToRemove.test(facts)) {
    return reject("Removing was not asked");
  }

  const titles = badTitles(operations);
  if (titles.length > 0) {
    return reject(...titles.map((title) => `A title cannot start with a preposition: ${title}`));
  }

  const duplicates = findDuplicates(operations, [resumes.fr, resumes.en]);
  if (duplicates.length > 0) {
    return reject(...duplicates.map((entry) => `Already in your resume: ${entry}`));
  }

  const unsupported = findUnsupportedFacts(operations, facts, [resumes.fr, resumes.en]);
  if (unsupported.length > 0) {
    return reject(...unsupported.map((fact) => `Not in your sentence or resume, ${fact}`));
  }

  try {
    const changes = {
      fr: toChanges(resumes.fr, "fr", operations),
      en: toChanges(resumes.en, "en", operations),
    };
    if (changes.fr.length + changes.en.length === 0) return reject("Nothing would change");
    const next = {
      fr: applyChanges(sources.fr, changes.fr),
      en: applyChanges(sources.en, changes.en),
    };
    const [fr, en] = [parseResume(next.fr, "resume.fr.yml"), parseResume(next.en, "resume.en.yml")];
    if (JSON.stringify(resumeFacts(fr)) !== JSON.stringify(resumeFacts(en))) {
      return reject("French and English would no longer tell the same facts");
    }
    const future = {
      fr: futurePeriods(changes.fr, now),
      en: futurePeriods(changes.en, now),
    };
    return { status: "proposal", changes, sources: next, corrections, future };
  } catch (error) {
    return reject(error instanceof Error ? error.message : "The changes cannot be applied");
  }
}

// The note guides the model; it is not part of what the owner said, so it is not a fact.
const answerNote = (question: string) =>
  `[This answers your question: "${question}". Complete the earlier request with it, and never ask again for what an earlier message already gives.]`;

/** Turns a sentence into a checked proposal. Nothing is written anywhere. */
export async function propose(
  sentence: string,
  sources: Sources,
  ai: Ai,
  { now = new Date(), history = [], language, answering, wording = sentence }: Options = {},
): Promise<Outcome> {
  // What the person said, in this message and the earlier ones, with the dates meant by words
  // such as "today". Only their own words count as facts, never those of the assistant.
  const said = [...history.filter((turn) => turn.from === "owner").map((t) => t.text), sentence];
  const dates = relativeDates(said.join("\n"), now);
  const dated = (text: string) => (dates.length > 0 ? `${text}\n(${dates.join("; ")})` : text);
  const facts = dated(said.join("\n"));
  const messages: Message[] = buildMessages(
    answering ? `${dated(wording)}\n${answerNote(answering)}` : dated(wording),
    parseResume(sources.fr, "resume.fr.yml"),
    parseResume(sources.en, "resume.en.yml"),
    history,
    language,
  );
  let problems: string[] = [];

  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    let answer: string;
    try {
      answer = await ai(messages);
    } catch (error) {
      // 400: the provider could not get valid JSON out of the model. Worth one more try.
      if (!(error instanceof AiError && error.status === 400) || attempt === ATTEMPTS - 1)
        throw error;
      continue;
    }
    const outcome = evaluate(answer, sentence, facts, sources, now, language);
    if (outcome.status !== "rejected") return outcome;
    problems = outcome.problems;
    messages.push(
      { role: "assistant", content: answer },
      {
        role: "user",
        content: `Refused:\n${problems.join("\n")}\nCorrect the JSON, or ask a question.`,
      },
    );
  }
  return { status: "rejected", problems };
}
