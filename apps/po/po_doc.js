import { fmtNum, fmtDate, fmtMoney, fmtQty, unitText, fmtName } from '../../shared/format.js';
// The calculation kept in an item note ("… [120 × 1.5 = 180]") is for us only: it never prints on the vendor's PO (Ankit 19 Dec).
export const noCalc = (r) => String(r || '').replace(/\s*\[[^\]]*=[^\]]*\]\s*$/, '').trim();
// Purchase Order document (live buildPOHtml_). Since 29 Nov 2026 23:50 (Ankit): no lot size / lot pieces on the vendor's PO —
// lot pieces stay inside the app (Production's Expected lot).
// Purchase Order document (live buildPOHtml_): Ruh logo, company, supplier, lines with photo, lot / main-item totals,
// amount in words (Indian style), terms and signature lines. Built on the phone from the PO data the server already sent,
// so it opens at once; Print / PDF uses the phone's own print. Rates and amounts only when the server sent them (rates tick).
export const COMPANY = { name: 'Shree Balaji', address: '12, Sir Hariram Goenka Street, 3rd Floor, Kolkata - 700 007', gstin: '19AFWPA1706Q1ZW' };
export const PO_TERMS = [
  'Please mention the PO No. on every challan and invoice.',
  "Goods must match the approved design, colour and quality. Rejected goods will be returned at the supplier's cost.",
  'Delivery is expected on or before the Expected Delivery date mentioned above.',
];
let PHOTOS = {};
/** photos taken in the server app ({ "5031": url, "5031|RED": url }); used when a PO line has no photo of its own */
export function setPhotos(m) { PHOTOS = m || {}; }
export const photoFor = (l) => l.img || PHOTOS[String(l.design).toUpperCase() + '|' + String(l.colour).toUpperCase()] || PHOTOS[String(l.design).toUpperCase()] || '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dmy = (d) => (d ? fmtDate(d, true) : '-');   // paper for the supplier: English months
const q3 = fmtNum;
const money = (n) => fmtMoney(n, { paise: true });

