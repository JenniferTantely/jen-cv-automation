<div align="center">

<img src="docs/assets/icon.svg" alt="jen-cv-automation" width="128" />

<br /><br />

**Made by someone who would rather automate a resume than copy-paste it.**

<br />

<img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-7c3aed?style=flat-square&labelColor=1e1733">
<img alt="Personal content: all rights reserved" src="https://img.shields.io/badge/content-all%20rights%20reserved-a78bfa?style=flat-square&labelColor=1e1733">
<img alt="Status: usable" src="https://img.shields.io/badge/status-usable-34d399?style=flat-square&labelColor=1e1733">

<br /><br />

# Write it once. Keep it current.

### No Word file. No copies to keep in sync. Just one source.

My resume as data, in French and English, turned into a web page and a PDF.

<br />

<a href="#roadmap">Roadmap</a> ·
<a href="#how-it-works">How it works</a> ·
<a href="#the-showcase-site">Showcase</a> ·
<a href="https://portfolio-jennifer.vercel.app/">Portfolio</a>

</div>

---

> **Usable.** The validated resume data, the PDFs, the pull request to my portfolio and the showcase site work.
> LLM-assisted updates work from the command line; their web studio and more languages are still to come.

<div align="center">

## What it does

</div>

<img src="docs/assets/flow.svg" alt="Flow: resume data, validation, web page, PDF, portfolio" width="980" />

<br />

<table align="center">
  <tr>
    <td align="center" width="33%"><b>One source</b><br /><sub>The resume lives as structured data, versioned with git</sub></td>
    <td align="center" width="33%"><b>Checked content</b><br /><sub>A schema rejects a missing or unknown field before it ships</sub></td>
    <td align="center" width="33%"><b>Two languages</b><br /><sub>French and English, side by side</sub></td>
  </tr>
  <tr>
    <td align="center"><b>One-page PDF</b><br /><sub>Printed from a resume page that only lives on my machine</sub></td>
    <td align="center"><b>Portfolio sync</b><br /><sub>A GitHub Action opens a pull request in my portfolio with the new PDFs</sub></td>
    <td align="center"><b>Assisted updates</b><br /><sub>One sentence becomes a checked change in both languages, which I review</sub></td>
  </tr>
</table>

<div align="center">

## Why not a Word document

</div>

<table align="center">
  <tr><th>A resume in a document</th><th>This project</th></tr>
  <tr><td>One file per language, drifting apart</td><td>Both languages validated by the same schema</td></tr>
  <tr><td>Layout breaks when the text changes</td><td>Content and layout are separate</td></tr>
  <tr><td>"final_v3_really_final.docx"</td><td>A readable git history</td></tr>
  <tr><td>Export and upload by hand</td><td>The PDF is built from the source</td></tr>
  <tr><td>The portfolio is updated later, or never</td><td>The portfolio follows</td></tr>
</table>

<div align="center">

## Made to feel good

</div>

- **Bilingual**: French and English.
- **My own look**: the same layout, violet and photo as the resume on my portfolio.
- **ATS friendly**: a single-column PDF with selectable text.
- **Private by default**: the real resume pages are a behind-the-scenes tool. They are not indexed, they answer 404 on the public site, and the phone number never reaches them. The public showcase only shows a fictional resume.

## How it works

```mermaid
flowchart LR
  Data["Resume data<br/>FR and EN"] --> Schema["Zod validation"]
  Schema --> Page["Next.js page"]
  Page -->|"printed by Playwright"| PDF["A4 PDF"]
  PDF -->|"GitHub Action"| Portfolio["Portfolio"]
  Sample["Fictional sample"] --> Showcase["Showcase site"]
  LLM["Metamorphosis (LLM)"] -.->|"checked proposal"| Review["My review"]
  Review -.-> Data
```

1. **Edit** the resume data.
2. **Validate** it against the schema.
3. **Build** the web page, then print it to PDF.
4. **Publish**: a GitHub Action opens a pull request in the portfolio, and I review it before it goes live.

## Tech stack

Based on my own Next.js starter.

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| Content | Data files in the repository, validated with Zod |
| Assisted updates | Any provider with an OpenAI-compatible API |
| PDF | Playwright |
| Quality | Biome, Vitest, Lefthook |
| Automation | GitHub Actions, Dependabot |
| Tooling | Bun |

No database and no sign-in for now: reviewing changes happens in pull requests.

## Updating the resume

The content lives in [`content/`](content), one file per language:

- [`content/resume.fr.yml`](content/resume.fr.yml)
- [`content/resume.en.yml`](content/resume.en.yml)

Edit both, then run `bun run test`, build the PDFs and commit the YAML here: it is the source of truth, and the portfolio only holds the result. A [Zod schema](src/lib/resume/schema.ts) rejects a missing, empty or unknown field, and a test checks that both languages tell the same facts: same employers, same projects, same stacks.

The phone number is never stored in the repository. It is read from `.env.local` and added only when the PDF is built.

## Assisted updates with Metamorphosis

Write what happened in one sentence, in French or English:

```sh
bun run metamorphosis "In December 2026 I took the Introduction to Kubernetes training at Contoso"
```

It proposes the change in both languages, shows each field before and after, and writes
[`content/`](content) only if you accept. It never commits. Add `--dry-run` to only look.

- **It asks instead of guessing**: if a date or another fact is missing, or your resume already
  says it, you get a question. An entry that already exists is never added twice.
- **Dates in words**: "today", "yesterday", "last month" or "this year" (or their French
  equivalents) are turned into dates before the model reads your sentence.
- **Writing mistakes**: those of your sentence are listed with their correction. A correction
  that would change a number or a word is dropped.
