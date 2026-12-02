import React from 'react';
import Icon from '../ui/Icon.jsx';
import { SectionHead } from '../ui/bits.jsx';
import { BILLING_ROLES } from '../lib/catalog.js';
import { COMPANY, BILLING_PEOPLE } from '../data/scenarios.js';

const Tick = ({ on }) => on ? <Icon name="check" size={16} label="Yes" className="ok-text" /> : <span className="dash" aria-label="No">—</span>;

export default function Settings({ data }) {
  const rows = [
    ['Legal name', COMPANY.legal_name], ['Trading name', COMPANY.name], ['Billing address', COMPANY.address],
    ['Tax ID (TIN)', COMPANY.tax_identifier], ['Billing email', COMPANY.email], ['Country', 'Nigeria'], ['Currency', `${data.currency} — Nigerian naira`],
  ];
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Billing settings</h1>
          <p className="muted lead">Who manages billing, what goes on invoices, and who hears about payments.</p>
        </div>
      </div>

      <div className="two-col">
        <section className="panel" aria-labelledby="bd-h">
          <SectionHead id="bd-h" title="Details on your invoices" desc="Taken from your company profile. Each invoice keeps the details from the day it was issued." />
          <dl className="details">
            {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="muted small"><Icon name="info" size={14} /> Edit these in Setup → Company. Changing them doesn't alter invoices already issued.</p>
        </section>

        <section className="panel" aria-labelledby="mail-h">
          <SectionHead id="mail-h" title="Billing emails" desc="Renewals that couldn't be paid, grace-period reminders, read-only notices and other billing news." />
          <ul className="people" role="list">
            {BILLING_PEOPLE.map((p) => (
              <li key={p.email}><span className="avatar sm">{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span><span><b>{p.name}</b><small className="muted">{p.email} · {p.role}</small></span><Icon name="mail-check" size={16} className="ok-text" /></li>
            ))}
          </ul>
          <p className="muted small">Everyone who can manage billing gets these emails and an in-app notice. They can't be switched off, so a failed payment is never missed. To add someone, give them the Billing admin role.</p>
          <div className="tax-row">
            <span className="fc-icon"><Icon name="percent" size={16} /></span>
            <div><b>Tax on subscriptions</b><small className="muted">Not charged at the moment. When Prime charges VAT it appears as its own line on every invoice.</small></div>
          </div>
        </section>
      </div>

      <section className="panel" aria-labelledby="perm-h">
        <SectionHead id="perm-h" title="Who can do what" desc="Checked on the server for every billing action, not just hidden on screen." />
        <div className="table-wrap">
          <table className="data-table perm-table">
            <thead><tr><th scope="col">Role</th><th scope="col">See billing &amp; invoices</th><th scope="col">Change or cancel plans</th><th scope="col">Add funds</th></tr></thead>
            <tbody>
              {BILLING_ROLES.map((r) => (
                <tr key={r.key}><th scope="row"><b>{r.name}</b><small className="muted block">{r.note}</small></th>
                  <td data-label="See billing"><Tick on={r.view} /></td><td data-label="Change plans"><Tick on={r.manage} /></td><td data-label="Add funds"><Tick on={r.fund} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Company admins run the workspace but don't see billing — give someone the Billing admin role for that.</p>
      </section>
    </>
  );
}
