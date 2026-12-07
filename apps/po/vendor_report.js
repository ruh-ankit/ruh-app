// PO → Vendor report (Ankit 7 Dec 2026): Consolidated (per design+colour+item) and Detailed (every PO line) views.
// Ordered / received / pending / extra / short / on-time, UOM always shown, lot size always shown.
// Filters: one vendor or All, date range (All time or custom), show = All / Complete / Pending.
// Download: Print → A4 PDF (Consolidated portrait, Detailed landscape, auto) and Excel (.xlsx). Rates come later.
import { rpc } from '../../shared/auth.js';
import { xlsxBlob } from '../../shared/xlsx_write.js';
import { saveBlob } from './po_view.js';
import { fmtNum, fmtDate, fmtName } from '../../shared/format.js';
import { pick, lang } from '../../shared/words.js';

const W = {
  en: { title: 'Vendor report', rtype: 'Report', consol: 'Consolidated', detail: 'Detailed', show: 'Show', all: 'All', complete: 'Complete', pending: 'Pending', part: 'Part received', none: 'Not received', short: 'Short closed',
    vendor: 'Vendor', allV: 'All vendors', dates: 'Dates', allTime: 'All time', custom: 'Custom range', from: 'From', to: 'To', print: '🖨 Print / PDF', excel: '⬇ Excel', apply: 'Show',
    ordered: 'Ordered', received: 'Received', pendingT: 'Pending', ontime: 'On time', extra: 'Extra', shortT: 'Short', returned: 'Returned', lines: 'lines',
    design: 'Design', colour: 'Colour', item: 'Item', uom: 'Unit', lot: 'Lot', lots: 'Lots', po: 'PO No', date: 'PO date', due: 'Due by', last: 'Last receipt', gap: 'Gap', status: 'Status', none2: 'Nothing to show', upto: 'up to', loading: 'Loading…' },
  hi: { title: 'वेंडर रिपोर्ट', rtype: 'रिपोर्ट', consol: 'संक्षिप्त', detail: 'विस्तृत', show: 'दिखाएँ', all: 'सभी', complete: 'पूरे', pending: 'बाकी', part: 'कुछ मिला', none: 'नहीं मिला', short: 'कम में बंद',
    vendor: 'वेंडर', allV: 'सभी वेंडर', dates: 'तारीख़', allTime: 'शुरू से आज तक', custom: 'तारीख़ चुनें', from: 'से', to: 'तक', print: '🖨 प्रिंट / PDF', excel: '⬇ एक्सेल', apply: 'दिखाएँ',
    ordered: 'ऑर्डर', received: 'मिला', pendingT: 'बाकी', ontime: 'समय पर', extra: 'ज़्यादा', shortT: 'कम', returned: 'वापस', lines: 'लाइन',
    design: 'डिज़ाइन', colour: 'रंग', item: 'आइटम', uom: 'यूनिट', lot: 'लॉट', lots: 'लॉट', po: 'PO नं', date: 'PO तारीख़', due: 'देना था', last: 'आख़िरी रसीद', gap: 'अंतर', status: 'स्थिति', none2: 'कुछ नहीं', upto: 'तक', loading: 'लोड हो रहा…' },
  bn: { title: 'ভেন্ডর রিপোর্ট', rtype: 'রিপোর্ট', consol: 'সংক্ষিপ্ত', detail: 'বিস্তারিত', show: 'দেখান', all: 'সব', complete: 'সম্পূর্ণ', pending: 'বাকি', part: 'কিছু এসেছে', none: 'আসেনি', short: 'কমে বন্ধ',
    vendor: 'ভেন্ডর', allV: 'সব ভেন্ডর', dates: 'তারিখ', allTime: 'শুরু থেকে আজ', custom: 'তারিখ বাছুন', from: 'থেকে', to: 'পর্যন্ত', print: '🖨 প্রিন্ট / PDF', excel: '⬇ এক্সেল', apply: 'দেখান',
    ordered: 'অর্ডার', received: 'এসেছে', pendingT: 'বাকি', ontime: 'সময়ে', extra: 'বেশি', shortT: 'কম', returned: 'ফেরত', lines: 'লাইন',
    design: 'ডিজাইন', colour: 'রং', item: 'আইটেম', uom: 'ইউনিট', lot: 'লট', lots: 'লট', po: 'PO নং', date: 'PO তারিখ', due: 'দেওয়ার কথা', last: 'শেষ রসিদ', gap: 'ব্যবধান', status: 'অবস্থা', none2: 'কিছু নেই', upto: 'পর্যন্ত', loading: 'লোড হচ্ছে…' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const n2 = (v) => fmtNum(Math.round(Number(v) || 0));
const dmy = (d) => (d ? fmtDate(d, true) : '—');
const ST = { complete: ['complete', 'c-ok'], short: ['short', 'c-short'], part: ['part', 'c-pend'], none: ['none', 'c-pend'] };

export const rstate = { d: null, vendor: 'ALL', from: '', to: '', show: 'all', type: 'consolidated', dates: 'all', busy: false, err: '' };

export async function reportLoad() {
  rstate.busy = true; rstate.err = '';
  try { rstate.d = await rpc('ruh_po_vendor_report', { p_vendor: rstate.vendor || 'ALL', p_from: rstate.dates === 'custom' && rstate.from ? rstate.from : null, p_to: rstate.dates === 'custom' && rstate.to ? rstate.to : null, p_show: rstate.show, p_real: false }); }
  catch (e) { rstate.err = String(e && e.message) === 'NO_ACCESS' ? '' : 'offline'; }
  rstate.busy = false;
}

const stChip = (s) => { const m = ST[s] || ST.none; return `<span class="vr-chip ${m[1]}">${esc(L(m[0]))}</span>`; };
const tile = (l, v, cls, sub) => `<div class="vr-tile ${cls || ''}"><div class="v">${v}</div><div class="l">${esc(l)}${sub ? ` <small>${esc(sub)}</small>` : ''}</div></div>`;

function totalsHtml(t) {
  return `<div class="vr-tiles">${tile(L('ordered'), n2(t.ordered))}${tile(L('received'), n2(t.received), 'g')}${tile(L('pendingT'), n2(t.pending), 'a')}
    ${tile(L('ontime'), t.ontime_pct == null ? '—' : t.ontime_pct + '%', 'g')}${tile(L('extra'), n2(t.extra))}${tile(L('shortT'), n2(t.short), 'r')}${tile(L('returned'), n2(t.returned))}</div>`;
}

// Consolidated table (or by-vendor when All vendors)
function consolRows(d) {
  if (d.is_all) {
    const rows = (d.by_vendor || []).map((v) => `<tr><td>${esc(fmtName(v.vendor || '—'))}</td><td class="n">${n2(v.ordered)}</td><td class="n">${n2(v.received)}</td><td class="n">${n2(v.pending)}</td><td class="n">${n2(v.extra)}</td><td class="n">${n2(v.short)}</td><td class="n">${n2(v.lines)}</td></tr>`).join('');
    return `<table class="vr-t"><thead><tr><th>${esc(L('vendor'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th><th class="n">${esc(L('extra'))}</th><th class="n">${esc(L('shortT'))}</th><th class="n">${esc(L('lines'))}</th></tr></thead><tbody>${rows || emptyRow(7)}</tbody></table>`;
  }
  const rows = (d.consolidated || []).map((r) => `<tr><td>${esc(r.design)}</td><td>${esc(fmtName(r.colour || '—'))}</td><td>${esc(fmtName(r.item || '—'))}</td><td>${esc(r.uom)}</td><td class="n">${r.lot ? n2(r.lot) : '—'}</td><td class="n">${r.lots ? n2(r.lots) : '—'}</td><td class="n">${n2(r.ordered)}</td><td class="n">${n2(r.received)}</td><td class="n">${n2(r.pending)}</td><td class="n">${n2(r.extra)}</td><td class="n">${n2(r.short)}</td><td>${stChip(r.status)}</td></tr>`).join('');
  return `<table class="vr-t"><thead><tr><th>${esc(L('design'))}</th><th>${esc(L('colour'))}</th><th>${esc(L('item'))}</th><th>${esc(L('uom'))}</th><th class="n">${esc(L('lot'))}</th><th class="n">${esc(L('lots'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th><th class="n">${esc(L('extra'))}</th><th class="n">${esc(L('shortT'))}</th><th>${esc(L('status'))}</th></tr></thead><tbody>${rows || emptyRow(12)}</tbody></table>`;
}

function detailRows(d) {
  const g = (v) => (v == null ? '—' : (v > 0 ? `<span class="vr-late">+${v}</span>` : v < 0 ? `<span class="vr-early">${v}</span>` : '0'));
  const rows = (d.detailed || []).map((r) => `<tr><td>${esc(r.po || '—')}</td><td>${dmy(r.date)}</td><td>${esc(r.design)}</td><td>${esc(fmtName(r.colour || '—'))}</td><td>${esc(fmtName(r.item || '—'))}</td><td>${esc(r.uom)}</td><td class="n">${r.lot ? n2(r.lot) : '—'}</td><td class="n">${n2(r.ordered)}</td><td>${dmy(r.due)}</td><td class="n">${n2(r.received)}</td><td>${dmy(r.last)}</td><td class="n">${g(r.gap)}</td><td class="n">${n2(r.extra)}</td><td class="n">${n2(r.short)}</td><td>${stChip(r.status)}</td></tr>`).join('');
  return `<table class="vr-t vr-det"><thead><tr><th>${esc(L('po'))}</th><th>${esc(L('date'))}</th><th>${esc(L('design'))}</th><th>${esc(L('colour'))}</th><th>${esc(L('item'))}</th><th>${esc(L('uom'))}</th><th class="n">${esc(L('lot'))}</th><th class="n">${esc(L('ordered'))}</th><th>${esc(L('due'))}</th><th class="n">${esc(L('received'))}</th><th>${esc(L('last'))}</th><th class="n">${esc(L('gap'))}</th><th class="n">${esc(L('extra'))}</th><th class="n">${esc(L('shortT'))}</th><th>${esc(L('status'))}</th></tr></thead><tbody>${rows || emptyRow(15)}</tbody></table>`;
}
const emptyRow = (cols) => `<tr><td colspan="${cols}" class="vr-empty">${esc(L('none2'))}</td></tr>`;

const seg = (name, cur, opts) => `<div class="vr-seg"><span class="vr-sl">${esc(name)}</span>${opts.map(([k, lbl]) => `<button class="vr-pill${cur === k ? ' on' : ''}" data-rset="${esc(k.split('|')[0])}" data-rval="${esc(k.split('|')[1])}">${esc(lbl)}</button>`).join('')}</div>`;

export function reportHtml(d0) {
  const d = rstate.d, vlist = (d && Array.isArray(d.vendors)) ? d.vendors : [];
  const head = `<div class="vr-ctrl">
    ${seg(L('rtype'), rstate.type, [['type|consolidated', L('consol')], ['type|detailed', L('detail')]])}
    ${seg(L('show'), rstate.show, [['show|all', L('all')], ['show|complete', L('complete')], ['show|pending', L('pending')]])}
    <div class="vr-seg"><span class="vr-sl">${esc(L('vendor'))}</span><select id="vrv" class="vr-in"><option value="ALL"${rstate.vendor === 'ALL' ? ' selected' : ''}>${esc(L('allV'))}</option>${vlist.map((v) => `<option value="${esc(v)}"${rstate.vendor === v ? ' selected' : ''}>${esc(fmtName(v))}</option>`).join('')}</select></div>
    ${seg(L('dates'), rstate.dates, [['dates|all', L('allTime')], ['dates|custom', L('custom')]])}
    ${rstate.dates === 'custom' ? `<div class="vr-seg"><span class="vr-sl">${esc(L('from'))}</span><input id="vrf" type="date" class="vr-in" value="${esc(rstate.from)}"><span class="vr-sl">${esc(L('to'))}</span><input id="vrt" type="date" class="vr-in" value="${esc(rstate.to)}"></div>` : ''}
    <div class="vr-dl"><button class="btn-main" id="vrprint">${esc(L('print'))}</button><button class="btn" id="vrxl">${esc(L('excel'))}</button></div>
  </div>`;
  if (rstate.busy && !d) return VR_CSS + head + `<div class="vr-sheet"><p class="vr-empty">${esc(L('loading'))}</p></div>`;
  if (!d) return VR_CSS + head + `<div class="vr-sheet"><p class="vr-empty">${esc(L('none2'))}</p></div>`;
  const body = rstate.type === 'detailed' ? detailRows(d) : consolRows(d);
  return VR_CSS + head + `<div class="vr-sheet" id="vrsheet">
    <div class="vr-rh"><b>${esc(d.is_all ? L('allV') : fmtName(d.vendor))}</b><small>${esc(L('upto'))} ${dmy(d.to)}${d.from ? ` · ${dmy(d.from)} → ${dmy(d.to)}` : ''} · ${esc(L(rstate.show === 'all' ? 'all' : rstate.show))}</small></div>
    ${totalsHtml(d.totals || {})}
    <div class="vr-scroll">${body}</div>
  </div>`;
}

// ---- Excel ----
const stName = (s) => L((ST[s] || ST.none)[0]);
function xlRows(d) {
  if (rstate.type === 'detailed') {
    const hd = [L('po'), L('date'), L('design'), L('colour'), L('item'), L('uom'), L('lot'), L('ordered'), L('due'), L('received'), L('last'), L('gap'), L('extra'), L('shortT'), L('status')];
    const rd = (d.detailed || []).map((r) => [r.po || '', r.date || '', r.design || '', r.colour || '', r.item || '', r.uom || '', Number(r.lot) || 0, Number(r.ordered) || 0, r.due || '', Number(r.received) || 0, r.last || '', r.gap == null ? '' : Number(r.gap), Number(r.extra) || 0, Number(r.short) || 0, stName(r.status)]);
    return [hd].concat(rd);
  }
  if (d.is_all) {
    const hv = [L('vendor'), L('ordered'), L('received'), L('pendingT'), L('extra'), L('shortT'), L('lines')];
    const rv = (d.by_vendor || []).map((v) => [v.vendor || '', Number(v.ordered) || 0, Number(v.received) || 0, Number(v.pending) || 0, Number(v.extra) || 0, Number(v.short) || 0, Number(v.lines) || 0]);
    return [hv].concat(rv);
  }
  const hc = [L('design'), L('colour'), L('item'), L('uom'), L('lot'), L('lots'), L('ordered'), L('received'), L('pendingT'), L('extra'), L('shortT'), L('status')];
  const rc = (d.consolidated || []).map((r) => [r.design || '', r.colour || '', r.item || '', r.uom || '', Number(r.lot) || 0, Number(r.lots) || 0, Number(r.ordered) || 0, Number(r.received) || 0, Number(r.pending) || 0, Number(r.extra) || 0, Number(r.short) || 0, stName(r.status)]);
  return [hc].concat(rc);
}
function downloadExcel() {
  const d = rstate.d; if (!d) return;
  const name = `Ruh ${d.is_all ? 'all vendors' : fmtName(d.vendor)} ${rstate.type} ${(d.to || '').slice(0, 10)}.xlsx`.replace(/[^A-Za-z0-9 ._-]/g, '');
  saveBlob(xlsxBlob(xlRows(d), rstate.type === 'detailed' ? 'Detailed' : 'Consolidated'), name);
}

// ---- Print to A4 (portrait for consolidated, landscape for detailed) ----
function printReport() {
  const d = rstate.d; if (!d) return;
  const land = rstate.type === 'detailed';
  const inner = document.getElementById('vrsheet'); if (!inner) return;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Ruh vendor report</title><style>
    @page{size:A4 ${land ? 'landscape' : 'portrait'};margin:${land ? '8mm' : '10mm'}}
    body{font-family:Arial,Helvetica,sans-serif;color:#2b2421;margin:0}
    ${VR_PRINT_CSS}</style></head><body>${inner.innerHTML}</body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f); const doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close();
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* ignore */ } setTimeout(() => f.remove(), 1500); };
}

