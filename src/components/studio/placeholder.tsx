const LINES = [
  ["h-3 w-2/5", "h-2 w-1/3"],
  ["h-2 w-1/4", "h-2 w-full", "h-2 w-11/12", "h-2 w-4/5"],
  ["h-2 w-1/4", "h-2 w-10/12", "h-2 w-full", "h-2 w-3/5"],
  ["h-2 w-1/4", "h-2 w-full", "h-2 w-9/12"],
];

/** Stands where the PDF will be: a blank page, until there is a proposal worth printing. */
export function Placeholder({
  title,
  hint,
  waiting,
}: {
  title: string;
  hint: string;
  waiting: boolean;
}) {
  return (
    <div
      role="status"
      className="relative flex min-h-96 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-divider p-6"
    >
      <div
        aria-hidden="true"
        className={`flex aspect-[210/297] h-full max-h-[36rem] flex-col gap-6 rounded-lg border border-divider bg-secondary/60 p-8 shadow-2xl shadow-accent/10 ${waiting ? "animate-pulse motion-reduce:animate-none" : ""}`}
      >
        <div className="h-1 rounded-full bg-accent/40" />
        {LINES.map((block, position) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing
          <div key={position} className="flex flex-col gap-2">
            {block.map((size, line) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing
              <div key={line} className={`rounded-full bg-divider ${size}`} />
            ))}
          </div>
        ))}
      </div>
      <div className="absolute mx-6 max-w-xs rounded-2xl border border-divider bg-primary/90 px-6 py-5 text-center backdrop-blur">
        <p className="text-lg font-light">{title}</p>
        <p className="mt-1 text-sm text-muted">{hint}</p>
      </div>
    </div>
  );
}
