---
name: repo-setup
description: Configure a new or promoted repo in Playground or Flagship mode (pnpm verify, strict Oxlint, blocking CI, living docs, MCPs, routines). Trigger on "set up this repo", "onboard this repo", or "repo setup".
---

# Repo Setup

Inspect the actual repository first and configure it natively for its framework and tooling—never blindly copy boilerplate that does not fit the codebase.

## Choose the Tier First (Don't Pour Concrete Too Early)

- **Playground Mode** *(prototypes / experiments)*: Run Steps **1, 2 (minimal `pnpm verify` + `oxlint --deny-warnings`), 5 (scripts/MCPs only), and 6 (skip CI)**. Skip GitHub Actions CI and routines.
- **Flagship Mode** *(production or promoted repos — default unless clearly a playground)*: Run **all Steps 1–6**.

## Step 1 — Inspect Default Branch & Stack

1. Detect the real default branch (`git fetch origin && git symbolic-ref --short refs/remotes/origin/HEAD`) and use that exact name (`main` or `master`) in CI workflows.
2. Inspect `package.json`, lockfile, `.github/workflows/`, `convex/`, and existing root docs (`AGENTS.md`, `PRODUCT.md`, `PRINCIPLES.md`, `DESIGN.md`, `SECURITY.md`).
3. Pin `"packageManager": "pnpm@<exact-version>"` in `package.json` when using pnpm so CI never fails on version mismatch.

## Step 2 — Canonical `pnpm verify` & Strict Built-In Oxlint

Ensure `package.json` defines a single canonical `verify` script that exits non-zero on failure:

- `"typecheck"`: `"next typegen && tsc --noEmit"` on Next.js (never bare `tsc --noEmit` when `.next/types` can be absent); `"tsc --noEmit"` on Vite/TanStack Start/Node.
- `"lint"`: `"oxlint --deny-warnings"`.
- `"doctor"`: `"react-doctor -y"` on React apps (`pnpm add -D react-doctor`).
- `"knip"`: `"knip"` in Flagship repos (`pnpm add -D knip`) for automated dead-code detection.
- `"verify"`: `"pnpm typecheck && pnpm lint && pnpm build"` (include `&& pnpm test` when tests exist; in Flagship React apps also include `&& pnpm doctor` or enforce `react-doctor` in CI).

Configure `.oxlintrc.json` using **Oxlint's built-in Rust rules** (no custom JS plugin required unless the repo later hits repeat mechanical violations):
- `categories: { "correctness": "error" }` and `options: { "reportUnusedDisableDirectives": "error" }`.
- Enable relevant built-in plugins (`typescript`, `react`, `jsx-a11y`, `import`, `unicorn`, `oxc`, `node`, plus `nextjs` with `nextjs/no-img-element: "error"` on Next.js).
- Strict rules: `typescript/no-explicit-any: "error"`, `oxc/no-accumulating-spread: "error"`, `typescript/ban-ts-comment` (`ts-ignore`/`ts-nocheck` banned; `ts-expect-error` requires an external `https://` URL), and `node/no-process-env: "error"` outside validated `env*.ts`, config files, `scripts/**`, `convex/**`, and tests.
- **Client/server path boundaries (overrides):** In `**/*.client.{ts,tsx}`, `{src/,}components/**`, and `{src/,}hooks/**`, enable `import/no-nodejs-modules: "error"` and `no-restricted-imports` blocking runtime imports from `*.server*` and `**/server/**` (`allowTypeImports: true`). Disable those restrictions in `**/*.server.{ts,tsx}`, `tests/**`, and `**/*.{test,spec}.{ts,tsx}`.
- Ignore generated/vendor outputs (`convex/_generated/**`, `{src/,}components/ui/**`, `.next/**`, `dist/**`, `.output/**`, `**/*.gen.ts`, `next-env.d.ts`).

Run `pnpm verify` locally and fix real issues until it exits `0`.

## Step 3 — Blocking GitHub Actions CI *(Flagship Mode Only)*

1. Add a lean, SHA-pinned `.github/workflows/ci.yml` (`permissions: { contents: read }`, `concurrency` with `cancel-in-progress` on PRs, `timeout-minutes: 15`, `pnpm install --frozen-lockfile`, `pnpm verify`, and placeholder `NEXT_PUBLIC_CONVEX_URL` only if `convex/` exists).
2. For React apps, run `pnpm doctor` inside `ci.yml` (or add a SHA-pinned blocking `millionco/react-doctor` workflow if inline PR comments are desired).
3. Inspect GitHub rulesets (`gh api repos/<owner>/<repo>/rulesets`) and require pull requests + the `verify` check (and `react-doctor` if split into its own workflow) on the default branch. If plan/permissions prevent configuring rulesets automatically, note that explicitly in the PR.

