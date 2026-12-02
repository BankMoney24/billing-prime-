import React, { useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import { Dialog, Notice } from '../ui/bits.jsx';
import { money, moneyShort, toMinor } from '../lib/format.js';
import { suggestedTopUp } from '../lib/view.js';
import { EDITIONS } from '../lib/catalog.js';

// Prime's rules: billing.min_topup_minor = 10,000 (₦100); billing.max_topup_minor = 50,000,000 (₦500,000);
// quick amounts ₦25,000 / ₦50,000 / ₦100,000 (resources/views/app/billing.php).
const MIN = 10_000, MAX = 50_000_000, QUICK = [2_500_000, 5_000_000, 10_000_000];

export default function AddFunds({ data, preset, onClose, act }) {
  const cur = data.currency;
  const sug = suggestedTopUp(data);
  const initial = preset ?? (sug.soon > 0 ? sug.soon : QUICK[1]);
  const [text, setText] = useState(String(Math.ceil(Math.max(initial, MIN) / 100)));
  const [step, setStep] = useState('amount'); // amount → checkout → done
  const [outcome, setOutcome] = useState(null);
  const ref = useRef(null);
  const amount = toMinor(text, cur);
  const error = amount === null ? 'Enter an amount, like 25000.' : amount < MIN ? `The smallest top-up is ${money(MIN, cur)}.` : amount > MAX ? `The largest single top-up is ${money(MAX, cur)}.` : null;
  const after = (amount ?? 0) + data.balance;

  const covers = useMemo(() => {
    let left = after - data.dueNow;
    const lines = data.dues.map((d) => ({ label: `${EDITIONS[d.edition].short} ${d.kind === 'PENDING_PAYMENT' ? 'first payment' : 'overdue invoice'}`, amount: d.amount, ok: after >= data.dueNow }));
    for (const u of data.upcoming) { lines.push({ label: `${EDITIONS[u.edition].short} renewal`, amount: u.amount, ok: left >= u.amount, date: u.date }); left -= u.amount; }
    return lines;
  }, [after, data]);

  const startCheckout = () => {
    if (error) return;
    // One reference per attempt (wallet_topups.reference is UNIQUE) — retrying the same attempt never charges twice.
    ref.current = ref.current ?? `PRM-${data.today.replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setStep('checkout');
  };
  const finish = (status) => {
    if (outcome) return; // a second click must not create a second payment
    const reason = status === 'FAILED' ? 'Declined by the card issuer' : null;
    setOutcome(status);
    act({ kind: 'topup', amount, status, reason, channel: 'Card', ref: ref.current });
    setStep('done');
  };

  return (
    <Dialog open onClose={onClose} title={step === 'done' ? (outcome === 'SUCCESS' ? 'Payment received' : outcome === 'FAILED' ? 'Payment didn\'t go through' : 'Payment being confirmed') : 'Add funds to the wallet'}
      subtitle={step === 'amount' ? 'Pays for PIM, RIM and TIM' : step === 'checkout' ? `Reference ${ref.current}` : null}
      footer={step === 'amount' ? <>
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" disabled={!!error} onClick={startCheckout}><Icon name="lock" size={15} />Continue to Paystack · {amount && !error ? money(amount, cur) : ''}</button>
      </> : step === 'done' ? <>
        {outcome === 'FAILED' && <button type="button" className="btn btn-quiet" onClick={() => { ref.current = null; setOutcome(null); setStep('amount'); }}>Try again</button>}
        <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
      </> : null}>

      {step === 'amount' && (
        <>
          <div className="quick-amounts" role="group" aria-label="Quick amounts">
            {[...(sug.soon > 0 && !QUICK.includes(sug.soon) ? [sug.soon] : []), ...QUICK].map((q) => (
              <button key={q} type="button" className={`qa${amount === q ? ' is-on' : ''}`} aria-pressed={amount === q} onClick={() => setText(String(q / 100))}>
                {moneyShort(q, cur)}{q === sug.soon && <small>Covers next 31 days</small>}
              </button>
            ))}
          </div>
          <label className="field">
            <span className="label">Amount</span>
            <span className={`money-input${error ? ' has-error' : ''}`}><span className="prefix">₦</span>
              <input inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!error} aria-describedby="amt-help" /></span>
            <span id="amt-help" className={error ? 'error-text small' : 'muted small'}>{error ?? `Between ${moneyShort(MIN, cur)} and ${moneyShort(MAX, cur)}. Wallet after: ${money(after, cur)}.`}</span>
          </label>
          {covers.length > 0 && !error && (
            <div className="covers">
              <p className="label">With this top-up</p>
              <ul role="list">
                {covers.map((c, i) => (
                  <li key={i} className={c.ok ? 'ok' : 'no'}><Icon name={c.ok ? 'check-circle' : 'x-circle'} size={15} />{c.label}{c.date ? ` · ${c.date.slice(8)}/${c.date.slice(5, 7)}` : ''}<span className="num">{money(c.amount, cur)}</span></li>
                ))}
              </ul>
              {data.dueNow > 0 && after >= data.dueNow && <p className="ok-text small">Overdue and waiting plans are paid automatically as soon as the money arrives.</p>}
            </div>
          )}
          <p className="muted small"><Icon name="shield" size={14} /> You'll pay on Paystack's secure page. Prime never sees your card details.</p>
        </>
      )}

      {step === 'checkout' && (
        <div className="checkout">
          <div className="checkout-card">
            <p className="muted small">Paystack checkout</p>
            <p className="checkout-amt">{money(amount, cur)}</p>
            <p className="muted small">to Prime · {ref.current}</p>
          </div>
          <Notice tone="info" icon="eye" title="Prototype checkout">
            In Prime this step is Paystack's hosted page. Choose how the payment ends to see what the person sees next.
          </Notice>
          <div className="checkout-actions">
            <button type="button" className="btn btn-primary" onClick={() => finish('SUCCESS')}><Icon name="check-circle" size={15} />Payment succeeds</button>
            <button type="button" className="btn btn-quiet" onClick={() => finish('PENDING')}><Icon name="clock" size={15} />Bank is still confirming</button>
            <button type="button" className="btn btn-quiet" onClick={() => finish('FAILED')}><Icon name="x-circle" size={15} />Card is declined</button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="result">
          <span className={`result-icon result-${outcome}`}><Icon name={outcome === 'SUCCESS' ? 'check' : outcome === 'FAILED' ? 'x' : 'clock'} size={28} /></span>
          {outcome === 'SUCCESS' && <>
            <p className="result-amt">+{money(amount, cur)}</p>
            <p>Paystack confirmed the payment and it's in the wallet. New balance: <b>{money(data.balance, cur)}</b>.</p>
            {data.dueNow === 0 ? <p className="muted">Nothing is overdue. Renewals will be paid from the wallet on their dates.</p>
              : <p className="warn-text">{money(data.dueNow, cur)} is still due — the wallet needs {money(data.shortNow, cur)} more.</p>}
          </>}
          {outcome === 'PENDING' && <p>Paystack hasn't confirmed this payment yet — this can happen with bank transfers. The money is added the moment it's confirmed, and you'll get a notice. <b>Please don't pay again.</b></p>}
          {outcome === 'FAILED' && <p>Your bank declined the card, so nothing was charged and the wallet is unchanged. Try another card or pay by bank transfer.</p>}
          <p className="muted small mono">Reference {ref.current}</p>
        </div>
      )}
    </Dialog>
  );
}
