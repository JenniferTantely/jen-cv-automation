import { type Dictionary, en } from "./dictionaries/en";
import { fr } from "./dictionaries/fr";

export const locales = ["en", "fr"] as const;
export type Locale = (typeof locales)[number];
const defaultLocale: Locale = "en";

const dictionaries: Record<Locale, Dictionary> = { en, fr };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** The locale to link to from the language switch: the other one. */
export function otherLocale(locale: Locale): Locale {
  return locale === "en" ? "fr" : "en";
}

/** Picks a locale from an Accept-Language header, falling back to the default. */
export function pickLocale(acceptLanguage: string | null): Locale {
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part) => part.split(";")[0]?.trim().slice(0, 2).toLowerCase() ?? "");
  return wanted.find(isLocale) ?? defaultLocale;
}
