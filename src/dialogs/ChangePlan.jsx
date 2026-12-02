import React, { useState } from 'react';
import Icon from '../ui/Icon.jsx';
import { Dialog, ProductTile, Notice } from '../ui/bits.jsx';
import { EDITIONS, PLAN_META, CAPACITY, limitsFor, fmtLimit, featureDiff } from '../lib/catalog.js';
import { money, date } from '../lib/format.js';
import { per } from '../lib/view.js';
import { PRICES } from '../data/scenarios.js';

/**
 * The confirmation every plan change goes through: what you have, what you'll have, what it costs today and at
 * renewal, when it takes effect, and what is added or removed — before anything happens.
 */
export default function ChangePlan({ data, edition, plan, interval, mode, onClose, act, open }) {
  const cur = data.currency;
  const ed = EDITIONS[edition];
  const prod = data.products[edition];
  const sub = prod.sub;
  const fromPlan = prod.plan;
  const toPlan = mode === 'cancel' ? 'FREE' : mode === 'keep' ? sub.plan : plan;
  const toInterval = mode === 'cancel' ? null : mode === 'keep' ? sub.interval : interval;
  const newPrice = toPlan === 'FREE' ? 0 : PRICES[edition][toPlan][toInterval];
  const curPrice = sub && sub.status !== 'PENDING_PAYMENT' ? sub.amount : 0;
  const starting = mode === 'start';
  const effective = starting ? data.today : sub.period_end;
  const chargeNow = starting ? newPrice : 0;
  const canPayNow = data.balance >= chargeNow;
  const diff = featureDiff(edition, mode === 'keep' ? sub.next.plan : fromPlan, toPlan);
  const limFrom = limitsFor(mode === 'keep' ? sub.next.plan : fromPlan);
  const limTo = limitsFor(toPlan);
  const limitChanges = Object.entries(CAPACITY[edition]).filter(([k]) => limFrom[k] !== limTo[k]);
  const downgrade = diff.removed.length > 0 || limitChanges.some(([k]) => (limTo[k] ?? Infinity) < (limFrom[k] ?? Infinity));
  const [ack, setAck] = useState(!downgrade);
  const [busy, setBusy] = useState(false);

  const title = mode === 'cancel' ? `Move ${ed.short} to Free?` : mode === 'keep' ? `Keep ${ed.short} ${PLAN_META[toPlan].label}?` : `${starting ? 'Upgrade' : 'Change'} ${ed.short} to ${PLAN_META[toPlan].label}?`;

  const confirm = () => {
    setBusy(true);
    // In Prime this posts to /app/billing/{upgrade|change-plan|cancel}; the server re-reads the price and does the work.
    setTimeout(() => {
      if (mode === 'start') act({ kind: 'subscribe', edition, plan: toPlan, interval: toInterval },
        canPayNow ? { text: `${ed.short} ${PLAN_META[toPlan].label} is active. ${money(chargeNow, cur)} was paid from the wallet.` }
          : { tone: 'info', text: `${ed.short} ${PLAN_META[toPlan].label} is waiting for payment. Add funds to start it.` });
      else if (mode === 'cancel') act({ kind: 'cancel', edition }, { text: `${ed.short} moves to Free on ${date(effective)}. Nothing is deleted.` });
      else act({ kind: 'schedule', edition, plan: toPlan, interval: toInterval }, { text: mode === 'keep' ? `${ed.short} stays on ${PLAN_META[toPlan].label}.` : `${ed.short} moves to ${PLAN_META[toPlan].label} on ${date(effective)}. Nothing is charged today.` });
      onClose();
      if (mode === 'start' && !canPayNow) open('funds', { preset: chargeNow - data.balance });
    }, 650);
  };

  const rows = [
    ['Plan', `${ed.short} ${PLAN_META[mode === 'keep' ? sub.next.plan : fromPlan].label}${sub && sub.status !== 'PENDING_PAYMENT' && mode !== 'keep' ? ` · ${sub.interval.toLowerCase()}` : ''}`, `${ed.short} ${PLAN_META[toPlan].label}${toInterval ? ` · ${toInterval.toLowerCase()}` : ''}`],
    ['Price', curPrice ? `${money(curPrice, cur)} / ${per(sub.interval)}` : 'Free', newPrice ? `${money(newPrice, cur)} / ${per(toInterval)}` : 'Free'],
  ];

  return (
    <Dialog open onClose={onClose} title={title} subtitle={ed.name} size="md"
      footer={<>
        <button type="button" className="btn btn-ghost" onClick={onClose}>Not now</button>
        <button type="button" className={`btn ${mode === 'cancel' ? 'btn-danger' : 'btn-primary'}`} disabled={!ack || busy} onClick={confirm}>
          {busy ? <><span className="spinner" aria-hidden="true" />Saving…</> : mode === 'cancel' ? 'Move to Free at renewal' : mode === 'keep' ? `Keep ${PLAN_META[toPlan].label}` : starting ? (canPayNow ? `Pay ${money(chargeNow, cur)} and upgrade` : 'Choose plan and add funds') : 'Confirm change'}
        </button>
      </>}>
      <div className="confirm-hero">
        <ProductTile edition={edition} size="lg" />
        <div className="confirm-flow"><span>{PLAN_META[mode === 'keep' ? sub.next.plan : fromPlan].label}</span><Icon name="arrow-right" size={16} /><b>{PLAN_META[toPlan].label}</b></div>
      </div>

      <table className="confirm-table">
        <thead><tr><th scope="col"><span className="sr-only">Item</span></th><th scope="col">{mode === 'keep' ? 'Scheduled' : 'Now'}</th><th scope="col">After</th></tr></thead>
        <tbody>{rows.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td><b>{b}</b></td></tr>)}</tbody>
      </table>

      <dl className="confirm-money">
        <div><dt>Charged today</dt><dd>{money(chargeNow, cur)}</dd></div>
        <div><dt>Takes effect</dt><dd>{starting ? 'Today, once paid' : date(effective)}</dd></div>
        <div><dt>{toPlan === 'FREE' ? 'After that' : 'Then every ' + per(toInterval)}</dt><dd>{toPlan === 'FREE' ? 'No charge' : money(newPrice, cur)}</dd></div>
        <div><dt>{starting ? 'Wallet after payment' : 'Wallet today'}</dt><dd>{money(starting && canPayNow ? data.balance - chargeNow : data.balance, cur)}</dd></div>
      </dl>

      {starting && !canPayNow && (
        <Notice tone="info" title={`The wallet needs ${money(chargeNow - data.balance, cur)} more`}>
          The plan is reserved now and starts the moment the wallet can pay it. Until then {ed.short} stays on Free.
        </Notice>
      )}
      {!starting && <p className="muted small"><Icon name="info" size={14} /> Prime doesn't prorate: you keep your current plan until {date(effective)}, then the new price applies. Nothing is charged today.</p>}

      {(diff.added.length > 0 || limitChanges.length > 0) && (
        <div className="changes">
          {limitChanges.length > 0 && (
            <ul className="change-list" role="list" aria-label="Limit changes">
              {limitChanges.map(([k, unit]) => {
                const up = (limTo[k] ?? Infinity) > (limFrom[k] ?? Infinity);
                return <li key={k} className={up ? 'up' : 'down'}><Icon name={up ? 'trending-up' : 'trending-down'} size={15} />{unit[0].toUpperCase() + unit.slice(1)}: {fmtLimit(limFrom[k])} → <b>{fmtLimit(limTo[k])}</b></li>;
              })}
            </ul>
          )}
          {diff.added.length > 0 && <details className="change-details"><summary><Icon name="plus" size={15} />{diff.added.length} features added</summary><ul role="list">{diff.added.map((f) => <li key={f.key}>{f.title}</li>)}</ul></details>}
        </div>
      )}

      {downgrade && (
        <div className="downgrade">
          {diff.removed.length > 0 && <details className="change-details bad" open={diff.removed.length <= 6}><summary><Icon name="minus" size={15} />{diff.removed.length} features you'll lose access to</summary><ul role="list">{diff.removed.map((f) => <li key={f.key}>{f.title}</li>)}</ul></details>}
          <Notice tone="warn" icon="shield" title="Your records stay — only access changes">
            Nothing is deleted. Records made with features you lose stay in Prime and remain readable and exportable. Where you are above a new limit, you can keep what you have but can't add more until you are under it.
          </Notice>
          <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />I understand which features and limits change on {date(effective)}.</label>
        </div>
      )}
    </Dialog>
  );
}
