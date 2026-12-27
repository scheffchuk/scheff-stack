---
name: takeover
description: Take over and finish someone else's PR, branch, or agent thread while preserving original contributor credit and verifying end-to-end. Trigger when the user asks to "take over" a PR, branch, or thread.
disable-model-invocation: true
---

# Takeover

Take ownership of finishing the original goal while preserving original contributor credit. Treat the handoff as context, not proof — never defend an implementation just because another agent or contributor already built it.

## 1. Inherit & Audit

- Read the source PR, branch, or thread, including review comments and later user corrections.
- Resolve the handoff to the actual code and current head, accounting for uncommitted work.
- For a replacement PR, import the original commits onto a new branch and add your fixes separately. Honor an explicitly requested in-place or stacked continuation instead. Never overwrite unrelated work or mutate the original PR without authorization.

## 2. Preserve Credit

- Keep Git authorship and existing `Co-authored-by` trailers intact.
- Credit original contributors in the PR description and link the original PR.
- If the work will be squashed, preserve human author/co-author credit in the merge commit using verified identities rather than guessed emails. Model attribution never substitutes for contributor credit.

## 3. Modernize, Simplify & Verify

- Run `modernize` against the intended base branch and current architecture.
- Rework only what is needed to deliver the original goal; simplify without dropping intended behavior. Recheck the source PR before finishing in case it improved concurrently.
- Independently verify the original failure and realistic user workflows (green mocked tests do not prove the UX works). Explicitly state anything left unverified.

## 4. Ship & Report

- When finishing with a PR, use `file-pr` to open or update it, then `babysit-pr` through CI and review bots. Use the `🤖` attribution callout from `AGENTS.md` for replies. Merge or close the original PR only when explicitly authorized.
- Report: what you inherited, what you changed, how you verified it, how credit was preserved, and any remaining decision.
