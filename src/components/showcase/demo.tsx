import { Resume } from "@/components/resume/resume";
import type { Resume as ResumeData } from "@/lib/resume/schema";
import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { Butterfly } from "./butterfly";
import { SectionHeading } from "./section-heading";

const SHOWN_LINES = 15;

/** Colors a YAML line: comments muted, keys violet, values white. */
function YamlLine({ line }: { line: string }) {
  if (line.trimStart().startsWith("#")) return <span className="text-muted">{line}</span>;
  const split = line.indexOf(":");
  if (split === -1) return <span className="text-white/90">{line}</span>;
  return (
    <>
      <span className="text-accent-hover">{line.slice(0, split + 1)}</span>
      <span className="text-white/90">{line.slice(split + 1)}</span>
    </>
  );
}

export function Demo({
  t,
  resume,
  source,
}: {
  t: Dictionary["demo"];
  resume: ResumeData;
  source: string;
}) {
  const lines = source.split("\n").slice(0, SHOWN_LINES);

  return (
    <section
      id="demo"
      aria-labelledby="demo-title"
      className="mx-auto max-w-6xl scroll-mt-12 px-6 py-32"
    >
      <SectionHeading id="demo-title" eyebrow={t.eyebrow}>
        {t.title}
      </SectionHeading>
      <p className="mx-auto mt-5 max-w-md text-center text-muted text-pretty">{t.subtitle}</p>

      <div className="mt-16 flex flex-col items-center gap-10 lg:flex-row lg:justify-center lg:gap-6">
        <div className="reveal w-full max-w-md overflow-hidden rounded-2xl border border-divider bg-secondary/80 shadow-xl shadow-black/40 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-divider px-4 py-3">
            <span className="size-2.5 rounded-full bg-divider" />
            <span className="size-2.5 rounded-full bg-divider" />
            <span className="size-2.5 rounded-full bg-divider" />
            <span className="ml-3 font-mono text-xs text-muted">{t.yamlLabel}</span>
          </div>
          <pre className="px-5 py-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
            <code>
              {lines.map((line, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a static list of lines
                <span key={index} className="block min-h-[1lh]">
                  <YamlLine line={line} />
                </span>
              ))}
            </code>
          </pre>
        </div>

        {/* Data flowing from the file to the page. */}
        <div aria-hidden className="relative hidden h-8 w-24 items-center lg:flex">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-accent to-transparent" />
          <div className="demo-flow absolute top-1/2 left-0 -mt-3.5">
            <Butterfly className="w-7" />
          </div>
        </div>

        <figure className="reveal flex flex-col items-center gap-4">
          <div className="h-[calc(1123px*var(--s))] w-[calc(794px*var(--s))] overflow-hidden rounded-md bg-white shadow-[0_0_90px_-10px_rgb(167_139_250/0.5)] [--s:0.42] sm:[--s:0.52]">
            {/* The real resume component, shrunk: it is a picture here, not a page to use. */}
            <div
              inert
              aria-hidden
              className="origin-top-left"
              style={{ transform: "scale(var(--s))" }}
            >
              <Resume resume={resume} photo="/assets/sample-avatar.svg" />
            </div>
          </div>
          <figcaption className="font-mono text-xs tracking-widest text-muted uppercase">
            {t.pageLabel}
          </figcaption>
        </figure>
      </div>

      <p className="mt-10 text-center text-sm text-muted">{t.note}</p>
    </section>
  );
}
