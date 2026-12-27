# Security & Threat Model — <Project Name>

Read this before modifying authentication, backend queries/mutations/actions, external API/webhook integrations, or public form submissions.

## Trust Boundaries

1. **Public / Unauthenticated Clients** — <What they may read or submit; what they must never see.>
2. **Authenticated Users / Operators** — <Auth mechanism, ownership check helper, and tenant/user scoping invariant.>
3. **Internal / Admin Functions** — <Must use `internalQuery`/`internalMutation`/`internalAction` or explicit server-side admin auth.>
4. **External Paid APIs & Webhooks** — <Server-only secrets, never `NEXT_PUBLIC_*`/`VITE_*`; HMAC verification; redirect host validation.>

## Key Threats & Required Controls

| Threat | Control / Invariant |
| :--- | :--- |
| **IDOR / Auth bypass** | <Exact helper and ownership check.> |
| **Secret leakage** | <Server-only env vars; never expose in client bundles.> |
| **XSS / Open redirect** | <URL scheme (`http:`/`https:`) and redirect host validation.> |
| **Abuse / Read-budget DoS** | <Max string lengths, rate limiting, no unbounded `.collect()` on public endpoints.> |

## Open Findings

- <Document any real unfixed security gaps discovered during inspection.>

## Security Verification Checklist

- Confirm all new public endpoints validate inputs and enforce authz tests.
- Run `pnpm verify` and `pnpm doctor`.
