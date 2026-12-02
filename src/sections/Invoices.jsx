import React, { useMemo, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import { Chip, ProductTile, Dt, Empty, SectionHead } from '../ui/bits.jsx';
import { EDITIONS, EDITION_CODES } from '../lib/catalog.js';
import { money, date } from '../lib/format.js';
import { invoiceState } from '../lib/view.js';

const FILTERS = [['ALL', 'All'], ['UNPAID', 'Unpaid'], ['PAID', 'Paid']];

export default function Invoices({ data, open }) {
  const cur = data.currency;
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('ALL');
  const [edition, setEdition] = useState('ALL');
  const rows = useMemo(() => data.invoices.map((i) => ({ ...i, ...invoiceState(data, i) })), [data]);
  const unpaid = rows.filter((r) => r.state === 'DUE' || r.state === 'OVERDUE');
  const shown = rows.filter((r) =>
    (status === 'ALL' || (status === 'PAID' ? r.state === 'PAID' : r.state === 'DUE' || r.state === 'OVERDUE'))
    && (edition === 'ALL' || r.edition === edition)
    && (!q || `${r.number} ${r.description} ${date(r.issued_at)}`.toLowerCase().includes(q.trim().toLowerCase())));
  const paidTotal = rows.filter((r) => r.state === 'PAID').reduce((t, r) => t + r.total, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Invoices</h1>
          <p className="muted lead">One invoice for each plan period. Each keeps the price and company details it was issued with.</p>
        </div>
      </div>

      <div className="mini-stats">
        <div><span className="muted">Invoices</span><b>{rows.length}</b></div>
        <div><span className="muted">Paid this year</span><b>{money(paidTotal, cur)}</b></div>
        <div><span className="muted">Unpaid</span><b className={unpaid.length ? 'warn-text' : ''}>{unpaid.length ? money(unpaid.reduce((t, r) => t + r.total, 0), cur) : 'None'}</b></div>
        <div><span className="muted">Credit notes</span><b>{data.notes.length}</b></div>
      </div>

      <section className="panel" aria-labelledby="inv-h">
        <h2 className="sr-only" id="inv-h">Invoice list</h2>
        <div className="toolbar">
          <label className="search"><Icon name="search" size={16} /><span className="sr-only">Search invoices</span>
            <input type="search" placeholder="Search number, product or date" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="filter-chips" role="group" aria-label="Filter by status">
            {FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={status === k} className={`fchip${status === k ? ' is-on' : ''}`} onClick={() => setStatus(k)}>{l}{k === 'UNPAID' && unpaid.length > 0 && <span className="count">{unpaid.length}</span>}</button>)}
          </div>
          <label className="select-label"><span className="sr-only">Product</span>
            <select className="select" value={edition} onChange={(e) => setEdition(e.target.value)}>
              <option value="ALL">All products</option>
              {EDITION_CODES.map((c) => <option key={c} value={c}>{EDITIONS[c].short}</option>)}
            </select></label>
        </div>

        {shown.length === 0 ? <Empty icon="file-text" title="No invoices match">Try another search or filter.</Empty> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Invoice</th><th scope="col">Product</th><th scope="col">Billing period</th><th scope="col">Issued</th><th scope="col">Due</th><th scope="col" className="num">Amount</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className={r.state !== 'PAID' ? 'row-attn' : ''}>
                    <td data-label="Invoice"><button type="button" className="link mono" onClick={() => open('invoice', { id: r.id })}>{r.number}</button></td>
                    <td data-label="Product"><span className="cell-product"><ProductTile edition={r.edition} size="sm" />{EDITIONS[r.edition].short} {r.plan === 'PRO' ? 'Pro' : 'Enterprise'}</span></td>
                    <td data-label="Period">{date(r.period_start)} – {date(r.period_end)}</td>
                    <td data-label="Issued"><Dt iso={r.issued_at} /></td>
                    <td data-label="Due">{r.due ? <Dt iso={r.due} /> : '—'}</td>
                    <td data-label="Amount" className="num">{money(r.total, cur)}</td>
                    <td data-label="Status"><Chip state={r.state} /></td>
                    <td className="row-actions">
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`View ${r.number}`} onClick={() => open('invoice', { id: r.id })}><Icon name="eye" size={16} /></button>
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Download ${r.number} as PDF`} onClick={() => open('invoice', { id: r.id, print: true })}><Icon name="download" size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="cn-h">
        <SectionHead id="cn-h" title="Credit notes" desc="Money Prime gave back against an invoice. It goes into the wallet and pays future charges." />
        {data.notes.length === 0 ? <Empty icon="rotate-ccw" title="No credit notes" /> : (
          <ul className="simple-list" role="list">
            {data.notes.map((n) => (
              <li key={n.id}><span className="mono">{n.number}</span><span>{n.reason}<small className="muted"> · against {n.invoice}</small></span><Dt iso={n.issued_at} /><b className="ok-text num">+{money(n.amount, cur)}</b></li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