/** live amountInWords_: 125430.5 → "Rupees One Lakh Twenty Five Thousand Four Hundred Thirty and Fifty Paise Only" */
export function amountInWords(n) {
  n = Math.round(Number(n || 0) * 100) / 100;
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x) => (x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : ''));
  const three = (x) => (x >= 100 ? ones[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  let r = Math.floor(n); const paise = Math.round((n - r) * 100);
  if (!r && !paise) return 'Rupees Zero Only';
  const parts = [], cr = Math.floor(r / 1e7); r %= 1e7; const lk = Math.floor(r / 1e5); r %= 1e5; const th = Math.floor(r / 1e3); r %= 1e3;
  if (cr) parts.push((cr >= 1000 ? amountInWords(cr).replace(/^Rupees |\s*Only$/g, '') : three(cr)) + ' Crore');
  if (lk) parts.push(two(lk) + ' Lakh');
  if (th) parts.push(two(th) + ' Thousand');
  if (r) parts.push(three(r));
  return 'Rupees ' + (parts.join(' ') || 'Zero') + (paise ? ' and ' + two(paise) + ' Paise' : '') + ' Only';
}
/** live mainIndexes_: which lines make the Lot Qty */
export function mainIndexes(lines) {
  const marked = lines.some((l) => /^[YN]$/i.test(String(l.main || '').trim()));
  if (marked) return lines.map((l, i) => (String(l.main).trim().toUpperCase() === 'Y' ? i : -1)).filter((i) => i > -1);
  const seen = {}, out = [];
  lines.forEach((l, i) => { if (String(l.uom).trim().toLowerCase() !== 'pcs') return; const k = String(l.design).toUpperCase() + '|' + String(l.colour).toUpperCase(); if (!seen[k]) { seen[k] = 1; out.push(i); } });
  if (!out.length) { const i = lines.findIndex((l) => !String(l.uom || '').trim()); if (i > -1) out.push(i); }
  return out;
}
const qtyTxt = (m) => Object.keys(m).map((u) => q3(m[u]) + (u === '-' ? '' : ' ' + esc(unitText(u)))).join(' &amp; ');

/** the PO as HTML (one .po-doc block). d = PO data from the server, po = PO number.
 *  Format approved by Ankit 1 Dec 2026 (sample NB/400 v5): cream page, gold double frame, small header, 4-cell info strip, one block per
 *  design → colour (photo, colour name, colour subtotal, its items + any item note), one total row, short terms, 3 signatures. Not printed: lot pieces. */
const DOT = { RED: '#b3261e', MAROON: '#5e1828', CHERRY: '#8e1b2f', MUSTARD: '#c99a1d', YELLOW: '#e0b72b', BLACK: '#222', WHITE: '#f4f1ea', BLUE: '#2a4d8f', NAVY: '#1c2b4a', GREEN: '#2f6b46', PINK: '#d9779a', ORANGE: '#d2691e', PURPLE: '#6d4aa8', GREY: '#8c837b', BROWN: '#6b4a2f', BEIGE: '#d8c7a3', WINE: '#5e1828', TEAL: '#1f6f73' };
const dotOf = (c) => { const k = String(c || '').toUpperCase(); const hit = Object.keys(DOT).find((n) => k.includes(n)); return hit ? DOT[hit] : '#a8875a'; };
export function poDocHtml(d, po) {
  const rows = (d.lines || []).filter((l) => l.po === po);
  if (!rows.length) return '';
  const h = rows[0], rates = d.rates && rows.some((l) => l.rate != null);
  const all = {}; let amt = 0, n = 0;
  const add = (m, u, q) => { u = String(unitText(u || '') || '').trim() || '-'; m[u] = (m[u] || 0) + q; };
  const designs = [], di = {};
  rows.forEach((l) => { const dk = String(l.design).toUpperCase(), ck = String(l.colour).toUpperCase();
    if (!(dk in di)) { di[dk] = designs.length; designs.push({ design: l.design, cols: [], ci: {} }); }
    const g = designs[di[dk]]; if (!(ck in g.ci)) { g.ci[ck] = g.cols.length; g.cols.push({ colour: l.colour, rows: [] }); } g.cols[g.ci[ck]].rows.push(l); });
  const body = designs.map((g) => `<div class="pd-d"><span class="pd-lb">Design</span> <b class="pd-dn">${esc(g.design)}</b></div>
    <table class="pd-items"><thead><tr><th style="width:96px">Colour</th><th class="c" style="width:22px">#</th><th>Item</th><th class="r">Qty</th><th>Unit</th><th class="r">${rates ? 'Rate' : ''}</th><th class="r">${rates ? 'Amount' : ''}</th></tr></thead>
    ${g.cols.map((c) => { const sub = {}; let cAmt = 0;
      const isPcs = (u) => /^pcs$/i.test(String(u || '').trim());   // print positions (Front/Back/Dupatta) are the SAME garments → count pieces once, as the lot, not summed
      const lotField = Math.max(0, ...c.rows.map((l) => Number(l.lot_pcs ?? l.lotPcs ?? 0) || 0));
      const pcsQ = c.rows.filter((l) => isPcs(l.uom)).map((l) => Number(l.qty) || 0);
      const colLot = lotField > 0 ? lotField : (pcsQ.length ? Math.max(...pcsQ) : 0);
      c.rows.forEach((l) => { const q = Number(l.qty) || 0; if (!isPcs(l.uom)) { add(sub, l.uom, q); add(all, l.uom, q); } cAmt += Math.round(q * (Number(l.rate) || 0) * 100) / 100; }); amt += cAmt;   // audit #13: the total is the sum of the printed line amounts (each rounded to paise); pieces counted as the garment lot
      if (colLot > 0) { add(sub, 'PCS', colLot); add(all, 'PCS', colLot); }
      // A "garment set": 2+ print positions on the same garment with the price on ONE line (others ₹0) → one rate per garment.
      // (Each print rated on its own → per-item, shown as normal rows.) No stored field: it reads the pattern Ankit types.
      const pcsRows = c.rows.filter((l) => isPcs(l.uom)), ratedPcs = pcsRows.filter((l) => Number(l.rate) > 0);
      const isSet = rates && pcsRows.length >= 2 && ratedPcs.length <= 1;
      const setRate = (isSet && colLot > 0) ? Math.round(cAmt / colLot * 100) / 100 : null;
      const pic = c.rows.map((l) => photoFor(l)).find(Boolean) || PHOTOS[String(g.design).toUpperCase()] || '';
      return `<tbody class="pd-g"><tr><td class="pd-pic" rowspan="${c.rows.length + 1}">${pic ? `<img src="${esc(pic)}" alt="">` : ''}</td>
        <td colspan="6" class="pd-ch"><i class="pd-dot" style="background:${dotOf(c.colour)}"></i><b class="pd-cn">${esc(fmtName(c.colour))}</b>
          <span class="pd-sub">${qtyTxt(sub)}${isSet && setRate ? ' · ' + money(setRate) + '/garment' : ''}${rates && cAmt ? ' · ' + money(cAmt) : ''}</span></td></tr>
        ${c.rows.map((l) => { const q = Number(l.qty) || 0;
          return `<tr><td class="c">${++n}</td><td class="pd-it">${esc(fmtName(l.item))}${noCalc(l.remark) ? `<div class="pd-rm">${esc(noCalc(l.remark))}</div>` : ''}</td><td class="r"><b>${q3(q)}</b></td><td>${esc(unitText(l.uom || ''))}</td><td class="r">${rates ? (isSet && isPcs(l.uom) ? '' : (l.rate == null ? '—' : money(l.rate))) : ''}</td><td class="r">${rates ? (isSet && isPcs(l.uom) ? '<span class="pd-inset">in set</span>' : (l.rate == null ? '—' : money(q * (Number(l.rate) || 0)))) : ''}</td></tr>`; }).join('')}</tbody>`; }).join('')}</table>`).join('');
  return `<div class="po-doc"><div class="pd-frame"><img class="pd-wm" src="./ruh-logo.png" alt="">
    <table class="pd-head"><tr><td style="width:54px"><img src="./ruh-logo.png" alt="Ruh" style="width:44px;height:44px;object-fit:contain"></td>
      <td><div class="pd-h1">${esc(COMPANY.name)}</div><div class="pd-s">${esc(COMPANY.address)} · GSTIN ${esc(COMPANY.gstin)}</div></td>
      <td style="text-align:right"><div class="pd-lb">Purchase order</div><div class="pd-no">${esc(po)}</div><div class="pd-s">${dmy(h.date)}</div></td></tr></table>
    <table class="pd-meta"><tr>${[['Supplier', fmtName(h.sup)], ['Deliver by', dmy(h.exp)], ['Order by', fmtName(h.orderBy || '') || '-'], ['Made by', fmtName(h.by || '') || '-']]
      .map(([k, v]) => `<td><span class="pd-lb">${k}</span><b>${esc(v)}</b></td>`).join('')}</tr></table>
    ${body}
    <table class="pd-tot"><tr><td><span class="pd-lb">Total quantity</span><b>${qtyTxt(all)}</b></td>
      <td>${rates ? `<span class="pd-lb">Amount in words</span><span class="pd-w">${esc(amountInWords(amt))}</span>` : ''}</td>
      <td class="r">${rates ? `<span class="pd-lb">Total amount</span><b class="pd-amt">${money(amt)}</b>` : ''}</td></tr></table>
    <div class="pd-terms">${PO_TERMS.map((t, i) => `<div>${i + 1}. ${esc(t)}</div>`).join('')}</div>
    <table class="pd-sign"><tr><td><div class="ln"></div>Prepared by · ${esc(fmtName(h.by || ''))}</td><td><div class="ln"></div>Supplier acceptance</td>
      <td><div class="ln"></div>Authorised signatory · for ${esc(COMPANY.name)}</td></tr></table>
    <div class="pd-foot">RUH</div></div></div>`;
}
export const PO_DOC_CSS = `.po-doc{font-family:Inter,Arial,Helvetica,sans-serif;font-size:11px;color:#2b2421;background:#fffcf6;padding:10px;border-radius:8px;overflow-x:auto}
.pd-frame{position:relative;border:3px double #a8875a;padding:16px 18px}.pd-wm{position:absolute;right:18px;bottom:40px;width:170px;opacity:.035;pointer-events:none}
.po-doc table{width:100%;border-collapse:collapse}.po-doc td,.po-doc th{text-align:left;vertical-align:top;padding:0}
.pd-h1,.pd-no,.pd-dn,.pd-amt,.pd-w{font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif}
.pd-h1{font-size:17px;letter-spacing:.18em;text-transform:uppercase;color:#5e1828}.pd-s{color:#6f655d;font-size:9.5px;line-height:1.5;margin-top:2px}
.pd-lb{display:block;font-size:8.5px;letter-spacing:.14em;text-transform:uppercase;color:#8c7a5e}.pd-no{font-size:24px;font-weight:600;color:#5e1828;line-height:1.1}
.pd-meta{margin:12px 0;border-top:1px solid #a8875a;border-bottom:1px solid #a8875a}.pd-meta td{padding:7px 8px 7px 0;width:25%}.pd-meta b{font-size:12px}
.pd-d{margin-top:10px}.pd-d .pd-lb{display:inline}.pd-dn{font-size:20px;color:#5e1828;margin-left:6px}
.pd-items{margin-top:4px}.pd-items th{font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;color:#8c7a5e;font-weight:500;padding:5px;border-bottom:1px solid #a8875a}
.pd-items td{padding:4px 5px;vertical-align:middle}.pd-rm{font-size:8.5px;color:#8c7a5e;font-style:italic;margin-top:2px;white-space:normal;overflow-wrap:anywhere}.pd-inset{font-size:8.5px;color:#8c7a5e;font-style:italic}.pd-g{border-bottom:1px solid #e6dccb}.po-doc .r{text-align:right}.po-doc .c{text-align:center}
.pd-pic{width:96px;padding:6px 8px 6px 0!important;vertical-align:top!important}.pd-pic img{width:84px;height:105px;object-fit:cover;border:1px solid #a8875a;padding:2px;background:#fff}
.pd-ch{padding-top:8px!important}.pd-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:middle}
.pd-cn{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#5e1828}.pd-sub{float:right;color:#6f655d;font-size:10px}
.pd-tot{margin-top:12px;border-top:1px solid #a8875a;border-bottom:1px solid #a8875a}.pd-tot td{padding:8px 6px 8px 0;vertical-align:middle}.pd-tot b{font-size:12px}
.pd-w{font-style:italic;font-size:13px}.pd-amt{font-size:22px!important;color:#5e1828}
.pd-terms{margin-top:10px;font-size:9.5px;color:#6f655d;line-height:1.6}
.pd-sign{margin-top:34px}.pd-sign td{width:33%;text-align:center;font-size:9.5px;padding:0 8px}.pd-sign .ln{border-top:1px solid #8c7a5e;margin-bottom:4px}
.pd-foot{text-align:center;margin-top:14px;letter-spacing:.5em;font-size:10px;color:#a8875a}
.po-doc{container-type:inline-size;container-name:po}.pd-frame{min-width:min-content;box-sizing:border-box}.pd-items td,.pd-items th{white-space:nowrap}.pd-items .pd-it,.pd-items .pd-ch{white-space:normal;overflow-wrap:anywhere}
.pd-items .r,.pd-tot .r,.pd-sub{white-space:nowrap;font-variant-numeric:tabular-nums}.pd-items td:last-child,.pd-items th:last-child{padding-right:4px}
@container po (max-width:560px){.pd-frame{padding:10px 10px 12px;border-width:3px}.pd-wm{width:110px;right:10px}
.pd-head,.pd-head tbody,.pd-head tr{display:block}.pd-head td{display:inline-block;vertical-align:top}.pd-head td:nth-child(2){width:calc(100% - 60px)}
.pd-head td:last-child{display:block;text-align:left!important;margin-top:8px}.pd-h1{font-size:14px;letter-spacing:.12em}.pd-no{font-size:20px}
.pd-meta tr{display:grid;grid-template-columns:1fr 1fr}.pd-meta td{width:auto;padding:5px 6px 5px 0}.pd-meta b{font-size:11px}
.pd-items{font-size:10px}.pd-items th{font-size:7.5px;letter-spacing:.06em;padding:4px 3px}.pd-items td{padding:3px 3px}
.pd-items .c{display:none}.pd-pic{width:40px;padding:5px 5px 5px 0!important}.pd-pic img{width:34px;height:43px;padding:1px}.pd-items th:first-child{width:40px!important}
.pd-ch{padding-top:6px!important}.pd-cn{font-size:9.5px;letter-spacing:.08em}.pd-sub{float:none;display:block;text-align:right;font-size:9.5px;margin-top:2px}
.pd-dn{font-size:17px}.pd-tot,.pd-tot tbody,.pd-tot tr{display:block}.pd-tot td{display:block;padding:5px 0}.pd-tot td.r{text-align:right}.pd-w{font-size:12px}.pd-amt{font-size:20px!important}
.pd-sign{margin-top:26px}.pd-sign td{font-size:8px;padding:0 3px}.pd-terms{font-size:9px}}
@media print{.po-doc{container-type:normal}}`;
