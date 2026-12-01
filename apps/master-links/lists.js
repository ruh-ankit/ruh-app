// Ruh home — Lists (Super Admin, Rulebook – Master Links b/c): one list per kind; for each name where it is used (per app, last
// date, first 30 uses), Edit (rename with preview), Active / Inactive, Archive (only when never used), Merge (preview, then merge),
// Undo, look-alikes. Parallel run: every change is a TEST row (masterlinks.test_lists) — the apps' real names are not changed.
import { rpc } from '../../shared/auth.js';
import { pick, t as w } from '../../shared/words.js';
import { menu, listCard, statusChip, dots, howTo, wireMenus } from '../../shared/clean.js';
import { skel, empty, filterBox, ic } from './look.js';
import { save } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { viewReal } from '../../shared/config.js';
import { fmtName, fmtDate, fmtNum } from '../../shared/format.js';
import { esc } from '../../shared/core.js';

const W = {
  en: { items: 'Items', suppliers: 'Suppliers', colours: 'Colours', fabrics: 'Fabrics', parts: 'Parts', karigars: 'Karigars', units: 'Units',
    slips: 'Slip types', sizes: 'Sizes', categories: 'Categories', common: 'Common stock', issues: 'Quality issues', stages: 'Stages', search: 'Search', all: 'All', active: 'Active', inactive: 'Inactive', look: 'Look-alikes',
    used: 'Where used', edit: 'Edit', merge: 'Merge', mkIn: 'Make inactive', mkAct: 'Make active', archive: 'Archive', undo: 'Undo', back: 'Back',
    newName: 'New name', into: 'Merge into', save: 'Save', none: 'Nothing here', loading: 'Loading…', use1: 'use', useN: 'uses', last: 'last',
    willChange: 'entries will change', saved: 'Saved · TEST', test: 'TEST', Archived: 'Archived', Rename: 'Renamed', Merge: 'Merged', Inactive: 'Inactive', Active: 'Active',
    howLists: 'Changes are TEST. Names in the apps stay as they are.', first30: 'First 30' },
  hi: { items: 'आइटम', suppliers: 'सप्लायर', colours: 'रंग', fabrics: 'कपड़ा', parts: 'पार्ट', karigars: 'कारीगर', units: 'यूनिट',
    slips: 'स्लिप टाइप', sizes: 'साइज़', categories: 'कैटेगरी', common: 'कॉमन स्टॉक', issues: 'क्वालिटी दिक्कत', stages: 'स्टेज', search: 'खोजें', all: 'सब', active: 'चालू', inactive: 'बंद', look: 'मिलते-जुलते',
    used: 'कहाँ इस्तेमाल', edit: 'बदलें', merge: 'जोड़ें', mkIn: 'बंद करें', mkAct: 'चालू करें', archive: 'आर्काइव', undo: 'वापस', back: 'वापस',
    newName: 'नया नाम', into: 'किसमें जोड़ें', save: 'सेव', none: 'यहाँ कुछ नहीं', loading: 'लोड हो रहा है…', use1: 'बार', useN: 'बार', last: 'आखिरी',
    willChange: 'एंट्री बदलेंगी', saved: 'सेव · टेस्ट', test: 'टेस्ट', Archived: 'आर्काइव', Rename: 'नाम बदला', Merge: 'जोड़ा', Inactive: 'बंद', Active: 'चालू',
    howLists: 'बदलाव टेस्ट हैं। ऐप में नाम वैसे ही रहेंगे।', first30: 'पहले 30' },
  bn: { items: 'আইটেম', suppliers: 'সাপ্লায়ার', colours: 'রং', fabrics: 'কাপড়', parts: 'পার্ট', karigars: 'কারিগর', units: 'ইউনিট',
    slips: 'স্লিপ টাইপ', sizes: 'সাইজ', categories: 'ক্যাটাগরি', common: 'কমন স্টক', issues: 'কোয়ালিটি সমস্যা', stages: 'স্টেজ', search: 'খুঁজুন', all: 'সব', active: 'চালু', inactive: 'বন্ধ', look: 'একই রকম',
    used: 'কোথায় ব্যবহার', edit: 'বদলান', merge: 'জুড়ুন', mkIn: 'বন্ধ করুন', mkAct: 'চালু করুন', archive: 'আর্কাইভ', undo: 'ফেরান', back: 'ফিরে যান',
    newName: 'নতুন নাম', into: 'কিসে জুড়বেন', save: 'সেভ', none: 'এখানে কিছু নেই', loading: 'লোড হচ্ছে…', use1: 'বার', useN: 'বার', last: 'শেষ',
    willChange: 'এন্ট্রি বদলাবে', saved: 'সেভ · টেস্ট', test: 'টেস্ট', Archived: 'আর্কাইভ', Rename: 'নাম বদল', Merge: 'জোড়া', Inactive: 'বন্ধ', Active: 'চালু',
    howLists: 'বদল টেস্ট। অ্যাপে নাম যেমন আছে থাকবে।', first30: 'প্রথম ৩০' },
};
const L = pick(W);
export const KINDS = ['items', 'suppliers', 'colours', 'fabrics', 'parts', 'karigars', 'units', 'sizes', 'slips', 'issues', 'stages', 'categories', 'common'];
const S = { kind: 'items', f: 'all', q: '', d: null, screen: null };

