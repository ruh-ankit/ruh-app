// PO design history — the screens (Ankit 19 Dec, mock approved): under the design number two tabs, New PO | History.
// History lists every earlier PO of the design; tap one → its ordered lines, its receives (date, qty, rate, challan,
// receipt no., who) and a short Order-vs-Receive analysis, with "Copy as new". On the New PO tab the earlier colours
// show as chips (tap to reuse → same colour name → same SKU) and a colour that is new for the design asks once.
// Read-only: nothing here saves. Data = public.ruh_po_design_hist (one call per design, kept for this session).
import { colourChipStyle } from '../../shared/colour_dot.js';
import { rpc } from '../../shared/auth.js';
import { pick, lang } from '../../shared/words.js';
import { fmtQty, fmtMoney, fmtDate, fmtName, unitText } from '../../shared/format.js';
import { prevColours, isNewColour, usualSupplier, summary, analyse, recsOf } from './design_hist_calc.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const K = (s) => String(s ?? '').toUpperCase().replace(/^RUH[\s\-_]*(?=\d)/, '').replace(/[^A-Z0-9]/g, '');
const W = {
  en: { tNew: 'New PO', tHist: 'History', loading: 'Loading…', none: 'No past orders for this design.', prev: 'Ordered before – tap to reuse', added: 'added',
    usual: 'Usual supplier', use: 'Use', back: 'Back to list', copy: '⧉ Copy as new', ordered: 'Ordered', received: 'Received', analysis: 'Order vs receive',
    full: 'Fully received', part: 'Part received', short: 'Closed short', noneGot: 'Nothing received yet', closed: 'Closed',
    of: 'of', pending: 'still to come', shortQ: 'closed short', excess: 'extra received', ontime: 'On time', early: 'days early', late: 'Late by', daysW: 'days',
    overdue: 'Not received – overdue by', nodue: 'No due date on this order', lastOn: 'last receive', rateSame: 'Received price same as ordered',
    rateDiff: 'Price changed', rateNo: 'Received price not entered', ordVal: 'Ordered value', recVal: 'Received value', due: 'Due', by: 'by',
    challan: 'Challan', noRec: 'No receive yet', shortClose: 'Short close', cancel: 'Cancelled', lot: 'Lot', newCol: 'is new for this design.',
    newAsk: 'Ordered before:', keep: 'Keep', sameCode: 'Same colour code as', replaceAsk: 'This will replace what is typed for this design. Go on?', open: 'Open', pos: 'orders', po1: 'order' },
  hi: { tNew: 'नया PO', tHist: 'पुराने ऑर्डर', loading: 'खुल रहा है…', none: 'इस डिज़ाइन का कोई पुराना ऑर्डर नहीं।', prev: 'पहले मँगाए रंग – दबाकर चुनें', added: 'जुड़ गया',
    usual: 'हमेशा का सप्लायर', use: 'यही लें', back: 'सूची पर वापस', copy: '⧉ नया बनाओ (कॉपी)', ordered: 'ऑर्डर', received: 'माल आया', analysis: 'ऑर्डर और आवक',
    full: 'पूरा माल आ गया', part: 'कुछ माल आया', short: 'कम पर बंद', noneGot: 'अभी माल नहीं आया', closed: 'बंद',
    of: 'में से', pending: 'आना बाकी', shortQ: 'कम पर बंद', excess: 'ज़्यादा आया', ontime: 'समय पर', early: 'दिन पहले', late: 'देर', daysW: 'दिन',
    overdue: 'माल नहीं आया – देर', nodue: 'इस ऑर्डर पर आने की तारीख नहीं', lastOn: 'आख़िरी आवक', rateSame: 'आया रेट ऑर्डर जैसा',
    rateDiff: 'रेट बदला', rateNo: 'आया रेट नहीं लिखा', ordVal: 'ऑर्डर की रकम', recVal: 'आए माल की रकम', due: 'आना था', by: 'द्वारा',
    challan: 'चालान', noRec: 'अभी आवक नहीं', shortClose: 'कम पर बंद', cancel: 'रद्द', lot: 'लॉट', newCol: 'इस डिज़ाइन में नया रंग है।',
    newAsk: 'पहले मँगाए:', keep: 'यही रखें', sameCode: 'रंग कोड वही है जो', replaceAsk: 'इस डिज़ाइन में लिखा हुआ बदल जाएगा। आगे बढ़ें?', open: 'चालू', pos: 'ऑर्डर', po1: 'ऑर्डर' },
  bn: { tNew: 'নতুন PO', tHist: 'পুরনো অর্ডার', loading: 'খুলছে…', none: 'এই ডিজাইনের কোনো পুরনো অর্ডার নেই।', prev: 'আগে আনা রং – টিপে নিন', added: 'যোগ হয়েছে',
    usual: 'চেনা সাপ্লায়ার', use: 'এটাই নিন', back: 'তালিকায় ফিরুন', copy: '⧉ নতুন (কপি)', ordered: 'অর্ডার', received: 'মাল এসেছে', analysis: 'অর্ডার ও আসা মাল',
    full: 'পুরো মাল এসেছে', part: 'কিছু মাল এসেছে', short: 'কমে বন্ধ', noneGot: 'এখনও মাল আসেনি', closed: 'বন্ধ',
    of: 'এর মধ্যে', pending: 'আসা বাকি', shortQ: 'কমে বন্ধ', excess: 'বেশি এসেছে', ontime: 'সময়মতো', early: 'দিন আগে', late: 'দেরি', daysW: 'দিন',
    overdue: 'মাল আসেনি – দেরি', nodue: 'এই অর্ডারে আসার তারিখ নেই', lastOn: 'শেষ আসা', rateSame: 'আসা রেট অর্ডারের মতোই',
    rateDiff: 'রেট বদলেছে', rateNo: 'আসা রেট লেখা নেই', ordVal: 'অর্ডারের টাকা', recVal: 'আসা মালের টাকা', due: 'আসার কথা', by: 'দ্বারা',
    challan: 'চালান', noRec: 'এখনও আসেনি', shortClose: 'কমে বন্ধ', cancel: 'বাতিল', lot: 'লট', newCol: 'এই ডিজাইনে নতুন রং।',
    newAsk: 'আগে আনা:', keep: 'এটাই রাখুন', sameCode: 'রং কোড একই, যেমন', replaceAsk: 'এই ডিজাইনে লেখা যা আছে বদলে যাবে। এগোবেন?', open: 'চালু', pos: 'অর্ডার', po1: 'অর্ডার' },
};
const T = pick(W);
export const hw = (k) => T(k);

