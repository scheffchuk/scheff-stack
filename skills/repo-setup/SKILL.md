---
name: repo-setup
description: Configure a new or promoted repo in Playground or Flagship mode (pnpm verify, strict built-in Oxlint, blocking CI, living docs, T3 MCPs, weekly sweep).
disable-model-invocation: true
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
- `"verify"`: `"pnpm typecheck && pnpm lint && pnpm build"` (include `&& pnpm test` when tests exist; in Flagship React apps also include `&& pnpm doctor` or enforce `react-doctor` in CI).

Configure `.oxlintrc.json` using **Oxlint's built-in Rust rules** (no custom JS plugin required unless the repo later hits repeat mechanical violations):
- `categories: { "correctness": "error" }` and `options: { "reportUnusedDisableDirectives": "error" }`.
- Enable relevant built-in plugins (`typescript`, `react`, `jsx-a11y`, `import`, `unicorn`, `oxc`, plus `nextjs` with `nextjs/no-img-element: "error"` on Next.js).
- Strict rules: `typescript/no-explicit-any: "error"`, `oxc/no-accumulating-spread: "error"`, `typescript/ban-ts-comment` (`ts-ignore`/`ts-nocheck` banned; `ts-expect-error` requires an external `https://` URL), and `node/no-process-env: "error"` outside validated `env*.ts`, config files, `scripts/**`, `convex/**`, and tests.
- **Client/server path boundaries (overrides):** In `*.client.{ts,tsx}`, `src/components/**`, and `src/hooks/**`, enable `import/no-nodejs-modules: "error"` and `no-restricted-imports` blocking runtime imports from `*.server*` and `**/server/**` (`allowTypeImports: true`). Disable those restrictions in `*.server.{ts,tsx}` and `tests/**`.
- Ignore generated/vendor outputs (`convex/_generated/**`, `components/ui/**`, `.next/**`, `dist/**`, `.output/**`, `**/*.gen.ts`, `next-env.d.ts`).

Run `pnpm verify` locally and fix real issues until it exits `0`.

## Step 3 — Blocking GitHub Actions CI *(Flagship Mode Only)*

1. Add a lean, SHA-pinned `.github/workflows/ci.yml` (`permissions: { contents: read }`, `concurrency` with `cancel-in-progress` on PRs, `timeout-minutes: 15`, `pnpm install --frozen-lockfile`, `pnpm verify`, and placeholder `NEXT_PUBLIC_CONVEX_URL` only if `convex/` exists).
2. For React apps, run `pnpm doctor` inside `ci.yml` (or add a SHA-pinned blocking `millionco/react-doctor` workflow if inline PR comments are desired).
3. Inspect GitHub rulesets (`gh api repos/<owner>/<repo>/rulesets`) and require pull requests + the `verify` check on the default branch. If plan/permissions prevent configuring rulesets automatically, note that explicitly in the PR.

## Step 4 — Lean Grounded Living Docs *(Flagship Mode)*

Read the real codebase first; keep docs short, grounded in real file paths/tables/helpers, and never repeat in prose what Oxlint already enforces:

1. **`PRINCIPLES.md`** *(skip if a strong `PRODUCT.md` exists)*: 1-page product purpose, 4–5 concrete principles, and anti-references.
2. **`SECURITY.md`** *(if missing)*: concrete trust boundaries (auth/session isolation, client vs. server modules, external API/cost limits, PII/untrusted inputs) and open findings grounded in real code.
3. **`AGENTS.md`** *(keep under 120 lines; preserve tool-managed blocks)*: link `PRINCIPLES.md`/`PRODUCT.md`, `DESIGN.md`, `SECURITY.md`; state file-path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`), `pnpm verify` + `agent-browser` verification bar, and merge policy (`Human-merge only: never auto-merge feature PRs, even via full-send.`).

## Step 5 — T3 Code Automation *(When in T3 Code)*

1. **Project Scripts (`t3_project_update`):** Register `setup` (`pnpm install --frozen-lockfile`, `runOnWorktreeCreate: true`) and `verify` (`pnpm verify`, `runOnWorktreeCreate: false`).
2. **Project-Scoped MCPs (`t3_mcp_server_update`):** Enable `next-devtools` only on Next.js repos; keep `convex`/`vercel` scoped to repos that use them.
3. **Weekly & Monthly Routines *(Flagship Mode Only, `schedule_task` with `freshSession: true`, `bindToCurrentThread: false`)*:**
   - **Weekly Health, Security & UI Smoke Sweep (1 staggered weekly run, branch `chore/weekly-health`):** Read `PRINCIPLES.md`/`SECURITY.md`/`DESIGN.md`; check `pnpm outdated`, `pnpm audit`, `pnpm doctor`, `pnpm knip` (if present), authz/boundary changes, and desktop+mobile UI smoke in `agent-browser` (stop any dev server afterward). If clean, exit without creating a branch or PR. If actionable safe fixes exist, reuse/rebase `chore/weekly-health`, run `pnpm verify` to exit `0`, open/update PR via `file-pr`, and **never merge**.
   - **Monthly Doc & Revert-to-Guardrail Audit (optional, 1st week of month, branch `chore/monthly-rot`):** Inspect the past 30 days of `fix:`/`revert:` commits and `AGENTS.md`/`PRINCIPLES.md`/`SECURITY.md`; prune stale or already-linted prose and encode recurring bug classes as strict types, Oxlint rules, or tests. Exit cleanly if nothing actionable; otherwise verify and open/update PR via `file-pr` (never merge).

## Step 6 — Verify, Open PR & Hand Off Unmerged

Commit on `chore/repo-setup` from the default branch, push, open a PR via `file-pr` summarizing tier, checks, ruleset status, and any real issues caught, verify CI green in Flagship mode, and hand off unmerged.
