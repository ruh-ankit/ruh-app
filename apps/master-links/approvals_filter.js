// One Ruh Central Approvals page — pure helpers to arrange the waiting rows (from ruh_ml_data 'waiting',
// every app) by PERSON and/or DEPARTMENT, in any combination, sorted either way. No DOM, no network:
// unit-testable. The Approvals tab in index.js imports arrangeApprovals + the option lists and renders groups.
// A waiting row looks like { id, app, what, by, at, reason, step, field, old, new, ref, test, td } (by = requester).

// app names reach core.approvals in mixed case/spelling ('production' vs 'Production', 'purchase' vs 'Purchase Order',
// 'photo-upload' vs 'Photo Upload', 'price-list' vs 'Price List'); fold them to one display name so grouping by app is clean.
const APP_CANON = {
  production: 'Production', 'purchase': 'Purchase Order', 'purchase-order': 'Purchase Order', po: 'Purchase Order',
  'photo-upload': 'Photo Upload', photo: 'Photo Upload', 'price-list': 'Price List', pricelist: 'Price List',
  accounts: 'Accounts', tasks: 'Tasks', parcels: 'Parcels', sales: 'Sales', ba: 'Business Analysis',
  customer: 'Customer App', vendor: 'Vendor App', agent: 'Agent', collect: 'Collections', collections: 'Collections',
  'master links': 'Master Links', 'master-links': 'Master Links', staffacc: 'Staff account', 'staff account': 'Staff account',
};
export const canonApp = (a) => APP_CANON[String(a || '').trim().toLowerCase()] || String(a || '').trim();
const NONE = '(none)';
const lc = (s) => String(s == null ? '' : s).trim().toLowerCase();
const nm = (s) => String(s == null ? '' : s).trim();
const eqName = (a, b) => lc(a) === lc(b) && lc(a) !== '';

// group: 'none' | 'person' | 'dept' | 'dept-person' | 'person-dept'    sort: 'new' | 'old' | 'person' | 'dept'
export const groupOptions = ['none', 'person', 'dept', 'dept-person', 'person-dept'];
export const sortOptions = ['new', 'old', 'person', 'dept'];

/** the people seen in the rows (for the person filter dropdown) and the departments (for the department filter) */
export function facets(rows, deptOf = () => '') {
  const people = new Set(), depts = new Set(), apps = new Set();
  (rows || []).forEach((r) => { if (nm(r.by)) people.add(nm(r.by)); depts.add(nm(deptOf(r.by)) || NONE); if (nm(r.app)) apps.add(canonApp(r.app)); });
  const srt = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  return { people: [...people].sort(srt), depts: [...depts].sort(srt), apps: [...apps].sort(srt) };
}

/**
 * Arrange the waiting rows for display.
 * @param rows  waiting rows (all apps)
 * @param opts  { deptOf(username)->dept, person, dept, app, group, sort }
 * @returns [{ key, label, dept, person, rows }]  — one entry per group (one entry, label '', when group='none')
 */
export function arrangeApprovals(rows, opts = {}) {
  const deptOf = opts.deptOf || (() => '');
  const fPerson = nm(opts.person), fDept = nm(opts.dept), fApp = nm(opts.app);
  const group = groupOptions.includes(opts.group) ? opts.group : 'none';
  const sort = sortOptions.includes(opts.sort) ? opts.sort : 'new';
  const deptFor = (r) => nm(deptOf(r.by)) || NONE;

  let l = (rows || []).slice();
  if (fPerson) l = l.filter((r) => eqName(r.by, fPerson));
  if (fDept) l = l.filter((r) => deptFor(r) === fDept);
  if (fApp) l = l.filter((r) => canonApp(r.app) === canonApp(fApp));

  const at = (r) => String(r.at || '');
  const byNew = (a, b) => at(b).localeCompare(at(a));
  const byOld = (a, b) => at(a).localeCompare(at(b));
  const byPerson = (a, b) => nm(a.by).localeCompare(nm(b.by), undefined, { sensitivity: 'base' }) || byNew(a, b);
  const byDept = (a, b) => deptFor(a).localeCompare(deptFor(b), undefined, { sensitivity: 'base' }) || byNew(a, b);
  const cmp = sort === 'old' ? byOld : sort === 'person' ? byPerson : sort === 'dept' ? byDept : byNew;
  l.sort(cmp);

  if (group === 'none') return [{ key: '', label: '', dept: '', person: '', rows: l }];

  const SEP = '\u0001';
  const keyOf = (r) => {
    const p = nm(r.by) || NONE, d = deptFor(r);
    return group === 'person' ? p : group === 'dept' ? d : group === 'dept-person' ? d + SEP + p : p + SEP + d;
  };
  const order = []; const G = new Map();
  l.forEach((r) => { const k = keyOf(r); if (!G.has(k)) { G.set(k, []); order.push(k); } G.get(k).push(r); });

  const groups = order.map((k) => {
    const parts = k.split(SEP);
    const person = group === 'person' ? parts[0] : group === 'dept' ? '' : group === 'dept-person' ? parts[1] : parts[0];
    const dept = group === 'dept' ? parts[0] : group === 'dept-person' ? parts[0] : group === 'person-dept' ? parts[1] : '';
    const label = group === 'person' ? person : group === 'dept' ? dept : group === 'dept-person' ? `${dept} · ${person}` : `${person} · ${dept}`;
    return { key: k, label, dept, person, rows: G.get(k) };
  });
  // order the groups by their label, but keep the whole-chain sort stable within each group
  return groups.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
}
