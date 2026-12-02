import type { Dictionary } from "@/lib/showcase/dictionaries/en";

export function Footer({ t }: { t: Dictionary["footer"] }) {
  return (
    <footer className="border-t border-divider px-6 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-center text-sm text-muted sm:flex-row sm:text-left">
        <p>{t.made}</p>
        <p>{t.license}</p>
      </div>
    </footer>
  );
}
