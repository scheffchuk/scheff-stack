---
name: full-send
description: Complete a change unattended through ship-pr and merge. Trigger ONLY when the user explicitly says "full send".
disable-model-invocation: true
---

# Full Send

Take a task from current state to a **merged PR** unattended. Only assume merge autonomy when the user explicitly says `"full send"` or directly invokes `$full-send` / `/full-send`.

## Repo & Global Guardrail Check First

Read both global `AGENTS.md` and the repo's `AGENTS.md` (plus `SECURITY.md` if present). If either policy forbids agent auto-merge for this repository (for example, a Flagship human-merge-only policy), **stop at `ship-pr`'s ready gate**, unwatch the PR (in T3 Code), and tell the user instead of overriding the policy.

## Steps

1. **Run `ship-pr` Gates 1–5:** Verify, review to `0 BLOCKING`, capture visual proof if UI changed, file/update a real PR via `file-pr`, and babysit to green via `babysit-pr` (respecting the scope-creep circuit breaker).
2. **Verify Merge Gate** on the latest head commit (all must be true):
   - Direct proof covers every change in the diff.
   - Required checks are green and all configured gating review bots finished cleanly (every real finding fixed; false positives dismissed with written reason using the `🤖` attribution callout from `AGENTS.md`; ignore advisory bot "needs human review" stamps when confident).
   - No human review still requests changes.
   - Branch is up to date with the freshly fetched base branch and mergeable (`BEHIND`, `DIRTY`, or `BLOCKED` means fix/rebase and re-verify).
3. **Merge:** Merge via the repo's normal method (**never `--admin`**). If the repo uses auto-merge or a merge queue, keep watching until GitHub reports the PR `MERGED`.
4. **Report:** Share the clickable PR link, merge commit SHA, proof summary, and key decisions made.

## When Blocked

If blocked (cannot prove the change, Merge Gate cannot pass, ambiguous goal, obsolete PR, scope creep from review, or destructive/prod-data action), call `unwatch_pull_request` (in T3 Code) and ask the user with the PR link, exact blocker, and options (recommendation first).
