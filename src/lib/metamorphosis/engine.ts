import { z } from "zod";
import { resumeFacts } from "../resume/consistency";
import { parseResume } from "../resume/load";
import type { ResumeLang } from "../resume/schema";
import { type Ai, AiError, type Message } from "./ai";
import { applyChanges } from "./apply";
import { type Change, toChanges } from "./changes";
import { findUnsupportedFacts } from "./facts";
import { buildMessages } from "./prompt";
import { answerSchema } from "./proposal";

export type Sources = Record<ResumeLang, string>;

export type Outcome =
  | { status: "question"; question: string }
  | { status: "proposal"; changes: Record<ResumeLang, Change[]>; sources: Sources }
  | { status: "rejected"; problems: string[] };

const ATTEMPTS = 2;

function evaluate(answer: string, sentence: string, sources: Sources): Outcome {
  const reject = (...problems: string[]): Outcome => ({ status: "rejected", problems });

  let json: unknown;
  try {
    json = JSON.parse(answer);
  } catch {
    return reject("The answer is not JSON");
  }
  const parsed = answerSchema.safeParse(json);
  if (!parsed.success) return reject(z.prettifyError(parsed.error));
  if ("question" in parsed.data) return { status: "question", question: parsed.data.question };

  const { operations } = parsed.data;
  const resumes = {
    fr: parseResume(sources.fr, "resume.fr.yml"),
    en: parseResume(sources.en, "resume.en.yml"),
  };
  const unsupported = findUnsupportedFacts(operations, sentence, [resumes.fr, resumes.en]);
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
    return { status: "proposal", changes, sources: next };
  } catch (error) {
    return reject(error instanceof Error ? error.message : "The changes cannot be applied");
  }
}

/** Turns a sentence into a checked proposal. Nothing is written anywhere. */
export async function propose(sentence: string, sources: Sources, ai: Ai): Promise<Outcome> {
  const messages: Message[] = buildMessages(
    sentence,
    parseResume(sources.fr, "resume.fr.yml"),
    parseResume(sources.en, "resume.en.yml"),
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
    const outcome = evaluate(answer, sentence, sources);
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
