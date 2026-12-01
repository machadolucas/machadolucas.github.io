#!/usr/bin/env bash
#
# check-updates.sh — READ-ONLY outdated-dependency reporter for
# machadolucas.github.io. Part of the `upgrade-dependencies` skill.
#
# It NEVER modifies a file, a lockfile, or installs anything. It only queries
# what newer versions exist so the skill can build an upgrade plan.
#
# Usage (run from anywhere):
#   .claude/skills/upgrade-dependencies/check-updates.sh
#
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# Repo root = three levels up from .claude/skills/upgrade-dependencies/
ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
note() { printf '  \033[2m%s\033[0m\n' "$*"; }
rule() { printf '%s\n' "────────────────────────────────────────────────────────────────────────"; }

cd "$ROOT" || { echo "Cannot cd to repo root: $ROOT" >&2; exit 1; }

bold "Dependency check — read-only. No files are modified."
echo "Repo: $ROOT"
echo

note "Guarded pins (re-verify each run — see SKILL.md):"
note "  • eslint → check the target Next lint config and its bundled plugins before moving major."
note "  • typescript → check the typescript-eslint peer before any TS major."
note "  • @types/react / @types/react-dom → update overrides in pnpm-workspace.yaml too."
note "  • @types/node → track the build Node major (CI = Node 26)."
note "  • marked → re-verify generated Markdown link attributes."
note "  • pnpm may report an older version while a new release is in the default 24-hour cooldown."
echo

rule
bold "📦 pnpm outdated"
rule
if command -v pnpm >/dev/null 2>&1; then
  pnpm outdated 2>&1 || echo "  (no outdated deps, or pnpm outdated reported the list above)"
else
  echo "  ⚠️  pnpm not on PATH"
fi
echo

rule
bold "🔎 Live gate checks (eslint / typescript peers)"
rule
if command -v npm >/dev/null 2>&1; then
  echo "• eslint-config-next@latest peerDependencies:"
  npm view eslint-config-next@latest peerDependencies 2>/dev/null || echo "  (lookup failed)"
  for plugin in eslint-plugin-react eslint-plugin-react-hooks eslint-plugin-jsx-a11y eslint-plugin-import; do
    echo "• $plugin@latest peerDependencies.eslint:"
    npm view "$plugin@latest" peerDependencies.eslint 2>/dev/null || echo "  (lookup failed)"
  done
  echo "• typescript-eslint@latest peerDependencies.typescript:"
  npm view typescript-eslint@latest peerDependencies.typescript 2>/dev/null || echo "  (lookup failed)"
else
  echo "  ⚠️  npm not on PATH (needed only for the gate lookups)"
fi
echo

rule
bold "Done — nothing was changed."
echo "Next: the skill turns this into an upgrade plan (held items stay ⏸️ unless their gate has cleared)."
