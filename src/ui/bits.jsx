import React, { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import { EDITIONS } from '../lib/catalog.js';
import { date } from '../lib/format.js';

/** One vocabulary for every state, used everywhere (subscriptions, invoices, payments, history). */
export const STATE = {
  ACTIVE: ['ok', 'Active', 'check-circle'],
  FREE: ['neutral', 'Free', 'gift'],
  NOT_STARTED: ['neutral', 'Not started', 'circle'],
  PENDING_PAYMENT: ['warn', 'Awaiting payment', 'clock'],
  PAST_DUE: ['warn', 'Payment due', 'alert'],
  RESTRICTED: ['bad', 'Read-only', 'lock'],
  CANCEL_AT_PERIOD_END: ['neutral', 'Ending', 'clock'],
  CANCELLED: ['neutral', 'Cancelled', 'x-circle'],
  PAID: ['ok', 'Paid', 'check-circle'],
  DUE: ['warn', 'Due', 'clock'],
  OVERDUE: ['bad', 'Overdue', 'alert'],
  VOID: ['neutral', 'Void', 'x-circle'],
  SUCCESS: ['ok', 'Paid', 'check-circle'],
  PENDING: ['info', 'Pending', 'clock'],
  FAILED: ['bad', 'Failed', 'x-circle'],
  ABANDONED: ['neutral', 'Abandoned', 'x-circle'],
  REFUNDED: ['info', 'Refunded', 'rotate-ccw'],
  CREDITED: ['info', 'Credited', 'rotate-ccw'],
};

export function Chip({ state, children, icon = true }) {
  const [tone, label, ic] = STATE[state] ?? ['neutral', state, 'circle'];
  return (
    <span className={`chip chip-${tone}`}>
      {icon && <Icon name={ic} size={13} />}
      {children ?? label}
    </span>
  );
}

export function ProductTile({ edition, size = 'md' }) {
  const ed = EDITIONS[edition];
  return (
    <span className={`product-tile tone-${ed.tone} tile-${size}`} aria-hidden="true">
      <Icon name={ed.icon} size={size === 'lg' ? 22 : size === 'sm' ? 15 : 18} />
    </span>
  );
}

export function Meter({ value, max, label }) {
  const unlimited = max === null || max === undefined;
  const pct = unlimited ? Math.min(100, value > 0 ? 18 : 0) : Math.min(100, Math.round((value / Math.max(max, 1)) * 100));
  const tone = unlimited ? 'calm' : pct >= 100 ? 'bad' : pct >= 80 ? 'warn' : 'ok';
  return (
    <div className={`meter meter-${tone}${unlimited ? ' meter-unlimited' : ''}`} role="meter" aria-valuemin={0}
      aria-valuemax={unlimited ? undefined : max} aria-valuenow={value} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Empty({ icon = 'receipt', title, children }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name={icon} size={20} /></span>
      <div><p className="empty-title">{title}</p>{children && <p className="muted">{children}</p>}</div>
    </div>
  );
}

export function Notice({ tone = 'info', icon, title, children, actions }) {
  const ic = icon ?? { info: 'info', warn: 'alert', bad: 'alert', ok: 'check-circle' }[tone];
  return (
    <div className={`notice notice-${tone}`} role={tone === 'bad' || tone === 'warn' ? 'alert' : 'status'}>
      <span className="notice-icon"><Icon name={ic} size={18} /></span>
      <div className="notice-body">
        {title && <p className="notice-title">{title}</p>}
        <div className="notice-text">{children}</div>
        {actions && <div className="notice-actions">{actions}</div>}
      </div>
    </div>
  );
}

/** Native <dialog>: focus is trapped and Esc closes, as in Prime's modals. */
export function Dialog({ open, onClose, title, subtitle, size = 'md', children, footer, labelledBy = 'dlg-title' }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`modal modal-${size}`} aria-labelledby={labelledBy} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && (
        <div className="modal-inner">
          <header className="modal-head">
            <div><h2 id={labelledBy} className="modal-title">{title}</h2>{subtitle && <p className="modal-sub">{subtitle}</p>}</div>
            <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
          </header>
          <div className="modal-body">{children}</div>
          {footer && <footer className="modal-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

export const Dt = ({ iso }) => <time dateTime={iso}>{date(iso)}</time>;

export function SectionHead({ title, children, desc, id }) {
  return (
    <div className="section-head">
      <div><h2 className="h2" id={id}>{title}</h2>{desc && <p className="muted">{desc}</p>}</div>
      {children && <div className="section-actions">{children}</div>}
    </div>
  );
}
