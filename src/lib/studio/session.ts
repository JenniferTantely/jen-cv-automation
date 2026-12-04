import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Ai } from "../metamorphosis/ai";
import type { Change } from "../metamorphosis/changes";
import type { Correction } from "../metamorphosis/corrections";
import { propose, type Sources } from "../metamorphosis/engine";
import { parseResume } from "../resume/load";
import type { Resume, ResumeLang } from "../resume/schema";

export type Proposal =
  | { status: "question"; question: string; corrections: Correction[] }
  | { status: "rejected"; problems: string[] }
  | {
      status: "proposal";
      id: string;
      changes: Record<ResumeLang, Change[]>;
      resumes: Record<ResumeLang, Resume>;
      corrections: Correction[];
    };

export type Applied = "applied" | "expired" | "stale";

export type Pending = Map<string, { base: Sources; next: Sources }>;

const KEPT = 10;

/**
 * Holds the proposals on the server: the browser only ever sends back an identifier, so
 * nothing but a checked proposal can be written.
 */
export function createSession(contentDir: string, pending: Pending) {
  const file = (lang: ResumeLang) => join(contentDir, `resume.${lang}.yml`);
  const read = async (): Promise<Sources> => ({
    fr: await readFile(file("fr"), "utf8"),
    en: await readFile(file("en"), "utf8"),
  });

  return {
    async propose(sentence: string, ai: Ai): Promise<Proposal> {
      const base = await read();
      const outcome = await propose(sentence, base, ai);
      if (outcome.status !== "proposal") return outcome;

      const id = randomUUID();
      pending.set(id, { base, next: outcome.sources });
      for (const old of [...pending.keys()].slice(0, -KEPT)) pending.delete(old);
      return {
        status: "proposal",
        id,
        changes: outcome.changes,
        corrections: outcome.corrections,
        resumes: {
          fr: parseResume(outcome.sources.fr, "resume.fr.yml"),
          en: parseResume(outcome.sources.en, "resume.en.yml"),
        },
      };
    },

    async apply(id: string): Promise<Applied> {
      const proposal = pending.get(id);
      if (!proposal) return "expired";
      const current = await read();
      // The files were edited meanwhile: writing would undo that edit.
      if (current.fr !== proposal.base.fr || current.en !== proposal.base.en) return "stale";
      pending.delete(id);
      await writeFile(file("fr"), proposal.next.fr);
      await writeFile(file("en"), proposal.next.en);
      return "applied";
    },
  };
}
