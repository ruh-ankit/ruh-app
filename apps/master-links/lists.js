// Ruh home — Lists (Super Admin, Rulebook – Master Links b/c): one list per kind; for each name where it is used (per app, last
// date, first 30 uses), Edit (rename with preview), Active / Inactive, Archive (only when never used), Merge (preview, then merge),
// Undo, look-alikes. Parallel run: every change is a TEST row (masterlinks.test_lists) — the apps' real names are not changed.
import { rpc } from '../../shared/auth.js';
import { pick, t as w, lang } from '../../shared/words.js';
import { openParties } from '../../shared/parties.js';
import { menu, listCard, statusChip, dots, howTo, wireMenus } from '../../shared/clean.js';
import { skel, empty, filterBox, ic } from './look.js';
import { save } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { viewReal } from '../../shared/config.js';
import { fmtName, fmtDate, fmtNum } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { dlBar, wireDl } from './export.js';

const W = {
  en: { items: 'Items', suppliers: 'Suppliers', colours: 'Colours', fabrics: 'Fabrics', parts: 'Parts', karigars: 'Karigars', units: 'Units',
    slips: 'Slip types', sizes: 'Sizes', categories: 'Categories', common: 'Stock items', more: 'More lists', issues: 'Quality issues', posts: 'Designations', stages: 'Stages', search: 'Search', all: 'All', active: 'Active', inactive: 'Inactive', look: 'Look-alikes',
    used: 'Where used', edit: 'Edit', merge: 'Merge', mkIn: 'Make inactive', mkAct: 'Make active', archive: 'Archive', undo: 'Undo', back: 'Back',
    newName: 'New name', into: 'Merge into', save: 'Save', none: 'Nothing here', loading: 'Loading…', use1: 'use', useN: 'uses', last: 'last',
    willChange: 'entries will change', saved: 'Saved · TEST', test: 'TEST', Archived: 'Archived', Rename: 'Renamed', Merge: 'Merged', Inactive: 'Inactive', Active: 'Active',
    howLists: 'Changes are TEST. Names in the apps stay as they are.', first30: 'First 30',
    add: 'Add name', details: 'Details', code: 'Short code', notes: 'Notes', dot: 'Dot colour', New: 'New', Duplicate: 'Duplicate', useIn: 'use', added: 'Added', name: 'Name', type: 'Type',
    t_sizes: 'Chest (inches)', t_suppliers: 'PO start no.', t_parts: 'Full name', t_karigars: 'Stage work', t_stages: 'Order · mode', t_items: 'Type' },
  hi: { items: 'आइटम', suppliers: 'सप्लायर', colours: 'रंग', fabrics: 'कपड़ा', parts: 'पार्ट', karigars: 'कारीगर', units: 'यूनिट',
    slips: 'स्लिप टाइप', sizes: 'साइज़', categories: 'कैटेगरी', common: 'स्टॉक आइटम', more: 'और लिस्ट', posts: 'पद', issues: 'क्वालिटी दिक्कत', stages: 'स्टेज', search: 'खोजें', all: 'सब', active: 'चालू', inactive: 'बंद', look: 'मिलते-जुलते',
    used: 'कहाँ इस्तेमाल', edit: 'बदलें', merge: 'जोड़ें', mkIn: 'बंद करें', mkAct: 'चालू करें', archive: 'आर्काइव', undo: 'वापस', back: 'वापस',
    newName: 'नया नाम', into: 'किसमें जोड़ें', save: 'सेव', none: 'यहाँ कुछ नहीं', loading: 'लोड हो रहा है…', use1: 'बार', useN: 'बार', last: 'आखिरी',
    willChange: 'एंट्री बदलेंगी', saved: 'सेव · टेस्ट', test: 'टेस्ट', Archived: 'आर्काइव', Rename: 'नाम बदला', Merge: 'जोड़ा', Inactive: 'बंद', Active: 'चालू',
    howLists: 'बदलाव टेस्ट हैं। ऐप में नाम वैसे ही रहेंगे।', first30: 'पहले 30',
    add: 'नाम जोड़ें', details: 'जानकारी', code: 'छोटा कोड', notes: 'नोट', dot: 'डॉट रंग', New: 'नया', Duplicate: 'दोहरा', useIn: 'इस्तेमाल करें', added: 'जोड़ा', name: 'नाम', type: 'टाइप',
    t_sizes: 'छाती (इंच)', t_suppliers: 'PO शुरू नं.', t_parts: 'पूरा नाम', t_karigars: 'स्टेज काम', t_stages: 'क्रम · तरीका', t_items: 'टाइप' },
  bn: { items: 'আইটেম', suppliers: 'সাপ্লায়ার', colours: 'রং', fabrics: 'কাপড়', parts: 'পার্ট', karigars: 'কারিগর', units: 'ইউনিট',
    slips: 'স্লিপ টাইপ', sizes: 'সাইজ', categories: 'ক্যাটাগরি', common: 'স্টক আইটেম', more: 'আরও তালিকা', posts: 'পদ', issues: 'কোয়ালিটি সমস্যা', stages: 'স্টেজ', search: 'খুঁজুন', all: 'সব', active: 'চালু', inactive: 'বন্ধ', look: 'একই রকম',
    used: 'কোথায় ব্যবহার', edit: 'বদলান', merge: 'জুড়ুন', mkIn: 'বন্ধ করুন', mkAct: 'চালু করুন', archive: 'আর্কাইভ', undo: 'ফেরান', back: 'ফিরে যান',
    newName: 'নতুন নাম', into: 'কিসে জুড়বেন', save: 'সেভ', none: 'এখানে কিছু নেই', loading: 'লোড হচ্ছে…', use1: 'বার', useN: 'বার', last: 'শেষ',
    willChange: 'এন্ট্রি বদলাবে', saved: 'সেভ · টেস্ট', test: 'টেস্ট', Archived: 'আর্কাইভ', Rename: 'নাম বদল', Merge: 'জোড়া', Inactive: 'বন্ধ', Active: 'চালু',
    howLists: 'বদল টেস্ট। অ্যাপে নাম যেমন আছে থাকবে।', first30: 'প্রথম ৩০',
    add: 'নাম যোগ', details: 'তথ্য', code: 'ছোট কোড', notes: 'নোট', dot: 'ডট রং', New: 'নতুন', Duplicate: 'ডুপ্লিকেট', useIn: 'ব্যবহার করুন', added: 'যোগ হয়েছে', name: 'নাম', type: 'টাইপ',
    t_sizes: 'বুক (ইঞ্চি)', t_suppliers: 'PO শুরু নং', t_parts: 'পুরো নাম', t_karigars: 'স্টেজ কাজ', t_stages: 'ক্রম · ধরন', t_items: 'টাইপ' },
};
const L = pick(W);
export const KINDS = ['items', 'suppliers', 'colours', 'fabrics', 'parts', 'karigars', 'units', 'sizes', 'slips', 'issues', 'posts', 'stages', 'categories', 'common'];
// Simpler lists (Ankit 19:51): Categories + Common stock show as ONE list; the fixed lists Units / Sizes / Slip types sit under 'More'.
// Ankit 4 Dec 00:29: Items, Fabrics, Parts and Stock items show as ONE list "Item / Fabric" (each name keeps a small tag of where it lives,
// so every app keeps reading its own names and nothing is moved or lost). Sort: A-Z, Z-A, most used, last used.
const JOIN = { items: ['items', 'fabrics', 'parts', 'common', 'categories'] }, HIDDEN = ['fabrics', 'parts', 'common', 'categories'], FIXED = ['units', 'sizes', 'slips'];
const XW = { en: { itemFab: 'Item / Fabric', sort: 'Sort', az: 'A to Z', za: 'Z to A', most: 'Most used', last: 'Last used', kindOf: 'Kind', pickSt: 'Tap every stage he works on' },
  hi: { itemFab: 'आइटम / फैब्रिक', sort: 'क्रम', az: 'A से Z', za: 'Z से A', most: 'सबसे ज़्यादा इस्तेमाल', last: 'आख़िरी इस्तेमाल', kindOf: 'किस्म', pickSt: 'जिन स्टेज पर काम करता है, सब चुनें' },
  bn: { itemFab: 'আইটেম / ফ্যাব্রিক', sort: 'ক্রম', az: 'A থেকে Z', za: 'Z থেকে A', most: 'সবচেয়ে বেশি ব্যবহার', last: 'শেষ ব্যবহার', kindOf: 'ধরন', pickSt: 'যে যে স্টেজে কাজ করে, সব বাছুন' } };
