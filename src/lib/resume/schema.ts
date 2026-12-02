import { z } from "zod";

const text = z.string().trim().min(1);
const httpsUrl = z.url().refine((value) => value.startsWith("https://"), {
  message: "Must be an https URL",
});

// Every object is strict: an unknown or misspelled field is an error, not silently ignored.
// There is no phone field on purpose, so a phone number cannot be committed by accident.
const link = z.strictObject({ label: text, url: httpsUrl });

const basics = z.strictObject({
  name: text,
  role: text,
  email: z.email(),
  location: text,
  links: z.array(link).min(1),
});

const skill = z.strictObject({ category: text, items: text });

const job = z.strictObject({
  title: text,
  org: text,
  period: text,
  bullets: z.array(text).min(1),
  stack: text,
});

const project = z.strictObject({
  title: text,
  tag: text,
  period: text,
  text,
  stack: text,
});

const entry = z.strictObject({
  title: text,
  org: text,
  period: text,
  note: text.optional(),
});

export const resumeSchema = z.strictObject({
  lang: z.enum(["fr", "en"]),
  basics,
  summary: text,
  skills: z.array(skill).min(1),
  experience: z.array(job).min(1),
  projects: z.array(project).min(1),
  education: z.array(entry).min(1),
  training: z.array(entry),
  languages: text,
});

export type Resume = z.infer<typeof resumeSchema>;
export type ResumeLang = Resume["lang"];
