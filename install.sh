#!/usr/bin/env bash
set -euo pipefail
shopt -s nullglob

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

usage() {
  cat <<'EOF'
Usage: ./install.sh [--install | --check | --force | --help]

  (default)  Symlink global/AGENTS.md and skills/* into agent config directories.
             Existing non-symlink files/directories are moved to *.bak.<timestamp>.
  --check    Verify all symlinks point cleanly into this repo (read-only).
  --force    Overwrite existing non-symlink files/directories without backups.
  -h, --help Show this help message.
EOF
}

MODE="install"
FORCE=0

if [[ $# -gt 1 ]]; then
  echo "Error: expected at most one flag, got $#" >&2
  usage >&2
  exit 2
fi

case "${1:-}" in
  ""|--install)
    MODE="install"
    ;;
  --check)
    MODE="check"
    ;;
  --force)
    MODE="install"
    FORCE=1
    ;;
  -h|--help)
    usage
    exit 0
    ;;
  *)
    echo "Error: unknown argument '$1'" >&2
    usage >&2
    exit 2
    ;;
esac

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

BACKUP_TS="$(date +%Y%m%d%H%M%S)"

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

  if [[ ! -L "$dst" && -e "$dst" && "$dst" -ef "$src" ]]; then
    echo "SKIP $dst (resolves to source $src; refusing to delete source)" >&2
    return 1
  fi

  if [[ -L "$dst" ]]; then
    local prev
    prev="$(readlink "$dst")"
    if [[ "$(readlink -f "$dst")" == "$(readlink -f "$src")" ]]; then
      echo "OK   $dst -> $src"
      return 0
    fi
    ln -sfn "$src" "$dst"
    echo "LINK $dst -> $src (replaced symlink -> $prev)"
    return 0
  fi

  if [[ -e "$dst" ]]; then
    if [[ "$FORCE" -eq 1 ]]; then
      if [[ -d "$dst" ]]; then
        rm -rf "$dst"
      else
        rm -f "$dst"
      fi
    else
      local backup="${dst}.bak.${BACKUP_TS}"
      mv "$dst" "$backup"
      echo "BACK $dst -> $backup"
    fi
  fi

  ln -sfn "$src" "$dst"
  echo "LINK $dst -> $src"
}

status=0

# 1. Global AGENTS.md
AGENTS_SRC="$REPO_DIR/global/AGENTS.md"
for dst in "${AGENT_TARGETS[@]}"; do
  if [[ "$MODE" == "check" ]]; then
    check_link "$AGENTS_SRC" "$dst" || status=1
  else
    install_link "$AGENTS_SRC" "$dst" || status=1
  fi
done

# 2. Custom & synced workflow skills
for skill_dir in "$REPO_DIR"/skills/*; do
  [[ -d "$skill_dir" && -f "$skill_dir/SKILL.md" ]] || continue
  skill_name="$(basename "$skill_dir")"
  for root in "${SKILL_ROOTS[@]}"; do
    dst="$root/$skill_name"
    if [[ "$MODE" == "check" ]]; then
      check_link "$skill_dir" "$dst" || status=1
    else
      install_link "$skill_dir" "$dst" || status=1
    fi
  done
done

# 3. Prune stale symlinks pointing into this repo's skills/ that were removed
for root in "${SKILL_ROOTS[@]}"; do
  [[ -d "$root" ]] || continue
  for entry in "$root"/*; do
    [[ -L "$entry" ]] || continue
    target="$(readlink "$entry")"
    if [[ "$target" == "$REPO_DIR/skills/"* && ! -e "$entry" ]]; then
      if [[ "$MODE" == "check" ]]; then
        echo "STALE $entry -> $target"
        status=1
      else
        rm -f "$entry"
        echo "PRUNE $entry -> $target"
      fi
    fi
  done
done

exit "$status"
