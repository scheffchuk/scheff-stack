---
name: autonomous-repo-setup
description: Bootstrap any new or existing repository for autonomous AI engineering — tiered Playground vs Flagship modes, canonical pnpm verify with zero-warning Oxlint guardrails, blocking CI + React Doctor, path-enforced SECURITY.md / PRINCIPLES.md / AGENTS.md, markdown allowlist gate, project-scoped T3 MCPs, and staggered routines. Use when onboarding a new repo, promoting a project to active flagship, or asked to "set up this repo for autonomous agents" or "run autonomous-repo-setup".
disable-model-invocation: true
---

# Autonomous Repo Setup

Apply this pipeline to turn any new or existing repository into a self-verifying, autonomous-agent-ready project. Never guess stack details or rewrite templates from memory—inspect the actual repo first and copy canonical files directly from `scheff-stack`.

Locate the `scheff-stack` root from this installed skill:
```bash
STACK_DIR="$(cd "$(dirname "$(readlink -f "$HOME/.agents/skills/autonomous-repo-setup/SKILL.md")")/../.." && pwd)"
```

## Choose the Tier First (Don't Pour Concrete Too Early)

Match the repo to our **2+1 Project Cap**:

- **Playground Mode** *(exploration / prototypes / side experiments)*:
  - Run **Steps 1, 2 (minimal strict `pnpm verify` + `oxlint --deny-warnings`), 5 (scripts/MCPs only), and 6 (skip CI check)**.
  - **Skip** GitHub Actions CI, React Doctor CI, heavy formal/invariant tests, and weekly routines.
- **Flagship Mode** *(production or promoted active repos — default unless clearly a playground)*:
  - Run **all Steps 1–6** including `guardrails.mjs`, `check-no-lint-disable.mjs`, markdown allowlist gate, blocking CI + React Doctor + GitHub rulesets, grounded docs, invariant tests on settled cores, and staggered routines.

## Step 1 — Verify Default Branch & Stack

1. Fetch remote and detect the real default branch (`git fetch origin && git symbolic-ref --short refs/remotes/origin/HEAD`). Use that exact branch name (`main` or `master`) when adapting CI workflows.
2. Inspect `package.json`, `pnpm-lock.yaml`, `.github/workflows/`, `convex/`, and existing root docs (`AGENTS.md`, `PRODUCT.md`, `PRINCIPLES.md`, `DESIGN.md`, `SECURITY.md`).
3. Detect framework (**Next.js** vs **TanStack Start / Vite** vs other), backend (**Convex** vs other), installed test runners/linters, and exact `pnpm` version.
4. Always pin `"packageManager": "pnpm@<exact-version>"` in `package.json` so CI `pnpm/action-setup` never fails on missing or conflicting versions.

## Step 2 — Add Canonical `pnpm verify` & Deterministic Oxlint Guardrails

Ensure `package.json` defines a single canonical `verify` script that exits non-zero on failure:

- **Next.js repos:**
  - `"typecheck": "next typegen && tsc --noEmit"` (never bare `tsc --noEmit`, which fails when `.next/types` is missing)
  - `"lint": "oxlint --deny-warnings"`
  - `"doctor": "react-doctor -y"` (install `react-doctor` as a devDependency: `pnpm add -D react-doctor`)
  - `"verify": "pnpm typecheck && pnpm lint && pnpm build"` (append `&& pnpm test` when a test runner exists; in Flagship mode also append `&& pnpm check:md && pnpm check:lint-disable`)
- **Vite / TanStack Start repos:**
  - `"typecheck": "tsc --noEmit"`
  - `"lint": "oxlint --deny-warnings"`
  - For React apps, install `react-doctor` (`pnpm add -D react-doctor`) and add `"doctor": "react-doctor -y"`
  - `"verify": "pnpm typecheck && pnpm lint && pnpm build"` (append `&& pnpm test` when a test runner exists; in Flagship mode also append `&& pnpm check:md && pnpm check:lint-disable`)

### Flagship Deterministic Guardrails (Copy from `$STACK_DIR/templates/`)

1. Copy `$STACK_DIR/templates/oxlint/guardrails.mjs` to `tools/oxlint/guardrails.mjs` and `$STACK_DIR/templates/oxlintrc.nextjs.json` (or `oxlintrc.vite.json`) to `.oxlintrc.json`.
2. Copy `$STACK_DIR/templates/scripts/check-markdown-allowlist.mjs` to `scripts/check-markdown-allowlist.mjs` and `$STACK_DIR/templates/scripts/check-no-lint-disable.mjs` to `scripts/check-no-lint-disable.mjs`. Add scripts:
   - `"check:md": "node scripts/check-markdown-allowlist.mjs"`
   - `"check:lint-disable": "node scripts/check-no-lint-disable.mjs"`
