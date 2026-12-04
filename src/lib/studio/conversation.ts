import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Ai } from "../metamorphosis/ai";
import type { Change } from "../metamorphosis/changes";
import type { Correction } from "../metamorphosis/corrections";
import { propose, type Sources, type Turn } from "../metamorphosis/engine";
import type { Field } from "../metamorphosis/proposal";
import { parseResume } from "../resume/load";
import type { Resume, ResumeLang } from "../resume/schema";
import { diffResumes, type Side } from "./diff";
import { type Editable, editables, editDraft } from "./editable";

type Reply =
  | { kind: "question"; text: string; fields?: Field[]; corrections: Correction[] }
  | {
      kind: "proposal";
      changes: Record<ResumeLang, Change[]>;
      corrections: Correction[];
      /** Absent from the conversations saved before this check. */
      future?: Record<ResumeLang, string[]>;
    }
  | { kind: "rejected"; problems: string[] }
  | { kind: "error"; text: string }
  | { kind: "applied" | "undone" | "stale" | "dropped" | "edited" };

/** One filled box of a question. */
export interface Answer {
  label: string;
  value: string;
}

/** `said` holds the owner's own words when the text also carries the labels of a form. */
export type ChatMessage =
  | { from: "owner"; text: string; said?: string }
  | ({ from: "assistant" } & Reply);

/** What the browser sees of a conversation: never the files themselves. */
export interface View {
  id: string;
  title: string;
  messages: ChatMessage[];
  /** Changes with every new draft. */
  revision: number;
  /** The draft differs from the resume files. */
  pending: boolean;
  canUndo: boolean;
  /** The texts of the draft that can be rewritten by hand. */
  editable: Editable[];
}

export interface Summary {
  id: string;
  title: string;
  updatedAt: string;
}

interface Stored extends Summary {
  messages: ChatMessage[];
  revision: number;
  /** The files as read first, then each draft; the last one is current. */
  drafts: Sources[];
}

const REMEMBERED = 12;
const DRAFTS = 20;
const idPattern = /^[0-9a-f-]{36}$/;

const equal = (a: Sources, b: Sources) => a.fr === b.fr && a.en === b.en;
const first = (stored: Stored) => stored.drafts[0] as Sources;
const last = (stored: Stored) => stored.drafts.at(-1) as Sources;

function view(stored: Stored): View {
  const { id, title, messages, revision, drafts } = stored;
  const pending = !equal(first(stored), last(stored));
  const editable = pending ? editables(first(stored), last(stored)) : [];
  return { id, title, messages, revision, pending, canUndo: drafts.length > 1, editable };
}

function remembered(messages: ChatMessage[]): Turn[] {
  // A request that was dropped is not to be taken up again.
  const dropped = messages.findLastIndex((m) => m.from === "assistant" && m.kind === "dropped");
  return messages
    .slice(dropped + 1)
    .slice(-REMEMBERED)
    .flatMap((message): Turn[] => {
      if (message.from === "owner") return [{ from: "owner", text: message.said ?? message.text }];
      if (message.kind === "question") return [{ from: "assistant", text: message.text }];
      if (message.kind === "proposal") return [{ from: "assistant", text: "(draft updated)" }];
      if (message.kind === "undone") return [{ from: "assistant", text: "(last change undone)" }];
      if (message.kind === "edited") return [{ from: "assistant", text: "(draft edited by hand)" }];
      return [];
    });
}

/**
 * Conversations about the resume, kept in a folder that git ignores. A draft is built up one
 * message at a time; the resume files only change when it is applied. The browser only sends
 * words and identifiers, so nothing but a checked draft can be written.
 */
