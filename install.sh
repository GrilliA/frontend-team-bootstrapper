#!/usr/bin/env bash
# Installs or updates frontend-team-bootstrapper for Codex (~/.codex/skills) and
# Claude Code (symlink in ~/.claude/skills). Safe to run again to update.
set -euo pipefail

repo="${BOOTSTRAPPER_REPO:-GrilliA/frontend-team-bootstrapper}"
target="${CODEX_SKILLS_DIR:-$HOME/.codex/skills}/frontend-team-bootstrapper"
claude_link="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}/frontend-team-bootstrapper"

if [ -d "$target/.git" ]; then
  echo "Updating $target"
  git -C "$target" pull --ff-only
elif [ -e "$target" ]; then
  echo "ERROR: $target exists and is not a git clone; move it away first." >&2
  exit 1
else
  echo "Cloning $repo into $target"
  mkdir -p "$(dirname "$target")"
  if command -v gh >/dev/null 2>&1; then
    gh repo clone "$repo" "$target"
  else
    git clone "https://github.com/$repo.git" "$target"
  fi
fi

mkdir -p "$(dirname "$claude_link")"
if [ -L "$claude_link" ]; then
  if [ "$(readlink "$claude_link")" != "$target" ]; then
    echo "WARNING: $claude_link points elsewhere ($(readlink "$claude_link")); left unchanged." >&2
  fi
elif [ -e "$claude_link" ]; then
  echo "WARNING: $claude_link exists and is not a symlink; Claude Code link skipped." >&2
else
  ln -s "$target" "$claude_link"
  echo "Linked $claude_link"
fi

if command -v node >/dev/null 2>&1 && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ]; then
  node "$target/scripts/validate_config.mjs" --skill "$target"
else
  echo "WARNING: Node >= 22 not found; skill validation skipped." >&2
fi

echo "Installed. In a project ask Codex or Claude Code to bootstrap the agent team with frontend-team-bootstrapper."
