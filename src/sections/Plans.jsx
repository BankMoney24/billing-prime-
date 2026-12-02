import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import { Chip, ProductTile, SectionHead, Notice } from '../ui/bits.jsx';
import { EDITIONS, EDITION_CODES, PLANS, PLAN_META, PLAN_RANK, CAPACITY, LIMIT_ICON, limitsFor, fmtLimit, unitFor, featuresFor, featureDiff, featureIcon } from '../lib/catalog.js';
import { money, moneyShort, date } from '../lib/format.js';
import { per } from '../lib/view.js';
import { PRICES } from '../data/scenarios.js';

const GROUPS = { core: 'Platform', inventory: 'Inventory', requests: 'Requests', procurement: 'Purchasing', approvals: 'Approvals', assets: 'Assets',
  maintenance: 'Maintenance', finance: 'Finance', budgets: 'Budgets', projects: 'Projects', grants: 'Grants', accountability: 'People', suppliers: 'Suppliers',
  imports: 'Platform', pos: 'Point of sale', retail: 'Retail', tool: 'Tools' };

export default function Plans({ data, role, open, act, planFocus, setPlanFocus }) {
  const edition = planFocus;
  const prod = data.products[edition];
  const sub = prod.sub;
  const ed = EDITIONS[edition];
  const [tier, setTier] = useState(prod.plan === 'FREE' ? 'PRO' : prod.plan);
  const [interval, setInterval] = useState(sub?.interval ?? 'MONTHLY');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => { setTier(prod.plan === 'FREE' && !sub ? 'PRO' : sub?.status === 'PENDING_PAYMENT' ? sub.plan : prod.plan); setInterval(sub?.interval ?? 'MONTHLY'); setShowAll(false); }, [edition]); // eslint-disable-line

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Plans</h1>
          <p className="muted lead">Each product has its own plan, paid from the company wallet. Prices are in {data.currency}.</p>
        </div>
      </div>

      <div className="product-switch" role="tablist" aria-label="Choose a product">
        {EDITION_CODES.map((code) => {
          const p = data.products[code];
          const here = code === edition;
          return (
            <button key={code} type="button" role="tab" aria-selected={here} className={`ps-item tone-${EDITIONS[code].tone}${here ? ' is-current' : ''}`} onClick={() => setPlanFocus(code)}>
              <ProductTile edition={code} />
              <span className="ps-text"><b>{EDITIONS[code].short}</b><small>{EDITIONS[code].name}</small></span>
              <span className="ps-plan">{PLAN_META[p.plan].label}</span>
            </button>
          );
        })}
      </div>

      <PlanChooser key={edition} {...{ data, role, open, act, edition, ed, prod, sub, tier, setTier, interval, setInterval, showAll, setShowAll }} />
      <CompareTable edition={edition} data={data} current={prod.plan} />
    </>
  );
}

/** Current public price (plan_prices) for a product, plan and interval; null when not on sale. */
function priceOf(data, edition, plan, interval) {
  if (plan === 'FREE') return 0;
  return PRICES[edition]?.[plan]?.[interval] ?? null;
}

