# Security & Threat Model — <Project Name>

Read this before modifying authentication, backend queries/mutations/actions, external API/webhook integrations, or public form submissions.

## Trust Boundaries & Mechanical Enforcement

Lift boundaries into file paths and enforce them via `.oxlintrc.json` + `tools/oxlint/guardrails.mjs` + `scripts/check-no-lint-disable.mjs`, while treating runtime/framework boundaries (such as `'use client'` directives and backend auth checks) as explicit invariants:

1. **Public / Unauthenticated Clients** (`*.client.ts`, `src/components/**`, `src/hooks/**`) — <What they may read or submit; what they must never see. Lint blocks runtime imports from `*.server.*`, `**/server/**`, and Node built-ins; verify `'use client'` boundaries in Next.js.>
2. **Authenticated Users / Operators** — <Auth mechanism, ownership check helper, and tenant/user scoping invariant.>
3. **Internal / Admin Functions** (`convex/internal/**`, `*.server.ts`) — <Must use `internalQuery`/`internalMutation`/`internalAction` or explicit server-side admin auth.>
4. **External Paid APIs & Webhooks** (`src/env.server.ts`, `*.server.ts`) — <Validate server-only secrets in `env.server.ts` (`guardrails/no-direct-process-env` blocks direct env reads outside validated env modules, config files, scripts, and `convex/**`), never prefix secrets with `NEXT_PUBLIC_*`/`VITE_*`; verify webhook HMACs and redirect hosts.>

## Key Threats & Required Controls

| Threat | Control / Invariant |
| :--- | :--- |
| **IDOR / Auth bypass** | <Exact helper and ownership check.> |
| **Secret leakage** | <Validated `env.server.ts` + client-to-server import lint rule; never expose in client bundles.> |
| **XSS / Open redirect** | <URL scheme (`http:`/`https:`) and redirect host validation.> |
| **Abuse / Read-budget DoS** | <Max string lengths, rate limiting, no unbounded `.collect()` on public endpoints.> |

## Open Findings

- <Document any real unfixed security gaps discovered during inspection.>

## Security Verification Checklist

- Confirm all new public endpoints validate inputs and enforce authz tests (prefer property-based / matrix invariant tests on settled authz cores).
- Run `pnpm verify` (and `pnpm doctor` when installed).
