import React, { useState } from 'react';
import Icon from '../ui/Icon.jsx';
import { Chip, Dt, Empty, SectionHead } from '../ui/bits.jsx';
import { money } from '../lib/format.js';
import { suggestedTopUp } from '../lib/view.js';

const TYPE = { TOP_UP: 'Top-up', SUBSCRIPTION_CHARGE: 'Plan charge', CREDIT_NOTE: 'Credit note', ADMIN_CREDIT: 'Credit from Prime', PAYMENT_REVERSAL: 'Payment reversed' };

export default function Wallet({ data, role, open }) {
  const cur = data.currency;
  const sug = suggestedTopUp(data);
  const [all, setAll] = useState(false);
  const entries = all ? data.entries : data.entries.slice(0, 8);
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Wallet &amp; payments</h1>
          <p className="muted lead">The company wallet pays every plan. You add money through Paystack; Prime takes each plan's price on its renewal date.</p>
        </div>
      </div>

      <div className="wallet-row">
        <section className="wallet-card" aria-labelledby="wallet-h">
          <p className="wc-label" id="wallet-h"><Icon name="wallet" size={16} />Company wallet · pays for PIM, RIM and TIM</p>
          <p className="wc-balance">{money(data.balance, cur)}</p>
          <p className="wc-foot">{sug.soon > 0 ? `Add ${money(sug.soon, cur)} to cover everything due in the next 31 days.` : 'Covers everything due in the next 31 days.'}</p>
          {role.fund ? (
            <div className="wc-actions">
              <button type="button" className="btn btn-on-dark" onClick={() => open('funds', { preset: sug.soon || undefined })}><Icon name="plus" />Add funds</button>
            </div>
          ) : <p className="wc-foot">Only company owners and billing admins can add funds.</p>}
          <p className="wc-fine">Wallet credit can only be used in Prime. It can't be withdrawn or transferred.</p>
        </section>

        <section className="panel pay-method" aria-labelledby="pm-h">
          <h2 className="h3" id="pm-h"><Icon name="shield" size={17} />How you pay</h2>
          <div className="pm-provider">
            <span className="pm-logo" aria-hidden="true"><Icon name="credit-card" size={20} /></span>
            <div><b>Paystack secure checkout</b><small className="muted">Card or bank transfer, on Paystack's page</small></div>
          </div>
          <ul className="ticks" role="list">
            <li><Icon name="check" size={15} />Prime never sees or stores card numbers — Paystack handles them.</li>
            <li><Icon name="check" size={15} />No card is saved or charged automatically. Renewals come from the wallet.</li>
            <li><Icon name="check" size={15} />Money reaches the wallet only after Paystack confirms the payment.</li>
            <li><Icon name="check" size={15} />Each payment has one reference, so retrying never charges twice.</li>
          </ul>
        </section>
      </div>

      <section className="panel" aria-labelledby="pay-h">
        <SectionHead id="pay-h" title="Payments" desc="Every attempt to add money, including ones that failed or are still being confirmed." />
        {data.attempts.length === 0 ? <Empty icon="credit-card" title="No payments yet" /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Date</th><th scope="col">Reference</th><th scope="col">Method</th><th scope="col" className="num">Amount</th><th scope="col">Status</th><th scope="col">Details</th><th scope="col"><span className="sr-only">Receipt</span></th></tr></thead>
              <tbody>
                {data.attempts.map((a) => (
                  <tr key={a.id} className={a.status === 'FAILED' ? 'row-bad' : ''}>
                    <td data-label="Date"><Dt iso={a.date} /></td>
                    <td data-label="Reference" className="mono">{a.reference}</td>
                    <td data-label="Method">{a.channel ?? '—'}</td>
                    <td data-label="Amount" className="num">{money(a.amount, a.currency)}</td>
                    <td data-label="Status"><Chip state={a.status} /></td>
                    <td data-label="Details" className="muted">{a.status === 'FAILED' ? `${a.reason}. Nothing was charged.` : a.status === 'PENDING' ? 'Waiting for Paystack to confirm. Don\'t pay again.' : 'Added to the wallet'}</td>
                    <td className="row-actions">{a.receipt && <button type="button" className="btn btn-ghost btn-sm" onClick={() => open('receipt', { id: a.id })}><Icon name="receipt" size={15} />Receipt</button>}
                      {a.status === 'FAILED' && role.fund && <button type="button" className="btn btn-quiet btn-sm" onClick={() => open('funds', { preset: a.amount })}>Try again</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="ledger-h">
        <SectionHead id="ledger-h" title="Wallet activity" desc="Money in and out of the wallet, with the balance after each entry. Entries are never edited or deleted." />
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th scope="col">Date</th><th scope="col">Description</th><th scope="col">Type</th><th scope="col" className="num">Amount</th><th scope="col" className="num">Balance after</th></tr></thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td data-label="Date"><Dt iso={e.date} /></td>
                  <td data-label="Description">{e.ref?.invoice ? <button type="button" className="link" onClick={() => open('invoice', { id: e.ref.invoice })}>{e.description}</button> : e.description}</td>
                  <td data-label="Type">{TYPE[e.type] ?? e.type}</td>
                  <td data-label="Amount" className={`num ${e.direction === 'CREDIT' ? 'ok-text' : ''}`}>{e.direction === 'CREDIT' ? '+' : '−'}{money(e.amount, cur)}</td>
                  <td data-label="Balance after" className="num">{money(e.balance_after, cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.entries.length > 8 && <button type="button" className="btn btn-ghost show-more" aria-expanded={all} onClick={() => setAll((x) => !x)}>{all ? 'Show recent only' : `Show all ${data.entries.length} entries`}<Icon name={all ? 'chevron-up' : 'chevron-down'} size={15} /></button>}
      </section>
    </>
  );
}