export function createStudio(contentDir: string, dataDir: string) {
  const file = (lang: ResumeLang) => join(contentDir, `resume.${lang}.yml`);
  const files = async (): Promise<Sources> => ({
    fr: await readFile(file("fr"), "utf8"),
    en: await readFile(file("en"), "utf8"),
  });

  async function load(id: string): Promise<Stored | null> {
    if (!idPattern.test(id)) return null;
    try {
      return JSON.parse(await readFile(join(dataDir, `${id}.json`), "utf8")) as Stored;
    } catch {
      return null;
    }
  }

  async function save(stored: Stored) {
    await mkdir(dataDir, { recursive: true });
    stored.updatedAt = new Date().toISOString();
    await writeFile(join(dataDir, `${stored.id}.json`), JSON.stringify(stored));
    return view(stored);
  }

  async function existing(id: string) {
    const stored = await load(id);
    if (!stored) throw new Error("This conversation does not exist");
    return stored;
  }

  return {
    async open(id: string): Promise<View | null> {
      const stored = await load(id);
      return stored ? view(stored) : null;
    },

    /** The latest conversations first. */
    async list(): Promise<Summary[]> {
      const names = await readdir(dataDir).catch(() => []);
      const all = await Promise.all(names.map((name) => load(name.replace(/\.json$/, ""))));
      return all
        .flatMap((stored) => (stored ? [stored] : []))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(({ id, title, updatedAt }) => ({ id, title, updatedAt }));
    },

    /** Deletes a conversation for good. The resume files are not touched. */
    async remove(id: string): Promise<void> {
      if (idPattern.test(id)) await rm(join(dataDir, `${id}.json`), { force: true });
    },

    /** Adds a message, to a new conversation when there is no identifier. */
    async send(
      id: string | null,
      text: string,
      ai: () => Ai,
      language: ResumeLang = "fr",
      answers: Answer[] = [],
    ): Promise<View> {
      const stored: Stored = id
        ? await existing(id)
        : {
            id: randomUUID(),
            title: text.length > 60 ? `${text.slice(0, 57)}...` : text,
            updatedAt: "",
            messages: [],
            revision: 0,
            drafts: [],
          };
      // With nothing waiting to be applied, start again from the files as they are now.
      if (stored.drafts.length === 0 || equal(first(stored), last(stored))) {
        stored.drafts = [await files()];
      }
      const history = remembered(stored.messages);
      const previous = stored.messages.at(-1);
      const answering =
        previous?.from === "assistant" && previous.kind === "question" ? previous.text : undefined;
      // The labels of a form are the assistant's words: only the values are the owner's.
      const said = answers.length > 0 ? answers.map((a) => a.value).join("\n") : text;
      const wording = answers.map((a) => `${a.label}: ${a.value}`).join("\n") || undefined;
      stored.messages.push({ from: "owner", text, ...(wording ? { said } : {}) });

      let reply: Reply;
      try {
        const options = { history, language, answering, wording };
        const outcome = await propose(said, last(stored), ai(), options);
        if (outcome.status === "question") {
          const { question, fields, corrections } = outcome;
          reply = { kind: "question", text: question, fields, corrections };
        } else if (outcome.status === "rejected") {
          reply = { kind: "rejected", problems: outcome.problems };
        } else {
          stored.drafts.push(outcome.sources);
          // The first one stays: it is what the files held.
          if (stored.drafts.length > DRAFTS) stored.drafts.splice(1, 1);
          stored.revision += 1;
          const { changes, corrections, future } = outcome;
          reply = { kind: "proposal", changes, corrections, future };
        }
      } catch (error) {
        reply = { kind: "error", text: error instanceof Error ? error.message : "Unknown error" };
      }
      stored.messages.push({ from: "assistant", ...reply });
      return save(stored);
    },

    async undo(id: string): Promise<View> {
      const stored = await existing(id);
      if (stored.drafts.length > 1) {
        stored.drafts.pop();
        stored.revision += 1;
        stored.messages.push({ from: "assistant", kind: "undone" });
      }
      return save(stored);
    },

    /** Rewrites texts of the draft by hand. A refusal changes nothing and says why. */
    async edit(id: string, edits: Editable[]): Promise<View | { problem: string }> {
      const stored = await existing(id);
      const edited = editDraft(first(stored), last(stored), edits);
      if ("problem" in edited) return edited;
      if (equal(edited.sources, last(stored))) return view(stored);
      stored.drafts.push(edited.sources);
      if (stored.drafts.length > DRAFTS) stored.drafts.splice(1, 1);
      stored.revision += 1;
      stored.messages.push({ from: "assistant", kind: "edited" });
      return save(stored);
    },

    /** Gives up the question that waits; the draft stays as it is. */
    async drop(id: string): Promise<View> {
      const stored = await existing(id);
      const latest = stored.messages.at(-1);
      if (latest?.from !== "assistant" || latest.kind !== "question") return view(stored);
      stored.messages.push({ from: "assistant", kind: "dropped" });
      return save(stored);
    },

    async apply(id: string): Promise<View> {
      const stored = await existing(id);
      const draft = last(stored);
      if (equal(first(stored), draft)) return view(stored);
      // The files were edited meanwhile: writing would undo that edit.
      if (!equal(await files(), first(stored))) {
        stored.messages.push({ from: "assistant", kind: "stale" });
        stored.drafts = [await files()];
      } else {
        await writeFile(file("fr"), draft.fr);
        await writeFile(file("en"), draft.en);
        stored.drafts = [draft];
        stored.messages.push({ from: "assistant", kind: "applied" });
      }
      stored.revision += 1;
      return save(stored);
    },

    /**
     * The resume of a conversation before or after its draft, with the places that differ.
     * Without a draft waiting, the files as they are.
     */
    async preview(
      id: string,
      lang: ResumeLang,
      side: Side = "after",
    ): Promise<{ resume: Resume; marks: string[] } | null> {
      const stored = await load(id);
      if (!stored) return null;
      const parse = (sources: Sources) => parseResume(sources[lang], `resume.${lang}.yml`);
      if (equal(first(stored), last(stored))) {
        return { resume: parse(await files()), marks: [] };
      }
      const [before, after] = [parse(first(stored)), parse(last(stored))];
      return {
        resume: side === "before" ? before : after,
        marks: diffResumes(before, after)[side],
      };
    },
  };
}