/** look-alike key (rulebook): letters and digits only, double letters once, no vowels (DUPIAN = DUPION) */
export const lookKey = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.)\1+/g, '$1').replace(/[AEIOU]/g, '');
/** state of a name with its TEST change (none in "Real only") */
export function state(n) {
  const t = !viewReal() && n.t ? n.t : null;
  const st = t && ['Inactive', 'Active', 'Archived'].includes(t.a) ? t.a : t ? t.a : (n.active ? 'Active' : 'Inactive');
  return { st, t, active: t ? !['Inactive', 'Archived', 'Merge'].includes(t.a) : n.active };
}
/** names of one kind for the chips All / Active / Inactive / Look-alikes and search */
export function names(list, kind, f = 'all', q = '') {
  const k = q.trim().toLowerCase();
  let l = list.filter((n) => n.kind === kind && (!k || n.v.toLowerCase().includes(k)));
  if (f === 'active') l = l.filter((n) => state(n).active);
  if (f === 'inactive') l = l.filter((n) => !state(n).active);
  if (f === 'look') { const by = {}; l.forEach((n) => (by[lookKey(n.v)] = by[lookKey(n.v)] || []).push(n)); l = Object.values(by).filter((g) => g.length > 1).flat(); }
  return l;
}
const uses = (n) => (n === 1 ? `1 ${L('use1')}` : `${fmtNum(n)} ${L('useN')}`);

function listScreen(d) {
  const l = names(d, S.kind, S.f, S.q);
  const kc = KINDS.map((k) => [k, d.filter((n) => n.kind === k).length]).filter(([, c]) => c);
  return `<div class="ml-bar"><select id="lk" class="ml-grow" aria-label="List">${kc.map(([k, c]) => `<option value="${k}"${S.kind === k ? ' selected' : ''}>${esc(L(k))} · ${fmtNum(c)}</option>`).join('')}</select>
    <input id="lq" type="search" placeholder="${L('search')}" value="${esc(S.q)}"></div>
    <div class="ml-bar">${filterBox(`<div class="chips">${[['all', L('all')], ['active', L('active')], ['inactive', L('inactive')], ['look', L('look')]].map(([k, n]) =>
      `<button class="chip${S.f === k ? ' on' : ''}" data-lf="${k}">${esc(n)}</button>`).join('')}</div>`, S.f !== 'all')}
    ${howTo(esc(L('howLists')))}</div>
    <div class="list" data-llist>${l.map((n) => { const s = state(n);
      return listCard({ title: `${ic('list')}<b>${esc(fmtName(n.v))}</b>`,
        status: (s.t ? statusChip(`${L('test')} · ${L(s.t.a)}${s.t.to ? ' → ' + fmtName(s.t.to) : ''}`, 'amber') : (s.active ? '' : statusChip(L('inactive'), 'red'))),
        main: `<button class="btn-main" data-luse="${esc(n.k)}">${L('used')}</button>`,
        menu: menu('ll:' + n.kind + n.k, [{ label: L('edit'), attr: `data-lgo="rename" data-k="${esc(n.k)}"` }, { label: L('merge'), attr: `data-lgo="merge" data-k="${esc(n.k)}"` },
          s.active ? { label: L('mkIn'), attr: `data-lset="Inactive" data-k="${esc(n.k)}"` } : { label: L('mkAct'), attr: `data-lset="Active" data-k="${esc(n.k)}"` },
          n.uses ? null : { label: L('archive'), attr: `data-lset="Archived" data-k="${esc(n.k)}"`, bad: true },
          s.t ? { label: L('undo'), attr: `data-lundo="${esc(s.t.id)}"` } : null]),
        sub: esc(dots(uses(n.uses), n.last ? `${L('last')} ${fmtDate(n.last)}` : '', S.f === 'look' ? lookKey(n.v) : '')) }); }).join('') || `<p class="muted" style="padding:16px">${L('none')}</p>`}</div>`;
}
function useScreen(n, u) {
  const top = `<div class="ml-head"><button data-lback aria-label="${L('back')}">←</button><b>${esc(fmtName(n.v))}</b></div>`;
  if (!u) return `<section class="card">${top}${skel(3)}</section>`;
  return `<section class="card" style="display:grid;gap:10px">${top}
    ${u.per.map((p) => `<div class="ag-todo"><b>${esc(p.app)}</b> · ${esc(dots(uses(p.n), p.where.split('.')[1].replace(/_/g, ' '), p.last ? fmtDate(p.last) : ''))}</div>`).join('') || `<p class="muted">${L('none')}</p>`}
    ${u.rows.length ? `<span class="label">${L('first30')}</span><div class="muted">${u.rows.map((r) => esc(`${r.id} · ${r.app} · ${fmtDate(r.at)}`)).join('<br>')}</div>` : ''}</section>`;
}
function changeScreen(n, kind, d) {
  const others = d.filter((x) => x.kind === n.kind && x.k !== n.k && state(x).active);
  return `<section class="card" data-lform style="display:grid;gap:12px">
    <div class="ml-head"><button data-lback aria-label="${L('back')}">←</button><b>${esc(fmtName(n.v))}</b></div>
    ${kind === 'rename' ? `<label style="display:grid;gap:4px"><span class="label">${L('newName')}</span><input name="to" value="${esc(n.v)}" autocomplete="off"></label>`
    : `<label style="display:grid;gap:4px"><span class="label">${L('into')}</span><select name="to"><option value="">—</option>${others.map((x) => `<option value="${esc(x.v)}">${esc(fmtName(x.v))}</option>`).join('')}</select></label>`}
    <p><b>${fmtNum(n.uses)}</b> ${L('willChange')}</p>
    <button class="btn-main big" data-lsave="${kind === 'rename' ? 'Rename' : 'Merge'}">${L(kind === 'rename' ? 'save' : 'merge')}</button></section>`;
}

