# Weekly & Monthly Autonomous Routines

Standard staggered schedule for active **Flagship** T3 Code projects (`freshSession: true`, `bindToCurrentThread: false`). Skip routines on Playground repos.

## Shared Run Contract

Every routine below must follow these rules:
- **Branch before editing & prevent duplicate PRs:** Check if an open PR already exists for the routine's deterministic branch (`chore/weekly-deps`, `chore/weekly-security`, `chore/weekly-ui-smoke`, `chore/monthly-rot`). If so, check out and rebase/update that branch instead of opening a second PR. Never edit directly on the default branch.
- **Read-only clean exit:** If nothing actionable is found, exit cleanly without creating a branch, running unnecessary full builds, or opening a PR.
- **Verify all edits:** Whenever files change, run `pnpm verify` to exit `0` before pushing, open or update the PR via the `file-pr` skill (including secret scrub and Merge Danger), and **never merge**.
- **Clean up resources:** Stop any task-started dev server or browser session before exiting.

## 1. Weekly Dependency & Hygiene Sweep (Sundays, staggered by 30 min)

Branch: `chore/weekly-deps`

```text
Run the weekly dependency and hygiene sweep for <repo> (following the Shared Run Contract):
1. Read PRINCIPLES.md (or PRODUCT.md), DESIGN.md (if present), and SECURITY.md.
2. Check `pnpm outdated` and `pnpm audit`; if actionable safe patch/minor updates exist (skip breaking majors unless trivial), cut or reuse branch `chore/weekly-deps` and apply them.
3. Run `pnpm doctor` (if installed) and `pnpm knip` (if present); fix clear error-level or high-signal findings on the branch.
4. If files changed, run `pnpm verify` to exit 0 and open/update the PR via `file-pr` (never merge). Otherwise report green and exit cleanly.
```

## 2. Weekly Security / Authz Audit (Mid-week, e.g. Wed 03:00)

Branch: `chore/weekly-security`

```text
Run the weekly code health and security audit for <repo> (following the Shared Run Contract):
1. Read SECURITY.md and PRODUCT.md / PRINCIPLES.md.
2. Run `pnpm doctor` (if installed) and inspect any error or high-signal findings.
3. Audit all public queries, mutations, actions, and API routes against SECURITY.md, verify client/server path boundaries, and check authorization test coverage.
4. If safe, high-signal fixes or missing tests are needed, cut or reuse branch `chore/weekly-security`, implement them, run `pnpm verify` to exit 0, and open/update the PR via `file-pr` (never merge). If clean, report green and exit without creating a PR.
```

## 3. Weekly UI & Link Smoke Canary (Mid-week, e.g. Thu 03:00)

Branch: `chore/weekly-ui-smoke`

```text
Run the weekly link and UI smoke canary for <repo> (following the Shared Run Contract):
1. Check critical outbound/catalog links for 404/5xx/timeouts where applicable.
2. Start the local dev server and use `agent-browser` to verify core routes at desktop and mobile viewports with zero console/runtime errors, then stop the dev server.
3. If everything passes, report green and stop. If real regressions are found, cut or reuse branch `chore/weekly-ui-smoke`, fix and verify with `pnpm verify`, and open/update a PR via `file-pr` (never merge), or report the exact failures clearly.
```

## 4. Monthly Doc & Skill Rot Audit (Scheduled every Monday; runs on days 1–7)

Branch: `chore/monthly-rot`

*(Note: `schedule_task` uses weekday recurrence, so schedule this every Monday and gate execution on day-of-month `<= 7`.)*

```text
Run the monthly doc and skill rot audit for <repo> (following the Shared Run Contract):
0. Check today's day of month (`date +%-d`). If greater than 7, exit cleanly immediately with a one-line skip note.
1. Inspect AGENTS.md, CLAUDE.md, PRINCIPLES.md (or PRODUCT.md), SECURITY.md, and any repo-local skills or markdown docs.
2. Identify stale rules to delete or tighten:
   - Prose rules in AGENTS.md now enforced deterministically by types, Oxlint, or tests.
   - Recurring prose rules that can be encoded as a strict lint rule or path boundary.
   - Stale file paths, deleted symbol names, model-specific workarounds from older generations, and unsolicited .md files outside allowlisted docs.
3. Check for newly accumulated prose code comments or lint-disable bypasses.
4. Inspect the past 30 days of `fix:` and `revert:` commits (`git log --since="30 days ago" -E --grep="^(fix|revert)|Revert" --oneline`); when a bug class repeats or bypassed existing checks, encode a concrete Oxlint rule, strict type, path boundary, or regression test so it cannot recur.
5. If meaningful rot or new guardrails are warranted, cut or reuse branch `chore/monthly-rot`, apply changes, run `pnpm verify` to exit 0, and open/update the PR via `file-pr` (never merge). Otherwise report clean and exit without creating a PR.
```
