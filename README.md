<div align="center">

<img src="docs/assets/banner.svg" alt="Jen CV Automation" width="900" />

<br /><br />

**Made by someone who would rather automate a resume than copy-paste it.**

<br />

<img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-7c3aed?style=flat-square&labelColor=1e1733">
<img alt="Personal content: all rights reserved" src="https://img.shields.io/badge/content-all%20rights%20reserved-a78bfa?style=flat-square&labelColor=1e1733">
<img alt="Status: in progress" src="https://img.shields.io/badge/status-in%20progress-fbbf24?style=flat-square&labelColor=1e1733">

<br /><br />

# Write it once. Keep it current.

### No Word file. No copies to keep in sync. Just one source.

My resume as data, in French and English, turned into a web page and a PDF.

<br />

<a href="#roadmap">Roadmap</a> ·
<a href="#how-it-works">How it works</a> ·
<a href="https://portfolio-jennifer.vercel.app/">Portfolio</a>

</div>

---

> **Early stage.** The validated resume data, the PDF generation and the copy to my portfolio work.
> LLM-assisted updates are still to come.
> The features below describe what is planned.

<div align="center">

## What it will do

</div>

<img src="docs/assets/flow.svg" alt="Planned flow: resume data, validation, web page, PDF, portfolio" width="980" />

<br />

<table align="center">
  <tr>
    <td align="center" width="33%"><b>One source</b><br /><sub>The resume lives as structured data, versioned with git</sub></td>
    <td align="center" width="33%"><b>Checked content</b><br /><sub>A schema rejects a missing or unknown field before it ships</sub></td>
    <td align="center" width="33%"><b>Two languages</b><br /><sub>French and English, side by side</sub></td>
  </tr>
  <tr>
    <td align="center"><b>One-page PDF</b><br /><sub>Printed from a resume page that only lives on my machine</sub></td>
    <td align="center"><b>Portfolio sync</b><br /><sub>One command copies the PDFs into my portfolio</sub></td>
    <td align="center"><b>Assisted updates</b><br /><sub>Later: an LLM drafts a change, I review it before it goes live</sub></td>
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
- **Private by default**: the resume page is a behind-the-scenes tool, not a public site. It is not indexed, and the phone number never reaches it.

## How it works

```mermaid
flowchart LR
  Data["Resume data<br/>FR and EN"] --> Schema["Zod validation"]
  Schema --> Page["Next.js page"]
  Page -->|"printed by Playwright"| PDF["A4 PDF"]
  PDF --> Portfolio["Portfolio"]
  LLM["LLM (later)"] -.->|"pull request"| Review["My review"]
  Review -.-> Data
```

1. **Edit** the resume data.
2. **Validate** it against the schema.
3. **Build** the web page, then print it to PDF.
4. **Publish**, and the portfolio picks it up.

## Tech stack

Based on my own Next.js starter. Content validation and PDF generation are still to come.

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| Content | Data files in the repository, validated with Zod |
| PDF | Playwright |
| Quality | Biome, Vitest, Lefthook |
| Tooling | Bun |

No database and no sign-in for now: reviewing changes happens in pull requests.

## Updating the resume

The content lives in [`content/`](content), one file per language:

- [`content/resume.fr.yml`](content/resume.fr.yml)
- [`content/resume.en.yml`](content/resume.en.yml)

Edit both, then run `bun run test`, build the PDFs and commit the YAML here: it is the source of truth, and the portfolio only holds the result. A [Zod schema](src/lib/resume/schema.ts) rejects a missing, empty or unknown field, and a test checks that both languages tell the same facts: same employers, same projects, same stacks.

The phone number is never stored in the repository. It is read from `.env.local` and added only when the PDF is built.

## Building the PDFs

```sh
bunx playwright install chromium     # once
bun run build
bun run pdf                          # out/cv_jennifer_fr.pdf and out/cv_jennifer_en.pdf
bun run sync                         # copy both PDFs into ../portfolio-jennifer/public/docs
```

To put a phone number in the PDFs, copy [`.env.example`](.env.example) to `.env.local` and fill in `CV_PHONE`. Git ignores that file and Bun loads it by itself, so the number never reaches the repository or the web page. Without it the PDFs have no phone number, which is what the CI builds.

The pages are also visible at `/resume/en` and `/resume/fr` (`bun run dev`). While you edit, the dev page shows a red banner as soon as a resume goes past one A4 page, and the PDF build fails if it does. The CI builds the PDFs without a phone number and keeps them as an artifact.

`bun run sync` only copies files. It warns if `content/` has uncommitted changes, and reminds you to commit the new PDFs in the portfolio, which stays a manual step. The PDFs in the CI artifact have no phone number, so the ones for the portfolio are built locally.

## Updating the portfolio automatically

When a change to the resume is merged into `main`, the [Portfolio PDFs](.github/workflows/portfolio-pdfs.yml) workflow builds both PDFs with the phone number and opens a pull request in the portfolio. It never merges: you check `/cv` in both languages, then merge. You can also run it by hand from the Actions tab.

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
| 8 | LLM-assisted updates | Later |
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
| `bun run build` | Production build |
| `bun run lint` | Check lint and formatting with Biome |
| `bun run typecheck` | TypeScript |
| `bun run knip` | Find unused code and dependencies |
| `bun run test` | Unit tests (Vitest) |
| `bun run pdf` | Print the resume PDFs (after a build) |


## Credits

Designed and built by Jennifer Rafatro. The idea of a resume generated from data was inspired by
[Lissy93/cv](https://github.com/Lissy93/cv); no code is copied from it.

## License

The code is licensed under [AGPL-3.0-only](LICENSE).
My personal content (resume, photo, name, logo) is [not covered by it](CONTENT-LICENSE.md): all rights reserved.