- **Fact guard**: every new number, month and name must come from your sentence or your resume,
  and a technology cannot slip from one job into another. This is plain code, not a second model.
  It cannot judge a claim written in ordinary words, so read the proposal.
- **Limited reach**: it cannot change your name or contact details, and removes an entry only
  when you ask.
- **Same facts in both languages**, validated by the same schema as the rest.

Set `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL` in `.env.local` (see [`.env.example`](.env.example)):
any provider with an OpenAI-compatible API will do. Your resume is sent to that provider, without
your email address, links or name. One page is still checked when the PDFs are built.

### The studio

```sh
bun run studio   # then open http://localhost:3000/studio
```

A chat on one side, the resume it is shaping on the other. Say what changed, fill in the
missing details in the form under a question (or drop the request), then adjust the same draft: "remove the Wally project" keeps what you
added before. The PDF is only printed once a proposal is ready, in both languages, before or
after the draft, with the changes highlighted, in the viewer of your browser so you can zoom.
Its pages are counted. You can rewrite the texts of the draft by hand, undo the last change, and nothing reaches [`content/`](content)
until you apply the draft.

Conversations are kept in `.studio/`, which git ignores, and can be deleted from the history. The preview needs the Chromium of
Playwright (`bunx playwright install chromium`). The studio listens on your computer only and
does not exist in a production build or on the showcase site.

## Making it yours

Fork it and use it for your own resume: your settings live in [`cv.config.ts`](cv.config.ts),
your resume in [`content/`](content). Follow the [forking guide](docs/forking.md).

## Building the PDFs

```sh
bunx playwright install chromium     # once
bun run build
bun run pdf                          # out/cv_jennifer_fr.pdf and out/cv_jennifer_en.pdf
bun run sync                         # copy both PDFs into ../portfolio-jennifer/public/docs
```

To put a phone number in the PDFs, copy [`.env.example`](.env.example) to `.env.local` and fill in `CV_PHONE`. Git ignores that file and Bun loads it by itself, so the number never reaches the repository or the web page. Without it the PDFs have no phone number, which is what the CI builds.

The pages are also visible at `/resume/en` and `/resume/fr` (`bun run dev`). While you edit, the dev page shows a red banner as soon as a resume goes past one A4 page, and the PDF build fails if it does.

The CI job "Build the PDFs" checks that the PDFs build, without a phone number, and keeps them as an artifact. The PDFs for the portfolio come from the [workflow below](#updating-the-portfolio-automatically), which has the phone number as a secret. You can also build them locally and run `bun run sync`: it only copies the files, warns if `content/` has uncommitted changes, and leaves the commit in the portfolio to you.

## Updating the portfolio automatically

When a change to the resume is merged into `main`, the [Portfolio PDFs](.github/workflows/portfolio-pdfs.yml) workflow builds both PDFs with the phone number and proposes them to the portfolio. It keeps a single pull request, on the `chore/resume-pdfs` branch: nothing happens when only the printing date differs, and a newer version updates the open pull request. It never merges: you check `/cv` in both languages, then merge. You can also run it by hand from the Actions tab.

It needs two repository secrets (Settings, Secrets and variables, Actions):

| Secret | Content |
|---|---|
| `CV_PHONE` | The phone number printed in the PDFs. The workflow stops if it is missing. |
| `PORTFOLIO_TOKEN` | A fine-grained token limited to the portfolio repository, with read and write access to Contents and Pull requests. It expires, so renew it. |

These PDFs are never uploaded as an artifact, because artifacts of a public repository can be downloaded. `bun run sync` stays available to do the same thing locally.

## The showcase site

The home page is a small showcase of the project, in French and English (`/` sends you to the language of your browser). Its demo uses a fictional resume from [`content/sample/`](content/sample), rendered by the real resume component, so no real data is ever shown.

On the public deployment, set `SHOWCASE=1`: the real resume pages (`/resume/fr`, `/resume/en`) then answer 404. They stay available locally and in the CI, where the PDFs are built from them. The site is dark and built with plain CSS, with no animation library; every animation stops when the browser asks for reduced motion.

## Roadmap

| Step | Content | Status |
|---|---|---|
| 1 | License | Done |
| 2 | README | Done |
| 3 | Project scaffold | Done |
| 4 | Resume data and schema | Done |
| 5 | Resume page and PDF | Done |
| 6 | Showcase site | Done: the resume pages stay a tool, the site is a separate showcase |
| 7 | Portfolio sync, by script and by GitHub Action | Done |
| 8 | LLM-assisted updates | Engine, command line and local studio done; online use and pull request next |
| 9 | More languages for one resume, beyond French and English | Later |

## Getting started

Prerequisites: Node.js 24 and Bun.

```sh
bun install      # also installs the git hooks
bun run dev      # http://localhost:3000
```

| Command | What it does |
|---|---|
| `bun run dev` | Start the development server |
| `bun run studio` | Open the Metamorphosis studio, on this computer only |
| `bun run build` | Production build |
| `bun run lint` | Check lint and formatting with Biome |
| `bun run typecheck` | TypeScript |
| `bun run knip` | Find unused code and dependencies |
| `bun run test` | Unit tests (Vitest) |
| `bun run pdf` | Print the resume PDFs (after a build) |
| `bun run sync` | Copy the PDFs into the portfolio |
| `bun run metamorphosis "..."` | Propose a resume update from a sentence |


## Credits

Designed and built by Jennifer Rafatro.

## License

The code is licensed under [AGPL-3.0-only](LICENSE).
My personal content (resume, photo, name, logo) is [not covered by it](CONTENT-LICENSE.md): all rights reserved.
