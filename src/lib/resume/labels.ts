import type { ResumeLang } from "./schema";

export type ResumeLabels = {
  colon: string;
  summary: string;
  skills: string;
  experience: string;
  projects: string;
  education: string;
  training: string;
  languages: string;
};

// French typography puts a space before a colon.
export const resumeLabels: Record<ResumeLang, ResumeLabels> = {
  fr: {
    colon: " :",
    summary: "Profil",
    skills: "Compétences",
    experience: "Expérience",
    projects: "Projets",
    education: "Formation académique",
    training: "Formations complémentaires",
    languages: "Langues",
  },
  en: {
    colon: ":",
    summary: "Summary",
    skills: "Skills",
    experience: "Experience",
    projects: "Projects",
    education: "Academic education",
    training: "Additional training",
    languages: "Languages",
  },
};
