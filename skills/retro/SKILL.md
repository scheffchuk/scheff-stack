---
name: retro
description: Conduct a retrospective on a coding session to turn repeated mistakes into deterministic checks or sharper skills.
disable-model-invocation: true
---

# Retrospective

Audit a coding session (defaulting to the current one) and propose concrete improvements to the coding agent's environment—always preferring deterministic checks over prose.

## Steps

1. Read and follow `writing-for-agents` before proposing any edits to `AGENTS.md` or skills.
2. Inspect the session transcript or commits for repeated mistakes, >3-turn friction, wasted tool calls, or missed bugs.
3. Classify every candidate using the **Fix Ladder** (pick the lowest rung that prevents recurrence):
   - **Rung 1 — Architecture / Types:** Make the invalid state unrepresentable or lift the boundary into file paths (`*.server.ts`, `*.client.ts`, `*.hot.ts`).
   - **Rung 2 — Automated Checks:** Wire or tighten `pnpm verify`, built-in Oxlint rules (`oxlint --deny-warnings`, `import/no-nodejs-modules`, `no-restricted-imports`, `ban-ts-comment`), `react-doctor`, or CI. Check `package.json` and `.github/workflows/` first so unwired checks are fixed rather than reinvented.
   - **Rung 3 — Behavioral Test:** Add a regression or invariant test at the real seam where the bug occurred.
   - **Rung 4 — Navigation & Docs (Last Resort):** Only when mechanical enforcement is impossible, add a concise pointer or judgment rule in `AGENTS.md` (keep under 120 lines), `PRINCIPLES.md`, `DESIGN.md`, `SECURITY.md`, or a skill.
4. Also hunt for **deletions & economy wins**:
   - **No-ops & prose rot:** Delete rules in `AGENTS.md` or skills now enforced by types/lint/tests, or sentences that don't change model behavior.
   - **Tool & information access:** Missing read-only telemetry/MCPs, expensive redundant tool calls, or missing verification commands.
   - **Skill triggers:** Sharpen a skill's `description` only if it failed to fire when it should have.
5. Present the ranked candidates to the user (severity first) before applying edits unless asked to fix directly.
