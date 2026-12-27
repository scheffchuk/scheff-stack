---
name: ship-pr
description: End-to-end PR shipping chain — deterministic verification (pnpm verify + doctor + markdown allowlist), two-axis fresh-context adversarial review-fix loop (Standards + Spec to 0 blocking, max 3 rounds), agent-browser visual proof for UI changes, and an executive PR summary with Merge Danger (door + blast radius). Use before opening or updating any non-trivial PR, or when asked to "ship this PR", "review and open PR", or "run ship-pr".
---

# Ship PR — Chained Verification & Review Loop

Run these 4 gates in order before declaring any non-trivial PR ready for human merge. Do not skip gates or declare victory on compilation alone.

## Gate 1 — Deterministic Verification

1. Run `pnpm verify` (or the repo's full `typecheck`, `lint`, `test`, and `build` chain). Must exit `0` with zero warnings (`oxlint --deny-warnings`).
2. If the repo has a `doctor` script (`react-doctor`), run it and resolve any error-level findings introduced by your diff.
3. Check for unsolicited markdown: if `pnpm check:md` exists, run it; otherwise inspect `git diff --name-only --no-renames --diff-filter=A <base>...HEAD` and `git ls-files --others --exclude-standard` and remove any stray `.md`/`.mdx` notes outside allowlisted docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `PRINCIPLES.md`, `PRODUCT.md`, `DESIGN.md`, `SECURITY.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE.md`, `docs/**`, `.github/**`, `skills/**`).
4. Do not proceed to Gate 2 while any deterministic check fails.

## Gate 2 — Two-Axis Adversarial Review-Fix Loop (Binary Bar, Max 3 Rounds)

Spawn **two parallel fresh-context reviewers** (`delegate_task` with `role: "review"`, or fresh review subagents with no shared author context—cross-provider when available) so neither axis masks the other:

Provide both reviewers with the complete diff (`git diff <base>...HEAD`), commit list (`git log <base>..HEAD --oneline`), and any new untracked files.

### Axis 1 — Standards Reviewer

Provide pointers to `SECURITY.md`, `PRINCIPLES.md` / `PRODUCT.md`, `DESIGN.md`, and `CODING_STANDARDS.md` (if present), plus the **Fowler Smell Baseline** below (skip anything tooling/Oxlint already enforces; documented repo standards always override the baseline; smells are labeled as judgment calls):

- **Mysterious Name** — name hides what it does or holds → rename.
- **Duplicated Code** — same logic shape repeated across hunks/files → extract shared shape.
- **Feature Envy** — method reaches into another object's data more than its own → move onto that data.
- **Data Clumps** — same fields/params travel together → bundle into one type.
- **Primitive Obsession** — raw primitive standing in for a domain concept → give it a small type.
- **Repeated Switches** — same switch/if-cascade recurs → polymorphism or shared map.
- **Shotgun Surgery** — one logical change scatters edits across many files → gather into one module.
- **Divergent Change** — one module edited for unrelated reasons → split by reason to change.
- **Speculative Generality** — unused abstraction/hooks/params → delete and inline.
- **Message Chains** — long `a.b().c().d()` navigation → hide behind one method.
- **Middle Man** — wrapper that only delegates → cut and call directly.
- **Refused Bequest** — subclass ignores/overrides most inherited behavior → use composition.

Classify Standards findings into:
- **BLOCKING:** Security/authz violations (`SECURITY.md`), broken client/server path boundaries, prose code comments justifying shortcuts, inline lint/TS suppressions without an external `https://` URL, unsolicited markdown/rule bloat, design/taste violations (`PRINCIPLES.md` / `DESIGN.md`), or serious maintainability slop.
- **NON-BLOCKING:** Optional style nits or minor baseline smell suggestions (never loop on these).

### Axis 2 — Spec Reviewer

Provide the original task goal, spec, or acceptance criteria.

Classify Spec findings into:
- **BLOCKING:** Missing or partial requirements, broken edge cases, wrong behavior relative to the goal, unrequested scope creep, or missing tests for new behavior (prefer property-based/state-transition invariants for settled authz, billing, or state-machine logic).
- **NON-BLOCKING:** Minor polish ideas outside the spec.

### Aggregation & Loop Rule

- Report `Standards` and `Spec` findings separately—do not merge or rerank across axes.
- Overall **VERDICT** is `PASS` only when **both** axes report `0 BLOCKING`; otherwise `CHANGES_REQUESTED`.
- On `CHANGES_REQUESTED`: fix every BLOCKING finding, re-run `pnpm verify`, and run a fresh re-check with the prior findings + updated diff. When a blocking issue exposes a repeatable failure mode, add a lint rule, type constraint, or test rather than a prose comment.
- **Hard cap: 3 rounds.** If still not `PASS` after round 3, stop and escalate the remaining trade-off or blocker to the user instead of burning tokens.

## Gate 3 — Visual Proof (Required for Any UI / Visual / Interaction Change)

If the PR changes rendered UI, layout, styling, or user flows:
1. Run the app locally and open the affected routes in `agent-browser`.
2. Exercise the changed flow interactively at **desktop** and **mobile** viewports.
3. Confirm **zero console errors and zero uncaught page errors**.
4. Capture **before/after screenshots** (or **after** screenshots for net-new screens) to attach or reference in the PR so the user can visually verify in 15 seconds without reading raw diff lines.

*(Skip Gate 3 for pure backend/config/docs PRs, and state `N/A — no UI changes` in the PR.)*

## Gate 4 — Open PR with Executive Evidence

Push your branch and open the PR with this structure (keep prose brief):
1. **What Changed & Why:** Smallest visual that makes the change obvious (a component tree, call tree, or file tree `diff`, or a short Mermaid diagram for multi-component/backend/auth flows) + key decisions.
2. **Merge Danger:**
   - **Door:** `one-way` or `two-way` (note why if hard to reverse: schema migration, destructive action, public API contract).
   - **Blast Radius:** One-word scope (e.g., `Isolated`, `Route`, `Auth`, `Global`) + concrete ramifications to watch.
3. **Visual Proof / Evidence:** Before/after screenshots or execution evidence (desktop + mobile, console error count = 0; or `N/A — no UI changes`).
4. **Adversarial Review Sign-Off:** Rounds run (e.g., `2/3`), separate `Standards` and `Spec` axis outcomes, blocking issues caught & resolved, final `0 blocking` verdict.
5. **Verification Output:** Exact pass results for `pnpm verify`, `pnpm doctor`, markdown allowlist check, and test counts.

## Merge Boundary
- **Never auto-merge** feature PRs on flagship repos (`whimsy-supply`, `echo-caption-oss`)—leave ready for 1-click human merge once GitHub Actions CI passes.
- Clean up any temporary scratch files before pushing.