export const HCSS = `<style>.ph-tabs{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid var(--sand);border-radius:12px;overflow:hidden}
.ph-tabs button{border:0;border-radius:0;min-height:44px;font-weight:600;background:var(--card);color:var(--ink,var(--ink))}.ph-tabs button.on{background:var(--maroon);color:var(--on-brand)}
.ph-n{display:inline-block;min-width:22px;padding:0 6px;margin-left:6px;border-radius:999px;background:var(--gold-soft,var(--edge));color:var(--maroon);font-size:12px;line-height:20px}
.ph-tabs button.on .ph-n{background:var(--card)}.ph-po{display:grid;gap:4px;padding:10px 12px;border:1px solid var(--sand);border-radius:12px;background:var(--card);text-align:left;width:100%;min-height:56px}
.ph-po b{font-size:15px}.ph-st{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:600}.ph-full{background:var(--green-soft);color:var(--green)}
.ph-part{background:var(--gold-tint);color:var(--gold-ink)}.ph-short,.ph-none{background:var(--gold-soft);color:var(--red)}.ph-closed{background:var(--info-soft);color:var(--ink-2)}
.ph-chips{display:flex;flex-wrap:wrap;gap:6px}.ph-box{background:var(--gold-tint);color:var(--gold-ink);border-radius:10px;padding:8px 12px;font-size:13px;display:grid;gap:6px}
.ph-an{background:var(--ivory);border:1px solid var(--sand);border-left:4px solid var(--gold,var(--gold));border-radius:10px;padding:10px 12px;display:grid;gap:4px;font-size:14px}
.ph-tb{width:100%;border-collapse:collapse;font-size:13.5px}.ph-tb td{padding:5px 4px;border-top:1px solid var(--sand);vertical-align:top}.ph-tb td.r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.ph-rc{color:var(--ink-2);font-size:12.5px}.ph-bad{color:var(--red,var(--red-2));font-weight:600}.ph-good{color:var(--green,var(--green));font-weight:600}</style>`;

