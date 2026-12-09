# paysplit-web

Next.js 16 (App Router) + TypeScript web app for PaySplit: onboarding and KYC, dashboard, wallets, beneficiaries, split-rule builder, split history, transactions, receipts and statements, settings, and a separate admin area. All data and auth come from the `paysplit-api` repo; this app has no database or Supabase access.

Follow the project rules in `docs/ENGINEERING_RULES.md` (clean code, money and security rules). Ask before breaking one.

## Commands
- `pnpm dev` / `pnpm build` / `pnpm start`
- `pnpm lint` / `pnpm typecheck` / `pnpm test` (Vitest + Testing Library) / `pnpm e2e` (Playwright)
- `pnpm api:types` regenerate `src/lib/api/schema.d.ts` from the API's `openapi.json` (URL in `API_OPENAPI_URL`)

## Stack
Next.js 16.5.x (keep on the latest patched release), React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui (Radix), React Hook Form + Zod, TanStack Query v5, openapi-fetch, Sentry, Vitest, MSW, Playwright, axe-core.

## Layout
- `src/app/(auth)`, `src/app/(app)`, `src/app/(admin)/admin`: route groups. Each route has `loading.tsx` and `error.tsx`.
- `src/components/ui/` shadcn primitives (generated; edit sparingly). `src/components/<feature>/` feature components.
- `src/lib/api/` generated types + one typed client. Server Components and Server Actions call the API with the user's access token; client components use TanStack Query hooks in `src/features/<feature>/queries.ts`.
- `src/lib/format/` money and date formatting (kobo → `₦1,234.56` with `Intl.NumberFormat('en-NG')`, timezone `Africa/Lagos`).
- `src/styles/tokens.css` design tokens exported from Figma; Tailwind theme reads them via `@theme`.
- `src/lib/auth/`: server-only session helpers. Server Actions call the API's login/refresh/logout and store tokens in httpOnly cookies.
- `src/proxy.ts` (Next 16 renamed middleware to proxy) refreshes the access token when it is near expiry, guards routes by role, sets CSP with a nonce and security headers.

## Rules
- Match the Figma file. Use tokens, never hard-coded colours, spacing or font sizes.
- Money arrives as integer kobo strings; never do money math in the browser beyond display. Never parse money with `parseFloat`.
- Every screen has default, empty, loading, error and success states (PRD 10.7 list). Errors explain the next permitted action.
- Accessibility: WCAG 2.2 AA. Labels on every input, visible focus, keyboard reachable dialogs, colour contrast ≥ 4.5:1, status not by colour alone. Run axe in Playwright.
- Forms: one Zod schema per form, shared with React Hook Form; show server validation errors per field.
- Auth tokens: access token in an `__Host-ps_at` cookie (httpOnly, Secure, SameSite=Lax, Path=/, 15 min) and refresh token in `__Host-ps_rt` (httpOnly, Secure, SameSite=Lax, Path=/, 14 days). Never in localStorage, sessionStorage or client JS. Files that read them import `server-only`.
- All API calls go through the Next.js server (Server Components, Server Actions, or route handlers under `/api/*` that proxy with the Bearer token). Mutating route handlers check the `Origin` header against the app's own origin (CSRF).
- Security: only public URLs may be `NEXT_PUBLIC_*`. No database or Supabase keys here. No `dangerouslySetInnerHTML` with user data. Mask BVN/NIN and account numbers in the UI. Admin pages are gated in middleware and again by the API.
- Restricted financial actions show why they are locked and link to the KYC step (FR-02, FR-06); the API is still the real gate.
- Never hand-copy API types; regenerate with `pnpm api:types`.

## Testing
- Component tests for forms and state screens with MSW.
- Playwright E2E for: sign up → verify email → KYC (sandbox) → create wallet + beneficiary + rules → admin pay-in → split result → receipt download. Include an axe check per page.
