// Goods Receipt Note document (live buildGRNHtml_), written fresh: Ruh logo, company, GRN no., received on, supplier, against PO,
// challan no. + date, received by, remark, the lines (# · design · colour · item · ordered · received · UOM · check · still pending),
// TOTAL RECEIVED per unit, signature lines, "Generated on". English, like the PO document. Built on the phone from data already there,
// so View GRN opens at once; Download PDF makes the PDF on the phone (po_view.js canvasPdf), nothing extra downloaded.
import { COMPANY } from './po_doc.js';
import { htmlCanvas, canvasPdf } from './po_view.js';
import { fmtNum, fmtDate, fmtTime, unitText, fmtName } from '../../shared/format.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dmy = (d) => (d ? fmtDate(d, true) : '-');
const q3 = fmtNum;
export const grnFileName = (g) => String(g).replace(/[\\/:*?"<>|]/g, '-');

/** the GRN from the PO data: header + one row per receipt row with this GRN no. (null when not found) */
export function grnFromData(d, grn) {
  const rs = (d.receipts || []).filter((x) => x.grn === grn);
  if (!rs.length) return null;
  const L = {}; (d.lines || []).forEach((l) => { L[l.id] = l; });
  const h = rs[0], l0 = L[h.line] || {};
  return { grn, date: h.date, po: l0.po || '', supplier: l0.sup || '', challan: h.challan || '', challanDate: h.chd || '', by: h.by || '',
    remark: h.remark || '', old: true, test: !!d.test || /^TEST-/i.test(String(grn)), photoId: (rs.find((x) => x.ph) || {}).id || '',
    entries: rs.map((x) => { const l = L[x.line] || {};
      return { design: l.design, colour: l.colour, item: l.item, uom: l.uom, ordered: l.qty, qty: x.qty, type: x.type, flag: x.flag,
        approval: x.approval, issueType: x.issue, what: x.what, left: l.pend == null ? null : Math.max(0, Number(l.pend) || 0) }; }) };
}
/** the GRN page (r = ruh_po_grn answer or grnFromData) */
export function grnDocHtml(r, now = new Date()) {
  const sum = {}, hold = {}, back = {}, addTo = (o, e) => { o[e.uom || '-'] = (o[e.uom || '-'] || 0) + (Number(e.qty) || 0); };
  const body = (r.entries || []).map((e, i) => {
    const short = e.type === 'Short Close', issue = e.type === 'Received with Issue';
    // 10 Dec: goods kept on hold for a problem, and goods sent back, are shown apart from the good total
    if (!short) addTo(issue && (e.approval || 'Pending') === 'Pending' ? hold : issue && /^(Returned|Cancelled)$/.test(e.approval || '') ? back : sum, e);
    let st = short ? `<span class="red">⚑ Short closed</span><br><span class="mu">${q3(e.qty)} will not come</span>`
      : issue ? `<span style="color:#9a5b00;font-weight:bold">${esc(e.issueType)}</span>${e.what ? `<br><span class="mu">${esc(e.what)}</span>` : ''}<br><span class="mu">${e.approval === 'Pending' ? 'On hold – awaiting approval' : esc(e.approval || '')}</span>`
      : '<span style="color:#2f6b4b;font-weight:bold">OK</span>';
    if (/^EXCESS/.test(e.flag || '')) st += `<br><span class="red">⚑ ${esc(e.flag)}</span>`;
    return `<tr><td class="c">${i + 1}</td><td>${esc(e.design)}</td><td>${esc(fmtName(e.colour))}</td><td>${esc(fmtName(e.item))}</td><td class="r">${q3(e.ordered)}</td>
      <td class="r"><b>${short ? '–' : q3(e.qty)}</b></td><td>${esc(unitText(e.uom))}</td><td>${st}</td><td class="r">${e.left != null ? q3(e.left) : ''}</td></tr>`;
  }).join('');
  const txt = (o) => Object.keys(o).map((u) => q3(o[u]) + (u === '-' ? '' : ' ' + esc(unitText(u)))).join(' &amp; ');
  const split = Object.keys(hold).length + Object.keys(back).length > 0, tot = txt(sum) || '0';
  const totRow = (k, v) => `<tr class="tot"><td colspan="5" style="text-align:right">${k}</td><td class="r" colspan="2">${v}</td><td colspan="2"></td></tr>`;
  const gen = `${fmtDate(new Date(now.getTime() + 19800e3).toISOString().slice(0, 10), true)} ${fmtTime(now)}`;
  return `<div class="grn-doc">${r.test ? '<div class="tb">TEST — practice only</div>' : ''}
    <table><tr><td style="vertical-align:top;width:72px;padding-right:12px"><img src="./ruh-logo.png" alt="Ruh" style="width:64px;height:64px;object-fit:contain"></td>
      <td style="vertical-align:top"><h1>${esc(COMPANY.name)}</h1><div class="sub">${esc(COMPANY.address)}<br><b>GSTIN:</b> ${esc(COMPANY.gstin)}</div>
        <div style="margin-top:6px;font-weight:bold;color:#1F1A17;">Goods receipt note</div></td>
      <td style="text-align:right;vertical-align:top"><div style="font-size:15px;font-weight:bold;color:#a07a3c">${esc(r.grn)}</div><div class="sub">Received on: ${dmy(r.date)}</div></td></tr></table>
    <div class="bar"></div>
    <table class="meta"><tr><td class="k">Supplier</td><td class="v">${esc(fmtName(r.supplier))}</td><td class="k">Against PO</td><td class="v">${esc(r.po)}</td></tr>
      <tr><td class="k">Challan / Invoice No.</td><td class="v">${esc(r.challan)}</td><td class="k">Challan / Invoice Date</td><td class="v">${dmy(r.challanDate)}</td></tr>
      <tr><td class="k">Received by</td><td class="v">${esc(fmtName(r.by))}</td><td></td><td></td></tr>
      ${r.remark ? `<tr><td class="k">Remark</td><td class="v" colspan="3">${esc(r.remark)}</td></tr>` : ''}</table><br>
    <table class="items"><tr><th class="c">#</th><th>Design</th><th>Colour</th><th>Item</th><th class="r">Ordered</th><th class="r">Received</th><th>UOM</th><th>Check</th><th class="r">${r.old ? 'Pending today' : 'Still pending'}</th></tr>
      ${body}${totRow(split ? 'Received OK' : 'Total received', tot)}${Object.keys(hold).length ? totRow('On hold (problem)', txt(hold)) : ''}${Object.keys(back).length ? totRow('Sent back / cancelled', txt(back)) : ''}</table>
    <table class="sign"><tr><td><div class="ln"></div>Received by: ${esc(fmtName(r.by))}</td><td><div class="ln"></div>Quality Checked by</td><td><div class="ln"></div>Store In-charge</td></tr></table>
    <div class="gen">Generated on ${esc(gen)}</div></div>`;
}
export const GRN_DOC_CSS = `.grn-doc{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#222;padding:18px 24px;background:#fff;overflow-x:auto}
.grn-doc h1{margin:0;font-size:18px;color:#1F1A17;font-weight:normal}
.grn-doc .sub{color:#444;font-size:11px;margin-top:4px;line-height:1.5}.grn-doc .bar{border-top:3px solid #1F1A17;margin:12px 0 14px}
.grn-doc table{width:100%;border-collapse:collapse}.grn-doc td,.grn-doc th{font-size:11px;border:0;padding:0;text-align:left;vertical-align:top}
.grn-doc .meta td{padding:4px 6px}.grn-doc .meta .k{color:#777;width:110px}.grn-doc .meta .v{font-weight:bold}
.grn-doc .items th{background:#1F1A17;color:#fff;padding:6px;font-size:10px}.grn-doc .items td{border-bottom:1px solid #ddd;padding:6px;vertical-align:middle}
.grn-doc .r,.grn-doc th.r{text-align:right}.grn-doc .c{text-align:center}.grn-doc .tot td{font-weight:bold;background:#f6f3ee;padding:7px 6px}
.grn-doc .sign{margin-top:34px}.grn-doc .sign td{width:33%;text-align:center;font-size:10px;padding:0 10px}.grn-doc .sign .ln{border-top:1px solid #999;margin-bottom:5px}
.grn-doc .gen{margin-top:16px;text-align:right;font-size:9px;color:#aaa}.grn-doc .red{color:#b3261e;font-weight:bold}.grn-doc .mu{color:#777}
.grn-doc .tb{background:#b00020;color:#fff;text-align:center;font-weight:bold;padding:3px;margin:-18px -24px 10px}`;

/** on a narrow phone the page is shown whole and made smaller to fit (live viewGRN zoom), not cut or squashed */
export function fitGrnDoc(root) {
  root.querySelectorAll('.grn-doc').forEach((n) => {
    n.style.minWidth = '700px'; n.style.zoom = '';
    const box = n.parentElement, w = box ? box.clientWidth : 0;
    if (w && n.offsetWidth > w) n.style.zoom = (w / n.offsetWidth).toFixed(3);
  });
}
/** GRN as a PDF file (A4, made on the phone) */
export async function grnPdf(r) {
  const c = await htmlCanvas(grnDocHtml(r), GRN_DOC_CSS + '.grn-doc{overflow:visible}', '.grn-doc');
  return { blob: await canvasPdf(c), name: grnFileName(r.grn) + '.pdf' };
}
