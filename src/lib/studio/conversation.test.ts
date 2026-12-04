// @vitest-environment node
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ai } from "../metamorphosis/ai";
import { isLoopbackHost, studioEnabled } from "./access";
import { createStudio } from "./conversation";

const summary = (fr: string, en: string) => ({
  operations: [{ type: "text", field: "summary", fr, en }],
});
const dropTraining = { operations: [{ type: "remove", section: "training", index: 0 }] };

function answering(...answers: unknown[]) {
  const ai = vi.fn<Ai>();
  for (const answer of answers) ai.mockResolvedValueOnce(JSON.stringify(answer));
  return ai;
}

describe("studio conversations", () => {
  let dir: string;
  const read = (name: string) => readFileSync(join(dir, name), "utf8");
  const studio = () => createStudio(dir, join(dir, "data"));

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "studio-"));
    for (const name of ["resume.fr.yml", "resume.en.yml"]) {
      copyFileSync(`content/sample/${name}`, join(dir, name));
    }
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("builds the draft message after message, and writes it only when applied", async () => {
    const before = read("resume.en.yml");
    const ai = answering(summary("Court.", "Short."), dropTraining);
    const started = await studio().send(null, "Plus court.", () => ai);
    const adjusted = await studio().send(started.id, "Enlève la formation.", () => ai);

    expect(adjusted).toMatchObject({ pending: true, canUndo: true, revision: 2 });
    expect(adjusted.messages).toHaveLength(4);
    const preview = await studio().preview(started.id, "en");
    expect(preview?.resume.summary).toBe("Short.");
    expect(preview?.marks).toContain("summary");
    const old = await studio().preview(started.id, "en", "before");
    expect(old?.resume.training.length).toBe((preview?.resume.training.length ?? 0) + 1);
    expect(old?.marks).toContain("training.0");
    expect(read("resume.en.yml")).toBe(before);
    // The earlier messages reach the model.
    expect(ai.mock.calls[1]?.[0].at(-1)?.content).toContain("owner: Plus court.");

    await expect(studio().apply(started.id)).resolves.toMatchObject({ pending: false });
    expect(read("resume.en.yml")).toContain("Short.");
    await expect(studio().list()).resolves.toMatchObject([{ title: "Plus court." }]);
  });

  it("tells the model which question a reply answers", async () => {
    const ai = answering({ question: "Quel organisme ?" }, { question: "Quel titre ?" });
    const { id } = await studio().send(null, "J'ai suivi une formation.", () => ai);
    await studio().send(id, "IBM", () => ai);

    const sent = ai.mock.calls[1]?.[0].at(-1)?.content;
    expect(sent).toContain('This answers your question: "Quel organisme ?"');
    expect(sent).toContain("owner: J'ai suivi une formation.");
  });

  it("fills a box only with the owner's words, and takes the boxes as their answer", async () => {
    const boxes = {
      question: "Il me manque le titre.",
      fields: [
        { label: "Organisme", value: "IBM" },
        { label: "Titre", value: "Certification Azure" },
      ],
    };
    const ai = answering(boxes, { question: "Quand ?" });
    const asked = await studio().send(null, "Une formation IBM.", () => ai);
    expect(asked.messages.at(-1)).toMatchObject({
      fields: [{ label: "Organisme", value: "IBM" }, { label: "Titre" }],
    });
    expect(JSON.stringify(asked.messages.at(-1))).not.toContain("Azure");

    const answered = await studio().send(asked.id, "Titre : Cloud", () => ai, "fr", [
      { label: "Titre", value: "Cloud" },
    ]);
    expect(answered.messages.at(-2)).toEqual({
      from: "owner",
      text: "Titre : Cloud",
      said: "Cloud",
    });
    expect(ai.mock.calls[1]?.[0].at(-1)?.content).toContain("Titre: Cloud");
  });

  it("forgets a request that was dropped", async () => {
    const ai = answering({ question: "Quand ?" }, summary("Court.", "Short."));
    const { id } = await studio().send(null, "Une formation chez IBM.", () => ai);
    const dropped = await studio().drop(id);
    expect(dropped.messages.at(-1)).toMatchObject({ kind: "dropped" });

    await studio().send(id, "Plus court.", () => ai);
    expect(ai.mock.calls[1]?.[0].at(-1)?.content).not.toContain("IBM.");
  });

  it("deletes a conversation and nothing else", async () => {
    const ai = answering({ question: "Quand ?" }, { question: "Quoi ?" });
    const first = await studio().send(null, "Un.", () => ai);
    const second = await studio().send(null, "Deux.", () => ai);
    const files = read("resume.fr.yml");

    await studio().remove("../resume.fr");
    await studio().remove(first.id);

    await expect(studio().list()).resolves.toMatchObject([{ id: second.id }]);
    expect(read("resume.fr.yml")).toBe(files);
  });

  it("rewrites the draft by hand, as one more step that can be undone", async () => {
    const ai = answering(summary("Court.", "Short."));
    const { id, editable } = await studio().send(null, "Plus court.", () => ai);
    expect(editable).toEqual([{ path: "summary", fr: "Court.", en: "Short." }]);

    const edited = await studio().edit(id, [{ path: "summary", fr: "Bref.", en: "Brief." }]);
    expect(edited).toMatchObject({ revision: 2, pending: true });
    expect((await studio().preview(id, "en"))?.resume.summary).toBe("Brief.");
    await expect(studio().edit(id, [{ path: "basics.name", fr: "X", en: "X" }])).resolves.toEqual({
      problem: "This text cannot be edited",
    });

    await studio().undo(id);
    expect((await studio().preview(id, "en"))?.resume.summary).toBe("Short.");
  });

  it("refuses to remove what nobody asked to remove", async () => {
    const view = await studio().send(null, "Plus court.", () =>
      answering(dropTraining, dropTraining),
    );
    expect(view.pending).toBe(false);
    expect(view.messages.at(-1)).toMatchObject({
      kind: "rejected",
      problems: ["Removing was not asked"],
    });
  });

  it("undoes the last change only", async () => {
    const ai = answering(summary("Un.", "One."), summary("Deux.", "Two."));
    const { id } = await studio().send(null, "Un.", () => ai);
    await studio().send(id, "Deux.", () => ai);
    await studio().undo(id);

    expect((await studio().preview(id, "en"))?.resume.summary).toBe("One.");
  });

  it("does not overwrite a file edited meanwhile", async () => {
    const { id } = await studio().send(null, "Plus court.", () =>
      answering(summary("Court.", "Short.")),
    );
    const edited = `${read("resume.en.yml")}# edited by hand\n`;
    writeFileSync(join(dir, "resume.en.yml"), edited);

    const view = await studio().apply(id);
    expect(view.messages.at(-1)).toMatchObject({ kind: "stale" });
    expect(read("resume.en.yml")).toBe(edited);
  });

  it("keeps the message and says what failed", async () => {
    const view = await studio().send(null, "Bonjour.", () => {
      throw new Error("Set AI_API_KEY");
    });
    expect(view.messages).toMatchObject([{ from: "owner" }, { kind: "error" }]);
  });

  it("only reads its own conversations", async () => {
    await expect(studio().open("../resume")).resolves.toBeNull();
    await expect(studio().preview("made-up", "en")).resolves.toBeNull();
  });
});

describe("studio access", () => {
  it("exists only when asked for, never in production or on the showcase", () => {
    expect(studioEnabled({ STUDIO: "1", NODE_ENV: "development" })).toBe(true);
    expect(studioEnabled({ NODE_ENV: "development" })).toBe(false);
    expect(studioEnabled({ STUDIO: "1", NODE_ENV: "production" })).toBe(false);
    expect(studioEnabled({ STUDIO: "1", SHOWCASE: "1" })).toBe(false);
  });

  it.each([
    ["localhost:3000", true],
    ["127.0.0.1:3000", true],
    ["[::1]:3000", true],
    ["192.168.1.10:3000", false],
    ["localhost.attacker.example", false],
    [null, false],
  ])("accepts the host %s: %s", (host, accepted) => {
    expect(isLoopbackHost(host)).toBe(accepted);
  });
});
