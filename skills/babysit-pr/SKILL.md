---
name: babysit-pr
description: Monitor a PR through CI and review bots, fix verified issues, enforce WIP-on-pushback, and stop when ready. Use when asked to watch or babysit a PR.
---

# Babysit PR

## Waiting

Never write manual polling or `sleep` loops. Keep one watcher per PR:

- **In T3 Code:** Handle current checks and comments first, then call `watch_pull_request` and end your turn. Call `unwatch_pull_request` before handing off, blocking, or asking the user a question.
- **Outside T3 Code:** Wait on CI with `gh pr checks <pr> --watch --fail-fast`, then inspect reviews/threads with `gh pr view <pr> --json state,isDraft,mergeStateStatus,reviewDecision,reviews,comments`.

Rules while watching:
- **Silent no-op wakeups:** If a wake requires no action, end your turn silently — never post "still waiting".
- **GraphQL rate-limit fallback:** Check `gh api rate_limit --jq .resources.graphql`; when GraphQL is low, fall back to REST (`gh api repos/<owner>/<repo>/pulls/<n>` and `.../commits/<sha>/check-runs`).

## Reviews & CI

- Act only on checks and comments newer than the latest push.
- Verify every bot finding against the actual code before editing; separate real breaks from CI flakes.
- Read `.macroscope/check-run-agents/*.md` if present before replying to Macroscope findings.
- **Gating vs. advisory bots:** Wait on gating review bots configured in the repo (e.g., Greptile, Macroscope). Treat CodeRabbit as advisory: fix real bugs it catches, but never wait for it or hold readiness on it.
- Dismiss false positives or low-value asks with a concise written reason (using the `🤖` attribution callout from `AGENTS.md`) and resolve the thread only after posting succeeds.
- **Scope-creep circuit breaker:** Prefer deleting or narrowing code over adding helpers, caches, or options. Prove every fix before pushing and keep a permanent test only if it clears the repo's testing bar. Check `git diff --shortstat <base>` after edits — if review fixes start growing the PR meaningfully, stop immediately, unwatch, and ask the user.

## WIP on Pushback

If the PR is open and the user pushes back in any way (disagrees, questions the diff, or asks for changes), mark it WIP immediately before investigating or editing:

1. Convert to draft (`gh pr ready --undo`) and prefix the title with `WIP:`.
2. Verify auto-merge is disabled and the PR is not in a merge queue. (If already merged or closed, stop and report immediately.)
3. Keep draft + `WIP:` while iterating or if handing back unresolved. Once resolved and pushed, remove `WIP:` and mark ready (`gh pr ready`) so CI and review bots run before stopping at the gate.

## Base Branch & Readiness

- Always run `git fetch` and inspect the base branch before declaring ready or merging (`watch_pull_request` alerts on `DIRTY` conflicts, not `BEHIND`). Rebase with `--force-with-lease` and re-verify if `BEHIND`, `DIRTY`, or if new base commits touch files in this PR.
- If another PR makes this one obsolete, unwatch, report concrete evidence, and ask before closing unless closure was explicitly authorized.
- **Merge boundary:** Never merge unless explicitly authorized (e.g., via `full-send` on a repo whose `AGENTS.md` permits it); otherwise unwatch and report the PR ready with head SHA, check status, review summary, and explicit confirmation that it remains open and unmerged.
