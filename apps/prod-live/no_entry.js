// Production — fabric given without an entry in Purchase (Ankit, 1 Jan 2027 22:32: "warn first").
// Decision 21 wants Give to take only fabric that has a Challan or Bill entry. Most fabric gives so far had none, so nothing is blocked
// yet: the Give slip marks such a line, and this list (top of the Fabric tab, and a card on Home for managers) shows every fabric give
// whose fabric still has nothing received in Purchase, with a count per day, until the gap is closed. READ ONLY — nothing is saved here.
// The list comes from the server (ruh_prod_no_entry), which works out the fabric's source exactly as "Available" on the Give slip does.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { ENG } from './engine.js';
import { fmtNum, fmtName, fmtDay } from '../../shared/format.js';

const W = {
  en: { title: 'Fabric given without a Purchase entry', of: 'of {a} fabric gives', gives: 'gives', noGrn: 'On a PO, not received', noPo: 'Not on a PO', days: 'Last 7 days', enter: 'Enter the challan',
    all: 'Show all', less: 'Show less', none: 'Every fabric give has an entry in Purchase.', tag: 'No entry in Purchase yet. Enter the challan.', homeT: 'Fabric given without entry',
    homeWhy: 'Enter the challan in Purchase', from: 'from', common: 'common stock', po: 'PO', ask: 'Ask the Purchase team to enter the challan.',
    oth: 'Received under another design or colour', othH: 'The fabric came. Check its name on the PO or job card.', othS: 'Check the name' },
  hi: { title: 'बिना परचेज़ एंट्री दिया कपड़ा', of: '{a} कपड़ा देने में से', gives: 'बार दिया', noGrn: 'PO में है, आया नहीं लिखा', noPo: 'किसी PO में नहीं', days: 'पिछले 7 दिन', enter: 'चालान भरें',
    all: 'सब दिखाएँ', less: 'कम दिखाएँ', none: 'हर दिए कपड़े की परचेज़ में एंट्री है।', tag: 'परचेज़ में एंट्री नहीं है। चालान भरें।', homeT: 'बिना एंट्री दिया कपड़ा',
    homeWhy: 'परचेज़ में चालान भरें', from: 'से', common: 'कॉमन स्टॉक', po: 'PO', ask: 'परचेज़ टीम से चालान भरवाएँ।',
    oth: 'दूसरे डिज़ाइन या रंग के नाम पर आया', othH: 'कपड़ा आया है। PO या जॉब कार्ड में नाम जाँचें।', othS: 'नाम जाँचें' },
  bn: { title: 'পারচেজ এন্ট্রি ছাড়া দেওয়া কাপড়', of: '{a} বার কাপড় দেওয়ার মধ্যে', gives: 'বার দেওয়া', noGrn: 'PO-তে আছে, আসা লেখা নেই', noPo: 'কোনো PO-তে নেই', days: 'গত ৭ দিন', enter: 'চালান লিখুন',
    all: 'সব দেখান', less: 'কম দেখান', none: 'দেওয়া প্রতিটি কাপড়ের পারচেজে এন্ট্রি আছে।', tag: 'পারচেজে এন্ট্রি নেই। চালান লিখুন।', homeT: 'এন্ট্রি ছাড়া দেওয়া কাপড়',
    homeWhy: 'পারচেজে চালান লিখুন', from: 'থেকে', common: 'কমন স্টক', po: 'PO', ask: 'পারচেজ টিমকে চালান লিখতে বলুন।',
    oth: 'অন্য ডিজাইন বা রঙের নামে এসেছে', othH: 'কাপড় এসেছে। PO বা জব কার্ডে নাম দেখে নিন।', othS: 'নাম দেখে নিন' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nk = (v) => ENG.nameKey(v || '');

let N = null, at = 0, busy = false, open = false;
// 2 Jan 2027: fabric received on a PO that was later closed and archived, as "DESIGN|colour|fabric" (common stock "COMMONSTOCK||fabric");
// null until the list has been read. The Give screen's own fabric read leaves closed POs out, so the mark asks here before it warns.
let CL = null;
// 2 Jan 2027 (later): every fabric name that has a receipt in Purchase, whichever design, colour or PO it came on, with the other
// spellings Purchase treats as the same fabric. null until read, or when the server is the older one (then the older check below is used).
let HAS = null, open2 = false;
const aKey = (v) => String(v || '').replace(/[^A-Za-z0-9]/g, '');
const dKey = (v) => aKey(String(v || '').trim().replace(/^RUH\s*/i, '')).toUpperCase();
/** can this person enter a challan? (Purchase access that is not view-only, or the Super Admin) — without it the button would land on a page they cannot use */
const canPurchase = () => { try { const m = JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}, a = (m.apps || {})['Purchase Order']; return m.level === 'Super Admin' || (!!a && a !== 'None' && a !== 'Viewer'); } catch { return false; } };
/** read the list (once a minute at most unless forced) */
export async function loadNoEntry(redraw, force) {
  if (busy || (!force && Date.now() - at < 60e3)) return; busy = true;
  try { const r = await rpc('ruh_prod_no_entry'); N = r && r.ok ? r : (N || { err: true }); if (r && r.ok) { CL = new Set(r.closed || []); HAS = Array.isArray(r.has) ? new Set(r.has) : null; } } catch { N = N || { err: true }; }
  busy = false; at = Date.now(); if (redraw) redraw();
}
/** how many fabric gives have no entry (0 until the list has been read) */
export const noEntryN = () => (N && !N.err ? Number(N.n) || 0 : 0);

/** a fabric on the Give slip: '' = something was received in Purchase, 'nogrn' = on a PO but nothing received, 'nopo' = on no PO.
 *  fab = the answer of ruh_prod_fabric_for (give_cols.js fabOf); null while it is not known. */
export function gapOf(fab, colour, fabric) {
  if (fabric && HAS) return HAS.has(aKey(fabric).toLowerCase()) ? '' : 'never';   // the fabric was never received in Purchase, under any of its names
  if (!fab || fab.ok === false || !fabric) return '';
  const m = (fab.lines || []).filter((l) => nk(l.colour) === nk(colour) && nk(l.fabric) === nk(fabric)).concat((fab.common || []).filter((l) => nk(l.fabric) === nk(fabric)));
  const g = !m.length ? 'nopo' : m.some((l) => Number(l.received) > 0) ? '' : 'nogrn';
  if (!g || !CL) return '';   // not yet known whether a closed PO carried this fabric: no warning until the list has been read
  const f = aKey(fabric).toLowerCase();
  return CL.has(`${dKey(fab.from || fab.design)}|${aKey(colour).toLowerCase()}|${f}`) || CL.has(`COMMONSTOCK||${f}`) ? '' : g;
}
/** the amber line under a fabric row of the Give slip (metres only); '' when the fabric has an entry */
export const gapTag = (fab, colour, fabric, uom) => (/^MTRS?$/i.test(String(uom || '').trim()) && gapOf(fab, colour, fabric)
  ? `<div class="gs-amb" data-noent="${gapOf(fab, colour, fabric)}" style="display:block">⚠ ${esc(L('tag'))}</div>` : '');

/** an existing-lot row of the Give slip: is this stage the first stage of its part, and which fabric / source does it use?
 *  Read from the job-card lines as the server sends them (line_id, job_no, colour_id, part, fabric, fabric_from, route "Dye > Stitch").
 *  r = a slipRows row (colour, part, lots = job numbers). Returns { fabric, from } or null. */
export function neLine(d, r, stage) {
  if (!d || !r || !r.part) return null;
  const ord = {}; (d.stages || []).forEach((s) => { ord[nk(s.stage)] = Number(s.sort) || 0; });
  const col = {}; (d.cols || []).forEach((c) => { col[c.colour_id] = c.colour; });
  const l = (d.lines || []).find((x) => (r.lots || []).includes(x.job_no) && nk(x.part) === nk(r.part) && nk(col[x.colour_id]) === nk(r.colour));
  if (!l) return null;
  const rt = (Array.isArray(l.route) ? l.route : String(l.route || '').split(/\s*[>,]\s*/)).filter(Boolean).sort((a, b) => (ord[nk(a)] ?? 999) - (ord[nk(b)] ?? 999));
  return rt.length && nk(rt[0]) === nk(stage) ? { fabric: l.fabric || l.part, from: l.fabric_from || '' } : null;
}
/** the mark for an existing-lot row: only metres, only at the part's first stage. fabOf = give_cols.js fabOf (asks the server once a minute per design) */
export function gapTagRow(d, design, r, stage, fabOf, redraw) {
  if (!/^MTRS?$/i.test(String(r.uom || '').trim())) return '';
  const ne = neLine(d, r, stage); if (!ne) return '';
  return gapTag(fabOf(ne.from || design, redraw), r.colour, ne.fabric, r.uom);
}

/** the card on top of the Fabric tab. q = the search text of the tab (design, colour or fabric) */
export function noEntryHtml(q) {
  if (!N || N.err) return '';
  const qq = String(q || '').trim().toLowerCase(), hit = (r) => !qq || [r.design, r.colour, r.fabric, r.slip, r.pos].join(' ').toLowerCase().includes(qq);
  const row = (r, o) => `<div class="line" data-ner="${esc(r.id)}"><span style="min-width:0"><b>${esc(String(r.design).replace(/^ruh\s*/i, ''))}</b> · ${esc(fmtName(r.colour))} · ${esc(fmtName(r.fabric))}<br>
      <small class="muted">${fmtDay(r.date)}${r.slip ? ' · ' + esc(r.slip) : ''}${r.from ? ` · ${L('from')} ${esc(r.from === 'COMMON' ? L('common') : r.from)}` : ''}${r.pos ? ` · ${L('po')} ${esc(r.pos)}` : ''}</small></span>
    <span class="num" style="text-align:right;white-space:nowrap"><b>${fmtNum(r.qty)}</b> <small>mtr</small><br><small class="${o ? 'muted' : r.why === 'nopo' ? 'red' : 'amber'}" style="font-weight:600">${esc(L(o ? 'othS' : r.why === 'nopo' ? 'noPo' : 'noGrn'))}</small></span></div>`;
  // received in Purchase, but under another design or colour: a name check, shown apart and folded (never counted as "no entry")
  const oth = (N.others || []).filter(hit), othHtml = N.other ? `<div data-neoth="${N.other}" style="display:grid;gap:6px;border-top:1px solid var(--edge-soft);padding-top:8px">
      <button class="chip" data-neo2 style="justify-self:start">${esc(L('oth'))} · ${fmtNum(N.other)} ${open2 ? '▴' : '▾'}</button>
      ${open2 ? `<small class="muted">${esc(L('othH'))}</small>${oth.map((r) => row(r, true)).join('')}` : ''}</div>` : '';
  if (!N.n) return `<div class="card" data-noentry="0" style="display:grid;gap:4px"><b>${esc(L('title'))}</b><span class="muted">✓ ${esc(L('none'))}</span>${othHtml}</div>`;
  const list = (N.list || []).filter(hit), show = open ? list : list.slice(0, 5), days = (N.days || []).slice(-7);
  return `<div class="card" data-noentry="${N.n}" style="display:grid;gap:8px">
    <b>${esc(L('title'))}</b>
    <div class="kpi"><b class="big-num" data-nen>${fmtNum(N.n)}</b> <span class="label">${esc(L('gives'))} · ${fmtNum(N.mtr)} mtr · ${esc(L('of').replace('{a}', fmtNum(N.all)))}</span></div>
    <div class="chips"><span class="st amber">${esc(L('noGrn'))} · ${fmtNum(N.noGrn)}</span><span class="st red">${esc(L('noPo'))} · ${fmtNum(N.noPo)}</span></div>
    <div data-nedays><span class="label">${esc(L('days'))}</span><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:4px">${days.map((d) => `<span style="text-align:center;border:1px solid var(--edge-soft);border-radius:8px;padding:4px 0;min-width:0">
      <small class="muted" style="display:block;font-size:10.5px">${fmtDay(d.d)}</small><b class="${d.n ? 'amber' : ''}">${d.all ? `${fmtNum(d.n)}/${fmtNum(d.all)}` : '–'}</b></span>`).join('')}</div></div>
    ${canPurchase() ? `<button class="btn-main big" data-nego>${esc(L('enter'))}</button>` : `<span class="muted" data-neask>${esc(L('ask'))}</span>`}
    ${show.map((r) => row(r)).join('')}
    ${list.length > 5 ? `<button class="chip" data-neall style="justify-self:start">${esc(L(open ? 'less' : 'all'))} (${fmtNum(list.length)})</button>` : ''}${othHtml}</div>`;
}
export function bindNoEntry(root, redraw) {
  const a = root.querySelector('[data-neall]'); if (a) a.onclick = () => { open = !open; redraw(); };
  const o2 = root.querySelector('[data-neo2]'); if (o2) o2.onclick = () => { open2 = !open2; redraw(); };
  const g = root.querySelector('[data-nego]'); if (g) g.onclick = () => { location.assign('/purchase/home/receive'); };   // Purchase › Receive goods (its own link, 27 Dec 2026)
}
/** the Home card's words */
export const noEntryHome = () => ({ title: L('homeT'), why: L('homeWhy') });