export function wireReport(root, redraw) {
  const re = async () => { await reportLoad(); redraw(); };
  root.querySelectorAll('[data-rset]').forEach((b) => b.onclick = () => { const k = b.dataset.rset, v = b.dataset.rval; rstate[k] = v;
    if (k === 'dates' && v === 'all') { rstate.from = ''; rstate.to = ''; }
    if (k === 'show' || k === 'dates') re(); else redraw(); });   // type toggle = just re-render; show/dates = reload
  const v = root.querySelector('#vrv'); if (v) v.onchange = () => { rstate.vendor = v.value; re(); };
  const ff = root.querySelector('#vrf'); if (ff) ff.onchange = () => { rstate.from = ff.value; if (rstate.to) re(); };
  const tt = root.querySelector('#vrt'); if (tt) tt.onchange = () => { rstate.to = tt.value; if (rstate.from) re(); };
  const p = root.querySelector('#vrprint'); if (p) p.onclick = printReport;
  const x = root.querySelector('#vrxl'); if (x) x.onclick = downloadExcel;
}

const VR_CSS = `<style>
.vr-ctrl{display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--card,#fff);border-radius:12px;padding:12px 14px;margin:0 0 12px;box-shadow:0 1px 6px rgba(43,36,33,.06)}
.vr-seg{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.vr-sl{font-size:10.5px;letter-spacing:.3px;color:var(--mute,#8a7e74);font-weight:600}
.vr-pill{border:1px solid var(--line,#ede6dd);background:#fff;border-radius:999px;padding:6px 12px;font-size:12.5px;color:var(--mute,#8a7e74);font-weight:600;cursor:pointer}
.vr-pill.on{background:var(--maroon,#6b1e32);color:#fff;border-color:var(--maroon,#6b1e32)}
.vr-in{border:1px solid var(--line,#ede6dd);border-radius:8px;padding:6px 10px;font-size:13px;background:#fff;min-height:38px}
.vr-dl{margin-left:auto;display:flex;gap:8px}.vr-dl .btn-main,.vr-dl .btn{min-height:40px;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600}
.vr-dl .btn{border:1px solid var(--maroon,#6b1e32);color:var(--maroon,#6b1e32);background:#fff}
.vr-sheet{background:#fff;border-radius:12px;padding:14px 16px;box-shadow:0 1px 6px rgba(43,36,33,.06)}
.vr-rh{border-bottom:2px solid var(--maroon,#6b1e32);padding-bottom:8px;margin-bottom:10px}.vr-rh b{font-size:16px}.vr-rh small{color:var(--mute,#8a7e74);display:block;margin-top:2px}
.vr-tiles{display:grid;grid-template-columns:repeat(7,1fr);gap:1px;background:var(--line,#ede6dd);border:1px solid var(--line,#ede6dd);margin-bottom:12px;border-radius:8px;overflow:hidden}
.vr-tile{background:#fff;padding:9px 6px;text-align:center}.vr-tile .v{font-size:16px;font-weight:700}.vr-tile .l{font-size:10px;color:var(--mute,#8a7e74);margin-top:1px}
.vr-tile.g .v{color:#2e7d32}.vr-tile.a .v{color:#b9770e}.vr-tile.r .v{color:#b23b3b}
.vr-scroll{overflow-x:auto}
.vr-t{width:100%;border-collapse:collapse;font-size:12.5px}.vr-det{min-width:1000px}
.vr-t th{background:#f4efe8;color:var(--mute,#8a7e74);text-align:left;padding:7px 8px;font-size:10px;letter-spacing:.2px;white-space:nowrap}
.vr-t td{padding:6px 8px;border-top:1px solid var(--line,#ede6dd);white-space:nowrap}.vr-t td.n,.vr-t th.n{text-align:right;font-variant-numeric:tabular-nums}
.vr-chip{font-size:10px;font-weight:600;padding:1px 7px;border-radius:999px}.c-ok{background:#e7f1e8;color:#2e7d32}.c-pend{background:#fbf0d8;color:#b9770e}.c-short{background:#f7e4e1;color:#b23b3b}
.vr-late{color:#b23b3b;font-weight:600}.vr-early{color:#2e7d32;font-weight:600}
.vr-empty{color:var(--mute,#8a7e74);text-align:center;padding:20px}
@media(max-width:760px){.vr-tiles{grid-template-columns:repeat(4,1fr)}.vr-dl{margin-left:0}}
</style>`;

