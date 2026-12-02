import React from 'react';
import Icon from '../ui/Icon.jsx';
import { Meter, ProductTile, Chip, SectionHead } from '../ui/bits.jsx';
import { EDITIONS, EDITION_CODES, CAPACITY, LIMIT_ICON, PLAN_META, PLANS, PLAN_RANK, limitsFor, fmtLimit } from '../lib/catalog.js';
import { money } from '../lib/format.js';
import { USAGE, MESSAGING } from '../data/scenarios.js';

export default function Usage({ data, go }) {
  const cur = data.currency;
  const m = MESSAGING;
  const spent = m.whatsapp * m.price.WHATSAPP + m.sms * m.price.SMS;
  const pct = Math.min(100, Math.round((spent / m.cap) * 100));
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Usage &amp; limits</h1>
          <p className="muted lead">How much of each plan you use. Plans have limits, not usage charges — the only metered cost is WhatsApp and SMS notices.</p>
        </div>
      </div>

      <div className="usage-grid">
        {EDITION_CODES.map((code) => {
          const p = data.products[code];
          const lim = limitsFor(p.plan);
          const near = Object.keys(CAPACITY[code]).filter((k) => lim[k] !== null && lim[k] !== undefined && USAGE[code][k] / lim[k] >= 0.8);
          const nextPlan = PLANS[PLAN_RANK[p.plan] + 1];
          return (
            <section key={code} className={`panel usage-card tone-${EDITIONS[code].tone}`} aria-labelledby={`u-${code}`}>
              <div className="pc-head">
                <ProductTile edition={code} />
                <div className="pc-titles"><p className="pc-eyebrow">{EDITIONS[code].name}</p><h2 className="h3" id={`u-${code}`}>{EDITIONS[code].short} {PLAN_META[p.plan].label}</h2></div>
                {near.length > 0 ? <Chip state="PAST_DUE">{near.length === 1 ? 'Near a limit' : `${near.length} near limits`}</Chip> : <Chip state="ACTIVE">Within limits</Chip>}
              </div>
              <ul className="usage-list" role="list">
                {Object.entries(CAPACITY[code]).map(([k, unit]) => {
                  const used = USAGE[code][k];
                  const max = lim[k];
                  return (
                    <li key={k}>
                      <div className="pc-meter-row"><span><Icon name={LIMIT_ICON[k]} size={15} />{unit[0].toUpperCase() + unit.slice(1)}</span>
                        <span className="tabular"><b>{used.toLocaleString('en-GB')}</b> of {fmtLimit(max)}{max !== null && max !== undefined && <span className="muted"> · {Math.max(0, max - used).toLocaleString('en-GB')} left</span>}</span></div>
                      <Meter value={used} max={max} label={`${unit}: ${used} of ${fmtLimit(max)}`} />
                    </li>
                  );
                })}
              </ul>
              {near.length > 0 && nextPlan && (
                <p className="usage-hint"><Icon name="info" size={15} />At a limit, Prime stops you adding more — nothing existing is removed. {PLAN_META[nextPlan].label} raises the limits.
                  <button type="button" className="link" onClick={() => go('plans', { edition: code })}>See {PLAN_META[nextPlan].label}</button></p>
              )}
            </section>
          );
        })}
      </div>

      <section className="panel" aria-labelledby="msg-h">
        <SectionHead id="msg-h" title={`WhatsApp and SMS — ${m.month}`} desc="Notices sent to people's verified numbers, paid per message from the wallet. Undelivered messages are refunded." />
        <dl className="msg-stats">
          <div><dt>WhatsApp</dt><dd>{m.whatsapp}<small> × {money(m.price.WHATSAPP, cur)}</small></dd></div>
          <div><dt>SMS</dt><dd>{m.sms}<small> × {money(m.price.SMS, cur)}</small></dd></div>
          <div><dt>Not delivered (refunded)</dt><dd>{m.failed}</dd></div>
          <div><dt>Spent</dt><dd>{money(spent, cur)}<small> of {money(m.cap, cur)}</small></dd></div>
        </dl>
        <Meter value={spent} max={m.cap} label={`${pct}% of this month's messaging limit used`} />
        <p className="muted small mt">{pct}% of the monthly limit. When it is reached, WhatsApp and SMS notices pause until next month. Change the limit under Setup → Policies → Notifications.</p>
      </section>
      <p className="muted small">Usage counts on this page are sample figures. Plan limits are Prime's current development values.</p>
    </>
  );
}
