import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { samePdf } from "./same-pdf";

export const PUBLISH_BRANCH = "chore/resume-pdfs";
const TITLE = "chore(cv): update the resume pdfs";

export interface PublishOptions {
  /** A full clone of the portfolio repository. */
  portfolioDir: string;
  repository: string;
  baseBranch: string;
  pdfFolder: string;
  /** Paths of the freshly built PDFs. */
  pdfs: string[];
  /** Where these PDFs come from, for the pull request. */
  source: string;
  /** Runs the GitHub command line and returns what it prints. */
  gh: (args: string[]) => string;
}

export type Published = "unchanged" | "opened" | "updated" | "closed";

/**
 * Keeps at most one pull request in the portfolio, on one branch, and only when the PDFs
 * differ from what is published or already proposed. It never rewrites history.
 */
export function publishPdfs(options: PublishOptions): Published {
  const { portfolioDir, repository, baseBranch, pdfFolder, pdfs, source, gh } = options;

  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: portfolioDir, stdio: ["ignore", "pipe", "pipe"] });

  const matches = (ref: string) =>
    pdfs.every((pdf) => {
      const path = `${pdfFolder}/${basename(pdf)}`;
      if (git("ls-tree", ref, "--", path).length === 0) return false;
      return samePdf(readFileSync(pdf), git("show", `${ref}:${path}`));
    });

  git("fetch", "origin");
  const base = `origin/${baseBranch}`;
  const remoteBranch = `origin/${PUBLISH_BRANCH}`;
  const open = gh([
    ...["pr", "list", "--repo", repository, "--head", PUBLISH_BRANCH, "--base", baseBranch],
    ...["--state", "open", "--json", "number", "--jq", ".[0].number // empty"],
  ]).trim();

  if (matches(open ? remoteBranch : base)) return "unchanged";

  git("config", "user.name", "github-actions[bot]");
  git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com");

  // A branch left by an earlier pull request is brought up to date by a merge, not reset.
  if (git("ls-remote", "--heads", "origin", PUBLISH_BRANCH).length > 0) {
    git("switch", "--force-create", PUBLISH_BRANCH, remoteBranch);
    git("merge", "--no-edit", "--strategy-option", "theirs", base);
  } else {
    git("switch", "--force-create", PUBLISH_BRANCH, base);
  }

  mkdirSync(join(portfolioDir, pdfFolder), { recursive: true });
  for (const pdf of pdfs) copyFileSync(pdf, join(portfolioDir, pdfFolder, basename(pdf)));
  git("add", "--", pdfFolder);
  if (git("status", "--porcelain", "--", pdfFolder).length > 0) git("commit", "-m", TITLE);
  git("push", "origin", PUBLISH_BRANCH);

  const body = `Resume PDFs regenerated from the source repository: ${source}\n\nCheck both languages before merging.`;
  if (!open) {
    gh([
      ...["pr", "create", "--repo", repository, "--base", baseBranch],
      ...["--head", PUBLISH_BRANCH, "--title", TITLE, "--body", body],
    ]);
    return "opened";
  }
  if (matches(base)) {
    const comment = "The resume is back to what is published: nothing left to merge.";
    gh(["pr", "close", open, "--repo", repository, "--comment", comment]);
    return "closed";
  }
  gh(["pr", "comment", open, "--repo", repository, "--body", body]);
  return "updated";
}
