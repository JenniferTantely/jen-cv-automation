import type { ResumeLang } from "./resume/schema";

export const pdfFileName = (pattern: string, lang: ResumeLang) => pattern.replace("{lang}", lang);
