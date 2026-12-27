---
name: council
description: Parallel 3-provider read-only review council (high reasoning); report-only by default, or loop fixes to score N in "council N" mode. Trigger on "council" or "council N".
---

# Council

## Modes

- **Audit / Review mode (default — `"council"` or `"council audit ..."`):** Strictly read-only. Do not edit files, commit, or mutate PR descriptions; verify delegate findings against the codebase and present a synthesized report with scores.
- **Fix-and-Rerun mode (`"council N"` or explicit fix request):** Before starting round 1, address known issues and outstanding PR comments (skipping fixes to code being replaced) and run deterministic checks (`pnpm verify`). Loop fixes between rounds until all delegates reach `N/10`.

## Delegates

Spawn **three parallel read-only delegates** via `delegate_task` (`role: "review"`, no subagents; outside T3 Code, use native read-only subagents) — one flagship model from each of three different providers at high reasoning effort, picked via `orchestrator_capabilities` per `AGENTS.md` (or explicitly named by the user).

Record `git status --porcelain` and `git rev-parse HEAD` before and after each read-only round to confirm no delegate mutated the working tree.

Ask each delegate for a score out of 10 plus actionable findings:
- Find real bugs, broken callers, security/boundary issues, and mismatches with intent — cite concrete `file:line` failing paths (never speculative "might break" or pre-existing base debt) and state evidence rungs (`L2: trace`, `L3: command/test`, `L4: live run`).
- Flag redundant or low-value tests/code for deletion, and only ask for a permanent test when naming a realistic regression that existing checks miss (do not deduct points for narrow fixes or UI polish backed by direct proof).

## Running Rounds (Fix-and-Rerun Mode)

- **Wait before editing:** Verify each delegate's findings against the code as results arrive, but **do not edit files until all three delegates finish the round** so siblings never inspect a half-mutated working tree.
- **Smallest fix & scope-creep circuit breaker:** Follow `full-stop`'s smallest-fix and test-bar rules. Check `git diff --shortstat <base>...HEAD` after fixes — if the PR starts growing meaningfully from review changes, stop immediately and check with the user.
- **Scoped follow-up rounds:** Re-run fresh delegates on open findings and changed code only, marking each prior ID `resolved` or `still open: <reason>`, until every delegate meets `N/10` (or approves). Cap at 3 rounds (5 for security, auth, permissions, data loss, or concurrency); stop early if edits were only docs, formatting, or deleting redundant tests.

## Reporting

Report all round outcomes in the thread. Only when editing a PR in fix-and-rerun mode (or explicitly asked), update the PR description (never post a comment) to place this table directly above the final attribution line:

```markdown
## Council review

Rounds: 2

| Delegate | Round 1 | Round 2 |
| --- | --- | --- |
| Claude Opus | 7/10 | 9/10 |
| GPT | 8/10 | 10/10 |
| Gemini Pro | 7/10 | 9/10 |
```

Write `no score` if a delegate omits one; never invent a score.
