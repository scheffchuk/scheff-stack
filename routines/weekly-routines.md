# Weekly Autonomous Routines

Standard staggered weekly schedule for active T3 Code projects (`freshSession: true`, `bindToCurrentThread: false`). Every routine must pass `pnpm verify` and exit cleanly without opening a PR when nothing actionable changed.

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
3. Audit all public queries, mutations, actions, and API routes against SECURITY.md and verify authorization test coverage.
4. If there are safe, high-signal fixes or missing tests, implement them on a new branch, run `pnpm verify` to exit 0, and open a concise PR. If clean, report green and exit without opening a PR.
```

## 3. Weekly UI & Link Smoke Canary (Mid-week, e.g. Thu 03:00)

```text
Run the weekly link and UI smoke canary for <repo>:
1. Check critical outbound/catalog links for 404/5xx/timeouts where applicable.
2. Start the local dev server and use `agent-browser` to verify core routes at desktop and mobile viewports with zero console/runtime errors.
3. If everything passes, report green and stop. If real regressions are found, open a focused fix PR passing `pnpm verify` or document the exact failures clearly.
```
