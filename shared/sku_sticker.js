// SKU sticker (Ankit 11 Dec 2026 23:07): one small block per design — Ruh logo + design number on top, then one line per colour
// (RUH3354PK, RUH3354GN …, the SKU without the size). Printed on A4 label sheets: A4-24 (NovaJet MPL 24L WR, product 7128001, bought 24 Dec 2026: label 64 × 34 mm, top margin 12.5, side margin 6, pitch 67 × 34; Ankit 12 Dec 14:43: design
// number big and centred on top, up to 4 colours under it, more colours go on the next label), A4-16 (NovaJet MPL 16L: 99 × 34 mm, top 12.5, side 4.5, pitch 102 × 34) or A4-8 (NovaJet MPL 08L: 100 × 72 mm, top 4.5, side 3.5, pitch 103 × 72).
// Ankit 24 Dec 14:00: all three sheets print in the same look as the 24 (design number big and centred, codes under it).
// One Print button prints every block at once. Staff tap the first free label on a half-used sheet; the phone remembers
// the sheet kind and where the last print stopped. Every print is recorded on the server (core.sticker_prints). Opened from a PO (its colours) or from Masters › SKUs (ticked designs).
import { lang } from './words.js';
import { esc } from './core.js';
import { rpc } from './auth.js';

const LOGO = './ruh-logo.png';
const SHEETS = {
  // left = side margin, pw / ph = distance from one label's edge to the next label's same edge (the maker's "pitch"); without them labels touch
  a24: { n: 24, w: 64, h: 34, top: 12.5, left: 6, pw: 67, ph: 34, across: 3, cols: 2, rows: 2, fs: 11, hs: 21, ctr: true },   // NovaJet MPL 24L: 3 across × 8 down; 2 × 2 = 4 colours per label
  a16: { n: 16, w: 99, h: 34, top: 12.5, left: 4.5, pw: 102, ph: 34, across: 2, cols: 3, rows: 2, fs: 11, hs: 21, ctr: true },   // NovaJet MPL 16L: 2 across × 8 down; 3 × 2 = 6 colours per label
  a8: { n: 8, w: 100, h: 72, top: 4.5, left: 3.5, pw: 103, ph: 72, across: 2, cols: 3, rows: 6, fs: 12, hs: 30, ctr: true },   // NovaJet MPL 08L: 2 across × 4 down; 3 × 6 = 18 colours per label
};
const W = {
  en: { title: 'Print sticker', a24: 'A4-24 (64×34)', a16: 'A4-16 (99×34)', a8: 'A4-8 (100×72)', tap: 'Tap the first free label', start: 'Starting at label', more: 'more sheet', print: 'Print', close: 'Close', none: 'No SKU yet', need: 'colour needs a code first', needs: 'colours need a code first', used: 'Used', designs: 'designs', design: 'design', tip: 'In the print window set Scale to 100% (Actual size).', copies: 'Copies of each', labels: 'labels', align: 'Alignment', size: 'Size', reset: 'Reset', calTip: 'Print, then nudge the text onto the labels.' },
  hi: { title: 'स्टिकर प्रिंट करें', a24: 'A4-24 (64×34)', a16: 'A4-16 (99×34)', a8: 'A4-8 (100×72)', tap: 'पहला खाली लेबल छुएँ', start: 'इस लेबल से शुरू', more: 'और शीट', print: 'प्रिंट', close: 'बंद करें', none: 'अभी कोई SKU नहीं', need: 'रंग का कोड पहले चाहिए', needs: 'रंगों का कोड पहले चाहिए', used: 'भरा', designs: 'डिज़ाइन', design: 'डिज़ाइन', tip: 'प्रिंट में स्केल 100% (असली साइज़) रखें।', copies: 'हर एक की कॉपी', labels: 'लेबल', align: 'अलाइनमेंट', size: 'साइज़', reset: 'रीसेट', calTip: 'प्रिंट करें, फिर टेक्स्ट को लेबल पर सरकाएँ।' },
  bn: { title: 'স্টিকার প্রিন্ট', a24: 'A4-24 (64×34)', a16: 'A4-16 (99×34)', a8: 'A4-8 (100×72)', tap: 'প্রথম খালি লেবেল ছুঁন', start: 'এই লেবেল থেকে শুরু', more: 'আরও শিট', print: 'প্রিন্ট', close: 'বন্ধ করুন', none: 'এখনও কোনো SKU নেই', need: 'রঙের কোড আগে দরকার', needs: 'রঙের কোড আগে দরকার', used: 'ভরা', designs: 'ডিজাইন', design: 'ডিজাইন', tip: 'প্রিন্টে স্কেল 100% (আসল সাইজ) রাখুন।', copies: 'প্রতিটির কপি', labels: 'লেবেল', align: 'অ্যালাইনমেন্ট', size: 'সাইজ', reset: 'রিসেট', calTip: 'প্রিন্ট করুন, তারপর টেক্সট লেবেলে সরান।' },
};
const w = (k) => (W[lang()] || W.en)[k] || W.en[k];
const LS = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* private mode */ } } };
const MAXC = 99;
const KIND = 'ruh.stk.sheet', NEXT = (k) => `ruh.stk.${k}.next`;
// Alignment nudge (Ankit 17 Dec 2026): printers shift/scale a page a few mm, so a label sheet drifts off the die-cut. Kept per sheet kind,
// per device (the staff print one test sheet, nudge once, it is remembered). dx/dy = move in mm, s = overall size %.
const CAL = (k) => `ruh.stk.cal.${k}`;
const DEFCAL = { dx: 0, dy: 0, s: 100 };
const clampN = (v, lo, hi, d = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.min(Math.max(n, lo), hi) : d; };
const r2 = (n) => Math.round(n * 100) / 100;
const getCal = (k) => { try { const v = JSON.parse(LS.get(CAL(k), '') || LS.get(CAL('a24'), '') || '{}');   // no setting for this sheet yet: start from the 24-sheet's (same printer, same drift)
  return { dx: clampN(v.dx, -10, 10), dy: clampN(v.dy, -10, 10), s: clampN(v.s, 90, 110, 100) }; } catch { return { ...DEFCAL }; } };
