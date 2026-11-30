// Price List app (step 5c) — part 1: read screens. One call (public.ruh_pl_data) gives every Price List card (design no., name,
// category, fabric, notes, prices, Finish Goods photo, archived flag) and the stock of the latest stock file (SKUs with a quantity).
// Saved data shows at once; every 20 s "anything changed?" (ruh_pl_ver). Prices only with "see_prices" and stock only with
// "view_stock" — the server leaves them out, not the screen. Price history of one design is asked for when its card opens.
// Tabs: Price list (search, category chips, photo cards) · Stock (designs with stock, sizes in Ruh order 38=M … 50=5XL).
// Archived designs show only when a search finds them ("Found in other lists", live getDashboard). Adding / editing comes later.
import { viewReal } from '../../shared/config.js';
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { topBar, wireMenus } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum, fmtQty, fmtName } from '../../shared/format.js';

const W = {
  en: { title: 'Price List', list: 'Price list', stock: 'Stock', search: 'Search design no., name, category', all: 'All', home: 'Home', back: 'Back',
    loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Price List. Ask Ankit.', none: 'Nothing here.',
    noPrice: 'Price not set', price: 'Price', prev: 'Before', orig: 'First price', since: 'since', hist: 'Price history', pcs: 'pcs',
    noStock: 'No stock in the latest file', found: 'Found in other lists (archived)', archived: 'Archived', fabric: 'Fabric', notes: 'Notes',
    asOn: 'Stock as on', designs: 'designs', more: 'more – type to search', total: 'Total', colour: 'Colour', photo: 'Open photo', filter: 'Filter', category: 'Category' },
  hi: { title: 'प्राइस लिस्ट', list: 'प्राइस लिस्ट', stock: 'स्टॉक', search: 'डिज़ाइन नंबर, नाम, कैटेगरी खोजें', all: 'सब', home: 'होम', back: 'वापस',
    loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास प्राइस लिस्ट नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।',
    noPrice: 'दाम नहीं लिखा', price: 'दाम', prev: 'पहले', orig: 'पहला दाम', since: 'से', hist: 'दाम का इतिहास', pcs: 'पीस',
    noStock: 'नई फ़ाइल में स्टॉक नहीं', found: 'दूसरी लिस्ट में मिला (पुराना)', archived: 'पुराना', fabric: 'कपड़ा', notes: 'नोट',
    asOn: 'स्टॉक की तारीख', designs: 'डिज़ाइन', more: 'और – खोजने के लिए लिखें', total: 'कुल', colour: 'रंग', photo: 'फ़ोटो खोलें', filter: 'फ़िल्टर', category: 'कैटेगरी' },
  bn: { title: 'প্রাইস লিস্ট', list: 'প্রাইস লিস্ট', stock: 'স্টক', search: 'ডিজাইন নম্বর, নাম, ক্যাটাগরি খুঁজুন', all: 'সব', home: 'হোম', back: 'ফিরে যান',
    loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার প্রাইস লিস্ট নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।',
    noPrice: 'দাম লেখা নেই', price: 'দাম', prev: 'আগে', orig: 'প্রথম দাম', since: 'থেকে', hist: 'দামের ইতিহাস', pcs: 'পিস',
    noStock: 'নতুন ফাইলে স্টক নেই', found: 'অন্য লিস্টে পাওয়া গেছে (পুরনো)', archived: 'পুরনো', fabric: 'কাপড়', notes: 'নোট',
    asOn: 'স্টকের তারিখ', designs: 'ডিজাইন', more: 'আরও – খুঁজতে লিখুন', total: 'মোট', colour: 'রং', photo: 'ছবি খুলুন', filter: 'ফিল্টার', category: 'ক্যাটাগরি' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const rs = (n) => fmtMoney(n);
const dmy = (d) => fmtDate(d);
const pic = (id, w = 400) => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${w}`;
/** the card's photo: a newer Photo Upload photo (tph, small copy) or the Finish Goods photo in Drive */
const cardPic = (c, w) => (c.tph || pic(c.photo, w));
const SHOW = 60;   // cards drawn at a time (the rest come with a search), so the screen stays quick on a cheap phone

// Ruh size order (live sizeRank_): 38=M, 40=L, 42=XL, 44=2XL, 46=3XL, 48=4XL, 50=5XL
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', 'XXXL', '4XL', '5XL', '6XL'];
const NUM_SIZE = { 38: 'M', 40: 'L', 42: 'XL', 44: '2XL', 46: '3XL', 48: '4XL', 50: '5XL' };
export function sizeRank(s) {
  s = String(s).toUpperCase(); s = NUM_SIZE[s] || s;
  const i = SIZE_ORDER.indexOf(s);
  return i > -1 ? i : /^\d+$/.test(s) ? 100 + Number(s) : 999;
}
/** Stock of one design: { total, colours: [{ c, total, sizes: [[size, qty]] }] } — colours A–Z, sizes in Ruh order */
export function stockOf(d, design) {
  const by = {};
  (d.skus || []).forEach(([dn, c, s, q]) => { if (dn === design) (by[c] = by[c] || []).push([s, q]); });
  const colours = Object.keys(by).sort().map((c) => {
    const sizes = by[c].sort((a, b) => sizeRank(a[0]) - sizeRank(b[0]));
    return { c, sizes, total: sizes.reduce((t, x) => t + (Number(x[1]) || 0), 0) };
  });
  return { colours, total: colours.reduce((t, x) => t + x.total, 0) };
}
/** Stock per design for the Stock tab: [{ d, total }] biggest first */
export function stockDesigns(d) {
  const t = {}; (d.skus || []).forEach(([dn, , , q]) => { t[dn] = (t[dn] || 0) + (Number(q) || 0); });
  return Object.entries(t).map(([dn, total]) => ({ d: dn, total })).sort((a, b) => b.total - a.total || a.d.localeCompare(b.d, undefined, { numeric: true }));
}
/** Cards for the list: active cards in the chosen category; archived ones only when the search finds them (live "Found in other lists") */
export function findCards(d, q = '', cat = '') {
  q = q.trim().toLowerCase();
  const hit = (c) => !q || [c.d, c.name, c.cat, c.fab].join(' ').toLowerCase().includes(q);
  const live = (d.cards || []).filter((c) => !c.arch && (!cat || c.cat === cat) && hit(c));
  const old = q ? (d.cards || []).filter((c) => c.arch && hit(c)) : [];
  const exact = (c) => (q && String(c.d).toLowerCase() === q ? 0 : 1);   // the typed design no. first
  const rich = (c) => (c.photo || c.tph ? 0 : 2) + (c.cur != null || c.name ? 0 : 1);   // cards with a photo, then with a price / name, then empty ones
  live.sort((a, b) => exact(a) - exact(b) || rich(a) - rich(b) || String(b.d).localeCompare(String(a.d), undefined, { numeric: true }));   // newest designs first
  return { live, old };
}
export function categories(d) {
  const n = {}; (d.cards || []).forEach((c) => { if (c.cat && !c.arch) n[c.cat] = (n[c.cat] || 0) + 1; });
  return Object.keys(n).sort().map((c) => ({ name: c, count: n[c] }));
}

let state = { d: null, ver: '', q: '', cat: '', tab: 'list', open: '', hist: {}, msg: '', fil: false }, timer = null, root = null, onHome = null;

// Look (Ruh Look Spec, 1 Dec 2026): screen only — Ruh colours from ruh.css variables, no data or save changes.
// Tabs in the shared side rail (PC) / bottom bar (phone); search full width with one "Filter" button (categories closed by default);
// design cards = photo, design no., one grey line, price; detail = photo + facts, stock as a colour × size table.
const CSS = `.lk{padding:16px;max-width:1100px;margin:0 auto;display:grid;gap:14px;align-content:start}
.lk-head{display:flex;align-items:center;gap:12px;min-height:44px}
.lk-head h1{font-size:20px;font-weight:600;flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.lk-head h1 small{font-size:13px;font-weight:400;color:var(--mute)}
.lk-tools{display:flex;gap:8px;align-items:center}
.lk-search{position:relative;display:block;flex:1;min-width:0}.lk-search svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mute);pointer-events:none}
.lk-search input{padding-left:42px;text-align:left}
.lk-fbtn{display:inline-flex;align-items:center;gap:6px;background:var(--card);box-shadow:0 0 0 1px var(--sand);color:var(--ink);white-space:nowrap;flex:none}
.lk-fbtn.on{box-shadow:0 0 0 1px var(--maroon);color:var(--maroon)}
.lk-cats{display:flex;gap:8px;flex-wrap:wrap}.lk-cats .chip{min-height:36px}
.lk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px}
@media(max-width:600px){.lk-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
.lk-dc{display:grid;gap:0;align-content:start;padding:0;border-radius:12px;background:var(--card);box-shadow:var(--shadow);overflow:hidden;text-align:left;color:var(--ink);font-weight:400;min-width:0}
button.lk-dc:hover{background:var(--card);box-shadow:var(--shadow),0 0 0 1px var(--sand)}
.lk-ph{width:100%;aspect-ratio:3/4;object-fit:cover;background:var(--gold-soft);display:grid;place-items:center}
.lk-ph.none img{height:34px;opacity:.3}
.lk-dt{padding:10px 12px 12px;display:grid;gap:2px;min-width:0}
.lk-t{font-size:15px;font-weight:600;display:flex;justify-content:space-between;gap:6px;align-items:baseline}
.lk-s{font-size:13px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lk-pr{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}.lk-pr s{font-size:12px;font-weight:400;color:var(--mute);margin-left:6px}
.lk-pr.no{font-size:13px;font-weight:400;color:var(--mute)}
.lk-list{display:grid;gap:8px}
.lk-row{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:10px 14px 10px 10px;min-height:68px;width:100%;text-align:left;color:var(--ink);font-weight:400;min-width:0}
button.lk-row:hover{background:var(--card);box-shadow:var(--shadow),0 0 0 1px var(--sand)}
.lk-pic{width:44px;height:56px;border-radius:8px;object-fit:cover;background:var(--gold-soft);flex:none}
.lk-tx{flex:1;min-width:0;display:grid;gap:2px}
.lk-n{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.lk-n small{font-size:12px;font-weight:400;color:var(--mute);margin-left:4px}
.lk-empty{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:28px 16px;text-align:center;color:var(--mute)}
.lk-more{font-size:13px;color:var(--mute);text-align:center}
.lk-sub{font-size:15px;font-weight:600;margin-top:6px}
.lk-back{justify-self:start;padding:0 10px;min-height:36px;color:var(--mute)}
.lk-det{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:760px){.lk-det{grid-template-columns:minmax(0,1fr)}}
.lk-big{width:100%;max-height:70vh;object-fit:contain;border-radius:12px;background:var(--gold-soft);display:block}
.lk-card{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:18px;display:grid;gap:12px;min-width:0}
.lk-card h1{font-size:20px;font-weight:600}
.lk-card h3{font-size:15px;font-weight:600}
.lk-price{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}.lk-price s{font-size:14px;font-weight:400;color:var(--mute);margin-left:8px}
.lk-kv{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:14px}
.lk-kv>span:first-child{color:var(--mute)}.lk-kv>span:last-child{text-align:right;overflow-wrap:anywhere}
.lk-tbl{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
.lk-tbl th,.lk-tbl td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}
.lk-tbl th{font-size:12px;color:var(--mute);font-weight:500}.lk-tbl td:first-child,.lk-tbl th:first-child{text-align:left;white-space:normal}
.lk-tbl td.z{color:var(--sand)}.lk-tbl tr:last-child td{border-bottom:0;font-weight:600}
.lk-skel{border-radius:12px;aspect-ratio:3/4.6;background:linear-gradient(90deg,var(--card),var(--gold-soft),var(--card));background-size:200% 100%;animation:lk-sk 1.2s infinite linear}
@keyframes lk-sk{to{background-position:-200% 0}}`;
const SEARCH_IC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5"/></svg>';
const FILTER_IC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const searchBox = () => `<label class="lk-search">${SEARCH_IC}<input id="q" type="search" placeholder="${L('search')}" value="${esc(state.q)}"></label>`;
const head = (t, sub) => `<div class="lk-head"><h1>${esc(t)}${sub ? `<small>${sub}</small>` : ''}</h1></div>`;

function priceLine(c, big) {
  if (!state.d.prices) return '';
  return c.cur != null ? `<span class="${big ? 'lk-price' : 'lk-pr'}">${rs(c.cur)}${c.prev != null ? `<s>${rs(c.prev)}</s>` : ''}</span>` : `<span class="lk-pr no">${L('noPrice')}</span>`;
}
function cardTile(c) {
  const sub = [c.name, c.cat].filter(Boolean)[0] || '';
  return `<button class="lk-dc" data-open="${esc(c.d)}">
    ${c.photo || c.tph ? `<img class="lk-ph" loading="lazy" src="${cardPic(c)}" alt="">` : `<span class="lk-ph none"><img src="./ruh-logo.png" alt=""></span>`}
    <span class="lk-dt"><span class="lk-t"><span>${esc(c.d)}</span>${c.arch ? `<span class="st">${L('archived')}</span>` : ''}</span>
    ${sub ? `<span class="lk-s">${esc(sub)}</span>` : ''}${priceLine(c)}</span></button>`;
}
function listView() {
  const d = state.d, cats = categories(d), { live, old } = findCards(d, state.q, state.cat);
  const fOn = state.fil || !!state.cat;
  return `${head(L('list'), `${fmtNum(live.length)} ${L('designs')}`)}
    <div class="lk-tools">${searchBox()}${cats.length ? `<button class="lk-fbtn${fOn ? ' on' : ''}" data-fil>${FILTER_IC}<span>${state.cat ? esc(state.cat) : L('filter')}</span></button>` : ''}</div>
    ${cats.length && fOn ? `<div class="lk-cats"><button class="chip ${state.cat ? '' : 'on'}" data-cat="">${L('all')}</button>
      ${cats.map((c) => `<button class="chip ${state.cat === c.name ? 'on' : ''}" data-cat="${esc(c.name)}">${esc(c.name)} · ${c.count}</button>`).join('')}</div>` : ''}
    ${live.length ? `<div class="lk-grid">${live.slice(0, SHOW).map(cardTile).join('')}</div>` : `<div class="lk-empty">${L('none')}</div>`}
    ${live.length > SHOW ? `<p class="lk-more">+${live.length - SHOW} ${L('more')}</p>` : ''}
    ${old.length ? `<div class="lk-sub">${L('found')}</div><div class="lk-grid">${old.slice(0, 20).map(cardTile).join('')}</div>` : ''}`;
}
function stockTable(s) {
  if (!s.colours.length) return `<p class="lk-more">${L('noStock')}</p>`;
  const sizes = [...new Set(s.colours.flatMap((c) => c.sizes.map((x) => x[0])))].sort((a, b) => sizeRank(a) - sizeRank(b));
  const q = (c, sz) => c.sizes.filter((x) => x[0] === sz).reduce((t, x) => t + (Number(x[1]) || 0), 0);
  const cell = (n) => `<td class="${n ? '' : 'z'}">${n ? fmtNum(n) : '–'}</td>`;
  return `<div class="scroll-x"><table class="lk-tbl"><tr><th>${L('colour')}</th>${sizes.map((sz) => `<th>${esc(sz)}</th>`).join('')}<th>${L('total')}</th></tr>
    ${s.colours.map((c) => `<tr><td>${esc(c.c)}</td>${sizes.map((sz) => cell(q(c, sz))).join('')}<td><b>${fmtNum(c.total)}</b></td></tr>`).join('')}
    ${s.colours.length > 1 ? `<tr><td>${L('total')}</td>${sizes.map((sz) => cell(s.colours.reduce((t, c) => t + q(c, sz), 0))).join('')}<td>${fmtNum(s.total)}</td></tr>` : ''}</table></div>`;
}
function stockView() {
  const d = state.d, q = state.q.trim().toUpperCase(), list = stockDesigns(d).filter((x) => !q || x.d.toUpperCase().includes(q));
  const byD = {}; (d.cards || []).forEach((c) => { byD[c.d] = c; });
  return `${head(L('stock'), d.upload ? `${L('asOn')} ${dmy(d.upload.asOn)} · ${fmtNum(list.length)} ${L('designs')}` : '')}
    ${searchBox()}
    <div class="lk-list">${list.slice(0, SHOW).map((x) => { const c = byD[x.d];
      return `<button class="lk-row" data-open="${esc(x.d)}">${c && (c.photo || c.tph) ? `<img class="lk-pic" loading="lazy" src="${cardPic(c, 120)}" alt="">` : `<span class="lk-pic"></span>`}
      <span class="lk-tx"><span class="lk-t">${esc(x.d)}</span>${c && (c.name || c.cat) ? `<span class="lk-s">${esc(c.name || c.cat)}</span>` : ''}</span>
      <span class="lk-n">${fmtNum(x.total)}<small>${L('pcs')}</small></span></button>`; }).join('') || `<div class="lk-empty">${L('none')}</div>`}</div>
    ${list.length > SHOW ? `<p class="lk-more">+${list.length - SHOW} ${L('more')}</p>` : ''}`;
}
function detailView() {
  const d = state.d, c = (d.cards || []).find((x) => x.d === state.open) || { d: state.open }, s = stockOf(d, state.open), h = state.hist[state.open];
  const kv = (k, v) => `<div class="lk-kv"><span>${k}</span><span>${v}</span></div>`;
  return `<div class="lk-det">
    ${c.photo || c.tph ? `<a href="${cardPic(c, 1600)}" target="_blank" rel="noopener"><img class="lk-big" src="${cardPic(c, 800)}" alt=""></a>` : `<span class="lk-big lk-ph none" style="aspect-ratio:3/4"><img src="./ruh-logo.png" alt=""></span>`}
    <div style="display:grid;gap:14px;min-width:0">
      <section class="lk-card"><h1>${esc(c.d)}${c.arch ? ` <span class="st">${L('archived')}</span>` : ''}</h1>
        ${c.name ? `<div>${esc(c.name)}</div>` : ''}
        ${d.prices ? `<div>${priceLine(c, true)}${c.pdate && c.cur != null ? ` <span class="lk-s">${L('since')} ${dmy(c.pdate)}</span>` : ''}</div>` : ''}
        <div>${c.cat ? kv(L('category'), esc(c.cat)) : ''}${c.fab ? kv(L('fabric'), esc(c.fab)) : ''}${c.notes ? kv(L('notes'), esc(c.notes)) : ''}
          ${d.prices && c.orig != null && c.orig !== c.cur ? kv(L('orig'), rs(c.orig)) : ''}</div></section>
      ${d.stock ? `<section class="lk-card"><h3>${L('stock')} · ${fmtNum(s.total)} ${L('pcs')}</h3>${stockTable(s)}</section>` : ''}
      ${d.prices && h && h.length > 1 ? `<section class="lk-card"><h3>${L('hist')}</h3><div>${h.map((x) =>
        kv(`${dmy(String(x.at).slice(0, 10))}${x.by ? ` · ${esc(fmtName(x.by))}` : ''}`, `${x.old != null ? rs(x.old) + ' → ' : ''}<b>${rs(x.new)}</b>`)).join('')}</div></section>` : ''}
    </div></div>`;
}
function draw() {
  const d = state.d;
  setTitle('Price List', state.open ? 'Design' : state.tab === 'stock' ? 'Stock' : '');
  const me = (() => { try { return (JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).name || ''; } catch { return ''; } })();
  const head0 = topBar({ title: L('title'), me, live: !state.off, homeId: 'h' });
  if (!d) { root.innerHTML = `${head0}<style>${CSS}</style><main class="lk">${state.msg ? `<div class="lk-empty">${esc(state.msg)}</div>` : `<div class="lk-grid">${'<div class="lk-skel"></div>'.repeat(6)}</div>`}</main>`; root.querySelector('#h').onclick = () => { stop(); onHome(); }; wireMenus(root, draw); return; }
  const tabs = [{ key: 'list', name: L('list'), ic: 'rupee' }].concat(d.stock ? [{ key: 'stock', name: L('stock'), ic: 'box' }] : []);
  root.innerHTML = `${head0}${tabs.length > 1 ? navHtml(tabs, state.open ? '' : state.tab) : ''}<style>${CSS}</style>
    <main class="lk">
      ${state.open ? `<button class="lk-back" id="pb">← ${L('back')}</button>` : ''}
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.open ? detailView() : state.tab === 'stock' && d.stock ? stockView() : listView()}</main>`;
  root.querySelector('#h').onclick = () => { stop(); onHome(); };
  const pb = root.querySelector('#pb'); if (pb) pb.onclick = () => { state.open = ''; draw(); };
  wireMenus(root, draw);
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.q = ''; state.open = ''; draw(); });
  root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { state.cat = b.dataset.cat; draw(); });
  root.querySelectorAll('[data-fil]').forEach((b) => b.onclick = () => { state.fil = !(state.fil || state.cat); if (!state.fil) state.cat = ''; draw(); });
  root.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => openCard(b.dataset.open));
  const q = root.querySelector('#q');
  if (q) q.oninput = () => { state.q = q.value; const at = q.selectionStart; draw(); const n = root.querySelector('#q'); n.focus(); n.setSelectionRange(at, at); };
}
async function openCard(design) {
  state.open = design; draw(); scrollTo(0, 0);
  if (!state.d.prices || state.hist[design]) return;
  try { state.hist[design] = await rpc('ruh_pl_history', { p_design: design }); if (state.open === design) draw(); } catch { /* history is extra */ }
}
async function load() {
  try { const d = await rpc('ruh_pl_data');
    if (!viewReal()) try { const tp = await rpc('ruh_pl_tphotos'); (d.cards || []).forEach((c) => { const k = String(c.d || '').toUpperCase(); if (tp && tp[k]) c.tph = tp[k]; }); } catch { /* Photo Upload photos are extra */ }
    state.d = d; state.ver = d.ver; state.msg = ''; state.off = false; state.hist = {}; LS.set('ruh.pl', JSON.stringify(d)); }
  catch (e) { state.off = true; state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline'); }
  const q = root.querySelector('#q'); if (q && document.activeElement === q) return;   // never redraw under someone typing; next poll does it
  draw();
}
async function poll() {
  if (document.hidden) return;
  try { const v = await rpc('ruh_pl_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }
export function openPriceList(el, goHome) {
  root = el; onHome = goHome; state.open = ''; state.q = '';
  try { state.d = JSON.parse(LS.get('ruh.pl') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  draw(); load();
  stop(); timer = setInterval(poll, 20000);
}
