# Deploying the web app

The web app runs on Vercel. It talks only to paysplit-api (on Render, see paysplit-api
`docs/DEPLOYMENT.md`), from the server, so it needs only the API's URL and one secret shared with the API. That secret lets the API
believe the browser IP the web server forwards, so each browser gets its own rate limit.

`vercel.json` pins server functions to Frankfurt (`fra1`), next to the API and its database, so
each server-side API call stays in one region.

## One-time setup

1. Deploy the API first and check that `https://<api>.onrender.com/health` returns
   `{"status":"ok"}`.
2. In Vercel: **Add New > Project**, import `Expertech-1/paysplit-web`. Vercel detects Next.js
   and pnpm; keep the default build settings.
3. **Environment Variables**, for Production and Preview:

   | Key       | Value                                                    |
   | --------- | -------------------------------------------------------- |
   | `API_URL` | the Render URL, e.g. `https://paysplit-api.onrender.com` |
   | `PROXY_SHARED_SECRET` | the same value as on the API (see the API's deployment guide) |

   Do not add a `NEXT_PUBLIC_` variant: the browser never calls the API directly.
4. Deploy. Copy the production URL (e.g. `https://paysplit-web.vercel.app`) into the API's
   `WEB_APP_URL` on Render, which the API uses for CORS and for links in emails, and let Render
   redeploy.

## Checking a deployment

- The home page loads and the response carries `Content-Security-Policy` with a nonce and
  `Strict-Transport-Security`.
- Signing in sets `__Host-ps_at` and `__Host-ps_rt` as `HttpOnly; Secure; SameSite=Lax; Path=/`,
  and neither token is readable from the browser console.
- If sign-in or data pages fail after a quiet period, the free Render API was probably asleep;
  the keep-awake monitor in the API's deployment guide prevents this.