const setCal = (k, c) => LS.set(CAL(k), JSON.stringify(c));

/** the SKU without its size: RUH3354PK_M → RUH3354PK */
export const baseCode = (sku) => String(sku || '').trim().toUpperCase().split('_')[0];
/** blocks from public.ruh_po_skus rows ([{design, colour, code, skus:[{sku,size}]}]) → [{d, codes}], plus how many colours have no code */
export function blocksFromPoSkus(rows) {
  const by = new Map(); let need = 0;
  (rows || []).forEach((x) => { const d = String(x.design || '').trim(); if (!d) return;
    const c = (x.skus || []).length ? baseCode(x.skus[0].sku) : ''; if (!c) { need += 1; return; }
    if (!by.has(d)) by.set(d, new Set()); by.get(d).add(c); });
  return { blocks: [...by].map(([d, s]) => ({ d, codes: [...s].sort() })), need };
}
/** one label per design (× copies, Ankit 11 Dec 23:36: copies of one design sit together); a design with more colours than fit
 *  carries on to the next label (design number repeated) */
export function toLabels(blocks, kind, copies = 1) {
  const per = SHEETS[kind].cols * SHEETS[kind].rows, out = [], n = Math.min(Math.max(1, Math.floor(Number(copies) || 1)), MAXC);
  (blocks || []).forEach((b) => { const cs = b.codes || [], one = [];
    for (let i = 0; i < cs.length; i += per) one.push({ d: b.d, codes: cs.slice(i, i + per) });
    for (let k = 0; k < n; k++) out.push(...one); });
  return out;
}
/** where each label lands: [{page, slot}] — slots 0-based, row by row (1 2 / 3 4 …), first page starts at `start` (1-based) */
export function place(count, kind, start) {
  const n = SHEETS[kind].n, out = []; let page = 0, slot = Math.min(Math.max(1, Number(start) || 1), n) - 1;
  for (let i = 0; i < count; i++) { if (slot >= n) { page += 1; slot = 0; } out.push({ page, slot }); slot += 1; }
  return out;
}
const labelHtml = (l, s, pos) => {
  const ac = s.across || 2, col = pos.slot % ac, row = Math.floor(pos.slot / ac);
  const x = r2((s.left || 0) + col * (s.pw || s.w)), y = r2(s.top + row * (s.ph || s.h));
  if (s.ctr) return `<div class="stk stk-ctr" style="left:${x}mm;top:${y}mm;width:${s.w}mm;height:${s.h}mm">
    <img src="${LOGO}" alt="Ruh"><div class="stk-d" style="font-size:${s.hs}pt">${esc(l.d)}</div>
    <div class="stk-c" style="font-size:${s.fs}pt">${l.codes.map((c, i) => `${i && i % s.cols === 0 ? '<i></i>' : ''}<span>${esc(c)}</span>`).join('')}</div></div>`;   // every row of codes sits in the middle
  return `<div class="stk" style="left:${x}mm;top:${y}mm;width:${s.w}mm;height:${s.h}mm">
    <div class="stk-h" style="font-size:${s.hs}pt"><img src="${LOGO}" alt="Ruh" style="height:${s.hs * 0.42}mm"><b>${esc(l.d)}</b></div>
    <div class="stk-c" style="grid-template-columns:repeat(${s.cols},1fr);font-size:${s.fs}pt">${l.codes.map((c) => `<span>${esc(c)}</span>`).join('')}</div></div>`;
};
/** the printable A4 pages (also used by the tests) */
export function pagesHtml(labels, kind, start, cal) {
  const s = SHEETS[kind], pos = place(labels.length, kind, start), pages = [];
  labels.forEach((l, i) => { const p = pos[i].page; (pages[p] = pages[p] || []).push(labelHtml(l, s, pos[i])); });
  const c = cal || DEFCAL, tf = `transform:translate(${c.dx || 0}mm,${c.dy || 0}mm) scale(${(c.s || 100) / 100});transform-origin:0 0`;
  return pages.map((p) => `<div class="stk-page"><div class="stk-cal" style="${tf}">${p.join('')}</div></div>`).join('');
}

