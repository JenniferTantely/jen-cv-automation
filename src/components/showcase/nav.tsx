import Link from "next/link";
import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { type Locale, otherLocale } from "@/lib/showcase/i18n";
import { Butterfly } from "./butterfly";

const REPOSITORY_URL = "https://github.com/JenniferTantely/jen-cv-automation";

const link =
  "rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-white focus-visible:text-white";

/** The pill navigation, fixed at the top: sections, language switch and the repository. */
export function Nav({ locale, t }: { locale: Locale; t: Dictionary["nav"] }) {
  const other = otherLocale(locale);

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav
        aria-label={t.label}
        className="flex w-full max-w-3xl items-center justify-between gap-2 rounded-full border border-divider bg-tertiary/70 py-2 pr-2 pl-4 shadow-lg shadow-black/30 backdrop-blur-md"
      >
        <Link href={`/${locale}`} className="flex items-center gap-2 font-mono text-sm">
          <Butterfly className="size-6" />
          <span className="hidden sm:inline">jen-cv-automation</span>
        </Link>

        <div className="hidden items-center md:flex">
          <a className={link} href="#how">
            {t.howItWorks}
          </a>
          <a className={link} href="#why">
            {t.why}
          </a>
          <a className={link} href="#demo">
            {t.demo}
          </a>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href={`/${other}`}
            lang={other}
            hrefLang={other}
            aria-label={`${t.language}: ${other.toUpperCase()}`}
            className={`${link} font-mono uppercase`}
          >
            {other}
          </Link>
          <a
            href={REPOSITORY_URL}
            className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            {t.github}
          </a>
        </div>
      </nav>
    </header>
  );
}
