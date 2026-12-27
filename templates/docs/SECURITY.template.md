# Security & Threat Model — <Project Name>

Read this before modifying authentication, backend queries/mutations/actions, external API/webhook integrations, or public form submissions.

## Trust Boundaries & Mechanical Enforcement

Every boundary below should be lifted into file paths and enforced by `.oxlintrc.json` + `tools/oxlint/guardrails.mjs` rather than prose alone:

1. **Public / Unauthenticated Clients** (`*.client.ts`, `src/components/**`, `src/hooks/**`) — <What they may read or submit; what they must never see. Lint blocks importing `*.server.*`, `**/server/**`, and `node:*`.>
2. **Authenticated Users / Operators** — <Auth mechanism, ownership check helper, and tenant/user scoping invariant.>
3. **Internal / Admin Functions** (`convex/internal/**`, `*.server.ts`) — <Must use `internalQuery`/`internalMutation`/`internalAction` or explicit server-side admin auth.>
4. **External Paid APIs & Webhooks** (`src/env.server.ts`, `*.server.ts`) — <Server-only secrets read exclusively in `env.server.ts` (`guardrails/no-direct-process-env`), never `NEXT_PUBLIC_*`/`VITE_*`; HMAC verification; redirect host validation.>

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
- Run `pnpm verify` and `pnpm doctor`.
