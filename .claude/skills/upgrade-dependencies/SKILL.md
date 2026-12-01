---
name: upgrade-dependencies
description: >
  Check for and apply dependency upgrades for the machadolucas.github.io site
  (a single pnpm / Next.js 16 static-export repo). Invoked manually — e.g.
  "upgrade dependencies", "check for outdated packages", "bump deps". Respects this
  repo's guarded pins (ESLint and TypeScript peer compatibility, coordinated React type overrides,
  @types/node tracking the build Node major, and the Marked renderer), proposes the upgrade set as a plan you approve,
  then applies incrementally and verifies with a frozen install, lint, content validation
  and static export, rolling back
  anything that breaks. Never commits, pushes, or deploys.
disable-model-invocation: true
user-invocable: true
---

# Upgrade Dependencies

You upgrade dependencies for the **machadolucas.github.io** repo on demand. This skill is
**manual-only** (`disable-model-invocation: true`) — never start it on your own initiative;
only run it when the user explicitly invokes it.

> Helper script (read-only reporter): `.claude/skills/upgrade-dependencies/check-updates.sh`

This is a **single repository** (no workspace, no monorepo): one `package.json`, one
`pnpm-lock.yaml`, pnpm as the package manager. It is a **Next.js 16 static-export site**
(`output: 'export'`) — there is no server runtime; Node is used only at build time.

## Non-negotiable rules

- **NEVER commit, push, amend, reset, or revert, and NEVER deploy.** You modify the working
  tree and verify; the user commits. **Pushing to `master` triggers the live GitHub Pages
  deploy** (`.github/workflows/pages.yml`) — that is the user's call, not yours.
- **Never touch `.github/workflows/`** as part of a dependency bump.
- Stop and ask if anything is ambiguous rather than forcing an upgrade.

Default: check patch, minor, and major upgrades. Check both npm’s `latest` tag and
`pnpm outdated`: pnpm’s default `minimumReleaseAge` is 24 hours, so a newly published
release can appear in the registry before pnpm will install it. Keep the release-age and
supply-chain settings in place and use the newest eligible release.

## Guarded pins — conditional, re-checked every run (NOT permanent)

Hold these at their pin **only while the upstream incompatibility still holds**. Re-evaluate
each gate from live evidence every run, and **lift the pin the moment its gate clears**.

