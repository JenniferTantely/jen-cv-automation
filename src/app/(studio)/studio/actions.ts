"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createAi } from "@/lib/metamorphosis/ai";
import { resumeSchema } from "@/lib/resume/schema";
import { isLoopbackHost, studioEnabled } from "@/lib/studio/access";
import type { Answer, Summary, View } from "@/lib/studio/conversation";
import type { Editable } from "@/lib/studio/editable";
import { studio } from "@/lib/studio/server";

async function assertAllowed() {
  if (!studioEnabled(process.env) || !isLoopbackHost((await headers()).get("host"))) {
    throw new Error("The studio is not available");
  }
}

const idSchema = z.uuid();
const textSchema = z.string().trim().min(1).max(1500);
const answersSchema = z
  .array(
    z.object({
      label: z.string().trim().min(1).max(600),
      value: z.string().trim().min(1).max(200),
    }),
  )
  .max(6);

export async function sendAction(
  id: string | null,
  text: string,
  language: string,
  answers: Answer[] = [],
): Promise<View> {
  await assertAllowed();
  return studio.send(
    id === null ? null : idSchema.parse(id),
    textSchema.parse(text),
    () => createAi(process.env),
    resumeSchema.shape.lang.parse(language),
    answersSchema.parse(answers),
  );
}

export async function applyAction(id: string): Promise<View> {
  await assertAllowed();
  return studio.apply(idSchema.parse(id));
}

export async function undoAction(id: string): Promise<View> {
  await assertAllowed();
  return studio.undo(idSchema.parse(id));
}

const editsSchema = z
  .array(
    z.object({
      path: z.string().max(100),
      fr: z.string().max(600),
      en: z.string().max(600),
    }),
  )
  .max(60);

export async function editAction(id: string, edits: Editable[]) {
  await assertAllowed();
  return studio.edit(idSchema.parse(id), editsSchema.parse(edits));
}

export async function dropAction(id: string): Promise<View> {
  await assertAllowed();
  return studio.drop(idSchema.parse(id));
}

export async function openAction(id: string): Promise<View | null> {
  await assertAllowed();
  return studio.open(idSchema.parse(id));
}

export async function removeAction(id: string): Promise<void> {
  await assertAllowed();
  await studio.remove(idSchema.parse(id));
}

export async function listAction(): Promise<Summary[]> {
  await assertAllowed();
  return studio.list();
}
