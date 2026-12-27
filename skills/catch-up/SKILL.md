---
name: catch-up
description: Re-enter an old thread with minimal cognitive load by checking live GitHub/base state, either dropping and cleaning up obsolete work or modernizing and summarizing in 15 seconds. Trigger when the user says "catch up" or "catch me up".
---

# Catch Up

A "catch up" request authorizes closing this thread's own PRs and obsolete issues, posting a teammate handoff comment, rebasing with `--force-with-lease`, cleaning up task-started resources, and settling the thread on Drop. Never merge or close a teammate's PR. Use `leaving-pr-comments` for every GitHub comment.

## 1. Verify Against Live State

Fetch latest `origin` and verify against live GitHub and the current default branch:

- Was our PR already merged or closed?
- Does the problem still exist on the default branch (not fixed, removed, or obsoleted)?
- Is a teammate already further along (merged fix or further-along open PR)?
- Is the work still meaningful enough to deserve the user's attention?

Choose **DROP** only when the evidence is clear. Choose **CONTINUE** when the work still matters or when dropping is borderline.

## 2A. DROP — Close, Notify, Clean Up, Settle

1. **Close:** Close this thread's open PR(s) and obsolete issues we opened with a one-line reason. If closing in favor of a teammate's *open* PR, leave the shared bug/feature issue open for their PR to close.
2. **Notify:** If closed in favor of a teammate's open PR, comment on their PR (using `leaving-pr-comments`) linking our closed PR and asking them to let the user know directly if theirs will not merge.
3. **Clean up:** Stop task-started processes and resources (dev servers, watchers, tunnels, preview processes, temp DBs/branches) strictly by recorded handle (task ID, PID after checking its command line, exact DB/branch name) — never by port, process name, or pattern. Leave shared data, unhandled items, and user-owned dirty worktree files untouched and note them. In T3 Code, call `unwatch_pull_request` if watching.
4. **Settle:** If every close and comment succeeded, call `t3_thread_organize` with `settle` as your final tool call in T3 Code, then post a brief receipt. On any failure, report the blocker and leave the thread unsettled.

## 2B. CONTINUE — Modernize & 15-Second ELI5

1. **Modernize:** Run `modernize` on the PR/branch (use a disposable worktree if the active one has uncommitted user edits; with no PR yet, rebase a clean local branch onto latest base and leave dirty edits untouched). If the goal holds but the design no longer fits, stop before pushing and describe the smallest credible rewrite in the ELI5.
2. **ELI5:** Leave the thread unsettled and summarize in plain English so the user can scan it in 15 seconds (no commit logs or diff play-by-play):
   - **What this is:** one sentence on the problem and why it still matters.
   - **Where it's at:** PR/issue link, what is built, rebase/rework status, and live CI/review state.
   - **What's left:** 1–3 bullets on actual blockers or remaining work.
   - **Next step:** one concrete action or single decision, recommendation first.
