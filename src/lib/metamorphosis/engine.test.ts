// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { parseResume } from "../resume/load";
import { type Ai, AiError } from "./ai";
import { propose, type Sources } from "./engine";

// The fictional resume of the showcase: tests never depend on real data.
const read = (name: string) => readFileSync(`content/sample/${name}`, "utf8");
const sources: Sources = { fr: read("resume.fr.yml"), en: read("resume.en.yml") };
const before = parseResume(sources.en, "en");

const answering = (...answers: unknown[]) => {
  const ai = vi.fn<Ai>();
  for (const answer of answers) {
    ai.mockResolvedValueOnce(typeof answer === "string" ? answer : JSON.stringify(answer));
  }
  return ai;
};

const sentence = "En mars 2026 j'ai commencé chez Contoso comme développeur, avec GraphQL.";
const job = (lang: "fr" | "en", stack = "GraphQL") => ({
  title: lang === "fr" ? "Développeur" : "Developer",
  org: "Contoso",
  period: lang === "fr" ? "Mars 2026 - Aujourd'hui" : "March 2026 - Present",
  bullets: [lang === "fr" ? "Développement avec GraphQL." : "Development with GraphQL."],
  stack,
});
const addJob = (stack?: string) => ({
  operations: [{ type: "add", section: "experience", fr: job("fr", stack), en: job("en", stack) }],
});

/** The lines of the original file that are gone from the new one. */
const lost = (from: string, to: string) => {
  const kept = new Set(to.split("\n"));
  return from.split("\n").filter((line) => !kept.has(line));
};

async function proposal(answer: unknown, text = sentence) {
  const outcome = await propose(text, sources, answering(answer, answer));
  if (outcome.status !== "proposal") throw new Error(JSON.stringify(outcome));
  return outcome;
}

