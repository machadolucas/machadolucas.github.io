---
name: create-post
description: >
  Author or edit a Markdown content entry ("post") for the machadolucas.github.io site — the
  `content/projects/` and `content/home-automation/` collections that
  `scripts/generate-projects.cjs` compiles into `src/generated/*.json` for both the
  Windows-95 desktop and the `/responsive` mirror. Use it for requests like "add a project
  about X", "write up my new home automation thing", or "update the Sampolio entry". Carries
  the per-collection frontmatter contract (projects: `NN-` filename prefix, explicit `slug`,
  no `date`; home automation: descriptive filename, `date` plus a pretty `fileName`), the
  slug, image and body conventions, the cross-surface ordering caveat, and the failure modes
  the generator reports badly or not at all. Verifies with a read-only validator, `pnpm build`,
  and the generated JSON. Never hand-edits `src/generated/*.json`, never touches route, data,
  or navigation files, and never commits, pushes, or deploys.
disable-model-invocation: false
user-invocable: true
---

# Create Post

You author and edit Markdown content entries for the **machadolucas.github.io** site. Two
facts reframe the whole task:

- **Adding an entry touches exactly one file** — the new `.md`. There is no index, nav list,
  icon map, route, sitemap or count constant to update. If you find yourself editing anything
  under `src/`, you have misread the pipeline.
- **One file renders on two surfaces** — the Win95 Explorer folder + detail modal at `/`, and
  `/responsive/<section>` + `/responsive/<section>/<slug>`. Every frontmatter choice shows up
  twice, and the two surfaces do **not** agree about ordering.

Unlike the sibling `/upgrade-dependencies`, this skill **is** model-invocable: acting on a
convention you didn't know about is the expensive mistake here, not running the skill.

> Helper script (read-only validator): `.claude/skills/create-post/validate-content.sh`

## Non-negotiable rules

- **NEVER hand-edit `src/generated/projects.json` or `src/generated/homeAutomation.json`** —
  `predev`/`prebuild` overwrite them on every run, so your edit evaporates. They *are* tracked
  in git, so they will appear in the diff after a build; that is the generator's output, not
  your change.
- **NEVER edit route, data, navigation or type files to add an entry.** `src/data/*.ts`,
  `src/app/page.tsx`, `src/app/responsive/**`, `src/types/explorer.ts` and
  `src/components/windows/**` are all collection-generic — they read whatever the manifest
  contains. Touching them to publish a post means something has gone wrong.
