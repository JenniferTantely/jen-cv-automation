import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { Butterfly } from "./butterfly";
import { SectionHeading } from "./section-heading";

// One small, language-neutral snippet per step: what the step looks like in the terminal.
const SNIPPETS = [
  ["role: Full-stack developer", "experience:", "  - org: Northwind"],
  ["✓ schema is valid", "✓ fr and en match", "✓ tests pass"],
  ["resume.fr.pdf", "A4 · 1 page", "✓ it fits"],
  ["chore(cv): update", "  the resume pdfs", "→ pull request"],
];

export function HowItWorks({ t }: { t: Dictionary["how"] }) {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="mx-auto max-w-4xl scroll-mt-12 px-6 py-32"
    >
      <SectionHeading id="how-title" eyebrow={t.eyebrow}>
        {t.title}
      </SectionHeading>

      <ol className="relative mt-20 grid gap-8 pl-12 md:pl-20">
        {/* The rail: a line that fills while you scroll, and a butterfly that follows the
            middle of the screen until the end of the list. */}
        <div aria-hidden className="absolute top-0 bottom-0 left-3 w-px bg-divider md:left-6">
          <div className="how-fill absolute inset-0 origin-top bg-gradient-to-b from-accent to-accent-hover" />
          <div className="sticky top-[45vh] h-0">
            <Butterfly className="absolute -top-3 -left-3.5 w-7" />
          </div>
        </div>

        {t.steps.map((step, index) => (
          <li
            key={step.title}
            className="how-card grid gap-6 rounded-3xl border border-divider bg-tertiary/40 p-6 backdrop-blur-sm md:grid-cols-[1fr_auto] md:items-center md:p-8"
          >
            <div>
              <span className="font-mono text-sm text-accent">0{index + 1}</span>
              <h3 className="mt-2 text-2xl font-light tracking-tight">{step.title}</h3>
              <p className="mt-3 max-w-md text-muted text-pretty">{step.text}</p>
            </div>
            <pre
              aria-hidden
              className="rounded-2xl border border-divider bg-primary/70 px-5 py-4 font-mono text-xs leading-relaxed text-accent-hover"
            >
              {SNIPPETS[index]?.join("\n")}
            </pre>
          </li>
        ))}
      </ol>
    </section>
  );
}
