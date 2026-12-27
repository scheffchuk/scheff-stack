# Weekly & Monthly Autonomous Routines

Standard staggered schedule for active **Flagship** T3 Code projects (`freshSession: true`, `bindToCurrentThread: false`). Skip routines on Playground repos. Every routine must pass `pnpm verify` and exit cleanly without opening a PR when nothing actionable changed.

## 1. Weekly Dependency & Hygiene Sweep (Sundays, staggered by 30 min)

```text
Run the weekly dependency and hygiene sweep for <repo>:
1. Read PRINCIPLES.md (or PRODUCT.md), DESIGN.md, and SECURITY.md.
2. Check `pnpm outdated` and `pnpm audit`; apply safe patch/minor updates on a new branch (skip breaking majors unless trivial and verified).
3. Run `pnpm doctor` (and `pnpm knip` if present) and fix any clear error-level or high-signal findings.
4. Run `pnpm verify` and confirm exit code 0.
5. Open a concise PR only if there are verified improvements; otherwise exit cleanly without creating a PR.
```

## 2. Weekly Security / Authz Audit (Mid-week, e.g. Wed 03:00)

```text
Run the weekly code health and security audit for <repo>:
1. Read SECURITY.md and PRODUCT.md / PRINCIPLES.md.
2. Run `pnpm doctor` and inspect any error or high-signal findings.
3. Audit all public queries, mutations, actions, and API routes against SECURITY.md, verify client/server path boundaries, and check authorization test coverage.
4. If there are safe, high-signal fixes or missing tests, implement them on a new branch, run `pnpm verify` to exit 0, and open a concise PR. If clean, report green and exit without opening a PR.
```

## 3. Weekly UI & Link Smoke Canary (Mid-week, e.g. Thu 03:00)

```text
Run the weekly link and UI smoke canary for <repo>:
1. Check critical outbound/catalog links for 404/5xx/timeouts where applicable.
2. Start the local dev server and use `agent-browser` to verify core routes at desktop and mobile viewports with zero console/runtime errors.
3. If everything passes, report green and stop. If real regressions are found, open a focused fix PR passing `pnpm verify` or document the exact failures clearly.
```

## 4. Monthly Doc & Skill Rot Audit (1st Monday, e.g. 03:00)

```text
Run the monthly doc and skill rot audit for <repo>:
1. Inspect AGENTS.md, PRINCIPLES.md (or PRODUCT.md), SECURITY.md, and any repo-local skills or markdown docs.
2. Delete or tighten stale rules:
   - Remove prose rules in AGENTS.md that are now enforced deterministically by types, Oxlint, or tests.
   - Flag or convert any recurring prose rule that can be turned into a strict lint rule or path boundary.
   - Remove stale file paths, deleted symbol names, model-specific workarounds from older generations, and unsolicited .md files outside allowlisted docs.
3. Check for newly accumulated prose code comments or lint-disable bypasses and remove them if safe.
4. Inspect the past 30 days of `fix:` and `revert:` commits (`git log --since="30 days ago" -E --grep="^(fix|revert)|Revert" --oneline`); when a bug class repeats or bypassed existing checks, encode a concrete Oxlint rule, strict type, path boundary, or regression test so it cannot recur.
5. Run `pnpm verify` and confirm exit code 0.
6. Open a concise cleanup PR only if meaningful rot was removed or new guardrails were added; otherwise report clean and exit without creating a PR.
```
