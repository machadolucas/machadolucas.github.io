---
name: create-post
description: >
  Author or edit Markdown project and home automation entries for machadolucas.github.io.
  Use when adding a portfolio project, documenting a home automation project, or updating an
  existing entry. Covers frontmatter, public slugs, ordering across both site surfaces, and
  content validation.
---

# Create a post

Use [AGENTS.md](../../../AGENTS.md) for repository and publishing conventions. Read the closest
examples in the target collection and use the facts and public sources provided or verified
for the project. Ask about material gaps in the project details.

| Collection | Filename in `content/` | Entry conventions |
|---|---|---|
| Projects | `projects/NN-shortname.md` | Use the next zero-padded number and set an explicit slug. Omit the date by convention. Open with a paragraph about the project. |
| Home automation | `home-automation/descriptive-name.md` | Let the filename supply the slug. Add a `date` in `YYYY-MM-DD` format and a display `fileName` such as `"Water Meter OCR.md"`. Use headings and fenced code blocks as useful. |

Use a quoted title and summary and a YAML list of tags. The title is required, and the summary
provides both the card copy and responsive page description. The detail modal uses `fileName`
in its location bar and defaults to `<title>.md`.

The generator reads top-level lowercase `.md` files. It trims and lowercases the slug,
replacing characters outside `[a-z0-9-_]` with hyphens. A missing or null slug uses the filename.
The generator rejects other non-string or blank slugs and normalized duplicates within each
collection. Preserve existing slugs to preserve public URLs.

Projects and home automation each have a responsive index and detail pages. These indexes
use filename order. Explorer shows dated entries newest first and orders ties and undated
entries by title. Project numbering controls the responsive order.

Use Markdown body links. They open in a new tab, and raw HTML links use any attributes the
author supplies. Keep any raw HTML trusted because it passes through to both surfaces.
For local images, use root-absolute paths such as `/projects/example.jpg` under `public/`,
and use an asset that exists. Put editorial links in the body.

## Verify the entry

1. Edit or create the Markdown file. Add any supplied local asset under `public/`.
2. Run `.claude/skills/create-post/validate-content.sh` from the repository root. Fix errors
   and check whether any warnings are intentional.
3. Run `pnpm build`. It regenerates the JSON manifests from source.
4. Inspect the new or updated item in the appropriate manifest. For example, set
   `collection` to `projects` or `homeAutomation`:

   ```bash
   node -e 'const [collection, slug] = process.argv.slice(1); console.log(require("./src/generated/" + collection + ".json")[collection].find(entry => entry.slug === slug))' projects replace-with-slug
   ```

5. Preview the Explorer folder and detail window, then the responsive index and detail page.
   Summarize the source changes, stable public URL, and checks performed.

Regenerate the tracked manifests through the build or the generator script. Existing routes,
Explorer presentation, and listing pages consume the manifests automatically.
