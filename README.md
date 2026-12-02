# Prime billing — design prototype

A standalone, hostable redesign of **Prime ERP → Settings → Billing** for PIM, RIM and TIM.
Built from the Prime repository (`BankMoney24/Prime-`, v0.148.0, commit `7fad7a4`) **without changing it**:
the design tokens, Inter fonts, logo, icon set, plan catalogue, limits, roles and billing rules are all taken from that code.

## Deploy

**Vercel:** push this folder to a new GitHub repo → vercel.com → *Add New Project* → import it. `vercel.json` sets everything (Vite, `npm run build`, `dist`). Or from the folder: `npx vercel --prod`.

**Netlify / Cloudflare Pages:** build command `npm run build`, output directory `dist`.

**Local:** `npm install && npm run dev`.

`npm run build:single` makes one self-contained `dist-single/index.html` (fonts and logo inlined) that can be hosted anywhere.

## What's real and what's sample

| From Prime's code | Sample (marked in the UI) |
|---|---|
| Plans FREE / PRO / ENTERPRISE per product, every capability name, plan limits (`database/seeders/catalog/commercial.php`) | Prices — Prime ships none. Uses the amounts from Prime's own tests: Pro ₦25,000/month, ₦250,000/year; Enterprise ₦50,000/month. Enterprise yearly (₦500,000) is a sample figure |
| One subscription per company **per product**; one prepaid company wallet pays all three | Company details, usage counts, payment history |
| Rules replayed in `src/lib/engine.js`: charge on renewal, 7-day grace → read-only, auto-settle on top-up, plan changes at next renewal with no proration, cancel → Free at period end, one invoice per period | WhatsApp/SMS counts and monthly cap (prices are Prime's defaults: ₦10 / ₦7) |
| Paystack top-ups, ₦100 minimum, ₦500,000 maximum, quick amounts ₦25k / ₦50k / ₦100k | |
| Roles: only Company owner and Billing admin hold `billing.view/manage/fund_wallet` | |
| Invoice numbering `INV-YYYY-NNNNNN`, credit notes `CN-…`, `Money::format` | |

## Review controls

The dark bar at the top switches between five states (everything paid, low balance ahead, payment due in grace, read-only, upgrade awaiting payment) and three viewers (owner, billing admin, company admin with no access). Every action — upgrade, downgrade, cancel, keep, add funds with success / pending / declined — runs through the engine, so balances, invoices and statuses always reconcile. *Reset* returns to the scenario's start.

## Wiring it to Prime

`src/data/scenarios.js` and `runBilling()` produce the same shapes the real `BillingController` reads (`subscriptions`, `billing_invoices`, `wallet_ledger`, `wallet_topups`, `billing_credit_notes`, `plan_prices`). To go live, replace that output with a JSON endpoint over those tables and point the buttons at the existing routes: `POST /app/billing/upgrade`, `/change-plan`, `/cancel`, `/resume`, `/topups`, `/pay-from-wallet`, and `GET /app/billing/invoices/{id}`. The server keeps every price and total; this page never sends one.

## Structure

```
src/lib/engine.js     billing rules (mirror of SubscriptionService / InvoiceService)
src/lib/catalog.js    editions, plans, limits, roles (from Prime's catalogue)
src/lib/view.js       plain-language status lines, alerts, history timeline
src/sections/*        Overview, Plans, Invoices, Wallet & payments, History, Usage, Settings
src/dialogs/*         plan-change confirmation, add funds + checkout, invoice / receipt documents
src/data/*            icons.json + catalog.json exported from Prime; sample scenarios
```
# billing-prime-
