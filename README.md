# machadolucas.github.io

Lucas Machado's personal website — live at **[www.machadolucas.me](https://www.machadolucas.me)**.

It's a [Next.js](https://nextjs.org) app exported to **static HTML** and served from
GitHub Pages. The site has two faces:

- **`/` — a Windows 95 desktop.** A nostalgic desktop shell (built with
  [`@react95/core`](https://github.com/React95/React95)) with draggable windows, desktop
  icons, an Explorer, and a starfield screensaver.
- **`/responsive` — a modern responsive mirror.** The same content (about, professional
  background, projects, home automation, contact) in a clean, mobile-friendly layout.

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router), output `export` (fully static) |
| UI | React 19, `@react95/core` + `@react95/icons` |
| Styling | Tailwind CSS v4 (via `@tailwindcss/postcss`) |
| Language | TypeScript (strict), path alias `@/* → ./src/*` |
| Content | Markdown → JSON build step (`gray-matter` + `marked`) |
| Package manager | pnpm |
| Hosting | GitHub Pages (custom domain `www.machadolucas.me`) |

## Getting started

Prerequisites: **Node 24+** and **pnpm 10+** (CI uses Node 24 / pnpm 11).

```bash
pnpm install
pnpm dev      # http://localhost:3666
```

`pnpm dev` runs `next dev -p 3666` and is preceded by a `predev` step that regenerates the
content JSON (see below).

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Regenerate content, then start the dev server on port **3666** |
| `pnpm build` | Regenerate content, then `next build` → static export into `out/` |
| `pnpm lint` | Run ESLint (Next.js core-web-vitals + TypeScript flat config) |
| `pnpm start` | Serve a production build (rarely needed for static export) |

`predev` / `prebuild` automatically run `node scripts/generate-projects.cjs` first.

## Project structure

```
content/                     Markdown source for projects & home-automation entries
  projects/*.md
  home-automation/*.md
scripts/
  generate-projects.cjs      Builds content/*.md → src/generated/*.json
src/
  app/                       App Router
    page.tsx                 The Windows 95 desktop ("/")
    responsive/              The responsive site ("/responsive/...")
  components/
    desktop/                 Desktop icons
    windows/                 Window/modal content (About, Projects, Explorer, …)
    screensaver/             Starfield screensaver
    layout/                  Footer, shared layout pieces
  data/                      Hand-authored content (about, professional, contact)
  generated/                 AUTO-GENERATED JSON — do not edit by hand
  hooks/  icons/  types/
public/                      Static assets (images, CNAME)
.claude/skills/              Claude Code skills (/create-post, /upgrade-dependencies)
.github/workflows/pages.yml  Build & deploy to GitHub Pages
```

## Authoring content

Projects and home-automation entries are **Markdown files** in `content/`. They are compiled
to `src/generated/*.json` by `scripts/generate-projects.cjs`, which the `predev`/`prebuild`
hooks run automatically — so just add a file and run `pnpm dev`. Adding an entry touches
**exactly one file**; routes, the Explorer folder and the listing pages all derive from the
manifest.

Only `title` is required. `summary` is optional but worth always writing — it is both the card
blurb and the `<meta name="description">` of the detail page, with no fallback. `slug` defaults
to the filename minus `.md` (lower-cased, with anything outside `[a-z0-9-_]` replaced by `-`)
and **is the public URL**. `tags` must be a YAML **list** — a scalar is silently dropped.
`fileName` is Windows-95 chrome: the detail modal shows `C:\Desktop\<Collection>\<fileName>`.

The two collections follow **different** conventions.

**A project** — `content/projects/NN-shortname.md`. The zero-padded prefix sets the order, so
projects carry no `date`:

```markdown
---
title: "Diagnosys"                # required
summary: "One-line description."  # also the page's meta description
slug: "diagnosys"                 # set explicitly, so the NN- prefix stays out of the URL
tags:
  - Healthcare
  - Web
---

Markdown body, opening straight into prose. Links written as [text](url) automatically get
target="_blank" rel="noreferrer noopener" — raw <a> HTML does not.

![Diagnosys](/projects/diagnosys.jpg)
```

**A home-automation entry** — `content/home-automation/descriptive-name.md`. The filename is the
slug; these are long-form and always dated:

```markdown
---
title: "Water Meter OCR"
summary: "One-line description."
date: 2025-11-02
tags:
  - ESP32
  - OCR
fileName: "Water Meter OCR.md"    # shown in the Windows 95 Location bar
---

# **Bold H1 opening**

Long-form body with headings and fenced code blocks. Raw HTML passes through, so
<img width="520"> works for sizing an image.
```

Images referenced from Markdown live under `public/` (e.g. `public/projects/diagnosys.jpg`) and
are referenced root-absolute. Nothing validates the path at build time, so a typo is a green
build and a runtime 404.

`date` is rendered on cards and detail pages, and the Windows 95 Explorer sorts by it (newest
first, undated last) — but the responsive index pages keep filename order. So keep a collection
either all-dated or all-undated, or the two surfaces will disagree.

A `links:` array appears in the git history of some project files but is **not supported** — the
generator ignores it and nothing renders it. Put links in the body.

> **Do not edit `src/generated/*.json` directly** — it is overwritten on every dev/build.
> Other site copy (bio, experience, contact) is hand-authored in `src/data/*.ts`.
> Adding or editing an entry has a dedicated workflow: run the **`/create-post`** skill.

## Deployment

Pushing to **`master`** triggers `.github/workflows/pages.yml`, which builds the static export
and publishes `out/` to GitHub Pages. The workflow adds `.nojekyll` and copies
`public/CNAME` so the custom domain keeps working. There is no manual deploy step.

## Notes for contributors & AI agents

- Because of `output: 'export'`, there is **no server runtime** — no API routes, no SSR, no
  middleware. `next/image` runs with `images.unoptimized`. Keep everything build-time-static.
- See [`CLAUDE.md`](CLAUDE.md) for repository conventions and gotchas.
- Adding or editing a Markdown content entry has a dedicated workflow: run the
  **`/create-post`** skill. It also ships a read-only `validate-content.sh` that checks
  frontmatter, duplicate slugs and missing images — things `pnpm build` does not catch.
- Dependency upgrades have a dedicated workflow: run the **`/upgrade-dependencies`** skill.
