// SAMPLE DATA for the design prototype. Shapes follow the real tables (plan_prices, subscriptions, billing_invoices,
// wallet_ledger, wallet_topups, billing_credit_notes) so the page can be wired to /app/billing without redesign.
//
// Prices: Prime ships NO prices (docs/decisions/OPEN-POLICY-DECISIONS.md #6) — the platform team sets them in
// Platform Console → Plans or `php bin/app price:set`. The figures below are the example amounts Prime's own test
// suite uses (PIM Pro ₦25,000/month and ₦250,000/year; Enterprise ₦50,000/month), applied to every product for the
// demo. Enterprise yearly is a sample figure. None of these are live prices.

export const TODAY = '2026-12-02';
export const CURRENCY = 'NGN';

const priceBook = { PRO: { MONTHLY: 2_500_000, YEARLY: 25_000_000 }, ENTERPRISE: { MONTHLY: 5_000_000, YEARLY: 50_000_000 } };
export const PRICES = { PAM: priceBook, RAM: priceBook, TAM: priceBook };

export const COMPANY = {
  name: 'Demo Engineering Ltd', legal_name: 'Demo Engineering Limited', code: 'DEMO', organization: 'Demo Holdings',
  address: '14 Sample Street, Victoria Island, Lagos', tax_identifier: '00000000-0001 (sample)', email: 'accounts@demo.test', country_code: 'NG',
};

export const BILLING_PEOPLE = [
  { name: 'Demo Owner', email: 'owner@demo.test', role: 'Company owner' },
  { name: 'Accounts team', email: 'accounts@demo.test', role: 'Billing admin' },
];

// What has happened since June — the same for every scenario up to November.
const history = [
  { date: '2026-06-14', kind: 'topup', amount: 10_000_000, status: 'SUCCESS', channel: 'Card' },
  { date: '2026-06-28', kind: 'subscribe', edition: 'PAM', plan: 'PRO', interval: 'MONTHLY' },
  { date: '2026-08-03', kind: 'topup', amount: 5_000_000, status: 'SUCCESS', channel: 'Bank transfer' },
  { date: '2026-08-05', kind: 'subscribe', edition: 'RAM', plan: 'PRO', interval: 'MONTHLY' },
  { date: '2026-09-20', kind: 'credit', edition: 'RAM', invoiceIssued: '2026-09-05', amount: 800_000, reason: 'Goodwill credit for the RIM outage on 12 Sep' },
  { date: '2026-09-22', kind: 'schedule', edition: 'RAM', plan: 'ENTERPRISE', interval: 'MONTHLY' },
  { date: '2026-10-01', kind: 'topup', amount: 10_000_000, status: 'FAILED', channel: 'Card', reason: 'Declined by the card issuer' },
  { date: '2026-10-01', kind: 'topup', amount: 10_000_000, status: 'SUCCESS', channel: 'Bank transfer' },
];

export const SCENARIOS = {
  healthy: {
    label: 'Everything paid',
    hint: 'Wallet covers both December renewals.',
    timeline: [...history,
      { date: '2026-11-03', kind: 'topup', amount: 5_000_000, status: 'SUCCESS', channel: 'Card' },
      { date: '2026-11-30', kind: 'topup', amount: 10_000_000, status: 'SUCCESS', channel: 'Bank transfer' }],
  },
  low: {
    label: 'Low balance ahead',
    hint: 'RIM renews on 5 Dec; PIM on 28 Dec will be ₦17,000 short.',
    timeline: [...history,
      { date: '2026-11-03', kind: 'topup', amount: 5_000_000, status: 'SUCCESS', channel: 'Card' },
      { date: '2026-11-30', kind: 'topup', amount: 5_000_000, status: 'SUCCESS', channel: 'Card' }],
  },
  pastDue: {
    label: 'Payment due (grace)',
    hint: 'PIM renewal on 28 Nov could not be paid; a card top-up was then declined.',
    timeline: [...history,
      { date: '2026-11-03', kind: 'topup', amount: 4_000_000, status: 'SUCCESS', channel: 'Card' },
      { date: '2026-12-01', kind: 'topup', amount: 5_000_000, status: 'FAILED', channel: 'Card', reason: 'Card expired' }],
  },
  restricted: {
    label: 'Read-only (restricted)',
    hint: 'RIM went read-only after its grace period; a bank transfer is awaiting confirmation.',
    timeline: [...history,
      { date: '2026-11-30', kind: 'topup', amount: 5_000_000, status: 'PENDING', channel: 'Bank transfer' }],
  },
  pending: {
    label: 'Upgrade awaiting payment',
    hint: 'TIM Pro was chosen on 1 Dec and starts once the wallet can pay for it.',
    timeline: [...history,
      { date: '2026-11-03', kind: 'topup', amount: 5_000_000, status: 'SUCCESS', channel: 'Card' },
      { date: '2026-12-01', kind: 'subscribe', edition: 'TAM', plan: 'PRO', interval: 'MONTHLY' }],
  },
};

export const ROLES = {
  owner: { label: 'Company owner', person: 'Demo Owner', view: true, manage: true, fund: true },
  billing: { label: 'Billing admin', person: 'Accounts team', view: true, manage: true, fund: true },
  admin: { label: 'Company admin', person: 'Ops Admin', view: false, manage: false, fund: false },
};

// Current usage against plan limits (sample counts).
export const USAGE = {
  PAM: { max_users: 18, max_companies: 1, max_sites: 4, max_warehouses: 3, max_products: 3412 },
  RAM: { max_users: 12, max_companies: 1, max_stores: 3, max_registers: 7, max_products: 1960 },
  TAM: { max_users: 4, max_companies: 1, max_sites: 1, max_warehouses: 1, max_products: 312 },
};

// WhatsApp and SMS notices are paid per message from the wallet (ADR-039). Prices are Prime's defaults
// (messaging.price_whatsapp_minor = 1,000; messaging.price_sms_minor = 700); the monthly limit and counts are samples.
export const MESSAGING = { month: 'December 2026', whatsapp: 46, sms: 12, failed: 2, price: { WHATSAPP: 1_000, SMS: 700 }, cap: 1_000_000 };

export const BASE_INPUT = { start: '2026-06-01', today: TODAY, currency: CURRENCY, prices: PRICES, graceDays: 7, company: COMPANY, started: ['PAM', 'RAM', 'TAM'] };