// ---- data: one read per design, kept for this session ------------------------------------------------------------
const H = {};   // K(design) → { state: 'load' | 'ok' | 'err', pos: […] }
export const histOf = (design) => { const h = H[K(design)]; return h && h.state === 'ok' ? h : null; };
export const histState = (design) => (H[K(design)] || {}).state || '';
/** fetch once; calls done() when it lands (also on error, so a spinner never stays) */
export function ensureHist(design, done) {
  const k = K(design); if (!k || H[k]) return;
  H[k] = { state: 'load', pos: [] };
  rpc('ruh_po_design_hist', { p_design: String(design) })
    .then((x) => { H[k] = x && x.ok ? { state: 'ok', pos: x.pos || [], rates: !!x.rates, vendors: !!x.vendors } : { state: 'err', pos: [] }; })
    .catch(() => { H[k] = { state: 'err', pos: [] }; })
    .then(() => { if (H[k].state === 'err') setTimeout(() => { if (H[k] && H[k].state === 'err') delete H[k]; }, 15000); if (done) done(); });
}
export const dropHist = (design) => { delete H[K(design)]; };   // after a save: the next open reads the new PO too
export const _setHist = (design, x) => { H[K(design)] = { state: 'ok', pos: x.pos || [], rates: x.rates !== false, vendors: x.vendors !== false }; };   // tests

// ---- pieces ------------------------------------------------------------------------------------------------------
const qtyTxt = (q) => Object.keys(q).filter((u) => q[u]).map((u) => fmtQty(q[u], u === '-' ? '' : u.toLowerCase())).join(' + ');
const stTxt = (s) => T(s === 'full' ? 'full' : s === 'part' ? 'part' : s === 'short' ? 'short' : s === 'closed' ? 'closed' : 'noneGot');

