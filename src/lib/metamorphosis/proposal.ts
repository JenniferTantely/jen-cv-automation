import { z } from "zod";

// What the model is allowed to answer. Contact details, name and links are not editable, and
// an entry is only removed when the person asks for it.

const line = z
  .string()
  .trim()
  .min(1)
  .max(600)
  .refine((value) => !value.includes("\n"), "Must hold on one line");

const job = z.strictObject({
  title: line,
  org: line,
  period: line,
  bullets: z.array(line).min(1).max(6),
  stack: line,
});
const project = z.strictObject({
  title: line,
  tag: line,
  period: line,
  text: line,
  stack: line,
});
const entry = z.strictObject({ title: line, org: line, period: line, note: line.optional() });

const hasField = (value: object) => Object.keys(value).length > 0;
const index = z.int().min(0);

function add<S extends string, T extends z.ZodType>(section: S, shape: T) {
  return z.strictObject({
    type: z.literal("add"),
    section: z.literal(section),
    fr: shape,
    en: shape,
  });
}

function update<S extends string, T extends z.ZodObject>(section: S, shape: T) {
  const changes = z.strictObject(shape.partial().shape).refine(hasField, "No field to change");
  return z.strictObject({
    type: z.literal("update"),
    section: z.literal(section),
    index,
    fr: changes,
    en: changes,
  });
}

const operation = z.union([
  add("experience", job),
  add("projects", project),
  add("education", entry),
  add("training", entry),
  update("experience", job),
  update("projects", project),
  update("education", entry.omit({ note: true })),
  update("training", entry.omit({ note: true })),
  z.strictObject({
    type: z.literal("remove"),
    section: z.enum(["experience", "projects", "education", "training"]),
    index,
  }),
  z.strictObject({
    type: z.literal("skill"),
    index,
    fr: z.strictObject({ items: line }),
    en: z.strictObject({ items: line }),
  }),
  z.strictObject({
    type: z.literal("text"),
    field: z.enum(["role", "summary", "languages"]),
    fr: line,
    en: line,
  }),
]);

// Writing mistakes of the sentence. Optional: a model that finds none leaves it out.
const corrections = z
  .array(z.strictObject({ from: line, to: line }))
  .max(10)
  .optional();

// The details a question asks for, so that they can be filled in at once.
const field = z.strictObject({
  label: line,
  value: z.string().trim().max(200).optional(),
  example: z.string().trim().max(200).optional(),
});

export type Field = z.infer<typeof field>;

export const answerSchema = z.union([
  z.strictObject({ question: line, fields: z.array(field).max(6).optional(), corrections }),
  z.strictObject({ operations: z.array(operation).min(1).max(6), corrections }),
]);

export type Operation = z.infer<typeof operation>;
