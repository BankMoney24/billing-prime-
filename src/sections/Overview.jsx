import React from 'react';
import Icon from '../ui/Icon.jsx';
import { Chip, Meter, Notice, ProductTile, Dt, SectionHead, Empty } from '../ui/bits.jsx';
import { EDITIONS, EDITION_CODES, CAPACITY, limitsFor, fmtLimit } from '../lib/catalog.js';
import { money, moneyShort, date, daysBetween } from '../lib/format.js';
import { productView, suggestedTopUp, timeline, per } from '../lib/view.js';
import { USAGE } from '../data/scenarios.js';

export default function Overview({ data, role, go, open, act, alert }) {
  const cur = data.currency;
  const views = EDITION_CODES.map((e) => productView(data, e));
  const paying = views.filter((v) => v.sub && ['ACTIVE', 'CANCEL_AT_PERIOD_END', 'PAST_DUE', 'RESTRICTED'].includes(v.sub.status));
  const monthly = paying.filter((v) => v.sub.interval === 'MONTHLY').reduce((t, v) => t + v.sub.amount, 0);
  const yearly = paying.filter((v) => v.sub.interval === 'YEARLY').reduce((t, v) => t + v.sub.amount, 0);
  const next = data.upcoming[0];
  const lastPaid = data.attempts.find((a) => a.status === 'SUCCESS');
  const pendingPay = data.attempts.find((a) => a.status === 'PENDING');
  const recentFail = data.attempts.find((a) => a.status === 'FAILED' && daysBetween(a.date, data.today) <= 7);
  const sug = suggestedTopUp(data);
  const recent = timeline(data).slice(0, 6);
  const upcomingTotal = data.upcoming.reduce((t, u) => t + u.amount, 0) + data.dueNow;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow"><Icon name="billing" size={14} />Billing · {data.today && date(data.today)}</p>
          <h1 className="h1">Billing overview</h1>
          <p className="muted lead">One company wallet pays for PIM, RIM and TIM. Each product has its own plan.</p>
        </div>
        {role.fund && <button type="button" className="btn btn-primary" onClick={() => open('funds')}><Icon name="plus" />Add funds</button>}
      </div>

      {alert && (
        <Notice tone={alert.tone} title={alert.title}
          actions={<>
            {role.fund && <button type="button" className="btn btn-primary btn-sm" onClick={() => open('funds', { preset: sug.now || sug.soon || undefined })}>
              <Icon name="plus" size={15} />{sug.now > 0 ? `Add ${moneyShort(sug.now, cur)}` : sug.soon > 0 ? `Add ${moneyShort(sug.soon, cur)}` : 'Add funds'}</button>}
            {data.dueNow > 0 && data.shortNow === 0 && role.fund && <button type="button" className="btn btn-quiet btn-sm" onClick={() => act({ kind: 'payFromWallet' }, { text: 'Paid from the wallet.' })}>Pay from wallet</button>}
            {data.products[alert.edition]?.outstanding && <button type="button" className="btn btn-ghost btn-sm" onClick={() => open('invoice', { id: data.products[alert.edition].outstanding.id })}>View invoice</button>}
          </>}>
          {alert.text}
          {sug.now > 0 && sug.soon > sug.now && <> Adding {money(sug.soon, cur)} also covers renewals in the next 31 days.</>}
          {pendingPay && pendingPay.amount >= sug.now && <> <b>Your {money(pendingPay.amount, cur)} payment being confirmed will cover this once Paystack confirms it — there's no need to pay again.</b></>}
        </Notice>
      )}
      {pendingPay && (
        <Notice tone="info" icon="clock" title={`${money(pendingPay.amount, cur)} payment is being confirmed`}>
          Your {pendingPay.channel?.toLowerCase()} of {date(pendingPay.date)} ({pendingPay.reference}) has not been confirmed by Paystack yet. It is added to the wallet only once confirmed — you don't need to pay again.
        </Notice>
      )}
      {recentFail && !alert && (
        <Notice tone="warn" title="A recent payment didn't go through">
          {money(recentFail.amount, cur)} on {date(recentFail.date)} — {recentFail.reason?.toLowerCase()}. Nothing was charged. <button type="button" className="link" onClick={() => go('wallet')}>See payments</button>
        </Notice>
      )}

      <section className="stats" aria-label="Billing at a glance">
        <article className="stat stat-wallet">
          <p className="stat-label"><Icon name="wallet" size={15} />Wallet balance</p>
          <p className="stat-value">{moneyShort(data.balance, cur)}</p>
          <p className="stat-foot">{upcomingTotal === 0 ? 'Nothing due soon' : data.balance >= upcomingTotal ? `Covers all ${moneyShort(upcomingTotal, cur)} due next` : `${moneyShort(upcomingTotal - data.balance, cur)} short of the ${moneyShort(upcomingTotal, cur)} due next`}</p>
        </article>
        <article className="stat">
          <p className="stat-label"><Icon name="calendar" size={15} />Next payment</p>
          {data.dueNow > 0 ? (<>
            <p className="stat-value warn-text">{moneyShort(data.dueNow, cur)}</p>
            <p className="stat-foot">Due now · {data.dues.map((d) => EDITIONS[d.edition].short).join(', ')}</p>
          </>) : next ? (<>
            <p className="stat-value">{moneyShort(next.amount, cur)}</p>
            <p className="stat-foot"><Dt iso={next.date} /> · {EDITIONS[next.edition].short} {next.changes ? '(new plan)' : ''} · from wallet</p>
          </>) : (<><p className="stat-value">—</p><p className="stat-foot">No paid plans</p></>)}
        </article>
        <article className="stat">
          <p className="stat-label"><Icon name="rotate-ccw" size={15} />Recurring cost</p>
          <p className="stat-value">{monthly || !yearly ? moneyShort(monthly, cur) : moneyShort(yearly, cur)}<span className="stat-unit"> / {monthly || !yearly ? 'month' : 'year'}</span></p>
          <p className="stat-foot">{paying.length === 0 ? 'Every product is on Free' : `${paying.map((v) => v.ed.short).join(' + ')}${monthly && yearly ? ` · plus ${moneyShort(yearly, cur)} / year` : ''}`}</p>
        </article>
        <article className="stat">
          <p className="stat-label"><Icon name="check-circle" size={15} />Last payment</p>
          {lastPaid ? (<><p className="stat-value">{moneyShort(lastPaid.amount, cur)}</p><p className="stat-foot"><Dt iso={lastPaid.date} /> · {lastPaid.channel} · added to wallet</p></>)
            : (<><p className="stat-value">—</p><p className="stat-foot">No payments yet</p></>)}
        </article>
      </section>

      <SectionHead title="Your products" desc="What each product costs, and whether it needs anything from you.">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => go('plans')}><Icon name="grid" size={15} />Compare plans</button>
      </SectionHead>
      <div className="product-grid">
        {views.map((v) => <ProductCard key={v.edition} v={v} data={data} role={role} go={go} open={open} act={act} />)}
      </div>

      <div className="two-col">
        <section className="panel" aria-labelledby="upcoming-h">
          <SectionHead id="upcoming-h" title="Upcoming charges" desc="Prime charges the wallet on each renewal date and emails the invoice." />
          {data.dues.length === 0 && data.upcoming.length === 0 ? <Empty icon="calendar" title="Nothing to pay">Every product is on Free.</Empty> : (
            <>
              <CoverageBar data={data} total={upcomingTotal} />
              <ol className="charge-list" role="list">
                {data.dues.map((d) => (
                  <li key={`due-${d.edition}`} className="charge is-due">
                    <span className="charge-date"><b>Now</b></span>
                    <ProductTile edition={d.edition} size="sm" />
                    <span className="charge-what"><b>{EDITIONS[d.edition].short}</b> {d.kind === 'PENDING_PAYMENT' ? 'first payment' : 'overdue renewal'}</span>
                    <span className="charge-amt">{money(d.amount, cur)}</span>
                    <Chip state={d.kind === 'PENDING_PAYMENT' ? 'PENDING_PAYMENT' : d.kind === 'RESTRICTED' ? 'OVERDUE' : 'DUE'} />
                  </li>
                ))}
                {data.upcoming.map((u) => (
                  <li key={u.edition} className="charge">
                    <span className="charge-date"><b>{date(u.date).split(' ').slice(0, 2).join(' ')}</b><small>{daysBetween(data.today, u.date)} days</small></span>
                    <ProductTile edition={u.edition} size="sm" />
                    <span className="charge-what"><b>{EDITIONS[u.edition].short}</b> {u.plan === 'PRO' ? 'Pro' : 'Enterprise'} · {u.interval.toLowerCase()}{u.changes && <em className="tag">new plan</em>}</span>
                    <span className="charge-amt">{money(u.amount, cur)}</span>
                    {u.covered ? <span className="chip chip-ok"><Icon name="check" size={13} />Covered</span> : <span className="chip chip-warn"><Icon name="alert" size={13} />{moneyShort(u.short, cur)} short</span>}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>

        <section className="panel" aria-labelledby="recent-h">
          <SectionHead id="recent-h" title="Recent activity">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => go('history')}>All history<Icon name="arrow-right" size={15} /></button>
          </SectionHead>
          <ul className="activity" role="list">
            {recent.map((r) => (
              <li key={r.id}>
                <span className={`activity-icon state-${r.state ?? 'none'}`}><Icon name={r.icon} size={15} /></span>
                <span className="activity-text"><b>{r.title}</b><small><Dt iso={r.date} />{r.text ? ` · ${r.text}` : ''}</small></span>
                {r.state && <Chip state={r.state} icon={false} />}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel how" aria-labelledby="how-h">
        <h2 className="h3" id="how-h">How Prime billing works</h2>
        <ol className="how-steps" role="list">
          <li><span className="how-n">1</span><div><b>Add funds to the wallet</b><p className="muted">Pay securely through Paystack. The wallet pays for every product; credit can't be withdrawn.</p></div></li>
          <li><span className="how-n">2</span><div><b>Each plan renews from the wallet</b><p className="muted">On the renewal date Prime takes the plan price and issues an invoice. No card is charged automatically.</p></div></li>
          <li><span className="how-n">3</span><div><b>Short? You get {data.graceDays} days</b><p className="muted">Everything keeps working during the grace period. After it, that product becomes read-only until paid — nothing is deleted.</p></div></li>
        </ol>
      </section>
    </>
  );
}

function CoverageBar({ data, total }) {
  const cur = data.currency;
  const pct = total > 0 ? Math.min(100, Math.round((data.balance / total) * 100)) : 100;
  const ok = data.balance >= total;
  return (
    <div className="coverage">
      <div className="coverage-row"><span>Wallet {moneyShort(data.balance, cur)}</span><span className="muted">needed {moneyShort(total, cur)}</span></div>
      <div className={`coverage-bar${ok ? ' is-ok' : ''}`} role="img" aria-label={`The wallet covers ${pct}% of the charges below`}><span style={{ width: `${pct}%` }} /></div>
      <p className={ok ? 'ok-text small' : 'warn-text small'}>{ok ? 'The wallet covers everything below.' : `Add ${money(total - data.balance, cur)} to cover everything below.`}</p>
    </div>
  );
}

function ProductCard({ v, data, role, go, open, act }) {
  const cur = data.currency;
  const cap = CAPACITY[v.edition];
  const lim = limitsFor(v.p.plan);
  const meters = ['max_users', 'max_products'];
  return (
    <article className={`product-card tone-${v.ed.tone}${v.needsAction ? ' needs-action' : ''}`} aria-labelledby={`pc-${v.edition}`}>
      <div className="pc-head">
        <ProductTile edition={v.edition} size="lg" />
        <div className="pc-titles"><p className="pc-eyebrow">{v.ed.short} · {v.ed.name}</p><h3 id={`pc-${v.edition}`} className="pc-plan">{v.state === 'NOT_STARTED' ? 'Not started' : v.planLabel}</h3></div>
        <Chip state={v.state}>{v.state === 'CANCEL_AT_PERIOD_END' ? `Ends ${date(v.sub.period_end)}` : undefined}</Chip>
      </div>
      {v.price && <p className="pc-price">{v.price}</p>}
      <p className="pc-line">{v.line}</p>
      {v.next && <p className="pc-next"><Icon name="calendar" size={14} />{v.next}</p>}
      {v.state !== 'NOT_STARTED' && (
        <div className="pc-meters">
          {meters.map((k) => (
            <div key={k} className="pc-meter">
              <div className="pc-meter-row"><span>{cap[k][0].toUpperCase() + cap[k].slice(1)}</span><span className="tabular">{USAGE[v.edition][k].toLocaleString('en-GB')} / {fmtLimit(lim[k])}</span></div>
              <Meter value={USAGE[v.edition][k]} max={lim[k]} label={`${cap[k]} used`} />
            </div>
          ))}
        </div>
      )}
      <div className="pc-actions">
        {v.needsAction && role.fund && v.p.due > 0 && (
          data.balance >= v.p.due
            ? <button type="button" className="btn btn-primary btn-sm" onClick={() => act({ kind: 'payFromWallet' }, { text: `Paid ${money(v.p.due, cur)} from the wallet.` })}>Pay {moneyShort(v.p.due, cur)} from wallet</button>
            : <button type="button" className="btn btn-primary btn-sm" onClick={() => open('funds', { preset: v.p.due - data.balance })}>Add {moneyShort(v.p.due - data.balance, cur)}</button>
        )}
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => go('plans', { edition: v.edition })}>
          {v.state === 'NOT_STARTED' ? `Start ${v.ed.short} free` : role.manage ? 'Manage plan' : 'See plans'}<Icon name="arrow-right" size={15} /></button>
        {v.p.outstanding && <button type="button" className="btn btn-ghost btn-sm" onClick={() => open('invoice', { id: v.p.outstanding.id })}>Invoice</button>}
      </div>
    </article>
  );
}