function PlanChooser({ data, role, open, act, edition, ed, prod, sub, tier, setTier, interval, setInterval, showAll, setShowAll }) {
  const cur = data.currency;
  const price = priceOf(data, edition, tier, interval);
  const monthly = priceOf(data, edition, tier, 'MONTHLY');
  const yearly = priceOf(data, edition, tier, 'YEARLY');
  const saving = monthly && yearly && yearly < monthly * 12 ? monthly * 12 - yearly : 0;
  const lower = PLANS[PLAN_RANK[tier] - 1];
  const items = tier === 'FREE' ? featuresFor(edition, 'FREE') : featureDiff(edition, lower, tier).added;
  const visible = showAll ? items : items.slice(0, 8);
  const lim = limitsFor(tier);
  const cap = CAPACITY[edition];
  const cta = decide({ role, prod, sub, tier, interval, price });

  return (
    <section className={`panel chooser tone-${ed.tone}`} aria-labelledby="chooser-h">
      <div className="chooser-top">
        <h2 className="h2" id="chooser-h">Change your {ed.short} plan</h2>
        <p className="muted">{ed.blurb}</p>
      </div>

      <div className="segmented tiers" role="radiogroup" aria-label="Plan">
        {PLANS.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={tier === p} className={`seg${tier === p ? ' is-on' : ''}`} onClick={() => { setTier(p); setShowAll(false); }}>
            <Icon name={PLAN_META[p].icon} size={15} />{PLAN_META[p].label}
            {prod.plan === p && <span className="seg-dot" title="Your current plan"><span className="sr-only"> (current)</span></span>}
          </button>
        ))}
      </div>

      {tier !== 'FREE' && (
        <div className="segmented small intervals" role="radiogroup" aria-label="Billing frequency">
          {['MONTHLY', 'YEARLY'].map((i) => (
            <button key={i} type="button" role="radio" aria-checked={interval === i} disabled={priceOf(data, edition, tier, i) === null}
              className={`seg${interval === i ? ' is-on' : ''}`} onClick={() => setInterval(i)}>
              {i === 'MONTHLY' ? 'Monthly' : 'Yearly'}{i === 'YEARLY' && saving > 0 && <span className="seg-save">save {moneyShort(saving, cur)}</span>}
            </button>
          ))}
        </div>
      )}

      <div className="price-pill" aria-live="polite">
        <Icon name="check-circle" size={16} />
        {tier === 'FREE' ? <b>Free</b> : price === null ? <b>Price on request</b> : <><b>{moneyShort(price, cur)}</b><span>/ {per(interval)}</span></>}
        {tier !== 'FREE' && interval === 'YEARLY' && saving > 0 && <span className="price-note">{moneyShort(Math.round(yearly / 12), cur)} a month, billed yearly</span>}
      </div>

      <div className="chooser-cta">
        {cta.button && <button type="button" className={`btn ${cta.primary ? 'btn-primary' : 'btn-quiet'} btn-lg`} disabled={cta.disabled}
          onClick={() => {
            if (cta.kind === 'funds') open('funds', { preset: Math.max(0, prod.due - data.balance) || undefined });
            else if (cta.kind === 'resume') act({ kind: 'resume', edition }, { text: `${ed.short} ${PLAN_META[sub.plan].label} continues. Nothing changes.` });
            else if (cta.kind) open('change', { edition, plan: tier, interval, mode: cta.kind });
          }}>{cta.button}</button>}
        {cta.note && <p className="chooser-note">{cta.note}</p>}
      </div>

      <ul className="limit-chips" role="list" aria-label={`${PLAN_META[tier].label} limits`}>
        {Object.entries(cap).map(([k, unit]) => (
          <li key={k}><Icon name={LIMIT_ICON[k]} size={15} /><b>{fmtLimit(lim[k])}</b> {unitFor(lim[k], unit)}</li>
        ))}
      </ul>

      <h3 className="feature-heading">{tier === 'FREE' ? `Included in ${ed.short} Free` : `New in ${PLAN_META[tier].label}`} <span className="muted">· {items.length} features</span></h3>
      <div className="feature-grid">
        {tier !== 'FREE' && (
          <article className="feature-card is-everything">
            <div className="fc-head"><h4>Everything in {PLAN_META[lower].label}</h4><span className="fc-icon"><Icon name="layers" size={17} /></span></div>
            <p>All {featuresFor(edition, lower).length} {PLAN_META[lower].label} features and its limits, raised as shown above.</p>
          </article>
        )}
        {visible.map((f) => (
          <article key={f.key} className="feature-card">
            <div className="fc-head"><h4>{f.title}{f.status === 'COMING_SOON' && <span className="tag">Coming soon</span>}</h4><span className="fc-icon"><Icon name={featureIcon(f.name)} size={17} /></span></div>
            {f.detail && <p>{f.detail}</p>}
          </article>
        ))}
      </div>
      {items.length > 8 && (
        <button type="button" className="btn btn-ghost show-more" aria-expanded={showAll} onClick={() => setShowAll((s) => !s)}>
          {showAll ? 'Show fewer' : `Show all ${items.length} features`}<Icon name={showAll ? 'chevron-up' : 'chevron-down'} size={15} />
        </button>
      )}
    </section>
  );
}

