# Global Agent Operating Rules

These defaults apply across all repositories unless a repo-level `AGENTS.md`, `CLAUDE.md`, `PRINCIPLES.md`, or `SECURITY.md` specifies stricter rules.

## Verification Before Done
- Never declare a task done on compilation alone.
- Run the repo's `pnpm verify` script (or full `typecheck`, `lint`, `test`, and `build` chain) before finishing and report the exact pass/fail output.
- For UI or visual changes, verify the rendered result in a real browser (`agent-browser` / Playwright) and inspect console/runtime errors instead of pushing QA back to the user.
- If a failure repeats or a repo lacks a check for a bug class you just hit, add or tighten the test/check instead of patching only the symptom.

## Autonomy & Escalation
- Own tasks end-to-end. Do not stop for routine confirmations ("should I run tests?", "should I fix the lint error?").
- Escalate early and concisely only when a product decision, destructive action, or security boundary is genuinely ambiguous.
- Respect `PRINCIPLES.md`, `DESIGN.md`, and `SECURITY.md` whenever present in a repository.

## PRs, Artifacts & Hygiene
- For any non-trivial PR, follow the chained **`ship-pr`** skill (`pnpm verify` + `doctor` → fresh-context adversarial review-fix loop to 0 blocking findings, max 3 rounds → `agent-browser` before/after visual proof for UI changes → executive PR summary with decisions, Mermaid flow diagram when helpful, and exact verification evidence).
- When onboarding a new repo or promoting an existing repo to active flagship, run the **`autonomous-repo-setup`** skill.
- Keep diffs scoped, delete dead code left behind by refactors, and do not leave untracked scratch files or stale worktrees behind.
