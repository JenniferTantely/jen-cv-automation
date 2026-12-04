# Making it yours

The code is under AGPL-3.0. The resume, photo, name, links and butterfly artwork of its
author are not: replace them all (see [CONTENT-LICENSE.md](../CONTENT-LICENSE.md)).

## Steps

1. Fork the repository, clone it and run `bun install`.
2. Edit [`cv.config.ts`](../cv.config.ts):

   | Setting | What it changes |
   |---|---|
   | `author` | Name and links in the footer of the site. Remove a link to hide it |
   | `repositoryUrl` | Address of your repository, used by the site |
   | `resume.photo` | A file under `public/`, or `null` for no photo |
   | `resume.accentColor` | Color of the resume |
   | `resume.pdfName` | Name of the PDFs; `{lang}` becomes `fr` or `en` |
   | `portfolio` | Repository that receives the PDFs, or `null` if you have none |

3. Write your resume in `content/resume.fr.yml` and `content/resume.en.yml`. The files in
   `content/sample/` show the format with a fictional person. Both languages are needed and
   must tell the same facts.
4. Replace the artwork: `public/assets/photo.png`, `src/app/icon.svg`, `src/app/favicon.ico`,
   `src/app/apple-icon.png`, `docs/assets/icon.svg` and the butterflies of the site
   (`src/components/showcase/butterfly.tsx`).
5. Rewrite `CONTENT-LICENSE.md` and `README.md` in your name.
6. Check: `bun run test`, `bun run build`, then `bunx playwright install chromium` once and
   `bun run pdf`. The PDFs are in `out/`.

## Optional

### Publishing to your portfolio

Set `portfolio` in `cv.config.ts`, then add two repository secrets (Settings, Secrets and
variables, Actions): `CV_PHONE`, and `PORTFOLIO_TOKEN`, a fine-grained token limited to your
portfolio repository with read and write access to Contents and Pull requests. Enable the
workflows in the Actions tab of your fork. Without the token, a fork publishes nothing.

### Assisted updates

Set `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL` in `.env.local` with your own provider. No key
comes with the repository. Use it from the command line, or in the page opened by
`bun run studio`.

### Showcase site

When you deploy the site, set `SHOWCASE=1` so that your real resume pages answer 404.

## Getting later improvements

```sh
git remote add upstream <address of the original repository>
git pull upstream main
```

Expect conflicts in `content/`, `cv.config.ts` and the artwork: keep your own version.
