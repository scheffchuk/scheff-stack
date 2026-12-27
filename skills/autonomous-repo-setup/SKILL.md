---
name: autonomous-repo-setup
description: Bootstrap any new or existing repository for autonomous AI engineering — tiered Playground vs Flagship modes, canonical pnpm verify with zero-warning Oxlint guardrails, blocking CI + React Doctor, path-enforced SECURITY.md / PRINCIPLES.md / AGENTS.md, markdown allowlist gate, project-scoped T3 MCPs, and staggered routines. Use when onboarding a new repo, promoting a project to active flagship, or asked to "set up this repo for autonomous agents" or "run autonomous-repo-setup".
---

# Autonomous Repo Setup

Apply this pipeline to turn any new or existing repository into a self-verifying, autonomous-agent-ready project. Never guess stack details or write generic boilerplate—inspect the actual repo first.

## Choose the Tier First (Don't Pour Concrete Too Early)

Match the repo to our **2+1 Project Cap**:

- **Playground Mode** *(exploration / prototypes / side experiments)*:
  - Run **Steps 1, 2 (minimal strict `pnpm verify` + `oxlint --deny-warnings`), 5 (scripts/MCPs only), and 6 (skip CI check)**.
  - **Skip** GitHub Actions CI, React Doctor CI, heavy formal/invariant tests, and weekly routines so early iteration stays fast and does not burn CI minutes while agents run checks locally.
- **Flagship Mode** *(production or promoted active repos — default unless clearly a playground)*:
  - Run **all Steps 1–6** including `guardrails.mjs` (URL-only comments, path boundaries, footgun bans), markdown allowlist gate, blocking CI + React Doctor, grounded docs, invariant tests on settled cores, and staggered routines.

## Step 1 — Verify Default Branch & Stack

1. Fetch remote and check the real default branch before creating any branch (`git fetch origin && git symbolic-ref refs/remotes/origin/HEAD`). Never assume local `master` is current if `origin/HEAD` points to `origin/main` (or vice versa).
2. Inspect `package.json`, `pnpm-lock.yaml`, `.github/workflows/`, `convex/`, and existing root docs (`AGENTS.md`, `PRODUCT.md`, `PRINCIPLES.md`, `DESIGN.md`, `SECURITY.md`).
3. Detect:
   - Framework: **Next.js** vs **TanStack Start / Vite** vs other
   - Backend: **Convex** (`convex/schema.ts`) or other
   - Linters/tests: `biome`, `oxlint`, `vitest`, `playwright`, `knip`, `react-doctor`
   - Package manager version (check `packageManager` field or `pnpm-lock.yaml` lockfile version)

## Step 2 — Add Canonical `pnpm verify` & Deterministic Oxlint Guardrails

Ensure `package.json` defines a single canonical `verify` script that chains all fast deterministic gates and exits non-zero on failure:

- **Next.js repos:**
  - Always define `"typecheck": "next typegen && tsc --noEmit"` (never bare `tsc --noEmit`, which fails in fresh CI when `.next/types` has not been generated for `PageProps`/`LayoutProps`).
  - Define `"lint": "oxlint --deny-warnings"` (warnings are treated as failures so agents cannot ignore them).
  - Define `"doctor": "react-doctor -y"` (or `npx react-doctor@latest`).
  - Define `"verify": "pnpm typecheck && pnpm lint && pnpm build"` (include `&& pnpm test` whenever a test runner exists, and `&& pnpm check:md` in Flagship mode).
- **Vite / TanStack Start repos:**
  - `"typecheck": "tsc --noEmit"`
  - `"lint": "oxlint --deny-warnings"`
  - `"verify": "pnpm typecheck && pnpm lint && pnpm test && pnpm build"` (include `&& pnpm check:md` in Flagship mode).

### Flagship Deterministic Guardrails (`scheff-stack` Templates)