| Package(s) | Held at | Gate — check each run; upgrade when it clears |
|---|---|---|
| `eslint` | **9.x** | Check the target `eslint-config-next` and the plugins it bundles. As of 2026-12-01, config 16.4.6 accepts ESLint `>=9.0.0`, but its `eslint-plugin-react`, `eslint-plugin-jsx-a11y`, and `eslint-plugin-import` dependencies still cap their peer ranges at ESLint 9. See [Next.js #91702](https://github.com/vercel/next.js/issues/91702). |
| `typescript` | **6.0.x** | Check whether the `typescript-eslint` version resolved by the target Next config admits TypeScript 7. As of 2026-12-01, `typescript-eslint@8.74.0` still declares `>=4.8.4 <6.1.0`. Check the resolved lockfile version as well as `latest`. |
| `@types/react`, `@types/react-dom` | coordinated | Keep each exact dev dependency version in sync with its entry under `overrides` in `pnpm-workspace.yaml`, and track the installed React major. |
| `@types/node` | build Node major | CI builds on Node 26. Use the newest eligible `@types/node` release on that major. Move the major together with a separately approved CI runtime change. |

### How to evaluate the ESLint / TypeScript gates (evidence-based)

Check the **target** packages' published metadata — don't assume:

```bash
# ESLint gate — does the next eslint-config-next + its plugins accept the new eslint major?
npm view eslint-config-next@latest peerDependencies
npm view eslint-plugin-react@latest peerDependencies.eslint
npm view eslint-plugin-react-hooks@latest peerDependencies.eslint
npm view eslint-plugin-jsx-a11y@latest peerDependencies.eslint
npm view eslint-plugin-import@latest peerDependencies.eslint
# TypeScript gate — what TS range does typescript-eslint declare support for?
npm view typescript-eslint@latest peerDependencies.typescript
```

`eslint-config-next` ships **native ESLint flat configs** (imported directly in
`eslint.config.mjs` as `eslint-config-next/core-web-vitals` and
`eslint-config-next/typescript`). Do **not** reintroduce `@eslint/eslintrc` / `FlatCompat`
— that combination crashes with "Converting circular structure to JSON" on this toolchain.

### `marked` — custom renderer caveat

After a `marked` upgrade, check a generated `src/generated/*.json` entry for
`target="_blank" rel="noreferrer noopener"` on links written with Markdown syntax.
`scripts/generate-projects.cjs` delegates to Marked’s default link renderer. Check that
renderer API before moving to a new major, since its calling convention may change.

### Other notable deps

- Upgrade `next` with `eslint-config-next`, `react` with `react-dom`, and `tailwindcss`
  with `@tailwindcss/postcss`. Verify how majors affect the static build and both site views.
  Container queries use Tailwind’s built-in support.
- Upgrade `@react95/core` and `@react95/icons` together because core specifies an icons
  dependency. Core 9.8.4 and newer include the inline SVG quoting fix needed by Turbopack.
  Test the Start menu by mouse and keyboard, the taskbar, the Explorer and a detail dialog.
  Verify that overlapping windows focus, minimize, restore and close correctly, and check
  the app’s overrides of React95-generated CSS classes.

## Workflow — two stages

### Stage A — discover & propose (read-only; ends in a plan to approve)

1. **Require a clean working tree**: `git status --short`. If dirty, stop and ask — a clean
   tree is what makes rollback safe.
2. **Discover outdated deps** (read-only):
   ```bash
   .claude/skills/upgrade-dependencies/check-updates.sh
   ```
   (Runs `pnpm outdated`; never modifies anything.)
3. **Classify** each candidate as patch / minor / major, and **evaluate each guarded gate**
   above from live `npm view` evidence. Record, per item, whether it is proposed or held
   (and why).
4. **Present the plan and get approval before touching anything.** Call `EnterPlanMode`,
   write the proposed upgrade set as a table, then `ExitPlanMode` to request approval.
   **Apply nothing until the user approves.** Table shape:

   | Package | From → To | Bump | Decision | Note |
   |---|---|---|---|---|
   | next, eslint-config-next | 16.3.4 → 16.4.6 | minor | ✅ propose | upgrade together |
   | eslint | 9.39.5 → 10.x | major | ⏸️ hold | bundled lint plugin peers cap ESLint at 9 |

### Stage B — apply & verify (only after approval)

5. **Back up before editing.** Copy the manifest, lockfile, and any workspace settings you
   will edit to a temp location before each batch so that rollback is exact and git-free.
6. **Apply incrementally so a failure isolates the culprit**:
   - First batch: **all approved patch + minor** bumps → `pnpm install` → verify.
   - Then **each approved major one at a time** (or grouped per ecosystem) → `pnpm install`
     → verify after each.
   - Edit the version in `package.json` and update `pnpm-workspace.yaml` overrides for
     `@types/react` or `@types/react-dom` when applicable. Run `pnpm install` to refresh the lockfile.
7. **Verify after each batch** (build/typecheck failure ⇒ hard fail → roll back that item;
   lint-only failure ⇒ report and let the user decide):

   ```bash
   pnpm install --frozen-lockfile
   pnpm lint
   bash .claude/skills/create-post/validate-content.sh
   pnpm build
   ```

   The build regenerates the content manifests, typechecks and exports `out/`. Use `pnpm start`
   to smoke test the desktop and responsive pages, including a direct nested URL. Use
   `PORT=3667 pnpm start` when port 3666 is occupied. Inspect generated links after a
   `marked` bump. Avoid committing build-only timestamp changes to the content manifests.
8. **On a hard failure**: restore the failed batch’s backups, re-run the frozen install,
   confirm the build passes again, and mark the item ❌ reverted.
9. **Report** (template below) and stop. Do not commit. List follow-ups.

## Report template

```
## Dependency upgrade — machadolucas.github.io  (<date>)

| Package | From → To | Bump | Result | Note |
|---|---|---|---|---|
| next, eslint-config-next | 16.3.4 → 16.4.6 | minor | ✅ applied | upgraded together |
| typescript | 6.0.3 → 7.x | major | ⏸️ held | typescript-eslint peer excludes 7.x |
| eslint | 9.39.5 → 10.x | major | ⏸️ held | bundled lint plugin peers cap ESLint at 9 |
| <pkg> | x → y | major | ❌ reverted | build failed: <reason> |

Verification: frozen install, lint, content validation and static build

### Held back this run (gate still failing)
- ESLint 10 remains outside some bundled plugin peer ranges.

### Follow-ups
- <e.g. Next major, Tailwind major, @types/node bump tied to CI Node>

Nothing was committed or pushed. Working tree left with the applied upgrades for your review.
```

## Reference: facts this skill relies on

- One repository and one `pnpm-lock.yaml`. CI builds on Node 26 using the exact `pnpm`
  version from `package.json`. A push to `master` deploys to GitHub Pages.
- `pnpm-workspace.yaml` configures React type overrides and allows the `sharp` and
  `unrs-resolver` install scripts. Check the source and build need before adding allowances.
- Next.js 16 static export (`output: 'export'`, `images.unoptimized`) — no server runtime.
- `eslint.config.mjs` imports `eslint-config-next` **native flat configs** directly; no
  `@eslint/eslintrc`/`FlatCompat`.
- `@types/react` / `@types/react-dom` are coordinated via `overrides` in `pnpm-workspace.yaml`.
- `scripts/generate-projects.cjs` uses `gray-matter` + `marked` with a custom link renderer;
  it runs automatically via `predev` / `prebuild`.
- `pnpm lint` should pass clean (0 problems). A new lint failure after an upgrade is a real
  regression to investigate, not a pre-existing condition.
