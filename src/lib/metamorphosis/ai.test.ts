// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createAi } from "./ai";

const env = { AI_BASE_URL: "https://provider.example/v1/", AI_API_KEY: "key", AI_MODEL: "model" };
const messages = [{ role: "user" as const, content: "hello" }];
const answer = () => Response.json({ choices: [{ message: { content: "{}" } }] });
const busy = (seconds: string) =>
  Response.json(
    { error: { message: "busy" } },
    { status: 503, headers: { "retry-after": seconds } },
  );

describe("createAi", () => {
  it("names the missing settings without showing any value", () => {
    expect(() => createAi({ AI_API_KEY: "secret" })).toThrow(/AI_BASE_URL, AI_MODEL/);
  });

  it("calls the provider with the key and returns the text", async () => {
    const send = vi.fn<typeof fetch>(async () => answer());
    await expect(createAi(env, send)(messages)).resolves.toBe("{}");
    expect(send.mock.calls[0]?.[0]).toBe("https://provider.example/v1/chat/completions");
  });

  it("waits once when the delay is short", async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValueOnce(busy("5")).mockResolvedValue(answer());
    const wait = vi.fn(async () => {});

    await expect(createAi(env, send, wait)(messages)).resolves.toBe("{}");
    expect(wait).toHaveBeenCalledWith(5000);
  });

  it("reports a long delay instead of waiting", async () => {
    const send = vi.fn<typeof fetch>(async () => busy("3600"));
    await expect(createAi(env, send)(messages)).rejects.toThrow("Retry in 3600 s");
    expect(send).toHaveBeenCalledTimes(1);
  });
});
