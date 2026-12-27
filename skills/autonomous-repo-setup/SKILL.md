---
name: autonomous-repo-setup
description: Bootstrap any new or existing repository for autonomous AI engineering — canonical pnpm verify, blocking CI + React Doctor, grounded PRINCIPLES.md / SECURITY.md / AGENTS.md, project-scoped T3 MCPs, and staggered weekly routines. Use when onboarding a new repo, promoting a project to active flagship, or asked to "set up this repo for autonomous agents" or "run autonomous-repo-setup".
---

# Autonomous Repo Setup

Apply this 6-step pipeline to turn any new or existing repository into a self-verifying, autonomous-agent-ready project. Never guess stack details or write generic boilerplate—inspect the actual repo first.

## Step 1 — Verify Default Branch & Stack

1. Fetch remote and check the real default branch before creating any branch (`git fetch origin && git symbolic-ref refs/remotes/origin/HEAD`). Never assume local `master` is current if `origin/HEAD` points to `origin/main` (or vice versa).
2. Inspect `package.json`, `pnpm-lock.yaml`, `.github/workflows/`, `convex/`, and existing root docs (`AGENTS.md`, `PRODUCT.md`, `PRINCIPLES.md`, `DESIGN.md`, `SECURITY.md`).
3. Detect:
   - Framework: **Next.js** vs **TanStack Start / Vite** vs other
   - Backend: **Convex** (`convex/schema.ts`) or other
   - Linters/tests: `biome`, `oxlint`, `vitest`, `playwright`, `knip`, `react-doctor`
   - Package manager version (check `packageManager` field or `pnpm-lock.yaml` lockfile version)

## Step 2 — Add Canonical `pnpm verify`

Ensure `package.json` defines a single canonical `verify` script that chains all fast deterministic gates and exits non-zero on failure:

- **Next.js repos:**
  - Always define `"typecheck": "next typegen && tsc --noEmit"` (never bare `tsc --noEmit`, which fails in fresh CI when `.next/types` has not been generated for `PageProps`/`LayoutProps`).
  - Add `"lint": "oxlint"` (install `oxlint` + `.oxlintrc.json` if no linter exists; ignore `convex/_generated/**`, `src/components/ui/**`, `next-env.d.ts`, `.next/**`).
  - Add `"doctor": "react-doctor -y"` (or `npx react-doctor@latest`).
  - Add `"verify": "pnpm typecheck && pnpm lint && pnpm build"` (include `&& pnpm test` whenever a test runner exists).
- **Vite / TanStack Start repos:**
  - `"typecheck": "tsc --noEmit"`
  - `"verify": "pnpm typecheck && pnpm lint && pnpm test && pnpm build"` (include `pnpm lint:oxlint` if present).

Run `rm -rf .next/types && pnpm verify` locally. Fix real correctness/accessibility errors caught by the new gate until `pnpm verify` exits `0`.

## Step 3 — Add Blocking GitHub Actions CI

1. **`.github/workflows/ci.yml`** — triggers on `push` to the default branch and `pull_request`, with `concurrency` (`cancel-in-progress: true`), `actions/checkout@v5`, `pnpm/action-setup@v4` (set `with: { version: 12 }` if `packageManager` is not set in `package.json`), Node 22 with `cache: pnpm`, `pnpm install --frozen-lockfile`, and `pnpm verify`.
   - **Convex static-build gotcha:** If the repo uses `ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!)` in Next.js, pass `env: { NEXT_PUBLIC_CONVEX_URL: https://placeholder.convex.cloud }` to the `pnpm verify` step so static prerendering succeeds in CI without real secrets.
2. **`.github/workflows/react-doctor.yml`** — triggers on `pull_request` and `push` to the default branch, uses `actions/checkout@v5` with `fetch-depth: 0` and `millionco/react-doctor@v2` with:
   ```yaml
   with:
     blocking: error
   ```
   Never leave React Doctor in advisory-only mode.

## Step 4 — Write Grounded Living Docs (`PRINCIPLES.md`, `SECURITY.md`, `AGENTS.md`)

Read the actual codebase before writing—every rule must reference real files, tables, and auth helpers:

1. **`PRINCIPLES.md`** *(skip if a strong `PRODUCT.md` already defines product purpose, principles, and anti-references)*:
   - Product purpose (2 sentences), 4–5 concrete product/UX principles aligned with `DESIGN.md`, and 2–3 explicit anti-references.
2. **`SECURITY.md`** *(always create if missing)*:
   - Read `convex/schema.ts`, `convex/auth*`, and public `query`/`mutation`/`action` handlers (or API routes) first.
   - Document explicit **Trust Boundaries** (public/unauthenticated vs authenticated vs internal/admin vs external paid APIs).
   - Document a **Key Threats & Required Controls** table grounded in real code (auth/ownership checks, URL scheme & redirect host validation, webhook HMAC verification, server-only secrets never prefixed with `NEXT_PUBLIC_*`, bounded queries instead of unbounded `.collect()`, input length/rate limits).
   - Call out any real open security findings discovered during inspection rather than hiding them.
3. **`AGENTS.md`** *(update without deleting tool-managed blocks like `<!-- BEGIN:nextjs-agent-rules -->` or `<!-- convex-ai-start -->`)*:
   - Link `PRINCIPLES.md` / `PRODUCT.md`, `DESIGN.md`, and `SECURITY.md` as required reading.
   - Mandate running `pnpm verify` to exit `0` before declaring done, plus `agent-browser` verification (zero console/runtime errors) for UI changes.

## Step 5 — Wire T3 Code Project Automation (When in T3 Code)

1. **Enforce the 2+1 Project Cap:** Before pinning a new active project (`t3_project_update`), check `t3_project_list` and ask the user which existing active project to archive if pinning would exceed 2 flagships + 1 playground.
2. **Project Scripts (`t3_project_update`):** Register:
   - `setup`: `pnpm install --frozen-lockfile` (`icon: "configure"`, `runOnWorktreeCreate: true`)
   - `verify`: `pnpm verify` (`icon: "test"`, `runOnWorktreeCreate: false`)
3. **Project-Scoped MCPs (`t3_mcp_server_update`):**
   - Keep `convex` and `vercel` at the environment level.
   - Enable `next-devtools` (`npx -y next-devtools-mcp@latest`) **only** on Next.js projects so non-Next repos stay clean.
4. **Staggered Weekly Routines (`schedule_task`, `freshSession: true`, `bindToCurrentThread: false`):**
   - Check existing scheduled tasks first so times do not collide with other active projects.
   - Schedule 2 low-noise weekly routines (only open a PR when verified changes exist and `pnpm verify` exits `0`; exit cleanly if nothing actionable):
     1. **Weekly dependency & hygiene sweep** (Sunday night, staggered by 30 min per repo): safe patch/minor updates + `pnpm audit` + `pnpm doctor` + `pnpm verify`.
     2. **Weekly security or UI smoke canary** (mid-week night): audit public backend handlers against `SECURITY.md` + auth tests, or run `agent-browser` smoke checks on core routes.

## Step 6 — Verify, Open PR & Confirm Green CI

1. Commit all changes on a clean branch `chore/verify-ci-and-guardrails` branched from the real default branch (`origin/main` or `origin/master`).
2. Push, open a PR summarizing the verification gates, CI workflows, and any real bugs/security findings caught during setup, and link the PR.
3. Confirm GitHub Actions `CI` (`verify`) and `React Doctor` pass green before merging.
