import { z } from "zod";

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Answers the text of the model. */
export type Ai = (messages: Message[]) => Promise<string>;

export class AiError extends Error {
  override readonly name = "AiError";

  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

const settings = z.object({
  AI_BASE_URL: z.url(),
  AI_API_KEY: z.string().min(1),
  AI_MODEL: z.string().min(1),
});

const completion = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
});

const failure = z.object({ error: z.object({ message: z.string() }) });

/** A longer wait is reported instead: the person may prefer to come back later. */
const LONGEST_WAIT_SECONDS = 30;

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/** Any provider with an OpenAI-compatible chat completion API. */
export function createAi(
  env: Record<string, string | undefined>,
  send: typeof fetch = fetch,
  wait: (milliseconds: number) => Promise<void> = pause,
): Ai {
  const parsed = settings.safeParse(env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Missing or invalid ${names.join(", ")}: see .env.example`);
  }
  const { AI_BASE_URL, AI_API_KEY, AI_MODEL } = parsed.data;

  const request = (messages: Message[]) =>
    send(`${AI_BASE_URL.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${AI_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: AI_MODEL,
        messages,
        temperature: 0.2,
        max_tokens: 4000,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(90_000),
    });

  return async (messages) => {
    let response = await request(messages);
    const delay = Number(response.headers.get("retry-after") ?? Number.NaN);
    // Free plans have limits per minute: a short wait is usually enough.
    if ([429, 503].includes(response.status) && delay > 0 && delay <= LONGEST_WAIT_SECONDS) {
      await wait(delay * 1000);
      response = await request(messages);
    }
    const body: unknown = await response.json().catch(() => undefined);

    if (!response.ok) {
      const reason = failure.safeParse(body).data?.error.message ?? response.statusText;
      const retry = response.headers.get("retry-after");
      const later = retry ? ` Retry in ${retry} s.` : "";
      throw new AiError(
        `The AI provider answered ${response.status}: ${reason}${later}`,
        response.status,
      );
    }
    const answer = completion.safeParse(body).data?.choices[0]?.message.content;
    if (answer === undefined) throw new AiError("The AI provider sent an unreadable answer");
    return answer;
  };
}
