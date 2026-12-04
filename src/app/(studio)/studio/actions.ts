"use server";

import { join } from "node:path";
import { headers } from "next/headers";
import { z } from "zod";
import { createAi } from "@/lib/metamorphosis/ai";
import { isLoopbackHost, studioEnabled } from "@/lib/studio/access";
import { type Applied, createSession, type Pending, type Proposal } from "@/lib/studio/session";

// Kept on the global object so that a hot reload does not lose the pending proposals.
const store = globalThis as typeof globalThis & { studioPending?: Pending };
store.studioPending ??= new Map();
const session = createSession(join(process.cwd(), "content"), store.studioPending);

async function assertAllowed() {
  if (!studioEnabled(process.env) || !isLoopbackHost((await headers()).get("host"))) {
    throw new Error("The studio is not available");
  }
}

const sentenceSchema = z.string().trim().min(1).max(2000);

export type ProposeResult = Proposal | { status: "error"; message: string };

export async function proposeAction(sentence: string): Promise<ProposeResult> {
  await assertAllowed();
  try {
    return await session.propose(sentenceSchema.parse(sentence), createAi(process.env));
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "Unknown error" };
  }
}

export async function applyAction(id: string): Promise<Applied> {
  await assertAllowed();
  return session.apply(z.uuid().parse(id));
}
