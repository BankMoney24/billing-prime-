// Mirrors App\Core\Commercial\Money: integer minor units + ISO currency, never floats.
const SYMBOL = { NGN: '₦', GBP: '£', USD: '$', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R' };
const EXPONENT = { JPY: 0, KWD: 3, BHD: 3 }; // default 2, as in Money::exponent

export const exponent = (cur) => EXPONENT[cur] ?? 2;

/** Money::format — "₦25,000.00". */
export function money(minor, cur = 'NGN') {
  const exp = exponent(cur);
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(minor));
  const base = 10 ** exp;
  const major = Math.floor(abs / base).toLocaleString('en-GB');
  const frac = exp > 0 ? '.' + String(abs % base).padStart(exp, '0') : '';
  return sign + (SYMBOL[cur] ?? cur + ' ') + major + frac;
}

/** Headline variant: drops a zero fraction ("₦25,000"), keeps kobo when there are any. */
export function moneyShort(minor, cur = 'NGN') {
  const full = money(minor, cur);
  return full.replace(/\.0+$/, '');
}

/** Parses "25,000.50" typed by a person into minor units; null when not a valid amount. */
export function toMinor(text, cur = 'NGN') {
  const exp = exponent(cur);
  const clean = String(text).replace(/[,\s₦]/g, '');
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const [whole, frac = ''] = clean.split('.');
  if (frac.length > exp) return null;
  return Number(whole) * 10 ** exp + Number(frac.padEnd(exp, '0') || 0);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** PHP date('j M Y') — "2 Dec 2026". */
export function date(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export function monthLabel(iso) {
  const [y, m] = iso.slice(0, 7).split('-').map(Number);
  return `${FULL_MONTHS[m - 1]} ${y}`;
}

const DAY = 86_400_000;
const parse = (iso) => new Date(iso.slice(0, 10) + 'T00:00:00Z');
const iso = (dt) => dt.toISOString().slice(0, 10);
export const addDays = (d, n) => iso(new Date(parse(d).getTime() + n * DAY));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);

/** SubscriptionService::addInterval — the same day next month or next year. */
export function addInterval(d, interval) {
  const t = parse(d);
  if (interval === 'YEARLY') t.setUTCFullYear(t.getUTCFullYear() + 1);
  else t.setUTCMonth(t.getUTCMonth() + 1);
  return iso(t);
}

export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '');
export const plural = (n, one, many = one + 's') => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
