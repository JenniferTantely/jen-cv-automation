/**
 * The studio writes files and spends the AI quota of its owner, and nobody signs in yet: it
 * only exists on the owner's computer. `bun run studio` sets STUDIO=1 and listens on the
 * loopback address only.
 */
export function studioEnabled(env: Record<string, string | undefined>) {
  return env.STUDIO === "1" && env.NODE_ENV !== "production" && env.SHOWCASE !== "1";
}

/** Refuses a request addressed to another name, as a DNS rebinding attack would be. */
export function isLoopbackHost(host: string | null) {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? "");
}