- **NEVER add a `links:` key.** It is inert — see [Keys that do nothing](#keys-that-do-nothing).
- **NEVER invent facts about the user's own work.** These are first-person write-ups of Lucas's
  projects and home setup. If you don't know the hardware, stack, dates or outcome, **ask**. A
  plausible-sounding fabrication on a personal site is worse than a two-line entry.
- **NEVER commit, push, amend, reset or revert, and NEVER deploy.** **Pushing to `master`
  triggers the live GitHub Pages deploy** (`.github/workflows/pages.yml`) — that is the user's
  call. You write files and verify; the user commits.
- Stop and ask rather than guessing which collection something belongs in.

## Pick the collection

| Collection | Content dir | Manifest | Win95 | Responsive | Use it for |
|---|---|---|---|---|---|
| **Projects** | `content/projects/` | `src/generated/projects.json` (key `projects`) | "Projects" folder icon | `/responsive/projects/<slug>` | Software Lucas built or delivered — apps, platforms, client work, toys. Portfolio pieces. |
| **Home Automation** | `content/home-automation/` | `src/generated/homeAutomation.json` (key `homeAutomation`) | "Home Automation" folder icon | `/responsive/home-automation/<slug>` | Write-ups about the smart home / self-hosted infrastructure — sensors, ESP32 builds, Home Assistant, network scripts. Long-form and technical. |

A **third collection is a code change**, not a content change: the `COLLECTIONS` array in
`scripts/generate-projects.cjs`, a new `src/data/*.ts`, a window component, the
`explorerCollections` map + desktop icon + `responsiveBasePath` ternary in `src/app/page.tsx`,
two new `src/app/responsive/**` route files, and the `sections` array in
`src/app/responsive/page.tsx`. That is out of scope for this skill — **stop and ask**.

## Frontmatter contract

What `scripts/generate-projects.cjs` actually does with each key, and the trap attached to it:

| Key | Required | What the generator does | Watch out |
|---|---|---|---|
| `title` | **Yes** | `String(...)`. Also the default `fileName` (`` `${title}.md` ``). | Missing → the **build throws and names the file**. This is the only error that identifies its source file. |
| `summary` | No — but always write one | `String(...)`, else `""`. | Doubles as the `<meta name="description">` of the responsive detail page **and** the card blurb. **No fallback** — omit it and you ship an empty description and an empty `<p>`. |
| `slug` | No | `(slug ?? filename minus .md).trim()`, then `.replace(/[^a-z0-9-_]/gi, "-").toLowerCase()`. | It **is the public URL**. Duplicates are **silently shadowed** — `getProjectBySlug` returns the first match and `generateStaticParams` emits a dupe. Changing it on an existing entry breaks a live URL. |
| `date` | Per collection — see below | `new Date(x).toISOString()`, else `null`. | Write a bare `YYYY-MM-DD`. An unparseable value throws `RangeError: Invalid time value` **without naming the file** — run the validator to find it. |
| `tags` | No | Kept only if `Array.isArray`, each mapped through `String`. | A scalar (`tags: Web`) is **silently dropped** to `[]`. Always a YAML list. |
| `fileName` | No — but set it for Home Automation | `String(...)`, else `` `${title}.md` ``. | Display-only Win95 chrome: the detail modal's Location bar renders `C:\Desktop\<Collection>\<fileName>` and the status bar repeats it. Undocumented outside this skill; it does work. |

Every entry ends up with all eight keys — `slug`, `title`, `summary`, `date`, `tags`,
`fileName`, `contentHtml`, `sourceFile` — so there is no such thing as a partially-shaped entry.

### Keys that do nothing

`links:` (a list of `{label, href}`) used to appear in most project files. **The generator never
reads it and nothing in `src/` consumes it** — it rendered nowhere, ever. The stale blocks have
been removed from `content/`. Do not reintroduce it: **put the link in the body prose**, which
is what every one of those files already did.

## Per-collection conventions — they differ

This table is the reason this skill exists. The two collections are not interchangeable.

| | `content/projects/` | `content/home-automation/` |
|---|---|---|
| Filename | `NN-shortname.md`, **zero-padded** (`01-`…`09-`; next is `10-`) | `descriptive-kebab-name.md`, no prefix |
| `slug` | **Explicit** — otherwise the URL inherits the prefix (`/responsive/projects/10-thing`) | **Omitted** — the filename already is the slug |
| `date` | **Omitted** — no project carries one | **Always set**, bare `YYYY-MM-DD` |
| `fileName` | Omitted (generator default `` `${title}.md` ``) | **Explicit pretty name**, e.g. `"Water Meter OCR.md"` |
| Body opens with | A prose paragraph, usually a titled Markdown link to the project | `# **Bold H1**` |
| Body ends with | `![Title](/projects/<name>.jpg)` — conventional, not mandatory (`09-sampolio.md` has none) | Prose, usually a bold link to the repo |
| Length / tone | Short: 1–5 paragraphs | Long-form and technical: headings, fenced code, diagrams |
| Ordering driver | The filename prefix | `date` on Win95, filename on responsive |

## Filenames, slugs and ordering

Discovery is `readdirSync` over the collection dir, **top-level only**, filtered on a
**case-sensitive** `.md`, then a plain `Array.prototype.sort()` on the filename. Three
consequences:

- **Zero-pad the prefix.** `10-` sorts after `09-` correctly (both compare `'0'` vs `'1'` at
  index 0), but an unpadded `1-foo.md` lands *after* `09-`. The padding is load-bearing.
- A file in a **subdirectory** is silently ignored. So is `Foo.MD` or `foo.markdown`.
- New projects go at the end of the numbering — read the directory first to find the next free
  prefix.

**Ordering is not consistent between the two surfaces.** `ExplorerWindow.tsx` re-sorts by
`date` descending (dated entries first; ties and undated entries alphabetically by `title`),
while the responsive index pages don't sort at all and render generator/filename order. So
**adding a `date` to a single project would jump it to the front of the Win95 folder while
leaving it in place on `/responsive/projects`.** Keep a collection **all-dated or all-undated**
— today projects are all-undated and home automation is all-dated. If the user wants a project
dated, tell them it means dating all of them (or accepting the divergence knowingly).

## Body conventions

The body is `marked.parse(content, { async: false })` with **no sanitisation**, so raw HTML
passes straight through. That is a used, supported escape hatch — `water-meter-ocr.md` centres
an image with `<p align="center">`.

- **Prefer `[text](url)` over a raw `<a>`.** A custom renderer adds
  `target="_blank" rel="noreferrer noopener"` to **markdown-syntax links only**; hand-written
  `<a>` HTML bypasses it entirely and opens in the same tab.
- Home-automation bodies open with `# **Bold H1**`, which means the responsive detail page shows
  two headings — the route already renders `<h1>{title}</h1>` before `contentHtml`. That is the
  existing house style; **match it in a new HA file rather than "fixing" it**.
- `##`/`###` and fenced code blocks are styled by `.browser-markdown` (Win95) and
  `.modern-markdown` (responsive) in `src/app/globals.css`. Tag your fences (` ```bash `,
  ` ```ini `, ` ```yaml `) — existing posts do.
- Don't restate the `title` as an H1 in a *project* body; those open straight into prose.

## Images

- Local assets live under `public/` and are referenced **root-absolute**:
  `![Title](/projects/<name>.jpg)`. `public/` is the web root.
- **Name new files after the slug.** Some existing pairs disagree (`linescroller.jpg` vs slug
  `line-scroller`) — don't copy that.
- **Nothing validates the path at build time.** A typo is a green build and a silent runtime
  404. The validator catches it; the build will not.
- Wide images are contained: `.browser-markdown :where(img)` and `.modern-markdown img` set
  `max-width: 100%; height: auto;` in `globals.css`. An inline `width="520"` still works as the
  intended size — it just can't overflow a narrow window any more.
- Some HA posts hotlink GitHub raw URLs instead of committing an asset. Acceptable, but prefer
  a committed file for anything permanent.
- **If the user didn't supply an image, ship without one** and note it as a follow-up. Never
  invent a path to a file that doesn't exist.

## Workflow — three stages

### Stage A — decide and gather (read-only)

1. **Establish the facts.** Confirm with the user anything you don't know: what it does, the
   stack, links, dates, whether there's a screenshot. Do not fill gaps with plausible detail.
2. **Pick the collection** from the table above. If it fits neither, stop and ask.
3. **Read two sibling files in the target collection** as the live template — the conventions
   are enforced by imitation, not by code:
   ```bash
   ls content/projects content/home-automation
   ```
   e.g. `content/projects/01-diagnosys.md` + `content/projects/09-sampolio.md` (short vs long),
   or `content/home-automation/water-meter-ocr.md`.
4. **Choose the filename and slug, and check for collisions** (a duplicate slug fails silently):
   ```bash
   grep -rn "^slug:" content/
   ```

### Stage B — write exactly one file

5. **Write the frontmatter** per the contract table *and* the correct per-collection column.
   Quote `title`/`summary`/`slug`; `tags` as a YAML list.
6. **Write the body** in the collection's shape (see Body conventions).
7. **Add the image** to `public/projects/` **only if the user supplied one** — the single case
   where a second file is in scope.

### Stage C — verify

8. **Run the validator** — it catches what the build cannot:
   ```bash
   .claude/skills/create-post/validate-content.sh
   ```
9. **Build.** There is no test suite; this is the only real gate:
   ```bash
   pnpm build
   ```
10. **Inspect the generated entry** — confirms the slug, date, tags and `fileName` the generator
    actually derived, and that links carry `target="_blank"`:
    ```bash
    node -e "const m=require('./src/generated/projects.json');console.log(JSON.stringify(m.projects.find(p=>p.slug==='<slug>'),null,2))"
    ```
11. **Preview both surfaces** (recommended for anything with an image or a long body) — start the
    `machadolucas-dev` config from `.claude/launch.json` (port 3666), then check `/` (open the
    folder window, double-click the new icon) **and** `/responsive/<section>/<slug>`.
12. **Report** using the template below and **stop**. Do not commit.

## Failure modes and what they look like

| Symptom | Cause | Fix |
|---|---|---|
| Build fails naming a file, "missing a required frontmatter field: title" | No `title` | Add it. The only self-identifying error. |
| Build fails `RangeError: Invalid time value`, **no filename** | Unparseable `date` | Run the validator — it names the file. Use bare `YYYY-MM-DD`. |
| Entry never appears, build green | File in a subdirectory, or named `.MD`/`.markdown` | Move it to the collection's top level, rename to lowercase `.md`. |
| Two entries, one page; or the wrong one opens | Duplicate `slug` after sanitising | Make slugs unique; the first wins silently. |
| Tags vanish | `tags:` written as a scalar | Make it a YAML list. |
| Empty `<meta name="description">` | No `summary` | Add one; there is no fallback. |
| Image 404s, build green | No matching file under `public/` | Fix the path or add the asset — the build never checks. |
| Entry jumps to the top of the Win95 folder but not the responsive list | You added a `date` to a previously undated collection | See the ordering caveat: all-dated or all-undated. |
| A link opens in the same tab | Raw `<a>` HTML instead of `[text](url)` | Use markdown link syntax. |

**There is no per-file error isolation** — one bad file fails the entire generator, and
therefore `pnpm dev` and `pnpm build`.

## Report template

```
## Content entry — machadolucas.github.io  (<date>)

New file: `content/<collection>/<filename>.md`   collection: **<Projects | Home Automation>**

| Field | Value |
|---|---|
| title | <Title> |
| slug | `<slug>` → `/responsive/<section>/<slug>` |
| date | <YYYY-MM-DD | — (projects carry no date by convention)> |
| tags | <a>, <b>, <c> |
| fileName | <"Pretty Name.md" | `<Title>.md` (generator default)> |
| image | `public/projects/<name>.jpg` ✅ | ❌ none supplied |

Verification: `validate-content.sh` ✅   `pnpm build` ✅   entry present in `src/generated/<manifest>.json` ✅
Surfaces checked: Win95 Explorer ✅   `/responsive/<section>` ✅   `/responsive/<section>/<slug>` ✅

### Where it lands in the ordering
- <e.g. last in both surfaces — prefix 10-, no date>

### Follow-ups
- <e.g. screenshot still missing>

Nothing was committed or pushed. `src/generated/*.json` changed because the build regenerated them.
```

## Reference: facts this skill relies on

- `scripts/generate-projects.cjs` (CommonJS, ~115 lines) is run by the **`predev` / `prebuild`**
  npm hooks — never invoke it as the way to "publish"; `pnpm dev` / `pnpm build` do it.
  Collections are **hardcoded** in its `COLLECTIONS` array.
- Discovery: top-level `readdirSync`, case-sensitive `.md` filter, plain filename `.sort()`.
- Frontmatter via `gray-matter`, body via `marked` (v18) with a custom link renderer; no
  sanitisation. Manifest shape: `{ generatedAt, count, [manifestKey]: items }`, each item
  carrying all eight keys.
- `generatedAt` is a fresh timestamp every run, so both JSON files show a diff after any build
  even with no content change. Expected; not your edit.
- `src/types/explorer.ts` (`ExplorerFile`) is **hand-maintained** and asserted onto the JSON
  import. Adding an entry never touches it; adding a *frontmatter field* would.
- Consumers, none of which need editing to publish: `src/data/{projects,homeAutomation}.ts` →
  `src/app/page.tsx`, `src/components/windows/{ExplorerWindow,ExplorerDetailModal}.tsx`, and
  four files under `src/app/responsive/**` (`generateStaticParams` + `dynamicParams = false`,
  so a new slug becomes a static route automatically).
- `ExplorerWindow.tsx` sorts date-desc; the responsive index pages do not sort.
- Next.js 16 **static export** (`output: 'export'`, `images.unoptimized`) — no server runtime,
  everything is baked at build time.
- No test suite. `pnpm build` is the correctness gate; `pnpm lint` should stay at 0 problems.
- Dev server: **port 3666** (`.claude/launch.json` → `machadolucas-dev`).
- Push to `master` **deploys**. Never commit or push unless the user explicitly asks.