3. Run `rm -rf .next/types && pnpm verify` locally and fix real errors until `pnpm verify` exits `0`.

## Step 3 — Add & Enforce Blocking GitHub Actions CI *(Flagship Mode Only)*

*(Skip Step 3 in Playground Mode.)*

1. Copy `$STACK_DIR/templates/github/ci-nextjs.yml` (or `ci-vite.yml`) to `.github/workflows/ci.yml` and `$STACK_DIR/templates/github/react-doctor.yml` to `.github/workflows/react-doctor.yml` (for React apps).
2. Adapt `branches: ["<default-branch>"]` if the default branch is not `main`, and remove `NEXT_PUBLIC_CONVEX_URL` if the repo does not use Convex.
3. **Verify/configure required checks on GitHub:** Inspect repository rulesets (`gh api repos/<owner>/<repo>/rulesets`) and branch protection. Create or update a default-branch ruleset requiring pull requests and status checks `verify` (and `react-doctor` for React apps). If GitHub plan/permissions prevent configuring rulesets automatically, report that explicitly in the PR so the user knows CI is not yet merge-blocking.

## Step 4 — Write Grounded Living Docs & Mechanical Boundaries *(Flagship Mode)*

Copy and adapt from `$STACK_DIR/templates/docs/` after reading the actual codebase—keep docs lean, reference real files/tables/helpers, and never repeat in prose what Oxlint already enforces:

1. **`PRINCIPLES.md`** *(copy from `PRINCIPLES.template.md`; skip if a strong `PRODUCT.md` exists)*: product purpose, 4–5 concrete principles, and anti-references.
2. **`SECURITY.md`** *(copy from `SECURITY.template.md` if missing)*: read `convex/schema.ts`, auth modules, and public endpoints first; ground trust boundaries, threats, and any open findings in real code.
3. **`AGENTS.md`** *(preserve tool-managed blocks like `<!-- BEGIN:nextjs-agent-rules -->` or `<!-- convex-ai-start -->`; keep under 120 lines)*:
   - Link `PRINCIPLES.md` / `PRODUCT.md`, `DESIGN.md` (if present), and `SECURITY.md`.
   - Document repo file-path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`, `src/hooks/**`).
   - State the repo's merge policy explicitly (for Flagships: `Human-merge only: never auto-merge feature PRs, even via full-send.`).
   - Mandate `pnpm verify` to exit `0` and `agent-browser` verification for UI changes.
4. **Settled-Core Invariants:** Once authz, billing, parsers, or state-machine cores stabilize, add property-based (`fast-check`) or exhaustive state-transition tests.

## Step 5 — Wire T3 Code Project Automation (When in T3 Code)

1. **Enforce the 2+1 Project Cap:** Check `t3_project_list` before pinning; ask the user which project to archive if pinning would exceed 2 flagships + 1 playground.
2. **Project Scripts (`t3_project_update`):** Register `setup` (`pnpm install --frozen-lockfile`, `runOnWorktreeCreate: true`) and `verify` (`pnpm verify`, `runOnWorktreeCreate: false`).
3. **Project-Scoped MCPs (`t3_mcp_server_update`):** Keep `convex`/`vercel` environment-scoped; enable `next-devtools` only on Next.js repos.
4. **Staggered Routines *(Flagship Mode Only)* (`schedule_task`, `freshSession: true`, `bindToCurrentThread: false`):**
   - Check existing scheduled tasks to avoid time collisions.
   - Read `$STACK_DIR/routines/weekly-routines.md` as the single source of truth and schedule the applicable routines (Weekly Dependency & Hygiene Sweep, Weekly Security/Authz Audit, Weekly UI & Link Smoke Canary, and Monthly Doc & Skill Rot Audit scheduled every Monday with its day-of-month `<= 7` guard).

## Step 6 — Verify, Open PR & Hand Off Unmerged

1. Commit all changes on a clean branch `chore/verify-ci-and-guardrails` branched from the real default branch.
2. Push and open a PR via `file-pr` summarizing the tier, verification gates, CI workflows, ruleset enforcement status, and any real bugs/security findings caught during setup.
3. In Flagship Mode, confirm GitHub Actions `CI` (`verify`) and `React Doctor` pass green, then hand off the open, unmerged PR to the user.