const CSS = `.stk-ov{position:fixed;inset:0;z-index:9998;background:rgba(20,10,10,.45);display:flex;align-items:flex-end;justify-content:center}
.stk-box{background:#fff;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px;display:grid;gap:12px}
@media(min-width:700px){.stk-ov{align-items:center}.stk-box{border-radius:16px}}
.stk-hd{display:flex;align-items:center;gap:8px}.stk-hd b{flex:1;font-size:17px;color:var(--maroon,#0F3B33)}.stk-hd button{min-width:44px;min-height:44px}
.stk-kind{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.stk-kind button{min-height:48px;font-size:14px;padding:0 4px}.stk-kind button.on{border:2px solid var(--maroon,#0F3B33);color:var(--maroon,#0F3B33);font-weight:700}
.stk-mini{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--ivory,#F6F2E8);padding:6px;border-radius:10px}
.stk-mini button{border:1px solid var(--edge,#DCD9CA);border-radius:4px;background:#fff;font-size:13px;padding:0;min-height:34px;color:var(--mute,#56645F)}
.stk-mini.a8 button{min-height:64px}.stk-mini.a24{grid-template-columns:1fr 1fr 1fr}.stk-mini.a24 button{min-height:30px}.stk-mini button.u{background:repeating-linear-gradient(45deg,var(--tint,#F1EDE2) 0 4px,var(--tint,#F1EDE2) 4px 8px)}
.stk-mini button.s{border:2px solid var(--maroon,#0F3B33);color:var(--maroon,#0F3B33);font-weight:700}
.stk-note{font-size:13px;color:var(--mute,#56645F)}.stk-warn{font-size:13px;color:var(--amber,#9A4D08);background:var(--amber-soft,#FBE8D3);border-radius:10px;padding:8px 10px}
.stk-go{min-height:52px;font-size:17px}
.stk-cp{display:flex;align-items:center;gap:8px;font-size:15px}.stk-cp span{flex:1}.stk-cp button{min-width:48px;min-height:48px;font-size:22px;padding:0}.stk-cp input{width:64px;min-height:48px;text-align:center;font-size:18px}.stk-cp small{color:var(--mute,#56645F);min-width:70px}
.rh-stkprint{display:none}
@media print{@page{size:A4;margin:0}body.stickering>*:not(.rh-stkprint){display:none !important}body.stickering{margin:0 !important;background:#fff !important}
body.stickering .rh-stkprint{display:block}
.stk-page{position:relative;width:210mm;height:297mm;overflow:hidden;page-break-after:always;break-after:page}.stk-page:last-child{page-break-after:auto;break-after:auto}
.stk-cal{position:absolute;left:0;top:0;width:210mm;height:297mm}
.stk{position:absolute;box-sizing:border-box;padding:3mm 5mm;color:#111;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
.stk-h{display:flex;align-items:center;justify-content:space-between;border-bottom:0.2mm solid var(--mute,#56645F);padding-bottom:0.8mm;margin-bottom:1mm}
.stk-h b{font-weight:400}
.stk-ctr{padding:4mm 2.5mm 2.5mm;text-align:center;display:flex;flex-direction:column;justify-content:center}.stk-ctr img{position:absolute;left:3mm;top:3mm;height:5.5mm}
.stk-d{font-weight:700;line-height:1.1;letter-spacing:0.2mm;white-space:nowrap}
.stk-ctr .stk-c{display:flex;flex-wrap:wrap;justify-content:center;column-gap:3mm;row-gap:0.8mm;margin-top:2mm;white-space:nowrap}.stk-ctr .stk-c i{flex-basis:100%;height:0}.stk-c{display:grid;column-gap:3mm;row-gap:0.6mm;line-height:1.25;letter-spacing:0.1mm}}
.stk-cal-ui>summary{list-style:none;cursor:pointer;min-height:40px;display:flex;align-items:center;gap:6px;color:var(--maroon,#0F3B33);font-weight:600;font-size:14px}
.stk-cal-ui>summary::-webkit-details-marker{display:none}
.stk-nudge{display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:44px 44px;justify-content:center;gap:4px;margin:6px 0}
.stk-nudge button{min-height:44px;border:1px solid var(--edge,#DCD9CA);border-radius:8px;background:#fff;font-size:18px;padding:0}
.stk-nudge .up{grid-column:2;grid-row:1}.stk-nudge .lf{grid-column:1;grid-row:2}.stk-nudge .dn{grid-column:2;grid-row:2}.stk-nudge .rt{grid-column:3;grid-row:2}`;
function css() { if (document.getElementById('stk-css')) return; const s = document.createElement('style'); s.id = 'stk-css'; s.textContent = CSS; document.head.appendChild(s); }

