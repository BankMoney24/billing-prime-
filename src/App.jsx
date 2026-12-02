import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from './ui/Icon.jsx';
import logo from './assets/prime-mark.svg';
import { runBilling } from './lib/engine.js';
import { BASE_INPUT, SCENARIOS, ROLES, COMPANY } from './data/scenarios.js';
import { headline } from './lib/view.js';
import { EDITIONS } from './lib/catalog.js';
import Overview from './sections/Overview.jsx';
import Plans from './sections/Plans.jsx';
import Invoices from './sections/Invoices.jsx';
import Wallet from './sections/Wallet.jsx';
import History from './sections/History.jsx';
import Usage from './sections/Usage.jsx';
import Settings from './sections/Settings.jsx';
import ChangePlan from './dialogs/ChangePlan.jsx';
import AddFunds from './dialogs/AddFunds.jsx';
import { InvoiceDialog, ReceiptDialog } from './dialogs/Documents.jsx';

const TABS = [
  ['overview', 'Overview', 'home'],
  ['plans', 'Plans', 'layers'],
  ['invoices', 'Invoices', 'file-text'],
  ['wallet', 'Wallet & payments', 'wallet'],
  ['history', 'Billing history', 'history'],
  ['usage', 'Usage & limits', 'pie-chart'],
  ['billing-settings', 'Billing settings', 'settings'],
];
const tabFromHash = () => {
  const h = window.location.hash.replace('#', '').split('/')[0];
  return TABS.some(([k]) => k === h) ? h : 'overview';
};

