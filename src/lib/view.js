// Plain-language summaries of where each product stands — written once, used on every screen.
import { EDITIONS, PLAN_META } from './catalog.js';
import { money, moneyShort, date, daysBetween } from './format.js';

export const per = (interval) => (interval === 'YEARLY' ? 'year' : 'month');

export function productView(data, edition) {
  const p = data.products[edition];
  const ed = EDITIONS[edition];
  const sub = p.sub;
  const cur = data.currency;
  const state = !p.started ? 'NOT_STARTED' : sub ? sub.status : 'FREE';
  const planLabel = PLAN_META[p.plan].label;
  const v = { edition, ed, p, sub, state, planLabel, title: `${ed.short} ${planLabel}`, price: null, line: '', next: null, needsAction: false };

  if (!p.started) {
    v.line = `${ed.short} starts on Free and uses the people, places and records you already have.`;
    return v;
  }
  if (!sub) {
    v.price = 'No charge';
    v.line = 'Included at no cost. Upgrade whenever you need more.';
    return v;
  }
  const amount = `${moneyShort(sub.amount, cur)} / ${per(sub.interval)}`;
  switch (sub.status) {
    case 'ACTIVE':
      v.price = amount;
      v.line = `Renews ${date(sub.period_end)}, paid from the company wallet.`;
      if (sub.next) v.next = `Moves to ${PLAN_META[sub.next.plan].label} (${sub.next.interval.toLowerCase()}, ${moneyShort(sub.next.amount, cur)}) on ${date(sub.period_end)}.`;
      break;
    case 'CANCEL_AT_PERIOD_END':
      v.price = amount;
      v.line = `Cancelled — full access until ${date(sub.period_end)}, then ${ed.short} returns to Free. Nothing is deleted.`;
      break;
    case 'PENDING_PAYMENT':
      v.title = `${ed.short} Free`;
      v.planLabel = 'Free';
      v.price = 'No charge yet';
      v.line = `${PLAN_META[sub.plan].label} (${moneyShort(sub.amount, cur)} / ${per(sub.interval)}) starts as soon as the wallet can pay for it.`;
      v.needsAction = true;
      break;
    case 'PAST_DUE': {
      const left = daysBetween(data.today, sub.grace_until);
      v.price = amount;
      v.line = `Renewal on ${date(sub.period_start)} is unpaid. Everything keeps working until ${date(sub.grace_until)}${left > 0 ? ` (${left} day${left === 1 ? '' : 's'})` : ''}.`;
      v.needsAction = true;
      break;
    }
    case 'RESTRICTED':
      v.price = amount;
      v.line = `Read-only since ${date(sub.grace_until)}. You can view and export everything; pay the invoice to make changes again.`;
      v.needsAction = true;
      break;
    default:
      v.price = amount;
  }
  return v;
}

/** The single most important thing to tell the person, worst first. */
export function headline(data) {
  const cur = data.currency;
  const views = Object.keys(data.products).map((e) => productView(data, e));
  const restricted = views.find((v) => v.state === 'RESTRICTED');
  const pastDue = views.find((v) => v.state === 'PAST_DUE');
  const pending = views.find((v) => v.state === 'PENDING_PAYMENT');
  if (restricted) return { tone: 'bad', edition: restricted.edition, title: `${restricted.ed.short} is read-only until its invoice is paid`,
    text: `Invoice ${restricted.p.outstanding?.number} for ${money(restricted.p.due, cur)} was not paid within the ${data.graceDays}-day grace period. Your data is safe and everyone can still view and export it.` };
  if (pastDue) return { tone: 'warn', edition: pastDue.edition, title: `${pastDue.ed.short} renewal payment is due`,
    text: `Invoice ${pastDue.p.outstanding?.number} for ${money(pastDue.p.due, cur)} is unpaid. Add funds by ${date(pastDue.sub.grace_until)} to avoid read-only restrictions.` };
  if (pending) return { tone: 'info', edition: pending.edition, title: `${pending.ed.short} ${PLAN_META[pending.sub.plan].label} is waiting for payment`,
    text: `It starts the moment the wallet holds ${money(pending.sub.amount, cur)}. Until then ${pending.ed.short} stays on Free.` };
  const short = data.upcoming.find((u) => !u.covered);
  if (short) return { tone: 'warn', edition: short.edition, title: `Your wallet won't cover the ${EDITIONS[short.edition].short} renewal on ${date(short.date)}`,
    text: `Add at least ${money(data.upcomingShort, cur)} before then so every product keeps renewing on time.` };
  return null;
}

/** Amount to suggest in the Add funds dialog: what is due now, plus upcoming renewals within 31 days. */
export function suggestedTopUp(data) {
  const soon = data.upcoming.filter((u) => daysBetween(data.today, u.date) <= 31).reduce((t, u) => t + u.amount, 0);
  const now = data.dueNow;
  return { now: Math.max(0, now - data.balance), soon: Math.max(0, now + soon - data.balance) };
}