/** open the print sheet. blocks = [{d, codes}]; need = how many colours still have no code (shown, never guessed) */
export function openSkuSticker(blocks, need = 0, meta = {}) {
  if (typeof document === 'undefined') return;
  css();
  const Z = { kind: SHEETS[LS.get(KIND, 'a24')] ? LS.get(KIND, 'a24') : 'a24', start: 0, copies: 1, blocks: (blocks || []).filter((b) => (b.codes || []).length) };
  const el = document.createElement('div'); el.className = 'stk-ov'; el.setAttribute('role', 'dialog');
  const nextOf = (k) => Math.min(Math.max(1, Number(LS.get(NEXT(k), 1)) || 1), SHEETS[k].n);
  Z.start = nextOf(Z.kind); Z.cal = getCal(Z.kind); Z.calOpen = false;
  const draw = () => {
    const s = SHEETS[Z.kind], labels = toLabels(Z.blocks, Z.kind, Z.copies), pos = place(labels.length, Z.kind, Z.start), extra = pos.length ? pos[pos.length - 1].page : 0;
    const onFirst = new Map(pos.map((p, i) => [p, i]).filter(([p]) => p.page === 0).map(([p, i]) => [p.slot, labels[i].d]));
    const nD = Z.blocks.length;
    el.innerHTML = `<div class="stk-box"><div class="stk-hd"><b>${esc(w('title'))}${nD ? ` · ${nD} ${esc(w(nD === 1 ? 'design' : 'designs'))}` : ''}</b><button type="button" data-sx aria-label="${esc(w('close'))}">✕</button></div>
      ${need ? `<div class="stk-warn">${need} ${esc(w(need === 1 ? 'need' : 'needs'))}</div>` : ''}
      ${!labels.length ? `<p class="stk-note">${esc(w('none'))}</p>` : `<div class="stk-kind">${['a24', 'a16', 'a8'].map((k) => `<button type="button" data-sk="${k}" class="${Z.kind === k ? 'on' : ''}">${esc(w(k))}</button>`).join('')}</div>
      <div class="stk-cp"><span>${esc(w('copies'))}</span><button type="button" data-sc="-1" aria-label="-">−</button><input data-scn inputmode="numeric" value="${Z.copies}" aria-label="${esc(w('copies'))}"><button type="button" data-sc="1" aria-label="+">+</button><small>= ${labels.length} ${esc(w('labels'))}</small></div>
      <div class="stk-note">${esc(w('tap'))} · ${esc(w('start'))} <b>${Z.start}</b>${extra ? ` · +${extra} ${esc(w('more'))}` : ''}</div>
      <div class="stk-mini ${Z.kind}">${Array.from({ length: s.n }, (_, i) => `<button type="button" data-ss="${i + 1}" class="${i + 1 < Z.start ? 'u' : onFirst.has(i) ? 's' : ''}">${i + 1 < Z.start ? esc(w('used')) : onFirst.has(i) ? esc(onFirst.get(i)) : i + 1}</button>`).join('')}</div>
      <details class="stk-cal-ui"${Z.calOpen ? ' open' : ''}><summary>${esc(w('align'))} <span style="font-weight:400;color:var(--mute,#56645F)">X ${Z.cal.dx} · Y ${Z.cal.dy} mm · ${Z.cal.s}%</span></summary>
      <div class="stk-nudge"><button type="button" class="up" data-cn="dy:-0.5" aria-label="up">↑</button><button type="button" class="lf" data-cn="dx:-0.5" aria-label="left">←</button><button type="button" class="dn" data-cn="dy:0.5" aria-label="down">↓</button><button type="button" class="rt" data-cn="dx:0.5" aria-label="right">→</button></div>
      <div class="stk-cp"><span>${esc(w('size'))}</span><button type="button" data-cn="s:-0.2" aria-label="smaller">−</button><input value="${Z.cal.s}%" readonly aria-label="${esc(w('size'))}"><button type="button" data-cn="s:0.2" aria-label="bigger">+</button><button type="button" data-creset style="min-width:auto;min-height:48px;padding:0 12px">${esc(w('reset'))}</button></div>
      <div class="stk-note">${esc(w('calTip'))}</div></details>
      <div class="stk-note">${esc(w('tip'))}</div>
      <button type="button" class="btn-main stk-go" data-sp>🖨 ${esc(w('print'))}</button>`}</div>`;
  };
  const close = () => { el.remove(); };
  el.onclick = (e) => {
    if (e.target === el) return close();
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-sx')) return close();
    if (b.dataset.sk) { Z.kind = b.dataset.sk; LS.set(KIND, Z.kind); Z.start = nextOf(Z.kind); Z.cal = getCal(Z.kind); return draw(); }
    if (b.dataset.ss) { Z.start = Number(b.dataset.ss); return draw(); }
    if (b.dataset.sc) { Z.copies = Math.min(Math.max(1, Z.copies + Number(b.dataset.sc)), MAXC); return draw(); }
    if (b.dataset.cn) { const [f, d] = b.dataset.cn.split(':'); Z.cal[f] = f === 's' ? clampN(Z.cal.s + Number(d), 90, 110, 100) : clampN(Z.cal[f] + Number(d), -10, 10); Z.cal[f] = r2(Z.cal[f]); setCal(Z.kind, Z.cal); return draw(); }
    if (b.hasAttribute('data-creset')) { Z.cal = { ...DEFCAL }; setCal(Z.kind, Z.cal); return draw(); }
    if (b.hasAttribute('data-sp')) return print();
  };
  const print = async () => {
    const labels = toLabels(Z.blocks, Z.kind, Z.copies); if (!labels.length) return;
    document.querySelectorAll('.rh-stkprint').forEach((x) => x.remove());
    const pr = document.createElement('div'); pr.className = 'rh-stkprint'; pr.innerHTML = pagesHtml(labels, Z.kind, Z.start, Z.cal); document.body.appendChild(pr);
    const pos = place(labels.length, Z.kind, Z.start), last = pos[pos.length - 1], nx = last.slot + 2 > SHEETS[Z.kind].n ? 1 : last.slot + 2;
    LS.set(NEXT(Z.kind), nx); LS.set(KIND, Z.kind);
    // every print is recorded (Ankit 11 Dec 23:27): who, when, from where, which PO, sheet, first label, labels, designs + codes — never blocks the print
    rpc('ruh_sticker_printed', { p: { source: meta.source || '', po: meta.po || '', sheet: Z.kind, start: Z.start, labels: labels.length, designs: Z.blocks.map((b) => ({ d: b.d, codes: b.codes, copies: Z.copies })) } }).catch(() => {});
    const img = pr.querySelector('img'); if (img && !img.complete) await new Promise((res) => { img.onload = img.onerror = res; setTimeout(res, 1500); });
    document.body.classList.add('stickering');
    const done = () => { document.body.classList.remove('stickering'); pr.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    close(); window.print();
  };
  el.addEventListener('toggle', (e) => { const t = e.target; if (t && t.classList && t.classList.contains('stk-cal-ui')) Z.calOpen = !!t.open; }, true);
  el.addEventListener('change', (e) => { if (!e.target.matches('[data-scn]')) return; Z.copies = Math.min(Math.max(1, Math.floor(Number(String(e.target.value).replace(/\D/g, '')) || 1)), MAXC); setTimeout(() => { if (el.isConnected) draw(); }, 0); });   // after the tap that blurred the box, never inside it
  draw(); document.body.appendChild(el);
}
/** open the sticker for one PO (its colours, from public.ruh_po_skus) */
export async function openPoSticker(po, rows) {
  let r = rows; if (!r) { try { r = await rpc('ruh_po_skus', { p_po: po }); } catch { r = []; } }
  const { blocks, need } = blocksFromPoSkus(Array.isArray(r) ? r : []);
  openSkuSticker(blocks, need, { source: 'PO', po });
}
