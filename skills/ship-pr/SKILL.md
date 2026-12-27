---
name: ship-pr
description: End-to-end "full stop" PR shipping chain — deterministic verification (pnpm verify + doctor + check:md), two-axis fresh-context adversarial review loop (Standards + Spec to 0 blocking with scope-creep guardrails), agent-browser visual proof, problem-first PR filing (file-pr), and CI/review-bot babysitting (babysit-pr) without merging. Trigger on "ship this PR", "review and open PR", "run ship-pr", or "full stop".
---

# Ship PR — Full-Stop Verification, Review & Babysit Loop

Run these 5 gates in order to take a change from local code to a green, review-ready PR without merging. Never merge, enable auto-merge, enter a merge queue, or push directly to the default branch.

## Permissions

- You may create a branch, commit, rebase, `--force-with-lease` on this task's branch, and run direct proof checks (repro scripts, browser, dev server) without asking first.
- Disable any existing auto-merge and remove the PR from any merge queue before starting and before each push.

## Gate 1 — Deterministic Verification

1. Run `pnpm verify` (or the repo's full `typecheck`, `lint`, `test`, and `build` chain). Must exit `0` with zero warnings (`oxlint --deny-warnings`).
2. If the repo has a `doctor` script (`react-doctor`), run it and resolve any error-level findings introduced by your diff.
3. Run the repo's markdown allowlist check (`pnpm check:md`) and lint-disable check (`pnpm check:lint-disable`) if present; otherwise verify no unsolicited `.md`/`.mdx` files or raw `(eslint|oxlint)-disable` directives were added.
4. Commit your candidate changes on the task branch (or confirm `git status` is clean) before Gate 2 so reviewers see the exact candidate SHA rather than missing staged/unstaged edits. Fix all Gate 1 failures before starting Gate 2.

## Gate 2 — Two-Axis Adversarial Review-Fix Loop (Binary Bar)

Spawn **two parallel fresh-context read-only reviewers** (`delegate_task` with `role: "review"`, no subagents — cross-provider per `AGENTS.md` when available; outside T3 Code, use native read-only subagents) so neither axis masks the other. Record `git rev-parse HEAD` and `git status --porcelain` before and after each round to confirm reviewers left the working tree untouched.

Provide both reviewers the complete diff (`git diff <base>...HEAD`), commit list (`git log <base>..HEAD --oneline`), and Gate 1 check results. Ask both to assign stable finding IDs (`S1`, `S2` for Standards; `P1`, `P2` for Spec).

### Axis 1 — Standards Reviewer

Provide pointers to `SECURITY.md`, `PRINCIPLES.md` / `PRODUCT.md`, `DESIGN.md`, and `CODING_STANDARDS.md` (if present), plus the **Fowler Smell Baseline** (skip anything Oxlint/tooling already enforces; documented repo standards always override the baseline; smells are judgment calls):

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

Instruct the reviewer to actively **flag redundant or low-value tests for deletion or trimming**, and classify findings as:
- **BLOCKING:** Security/authz violations (`SECURITY.md`), broken client/server path boundaries, prose code comments justifying shortcuts, inline lint/TS suppressions without an external `https://` URL, unsolicited markdown/rule bloat, design/taste violations (`PRINCIPLES.md` / `DESIGN.md`), or serious maintainability slop.
- **NON-BLOCKING:** Optional style nits or minor smell suggestions (never loop on these).

### Axis 2 — Spec Reviewer

Provide the original task goal, spec, or acceptance criteria. Instruct the reviewer to **only request a permanent test when naming a realistic regression that existing checks miss** (do not block narrow fixes, rare edge cases, or UI polish backed by direct proof; prefer property-based/state-transition invariants for settled authz, billing, or state-machine logic).

Classify findings as:
- **BLOCKING:** Missing or partial requirements, broken edge cases callers will hit, wrong behavior relative to the goal, unrequested scope creep, or missing permanent test for a named realistic regression that existing checks miss.
- **NON-BLOCKING:** Minor polish ideas or bare "add a test" asks outside the bar above.

### Aggregation, Scope-Creep Guard & Loop Rules

- **Wait before editing:** Verify findings against the code as they arrive, but **do not edit files until both reviewers finish the round**.
- **Separate axes:** Report `Standards` and `Spec` findings separately — never merge or rerank across axes. Verdict is `PASS` only when **both** axes report `0 BLOCKING`.
- **Smallest fix & temporary proof:** Prefer deleting or narrowing code over adding helpers, caches, or options. Prove every fix directly; delete temporary repro tests unless they clear the repo's testing bar. When a blocking issue exposes a repeatable failure mode, encode a lint rule, type constraint, or permanent test instead of a prose comment.
- **Scope-creep circuit breaker:** After applying fixes, re-run `pnpm verify` and `git diff --shortstat <base>`. If the PR starts growing meaningfully from review changes, stop immediately and check with the user before continuing.
- **Scoped follow-up rounds & early exit:** On rounds 2+, send fresh reviewers the original brief, what you fixed or disputed (with evidence), and the diff since the last round — instruct them to check **only open finding IDs and changed code**, marking each prior ID `resolved` or `still open: <reason>`. Stop early if your edits were only docs, formatting, or deleting redundant tests.
- **Risk-scaled round cap:** Up to **3 rounds** by default; up to **5 rounds** for security, auth, permissions, data loss, or concurrency. Hitting the cap is not approval — stop and escalate the remaining trade-off or blocker to the user.

## Gate 3 — Visual Proof (Required for Any UI / Visual / Interaction Change)

If the PR changes rendered UI, layout, styling, or user flows:
1. Run the app locally and open affected routes in `agent-browser`.
2. Exercise the changed flow interactively at **desktop** and **mobile** viewports.
3. Confirm **zero console errors and zero uncaught page errors**.
4. Capture **before/after screenshots** (or **after** screenshots for net-new screens) to include in the PR.

*(Skip Gate 3 for pure backend/config/docs PRs and state `N/A — no UI changes` in the PR.)*

## Gate 4 — Pre-Push Secret Check & File/Update PR (`file-pr`)

Clean up any temporary scratch files or deleted repro scripts, rebase onto the latest fetched base branch if needed (re-running Gate 1—and a quick delta re-check if conflict resolution changed logic—after any rebase), run a pre-push secret scan on outgoing commits (`gitleaks detect --no-banner` when installed, or inspect `git diff <base>...HEAD` for keys/tokens/credentials), push, and invoke **`file-pr`** to open a real (non-draft) PR — or update the existing PR — with problem-first framing, Merge Danger, verification/visual proof, review sign-off, secret scrub, and model attribution.

## Gate 5 — Babysit to Ready & Hand Off (`babysit-pr`)

Invoke **`babysit-pr`** to monitor CI and review bots until the PR is green, up to date with base (`git fetch`), mergeable, not draft/`WIP:`, auto-merge is off, and all gating bot/human requests are resolved. Enforce **WIP on pushback** immediately if the user questions or pushes back on the PR.

Once ready, stop watching (`unwatch_pull_request` when in T3 Code) and hand off with: clickable PR link, head SHA, readiness state, proof, review outcome, Merge Danger summary, and explicit confirmation that the PR is open and unmerged.