In **Flagship Mode**, copy and adapt from `scheff-stack/templates/`:
1. **Vendored Oxlint JS Guardrails:** Copy `templates/oxlint/guardrails.mjs` to `tools/oxlint/guardrails.mjs` and copy `templates/oxlintrc.nextjs.json` (or `templates/oxlintrc.vite.json`) to `.oxlintrc.json`. This mechanically enforces:
   - `typescript/no-explicit-any`: `"error"` and `typescript/ban-ts-comment`: `"error"`
   - `guardrails/no-prose-comments`: `"error"` — bans prose code comments; only comments linking an external `https://` URL (upstream issue/spec) pass
   - `guardrails/no-direct-process-env`: `"error"` outside `env.ts` / `env.server.ts` / config / scripts / tests
   - `guardrails/no-raw-use-effect`: `"error"` in product UI (`src/app/**`, `src/routes/**`, `src/components/**`); isolate external subscriptions in `src/hooks/**`
   - `guardrails/no-hot-path-allocations`: `"error"` inside functions in `**/*.hot.{ts,tsx}`
   - `eslint/no-restricted-imports`: `"error"` forbidding `*.server.*`, `**/server/**`, and Node built-ins from `*.client.*`, `src/components/**`, and `src/hooks/**` (unless explicitly named `*.server.tsx`)
2. **Additional Anti-Slop Rules:** Consider adding `cloudflare/oxlint-config` (skip any rule requiring prose comments on type assertions so it does not conflict with `guardrails/no-prose-comments`).
3. **Markdown Allowlist & `AGENTS.md` Budget Gate:** Copy `templates/scripts/check-markdown-allowlist.mjs` to `scripts/check-markdown-allowlist.mjs` and add `"check:md": "node scripts/check-markdown-allowlist.mjs"` to `package.json` so agents cannot commit unsolicited `.md` files outside allowlisted docs or bloat `AGENTS.md` past its line ceiling (default 120 lines; override with `--max-agents-lines <N>`).

Run `rm -rf .next/types && pnpm verify` locally. Fix real correctness, boundary, comment, and accessibility errors caught by the new gate until `pnpm verify` exits `0`.

## Step 3 — Add Blocking GitHub Actions CI *(Flagship Mode Only)*

*(Skip Step 3 in Playground Mode — rely on local agent `pnpm verify` until promoted.)*

1. **`.github/workflows/ci.yml`** — triggers on `push` to the default branch and `pull_request`, with `concurrency` (`cancel-in-progress: true`), `actions/checkout@v5` with `fetch-depth: 0` (required so `pnpm check:md` can resolve merge-base against the PR target branch), `pnpm/action-setup@v4` (set `with: { version: 12 }` if `packageManager` is not set in `package.json`), Node 22 with `cache: pnpm`, `pnpm install --frozen-lockfile`, and `pnpm verify`.
   - **Convex static-build gotcha:** If the repo uses `ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!)` in Next.js, pass `env: { NEXT_PUBLIC_CONVEX_URL: https://placeholder.convex.cloud }` to the `pnpm verify` step so static prerendering succeeds in CI without real secrets.
2. **`.github/workflows/react-doctor.yml`** — triggers on `pull_request` and `push` to the default branch, uses `actions/checkout@v5` with `fetch-depth: 0` and `millionco/react-doctor@v2` with:
   ```yaml
   with:
     blocking: error
   ```
   Never leave React Doctor in advisory-only mode.

## Step 4 — Write Grounded Living Docs & Mechanical Boundaries *(Flagship Mode)*

Read the actual codebase before writing—keep docs lean, reference real files/tables/helpers, and never repeat in prose what a lint rule already enforces:

1. **`PRINCIPLES.md`** *(skip if a strong `PRODUCT.md` already defines product purpose, principles, and anti-references)*:
   - Product purpose (2 sentences), 4–5 concrete product/UX principles aligned with `DESIGN.md`, and 2–3 explicit anti-references.
