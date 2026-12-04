// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PUBLISH_BRANCH, publishPdfs } from "./publish";
import { samePdf } from "./same-pdf";

const pdf = (content: string, minute = "00") =>
  Buffer.from(`%PDF /CreationDate (D:2026120410${minute}00+00'00') /ModDate (D:1) ${content}`);

describe("samePdf", () => {
  it("ignores the printing time", () => {
    expect(samePdf(pdf("resume", "01"), pdf("resume", "59"))).toBe(true);
  });

  it("sees any other difference", () => {
    expect(samePdf(pdf("resume"), pdf("resume with a new link"))).toBe(false);
  });
});

// Real git against a throwaway remote; only the GitHub command line is faked.
describe("publishPdfs", () => {
  let root: string;
  let openPr: string;
  let calls: string[];

  const git = (dir: string, ...args: string[]) =>
    execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
      cwd: join(root, dir),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "publish-"));
    openPr = "";
    calls = [];
    mkdirSync(join(root, "seed/docs"), { recursive: true });
    mkdirSync(join(root, "built"));
    execFileSync("git", ["init", "--quiet", "--bare", "-b", "main", join(root, "remote.git")]);
    git("seed", "init", "--quiet", "-b", "main");
    writeFileSync(join(root, "seed/docs/cv.pdf"), pdf("v1"));
    git("seed", "add", ".");
    git("seed", "commit", "--quiet", "-m", "seed");
    git("seed", "push", "--quiet", join(root, "remote.git"), "main");
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  /** One run of the workflow, from a fresh clone. */
  function publish(content: string, minute = "30") {
    rmSync(join(root, "portfolio"), { recursive: true, force: true });
    git(".", "clone", "--quiet", "remote.git", "portfolio");
    writeFileSync(join(root, "built/cv.pdf"), pdf(content, minute));
    return publishPdfs({
      portfolioDir: join(root, "portfolio"),
      repository: "someone/portfolio",
      baseBranch: "main",
      pdfFolder: "docs",
      pdfs: [join(root, "built/cv.pdf")],
      source: "commit",
      gh: (args) => {
        const action = args[1] ?? "";
        if (action === "list") return openPr;
        calls.push(action);
        openPr = action === "close" ? "" : "7";
        return "";
      },
    });
  }

  const proposed = () => git("remote.git", "show", `${PUBLISH_BRANCH}:docs/cv.pdf`);
  const commits = () => Number(git("remote.git", "rev-list", "--count", PUBLISH_BRANCH));

  it("does nothing when only the dates changed", () => {
    expect(publish("v1")).toBe("unchanged");
    expect(calls).toEqual([]);
  });

  it("opens one pull request, then updates it", () => {
    expect(publish("v2")).toBe("opened");
    expect(publish("v2", "45")).toBe("unchanged");
    expect(publish("v3")).toBe("updated");
    expect(calls).toEqual(["create", "comment"]);
    expect(proposed()).toContain("v3");
  });

  it("closes the pull request when the resume goes back to the published one", () => {
    publish("v2");
    expect(publish("v1")).toBe("closed");
  });

  it.each(["merged", "squashed", "closed"])("reuses the branch of a %s pull request", (end) => {
    publish("v2");
    openPr = "";
    if (end !== "closed") {
      git(".", "clone", "--quiet", "remote.git", "review");
      git(
        "review",
        "merge",
        "--quiet",
        end === "merged" ? "--no-ff" : "--squash",
        `origin/${PUBLISH_BRANCH}`,
      );
      if (end === "squashed") git("review", "commit", "--quiet", "-m", "squash");
      git("review", "push", "--quiet", "origin", "main");
    }
    const before = commits();

    expect(publish("v3")).toBe("opened");
    expect(proposed()).toContain("v3");
    expect(commits()).toBeGreaterThan(before);
  });
});
