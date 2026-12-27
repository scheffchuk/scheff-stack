#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODE="${1:-install}"

AGENT_TARGETS=(
  "$HOME/.agents/AGENTS.md"
  "$HOME/.codex/AGENTS.md"
  "$HOME/.claude/CLAUDE.md"
  "$HOME/.gemini/GEMINI.md"
)

SKILL_ROOTS=(
  "$HOME/.agents/skills"
  "$HOME/.claude/skills"
  "$HOME/.gemini/config/skills"
)

check_link() {
  local src="$1"
  local dst="$2"
  if [[ -L "$dst" && "$(readlink -f "$dst")" == "$(readlink -f "$src")" ]]; then
    echo "OK   $dst -> $src"
    return 0
  else
    echo "MISS $dst (expected -> $src)"
    return 1
  fi
}

install_link() {
  local src="$1"
  local dst="$2"
  mkdir -p "$(dirname "$dst")"
  if [[ -e "$dst" && ! -L "$dst" ]]; then
    if [[ -d "$dst" ]]; then
      rm -rf "$dst"
    else
      rm -f "$dst"
    fi
  fi
  ln -sfn "$src" "$dst"
  echo "LINK $dst -> $src"
}

status=0

# 1. Global AGENTS.md
AGENTS_SRC="$REPO_DIR/global/AGENTS.md"
for dst in "${AGENT_TARGETS[@]}"; do
  if [[ "$MODE" == "--check" ]]; then
    check_link "$AGENTS_SRC" "$dst" || status=1
  else
    install_link "$AGENTS_SRC" "$dst"
  fi
done

# 2. Custom workflow skills (leaves third-party skills untouched)
for skill_dir in "$REPO_DIR"/skills/*; do
  [[ -d "$skill_dir" ]] || continue
  skill_name="$(basename "$skill_dir")"
  for root in "${SKILL_ROOTS[@]}"; do
    dst="$root/$skill_name"
    if [[ "$MODE" == "--check" ]]; then
      check_link "$skill_dir" "$dst" || status=1
    else
      install_link "$skill_dir" "$dst"
    fi
  done
done

exit "$status"
