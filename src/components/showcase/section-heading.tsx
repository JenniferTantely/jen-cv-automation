import type { ReactNode } from "react";

/** The eyebrow pill and the light title that open every section. */
export function SectionHeading({
  id,
  eyebrow,
  children,
}: {
  id: string;
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <p className="inline-flex items-center gap-2 rounded-full border border-divider bg-tertiary/60 px-4 py-1.5 font-mono text-xs tracking-widest text-muted uppercase backdrop-blur-sm">
        <span className="size-1.5 rounded-full bg-accent" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-6 max-w-2xl text-4xl leading-[1.1] font-light tracking-tight text-balance sm:text-5xl"
      >
        {children}
      </h2>
    </div>
  );
}