const X = pick(XW), kindName = (k) => (k === 'items' ? X('itemFab') : L(k)), tagName = (k) => L(k === 'categories' ? 'common' : k);
export const sortNames = (l, how) => { const by = { az: (a, b) => a.v.localeCompare(b.v, undefined, { numeric: true, sensitivity: 'base' }), za: (a, b) => b.v.localeCompare(a.v, undefined, { numeric: true, sensitivity: 'base' }),
  most: (a, b) => (b.uses || 0) - (a.uses || 0) || a.v.localeCompare(b.v), last: (a, b) => String(b.last || '').localeCompare(String(a.last || '')) || a.v.localeCompare(b.v) }; return [...l].sort(by[how] || by.az); };
const inKind = (n, kind) => (JOIN[kind] || [kind]).includes(n.kind);
const S = { kind: 'items', f: 'all', q: '', sort: 'az', d: null, screen: null, info: { info: {}, test: [] } };
const typeWord = (kind) => (W.en['t_' + kind] ? L('t_' + kind) : L('type'));
/** Google Lists parity (Ankit 09:43): code, type, notes, status and dot colour of a name; TEST details over the real ones */
function det(n) {
  const r = S.info.info[n.kind + '|' + n.k] || {}, t = viewReal() ? null : S.info.test.find((x) => x.kind === n.kind && lookKeyN(x.v) === n.k);
  return { ...r, ...(t ? { code: t.code, type: t.type, notes: t.notes, hex: t.hex, tkey: t.key, tnew: t.new } : {}) };
}
const lookKeyN = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, ' ');
const dotOf = (hex) => (hex ? `<i class="ml-dot" style="background:${esc(hex)}"></i>` : '');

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
  let l = list.filter((n) => inKind(n, kind) && (!k || n.v.toLowerCase().includes(k)));
  if (f === 'active') l = l.filter((n) => state(n).active);
  if (f === 'inactive') l = l.filter((n) => !state(n).active);
  if (f === 'look') { const by = {}; l.forEach((n) => (by[lookKey(n.v)] = by[lookKey(n.v)] || []).push(n)); l = Object.values(by).filter((g) => g.length > 1).flat(); }
  return l;
}
const uses = (n) => (n === 1 ? `1 ${L('use1')}` : `${fmtNum(n)} ${L('useN')}`);
// ONE list/PDF format (Ankit 21 Dec): any list whose Type is a real category (several names share each) is grouped by category,
// code order within. Per-item Types (Suppliers, Sizes — one value each) stay flat. The short code shows before the name everywhere.
function catGroups(l) {
  const typed = l.map((n) => det(n).type).filter(Boolean), uniq = new Set(typed);
  if (typed.length < l.length * 0.5 || uniq.size < 2 || l.length / uniq.size < 2) return null;
  const by = {}; l.forEach((n) => { const c = det(n).type || '—'; (by[c] = by[c] || []).push(n); });
  return Object.keys(by).sort((a, b) => (a === '—' ? 1 : b === '—' ? -1 : a.localeCompare(b)))
    .map((c) => ({ title: c, rows: by[c].slice().sort((a, b) => String(det(a).code || '~').localeCompare(String(det(b).code || '~'))) }));
}

