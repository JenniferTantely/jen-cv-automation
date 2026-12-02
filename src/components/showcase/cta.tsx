import type { CSSProperties } from "react";
import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { REPOSITORY_URL } from "@/lib/showcase/site";
import { Butterfly } from "./butterfly";

/** The closing call to action: a giant word whose letters sharpen one after the other. */
export function Cta({ t }: { t: Dictionary["cta"] }) {
  const letters = [...t.word];
  const last = letters.length - 1;

  return (
    <section
      aria-labelledby="cta-title"
      className="relative isolate overflow-hidden px-6 py-32 text-center"
    >
      <div
        aria-hidden
        className="hero-haze pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[60rem] max-w-[150vw] -translate-x-1/2 -translate-y-1/2"
      />

      <p className="inline-flex items-center gap-2 rounded-full border border-divider bg-tertiary/60 px-4 py-1.5 font-mono text-xs tracking-widest text-muted uppercase backdrop-blur-sm">
        <span className="size-1.5 rounded-full bg-accent" />
        {t.eyebrow}
      </p>

      <h2
        id="cta-title"
        aria-label={t.word}
        className="mt-10 text-[clamp(3.2rem,13vw,10rem)] leading-none font-extralight tracking-[0.08em] uppercase"
      >
        {letters.map((letter, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: letters of a fixed word
            key={index}
            aria-hidden
            className="cta-letter relative inline-block bg-gradient-to-b from-white to-accent bg-clip-text text-transparent"
            style={{ "--i": index } as CSSProperties}
          >
            {letter === " " ? " " : letter}
            {index === last ? (
              <Butterfly
                className="absolute -top-[0.12em] -right-[0.22em] w-[0.32em]"
                delay="-0.5s"
              />
            ) : null}
          </span>
        ))}
      </h2>

      <p className="mx-auto mt-10 max-w-md text-lg text-muted text-pretty">{t.text}</p>

      <a
        href={REPOSITORY_URL}
        className="mt-10 inline-flex items-center justify-center rounded-full bg-accent px-8 py-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
      >
        {t.button}
      </a>
    </section>
  );
}
