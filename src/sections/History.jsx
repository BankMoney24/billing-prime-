import React, { useMemo, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import { Chip, Dt, Empty } from '../ui/bits.jsx';
import { money, monthLabel } from '../lib/format.js';
import { timeline } from '../lib/view.js';

const FILTERS = [['all', 'Everything'], ['payments', 'Payments'], ['invoices', 'Invoices'], ['credits', 'Credits & refunds'], ['changes', 'Plan changes'], ['failed', 'Failed payments']];

export default function History({ data, open }) {
  const cur = data.currency;
  const [f, setF] = useState('all');
  const items = useMemo(() => timeline(data), [data]);
  const shown = items.filter((i) => f === 'all' || i.group === f);
  const months = [];
  for (const it of shown) {
    const key = it.date.slice(0, 7);
    if (!months.length || months[months.length - 1].key !== key) months.push({ key, items: [] });
    months[months.length - 1].items.push(it);
  }
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Billing history</h1>
          <p className="muted lead">Everything that happened to your plans, payments and invoices, newest first.</p>
        </div>
      </div>
      <div className="filter-chips wrap" role="group" aria-label="Show">
        {FILTERS.map(([k, l]) => {
          const n = k === 'all' ? items.length : items.filter((i) => i.group === k).length;
          return <button key={k} type="button" aria-pressed={f === k} className={`fchip${f === k ? ' is-on' : ''}`} onClick={() => setF(k)}>{l}<span className="count">{n}</span></button>;
        })}
      </div>
      <section className="panel" aria-label="History">
        {shown.length === 0 ? <Empty icon="history" title="Nothing here yet" /> : months.map((m) => (
          <div key={m.key} className="month">
            <h2 className="month-h">{monthLabel(m.key)}</h2>
            <ol className="timeline" role="list">
              {m.items.map((it) => (
                <li key={it.id}>
                  <span className={`tl-icon state-${it.state ?? 'none'}`}><Icon name={it.icon} size={15} /></span>
                  <div className="tl-body">
                    <p className="tl-title">{it.ref?.kind === 'invoice' ? <button type="button" className="link" onClick={() => open('invoice', { id: it.ref.id })}>{it.title}</button> : it.title}</p>
                    <p className="tl-text"><Dt iso={it.date} />{it.text ? ` · ${it.text}` : ''}</p>
                  </div>
                  {it.amount !== null && it.amount !== undefined && <span className={`tl-amt num ${it.sign === '+' ? 'ok-text' : ''}`}>{it.sign}{money(it.amount, cur)}</span>}
                  {it.state && <Chip state={it.state} icon={false} />}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </>
  );
}
