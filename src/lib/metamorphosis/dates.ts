/**
 * "Today" or "last month" are facts the person gave: the model does not know the calendar, so
 * the dates they stand for are written out, in both languages.
 */
export function relativeDates(sentence: string, now: Date): string[] {
  const text = sentence.toLowerCase().replace(/[’']/g, " ");
  const at = (years: number, months: number, days: number) =>
    new Date(
      now.getFullYear() + years,
      now.getMonth() + months,
      // The 1st for a month: January 31 minus one month must not land in January.
      months ? 1 : now.getDate() + days,
    );
  const written = (date: Date, parts: Intl.DateTimeFormatOptions) =>
    ["fr-FR", "en-GB"].map((locale) => date.toLocaleDateString(locale, parts)).join(" / ");

  const day = { day: "numeric", month: "long", year: "numeric" } as const;
  const month = { month: "long", year: "numeric" } as const;
  const year = { year: "numeric" } as const;
  const known: [RegExp, string, Date, Intl.DateTimeFormatOptions][] = [
    [/aujourd hui|\btoday\b/, "today", at(0, 0, 0), day],
    [/\bhier\b|\byesterday\b/, "yesterday", at(0, 0, -1), day],
    [/\bce mois\b|\bthis month\b/, "this month", at(0, 0, 0), month],
    [/\bmois dernier\b|\blast month\b/, "last month", at(0, -1, 0), month],
    [/\bcette ann[ée]e\b|\bthis year\b/, "this year", at(0, 0, 0), year],
    [/(ann[ée]e|\ban) derni[eè]re?\b|\blast year\b/, "last year", at(-1, 0, 0), year],
  ];

  return known.flatMap(([pattern, name, date, parts]) =>
    pattern.test(text) ? [`${name} = ${written(date, parts)}`] : [],
  );
}