## Step 4 — Lean Grounded Living Docs & Verification Recipe *(Flagship Mode)*

Read the real codebase first; keep docs short, grounded in real file paths/tables/helpers, and never repeat in prose what Oxlint already enforces:

1. **`PRINCIPLES.md`** *(skip if a strong `PRODUCT.md` exists)*: 1-page product purpose, 4–5 concrete principles, and anti-references.
2. **`DESIGN.md`** *(for UI Flagships, if missing)*: layout/typography/visual tokens, component conventions, and UX non-negotiables grounded in real styles.
3. **`SECURITY.md`** *(if missing)*: concrete trust boundaries (auth/session isolation, client vs. server modules, external API/cost limits, PII/untrusted inputs) and open findings grounded in real code.
4. **`AGENTS.md`** *(keep under 120 lines; preserve tool-managed blocks)*:
   - Link `PRINCIPLES.md`/`PRODUCT.md`, `DESIGN.md`, and `SECURITY.md`.
   - State file-path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`), `pnpm verify`, merge policy (unmerged by default via `full-stop`; only forbid `full-send` if the repo requires human-only merges), and 1–3 measurable repo budgets (e.g., bundle size, CWV/LCP, Convex read cost, zero `knip` dead code).
   - Include a compact **Verification recipe** (or `.agents/skills/verify-app/SKILL.md` for apps with non-trivial boot/auth/seed steps): exact dev launch + ready signal, local auth/seed step, 3–5 core routes/user journeys for `agent-browser`, and teardown that preserves proof artifacts—verify it end-to-end once before opening the PR.
   - Add the 1-line friction-log pointer: `- **Friction log:** After finishing a task that hit test, script, tooling, or doc friction, run the retro skill's log friction branch (leave repo files untouched).` Check `gh label list` and create missing labels: `gh label create agent-friction --color D93F0B --description "Repo slowdown logged by an agent"` and `gh label create needs-human --color FBCA04 --description "Requires human decision or risky fix"`.

## Step 5 — T3 Code Automation *(When in T3 Code)*

1. **Project Scripts (`t3_project_update`):** Register `setup` (`pnpm install --frozen-lockfile`, `runOnWorktreeCreate: true`) and `verify` (`pnpm verify`, `runOnWorktreeCreate: false`).
2. **Project-Scoped MCPs (`t3_mcp_server_update`):** Enable `next-devtools` only on Next.js repos; scope `convex`/`vercel` to repos that use them; wire read-only observability/telemetry MCPs the repo uses (e.g., Sentry, PostHog, prod logs) so agents can inspect real errors and metrics directly.
3. **Nightly, Weekly & Monthly Routines *(Flagship Mode Only, `schedule_task` with `freshSession: true`, `bindToCurrentThread: false`)*:**
   - **Nightly Friction Sweep (1 nightly run):** Run the `retro` skill's `friction sweep` branch against open `agent-friction` issues. Exit cleanly without creating a branch or PR when the queue is empty; never merge.
   - **Weekly Health, Security & Metrics Sweep (1 staggered weekly run, branch `chore/weekly-health`):** Read `PRINCIPLES.md`/`DESIGN.md`/`SECURITY.md`; run `git worktree prune`; check `pnpm outdated`, `pnpm audit`, `pnpm doctor`, `pnpm knip`, public endpoints against `SECURITY.md`, outbound links where applicable, desktop+mobile UI smoke in `agent-browser` (stop any dev server afterward), and the repo's measurable perf/cost budgets. If clean, exit without creating a branch or PR. If actionable safe fixes or measurable budget wins exist, reuse/rebase `chore/weekly-health`, run `pnpm verify` to exit `0`, open/update PR via `file-pr`, and **never merge**.
   - **Monthly Doc & Revert-to-Guardrail Audit (optional, branch `chore/monthly-rot`; schedule weekly on Monday and exit cleanly immediately if `date +%-d > 7`):** Inspect the past 30 days of `fix:`/`revert:` commits and `AGENTS.md`/`PRINCIPLES.md`/`DESIGN.md`/`SECURITY.md`; prune stale or already-linted prose and encode recurring bug classes as verified strict types, Oxlint rules, or tests. Exit cleanly if nothing actionable; otherwise verify and open/update PR via `file-pr` (never merge).

## Step 6 — Verify, Open PR & Hand Off Unmerged

Commit on `chore/repo-setup` from the default branch, push, open a PR via `file-pr` summarizing tier, checks, verification recipe run, ruleset status, and any real issues caught, verify CI green in Flagship mode, and hand off unmerged.
