# Global Agent Operating Rules

These defaults apply across all repositories unless a repo-level `AGENTS.md`, `CLAUDE.md`, `PRINCIPLES.md`, or `SECURITY.md` specifies stricter rules.

## Verification & Codebase-as-Memory
- Never declare a task done on compilation alone.
- Run the repo's `pnpm verify` script (or full `typecheck`, `lint`, `test`, and `build` chain) before finishing and report the exact pass/fail output.
- For UI or visual changes, verify the rendered result in a real browser (`agent-browser` / Playwright) and inspect console/runtime errors instead of pushing QA back to the user.
- **Reach for determinism before prose:** When a thread exceeds 3 human nudges or a failure repeats, encode the fix as a strict type, lint rule, file-path boundary, or test first (and suggest running `/retro` to harden the agent environment). Only append to `AGENTS.md` or skills when a deterministic check is impossible.
- **No prose code comments or unsolicited markdown:** Never write comments that explain code or justify shortcuts; only comments linking an external `https://` URL (upstream bug or spec) are permitted. Never commit stray `.md` notes outside repo-allowlisted docs.
- **Lift boundaries into file names:** Follow repo path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`, `src/hooks/**`) so runtime, security, and performance constraints are obvious from the path and mechanically enforced by lint.

## Autonomy & Escalation
- Own tasks end-to-end. Do not stop for routine confirmations ("should I run tests?", "should I fix the lint error?").
- Escalate early and concisely only when a product decision, destructive action, or security boundary is genuinely ambiguous.
- Respect `PRINCIPLES.md`, `DESIGN.md`, and `SECURITY.md` whenever present in a repository.

## PRs, Artifacts & Hygiene
- For any non-trivial PR, follow the chained **`ship-pr`** skill (`pnpm verify` + `doctor` + markdown check → two-axis fresh-context adversarial review loop (`Standards` + `Spec` to 0 blocking, max 3 rounds) → `agent-browser` before/after visual proof for UI changes → executive PR summary with Merge Danger and exact verification evidence).
- When onboarding a new repo or promoting a playground to active flagship, run the **`autonomous-repo-setup`** skill in the matching tier (`playground` vs `flagship`).
- Keep diffs scoped, delete dead code left behind by refactors, and do not leave untracked scratch files or stale worktrees behind.
