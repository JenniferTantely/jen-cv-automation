import Image from "next/image";
import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { AUTHOR_NAME, GITHUB_PROFILE_URL, LINKEDIN_URL, PORTFOLIO_URL } from "@/lib/showcase/site";

const pill =
  "rounded-full border border-divider bg-tertiary/50 px-4 py-1.5 text-sm text-muted transition-colors hover:border-accent/50 hover:text-white focus-visible:text-white";

/** Signs the site: who made it, where to find them, and under which license. */
export function Footer({ t }: { t: Dictionary["footer"] }) {
  const links = [
    { label: t.portfolio, href: PORTFOLIO_URL },
    { label: t.github, href: GITHUB_PROFILE_URL },
    { label: t.linkedin, href: LINKEDIN_URL },
  ];

  return (
    <footer className="border-t border-divider px-6 py-12">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          <Image src="/icon.svg" alt="" width={48} height={48} unoptimized />
          <p>
            <span className="block font-mono text-xs tracking-widest text-muted uppercase">
              {t.made}
            </span>
            <a
              href={PORTFOLIO_URL}
              rel="author"
              className="text-2xl font-light tracking-tight transition-colors hover:text-accent-hover"
            >
              {AUTHOR_NAME}
            </a>
          </p>
        </div>

        <nav aria-label={t.linksLabel}>
          <ul className="flex flex-wrap justify-center gap-2">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={pill}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <p className="mx-auto mt-10 max-w-5xl text-center text-xs text-muted sm:text-left">
        {t.license}
      </p>
    </footer>
  );
}
