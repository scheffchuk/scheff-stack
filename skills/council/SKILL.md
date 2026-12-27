---
name: council
description: Run a parallel 3-provider read-only code review council (high reasoning effort) and loop until all delegates reach the target score. Trigger when the user says "council" or "council N".
---

# Council

Before starting a round, address outstanding PR comments, fix known issues, and run deterministic checks (`pnpm verify`).

## Delegates

Spawn **three parallel read-only delegates** via `delegate_task` (`role: "review"`, no subagents) — one flagship model from each of three different providers at high reasoning effort, using the models configured in `AGENTS.md` or explicitly named by the user.

For code reviews or `council N`, ask each delegate for a score out of 10 plus actionable findings:
- Instruct delegates to find real bugs, broken callers, security/boundary issues, and mismatches with intent.
- Instruct delegates to flag redundant or low-value tests for deletion, and only ask for a permanent test when naming a realistic regression that existing checks miss (do not deduct points for narrow fixes or UI polish backed by direct proof).

## Running Rounds

- **Wait before editing:** Verify each delegate's findings against the code as results arrive, but **do not edit files until all three delegates finish the round** so siblings never inspect a half-mutated working tree.
- **Smallest fix & scope-creep circuit breaker:** Prefer deleting or narrowing code over adding helpers, caches, or options. Never add tests or abstractions just to chase nits or higher scores. Check `git diff --shortstat <base>` after fixes — if the PR starts growing meaningfully from review changes, stop immediately and check with the user.
- **Scoped follow-up rounds:** Re-run fresh delegates on open findings and changed code only, marking each prior ID `resolved` or `still open: <reason>`, until every delegate meets `N/10` (or approves). Cap at 3 rounds (5 for security, auth, permissions, data loss, or concurrency); stop early if edits were only docs, formatting, or deleting redundant tests.

## Reporting

Report all round outcomes in the thread. If a PR is open, edit the PR description (never post a comment) to place this table directly above the final attribution line:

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
