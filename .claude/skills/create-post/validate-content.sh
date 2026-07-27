#!/usr/bin/env bash
#
# validate-content.sh — READ-ONLY content linter for machadolucas.github.io.
# Part of the `create-post` skill.
#
# It NEVER modifies a file, and it NEVER runs scripts/generate-projects.cjs
# (that would rewrite src/generated/*.json). It parses content/**/*.md directly
# and reports what `pnpm build` cannot catch: duplicate slugs, silently-skipped
# files, missing images, dropped tags, and per-collection convention drift.
#
# Usage (run from anywhere):
#   .claude/skills/create-post/validate-content.sh
#
# Exit status: 1 if any ❌ error was found, 0 otherwise (⏸️ warnings never fail).
#
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# Repo root = three levels up from .claude/skills/create-post/
ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
note() { printf '  \033[2m%s\033[0m\n' "$*"; }
rule() { printf '%s\n' "────────────────────────────────────────────────────────────────────────"; }

cd "$ROOT" || { echo "Cannot cd to repo root: $ROOT" >&2; exit 1; }

bold "Content check — read-only. No files are modified, the generator is not run."
echo "Repo: $ROOT"
echo

note "❌ = the build will break, or it will silently ship wrong (fix before committing)."
note "⏸️  = convention drift or a soft problem (judge it; may be intentional)."
echo

if ! command -v node >/dev/null 2>&1; then
  echo "  ⚠️  node not on PATH — cannot parse frontmatter." >&2
  exit 1
fi

rule
bold "📄 content/**/*.md"
rule

node - <<'JS'
const fs = require("fs");
const path = require("path");

let matter;
try {
    matter = require("gray-matter");
} catch {
    console.log("  ⚠️  gray-matter not installed — run `pnpm install` first.");
    process.exit(1);
}

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");

// Mirrors the COLLECTIONS array in scripts/generate-projects.cjs, plus the
// authoring conventions each collection follows (see the skill's table).
const COLLECTIONS = [
    {
        name: "Projects",
        rel: "content/projects",
        wantPrefix: true,
        wantDate: false,
        wantFileName: false,
        wantExplicitSlug: true,
    },
    {
        name: "Home Automation",
        rel: "content/home-automation",
        wantPrefix: false,
        wantDate: true,
        wantFileName: true,
        wantExplicitSlug: false,
    },
];

let errors = 0;
let warnings = 0;
const err = (where, msg) => { errors++; console.log(`  ❌ ${where}: ${msg}`); };
const warn = (where, msg) => { warnings++; console.log(`  ⏸️  ${where}: ${msg}`); };

// The generator's exact slug derivation — keep these in lockstep.
const safeSlugOf = (raw) => String(raw).trim().replace(/[^a-z0-9-_]/gi, "-").toLowerCase();

const allSummaries = new Map();

