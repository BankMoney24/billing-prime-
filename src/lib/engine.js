// A small replay of Prime's billing rules (app/Core/Billing/SubscriptionService.php and InvoiceService.php),
// run day by day over sample inputs, so every balance, invoice and status on screen is computed — never typed in.
//
// Rules carried over from the backend:
// • One prepaid company wallet pays every product. Money is integer minor units.
// • A subscription is per company per product (unique company_id + edition_code). Free needs no subscription.
// • Buying a paid plan creates PENDING_PAYMENT; it activates only when the wallet can pay the whole invoice.
// • On renewal an invoice is issued; the wallet pays it, or the plan goes PAST_DUE with a grace period
//   (billing.grace_days, default 7), then RESTRICTED (read-only). Funding the wallet restores it.
// • Plan changes on a paid plan apply from the next renewal — no proration. Cancelling keeps access to the
//   end of the period, then the product goes back to Free. Nothing is deleted.
// • One invoice per subscription period. Invoices keep the price and company details they were issued with.
import { addDays, addInterval, date as fmtDate } from './format.js';
import { EDITIONS, PLAN_META } from './catalog.js';

const STEPS = [3, 5, 2, 7, 4, 6];

export function runBilling(input) {
  const { start, today, currency, prices, graceDays = 7, company } = input;
  const items = [...input.timeline, ...(input.actions ?? []).map((a) => ({ ...a, date: today }))]
    .map((x, i) => ({ ...x, seq: i }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq));

  let balance = 0;
  let invSeq = 211, cnSeq = 6, idSeq = 0;
  const entries = [], invoices = [], notes = [], attempts = [], events = [];
  const subs = [];
  const priceOf = (ed, plan, interval) => prices[ed]?.[plan]?.[interval] ?? null;
  const nextId = (p) => `${p}_${String(++idSeq).padStart(4, '0')}`;

  const ledger = (date, type, direction, amount, description, ref) => {
    balance += direction === 'CREDIT' ? amount : -amount;
    entries.push({ id: nextId('wl'), date, type, direction, amount, balance_after: balance, description, ref });
  };
  const event = (sub, date, type, from, to, details = {}) =>
    events.push({ id: nextId('ev'), date, edition: sub.edition, type, from, to, details });

  const issue = (sub, date) => {
    const end = addInterval(date, sub.interval);
    const label = `${EDITIONS[sub.edition].short} — ${PLAN_META[sub.plan].label} plan (${sub.interval.toLowerCase()})`;
    invSeq += STEPS[invoices.length % STEPS.length]; // the platform sequence is shared by every company, so numbers skip
    const inv = {
      id: nextId('inv'), number: `INV-${date.slice(0, 4)}-${String(invSeq).padStart(6, '0')}`, edition: sub.edition, plan: sub.plan,
      interval: sub.interval, status: 'ISSUED', currency, subtotal: sub.amount, discount: 0, tax: 0, total: sub.amount,
      period_start: date, period_end: end, issued_at: date, paid_at: null, description: label,
      lines: [{ description: `${label} · ${fmtDate(date)} – ${fmtDate(end)}`, quantity: 1, unit: sub.amount, amount: sub.amount }],
      customer: { ...company },
    };
    invoices.push(inv);
    return inv;
  };
  const pay = (inv, date) => {
    if (balance < inv.total) return false;
    ledger(date, 'SUBSCRIPTION_CHARGE', 'DEBIT', inv.total, `Invoice ${inv.number}`, { invoice: inv.id });
    inv.status = 'PAID';
    inv.paid_at = date;
    return true;
  };

  const settle = (date) => {
    for (const sub of subs) {
      if (sub.status === 'PENDING_PAYMENT' && balance >= sub.amount) {
        const inv = issue(sub, date);
        pay(inv, date);
        Object.assign(sub, { status: 'ACTIVE', period_start: date, period_end: inv.period_end });
        event(sub, date, 'ACTIVATED', 'PENDING_PAYMENT', 'ACTIVE', { invoice: inv.number });
      } else if (sub.status === 'PAST_DUE' || sub.status === 'RESTRICTED') {
        const inv = invoices.find((i) => i.edition === sub.edition && i.status === 'ISSUED');
        if (inv && pay(inv, date)) {
          const from = sub.status;
          Object.assign(sub, { status: 'ACTIVE', grace_until: null });
          event(sub, date, 'RESTORED', from, 'ACTIVE', { invoice: inv.number });
        }
      }
    }
  };

  const live = (ed) => subs.find((s) => s.edition === ed && !['CANCELLED', 'EXPIRED'].includes(s.status));

  const renewals = (date) => {
    for (const sub of subs) {
      if (['ACTIVE', 'CANCEL_AT_PERIOD_END'].includes(sub.status) && sub.period_end === date) {
        if (sub.status === 'CANCEL_AT_PERIOD_END') {
          Object.assign(sub, { status: 'CANCELLED', cancelled_at: date });
          event(sub, date, 'CANCELLED', 'CANCEL_AT_PERIOD_END', 'CANCELLED', { now: 'FREE' });
          continue;
        }
        if (sub.next) {
          const from = { plan: sub.plan, interval: sub.interval };
          Object.assign(sub, sub.next, { next: null });
          event(sub, date, 'PLAN_CHANGED', null, null, { from, to: { plan: sub.plan, interval: sub.interval } });
        }
        const inv = issue(sub, date);
        Object.assign(sub, { period_start: date, period_end: inv.period_end });
        if (pay(inv, date)) {
          event(sub, date, 'RENEWED', 'ACTIVE', 'ACTIVE', { invoice: inv.number });
        } else {
          Object.assign(sub, { status: 'PAST_DUE', grace_until: addDays(date, graceDays) });
          event(sub, date, 'PAYMENT_DUE', 'ACTIVE', 'PAST_DUE', { invoice: inv.number, grace_until: sub.grace_until });
        }
      }
      if (sub.status === 'PAST_DUE' && sub.grace_until <= date) {
        sub.status = 'RESTRICTED';
        event(sub, date, 'RESTRICTED', 'PAST_DUE', 'RESTRICTED', {});
      }
    }
  };

  const apply = (it) => {
    const d = it.date;
    switch (it.kind) {
      case 'subscribe': {
        const amount = priceOf(it.edition, it.plan, it.interval);
        if (amount === null || live(it.edition)) return;
        const sub = { id: nextId('sub'), edition: it.edition, plan: it.plan, interval: it.interval, amount, status: 'PENDING_PAYMENT',
          period_start: null, period_end: null, grace_until: null, next: null, created_at: d };
        subs.push(sub);
        event(sub, d, 'CREATED', null, 'PENDING_PAYMENT', { plan: it.plan, interval: it.interval, amount });
        settle(d);
        break;
      }
      case 'topup': {
        const ref = it.ref ?? `PRM-${d.replace(/-/g, '')}-${(46656 + attempts.length * 7919).toString(36).toUpperCase().slice(-4)}`;
        const at = { id: nextId('pay'), date: d, reference: ref, amount: it.amount, currency, status: it.status, reason: it.reason ?? null,
          channel: it.channel ?? null, provider: 'Paystack', receipt: null };
        attempts.push(at);
        if (it.status === 'SUCCESS') {
          ledger(d, 'TOP_UP', 'CREDIT', it.amount, 'Wallet top-up', { payment: at.id });
          at.receipt = `RCT-${d.slice(0, 4)}-${String(40 + attempts.filter((a) => a.receipt).length).padStart(6, '0')}`;
          settle(d);
        }
        break;
      }
      case 'credit': {
        const inv = invoices.find((i) => i.edition === it.edition && i.issued_at === it.invoiceIssued);
        if (!inv) return;
        cnSeq += 1;
        const note = { id: nextId('cn'), number: `CN-${d.slice(0, 4)}-${String(cnSeq).padStart(6, '0')}`, invoice: inv.number, invoice_id: inv.id,
          edition: inv.edition, amount: it.amount, currency, reason: it.reason, issued_at: d };
        notes.push(note);
        ledger(d, 'CREDIT_NOTE', 'CREDIT', it.amount, `Credit note ${note.number}`, { note: note.id });
        settle(d);
        break;
      }
      case 'schedule': {
        const sub = live(it.edition);
        const amount = priceOf(it.edition, it.plan, it.interval);
        if (!sub || amount === null || !['ACTIVE', 'CANCEL_AT_PERIOD_END'].includes(sub.status)) return;
        const same = sub.plan === it.plan && sub.interval === it.interval;
        sub.next = same ? null : { plan: it.plan, interval: it.interval, amount };
        if (sub.status === 'CANCEL_AT_PERIOD_END') sub.status = 'ACTIVE';
        event(sub, d, same ? 'PLAN_CHANGE_CANCELLED' : 'PLAN_CHANGE_SCHEDULED', null, null,
          { to: { plan: it.plan, interval: it.interval }, effective: sub.period_end });
        break;
      }
      case 'cancel': {
        const sub = live(it.edition);
        if (!sub || sub.status !== 'ACTIVE') return;
        Object.assign(sub, { status: 'CANCEL_AT_PERIOD_END', next: null });
        event(sub, d, 'CANCEL_SCHEDULED', 'ACTIVE', 'CANCEL_AT_PERIOD_END', { effective: sub.period_end });
        break;
      }
      case 'resume': {
        const sub = live(it.edition);
        if (!sub || sub.status !== 'CANCEL_AT_PERIOD_END') return;
        sub.status = 'ACTIVE';
        event(sub, d, 'RESUMED', 'CANCEL_AT_PERIOD_END', 'ACTIVE', {});
        break;
      }
      case 'payFromWallet':
        settle(d);
        break;
      default:
    }
  };

  // Day by day: the renewal job runs first (bin/app billing:renew), then whatever happened that day.
  for (let d = start; d <= today; d = addDays(d, 1)) {
    renewals(d);
    for (const it of items.filter((x) => x.date === d)) apply(it);
  }

  // Where each product stands today (company_plan_assignments).
  const products = {};
  for (const ed of Object.keys(EDITIONS)) {
    const sub = live(ed) ?? null;
    const paidPlanActive = sub && !['PENDING_PAYMENT'].includes(sub.status);
    const outstanding = sub ? invoices.find((i) => i.edition === ed && i.status === 'ISSUED') ?? null : null;
    products[ed] = {
      edition: ed,
      started: (input.started ?? []).includes(ed) || !!sub,
      plan: paidPlanActive ? sub.plan : 'FREE',
      sub,
      outstanding,
      due: sub?.status === 'PENDING_PAYMENT' ? sub.amount : outstanding?.total ?? 0,
    };
  }

  // What has to be paid now (overdue first, in the order the backend settles them), then upcoming renewals.
  const dues = subs.filter((s) => ['PENDING_PAYMENT', 'PAST_DUE', 'RESTRICTED'].includes(s.status))
    .map((s) => ({ edition: s.edition, kind: s.status, amount: products[s.edition].due }));
  const dueNow = dues.reduce((t, x) => t + x.amount, 0);
  let running = balance - dueNow;
  const upcoming = subs.filter((s) => s.status === 'ACTIVE')
    .map((s) => ({ edition: s.edition, date: s.period_end, plan: s.next?.plan ?? s.plan, interval: s.next?.interval ?? s.interval,
      amount: s.next?.amount ?? s.amount, changes: !!s.next }))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((u) => { const covered = running >= u.amount; const short = covered ? 0 : u.amount - Math.max(running, 0); running -= u.amount; return { ...u, covered, short }; });

  return {
    today, currency, balance, graceDays,
    entries: entries.reverse(), invoices: invoices.reverse(), notes: notes.reverse(), attempts: attempts.reverse(), events: events.reverse(),
    products, dues, dueNow, shortNow: Math.max(0, dueNow - balance), upcoming,
    upcomingShort: upcoming.reduce((t, u) => t + u.short, 0),
  };
}