function listScreen(d) {
  const l = sortNames(names(d, S.kind, S.f, S.q), S.sort), joined = !!JOIN[S.kind];
  const kc = KINDS.filter((k) => !HIDDEN.includes(k) && (S.more || S.kind === k || !FIXED.includes(k))).map((k) => [k, d.filter((n) => inKind(n, k)).length]).filter(([, c]) => c);
  return `  <div class="ml-bar"><select id="lk" class="ml-grow" aria-label="List">${kc.map(([k, c]) => `<option value="${k}"${S.kind === k ? ' selected' : ''}>${esc(kindName(k))} · ${fmtNum(c)}</option>`).join('')}${S.more ? '' : `<option value="+more">${esc(L('more'))}…</option>`}</select>
    <input id="lq" type="search" placeholder="${L('search')}" value="${esc(S.q)}">
    <select id="lsort" aria-label="${esc(X('sort'))}" style="flex:none;width:auto">${['az', 'za', 'most', 'last'].map((k) => `<option value="${k}"${S.sort === k ? ' selected' : ''}>${esc(X('sort'))}: ${esc(X(k))}</option>`).join('')}</select></div>
    <div class="ml-bar">${filterBox(`<div class="chips">${[['all', L('all')], ['look', L('look')]].map(([k, n]) =>
      `<button class="chip${S.f === k ? ' on' : ''}" data-lf="${k}">${esc(n)}</button>`).join('')}</div>`, S.f !== 'all')}
    <button class="btn-main" data-lgo="add" data-k="">+ ${L('add')}</button>${dlBar('lx')}${howTo(esc(L('howLists')))}</div>
    <div class="list" data-llist>${(() => {
      const card = (n) => { const s = state(n), x = det(n);
        return listCard({ title: `${x.hex ? dotOf(x.hex) : ic('list')}${x.code ? `<span class="ml-code keepcase">${esc(x.code)}</span>` : ''}<b>${esc(fmtName(n.v))}</b>`,
          status: (s.t ? statusChip(`${L('test')} · ${L(s.t.a)}${s.t.to ? ' → ' + fmtName(s.t.to) : ''}`, 'amber') : n.added ? statusChip(`${L('test')} · ${L('added')}`, 'amber')
            : x.st === 'New' ? statusChip(L('New'), 'amber') : x.st === 'Duplicate' ? statusChip(`${L('Duplicate')}${x.use ? ' → ' + fmtName(x.use) : ''}`, 'red') : (s.active ? '' : statusChip(L('inactive'), 'red'))),
          main: `<button class="btn-main" data-luse="${esc(n.k)}">${L('used')}</button>`,
          menu: menu('ll:' + n.kind + n.k, [{ label: L('details'), attr: `data-lgo="det" data-k="${esc(n.k)}"` }, { label: L('edit'), attr: `data-lgo="rename" data-k="${esc(n.k)}"` }, { label: L('merge'), attr: `data-lgo="merge" data-k="${esc(n.k)}"` },
            { label: L('archive'), attr: `data-lset="Archived" data-k="${esc(n.k)}"`, bad: true },
            s.t ? { label: L('undo'), attr: `data-lundo="${esc(s.t.id)}"` } : null, x.tkey ? { label: `${L('undo')} · ${L('details')}`, attr: `data-ldundo="${esc(x.tkey)}"` } : null]),
          sub: esc(dots(joined ? tagName(n.kind) : '', uses(n.uses), n.last ? `${L('last')} ${fmtDate(n.last)}` : '', S.f === 'look' ? lookKey(n.v) : '', x.notes && !/^From /.test(x.notes) ? x.notes : '')) }); };
      if (!l.length) return `<p class="muted" style="padding:16px">${L('none')}</p>`;
      const groups = S.f !== 'look' ? catGroups(l) : null;
      if (groups) return groups.map((g) => `<div class="ml-cat">${esc(g.title)} · ${g.rows.length}</div>${g.rows.map(card).join('')}`).join('');
      return l.map(card).join('');
    })()}</div>`;
}
// Download of the list on screen (Ankit 16 Dec): all the columns of the current list, respecting the search + filter + sort.
const STW = { en: 'Status', hi: 'स्थिति', bn: 'স্থিতি' };
function listExport(d) {
  if (!d) return { rows: [] };
  const joined = !!JOIN[S.kind], l = sortNames(names(d, S.kind, S.f, S.q), S.sort);
  const stW = STW[lang()] || STW.en, typeH = typeWord(S.kind);
  // ONE format: a category list (Items, Karigars…) downloads grouped by category, the code first — same as it shows on screen
  const grp = S.f !== 'look' ? catGroups(l) : null;
  if (grp) {
    const head = [L('code'), L('name'), L('notes'), L('useN'), L('last'), stW];
    const row = (n) => { const x = det(n), s = state(n), notes = x.notes && !/^From /.test(x.notes) ? x.notes : '';
      return [x.code || '', fmtName(n.v), notes, Number(n.uses || 0), n.last ? fmtDate(n.last) : '', s.active ? L('active') : L('inactive')]; };
    const groups = grp.map((g) => ({ title: g.title, rows: g.rows.map(row) }));
    return { title: `Ruh ${kindName(S.kind)}`, head, rows: groups.flatMap((g) => g.rows), groups };
  }
  const head = (joined ? [L('name'), X('kindOf'), L('code'), typeH] : [L('name'), L('code'), typeH]).concat([L('notes'), L('useN'), L('last'), stW]);
  const rows = l.map((n) => { const x = det(n), s = state(n), notes = x.notes && !/^From /.test(x.notes) ? x.notes : '';
    const base = joined ? [fmtName(n.v), tagName(n.kind), x.code || '', x.type || ''] : [fmtName(n.v), x.code || '', x.type || ''];
    return base.concat([notes, Number(n.uses || 0), n.last ? fmtDate(n.last) : '', s.active ? L('active') : L('inactive')]); });
  return { title: `Ruh ${kindName(S.kind)}`, head, rows };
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

/** Karigar › Stage work (Ankit 4 Dec 00:34): pick from the Stages list, more than one allowed — never typed (a typing slip like "Stict" matched nothing) */
function stagePick(val) {
  const have = String(val || '').split(',').map((v) => lookKeyN(v)).filter(Boolean), st = sortNames((S.d || []).filter((n) => n.kind === 'stages' && state(n).active), 'az');
  const extra = have.filter((h) => !st.some((n) => n.k === h));   // an old typed value that is not a stage: shown so it can be un-ticked
  return `<div style="display:grid;gap:6px"><span class="label">${typeWord('karigars')}</span><small class="muted">${X('pickSt')}</small>
    <div class="chips" data-stpick>${st.map((n) => [n.k, n.v]).concat(extra.map((h) => [h, h])).map(([k, v]) => `<button type="button" class="chip${have.includes(k) ? ' on' : ''}" data-stv="${esc(v)}">${esc(fmtName(v))}</button>`).join('')}</div>
    <input type="hidden" name="type" value="${esc(String(val || ''))}"></div>`;
}
function detScreen(n, kind) {
  const x = n ? det(n) : {}, k = n ? n.kind : S.kind;
  const f = (name, label, val, attrs = '') => `<label style="display:grid;gap:4px"><span class="label">${esc(label)}</span><input name="${name}" value="${esc(val || '')}" autocomplete="off"${attrs}></label>`;
  return `<section class="card" data-lform style="display:grid;gap:12px">
    <div class="ml-head"><button data-lback aria-label="${L('back')}">←</button><b>${n ? esc(fmtName(n.v)) : `${L('add')} · ${esc(kindName(k))}`}</b></div>
    ${n ? '' : f('name', L('name'), '')}
    ${!n && JOIN[k] ? `<label style="display:grid;gap:4px"><span class="label">${X('kindOf')}</span><select name="kind">${JOIN[k].filter((q) => q !== 'categories').map((q) => `<option value="${q}">${esc(tagName(q))}</option>`).join('')}</select></label>` : ''}
    ${f('code', L('code'), x.code)}
    ${k === 'karigars' ? stagePick(x.type) : f('type', typeWord(k), x.type, k === 'sizes' ? ' inputmode="numeric"' : '')}
    ${k === 'colours' ? `<label style="display:grid;gap:4px"><span class="label">${L('dot')}</span><input name="hex" type="color" value="${esc(x.hex || '#56645F')}"></label>` : ''}
    ${f('notes', L('notes'), x.notes && !/^From /.test(x.notes) ? x.notes : '')}
    <button class="btn-main big" data-ldsave>${L('save')}</button></section>`;
}
/** Ruh Central → Masters: open the Lists screen straight at one list */
export const listsGo = (kind) => { S.kind = KINDS.includes(kind) ? kind : 'items'; S.more = FIXED.includes(S.kind) || !['items', 'suppliers', 'colours', 'karigars'].includes(S.kind); S.screen = null; S.q = ''; S.f = 'all'; };
export const listsBusy = () => !!(S.screen && S.screen.kind !== 'use');
export async function loadLists() {
  const [d, i] = await Promise.all([rpc('ruh_ml_lists'), rpc('ruh_ml_list_info').catch(() => null)]);
  S.info = i && i.info ? i : { info: {}, test: [] };
  (viewReal() ? [] : S.info.test.filter((x) => x.new)).forEach((x) => { if (!d.some((n) => n.kind === x.kind && n.k === lookKeyN(x.v))) d.push({ kind: x.kind, k: lookKeyN(x.v), v: x.v, apps: [], active: true, uses: 0, added: true }); });
  S.d = d; return S.d;
}
export function listsView() {
  if (!S.d) return skel();
  const sc = S.screen, n = sc && S.d.find((x) => inKind(x, S.kind) && x.k === sc.k);
  if (sc && sc.kind === 'add') return detScreen(null);
  if (sc && n) return sc.kind === 'use' ? useScreen(n, sc.u) : sc.kind === 'det' ? detScreen(n) : changeScreen(n, sc.kind, S.d);
  return listScreen(S.d);
}
export function wireLists(root, redraw) {
  if (!S.d) { loadLists().then(redraw).catch(() => {}); return; }
  const find = (k) => S.d.find((x) => inKind(x, S.kind) && x.k === k);
  root.querySelectorAll('[data-party]').forEach((b) => b.onclick = () => openParties({ kind: b.dataset.party }));
  root.querySelectorAll('[data-lk]').forEach((b) => b.onclick = () => { S.kind = b.dataset.lk; redraw(); });
  const lk = root.querySelector('#lk'); if (lk) lk.onchange = () => { if (lk.value === '+more') S.more = true; else S.kind = lk.value; redraw(); };
  root.querySelectorAll('[data-lf]').forEach((b) => b.onclick = () => { S.f = b.dataset.lf; redraw(); });
  wireDl(root, () => listExport(S.d), 'lx');
  const so = root.querySelector('#lsort'); if (so) so.onchange = () => { S.sort = so.value; redraw(); };
  const sp = root.querySelector('[data-stpick]');
  if (sp) sp.querySelectorAll('[data-stv]').forEach((b) => b.onclick = () => { b.classList.toggle('on');
    sp.parentElement.querySelector('[name="type"]').value = [...sp.querySelectorAll('.chip.on')].map((c) => c.dataset.stv).join(', '); });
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
  const ds = root.querySelector('[data-ldsave]');
  if (ds) ds.onclick = async () => {
    const fm = root.querySelector('[data-lform]'), g = (k) => { const e = fm.querySelector(`[name="${k}"]`); return e ? e.value : ''; };
    const n = S.screen.k ? find(S.screen.k) : null, hex = fm.querySelector('[name="hex"]');
    const args = { kind: n ? n.kind : (g('kind') || S.kind), name: n ? n.v : g('name'), old: n ? n.v : '', code: g('code'), type: g('type'), notes: g('notes'), hex: hex && hex.value !== '#56645F' ? hex.value : '' };
    try { const r = await save('ruh_ml_list_add', { p: args }, ds); if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(L('saved')); S.screen = null; await loadLists(); redraw(); } catch (e) { toast(String(e.message || e), true); }
  };
  root.querySelectorAll('[data-ldundo]').forEach((b) => b.onclick = async () => {
    try { await save('ruh_ml_list_add', { p: { kind: S.kind, undo: 'true', key: b.dataset.ldundo } }, b); toast(L('saved')); await loadLists(); redraw(); } catch (e) { toast(String(e.message || e), true); } });
  const sv = root.querySelector('[data-lsave]');
  if (sv) sv.onclick = () => { const n = find(S.screen.k); send({ kind: n.kind, v: n.v, a: sv.dataset.lsave, to: root.querySelector('[data-lform] [name="to"]').value }, sv); };
}