2. **`SECURITY.md`** *(always create if missing)*:
   - Read `convex/schema.ts`, `convex/auth*`, and public `query`/`mutation`/`action` handlers (or API routes) first.
   - Document explicit **Trust Boundaries** and map every mechanical boundary to a **file-path convention + Oxlint rule** (`*.server.ts`, `*.client.ts`, `env.server.ts`, `convex/internal/**`).
   - Document a **Key Threats & Required Controls** table grounded in real code (auth/ownership checks, URL scheme & redirect host validation, webhook HMAC verification, server-only secrets never prefixed with `NEXT_PUBLIC_*`, bounded queries instead of unbounded `.collect()`, input length/rate limits).
   - Call out any real open security findings discovered during inspection rather than hiding them.
3. **`AGENTS.md`** *(update without deleting tool-managed blocks like `<!-- BEGIN:nextjs-agent-rules -->` or `<!-- convex-ai-start -->`)*:
   - Link `PRINCIPLES.md` / `PRODUCT.md`, `DESIGN.md`, and `SECURITY.md` as required reading.
   - Document the repo's file-path conventions (`*.server.ts`, `*.client.ts`, `*.hot.ts`, `src/hooks/**`).
   - Mandate running `pnpm verify` to exit `0` before declaring done, plus `agent-browser` verification (zero console/runtime errors) for UI changes.
   - Remind agents to encode recurring fixes as types/lints/tests rather than appending one-off workarounds to `AGENTS.md`.
4. **Settled-Core Invariants (When Ready):** Once authz, billing/credits, parsers, or state-machine cores stabilize, add property-based (`fast-check`) or exhaustive state-transition tests rather than brittle example-only unit tests.

## Step 5 — Wire T3 Code Project Automation (When in T3 Code)

1. **Enforce the 2+1 Project Cap:** Before pinning a new active project (`t3_project_update`), check `t3_project_list` and ask the user which existing active project to archive if pinning would exceed 2 flagships + 1 playground.
2. **Project Scripts (`t3_project_update`):** Register:
   - `setup`: `pnpm install --frozen-lockfile` (`icon: "configure"`, `runOnWorktreeCreate: true`)
   - `verify`: `pnpm verify` (`icon: "test"`, `runOnWorktreeCreate: false`)
3. **Project-Scoped MCPs (`t3_mcp_server_update`):**
   - Keep `convex` and `vercel` at the environment level.
   - Enable `next-devtools` (`npx -y next-devtools-mcp@latest`) **only** on Next.js projects so non-Next repos stay clean.
4. **Staggered Routines *(Flagship Mode Only)* (`schedule_task`, `freshSession: true`, `bindToCurrentThread: false`):**
   - Check existing scheduled tasks first so times do not collide with other active projects.
   - Schedule low-noise routines (only open a PR when verified changes exist and `pnpm verify` exits `0`; exit cleanly if nothing actionable):
     1. **Weekly dependency & hygiene sweep** (Sunday night, staggered by 30 min per repo): safe patch/minor updates + `pnpm audit` + `pnpm doctor` + `pnpm verify`.
     2. **Weekly security or UI smoke canary** (mid-week night): audit public backend handlers against `SECURITY.md` + auth tests, or run `agent-browser` smoke checks on core routes.
     3. **Monthly doc & skill rot audit** (first Monday night): prune `AGENTS.md` rules now enforced by lint/types, fix stale references, remove unsolicited markdown, and turn recurring `fix:`/`revert:` commits into deterministic guardrails.

## Step 6 — Verify, Open PR & Confirm Green CI

1. Commit all changes on a clean branch `chore/verify-ci-and-guardrails` branched from the real default branch (`origin/main` or `origin/master`).
2. Push, open a PR summarizing the tier (`playground` vs `flagship`), verification gates, CI workflows, and any real bugs/security findings caught during setup, and link the PR.
3. In Flagship Mode, confirm GitHub Actions `CI` (`verify`) and `React Doctor` pass green before merging.
