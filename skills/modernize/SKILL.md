---
name: modernize
description: Rebase an aging PR or branch, check base drift for conceptual conflicts, and decide MODERNIZE, REWORK, or CLOSE before pushing. Use when rebasing or modernizing a PR.
---

# Modernize

Modernize the idea, not just the branch. A clean rebase does not prove the PR still belongs.

## Guardrails

- Use a disposable worktree if the active checkout is dirty or in use (remove the disposable worktree after pushing or reporting).
- Modernizing authorizes rebasing and pushing with `--force-with-lease` against the recorded pre-rebase head SHA only.
- Never merge, close, retarget, or post unasked PR comments (use the `🤖` attribution callout from `AGENTS.md` if a comment is requested).

## 1. Check Intent & Drift

Fetch latest base and PR head, record the pre-rebase head SHA, and read the PR goal, reviews, and full diff. Inspect base-branch commits and merged/open PRs since divergence for conceptual conflicts:

- Was the problem already solved, superseded, or made obsolete?
- Did APIs, types, schemas, or ownership/security boundaries change?
- Was the touched code deleted, moved, or intentionally simplified?
- Would landing this restore old behavior or create two ways to do the same thing?

## 2. Choose Disposition Before Pushing

- **MODERNIZE:** Goal and shape still fit. Rebase onto fetched base, resolve conflicts to preserve intent and newer invariants (reassess if a conflict exposes an architecture clash), inspect `git range-diff` and the final diff, run focused checks (`pnpm verify` when feasible), and push with `--force-with-lease`.
- **REWORK:** Goal still holds, but a mechanical rebase keeps the wrong design. Explain the smallest credible rewrite and stop before pushing unless rework was requested.
- **CLOSE:** Superseded, obsolete, or not worth the cost. Cite concrete evidence (commits/PRs) and stop without rebasing or closing unless authorized.

## 3. Report

Lead with `MODERNIZE`, `REWORK`, or `CLOSE` and the reason. Include clickable PR link, meaningful base-branch changes or conceptual conflicts, rebase/push and verification results, and the remaining decision or unverified gaps.
