# ClassicRemit

Cross-border remittance MVP for sending money into East Africa: sender pays via Pesapal, the
backend confirms payment, the recipient gets an SMS pickup code, and an approved agent verifies
and pays out cash. Built per `east_africa_remittance_platform_blueprint.docx` and the marketing
design in `classic_remit_marketing_pages.html`.

## Stack

- **Backend**: Node.js, Express, TypeScript, Prisma + SQLite, JWT auth, Zod validation
- **Frontend**: React, Vite, TypeScript, React Router (no CSS framework — a small hand-rolled
  design system in `frontend/src/styles/global.css`, matching the original marketing page)
- **Payments**: Pesapal API 3.0 (OAuth token, SubmitOrderRequest, GetTransactionStatus, IPN)
- **SMS**: pluggable provider — `console` (default, logs + stores in DB, no external account
  needed) or `africastalking`

## Project layout

```
backend/    Express API, Prisma schema/migrations, seed script
frontend/   React app: marketing site, sender app, agent portal, admin dashboard
```

## Quick start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev --name init   # creates dev.db and applies schema
npx tsx prisma/seed.ts               # demo users, agents, rates, fees
npm run dev                          # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                          # http://localhost:5173 (proxies /api to :4000)
```

Open http://localhost:5173.

### Demo accounts (from the seed script)

| Role        | Email                                   | Password             |
|-------------|------------------------------------------|-----------------------|
| Super Admin | superadmin@classicremit.example          | SuperAdmin123!        |
| Admin       | admin@classicremit.example               | AdminPass123!         |
| Compliance  | compliance@classicremit.example          | CompliancePass123!    |
| Sender      | sender@example.com                       | SenderPass123!        |
| Agent       | agent.kampala@classicremit.example       | AgentPass123!         |
| Agent       | agent.gulu@classicremit.example          | AgentPass123!         |
| Agent       | agent.nairobi@classicremit.example       | AgentPass123!         |

## How payment works without real Pesapal credentials

If `PESAPAL_CONSUMER_KEY` / `PESAPAL_CONSUMER_SECRET` are not set in `backend/.env`, the payment
service automatically falls back to a **mock checkout**: the sender is routed to
`/transfer/mock-checkout` in the frontend, where "Simulate successful payment" drives the exact
same backend code path (`markPaymentConfirmed` → compliance check → pickup code generation → SMS)
that a real Pesapal IPN would trigger. Add real sandbox keys from
https://developer.pesapal.com to exercise the live SubmitOrderRequest / callback / IPN flow —
no frontend code changes are needed, `initiateTransferPayment` switches automatically.

## Core workflow (enforced server-side, not just in the UI)

1. Sender gets a live quote (`GET /api/transfers/quote`) and creates a transfer — status
   `AWAITING_PAYMENT`.
2. Sender pays (`POST /api/transfers/:id/pay`) → Pesapal `SubmitOrderRequest` or mock checkout →
   status `PAYMENT_PENDING`.
3. Pesapal calls back / sends an IPN, or the mock checkout is confirmed → backend verifies status
   server-side before doing anything else.
4. If the amount is above `COMPLIANCE_REVIEW_THRESHOLD` or the sender's KYC isn't verified, the
   transfer goes to `ON_HOLD` and appears in the admin Compliance queue instead of generating a
   pickup code.
5. Otherwise a 6-digit pickup code is generated, an SMS is sent to the recipient, and the
   transfer moves to `READY_FOR_PAYOUT`.
6. The assigned agent verifies pickup code + recipient phone (and records an ID number) in the
   agent portal before the transfer is marked `PAID_OUT` — agent float is decremented and
   commission is recorded. Wrong codes are rate-limited (`MAX_PICKUP_ATTEMPTS`) and put the
   transfer `ON_HOLD` after repeated failures.

Every state transition writes an `AuditLog` row; every SMS attempt writes an `SmsLog` row —
both are visible in the admin dashboard.

## Environment variables

See `backend/.env.example` for the full list (Pesapal, SMS provider, fee/rate defaults, transfer
limits, compliance threshold, pickup code expiry). `frontend/.env.example` only needs
`VITE_API_BASE_URL` (defaults to `/api`, proxied to the backend by Vite in dev).

## What's not in this MVP

Per the blueprint's own MVP scope: mobile money / bank deposit payout, automated sanctions/PEP
screening, WhatsApp notifications, and a recipient-facing status page are explicitly phase 2 and
are not implemented here. Cash pickup through agents is the complete, working path end to end.
