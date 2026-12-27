#!/usr/bin/env bash
# Human-in-the-loop reproduction loop.
# Copy this file, edit the steps below, and run it.
# The agent runs the script; the user follows prompts in their terminal.
#
# Usage:
#   bash hitl-loop.template.sh
#
# Exit codes:
#   0 = clean (bug did not reproduce)
#   1 = reproduced (red)
#   2 = invalid response
#
# Two helpers:
#   step "<instruction>"          → show instruction, wait for Enter
#   capture VAR "<question>"      → show question, read response into VAR
#
# `capture` prints its value back to the terminal, where the agent reads it,
# so capture sanitized observations only (never paste raw tokens or cookies),
# and leave signing in to the user as a `step`.

set -euo pipefail

step() {
  printf '\n>>> %s\n' "$1"
  read -r -p "    [Enter when done] " _
}

capture() {
  local var="$1" question="$2" answer
  printf '\n>>> %s\n' "$question"
  read -r -p "    > " answer
  printf -v "$var" '%s' "$answer"
}

# --- edit below ---------------------------------------------------------

step "Open the app at http://localhost:3000 and sign in."

capture REPRODUCED "Click the 'Export' button. Did the bug reproduce? (y/n)"

capture ERROR_MSG "Paste the sanitized error summary (no tokens/cookies, or 'none'):"

# --- edit above ---------------------------------------------------------

printf '\n--- Captured ---\n'
printf 'REPRODUCED=%s\n' "$REPRODUCED"
printf 'ERROR_MSG=%s\n' "$ERROR_MSG"

case "$REPRODUCED" in
  [Yy]|[Yy][Ee][Ss]) exit 1 ;;
  [Nn]|[Nn][Oo])     exit 0 ;;
  *)
    printf 'Invalid y/n verdict: %s\n' "$REPRODUCED" >&2
    exit 2
    ;;
esac