describe("propose", () => {
  it("adds an entry at the top without touching any other line", async () => {
    const outcome = await proposal(addJob());
    const after = parseResume(outcome.sources.en, "en");

    expect(after.experience[0]).toEqual(job("en"));
    expect(after.experience.slice(1)).toEqual(before.experience);
    expect(lost(sources.fr, outcome.sources.fr)).toEqual([]);
    expect(lost(sources.en, outcome.sources.en)).toEqual([]);
  });

  it("changes one field and nothing else", async () => {
    const outcome = await proposal(
      {
        operations: [
          {
            type: "update",
            section: "experience",
            index: 0,
            fr: { period: "2024 - Mars 2026" },
            en: { period: "2024 - March 2026" },
          },
        ],
      },
      "J'ai quitté Northwind Studio en mars 2026.",
    );

    expect(parseResume(outcome.sources.en, "en").experience[0]?.period).toBe("2024 - March 2026");
    expect(lost(sources.en, outcome.sources.en)).toHaveLength(1);
  });

  it("adds a bullet and keeps the others", async () => {
    const bullets = (lang: "fr" | "en", added: string) => [
      ...(parseResume(sources[lang], lang).experience[0]?.bullets ?? []),
      added,
    ];
    const outcome = await proposal(
      {
        operations: [
          {
            type: "update",
            section: "experience",
            index: 0,
            fr: { bullets: bullets("fr", "Ajout de GraphQL: première version.") },
            en: { bullets: bullets("en", "Added GraphQL: first version.") },
          },
        ],
      },
      "J'ai ajouté GraphQL chez Northwind, une première version.",
    );

    expect(parseResume(outcome.sources.fr, "fr").experience[0]?.bullets).toEqual(
      bullets("fr", "Ajout de GraphQL: première version."),
    );
    expect(lost(sources.fr, outcome.sources.fr)).toEqual([]);
  });

  it("refuses to add an entry the resume already holds", async () => {
    const [fr, en] = [parseResume(sources.fr, "fr").experience[0], before.experience[0]];
    const again = { operations: [{ type: "add", section: "experience", fr, en }] };
    const outcome = await propose("Ajoute ce poste.", sources, answering(again, again));

    expect(outcome).toMatchObject({
      status: "rejected",
      problems: [expect.stringContaining("Already in your resume")],
    });
  });

  it("knows the date meant by today, and accepts it", async () => {
    const entry = (period: string, title: string) => ({ title, org: "Contoso", period });
    const answer = {
      operations: [
        {
          type: "add",
          section: "training",
          fr: entry("4 déc. 2026", "Formation Docker"),
          en: entry("Dec. 4, 2026", "Docker training"),
        },
      ],
    };
    const ai = answering(answer);
    const text = "Aujourd'hui j'ai suivi une formation Docker chez Contoso.";

    await expect(propose(text, sources, ai, { now: new Date(2026, 11, 4) })).resolves.toMatchObject(
      {
        status: "proposal",
      },
    );
    expect(ai.mock.calls[0]?.[0].at(-1)?.content).toContain("today = 4 décembre 2026");
  });

  it("accepts a language named in the other language", async () => {
    const text = { type: "text", field: "languages", fr: "Italien (débutant)" };
    const outcome = await proposal(
      { operations: [{ ...text, en: "Italian (beginner)" }] },
      "J'apprends l'italien, je suis débutant.",
    );
    expect(outcome.sources.en).toContain("Italian (beginner)");
  });

  it.each([
    ["projects", 0],
    ["projects", before.projects.length - 1],
    ["training", 0],
  ] as const)("removes the entry of %s at %i, and nothing else", async (section, index) => {
    const outcome = await proposal(
      { operations: [{ type: "remove", section, index }] },
      "Enlève cette entrée.",
    );
    for (const lang of ["fr", "en"] as const) {
      const old = parseResume(sources[lang], lang);
      const now = parseResume(outcome.sources[lang], lang);
      expect(now).toEqual({ ...old, [section]: old[section].filter((_, i) => i !== index) });
    }
  });

  it("removes two entries and changes a third in one go", async () => {
    const outcome = await proposal(
      {
        operations: [
          { type: "remove", section: "projects", index: 0 },
          { type: "remove", section: "training", index: 0 },
          { type: "text", field: "summary", fr: "Court.", en: "Short." },
        ],
      },
      "Enlève le premier projet et la première formation, et raccourcis le résumé.",
    );
    const after = parseResume(outcome.sources.en, "en");
    expect(after.projects).toEqual(before.projects.slice(1));
    expect(after.training).toEqual(before.training.slice(1));
    expect(after.summary).toBe("Short.");
  });

  it("asks its questions in the language of the interface", async () => {
    const ai = answering({ question: "Quand ?" });
    await propose("client management", sources, ai, { language: "fr" });
    expect(ai.mock.calls[0]?.[0][0]?.content).toContain("Write your questions in French");
  });

  it("sends back a title that starts like a reply, and takes the corrected one", async () => {
    const training = (fr: string, en: string) => ({
      operations: [
        {
          type: "add",
          section: "training",
          fr: { title: fr, org: "IBM", period: "2026" },
          en: { title: en, org: "IBM", period: "2026" },
        },
      ],
    });
    const ai = answering(
      training("en gestion de projet", "Project management training"),
      training("Formation en Gestion de projet", "Project management training"),
    );
    const outcome = await propose(
      "Formation IBM en 2026, formation en gestion de projet, project management training.",
      sources,
      ai,
    );

    expect(outcome.status).toBe("proposal");
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("names the boxes in words, whatever the model calls them", async () => {
    const ai = answering({ question: "Quoi ?", fields: [{ label: "org" }, { label: "Lieu" }] });
    await expect(propose("Une formation.", sources, ai, { language: "fr" })).resolves.toMatchObject(
      { fields: [{ label: "Organisme" }, { label: "Lieu" }] },
    );
  });

  it("passes the question of the model on", async () => {
    const ai = answering({ question: "En quel mois ?" });
    await expect(propose("J'ai fini.", sources, ai)).resolves.toEqual({
      status: "question",
      question: "En quel mois ?",
      fields: [],
      corrections: [],
    });
  });

  it("refuses an invented technology, then accepts the correction", async () => {
    const ai = answering(addJob("GraphQL, Kubernetes"), addJob());
    const outcome = await propose(sentence, sources, ai);

    expect(outcome.status).toBe("proposal");
    expect(ai.mock.calls[1]?.[0].at(-1)?.content).toContain("stack (fr): Kubernetes");
  });

  it.each([
    ["broken JSON", "{"],
    [
      "a field that cannot be edited",
      { operations: [{ type: "text", field: "email", fr: "a", en: "a" }] },
    ],
    [
      "an entry that does not exist",
      { operations: [{ type: "skill", index: 99, fr: { items: "Git" }, en: { items: "Git" } }] },
    ],
    [
      "languages that disagree",
      { operations: [{ type: "add", section: "experience", fr: job("fr"), en: job("en", "Git") }] },
    ],
  ])("rejects %s", async (_label, answer) => {
    const outcome = await propose(sentence, sources, answering(answer, answer));
    expect(outcome.status).toBe("rejected");
  });

  it("retries once when the provider cannot produce JSON", async () => {
    const ai = answering(addJob());
    ai.mockReset();
    ai.mockRejectedValueOnce(new AiError("bad", 400)).mockResolvedValueOnce(
      JSON.stringify(addJob()),
    );
    await expect(propose(sentence, sources, ai)).resolves.toMatchObject({ status: "proposal" });
  });

  it("does not hide a provider that is out of quota", async () => {
    const ai = vi.fn<Ai>().mockRejectedValue(new AiError("quota", 429));
    await expect(propose(sentence, sources, ai)).rejects.toThrow("quota");
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("does not send contact details to the model", async () => {
    const ai = answering({ question: "?" });
    await propose(sentence, sources, ai);
    expect(JSON.stringify(ai.mock.calls[0])).not.toContain("example.com");
  });

  it("starts a list that was empty", async () => {
    const empty = {
      fr: sources.fr.replace(/\ntraining:[\s\S]*?(?=\nlanguages:)/, "\ntraining: []"),
      en: sources.en.replace(/\ntraining:[\s\S]*?(?=\nlanguages:)/, "\ntraining: []"),
    };
    const entry = { title: "GraphQL", org: "Contoso", period: "2026" };
    const answer = { operations: [{ type: "add", section: "training", fr: entry, en: entry }] };
    const outcome = await propose(sentence, empty, answering(answer));

    if (outcome.status !== "proposal") throw new Error(JSON.stringify(outcome));
    expect(parseResume(outcome.sources.fr, "fr").training).toEqual([entry]);
  });
});
