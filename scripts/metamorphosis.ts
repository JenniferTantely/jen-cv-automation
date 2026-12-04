// Proposes an update of the resume from one sentence, in French and English.
//
//   bun run metamorphosis "I finished my internship at Acme in August 2026"
//   bun run metamorphosis --dry-run "..."     # only shows the proposal, asks nothing
//
// Needs AI_BASE_URL, AI_API_KEY and AI_MODEL (see .env.example). It shows the changes and
// writes content/*.yml only if you accept them. It never commits.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { createAi } from "../src/lib/metamorphosis/ai";
import type { Change } from "../src/lib/metamorphosis/changes";
import { propose, type Sources } from "../src/lib/metamorphosis/engine";

const languages = ["fr", "en"] as const;
const file = (lang: (typeof languages)[number]) =>
  join(process.cwd(), "content", `resume.${lang}.yml`);

function show(change: Change) {
  const label =
    change.kind === "add" ? " (new entry)" : change.kind === "remove" ? " (removed)" : "";
  console.log(`\n  ${change.path.join(".")}${label}`);
  if (change.kind !== "add") console.log(`  - ${JSON.stringify(change.before)}`);
  if (change.kind !== "remove") console.log(`  + ${JSON.stringify(change.after)}`);
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  let sentence = args
    .filter((arg) => arg !== "--dry-run")
    .join(" ")
    .trim();
  if (!sentence) {
    console.error('Usage: bun run metamorphosis "your sentence"');
    return 1;
  }
  const ai = createAi(process.env);
  const sources: Sources = {
    fr: await readFile(file("fr"), "utf8"),
    en: await readFile(file("en"), "utf8"),
  };
  const terminal = createInterface({ input: process.stdin, output: process.stdout });

  try {
    for (let questions = 0; questions < 4; questions += 1) {
      const outcome = await propose(sentence, sources, ai);

      if (outcome.status !== "rejected" && outcome.corrections.length > 0) {
        console.log("\nMistakes in your sentence:");
        for (const { from, to } of outcome.corrections) console.log(`  ${from} -> ${to}`);
      }

      if (outcome.status === "question") {
        if (dryRun) {
          console.log(`\nQuestion: ${outcome.question}`);
          return 0;
        }
        const reply = (await terminal.question(`\n${outcome.question}\n> `)).trim();
        if (!reply) return 1;
        // The words of the question come from the model: only the reply counts as a fact.
        sentence += `\n${reply}`;
        continue;
      }
      if (outcome.status === "rejected") {
        console.error(`\nNo safe proposal:\n  ${outcome.problems.join("\n  ")}`);
        return 1;
      }
      for (const lang of languages) {
        console.log(`\n=== ${lang.toUpperCase()}`);
        outcome.changes[lang].forEach(show);
      }
      if (dryRun) return 0;
      const reply = await terminal.question("\nWrite these changes to content/? (y/N) ");
      if (reply.trim().toLowerCase() !== "y") {
        console.log("Nothing written.");
        return 0;
      }
      for (const lang of languages) await writeFile(file(lang), outcome.sources[lang]);
      console.log("Written. Check with: git diff content && bun run test");
      return 0;
    }
    console.error("Too many questions: say everything in one sentence.");
    return 1;
  } finally {
    terminal.close();
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
