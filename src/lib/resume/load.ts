import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { type Resume, type ResumeLang, resumeSchema } from "./schema";

const contentDir = join(process.cwd(), "content");

/** Parses and validates resume data. Throws a readable error listing every problem. */
export function parseResume(source: string, fileName: string): Resume {
  const result = resumeSchema.safeParse(parse(source));
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid resume in ${fileName}:\n${details}`);
  }
  return result.data;
}

export function loadResume(lang: ResumeLang): Resume {
  const fileName = `resume.${lang}.yml`;
  const resume = parseResume(readFileSync(join(contentDir, fileName), "utf8"), fileName);
  if (resume.lang !== lang) {
    throw new Error(`${fileName} declares lang "${resume.lang}" instead of "${lang}"`);
  }
  return resume;
}
