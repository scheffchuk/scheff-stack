---
name: ship-pr
description: End-to-end PR shipping chain — deterministic verification (pnpm verify + doctor + markdown allowlist), fresh-context adversarial review-fix loop (0 blocking issues, max 3 rounds), agent-browser visual proof for UI changes, and an executive PR summary. Use before opening or updating any non-trivial PR, or when asked to "ship this PR", "review and open PR", or "run ship-pr".
---

# Ship PR — Chained Verification & Review Loop

Run these 4 gates in order before declaring any non-trivial PR ready for human merge. Do not skip gates or declare victory on compilation alone.

## Gate 1 — Deterministic Verification

1. Run `pnpm verify` (or the repo's full `typecheck`, `lint`, `test`, and `build` chain). Must exit `0` with zero warnings (`oxlint --deny-warnings`).
2. If the repo has a `doctor` script (`react-doctor`), run it and resolve any error-level findings introduced by your diff.
3. Check for unsolicited markdown: if `pnpm check:md` exists, run it; otherwise inspect `git diff --name-only --no-renames --diff-filter=A <base>...HEAD` and `git ls-files --others --exclude-standard` and remove any stray `.md`/`.mdx` notes outside allowlisted docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `PRINCIPLES.md`, `PRODUCT.md`, `DESIGN.md`, `SECURITY.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE.md`, `docs/**`, `.github/**`, `skills/**`).
4. Do not proceed to Gate 2 while any deterministic check fails.

## Gate 2 — Adversarial Review-Fix Loop (Binary Bar, Max 3 Rounds)

Spawn a **fresh-context reviewer** (`delegate_task` with `role: "review"`, or a fresh review subagent with no shared author context—cross-provider when available) so the diff is audited without author bias.

Provide the reviewer with:
- The original task goal / acceptance criteria
- The complete diff (`git diff <base>...HEAD`) plus any new untracked files
- Pointers to the repo's `SECURITY.md`, `PRINCIPLES.md` / `PRODUCT.md`, and `DESIGN.md`

Require the reviewer to classify findings strictly into:
- **BLOCKING:**
  - Security/authz violations (`SECURITY.md`) or broken client/server path boundaries
  - Broken requirements, edge cases, or missing tests for new behavior (prefer property-based/state-transition invariants for settled authz, billing, or state-machine logic)
  - Prose code comments justifying shortcuts, inline lint/TS suppressions without an external `https://` URL, or unsolicited markdown/rule bloat
  - Design/taste violations (`PRINCIPLES.md` / `DESIGN.md`) or serious maintainability slop
- **NON-BLOCKING:** Optional style nits (never loop on these).
- **VERDICT:** `PASS` (0 blocking) or `CHANGES_REQUESTED`.

**Loop rule:**
- If `CHANGES_REQUESTED`: fix every BLOCKING finding, re-run `pnpm verify`, and run a fresh re-check with the prior findings + updated diff. When a blocking issue exposes a repeatable failure mode, add a lint rule, type constraint, or test rather than a prose comment.
- **Hard cap: 3 rounds.** If still not `PASS` after round 3, stop and escalate the remaining trade-off or blocker to the user instead of burning tokens.

## Gate 3 — Visual Proof (Required for Any UI / Visual / Interaction Change)

If the PR changes rendered UI, layout, styling, or user flows:
1. Run the app locally and open the affected routes in `agent-browser`.
2. Exercise the changed flow interactively at **desktop** and **mobile** viewports.
3. Confirm **zero console errors and zero uncaught page errors**.
4. Capture **before/after screenshots** (or **after** screenshots for net-new screens) to attach or reference in the PR so the user can visually verify in 15 seconds without reading raw diff lines.

*(Skip Gate 3 for pure backend/config/docs PRs, and state `N/A — no UI changes` in the PR.)*

## Gate 4 — Open PR with Executive Evidence

Push your branch and open the PR with this structure:
1. **What Changed & Why:** Concise summary of key decisions (add a short Mermaid diagram for multi-component or backend/auth/API flows).
2. **Visual Proof:** Screenshots / UI check summary (desktop + mobile, console error count = 0).
3. **Adversarial Review Sign-Off:** Rounds run (e.g., `2/3`), blocking issues caught & resolved, final `0 blocking` verdict.
4. **Verification Output:** Exact pass results for `pnpm verify`, `pnpm doctor`, markdown allowlist check, and test counts.

## Merge Boundary
- **Never auto-merge** feature PRs on flagship repos (`whimsy-supply`, `echo-caption-oss`)—leave ready for 1-click human merge once GitHub Actions CI passes.
- Clean up any temporary scratch files before pushing.
