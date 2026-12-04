// @vitest-environment node
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isLoopbackHost, studioEnabled } from "./access";
import { createSession, type Pending } from "./session";

const ai = async () =>
  JSON.stringify({
    operations: [{ type: "text", field: "summary", fr: "Court.", en: "Short." }],
  });

describe("studio session", () => {
  let dir: string;
  let pending: Pending;
  const read = (name: string) => readFileSync(join(dir, name), "utf8");

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "studio-"));
    pending = new Map();
    for (const name of ["resume.fr.yml", "resume.en.yml"]) {
      copyFileSync(`content/sample/${name}`, join(dir, name));
    }
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  async function proposed() {
    const session = createSession(dir, pending);
    const proposal = await session.propose("Plus court.", ai);
    if (proposal.status !== "proposal") throw new Error(proposal.status);
    return { session, proposal };
  }

  it("writes nothing until the proposal is applied, and applies it once", async () => {
    const before = read("resume.fr.yml");
    const { session, proposal } = await proposed();
    expect(proposal.resumes.en.summary).toBe("Short.");
    expect(read("resume.fr.yml")).toBe(before);

    await expect(session.apply(proposal.id)).resolves.toBe("applied");
    expect(read("resume.fr.yml")).toContain("Court.");
    await expect(session.apply(proposal.id)).resolves.toBe("expired");
  });

  it("does not overwrite a file edited meanwhile", async () => {
    const { session, proposal } = await proposed();
    const edited = `${read("resume.en.yml")}# edited by hand\n`;
    writeFileSync(join(dir, "resume.en.yml"), edited);

    await expect(session.apply(proposal.id)).resolves.toBe("stale");
    expect(read("resume.en.yml")).toBe(edited);
  });

  it("only knows its own proposals, and only the latest ones", async () => {
    const { session, proposal } = await proposed();
    await expect(session.apply("made-up")).resolves.toBe("expired");
    for (let i = 0; i < 10; i += 1) await session.propose("Plus court.", ai);
    await expect(session.apply(proposal.id)).resolves.toBe("expired");
  });
});

describe("studio access", () => {
  it("exists only when asked for, never in production or on the showcase", () => {
    expect(studioEnabled({ STUDIO: "1", NODE_ENV: "development" })).toBe(true);
    expect(studioEnabled({ NODE_ENV: "development" })).toBe(false);
    expect(studioEnabled({ STUDIO: "1", NODE_ENV: "production" })).toBe(false);
    expect(studioEnabled({ STUDIO: "1", SHOWCASE: "1" })).toBe(false);
  });

  it.each([
    ["localhost:3000", true],
    ["127.0.0.1:3000", true],
    ["[::1]:3000", true],
    ["192.168.1.10:3000", false],
    ["localhost.attacker.example", false],
    [null, false],
  ])("accepts the host %s: %s", (host, accepted) => {
    expect(isLoopbackHost(host)).toBe(accepted);
  });
});
