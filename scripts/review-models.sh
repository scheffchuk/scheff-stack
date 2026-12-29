#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
Usage: ./scripts/review-models.sh [status | multi | revert | limited | --help]

  status   Show the active review/council model profile (default).
  multi    Revert to multi-provider flagship defaults (alias: revert).
  limited  Apply the Grok Build + 2x Antigravity 3-model defaults.
  -h, --help Show this help message.
EOF
}

if [[ $# -gt 1 ]]; then
  echo "Error: expected at most one argument, got $#" >&2
  usage >&2
  exit 2
fi

case "${1:-status}" in
  status|--status)
    ACTION="status"
    ;;
  multi|revert)
    ACTION="multi"
    ;;
  limited)
    ACTION="limited"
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

FILES=(
  "global/AGENTS.md"
  "skills/council/SKILL.md"
  "skills/council/SKILL.md"
  "skills/council/SKILL.md"
  "skills/council/SKILL.md"
  "skills/council/SKILL.md"
  "skills/full-stop/SKILL.md"
  "README.md"
  "README.md"
)

MULTI_LINES=(
  '- **Merge & review defaults:** Never auto-merge feature PRs on Flagship repos unless explicitly permitted by that repo'\''s `AGENTS.md`. For cross-provider reviews (`full-stop` / `council`), pick distinct flagship providers at high reasoning effort from `orchestrator_capabilities` when available.'
  'description: Parallel 3-provider read-only review council (high reasoning); report-only by default, or loop fixes to score N in "council N" mode. Trigger on "council" or "council N".'
  'Spawn **three parallel read-only delegates** via `delegate_task` (`role: "review"`, no subagents; outside T3 Code, use native read-only subagents) — one flagship model from each of three different providers at high reasoning effort, picked via `orchestrator_capabilities` per `AGENTS.md` (or explicitly named by the user).'
  '| Claude Opus | 7/10 | 9/10 |'
  '| GPT | 8/10 | 10/10 |'
  '| Gemini Pro | 7/10 | 9/10 |'
  'Spawn **two parallel fresh-context read-only reviewers** (`delegate_task` with `role: "review"`, no subagents — cross-provider via `orchestrator_capabilities` per `AGENTS.md` when available; outside T3 Code, use native read-only subagents) so neither axis masks the other. Record `git rev-parse HEAD` and `git status --porcelain` before and after each round to confirm reviewers left the working tree untouched.'
  '    ├── council/                 # 3-provider parallel read-only audit or N/10 fix loop'
  '| `council` | `"council"` / `"council 9"` | Parallel 3-provider review audit (read-only by default, or loop to target score `N/10`). |'
)

LIMITED_LINES=(
  '- **Merge & review defaults:** Never auto-merge feature PRs on Flagship repos unless explicitly permitted by that repo'\''s `AGENTS.md`. For reviews (`full-stop` / `council`), verify live ids in `orchestrator_capabilities` and delegate at high reasoning across the active 3-model pool—**Grok 4.7** (`cursor`, `grok-4.7`, `reasoning_effort: "high"`; `cursor` has Grok and `default` Auto only), **Gemini Neon** (`antigravity` / `antigravity_2`, `gemini-4-neon`, `thought_level: "high"`), and **Claude Opus 5.5** (`antigravity` / `antigravity_2`, `claude-opus-5-5`, `thought_level: "high"`): `council` runs all 3 in parallel (splitting Gemini and Claude across the two Antigravity instances); `full-stop` picks 2 distinct model families on separate provider instances, preferring models other than the author'\''s.'
  'description: Parallel 3-model read-only review council (high reasoning); report-only by default, or loop fixes to score N in "council N" mode. Trigger on "council" or "council N".'
  'Spawn **three parallel read-only delegates** via `delegate_task` (`role: "review"`, no subagents; outside T3 Code, use native read-only subagents) — three distinct flagship models at high reasoning effort, picked via `orchestrator_capabilities` per `AGENTS.md` (or explicitly named by the user).'
  '| Grok 4.7 | 8/10 | 10/10 |'
  '| Gemini Neon | 7/10 | 9/10 |'
  '| Claude Opus 5.5 | 7/10 | 9/10 |'
  'Spawn **two parallel fresh-context read-only reviewers** (`delegate_task` with `role: "review"`, no subagents — distinct flagship models via `orchestrator_capabilities` per `AGENTS.md` when available; outside T3 Code, use native read-only subagents) so neither axis masks the other. Record `git rev-parse HEAD` and `git status --porcelain` before and after each round to confirm reviewers left the working tree untouched.'
  '    ├── council/                 # 3-model parallel read-only audit or N/10 fix loop'
  '| `council` | `"council"` / `"council 9"` | Parallel 3-model review audit (read-only by default, or loop to target score `N/10`). |'
)

