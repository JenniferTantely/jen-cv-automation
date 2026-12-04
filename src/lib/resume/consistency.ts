import type { Resume } from "./schema";

/** What must be identical in both languages: facts, not wording. */
export function resumeFacts(resume: Resume) {
  return {
    name: resume.basics.name,
    email: resume.basics.email,
    links: resume.basics.links.map((link) => link.url),
    skills: resume.skills.length,
    experience: resume.experience.map((job) => ({
      org: job.org,
      bullets: job.bullets.length,
      stack: job.stack,
    })),
    projects: resume.projects.map((project) => ({ title: project.title, stack: project.stack })),
    education: resume.education.map((entry) => ({ org: entry.org, hasNote: Boolean(entry.note) })),
    training: resume.training.map((entry) => ({ org: entry.org })),
  };
}