/** the two tabs under a design number (ref = design index, or 'L3' for a Single-items line) */
export function tabsHtml(ref, design, tab) {
  if (!K(design)) return '';
  const st = histState(design), h = histOf(design), n = h ? h.pos.length : 0;
  return `<div class="ph-tabs" data-htabs="${esc(ref)}"><button class="${tab === 'hist' ? '' : 'on'}" data-htab="new" data-hr="${esc(ref)}">${T('tNew')}</button>
    <button class="${tab === 'hist' ? 'on' : ''}" data-htab="hist" data-hr="${esc(ref)}">${T('tHist')}<span class="ph-n" data-hcount="${esc(ref)}">${st === 'load' ? '…' : n}</span></button></div>`;
}
/** History tab: the list, or one old PO opened */
export function panelHtml(ref, design, openPo, today) {
  const st = histState(design), h = histOf(design);
  if (st === 'load' || !st) return `<div class="muted" data-hpanel="${esc(ref)}">${T('loading')}</div>`;
  if (!h || !h.pos.length) return `<div class="card muted" data-hpanel="${esc(ref)}" data-hempty="1">${T('none')}</div>`;
  const p = openPo && h.pos.find((x) => x.po === openPo);
  if (p) return `<div data-hpanel="${esc(ref)}" style="display:grid;gap:8px">${detailHtml(ref, p, h, today)}</div>`;
  const us = usualSupplier(h);
  return `<div data-hpanel="${esc(ref)}" style="display:grid;gap:8px">${h.pos.map((x) => { const s = summary(x);
    return `<button class="ph-po" data-hpo="${esc(x.po)}" data-hr="${esc(ref)}"><span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b class="keepcase">${esc(x.po)}</b>
        <span class="ph-st ph-${s.status}">${stTxt(s.status)}${s.pct != null && s.status !== 'none' && s.status !== 'closed' ? ' · ' + s.pct + '%' : ''}</span></span>
      <span>${x.sup ? esc(fmtName(x.sup)) + (us && x.sup === us && h.pos.length > 1 ? ' ★' : '') + ' · ' : ''}${x.date ? esc(fmtDate(x.date)) : ''}</span>
      <span class="ph-rc">${esc(s.colours.map(fmtName).join(', '))}${qtyTxt(s.qty) ? ' · ' + esc(qtyTxt(s.qty)) : ''}</span></button>`; }).join('')}</div>`;
}
function analysisHtml(p, h, today) {
  const a = analyse(p, today), rows = [];
  Object.keys(a.units).forEach((u) => { const x = a.units[u], un = u === '-' ? '' : u.toLowerCase();
    rows.push(`<div><b>${fmtQty(x.got, un)}</b> ${T('of')} ${fmtQty(x.ord, un)}${x.ord > 0 ? ' · ' + Math.round(Math.min(x.got, x.ord) / x.ord * 100) + '%' : ''}
      ${x.pending > 0 && p.open ? ` · <span class="ph-bad">${fmtQty(x.pending, un)} ${T('pending')}</span>` : ''}${x.short > 0 ? ` · <span class="ph-bad">${fmtQty(x.short, un)} ${T('shortQ')}</span>` : ''}${x.excess > 0 ? ` · <span class="ph-bad">${fmtQty(x.excess, un)} ${T('excess')}</span>` : ''}</div>`); });
  const t = a.timing;
  if (t) rows.push(t.kind === 'ontime' ? `<div class="ph-good">✓ ${T('ontime')}${t.days > 0 ? ' · ' + t.days + ' ' + T('early') : ''}</div>`
    : t.kind === 'late' ? `<div class="ph-bad">⚑ ${T('late')} ${t.days} ${T('daysW')}</div>`
      : t.kind === 'overdue' ? `<div class="ph-bad">⚑ ${T('overdue')} ${t.days} ${T('daysW')}</div>` : `<div class="muted">${T('nodue')}</div>`);
  if (h.rates) {
    if (a.rate && a.rate.changes.length) a.rate.changes.forEach((c) => rows.push(`<div class="ph-bad">⚑ ${T('rateDiff')}: ${esc(fmtName(c.item))} ${fmtMoney(c.ordered)} → ${fmtMoney(c.got)}</div>`));
    else if (a.rate) rows.push(`<div class="ph-good">✓ ${T('rateSame')}</div>`);
    else if (a.lastGot) rows.push(`<div class="muted">${T('rateNo')}</div>`);
    if (a.money && a.money.ordered > 0) rows.push(`<div>${T('ordVal')} <b>${fmtMoney(a.money.ordered)}</b>${a.lastGot ? ` · ${T('recVal')} <b>${fmtMoney(a.money.received)}</b>` : ''}</div>`);
  }
  return `<div class="ph-an" data-han="${esc(p.po)}"><b>${T('analysis')}</b><span class="ph-st ph-${a.status}" style="justify-self:start">${stTxt(a.status)}</span>${rows.join('')}</div>`;
}
function detailHtml(ref, p, h, today) {
  const cols = [];
  (p.lines || []).forEach((l) => { const k = String(l.colour || '').toUpperCase(); let c = cols.find((x) => x.k === k); if (!c) { c = { k, ls: [] }; cols.push(c); } c.ls.push(l); });
  return `<button class="chip" data-hback="${esc(ref)}" style="justify-self:start">‹ ${T('back')}</button>
    <div class="card" style="display:grid;gap:4px"><b class="keepcase" style="font-size:17px;color:var(--maroon)">${esc(p.po)}</b>
      <span>${p.sup ? esc(fmtName(p.sup)) + ' · ' : ''}${p.date ? esc(fmtDate(p.date)) : ''}${p.exp ? ' · ' + T('due') + ' ' + esc(fmtDate(p.exp)) : ''}</span>
      ${p.orderBy ? `<span class="ph-rc">${T('by')} ${esc(fmtName(p.orderBy))}</span>` : ''}</div>
    ${analysisHtml(p, h, today)}
    <div class="card" style="display:grid;gap:6px"><b>${T('ordered')} · ${T('received')}</b>
      ${cols.map((c) => `<div><b>${esc(fmtName(c.k) || '—')}</b>${Number(c.ls[0].lotPcs) > 0 ? ` <small class="label">${T('lot')} ${fmtQty(c.ls[0].lotPcs, 'pcs')}</small>` : ''}
        <table class="ph-tb">${c.ls.map((l) => { const rs = recsOf(p, l.id), un = String(l.uom || '').toLowerCase();
          return `<tr><td><b>${esc(fmtName(l.item) || '—')}</b>${l.remark ? `<br><span class="ph-rc">${esc(l.remark)}</span>` : ''}</td>
            <td class="r">${fmtQty(l.qty, un)}</td>${h.rates ? `<td class="r">${Number(l.rate) > 0 ? fmtMoney(l.rate) : '—'}</td>` : ''}</tr>
            <tr><td colspan="${h.rates ? 3 : 2}" class="ph-rc" style="border-top:0;padding-top:0">${rs.length ? rs.map((r) => `<div data-hrec="${esc(l.id)}">${r.kind === 'got' ? '↓' : '✕'} ${r.date ? esc(fmtDate(r.date)) : ''} · <b>${fmtQty(r.qty, un)}</b>${r.kind === 'short' ? ' ' + T('shortClose') : r.kind === 'cancel' ? ' ' + T('cancel') : ''}${h.rates && r.rate != null ? ' · ' + fmtMoney(r.rate) : ''}${r.challan ? ` · ${T('challan')} <span class="keepcase">${esc(r.challan)}</span>` : ''}${r.grn ? ` · <span class="keepcase">${esc(r.grn)}</span>` : ''}${r.by ? ' · ' + esc(fmtName(r.by)) : ''}${r.note ? ' · ' + esc(r.note) : ''}</div>`).join('') : T('noRec')}</td></tr>`; }).join('')}</table></div>`).join('')}</div>
    <button class="btn-main big" data-hcopy="${esc(p.po)}" data-hr="${esc(ref)}" style="width:100%">${T('copy')}</button>`;
}
/** New PO tab: the usual supplier (one tap) + the colours ordered before (tap to reuse) */
export function prevHtml(ref, design, used, wantSup) {
  const h = histOf(design); if (!h || !h.pos.length) return `<div data-hprev="${esc(ref)}"></div>`;
  const pc = prevColours(h), us = wantSup ? usualSupplier(h) : '', usedK = (used || []).map(K);
  return `<div data-hprev="${esc(ref)}" style="display:grid;gap:8px">
    ${us ? `<div class="ph-chips" style="align-items:center"><small class="label">${T('usual')}</small><button class="chip" data-hsup="${esc(us)}">${T('use')} ${esc(fmtName(us))}</button></div>` : ''}
    ${pc.length ? `<div><small class="label">${T('prev')}</small><div class="ph-chips" style="margin-top:4px">${pc.map((c) => usedK.includes(K(c.colour))
      ? `<span class="chip dh-col" style="${colourChipStyle(c.colour)};display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:6px 16px;font-size:15px" data-hcolused="${esc(c.colour)}">✓ ${esc(fmtName(c.colour))}</span>`
      : `<button class="chip dh-col" style="${colourChipStyle(c.colour)};display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:6px 16px;font-size:15px" data-hcol="${esc(c.colour)}" data-hr="${esc(ref)}">＋ ${esc(fmtName(c.colour))}</button>`).join('')}</div></div>` : ''}</div>`;   // 19 Dec: each chip is filled with the colour it names, never faded
}
/** a colour that is new for this design: ask once — one of the earlier ones, or really new? */
export function warnHtml(at, design, colour, kept, codes) {
  const h = histOf(design);
  if (!h || !K(colour) || K(kept) === K(colour) || !isNewColour(h, colour)) return `<div data-hwarn="${esc(at)}"></div>`;
  const pc = prevColours(h), cd = (codes || {})[String(colour).toUpperCase()], twin = cd && pc.find((c) => (codes || {})[c.colour] === cd);
  return `<div class="ph-box" data-hwarn="${esc(at)}" data-hwnew="1"><span><b>${esc(fmtName(colour))}</b> ${T('newCol')}${twin ? ` ${T('sameCode')} <b>${esc(fmtName(twin.colour))}</b>.` : ''}</span>
    <span>${T('newAsk')}</span><div class="ph-chips">${pc.map((c) => `<button class="chip" data-hwuse="${esc(at)}" data-v="${esc(c.colour)}">${esc(fmtName(c.colour))}</button>`).join('')}
      <button class="chip btn-main" data-hwkeep="${esc(at)}">${T('keep')} ${esc(fmtName(colour))}</button></div></div>`;
}
export { lang };
