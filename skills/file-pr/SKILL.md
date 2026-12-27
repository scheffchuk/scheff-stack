---
name: file-pr
description: File or update a concise PR leading with the user problem, Merge Danger, explanatory visual/proof, secret scrub, and model attribution. Trigger when opening or updating a PR.
---

# File PR

Check whether a PR for this branch already exists (update it instead of creating a duplicate). Review the full diff against the base branch (`origin/<base>`) to confirm it matches the goal.

## Title

PR titles usually become commit messages. Match the repo's history conventions and explain why the change matters:

- BAD: `perf(server): negotiate permessage-deflate on the websocket`
- GOOD: `perf(server): cut websocket frame size by 70%+ with gzipping`

## Description

Lead with a 1–2 sentence plain-English statement of the user problem and fix — never an implementation inventory:

- BAD: `Removed implicit workspace carry-over from every "new thread" entry point. Deleted buildContextualThreadOptions and the v1 sidebar seed-context machinery.`
- GOOD: `My "new worktree" default was ignored when starting new threads on existing worktrees. Now your configured workspace preference always applies.`

Target **≤40 lines**, dropping empty sections (put long logs/tables in a PR comment and link it):

1. **What Changed & Why:** Problem-first opener above, plus the smallest explanatory visual that clarifies non-trivial scope (file/component/call tree diff or short Mermaid diagram for multi-component/backend/auth flows). For large or multi-file PRs, add a 2–4 bullet review walkthrough + rejected alternatives so the PR is reviewable on mobile without reading raw diffs.
2. **Merge Danger:**
   - **Door:** `one-way` or `two-way` (note why if hard to reverse: schema migration, destructive action, public API contract).
   - **Blast Radius:** One-word scope (`Isolated`, `Route`, `Auth`, `Global`) + concrete watchpoints.
3. **Verification & Visual Proof:**
   - Exact pass results for `pnpm verify`, `pnpm doctor` (if present), and test counts where present.
   - How the fix was proved and the evidence rung reached (`L3: command/test output`, `L4: live app/browser run`, or explicitly `unproven`). For UI changes, attach desktop + mobile screenshots (or short video/GIF for multi-step flows) when you have a way to upload/host them—never paste broken local disk paths; state `N/A — no UI changes` when backend/config/docs only.
   - When no permanent test cleared the repo's bar, write `Tests kept: none` alongside the proof.
4. **Review Sign-Off** *(when reviewed via `full-stop` or `council`)*: Rounds run, separate `Standards` and `Spec` outcomes (or the `council` score table), blocking issues caught and resolved, final verdict.
5. **Attribution footer:** End with `Created with <model> in <harness>.` (include subagent models that wrote code). Use the human-readable model name reported by the harness, runtime info, or model catalog rather than a raw slug; never omit or substitute a known model name because it is unfamiliar or past training cutoff. Use the harness name alone only if no model identity is exposed.

## Submission Guardrails

- **Secret & PII scrub:** Inspect title, description, quotes, and attachments for secrets, tokens, internal URLs, or private details before submitting.
- **Open a real PR (not a draft)** by default so CI and review bots run.
- **GraphQL rate-limit fallback:** If `gh pr create` fails on GraphQL rate limits, open through REST:
  `gh api repos/<owner>/<repo>/pulls -f title=... -f head=... -f base=... -F body=@<file>`.
- **No unrequested follow-up comments:** Edit the PR description rather than spamming comments. Whenever a PR comment is genuinely needed, use the `🤖` attribution callout from `AGENTS.md`.
- If the user also asked to watch or babysit the PR, continue with `babysit-pr`.