/** Everything that happened, newest first, for History and Recent activity. */
export function timeline(data) {
  const cur = data.currency;
  const out = [];
  for (const a of data.attempts) {
    out.push({ id: a.id, date: a.date, group: a.status === 'FAILED' ? 'failed' : 'payments', icon: 'credit-card', state: a.status,
      title: a.status === 'SUCCESS' ? `Added ${money(a.amount, cur)} to the wallet` : a.status === 'FAILED' ? `Payment of ${money(a.amount, cur)} failed` : `Payment of ${money(a.amount, cur)} is being confirmed`,
      text: [a.channel, a.reason, a.reference].filter(Boolean).join(' · '), amount: a.status === 'SUCCESS' ? a.amount : null, sign: '+', ref: { kind: 'payment', id: a.id } });
  }
  for (const i of data.invoices) {
    const st = invoiceState(data, i).state;
    out.push({ id: i.id, date: i.issued_at, group: 'invoices', icon: 'file-text', state: st,
      title: `${i.number} · ${i.description}`, text: i.status === 'PAID' ? `Paid from the wallet on ${date(i.paid_at)}` : 'Not paid yet — the wallet was short',
      amount: i.total, sign: '−', edition: i.edition, ref: { kind: 'invoice', id: i.id } });
  }
  for (const n of data.notes) {
    out.push({ id: n.id, date: n.issued_at, group: 'credits', icon: 'rotate-ccw', state: 'CREDITED', title: `Credit note ${n.number} against ${n.invoice}`,
      text: n.reason, amount: n.amount, sign: '+', edition: n.edition });
  }
  const EV = {
    CREATED: (e) => [`${EDITIONS[e.edition].short} ${PLAN_META[e.details.plan].label} chosen`, 'Waiting for the wallet to pay the first invoice', 'zap', 'PENDING'],
    ACTIVATED: (e) => [`${EDITIONS[e.edition].short} plan started`, `First invoice ${e.details.invoice} paid`, 'check-circle', 'ACTIVE'],
    PLAN_CHANGE_SCHEDULED: (e) => [`${EDITIONS[e.edition].short} change to ${PLAN_META[e.details.to.plan].label} scheduled`, `Takes effect ${date(e.details.effective)} — no charge until then`, 'calendar', null],
    PLAN_CHANGE_CANCELLED: (e) => [`${EDITIONS[e.edition].short} scheduled change withdrawn`, 'The current plan continues', 'calendar', null],
    PLAN_CHANGED: (e) => [`${EDITIONS[e.edition].short} moved to ${PLAN_META[e.details.to.plan].label}`, `From ${PLAN_META[e.details.from.plan].label} at renewal`, PLAN_RANK_ICON(e), null],
    PAYMENT_DUE: (e) => [`${EDITIONS[e.edition].short} renewal could not be paid`, `Grace period until ${date(e.details.grace_until)}`, 'alert', 'PAST_DUE'],
    RESTRICTED: (e) => [`${EDITIONS[e.edition].short} became read-only`, 'The grace period ended without payment', 'lock', 'RESTRICTED'],
    RESTORED: (e) => [`${EDITIONS[e.edition].short} restored`, `Invoice ${e.details.invoice} paid`, 'check-circle', 'ACTIVE'],
    CANCEL_SCHEDULED: (e) => [`${EDITIONS[e.edition].short} cancelled at period end`, `Access continues until ${date(e.details.effective)}`, 'x-circle', null],
    RESUMED: (e) => [`${EDITIONS[e.edition].short} subscription kept`, 'Cancellation withdrawn', 'rotate-ccw', null],
    CANCELLED: (e) => [`${EDITIONS[e.edition].short} returned to Free`, 'The paid period ended', 'gift', 'CANCELLED'],
  };
  for (const e of data.events) {
    if (e.type === 'RENEWED') continue; // the invoice line already says it
    const f = EV[e.type];
    if (!f) continue;
    const [title, text, icon, state] = f(e);
    out.push({ id: e.id, date: e.date, group: 'changes', icon, state, title, text, edition: e.edition });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
}
const PLAN_RANK_ICON = (e) => ({ FREE: 0, PRO: 1, ENTERPRISE: 2 }[e.details.to.plan] > { FREE: 0, PRO: 1, ENTERPRISE: 2 }[e.details.from.plan] ? 'trending-up' : 'trending-down');

/** An invoice's state in people's words: paid, due within the grace period, or overdue (product read-only). */
export function invoiceState(data, inv) {
  if (inv.status === 'PAID') return { state: 'PAID', due: inv.issued_at };
  if (inv.status === 'VOID') return { state: 'VOID', due: null };
  const sub = data.products[inv.edition]?.sub;
  if (sub?.status === 'RESTRICTED') return { state: 'OVERDUE', due: sub.grace_until };
  return { state: 'DUE', due: sub?.grace_until ?? inv.issued_at };
}