const VR_PRINT_CSS = `
.vr-rh{border-bottom:2px solid #6b1e32;padding-bottom:8px;margin-bottom:10px}.vr-rh b{font-size:16px;color:#6b1e32}.vr-rh small{color:#8a7e74;display:block;margin-top:2px}
.vr-tiles{display:grid;grid-template-columns:repeat(7,1fr);gap:0;border:1px solid #ddd;margin-bottom:10px}
.vr-tile{padding:6px;text-align:center;border-right:1px solid #eee}.vr-tile .v{font-size:14px;font-weight:700}.vr-tile .l{font-size:9px;color:#777}
.vr-t{width:100%;border-collapse:collapse;font-size:10px}
.vr-t th{background:#f4efe8;text-align:left;padding:4px 5px;font-size:8.5px;color:#777;border-bottom:1px solid #caa}
.vr-t td{padding:3px 5px;border-top:1px solid #eee}.vr-t td.n,.vr-t th.n{text-align:right}
.vr-chip{font-size:8.5px;padding:1px 5px;border-radius:8px}.c-ok{background:#e7f1e8;color:#2e7d32}.c-pend{background:#fbf0d8;color:#b9770e}.c-short{background:#f7e4e1;color:#b23b3b}
.vr-late{color:#b23b3b}.vr-early{color:#2e7d32}
thead{display:table-header-group}tr{break-inside:avoid}
`;