export default function App() {
  const [scenario, setScenario] = useState('healthy');
  const [roleKey, setRoleKey] = useState('owner');
  const [actions, setActions] = useState([]);
  const [tab, setTab] = useState(tabFromHash);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [planFocus, setPlanFocus] = useState('PAM');

  const role = ROLES[roleKey];
  const data = useMemo(() => runBilling({ ...BASE_INPUT, timeline: SCENARIOS[scenario].timeline, actions }), [scenario, actions]);
  const alert = headline(data);

  useEffect(() => {
    const on = () => setTab(tabFromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5200);
    return () => clearTimeout(t);
  }, [toast]);

  const go = useCallback((t, opts = {}) => {
    if (opts.edition) setPlanFocus(opts.edition);
    window.location.hash = t;
    setTab(t);
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, []);
  const open = useCallback((type, payload = {}) => setDialog({ type, ...payload }), []);
  const close = useCallback(() => setDialog(null), []);
  const act = useCallback((action, message) => {
    setActions((a) => [...a, action]);
    if (message) setToast(message);
  }, []);
  const reset = () => { setActions([]); setDialog(null); setToast({ tone: 'info', text: 'Prototype reset to the start of the scenario.' }); };

  const ctx = { data, role, go, open, act, planFocus, setPlanFocus };

  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to billing</a>
      <ReviewBar scenario={scenario} setScenario={(s) => { setScenario(s); setActions([]); setDialog(null); setToast(null); }} roleKey={roleKey} setRoleKey={setRoleKey} reset={reset} />
      <div className="frame">
        <aside className="sidebar" aria-label="Billing sections">
          <div className="brand"><img src={logo} alt="" width="34" height="29" /><div><b>PRIME</b><small>Inventory Suite</small></div></div>
          <div className="workspace-card">
            <Icon name="building" />
            <div><b>{COMPANY.name}</b><small>{COMPANY.organization}</small></div>
          </div>
          <p className="side-label">Billing</p>
          <nav>
            <ul role="list">
              {TABS.map(([k, label, ic]) => (
                <li key={k}>
                  <a href={`#${k}`} className={`side-link${tab === k ? ' is-current' : ''}`} aria-current={tab === k ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); go(k); }}>
                    <Icon name={ic} /> <span>{label}</span>
                    {k === 'overview' && alert && <span className={`dot dot-${alert.tone}`} aria-label="Needs attention" />}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="side-foot">
            <p className="side-label">Products</p>
            {Object.values(EDITIONS).map((ed) => {
              const p = data.products[ed.code];
              const st = p.sub?.status;
              return (
                <button key={ed.code} type="button" className="side-product" onClick={() => go('plans', { edition: ed.code })}>
                  <span className={`product-tile tone-${ed.tone} tile-sm`}><Icon name={ed.icon} size={14} /></span>
                  <span><b>{ed.short}</b> {p.plan === 'FREE' ? 'Free' : p.plan === 'PRO' ? 'Pro' : 'Enterprise'}</span>
                  {st && st !== 'ACTIVE' && st !== 'CANCEL_AT_PERIOD_END' && <span className={`dot dot-${st === 'RESTRICTED' ? 'bad' : st === 'PENDING_PAYMENT' ? 'info' : 'warn'}`} />}
                </button>
              );
            })}
          </div>
        </aside>

        <div className="main-col">
          <header className="topbar">
            <div className="crumbs"><img className="mobile-logo" src={logo} alt="Prime" width="28" height="24" /><span className="muted">Settings</span><Icon name="chevron-right" size={14} /><b>Billing</b></div>
            <div className="topbar-right">
              <span className="who"><span className="avatar">{role.person.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                <span className="who-text"><b>{role.person}</b><small>{role.label}</small></span></span>
            </div>
          </header>
          <nav className="tabs-mobile" aria-label="Billing sections">
            {TABS.map(([k, label, ic]) => (
              <a key={k} href={`#${k}`} className={`tab-pill${tab === k ? ' is-current' : ''}`} aria-current={tab === k ? 'page' : undefined}
                onClick={(e) => { e.preventDefault(); go(k); }}><Icon name={ic} size={15} />{label}</a>
            ))}
          </nav>

          <main id="main" className="content" tabIndex={-1}>
            {!role.view ? <NoAccess /> : (
              <div className="tab-panel" key={tab}>
                {tab === 'overview' && <Overview {...ctx} alert={alert} />}
                {tab === 'plans' && <Plans {...ctx} />}
                {tab === 'invoices' && <Invoices {...ctx} />}
                {tab === 'wallet' && <Wallet {...ctx} />}
                {tab === 'history' && <History {...ctx} />}
                {tab === 'usage' && <Usage {...ctx} />}
                {tab === 'billing-settings' && <Settings {...ctx} />}
              </div>
            )}
          </main>
        </div>
      </div>

      {dialog?.type === 'change' && <ChangePlan {...ctx} {...dialog} onClose={close} />}
      {dialog?.type === 'funds' && <AddFunds {...ctx} {...dialog} onClose={close} />}
      {dialog?.type === 'invoice' && <InvoiceDialog {...ctx} id={dialog.id} print={dialog.print} onClose={close} />}
      {dialog?.type === 'receipt' && <ReceiptDialog {...ctx} id={dialog.id} onClose={close} />}

      <div className="toast-region" aria-live="polite">
        {toast && <div className={`toast toast-${toast.tone ?? 'ok'}`}><Icon name={toast.tone === 'bad' ? 'alert' : toast.tone === 'info' ? 'info' : 'check-circle'} />{toast.text}</div>}
      </div>
    </div>
  );
}

function ReviewBar({ scenario, setScenario, roleKey, setRoleKey, reset }) {
  return (
    <div className="review-bar" role="region" aria-label="Design review controls">
      <span className="review-tag"><Icon name="eye" size={14} />Design prototype · sample data, not live prices</span>
      <label>State
        <select value={scenario} onChange={(e) => setScenario(e.target.value)}>
          {Object.entries(SCENARIOS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
      </label>
      <label>Viewing as
        <select value={roleKey} onChange={(e) => setRoleKey(e.target.value)}>
          {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
        </select>
      </label>
      <button type="button" className="review-reset" onClick={reset}><Icon name="rotate-ccw" size={14} />Reset</button>
    </div>
  );
}

function NoAccess() {
  return (
    <section className="panel no-access">
      <span className="empty-icon big"><Icon name="lock" size={26} /></span>
      <h1 className="h1">Billing is managed by your billing admins</h1>
      <p className="muted">Your role doesn't include billing. Company owners and billing admins can see plans, invoices and the wallet, and they receive every billing email.</p>
      <p className="muted">Need an invoice or a change of plan? Ask your company owner, or ask them to give you the Billing admin role in Settings → Team.</p>
    </section>
  );
}
