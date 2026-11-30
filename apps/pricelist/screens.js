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
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum, fmtQty, fmtName } from '../../shared/format.js';

const W = {
  en: { title: 'Price List', list: 'Price list', stock: 'Stock', search: 'Search design no., name, category', all: 'All', home: 'Home', back: 'Back',
    loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Price List. Ask Ankit.', none: 'Nothing here.',
    noPrice: 'Price not set', price: 'Price', prev: 'Before', orig: 'First price', since: 'since', hist: 'Price history', pcs: 'pcs',
    noStock: 'No stock in the latest file', found: 'Found in other lists (archived)', archived: 'Archived', fabric: 'Fabric', notes: 'Notes',
    asOn: 'Stock as on', designs: 'designs', more: 'more – type to search', total: 'Total', colour: 'Colour', photo: 'Open photo' },
  hi: { title: 'प्राइस लिस्ट', list: 'प्राइस लिस्ट', stock: 'स्टॉक', search: 'डिज़ाइन नंबर, नाम, कैटेगरी खोजें', all: 'सब', home: 'होम', back: 'वापस',
    loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास प्राइस लिस्ट नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।',
    noPrice: 'दाम नहीं लिखा', price: 'दाम', prev: 'पहले', orig: 'पहला दाम', since: 'से', hist: 'दाम का इतिहास', pcs: 'पीस',
    noStock: 'नई फ़ाइल में स्टॉक नहीं', found: 'दूसरी लिस्ट में मिला (पुराना)', archived: 'पुराना', fabric: 'कपड़ा', notes: 'नोट',
    asOn: 'स्टॉक की तारीख', designs: 'डिज़ाइन', more: 'और – खोजने के लिए लिखें', total: 'कुल', colour: 'रंग', photo: 'फ़ोटो खोलें' },
  bn: { title: 'প্রাইস লিস্ট', list: 'প্রাইস লিস্ট', stock: 'স্টক', search: 'ডিজাইন নম্বর, নাম, ক্যাটাগরি খুঁজুন', all: 'সব', home: 'হোম', back: 'ফিরে যান',
    loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার প্রাইস লিস্ট নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।',
    noPrice: 'দাম লেখা নেই', price: 'দাম', prev: 'আগে', orig: 'প্রথম দাম', since: 'থেকে', hist: 'দামের ইতিহাস', pcs: 'পিস',
    noStock: 'নতুন ফাইলে স্টক নেই', found: 'অন্য লিস্টে পাওয়া গেছে (পুরনো)', archived: 'পুরনো', fabric: 'কাপড়', notes: 'নোট',
    asOn: 'স্টকের তারিখ', designs: 'ডিজাইন', more: 'আরও – খুঁজতে লিখুন', total: 'মোট', colour: 'রং', photo: 'ছবি খুলুন' },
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

let state = { d: null, ver: '', q: '', cat: '', tab: 'list', open: '', hist: {}, msg: '' }, timer = null, root = null, onHome = null;

function priceLine(c) {
  if (!state.d.prices) return '';
  return c.cur != null ? `<b style="font-size:16px">${rs(c.cur)}</b>${c.prev != null ? ` <s class="label">${rs(c.prev)}</s>` : ''}` : `<span class="label">${L('noPrice')}</span>`;
}
function cardTile(c) {
  return `<button class="card pl" data-open="${esc(c.d)}" style="text-align:left;padding:8px;display:grid;gap:4px">
    ${c.photo || c.tph ? `<img loading="lazy" src="${cardPic(c)}" alt="" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px;background:#f3eee6">`
      : `<div style="width:100%;aspect-ratio:3/4;border-radius:8px;background:#f3eee6;display:grid;place-items:center"><img src="./ruh-logo.png" alt="" style="height:36px;opacity:.35"></div>`}
    <b style="font-size:16px">${esc(c.d)}</b>${c.name ? `<span>${esc(c.name)}</span>` : ''}${priceLine(c)}
    ${c.arch ? `<span class="label">${L('archived')}</span>` : ''}</button>`;
}
function listView() {
  const d = state.d, cats = categories(d), { live, old } = findCards(d, state.q, state.cat);
  return `<input id="q" placeholder="${L('search')}" value="${esc(state.q)}" style="width:100%">
    ${cats.length ? `<div class="langs scroll-x" style="justify-content:flex-start"><button class="chip ${state.cat ? '' : 'on'}" data-cat="">${L('all')}</button>
      ${cats.map((c) => `<button class="chip ${state.cat === c.name ? 'on' : ''}" data-cat="${esc(c.name)}">${esc(c.name)} ${c.count}</button>`).join('')}</div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">${live.slice(0, SHOW).map(cardTile).join('') || `<p>${L('none')}</p>`}</div>
    ${live.length > SHOW ? `<p class="label">+${live.length - SHOW} ${L('more')}</p>` : ''}
    ${old.length ? `<h3>${L('found')}</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">${old.slice(0, 20).map(cardTile).join('')}</div>` : ''}`;
}
function stockTable(s) {
  if (!s.colours.length) return `<p class="label">${L('noStock')}</p>`;
  return s.colours.map((c) => `<div class="card" style="padding:8px"><b>${L('colour')} ${esc(c.c)}</b> · ${c.total} ${L('pcs')}
    <div class="langs" style="justify-content:flex-start;flex-wrap:wrap;margin-top:6px">${c.sizes.map(([sz, q]) =>
      `<span class="chip" style="min-width:56px;text-align:center">${esc(sz)}<br><b style="font-size:16px">${q}</b></span>`).join('')}</div></div>`).join('');
}
function stockView() {
  const d = state.d, q = state.q.trim().toUpperCase(), list = stockDesigns(d).filter((x) => !q || x.d.toUpperCase().includes(q));
  const byD = {}; (d.cards || []).forEach((c) => { byD[c.d] = c; });
  return `${d.upload ? `<div class="label">${L('asOn')} ${dmy(d.upload.asOn)} · ${list.length} ${L('designs')}</div>` : ''}
    <input id="q" placeholder="${L('search')}" value="${esc(state.q)}" style="width:100%">
    ${list.slice(0, SHOW).map((x) => `<button class="card" data-open="${esc(x.d)}" style="text-align:left;display:flex;gap:10px;align-items:center;padding:8px">
      ${byD[x.d] && (byD[x.d].photo || byD[x.d].tph) ? `<img loading="lazy" src="${cardPic(byD[x.d], 120)}" alt="" style="width:48px;height:64px;object-fit:cover;border-radius:6px">` : ''}
      <b style="font-size:16px;flex:1">${esc(x.d)}</b><b style="font-size:16px">${x.total}</b> <span class="label">${L('pcs')}</span></button>`).join('') || `<p>${L('none')}</p>`}
    ${list.length > SHOW ? `<p class="label">+${list.length - SHOW} ${L('more')}</p>` : ''}`;
}
function detailView() {
  const d = state.d, c = (d.cards || []).find((x) => x.d === state.open) || { d: state.open }, s = stockOf(d, state.open), h = state.hist[state.open];
  return `<div class="card" style="display:grid;gap:8px">
    ${c.photo || c.tph ? `<a href="${cardPic(c, 1600)}" target="_blank" rel="noopener"><img src="${cardPic(c, 800)}" alt="" style="width:100%;max-height:70vh;object-fit:contain;border-radius:8px"></a>` : ''}
    <h2 style="margin:0">${esc(c.d)}${c.arch ? ` <span class="label">${L('archived')}</span>` : ''}</h2>
    ${c.name ? `<div style="font-size:16px">${esc(c.name)}</div>` : ''}${c.cat ? `<div class="label">${esc(c.cat)}</div>` : ''}
    ${c.fab ? `<div>${L('fabric')}: ${esc(c.fab)}</div>` : ''}${c.notes ? `<div>${L('notes')}: ${esc(c.notes)}</div>` : ''}
    ${d.prices ? `<div>${priceLine(c)}${c.pdate ? ` <span class="label">${L('since')} ${dmy(c.pdate)}</span>` : ''}</div>
      ${c.orig != null && c.orig !== c.cur ? `<div class="label">${L('orig')} ${rs(c.orig)}</div>` : ''}` : ''}</div>
    ${d.stock ? `<h3>${L('stock')} · ${s.total} ${L('pcs')}</h3>${stockTable(s)}` : ''}
    ${d.prices && h && h.length > 1 ? `<h3>${L('hist')}</h3><div class="card">${h.map((x) =>
      `<div>${dmy(String(x.at).slice(0, 10))} · ${x.old != null ? rs(x.old) + ' → ' : ''}<b>${rs(x.new)}</b>${x.by ? ` <span class="label">${esc(fmtName(x.by))}</span>` : ''}</div>`).join('')}</div>` : ''}`;
}
function draw() {
  const d = state.d;
  setTitle('Price List', state.open ? 'Design' : state.tab === 'stock' ? 'Stock' : '');
  const me = (() => { try { return (JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).name || ''; } catch { return ''; } })();
  const head = topBar({ title: L('title'), me, live: !state.off, homeId: 'h' });
  if (!d) { root.innerHTML = `${head}<main class="card" style="margin:16px">${esc(state.msg || L('loading'))}</main>`; root.querySelector('#h').onclick = () => { stop(); onHome(); }; wireMenus(root, draw); return; }
  const tabs = [['list', L('list')]].concat(d.stock ? [['stock', L('stock')]] : []);
  root.innerHTML = `${head}
    <main style="padding:12px;max-width:900px;margin:0 auto;display:grid;gap:var(--gap)">
      ${state.open ? `<div class="bar"><button id="pb">← ${L('back')}</button></div>` : ''}
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.open ? detailView() : `<div class="langs" style="justify-content:flex-start">${tabs.map(([k, n]) => `<button class="chip ${state.tab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>
        ${state.tab === 'stock' && d.stock ? stockView() : listView()}`}</main>`;
  root.querySelector('#h').onclick = () => { stop(); onHome(); };
  const pb = root.querySelector('#pb'); if (pb) pb.onclick = () => { state.open = ''; draw(); };
  wireMenus(root, draw);
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.q = ''; draw(); });
  root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { state.cat = b.dataset.cat; draw(); });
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