count_exact_line() {
  local file="$1"
  local target="$2"
  local count=0
  local line
  while IFS= read -r line || [[ -n "$line" ]]; do
    if [[ "$line" == "$target" ]]; then
      count=$((count + 1))
    fi
  done < "$file"
  printf '%d\n' "$count"
}

TMP_FILE=""
cleanup() {
  if [[ -n "$TMP_FILE" && -e "$TMP_FILE" ]]; then
    rm -f "$TMP_FILE"
  fi
}
trap cleanup EXIT

replace_exact_line() {
  local file="$1"
  local from="$2"
  local to="$3"
  TMP_FILE="$(mktemp "${file}.tmp.XXXXXX")"

  local has_trailing_nl=0
  if [[ -s "$file" ]] && [[ -z "$(tail -c 1 "$file")" ]]; then
    has_trailing_nl=1
  fi

  local first=1
  local line
  while IFS= read -r line || [[ -n "$line" ]]; do
    if [[ "$line" == "$from" ]]; then
      line="$to"
    fi
    if [[ $first -eq 1 ]]; then
      first=0
    else
      printf '\n' >> "$TMP_FILE"
    fi
    printf '%s' "$line" >> "$TMP_FILE"
  done < "$file"

  if [[ $has_trailing_nl -eq 1 ]]; then
    printf '\n' >> "$TMP_FILE"
  fi

  chmod --reference="$file" "$TMP_FILE"
  mv "$TMP_FILE" "$file"
  TMP_FILE=""
}

STATES=()
multi_total=0
limited_total=0
error_total=0

for i in "${!FILES[@]}"; do
  rel="${FILES[$i]}"
  abs="$REPO_DIR/$rel"
  if [[ ! -f "$abs" ]]; then
    echo "Error: missing file $rel" >&2
    error_total=$((error_total + 1))
    STATES+=("missing")
    continue
  fi

  mc="$(count_exact_line "$abs" "${MULTI_LINES[$i]}")"
  lc="$(count_exact_line "$abs" "${LIMITED_LINES[$i]}")"

  if [[ "$mc" -eq 1 && "$lc" -eq 0 ]]; then
    STATES+=("multi")
    multi_total=$((multi_total + 1))
  elif [[ "$mc" -eq 0 && "$lc" -eq 1 ]]; then
    STATES+=("limited")
    limited_total=$((limited_total + 1))
  else
    echo "Error: drifted or ambiguous entry #$((i + 1)) in $rel (multi=$mc, limited=$lc)" >&2
    STATES+=("drifted")
    error_total=$((error_total + 1))
  fi
done

if [[ "$error_total" -gt 0 ]]; then
  echo "Aborting: $error_total managed line(s) did not match either profile; no files modified." >&2
  exit 1
fi

total="${#FILES[@]}"

if [[ "$ACTION" == "status" ]]; then
  if [[ "$limited_total" -eq "$total" ]]; then
    echo "Active review model profile: limited (Grok Build + 2x Antigravity 3-model pool)"
    exit 0
  elif [[ "$multi_total" -eq "$total" ]]; then
    echo "Active review model profile: multi (multi-provider flagship defaults)"
    exit 0
  else
    echo "Active review model profile: mixed (multi=$multi_total/$total, limited=$limited_total/$total)" >&2
    for i in "${!FILES[@]}"; do
      echo "  entry #$((i + 1)) ${FILES[$i]}: ${STATES[$i]}" >&2
    done
    exit 1
  fi
fi

changed=0
for i in "${!FILES[@]}"; do
  rel="${FILES[$i]}"
  abs="$REPO_DIR/$rel"
  state="${STATES[$i]}"

  if [[ "$ACTION" == "multi" && "$state" == "limited" ]]; then
    replace_exact_line "$abs" "${LIMITED_LINES[$i]}" "${MULTI_LINES[$i]}"
    changed=$((changed + 1))
  elif [[ "$ACTION" == "limited" && "$state" == "multi" ]]; then
    replace_exact_line "$abs" "${MULTI_LINES[$i]}" "${LIMITED_LINES[$i]}"
    changed=$((changed + 1))
  fi
done

if [[ "$ACTION" == "multi" ]]; then
  if [[ "$changed" -eq 0 ]]; then
    echo "OK: already using multi (multi-provider flagship defaults)."
  else
    echo "Reverted $changed line(s) to multi (multi-provider flagship defaults)."
  fi
else
  if [[ "$changed" -eq 0 ]]; then
    echo "OK: already using limited (Grok Build + 2x Antigravity 3-model pool)."
  else
    echo "Applied $changed line(s) for limited (Grok Build + 2x Antigravity 3-model pool)."
  fi
fi
