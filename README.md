# machadolucas.github.io

Lucas Machado’s personal website at [www.machadolucas.me](https://www.machadolucas.me).

- **Desktop** at `/` presents the site in a Windows 95-inspired shell with a Start menu,
  draggable windows, Explorer, and selectable screensavers. Open Find Files or Folders,
  Display Properties, and Shut Down from the Start menu.
- **Responsive site** at `/responsive` presents the about, professional, projects, home
  automation, and contact sections. Use `/responsive/professional?print=1` for the printable
  professional page.
- **Line Scroller** launches from the desktop or `/?app=line-scroller`. Press P to play or
  pause, R to restart, and Left or Right to dodge obstacles. The window also offers touch controls.
- **DOOM** launches the original DOS shareware episode from the Doomguy shortcut, Start →
  Programs → Accessories → Games, or [`/?app=doom`](https://www.machadolucas.me/?app=doom).
  Press Esc for the menu. Use W/S to move forward/back and A/D to turn, or use the
  arrow keys. S+A backs left and S+D backs right. Press K or Ctrl to fire and
  Space to open doors. On a Mac, WASD and K avoid the Ctrl + arrow shortcuts
  for switching desktops.
  Touch controls include a **Keys** panel for weapons, save names and confirmations.
  F2 and F3 save and load in the current browser. Clearing site data removes those saves.
- **Recycle Bin** (`/?app=recycle-bin`) holds discarded engineering ideas. Select a file to
  read the evidence and open its original project.
- **Power Management** (`/?app=power-management`) opens from Start → Control Panel. Schedule
  the water heater against an illustrative Finnish winter day's prices and compare costs at 07:00.
- **My Briefcase** (`/?app=briefcase`) packs selected work and a résumé into an offline HTML
  download with the storage budget of a formatted 1.44 MB floppy.
- **3D Maze** is in Start → Display Properties (`/?app=display`). Choose the animation and
  select Preview to tour the public synthetic house from Virtual Home. The choice also applies to Stand by.
- **Paint** (`/?app=paint`) and **HyperTerminal** (`/?app=hyperterminal`) are in Programs →
  Accessories. Paint runs K-means on the dots you draw and can set the result as wallpaper.
  HyperTerminal lets you judge simulated water-meter readings and compare them with the OCR pipeline.
- **New Team Wizard** (`/?app=team-wizard`) is in Programs. Build two teams from eight
  fictional applicants and compare skill coverage and first-choice placements with the research prototype.

## Development

Use the Node version from the [Pages workflow](.github/workflows/pages.yml) and the pnpm version
in [package.json](package.json). Enable pnpm through Corepack or install that version directly.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3666](http://localhost:3666). For a production preview, run `pnpm build` and
`pnpm start`, then open [127.0.0.1:3666](http://127.0.0.1:3666). Stop the development server
before starting the preview, or use `PORT=3667 pnpm start`.

The dev and build scripts copy the pinned DOSBox worker, WebAssembly and license from
`emulators` into the ignored `public/doom/runtime/` directory. Only launching DOOM loads
the emulator and game. The [shareware notes](public/doom/README.txt) describe the source
files and how to rebuild the tracked game bundle and shortcut from the original ZIP.

| Command | Purpose |
|---|---|
| `pnpm dev` | Generate content and start the development server |
| `pnpm lint` | Run ESLint with the Next.js flat configuration |
| `pnpm test` | Run the desktop demos’ model and regression tests |
| `pnpm build` | Generate content, check types, and export the static site to `out/` |
| `pnpm start` | Serve the built export over loopback |
| `.claude/skills/create-post/validate-content.sh` | Check content without regenerating the manifests |

Next.js uses the App Router and static export. Add dynamic routes by enumerating their paths
at build time. The deployed site runs on static hosting. See [AGENTS.md](AGENTS.md) for
repository conventions and the [dependency upgrade workflow](.claude/skills/upgrade-dependencies/SKILL.md)
for compatibility checks. Keep pnpm’s default 24-hour minimum release age when updating packages.

## Content

| Collection | Markdown source | Responsive detail URL |
|---|---|---|
| Projects | `content/projects/NN-shortname.md` | `/responsive/projects/<slug>` |
| Home automation | `content/home-automation/descriptive-name.md` | `/responsive/home-automation/<slug>` |

Use a top-level lowercase `.md` file with a title, one-line summary, and YAML list of tags. Set a
project’s slug explicitly to keep the numeric prefix out of its URL. Home automation uses the
filename as the slug and includes a `date` and a Windows-style `fileName`. Keep published slugs
stable. The generator normalizes them to lowercase and rejects duplicates within a collection.

The responsive site lists entries in filename order. Desktop Explorer puts dated entries first,
newest to oldest, and sorts ties and undated entries by title. A new numbered project appears at
the end of the responsive list and in the appropriate alphabetical position in Explorer.

Put local images under `public/` and link to them from the web root, such as
`![Line Scroller](/projects/linescroller.jpg)`. Write links in the Markdown body. Use the
[content authoring guide](.claude/skills/create-post/SKILL.md) for examples and verification.

The content generator writes the tracked `src/generated/` manifests before development and
build. Update the source Markdown and any assets, then let the generator produce the JSON.
Shared biography, professional history, and contact details are in `src/data/`.

## Deployment

The [Pages workflow](.github/workflows/pages.yml) runs after pushes to `master` and can also
be run manually in GitHub Actions. It builds and publishes `out/` with `.nojekyll` and
the site’s `CNAME`.
