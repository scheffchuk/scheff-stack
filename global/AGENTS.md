# Global Agent Operating Rules

These defaults apply across all repositories unless a repo-level `AGENTS.md`, `CLAUDE.md`, `PRINCIPLES.md`, or `SECURITY.md` specifies stricter rules.

## Verification & Codebase-as-Memory
- Never declare a task done on compilation alone.
- Run the repo's `pnpm verify` script (or full `typecheck`, `lint`, `test`, and `build` chain) before finishing and report the exact pass/fail output.
- For UI or visual changes, verify the rendered result in a real browser (`agent-browser`) and inspect console/runtime errors instead of pushing QA back to the user.
- **Reach for determinism before prose:** When a thread exceeds 3 human nudges or a failure repeats, encode the fix as a strict type, lint rule, file-path boundary, or test first (and suggest running `/retro`). Only append to `AGENTS.md` or skills when a deterministic check is impossible.
- **Clean code & doc hygiene:** Do not write prose code comments that explain code or justify shortcuts—only link an external `https://` URL when documenting an upstream bug or spec. Never commit stray `.md` notes outside intentional docs.
- **Lift boundaries into file names:** Follow repo path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`, `src/hooks/**`) so runtime, security, and performance constraints are obvious and mechanically linted.
- **Prefer small in-house typed utilities:** Write small, strictly typed, tested helpers instead of adding tiny single-purpose npm packages (keep battle-tested libraries for crypto, auth, and DB drivers).

## Autonomy & Escalation
- Own tasks end-to-end. Do not stop for routine confirmations ("should I run tests?", "should I fix the lint error?").
- Escalate early and concisely only when a product decision, destructive action, or security boundary is genuinely ambiguous.
- Respect `PRINCIPLES.md`, `DESIGN.md`, and `SECURITY.md` whenever present in a repository.

## PRs, Lifecycle & Hygiene
- **Default PR shipping (`ship-pr`):** Ship non-trivial PRs with `ship-pr` (stops ready and unmerged); merge unattended only on explicit `full-send` when permitted by the repo's `AGENTS.md`.
- **Merge & review defaults:** Never auto-merge feature PRs on Flagship repos unless explicitly permitted by that repo's `AGENTS.md`. For cross-provider reviews (`ship-pr` / `council`), pick distinct flagship providers at high reasoning effort from `orchestrator_capabilities` when available.
- **GitHub PR comments:** Prefix every agent-authored GitHub comment, review reply, or thread-dismissal explanation (never PR descriptions or commits) with `> [!NOTE]` and `> 🤖 **<model> responding on behalf of <user>**`, scrub secrets/PII, lead with the conclusion, and resolve threads only after posting succeeds.
- **Repo onboarding:** Run `/repo-setup` in `playground` or `flagship` mode when onboarding or promoting a repository.
- Keep diffs scoped, delete dead code left behind by refactors, and do not leave untracked scratch files or stale worktrees behind.
