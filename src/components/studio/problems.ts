import type { ResumeLang } from "@/lib/resume/schema";

/** The refusals of the engine are written in English: these are their French versions. */
const french: [RegExp, string][] = [
  [
    /^Not in your sentence or resume, (\w+) \(fr\): (.+)$/,
    "Absent de votre phrase et de votre CV, champ $1 (français) : $2",
  ],
  [
    /^Not in your sentence or resume, (\w+) \(en\): (.+)$/,
    "Absent de votre phrase et de votre CV, champ $1 (anglais) : $2",
  ],
  [/^Already in your resume: (.+)$/, "Déjà dans votre CV : $1"],
  [/^Nothing would change$/, "Rien ne changerait"],
  [/^This text cannot be edited$/, "Ce texte ne peut pas être modifié"],
  [
    /^A text cannot be empty or take several lines$/,
    "Un texte ne peut pas être vide ni tenir sur plusieurs lignes",
  ],
  [
    /^A title cannot start with a preposition: (.+)$/,
    "Un titre ne peut pas commencer par « en » ou « de » : $1",
  ],
  [/^Removing was not asked$/, "Une suppression a été proposée sans que vous la demandiez"],
  [
    /^French and English would no longer tell the same facts$/,
    "Le français et l'anglais ne raconteraient plus les mêmes faits",
  ],
  [/^The answer is not JSON$/, "La réponse de l'IA est illisible"],
  [/^The same field is changed twice$/, "Le même champ est modifié deux fois"],
  [/^There is no (.+) in the (resume|file)$/, "$1 n'existe pas dans le CV"],
];

export function translateProblem(problem: string, locale: ResumeLang) {
  if (locale === "en") return problem;
  const found = french.find(([pattern]) => pattern.test(problem));
  // Anything else is a technical detail of a malformed answer.
  return found ? problem.replace(found[0], found[1]) : `Réponse mal formée : ${problem}`;
}
