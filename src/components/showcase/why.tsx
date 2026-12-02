import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { Butterfly } from "./butterfly";
import { SectionHeading } from "./section-heading";

type Tile = { value: string; label: string; text: string };

const tileClass =
  "reveal group relative overflow-hidden rounded-3xl border border-divider bg-gradient-to-br from-tertiary/70 to-secondary/40 p-8 backdrop-blur-sm transition-colors hover:border-accent/50";

function NumberTile({ tile, className }: { tile: Tile; className: string }) {
  return (
    <li className={`${tileClass} ${className}`}>
      <p className="bg-gradient-to-b from-white to-accent bg-clip-text text-7xl leading-none font-extralight tracking-tight text-transparent sm:text-8xl">
        {tile.value}
      </p>
      <p className="mt-4 text-lg text-accent-hover">{tile.label}</p>
      <p className="mt-2 max-w-xs text-sm text-muted text-pretty">{tile.text}</p>
    </li>
  );
}

export function Why({ t }: { t: Dictionary["why"] }) {
  const { languages, pages, secrets, review, license, stack } = t.tiles;

  return (
    <section
      id="why"
      aria-labelledby="why-title"
      className="mx-auto max-w-5xl scroll-mt-12 px-6 py-32"
    >
      <SectionHeading id="why-title" eyebrow={t.eyebrow}>
        {t.title}
      </SectionHeading>

      <ul className="mt-16 grid gap-4 md:grid-cols-6">
        <NumberTile tile={languages} className="md:col-span-4" />
        <NumberTile tile={pages} className="md:col-span-2" />
        <NumberTile tile={secrets} className="md:col-span-2" />
        <NumberTile tile={review} className="md:col-span-2" />
        <NumberTile tile={license} className="md:col-span-2" />

        <li className={`${tileClass} md:col-span-6`}>
          <Butterfly className="absolute top-6 right-8 hidden w-12 opacity-80 sm:block" />
          <p className="font-mono text-xs tracking-widest text-muted uppercase">{stack.label}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {t.stack.map((name) => (
              <li
                key={name}
                className="flex items-center gap-2 rounded-full border border-divider bg-primary/50 px-4 py-1.5 font-mono text-sm"
              >
                <span className="size-1.5 rounded-full bg-accent" />
                {name}
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </section>
  );
}
