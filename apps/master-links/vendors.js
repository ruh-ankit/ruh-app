// Ruh Central — Vendors Team (Ankit 22 Dec 2026): the buy side — Suppliers, Supplying agents, Buy-araths, In-transport,
// each with its people. Read door: ruh_vendor_dir. Suppliers are read-only (edit in Masters). Logins are set in Ruh Team.
// Buy-side parties share the Directory's code rules (dir_codes.js) and live in customer.partners/transports with side='buy'.
import { rpc } from '../../shared/auth.js';
import { lang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtName } from '../../shared/format.js';
import { skel, empty, seg } from './look.js';
import { companyCode } from './dir_codes.js';

const W = {
  en: { title: 'Vendors Team', supplier: 'Vendors', agent: 'Agents', arath: 'Araths', transport: 'Transport', people: 'Staff',
    find: 'Search name, place or code', editMasters: 'Edit in Masters', login: 'Login: Ruh Team', prop: 'Proposed', code: 'Code', noPlace: 'No place yet',
    pcount: 'people', none: 'Nothing here yet.', noHit: 'Nothing matches.', err: 'Could not load. Try again.', add: 'Add', soon: 'Add — coming with the next build',
    sAgent: 'Supplying agent', sArath: 'Buy arath', sTransport: 'In-transport', sSupplier: 'Supplier' },
  hi: { title: 'वेंडर टीम', supplier: 'वेंडर', agent: 'एजेंट', arath: 'आढ़त', transport: 'ट्रांसपोर्ट', people: 'स्टाफ़',
    find: 'नाम, जगह या कोड खोजें', editMasters: 'मास्टर में बदलें', login: 'लॉगिन: रूह टीम', prop: 'सुझाया', code: 'कोड', noPlace: 'जगह नहीं लिखी',
    pcount: 'लोग', none: 'अभी कुछ नहीं है।', noHit: 'कुछ नहीं मिला।', err: 'खुल नहीं पाया। फिर कोशिश करें।', add: 'जोड़ें', soon: 'जोड़ना — अगले बिल्ड में',
    sAgent: 'सप्लाई एजेंट', sArath: 'ख़रीद आढ़त', sTransport: 'इन-ट्रांसपोर्ट', sSupplier: 'सप्लायर' },
  bn: { title: 'ভেন্ডর টিম', supplier: 'ভেন্ডর', agent: 'এজেন্ট', arath: 'আড়ত', transport: 'ট্রান্সপোর্ট', people: 'স্টাফ',
    find: 'নাম, জায়গা বা কোড খুঁজুন', editMasters: 'মাস্টারে বদলান', login: 'লগইন: রুহ টিম', prop: 'প্রস্তাবিত', code: 'কোড', noPlace: 'জায়গা লেখা নেই',
    pcount: 'লোক', none: 'এখনও কিছু নেই।', noHit: 'কিছু মেলেনি।', err: 'খোলা গেল না। আবার চেষ্টা করুন।', add: 'যোগ করুন', soon: 'যোগ — পরের বিল্ডে',
    sAgent: 'সাপ্লাই এজেন্ট', sArath: 'কেনা আড়ত', sTransport: 'ইন-ট্রান্সপোর্ট', sSupplier: 'সাপ্লায়ার' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
export const VENDORS_TITLE = () => L('title');

const KINDS = ['supplier', 'agent', 'arath', 'transport', 'people'];
const PKINDS = ['astaff', 'rstaff', 'tstaff'];   // supplying-agent / buy-arath / in-transport people
const PEOPLE_OF = { agent: 'astaff', arath: 'rstaff', transport: 'tstaff' };
const V = { data: null, err: false, kind: 'supplier', q: '', loading: false };

const CSS = `<style>.vt-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,var(--info-soft))}
.vt-row>span{flex:1 1 auto;min-width:0}.vt-row b{display:block;overflow-wrap:anywhere}.vt-row small{color:var(--muted,var(--mute))}
.vt-code{flex:0 0 auto;text-align:right;border:1px solid var(--line,var(--sand));border-radius:10px;padding:6px 10px;background:var(--card);min-height:44px}
.vt-code b{font-weight:700;letter-spacing:.3px}.vt-code small{display:block}.vt-find{width:100%;min-height:46px;margin:10px 0}
.vt-link{font-size:12px;font-weight:600;border-radius:999px;padding:2px 10px;background:var(--violet-soft);color:#334;border:0;min-height:36px}
.vt-note{padding:12px;border:1px solid var(--line,var(--info-soft));border-radius:12px;background:var(--ivory);margin-bottom:8px}</style>`;

/** one buy-side party list with its code (suppliers: the Masters short code; others: proposed from name + place) */
function rowsOf(kind) {
  const d = V.data || {}, codes = d.codes || {};
  if (kind === 'people') return PKINDS.flatMap((pk) => (d[pk] || []).map((r) => ({ ...r, pk }))).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const rows = (d[kind] || []).map((r) => {
    if (kind === 'supplier') return { ...r, kind, code: r.sub || '', fixed: true };   // supplier short code from Masters
    const fixed = codes[kind + '|' + r.ref];
    return { ...r, kind, code: fixed || companyCode(r.name, r.sub), fixed: !!fixed };
  });
  return rows;
}
const staffCount = (kind, ref) => (V.data && (V.data[PEOPLE_OF[kind]] || []).filter((q) => String(q.own) === String(ref)).length) || 0;
const hit = (r, q) => !q || [r.name, r.sub, r.code, r.firm, r.place].some((x) => String(x || '').toLowerCase().includes(q));

export function vendorsLoad(redraw) {
  if (V.loading) return; V.loading = true;
  rpc('ruh_vendor_dir').then((d) => { V.data = d || {}; V.err = false; }).catch(() => { V.err = true; }).finally(() => { V.loading = false; redraw && redraw(); });
}

export function vendorsView() {
  if (V.err && !V.data) return CSS + empty(L('err'), `<button class="btn-main" data-vtretry>↻</button>`);
  if (!V.data) return CSS + skel(6);
  const d = V.data, q = V.q.trim().toLowerCase();
  const count = (k) => (k === 'people' ? PKINDS.reduce((n, pk) => n + (d[pk] || []).length, 0) : (d[k] || []).length);
  const tabs = seg('vtk', KINDS.map((k) => [k, L(k), String(count(k))]), V.kind);
  const all = rowsOf(V.kind), list = all.filter((r) => hit(r, q));
  const isPeople = V.kind === 'people';
  const row = (r) => {
    if (r.kind === 'supplier') return `<div class="vt-row"><span><b>${esc(fmtName(r.name))}</b><small>${esc(L('sSupplier'))}</small></span>
      <button class="vt-link" data-vtmasters>${esc(L('editMasters'))}</button>
      <div class="vt-code"><b class="keepcase">${esc(r.code || '—')}</b><small>${esc(L('code'))}</small></div></div>`;
    if (isPeople) return `<div class="vt-row"><span><b>${esc(fmtName(r.name))}</b><small>${esc([L(r.pk === 'astaff' ? 'sAgent' : r.pk === 'rstaff' ? 'sArath' : 'sTransport'), [r.firm, r.place].filter(Boolean).map(fmtName).join(', '), r.sub || ''].filter(Boolean).join(' · '))}</small></span></div>`;
    const n = staffCount(r.kind, r.ref);
    return `<div class="vt-row"><span><b>${esc(fmtName(r.name))}</b><small>${esc([r.sub ? fmtName(r.sub) : L('noPlace'), n ? `${n} ${L('pcount')}` : ''].filter(Boolean).join(' · '))}</small></span>
      <div class="vt-code${r.fixed ? '' : ''}"><b class="keepcase">${esc(r.code || '—')}</b><small>${esc(r.fixed ? L('code') : L('prop'))}</small></div></div>`;
  };
  const note = V.kind === 'supplier' ? `<div class="vt-note">${esc(L('editMasters'))} · ${esc(L('login'))}</div>`
    : isPeople ? '' : `<div class="vt-note">${esc(L('login'))}${d.can_edit ? ' · ' + esc(L('soon')) : ''}</div>`;
  return `${CSS}${tabs}<input class="vt-find" data-vtq type="search" data-nocalc placeholder="${esc(L('find'))}" value="${esc(V.q)}">
    ${note}<div data-vtlist>${!all.length ? empty(L('none')) : !list.length ? empty(L('noHit')) : list.map(row).join('')}</div>`;
}

export function wireVendors(root, redraw) {
  if (!V.data && !V.loading && !V.err) vendorsLoad(redraw);
  const one = (s) => root.querySelector(s), all = (s) => root.querySelectorAll(s);
  const rt = one('[data-vtretry]'); if (rt) rt.onclick = () => { V.err = false; vendorsLoad(redraw); redraw(); };
  all('[data-vtk]').forEach((b) => b.onclick = () => { V.kind = b.dataset.vtk; V.q = ''; redraw(); });
  const q = one('[data-vtq]');
  if (q) q.oninput = () => { V.q = q.value; redraw(); const n = root.querySelector('[data-vtq]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  all('[data-vtmasters]').forEach((b) => b.onclick = () => { history.pushState(null, '', '/master-links'); dispatchEvent(new PopStateEvent('popstate')); });
}
export const vendorsReset = () => { V.data = null; V.err = false; V.kind = 'supplier'; V.q = ''; };
