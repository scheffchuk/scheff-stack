---
name: catch-up
description: Re-enter an old thread with minimal cognitive load by checking live GitHub/base state, recommending DROP or CONTINUE in a 15-second ELI5, and applying cleanup/modernization only when explicitly authorized. Trigger when the user says "catch up" or "catch me up".
disable-model-invocation: true
---

# Catch Up

**Read-only by default.** A plain `"catch up"` or `"catch me up"` inspects live GitHub and branch state and returns a 15-second ELI5 with a clear **DROP** or **CONTINUE** recommendation. Never close PRs/issues, comment on teammate PRs, force-push, or settle the thread unless the user explicitly asks to apply cleanup/modernization (e.g., `"catch up --apply"`, `"catch up and clean up"`, or confirms your recommendation). Never merge or close a teammate's PR. Use the `🤖` attribution callout from `AGENTS.md` for every GitHub comment.

## 1. Verify Against Live State (Read-Only)

Fetch latest `origin` and verify against live GitHub and the current default branch:

- Was our PR already merged or closed?
- Does the problem still exist on the default branch (not fixed, removed, or obsoleted)?
- Is a teammate already further along (merged fix or further-along open PR)?
- Is the work still meaningful enough to deserve the user's attention?

Recommend **DROP** only when the evidence is clear. Recommend **CONTINUE** when the work still matters or when dropping is borderline.

## 2. Default Report — 15-Second ELI5

Leave PRs, branches, and thread state untouched and report concisely:

- **Recommendation:** `DROP` or `CONTINUE` (one-line reason with live evidence).
- **What this is:** one sentence on the problem and whether it still matters.
- **Where it's at:** PR/issue link, what is built, base drift/rework status, and live CI/review state.
- **What's left:** 1–3 bullets on actual blockers or remaining work.
- **Next step:** one concrete action to approve (e.g., "Reply `yes` to close PR #X and settle" or "Reply `yes` to rebase and modernize").

## 3A. Apply DROP (Only When Explicitly Authorized)

1. **Close:** Close this thread's open PR(s) and obsolete issues we opened with a one-line reason. If closing in favor of a teammate's *open* PR, leave the shared bug/feature issue open for their PR to close.
2. **Notify:** If closed in favor of a teammate's open PR, comment on their PR (using the `🤖` attribution callout from `AGENTS.md`) linking our closed PR and asking them to let the user know directly if theirs will not merge.
3. **Clean up:** Stop task-started processes and resources strictly by recorded handle (task ID, PID after checking command line, exact DB/branch name) — never by port, process name, or pattern. Leave shared data, unhandled items, and user-owned dirty worktree files untouched and note them. In T3 Code, call `unwatch_pull_request` if watching.
4. **Settle:** If every close and comment succeeded, call `t3_thread_organize` with `settle` as your final tool call in T3 Code, then post a brief receipt. On any failure, report the blocker and leave the thread unsettled.

## 3B. Apply CONTINUE (Only When Explicitly Authorized)

1. **Modernize:** Run `modernize` on the PR/branch (use a disposable worktree if the active one has uncommitted user edits; with no PR yet, rebase a clean local branch onto latest base and leave dirty edits untouched). If the goal holds but the design no longer fits, stop before pushing and describe the smallest credible rewrite.
2. Post the updated 15-second ELI5 with the new head SHA and live CI/review state.
