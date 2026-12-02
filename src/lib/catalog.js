// The commercial catalogue, exported verbatim from Prime's database/seeders/catalog/commercial.php:
// editions, plans, which capabilities each plan includes per product, and plan limits.
import CATALOG from '../data/catalog.json';

/** App\Core\Commercial\Editions::LABELS — internal code → what people see. */
export const EDITIONS = {
  PAM: { code: 'PAM', short: 'PIM', name: 'Product Inventory Management', blurb: 'Stock, requests, purchasing, assets and who is accountable for them.', tone: 'blue', icon: 'layers' },
  RAM: { code: 'RAM', short: 'RIM', name: 'Retail Inventory Management', blurb: 'Shops, point of sale, sales, returns and fulfilment.', tone: 'purple', icon: 'cart' },
  TAM: { code: 'TAM', short: 'TIM', name: 'Tool Inventory Management', blurb: 'Tools and equipment: the tool crib, check-out, custody, inspection and calibration.', tone: 'green', icon: 'wrench' },
};
export const EDITION_CODES = ['PAM', 'RAM', 'TAM'];

export const PLANS = ['FREE', 'PRO', 'ENTERPRISE'];
export const PLAN_RANK = { FREE: 0, PRO: 1, ENTERPRISE: 2 };
export const PLAN_META = {
  FREE: { label: 'Free', icon: 'gift', tagline: 'For a small team getting started.' },
  PRO: { label: 'Pro', icon: 'zap', tagline: 'For growing operations across sites.' },
  ENTERPRISE: { label: 'Enterprise', icon: 'crown', tagline: 'No limits, for larger organisations.' },
};

// What each product's limits are called (resources/views/app/billing.php $capacity).
export const CAPACITY = {
  PAM: { max_users: 'users', max_sites: 'sites', max_warehouses: 'stores', max_products: 'products', max_companies: 'companies' },
  RAM: { max_users: 'users', max_stores: 'shops', max_registers: 'tills', max_products: 'products', max_companies: 'companies' },
  TAM: { max_users: 'users', max_sites: 'sites', max_warehouses: 'tool stores', max_products: 'catalogue items', max_companies: 'companies' },
};
export const LIMIT_ICON = { max_users: 'people', max_sites: 'building', max_warehouses: 'store', max_stores: 'store', max_registers: 'receipt', max_products: 'catalogue', max_companies: 'layers' };

export const limitsFor = (plan) => CATALOG.limits[plan] ?? {};
export const fmtLimit = (v) => (v === null || v === undefined ? 'Unlimited' : Number(v).toLocaleString('en-GB'));
export const unitFor = (v, unit) => (v !== null && v !== undefined && Number(v) === 1 ? unit.replace(/ies$/, 'y').replace(/(?<!s)s$/, '') : unit);

/** "Calibration: labs out and back…" → { title: 'Calibration', detail: 'Labs out and back…' } */
export function splitFeature(name) {
  const i = name.indexOf(': ');
  if (i > 0 && i < 48) return { title: name.slice(0, i), detail: name.charAt(i + 2).toUpperCase() + name.slice(i + 3) };
  return { title: name, detail: '' };
}

/** Capabilities a plan includes for a product, in catalogue order. */
export function featuresFor(edition, plan) {
  return (CATALOG.features[edition]?.[plan] ?? []).map((key) => ({ key, ...CATALOG.caps[key], ...splitFeature(CATALOG.caps[key]?.name ?? key) }));
}

/** What changes going from one plan to another: capabilities gained and lost. */
export function featureDiff(edition, fromPlan, toPlan) {
  const from = new Set(CATALOG.features[edition]?.[fromPlan] ?? []);
  const to = new Set(CATALOG.features[edition]?.[toPlan] ?? []);
  const pick = (keys) => keys.map((key) => ({ key, ...CATALOG.caps[key], ...splitFeature(CATALOG.caps[key]?.name ?? key) }));
  return { added: pick([...to].filter((k) => !from.has(k))), removed: pick([...from].filter((k) => !to.has(k))) };
}

/** resources/views/app/partials/feature_icon.php */
const ICON_WORDS = [
  ['approval', ['approv', 'authoris', 'reviewer']], ['stock', ['stock', 'inventory', 'balance', 'replenish', 'count']],
  ['cart', ['purchas', 'procure', 'supplier', 'buying']], ['people', ['user', 'member', 'people', 'team', 'staff', 'employee']],
  ['store', ['warehouse', 'store', 'location', 'site']], ['catalogue', ['product', 'catalog', 'item', 'barcode', 'sku']],
  ['shield', ['security', 'audit', 'permission', 'compliance', 'control']], ['reports', ['report', 'analytic', 'insight', 'dashboard']],
  ['download', ['export', 'csv', 'download']], ['link', ['integrat', 'api', 'connect']], ['palette', ['brand', 'customis', 'customiz']],
  ['bell', ['notific', 'alert', 'remind']], ['device', ['mobile', 'offline', 'device']], ['asset', ['asset', 'equipment']],
  ['wrench', ['maintenan', 'repair']], ['clipboard', ['request', 'task', 'workflow']], ['banknote', ['finance', 'payment', 'billing']],
  ['file-text', ['document', 'file', 'contract']],
];
export function featureIcon(label) {
  const t = String(label).toLowerCase();
  for (const [icon, words] of ICON_WORDS) if (words.some((w) => t.includes(w))) return icon;
  return 'check-circle';
}

// Roles that hold billing permissions (database/seeders/catalog/access.php).
export const BILLING_ROLES = [
  { key: 'company_owner', name: 'Company owner', view: true, manage: true, fund: true, note: 'Full control, including billing and ownership.' },
  { key: 'billing_admin', name: 'Billing admin', view: true, manage: true, fund: true, note: 'Manages subscription, wallet and invoices.' },
  { key: 'company_admin', name: 'Company admin', view: false, manage: false, fund: false, note: 'Everything except billing and ownership transfer.' },
  { key: 'auditor', name: 'Auditor', view: false, manage: false, fund: false, note: 'Read-only access plus the audit trail.' },
  { key: 'staff', name: 'Other roles', view: false, manage: false, fund: false, note: 'Store keepers, requesters, approvers and the rest.' },
];