/** Which action makes sense for this tier, following the backend's rules for each subscription state. */
function decide({ role, prod, sub, tier, interval, price }) {
  const L = PLAN_META[tier].label;
  if (!role.manage) return { note: 'Only company owners and billing admins can change plans.' };
  if (!sub) {
    if (tier === 'FREE') return { button: 'Current plan', disabled: true, note: 'Free has no charge and no end date.' };
    if (price === null) return { note: `${L} isn't on sale in this currency yet — contact Prime to move to ${L}.` };
    return { button: `Upgrade to ${L}`, primary: true, kind: 'start', note: `Paid from the wallet when you confirm — ${money(price)} now, then every ${per(interval)}.` };
  }
  const same = sub.plan === tier && sub.interval === interval;
  switch (sub.status) {
    case 'PENDING_PAYMENT':
      if (sub.plan === tier) return { button: role.fund ? 'Add funds to start' : 'Awaiting payment', primary: true, kind: role.fund ? 'funds' : null, disabled: !role.fund, note: `${L} starts as soon as the wallet holds ${money(sub.amount)}.` };
      return { button: 'Unavailable', disabled: true, note: `${PLAN_META[sub.plan].label} is waiting for payment. Fund the wallet to start it first.` };
    case 'PAST_DUE':
    case 'RESTRICTED':
      return { button: role.fund ? 'Pay overdue invoice first' : 'Payment overdue', primary: true, kind: role.fund ? 'funds' : null, disabled: !role.fund, note: 'Plan changes open again once the overdue invoice is paid.' };
    case 'CANCEL_AT_PERIOD_END':
      if (sub.plan === tier && same) return { button: `Keep ${L}`, primary: true, kind: 'resume', note: `Withdraws the cancellation. Renews ${date(sub.period_end)} as before.` };
      if (tier === 'FREE') return { button: `Moves to Free on ${date(sub.period_end)}`, disabled: true, note: 'Nothing is deleted. Wallet credit stays available.' };
      return { button: PLAN_RANK[tier] > PLAN_RANK[sub.plan] ? `Upgrade to ${L}` : `Switch to ${L}`, kind: 'change', primary: true, note: `Takes effect at your renewal date (${date(sub.period_end)}) — no charge now.` };
    default: // ACTIVE
      if (same) {
        if (sub.next) return { button: `Keep ${L}`, kind: 'keep', note: `A change to ${PLAN_META[sub.next.plan].label} is scheduled for ${date(sub.period_end)}. Keep ${L} to withdraw it.` };
        return { button: 'Current plan', disabled: true, note: `Renews ${date(sub.period_end)} at ${money(sub.amount)}.` };
      }
      if (sub.next && sub.next.plan === tier && sub.next.interval === interval) return { button: `Scheduled for ${date(sub.period_end)}`, disabled: true, note: 'Already scheduled. Nothing is charged until then.' };
      if (tier === 'FREE') return { button: 'Move to Free', kind: 'cancel', note: `Takes effect at your renewal date (${date(sub.period_end)}) — no charge now. Nothing is deleted.` };
      if (price === null) return { note: `${L} isn't on sale in this currency yet.` };
      if (sub.plan === tier) return { button: `Switch to ${interval === 'YEARLY' ? 'yearly' : 'monthly'} billing`, kind: 'change', primary: true, note: `Takes effect at your renewal date (${date(sub.period_end)}) — no charge now.` };
      return { button: PLAN_RANK[tier] > PLAN_RANK[sub.plan] ? `Upgrade to ${L}` : `Downgrade to ${L}`, kind: 'change', primary: PLAN_RANK[tier] > PLAN_RANK[sub.plan],
        note: `Takes effect at your renewal date (${date(sub.period_end)}) — no charge now.` };
  }
}

function CompareTable({ edition, data, current }) {
  const cur = data.currency;
  const cap = CAPACITY[edition];
  const [open, setOpen] = useState(false);
  const all = useMemo(() => {
    const ent = featuresFor(edition, 'ENTERPRISE');
    const sets = Object.fromEntries(PLANS.map((p) => [p, new Set(featuresFor(edition, p).map((f) => f.key))]));
    const groups = {};
    for (const f of ent) (groups[GROUPS[f.key.split('.')[0]] ?? 'Other'] ??= []).push({ ...f, on: PLANS.map((p) => sets[p].has(f.key)) });
    return groups;
  }, [edition]);
  return (
    <section className="panel" aria-labelledby="compare-h">
      <SectionHead id="compare-h" title={`Compare ${EDITIONS[edition].short} plans`} desc="Limits and prices side by side. These apply to this product only." />
      <div className="table-wrap">
        <table className="compare">
          <thead><tr><th scope="col"><span className="sr-only">Item</span></th>{PLANS.map((p) => <th key={p} scope="col" className={p === current ? 'is-current' : ''}>{PLAN_META[p].label}{p === current && <small>Your plan</small>}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Monthly</th>{PLANS.map((p) => { const v = priceOf(data, edition, p, 'MONTHLY'); return <td key={p} className={p === current ? 'is-current' : ''}>{v === null ? 'On request' : v === 0 ? 'Free' : moneyShort(v, cur)}</td>; })}</tr>
            <tr><th scope="row">Yearly</th>{PLANS.map((p) => { const v = priceOf(data, edition, p, 'YEARLY'); return <td key={p} className={p === current ? 'is-current' : ''}>{v === null ? 'On request' : v === 0 ? 'Free' : moneyShort(v, cur)}</td>; })}</tr>
            {Object.entries(cap).map(([k, unit]) => (
              <tr key={k}><th scope="row"><Icon name={LIMIT_ICON[k]} size={15} />{unit[0].toUpperCase() + unit.slice(1)}</th>{PLANS.map((p) => <td key={p} className={p === current ? 'is-current' : ''}>{fmtLimit(limitsFor(p)[k])}</td>)}</tr>
            ))}
            <tr><th scope="row">Features</th>{PLANS.map((p) => <td key={p} className={p === current ? 'is-current' : ''}>{featuresFor(edition, p).length}</td>)}</tr>
          </tbody>
          {open && Object.entries(all).map(([g, rows]) => (
            <tbody key={g} className="compare-group">
              <tr><th scope="rowgroup" colSpan={4} className="group-h">{g}</th></tr>
              {rows.map((f) => (
                <tr key={f.key}><th scope="row" className="feature-name">{f.title}</th>
                  {f.on.map((on, i) => <td key={i} className={PLANS[i] === current ? 'is-current' : ''}>{on ? <Icon name="check" size={16} label="Included" className="ok-text" /> : <span className="dash" aria-label="Not included">—</span>}</td>)}</tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <button type="button" className="btn btn-ghost show-more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? 'Hide feature list' : 'Compare every feature'}<Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} />
      </button>
      <p className="muted small">Plan limits are Prime's current development values and may change before launch. Prices shown are sample figures.</p>
    </section>
  );
}
