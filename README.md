# paysplit-web

The PaySplit web app: a Next.js 16 front end for splitting a salary into wallets and payments. All data and auth come from [paysplit-api](https://github.com/Expertech-1/paysplit-api); this app has no database access and holds no provider or database keys.

## Requirements

- Node 22 (`.nvmrc`) and pnpm 10 (`corepack enable`)
- A running paysplit-api for sign-in and data

## Getting started

```bash
pnpm install
cp .env.example .env.local   # then set API_URL
pnpm dev                     # http://localhost:3000
```

| Variable | Where | Purpose |
| --- | --- | --- |
| `API_URL` | server only | Base URL of paysplit-api. The app refuses to start without a valid URL. |
| `PROXY_SHARED_SECRET` | server only | Shared with paysplit-api so it rate-limits each browser, not this server. Required on Vercel production. |
| `API_OPENAPI_URL` | `pnpm api:types` only | Where to download the API's OpenAPI spec. |

No variable is `NEXT_PUBLIC_*`: the browser only talks to this app.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Develop, build, serve the production build |
| `pnpm lint` / `pnpm typecheck` | ESLint (no warnings allowed) and TypeScript strict |
| `pnpm test` | Vitest + Testing Library unit and component tests |
| `pnpm e2e` | Playwright smoke tests with axe checks against the production build (run `pnpm build` first) |
| `pnpm api:types` | Regenerate `src/lib/api/schema.d.ts` from the API's OpenAPI spec |

## How it fits together

- **Routes** live in route groups: `src/app/(auth)` (sign in, register), `src/app/(app)` (customer area), `src/app/(admin)/admin` (admin area). Each group has `loading.tsx` and `error.tsx`.
- **Session.** Login and register are Server Actions (`src/features/auth/actions.ts`). The API returns tokens to the Next.js server, which stores them in `__Host-ps_at` (access, 15 min) and `__Host-ps_rt` (refresh, 14 days) cookies: httpOnly, Secure, SameSite=Lax. Tokens never reach browser JavaScript or storage. Server code calls the API with `Authorization: Bearer <access token>` (`src/lib/api/http.ts`).
- **Proxy** (`src/proxy.ts`, the Next 16 name for middleware) runs before each page: it builds a per-request nonce CSP, refreshes the access token in its last minute (rotating the refresh token), and redirects away from pages the session cannot open. The proxy check is optimistic; pages call `requireUser()` / `requireAdmin()` and the API is the real gate.
- **Security headers.** CSP with nonce and `strict-dynamic` (per request), plus HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and COOP (`src/lib/security/headers.ts`). Every page renders per request so the nonce reaches its scripts; Cache Components and Partial Prefetching stay off for that reason.
- **KYC** (`/verify`, `src/components/kyc`, `src/features/kyc`): profile (country and phone), then BVN or NIN, then a selfie liveness check, resuming at the API's `nextStep`. The selfie is taken with the browser camera (`Permissions-Policy: camera=(self)`), scaled to 640 px JPEG and sent through a Server Action; the ID number and photo are never kept in the browser after a check. The dashboard shows the status, what is locked and the next step. `/verify-email` confirms the emailed token on a button press so link scanners cannot use it up.
- **Forms** use one Zod schema shared by React Hook Form in the browser and the Server Action on the server. Server field errors appear on the matching input.
- **Client data** goes through TanStack Query (`src/app/providers.tsx`).
- **Design tokens** live in `src/styles/tokens.css` and feed the Tailwind v4 theme in `src/app/globals.css`. The current values are placeholders until the Figma variables are exported. UI primitives are shadcn/ui (Radix) in `src/components/ui`.

## API contract

The API's OpenAPI spec is the contract; never hand-copy API types. Run `pnpm api:types` after the API changes (`API_OPENAPI_URL` can be a URL or a path such as `../paysplit-api/openapi.json`). `src/lib/api/*.ts` also check responses at runtime with Zod schemas declared `satisfies z.ZodType<components["schemas"][...]>`, so a spec change that the runtime checks miss fails `pnpm typecheck`.

## Deploying

Vercel, with server functions in Frankfurt next to the API (`vercel.json`). The checklist is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Rules

Read [CLAUDE.md](CLAUDE.md) and [docs/ENGINEERING_RULES.md](docs/ENGINEERING_RULES.md) before changing code. CI (lint, typecheck, test, build, e2e, CodeQL, gitleaks) must be green before merge.
