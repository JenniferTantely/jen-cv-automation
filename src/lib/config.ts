import { z } from "zod";

const text = z.string().trim().min(1);
const httpsUrl = z.url({ protocol: /^https$/ });

// These values end up in file paths and in the shell of a workflow: only plain characters.
const relativeFolder = text
  .regex(/^[\w.-]+(\/[\w.-]+)*$/, "Expected a folder such as public/docs")
  .refine((value) => !value.split("/").includes(".."), "Must stay inside the repository");

const schema = z.strictObject({
  author: z.strictObject({
    name: text,
    portfolioUrl: httpsUrl.optional(),
    githubUrl: httpsUrl.optional(),
    linkedinUrl: httpsUrl.optional(),
  }),
  repositoryUrl: httpsUrl,
  resume: z.strictObject({
    photo: text.startsWith("/").nullable(),
    accentColor: text.regex(/^#[0-9a-fA-F]{6}$/, "Expected a color such as #5b2d91"),
    pdfName: text.regex(
      /^[\w.-]*\{lang\}[\w.-]*\.pdf$/,
      "Expected a file name with {lang}, ending in .pdf",
    ),
  }),
  portfolio: z
    .strictObject({
      repository: text.regex(/^[\w.-]+\/[\w.-]+$/, "Expected owner/name"),
      branch: text.regex(/^[\w./-]+$/),
      pdfFolder: relativeFolder,
      localPath: text,
    })
    .nullable(),
});

export type Config = z.infer<typeof schema>;

/** Validates the configuration, so a typo fails the build with a readable message. */
export function defineConfig(config: z.input<typeof schema>): Config {
  const result = schema.safeParse(config);
  if (!result.success) throw new Error(`Invalid cv.config.ts:\n${z.prettifyError(result.error)}`);
  return result.data;
}
