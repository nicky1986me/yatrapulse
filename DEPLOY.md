# YatraPulse Deployment Guide

## 1. Required Environment Variables

Set these variables in your hosting dashboard (never commit `.env.local` or secrets to Git):

| Variable | Value (Demo Mode) | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enforces strict secret validation and HTTPS-only session cookies |
| `TRAVEL_PROVIDER_MODE` | `sandbox` | Uses seeded deterministic demo inventory (`irctc_psp` fails closed until partner endpoints are wired) |
| `SESSION_SECRET` | `<64-char hex secret>` | Required (`>= 32` chars, non-placeholder) for HMAC-signed session cookies (`src/lib/env.ts`) |

Generate a fresh `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 2. Option 1: Deploy to Render (Free Demo Tier)

`render.yaml` is pre-configured with `/api/health` and automatic `SESSION_SECRET` generation.

1. Push the `yatrapulse` directory to a GitHub repository.
2. Open [Render Dashboard](https://dashboard.render.com) -> **New** -> **Blueprint**.
3. Connect your GitHub repository and approve the Blueprint (`yatrapulse`).
4. Render builds with `npm ci --include=dev && npm run build`, starts with `npm run start`, and generates a unique `SESSION_SECRET`.

> Note: Render's `free` plan spins down after 15 minutes of inactivity, which clears in-memory `SandboxStore` demo bookings. Upgrade to `starter` for always-on memory or attach PostgreSQL + Redis for persistence.

---

## 3. Option 2: Deploy to Railway (Single-Instance Node Host)

`railway.json` is pre-configured using Railpack (`npm run build` / `npm run start`) and `/api/health`.

1. Push the `yatrapulse` directory to GitHub.
2. In [Railway](https://railway.com), create a **New Project -> Deploy from GitHub repo**.
3. Go to **Variables** and add:
   - `TRAVEL_PROVIDER_MODE=sandbox`
   - `SESSION_SECRET=<output of crypto.randomBytes(32).toString('hex')>`
4. Generate a public domain under **Settings -> Networking -> Generate Domain**.

---

## 4. Option 3: Docker (VPS / Cloud Run / Coolify)

```bash
docker build -t yatrapulse .
docker run -d --name yatrapulse -p 3000:3000 \
  -e TRAVEL_PROVIDER_MODE=sandbox \
  -e SESSION_SECRET="<your-generated-64-char-secret>" \
  yatrapulse
```

Verify healthcheck:

```bash
curl http://127.0.0.1:3000/api/health
```

Put Nginx / Caddy / Cloudflare in front of port `3000` with HTTPS enabled (required so `Secure` session cookies are sent by browsers).

---

## 5. Moving from Public Demo to Real Live Ticketing

Before switching from `sandbox` to `irctc_psp` for paying customers:

1. Replace in-memory `SandboxStore` (`src/lib/providers/sandbox/sandbox-store.ts`) and rate limiting (`src/lib/http/rate-limit.ts`) with PostgreSQL + Redis.
2. Add user authentication (OTP/OAuth) tied to persistent passenger/booking tables.
3. Complete official **IRCTC B2C PSP / RSP** partner onboarding, configure `IRCTC_PSP_BASE_URL`, `IRCTC_PSP_CLIENT_ID`, `IRCTC_PSP_CLIENT_SECRET`, and implement live endpoints inside `src/lib/providers/irctc-psp/IrctcPspAdapter.ts`.
4. Integrate a payment gateway (Razorpay / Cashfree / PayU) with verified server-side webhooks.
