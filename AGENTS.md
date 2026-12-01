# Repository guide

Lucas Machado’s personal site is a Next.js App Router static export on GitHub Pages at
`www.machadolucas.me`. The Windows 95 desktop is at `/`. The responsive routes live under
`/responsive` and share the site content.

## Development

Use the Node and pnpm versions pinned by the repository and Pages workflow. Install with
`pnpm install --frozen-lockfile`, and run `pnpm dev` for the development server on port 3666.
Run `pnpm test`, `pnpm lint`, and `pnpm build` before handing off changes. The build type-checks and exports
the full site to `out/`. Use `pnpm start` after building to preview the export.

Keep runtime data and interaction on the client. A dynamic content route must enumerate its
paths with `generateStaticParams`. Use the `@/*` alias for imports from `src/`. Tailwind is
configured in `src/app/globals.css` and `postcss.config.mjs`.

## Desktop

`src/app/page.tsx` owns window state. The shared window frame, Start menu, and taskbar
live in `src/components/desktop/`. App content lives in `src/components/windows/`. Test opening,
minimizing, restoring, closing, and switching windows when you change that state. Check dragging
and resizing with both mouse and touch when you change pointer handling.

Keep paused or minimized apps from performing background work. Preserve keyboard access and
check narrow viewports on both site surfaces when shared content or navigation changes. At
320px wide, open a folder and a long-titled article together in WebKit. Both Close buttons
must remain reachable as taskbar entries are added.

## Content

Write project or home automation entries under `content/`. Follow the examples in the target
collection and run `.claude/skills/create-post/validate-content.sh`. Keep published slugs stable
and use public, attributable sources for project details. The responsive indexes follow filename
order. Explorer sorts dated entries newest first and uses titles for ties and undated entries.

`scripts/generate-projects.cjs` generates the tracked JSON in `src/generated/`. Dev and build
regenerate both manifests from source. Repeated generation from the same source produces
identical JSON. Put shared biography, work history, and contact copy in `src/data/`.

## Dependencies and deployment

The [dependency upgrade workflow](.claude/skills/upgrade-dependencies/SKILL.md) explains
compatibility checks and verification. pnpm policy and build-script permissions live in
`pnpm-workspace.yaml`. Keep the lint stack on its native flat config.

For changes Lucas requests in this repository, he authorizes committing the requested
changes and pushing them to `master` once all tests pass, unless he asks for a local-only
handoff. A push triggers GitHub Pages. Verify the workflow for that commit and check the
changed behavior on the live site. The workflow also supports a manual run.
