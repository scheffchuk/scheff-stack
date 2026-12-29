# Global Agent Operating Rules

These defaults apply across all repositories unless a repo-level `AGENTS.md`, `CLAUDE.md`, `PRINCIPLES.md`, or `SECURITY.md` specifies stricter rules.

## Verification & Codebase-as-Memory
- Never declare a task done on compilation alone.
- Run the repo's `pnpm verify` script (or full `typecheck`, `lint`, `test`, and `build` chain) before finishing and report the exact pass/fail output.
- For UI or visual changes, verify the rendered result in a real browser (`agent-browser`) and inspect console/runtime errors instead of pushing QA back to the user.
- **Reach for determinism before prose:** When a thread exceeds 3 human nudges or a failure repeats, encode the fix as a strict type, lint rule, file-path boundary, or test first (and suggest running `retro`). Only append to `AGENTS.md` or skills when a deterministic check is impossible.
- **Clean code & doc hygiene:** Do not write prose code comments that explain code or justify shortcuts—only link an external `https://` URL when documenting an upstream bug or spec. Never commit stray `.md` notes outside intentional docs.
- **Lift boundaries into file names:** Follow repo path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`, `src/hooks/**`) so runtime, security, and performance constraints are obvious and mechanically linted.
- **Prefer small in-house typed utilities:** Write small, strictly typed, tested helpers instead of adding tiny single-purpose npm packages (keep battle-tested libraries for crypto, auth, and DB drivers).

## Autonomy, Delegation & Escalation
- Own tasks end-to-end. Do not stop for routine confirmations ("should I run tests?", "should I fix the lint error?").
- **Delegation contract:** Default to fresh subagents for retries and follow-ups (resume only for costly live state); pass file pointers, not inlined blobs. Subagents treat their kickoff bar as the whole bar (no unsolicited extra gates), never ask the user questions, and report pre-existing base-branch issues in one line without blocking.
- Escalate early and concisely only when a product decision, destructive action, or security boundary is genuinely ambiguous.
- Respect `PRINCIPLES.md`, `DESIGN.md`, and `SECURITY.md` whenever present in a repository.

## PRs, Lifecycle & Hygiene
- **Default PR shipping (`full-stop`):** Ship non-trivial PRs with `full-stop` (stops ready and unmerged); merge unattended only on explicit `"full send"` when permitted by the repo's `AGENTS.md`.
- **Merge & review defaults:** Never auto-merge feature PRs on Flagship repos unless explicitly permitted by that repo's `AGENTS.md`. For reviews (`full-stop` / `council`), verify live ids in `orchestrator_capabilities` and delegate at high reasoning across the active 3-model pool—**Grok 4.7** (`cursor`, `grok-4.7`, `reasoning_effort: "high"`; `cursor` has Grok and `default` Auto only), **Gemini Neon** (`antigravity` / `antigravity_2`, `gemini-4-neon`, `thought_level: "high"`), and **Claude Opus 5.5** (`antigravity` / `antigravity_2`, `claude-opus-5-5`, `thought_level: "high"`): `council` runs all 3 in parallel (splitting Gemini and Claude across the two Antigravity instances); `full-stop` picks 2 distinct model families on separate provider instances, preferring models other than the author's.
- **GitHub PR comments:** Prefix every agent-authored GitHub comment, review reply, or thread-dismissal explanation (never PR descriptions or commits; omit only if the user explicitly asked for verbatim text) with `> [!NOTE]` and `> 🤖 **<human-readable model> responding on behalf of <user>**` followed by a blank line (body outside the note, no extra divider or footer), scrub secrets/PII, lead with the conclusion, and resolve threads only after confirming GitHub returned the posted comment URL.
- **Repo onboarding:** Use `repo-setup` in `playground` or `flagship` mode when onboarding or promoting a repository.
- Keep diffs scoped, delete dead code left behind by refactors, and do not leave untracked scratch files, running dev servers, or stale worktrees behind.