export const listsBusy = () => !!(S.screen && S.screen.kind !== 'use');
export async function loadLists() { S.d = await rpc('ruh_ml_lists'); return S.d; }
export function listsView() {
  if (!S.d) return skel();
  const sc = S.screen, n = sc && S.d.find((x) => x.kind === S.kind && x.k === sc.k);
  if (sc && n) return sc.kind === 'use' ? useScreen(n, sc.u) : changeScreen(n, sc.kind, S.d);
  return listScreen(S.d);
}
export function wireLists(root, redraw) {
  if (!S.d) { loadLists().then(redraw).catch(() => {}); return; }
  const find = (k) => S.d.find((x) => x.kind === S.kind && x.k === k);
  root.querySelectorAll('[data-lk]').forEach((b) => b.onclick = () => { S.kind = b.dataset.lk; redraw(); });
  const lk = root.querySelector('#lk'); if (lk) lk.onchange = () => { S.kind = lk.value; redraw(); };
  root.querySelectorAll('[data-lf]').forEach((b) => b.onclick = () => { S.f = b.dataset.lf; redraw(); });
  const q = root.querySelector('#lq');
  if (q) q.oninput = () => { S.q = q.value; const tmp = document.createElement('div'); tmp.innerHTML = listScreen(S.d); root.querySelector('[data-llist]').replaceWith(tmp.querySelector('[data-llist]'));
    wireLists(root, redraw); wireMenus(root, redraw); };   // the new rows need their taps again (same bug as People search)
  root.querySelectorAll('[data-luse]').forEach((b) => b.onclick = () => { const n = find(b.dataset.luse); S.screen = { kind: 'use', k: n.k }; redraw(); scrollTo(0, 0);
    rpc('ruh_ml_list_use', { p_kind: n.kind, p_value: n.v }).then((u) => { if (S.screen && S.screen.k === n.k) { S.screen.u = u; redraw(); } }).catch(() => {}); });
  root.querySelectorAll('[data-lgo]').forEach((b) => b.onclick = () => { S.screen = { kind: b.dataset.lgo, k: b.dataset.k }; redraw(); scrollTo(0, 0); });
  const bk = root.querySelector('[data-lback]'); if (bk) bk.onclick = () => { S.screen = null; redraw(); };
  const send = async (args, btn) => {
    try {
      const r = await save('ruh_ml_list_set', { p: args }, btn);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.real ? w('saved') : L('saved')); S.screen = null; await loadLists(); redraw();
    } catch (e) { toast(String(e.message || e), true); }
  };
  root.querySelectorAll('[data-lset]').forEach((b) => b.onclick = () => { const n = find(b.dataset.k); send({ kind: n.kind, v: n.v, a: b.dataset.lset }, b); });
  root.querySelectorAll('[data-lundo]').forEach((b) => b.onclick = () => send({ a: 'Undo', id: b.dataset.lundo }, b));
  const sv = root.querySelector('[data-lsave]');
  if (sv) sv.onclick = () => { const n = find(S.screen.k); send({ kind: n.kind, v: n.v, a: sv.dataset.lsave, to: root.querySelector('[data-lform] [name="to"]').value }, sv); };
}