for (const collection of COLLECTIONS) {
    const dir = path.join(ROOT, collection.rel);
    if (!fs.existsSync(dir)) {
        warn(collection.rel, "directory does not exist (the generator would create it empty)");
        continue;
    }

    const dirents = fs.readdirSync(dir, { withFileTypes: true });

    // The generator reads top-level files only, and its `.md` filter is
    // case-sensitive — anything else here is silently ignored at build time.
    for (const dirent of dirents) {
        const where = `${collection.rel}/${dirent.name}`;
        if (dirent.isDirectory()) {
            const buried = fs
                .readdirSync(path.join(dir, dirent.name), { recursive: true })
                .filter((f) => /\.(md|markdown|mdx)$/i.test(String(f)));
            if (buried.length) {
                err(where, `subdirectory holds ${buried.length} markdown file(s) — discovery is top-level only, so they are silently ignored`);
            }
            continue;
        }
        if (!dirent.isFile()) continue;
        if (/\.(md|markdown|mdx)$/i.test(dirent.name) && !dirent.name.endsWith(".md")) {
            err(where, "markdown file the generator skips — the `.md` filter is case-sensitive and `.markdown`/`.mdx` are not matched; rename to lowercase `.md`");
        }
    }

    const files = dirents
        .filter((d) => d.isFile() && d.name.endsWith(".md"))
        .map((d) => d.name)
        .sort();

    if (!files.length) {
        warn(collection.rel, "no entries found");
        continue;
    }

    const slugs = new Map();
    let dated = 0;

    for (const fileName of files) {
        const where = `${collection.rel}/${fileName}`;
        const raw = fs.readFileSync(path.join(dir, fileName), "utf8");

        let fm, body;
        try {
            const parsed = matter(raw);
            fm = parsed.data;
            body = parsed.content;
        } catch (e) {
            err(where, `frontmatter will not parse: ${e.message}`);
            continue;
        }

        // --- required ------------------------------------------------------
        if (!fm.title) {
            err(where, "missing required `title` — the build throws on this file");
        }

        // --- date ---------------------------------------------------------
        const hasDate = fm.date !== undefined && fm.date !== null && fm.date !== "";
        if (hasDate) {
            dated++;
            if (Number.isNaN(new Date(fm.date).getTime())) {
                err(where, `unparseable \`date\` (${JSON.stringify(String(fm.date))}) — the build throws \`RangeError: Invalid time value\` without naming the file; use a bare YYYY-MM-DD`);
            }
        }

        // --- slug ---------------------------------------------------------
        const slug = safeSlugOf(fm.slug || fileName.replace(/\.md$/i, ""));
        if (slugs.has(slug)) {
            err(where, `slug \`${slug}\` already used by ${slugs.get(slug)} — duplicates are silently shadowed (only the first is reachable)`);
        } else {
            slugs.set(slug, fileName);
        }

        // --- soft frontmatter ---------------------------------------------
        if (!fm.summary || !String(fm.summary).trim()) {
            warn(where, "no `summary` — the responsive detail page ships an empty <meta name=\"description\"> and an empty card blurb");
        } else {
            const key = String(fm.summary).trim();
            if (allSummaries.has(key)) {
                warn(where, `\`summary\` is identical to ${allSummaries.get(key)} — likely a copy-paste leftover (it is the live meta description)`);
            } else {
                allSummaries.set(key, where);
            }
        }

        if (fm.tags !== undefined && !Array.isArray(fm.tags)) {
            warn(where, "`tags` is not a YAML list — the generator silently drops it to []");
        }

        if (fm.links !== undefined) {
            warn(where, "`links:` is inert — the generator never reads it and nothing in src/ consumes it; put the link in the body prose");
        }

        // --- per-collection conventions ------------------------------------
        if (collection.wantPrefix && !/^\d{2}-/.test(fileName)) {
            warn(where, "filename lacks a zero-padded `NN-` ordering prefix (padding is load-bearing: an unpadded `1-` sorts after `09-`)");
        }
        if (collection.wantExplicitSlug && !fm.slug) {
            warn(where, "no explicit `slug` — the URL would inherit the filename's `NN-` prefix");
        }
        if (collection.wantDate && !hasDate) {
            warn(where, "no `date` — this collection is otherwise all-dated, and the Win95 Explorer sorts undated entries last");
        }
        if (!collection.wantDate && hasDate) {
            warn(where, "has a `date` in a collection that is otherwise undated — it will jump to the top of the Win95 folder but stay put on the responsive index");
        }
        if (collection.wantFileName && !fm.fileName) {
            warn(where, `no \`fileName\` — the Win95 Location bar falls back to \`${fm.title || "<title>"}.md\``);
        }

        // --- local image references ---------------------------------------
        const refs = new Set();
        for (const m of body.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)) refs.add(m[1]);
        for (const m of body.matchAll(/<img[^>]*\ssrc\s*=\s*["']([^"']+)["']/gi)) refs.add(m[1]);

        for (const ref of refs) {
            if (!ref.startsWith("/")) continue; // external URL or relative — not ours to resolve
            const clean = ref.split("#")[0].split("?")[0];
            let target;
            try {
                target = path.join(PUBLIC_DIR, decodeURIComponent(clean));
            } catch {
                target = path.join(PUBLIC_DIR, clean);
            }
            if (!fs.existsSync(target)) {
                err(where, `image \`${ref}\` has no file at public${clean} — the build stays green and it 404s at runtime`);
            }
        }
    }

    // --- collection-level -------------------------------------------------
    if (dated > 0 && dated < files.length) {
        warn(collection.rel, `partly dated (${dated}/${files.length}) — the Win95 Explorer sorts by date while the responsive index does not, so the two surfaces will disagree on order; keep a collection all-dated or all-undated`);
    }

    console.log(`  ✅ ${collection.name}: ${files.length} entry(ies) parsed, ${slugs.size} unique slug(s).`);
}

console.log("");
if (errors === 0 && warnings === 0) {
    console.log("  ✅ No problems found.");
} else {
    console.log(`  ${errors} error(s), ${warnings} warning(s).`);
}

process.exit(errors > 0 ? 1 : 0);
JS
STATUS=$?

echo
rule
if [ "$STATUS" -eq 0 ]; then
  bold "Done — nothing was changed."
else
  bold "Done — nothing was changed. ❌ errors above must be fixed."
fi
echo "Next: \`pnpm build\` is still the real gate (typecheck + static export)."
exit "$STATUS"
