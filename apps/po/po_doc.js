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
 *  Format of 27 Dec 2026 (Ankit: "make the PO look professional"; the 1 Dec cream / gold-frame page is replaced): white page, letterhead with the
 *  PO number box, supplier box + order box, ONE ruled table for the whole PO (design band → colour written once with its photo → items),
 *  totals box, amount in words, terms, 3 signatures. Same figures and rules as before (garment set, lot pieces counted once, no calc note). Not printed: lot pieces. */
const DOT = { RED: '#b3261e', MAROON: '#5e1828', CHERRY: '#8e1b2f', MUSTARD: '#c99a1d', YELLOW: '#e0b72b', BLACK: '#222', WHITE: '#f4f1ea', BLUE: '#2a4d8f', NAVY: '#1c2b4a', GREEN: '#2f6b46', PINK: '#d9779a', RANI: '#b0296b', PEACH: '#f0b79a', SKY: '#8ec5e8', FIROZA: '#1aa6b7', RAMA: '#0f7a6b', ORANGE: '#d2691e', PURPLE: '#6d4aa8', GREY: '#8c837b', BROWN: '#6b4a2f', BEIGE: '#d8c7a3', WINE: '#5e1828', TEAL: '#1f6f73' };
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
  const nCols = designs.reduce((a, g) => a + g.cols.length, 0), span = rates ? 7 : 5;
  const isPcs = (u) => /^pcs$/i.test(String(u || '').trim());   // print positions (Front/Back/Dupatta) are the SAME garments → count pieces once, as the lot, not summed
  const body = designs.map((g) => { const dq = {}; let dAmt = 0;
    const cols = g.cols.map((c) => { const sub = {}; let cAmt = 0;
      const lotField = Math.max(0, ...c.rows.map((l) => Number(l.lot_pcs ?? l.lotPcs ?? 0) || 0));
      const pcsQ = c.rows.filter((l) => isPcs(l.uom)).map((l) => Number(l.qty) || 0);
      const colLot = lotField > 0 ? lotField : (pcsQ.length ? Math.max(...pcsQ) : 0);
      c.rows.forEach((l) => { const q = Number(l.qty) || 0; if (!isPcs(l.uom)) { add(sub, l.uom, q); add(all, l.uom, q); add(dq, l.uom, q); } cAmt += Math.round(q * (Number(l.rate) || 0) * 100) / 100; }); amt += cAmt; dAmt += cAmt;   // audit #13: the total is the sum of the printed line amounts (each rounded to paise); pieces counted as the garment lot
      if (colLot > 0) { add(sub, 'PCS', colLot); add(all, 'PCS', colLot); add(dq, 'PCS', colLot); }
      // A "garment set": print positions on the same garment sharing ONE rate per garment (others "in set", ₹0). Some prints may
      // be marked "own rate" and sit outside the set. If the saved rows carry the in_set flag, read it per row; otherwise (old POs)
      // fall back to the pattern Ankit typed (2+ PCS prints, rate on one). Each print rated on its own → per-item, shown as rows.
      const pcsRows = c.rows.filter((l) => isPcs(l.uom)), ratedPcs = pcsRows.filter((l) => Number(l.rate) > 0);
      const hasFlag = c.rows.some((l) => l.inSet === true || l.inSet === false);
      const patternSet = rates && pcsRows.length >= 2 && ratedPcs.length <= 1;
      const rowInSet = (l) => (hasFlag ? l.inSet === true : isPcs(l.uom) && patternSet);   // with the saved flag a fabric line (mtr) can be in the set too   // this row is an in-set print (no own rate)
      const inSetRows = c.rows.filter(rowInSet);
      const isSet = rates && (hasFlag ? inSetRows.length >= 1 : patternSet);
      const setRate = !isSet ? null : (hasFlag ? (Number((inSetRows.find((l) => Number(l.rate) > 0) || {}).rate) || null) : (colLot > 0 ? Math.round(cAmt / colLot * 100) / 100 : null));
      const pic = c.rows.map((l) => photoFor(l)).find(Boolean) || PHOTOS[String(g.design).toUpperCase()] || '';
      // the colour's own total is written only when it says something the rows do not: 2+ items under one of several colours, or a garment set
      const subTxt = (c.rows.length > 1 && nCols > 1) || isSet ? [qtyTxt(sub), isSet && setRate ? money(setRate) + '/garment' : '', rates && cAmt && c.rows.length > 1 && nCols > 1 ? money(cAmt) : ''].filter(Boolean).map((x) => `<span>${x}</span>`).join('') : '';
      return c.rows.map((l, i) => { const q = Number(l.qty) || 0;
        return `<tr class="${i ? '' : 'pd-c1'}">${i ? '' : `<td class="pd-col" rowspan="${c.rows.length}"><div class="pd-ch"><i class="pd-dot" style="background:${dotOf(c.colour)}"></i><b class="pd-cn">${esc(fmtName(c.colour))}</b></div>${pic ? `<div class="pd-pic"><img src="${esc(pic)}" alt=""></div>` : ''}${subTxt ? `<div class="pd-sub">${subTxt}</div>` : ''}</td>`}
          <td class="c">${++n}</td><td class="pd-it">${esc(fmtName(l.item))}${l.vendorCode ? ` <span class="pd-vc">[${esc(l.vendorCode)}]</span>` : ''}${noCalc(l.remark) ? `<div class="pd-rm">${esc(noCalc(l.remark))}</div>` : ''}</td><td class="r"><b>${q3(q)}</b></td><td>${esc(unitText(l.uom || ''))}</td>${rates ? `<td class="r">${rowInSet(l) ? '' : (l.rate == null ? '—' : money(l.rate))}</td><td class="r">${rowInSet(l) ? '<span class="pd-inset">in set</span>' : (l.rate == null ? '—' : money(q * (Number(l.rate) || 0)))}</td>` : ''}</tr>`; }).join(''); }).join('');
    const vno = g.cols.map((c) => (c.rows.find((l) => l.vendorNo) || {}).vendorNo).find(Boolean);
    return `<tbody class="pd-g"><tr class="pd-d"><td colspan="${span}"><span class="pd-lb">Design</span> <b class="pd-dn">${esc(fmtName(g.design))}</b>${vno ? ` <span class="pd-vn">· Vendor ${esc(vno)}</span>` : ''}${designs.length > 1 ? `<span class="pd-ds">${qtyTxt(dq)}${rates && dAmt ? ' · ' + money(dAmt) : ''}</span>` : ''}</td></tr>${cols}</tbody>`; }).join('');
  const si = (d.supplierInfo || []).find((x) => String(x.name || '').toUpperCase() === String(h.sup || '').toUpperCase()) || {};   // printed only when it is saved on the supplier's card
  const supMore = [si.address, si.gstin ? 'GSTIN ' + si.gstin : '', [si.contact, si.phone].filter(Boolean).join(' · ')].filter(Boolean).map((x) => `<div class="pd-s">${esc(x)}</div>`).join('');
  return `<div class="po-doc"><div class="pd-frame">
    <table class="pd-head"><tr><td class="pd-logo"><img src="./ruh-logo.png" alt="Ruh"></td>
      <td class="pd-co"><div class="pd-h1">${esc(COMPANY.name)}</div><div class="pd-s">${esc(COMPANY.address)}</div><div class="pd-s">GSTIN ${esc(COMPANY.gstin)}</div></td>
      <td class="pd-tb"><div class="pd-tt">Purchase Order</div><div class="pd-no">${esc(po)}</div><div class="pd-s">Date · <b>${dmy(h.date)}</b></div></td></tr></table>
    <table class="pd-meta"><tr><td class="pd-box"><span class="pd-lb">Supplier</span><b class="pd-sn">${esc(fmtName(h.sup))}</b>${supMore}</td>
      <td class="pd-box"><table class="pd-kv">${[['Deliver by', dmy(h.exp)], ['Order by', fmtName(h.orderBy || '') || '-'], ['Made by', fmtName(h.by || '') || '-']].map(([k, v]) => `<tr><td><span class="pd-lb">${k}</span></td><td><b>${esc(v)}</b></td></tr>`).join('')}</table></td></tr></table>
    <table class="pd-items"><thead><tr><th class="pd-colh">Colour</th><th class="c">#</th><th>Item</th><th class="r">Qty</th><th>Unit</th>${rates ? '<th class="r">Rate</th><th class="r">Amount</th>' : ''}</tr></thead>${body}</table>
    <table class="pd-tot"><tr><td class="pd-wd">${rates ? `<span class="pd-lb">Amount in words</span><span class="pd-w">${esc(amountInWords(amt))}</span>` : ''}</td>
      <td class="pd-tbx"><table class="pd-kv"><tr><td><span class="pd-lb">Total quantity</span></td><td class="r"><b>${qtyTxt(all)}</b></td></tr>${rates ? `<tr class="pd-gt"><td><span class="pd-lb">Total amount</span></td><td class="r"><b class="pd-amt">${money(amt)}</b></td></tr>` : ''}</table></td></tr></table>
    <div class="pd-terms"><span class="pd-lb">Terms</span>${PO_TERMS.map((t, i) => `<div>${i + 1}. ${esc(t)}</div>`).join('')}</div>
    <table class="pd-sign"><tr><td><div class="ln"></div>Prepared by · ${esc(fmtName(h.by || ''))}</td><td><div class="ln"></div>Supplier acceptance</td>
      <td><div class="ln"></div>Authorised signatory · for ${esc(COMPANY.name)}</td></tr></table>
    <div class="pd-foot">Ruh · ${esc(COMPANY.name)} · Purchase order ${esc(po)}</div></div></div>`;
}
export const PO_DOC_CSS = `.po-doc{font-family:Inter,Arial,Helvetica,sans-serif;font-size:11px;color:var(--ink,#14211E);background:#fff;padding:10px;border-radius:8px;overflow-x:auto;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pd-frame{position:relative;border:1px solid var(--edge,#DCD9CA);border-top:4px solid var(--maroon,#0F3B33);padding:18px 20px 14px}
.po-doc table{width:100%;border-collapse:collapse}.po-doc td,.po-doc th{text-align:left;vertical-align:top;padding:0}
.pd-h1,.pd-no,.pd-amt{font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif}
.pd-logo{width:58px}.pd-logo img{width:48px;height:48px;object-fit:contain;display:block}
.pd-h1{font-size:21px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--maroon,#0F3B33);line-height:1.1}.pd-s{color:var(--mute,#56645F);font-size:9.5px;line-height:1.5;margin-top:1px}.pd-s b{color:var(--ink,#14211E)}
.pd-lb{display:block;font-size:8px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute,#56645F);font-weight:600}
.pd-tb{width:200px;text-align:right!important}.pd-tt{display:inline-block;background:var(--maroon,#0F3B33);color:#fff;font-size:9.5px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;padding:4px 10px}
.pd-no{font-size:25px;font-weight:700;color:var(--maroon,#0F3B33);line-height:1.15;margin-top:4px}
.pd-meta{margin:14px 0 12px;border-collapse:separate!important;border-spacing:0}.pd-box{width:50%;border:1px solid var(--edge,#DCD9CA);background:var(--ivory,#F6F2E8);padding:9px 12px!important}.pd-box+.pd-box{border-left:0}
.pd-sn{display:block;font-size:14px;margin-top:2px}.pd-kv td{padding:2px 0!important;vertical-align:baseline!important}.pd-kv td:first-child{width:92px}.pd-kv b{font-size:11.5px}
.pd-items{border:1px solid var(--edge,#DCD9CA)}.pd-items th{background:var(--maroon,#0F3B33);color:#fff;font-size:8.5px;letter-spacing:.1em;text-transform:uppercase;font-weight:600;padding:6px 8px}
.pd-items td{padding:5px 8px;vertical-align:middle;border-top:1px solid var(--tint,#F1EDE2)}.pd-colh{width:112px}
.pd-d td{background:var(--tint,#F1EDE2);border-top:1px solid var(--edge,#DCD9CA)!important;padding:5px 8px!important}.pd-d .pd-lb{display:inline}.pd-dn{font-size:13px;color:var(--maroon,#0F3B33);margin-left:6px;letter-spacing:.02em}.pd-ds{float:right;color:var(--mute,#56645F);font-size:10px}.pd-vn{color:var(--mute,#56645F);font-size:10px;font-weight:600}.pd-vc{color:var(--maroon,#0F3B33);font-size:9px;font-weight:600}
.pd-col{vertical-align:top!important;border-right:1px solid var(--tint,#F1EDE2)}.pd-ch{white-space:nowrap}.pd-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:middle;border:1px solid rgba(0,0,0,.15)}
.pd-cn{font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--ink,#14211E)}.pd-sub{color:var(--mute,#56645F);font-size:9px;margin-top:3px}.pd-sub span{display:block;white-space:nowrap}
.pd-pic{margin-top:5px}.pd-pic img{width:84px;height:105px;object-fit:cover;border:1px solid var(--edge,#DCD9CA);background:#fff;display:block}
.pd-rm{font-size:8.5px;color:var(--mute,#56645F);font-style:italic;margin-top:2px;white-space:normal;overflow-wrap:anywhere}.pd-inset{font-size:8.5px;color:var(--mute,#56645F);font-style:italic}.po-doc .r{text-align:right}.po-doc .c{text-align:center}.pd-items .c{width:22px;color:var(--mute,#56645F)}
.pd-tot{margin-top:12px}.pd-wd{vertical-align:middle!important;padding-right:14px!important}.pd-w{display:block;font-size:11.5px;font-weight:600;margin-top:2px}
.pd-tbx{width:270px;border:1px solid var(--edge,#DCD9CA);padding:6px 12px!important}.pd-tbx .pd-kv td{padding:4px 0!important;vertical-align:middle!important}.pd-tbx .pd-kv td:first-child{width:auto}
.pd-gt td{border-top:1px solid var(--edge,#DCD9CA)}.pd-amt{font-size:21px!important;color:var(--maroon,#0F3B33);font-weight:700}
.pd-terms{margin-top:12px;font-size:9.5px;color:var(--mute,#56645F);line-height:1.6}.pd-terms .pd-lb{margin-bottom:2px}
.pd-sign{margin-top:44px}.pd-sign td{width:33%;text-align:center;font-size:9.5px;padding:0 10px}.pd-sign .ln{border-top:1px solid var(--mute,#56645F);margin-bottom:4px}
.pd-foot{text-align:center;margin-top:16px;padding-top:7px;border-top:1px solid var(--tint,#F1EDE2);font-size:8.5px;letter-spacing:.08em;color:var(--mute,#56645F)}
.po-doc{container-type:inline-size;container-name:po}.pd-frame{min-width:min-content;box-sizing:border-box}.pd-items td,.pd-items th{white-space:nowrap}.pd-items .pd-it,.pd-items .pd-col{white-space:normal;overflow-wrap:anywhere}
.pd-items .r,.pd-tot .r,.pd-sub,.pd-ds{font-variant-numeric:tabular-nums}.pd-items .r,.pd-tot .r{white-space:nowrap}
@container po (max-width:560px){.pd-frame{padding:12px 10px}
.pd-head,.pd-head tbody,.pd-head tr{display:block}.pd-head td{display:inline-block;vertical-align:top}.pd-logo{width:46px}.pd-logo img{width:38px;height:38px}.pd-head .pd-co{width:calc(100% - 52px)}
.pd-head .pd-tb{display:block;width:auto;text-align:left!important;margin-top:10px}.pd-h1{font-size:16px}.pd-no{font-size:21px}
.pd-meta,.pd-meta>tbody,.pd-meta>tbody>tr{display:block}.pd-box{display:block;width:auto;box-sizing:border-box}.pd-box+.pd-box{border-left:1px solid var(--edge,#DCD9CA);border-top:0}
.pd-items{font-size:10px}.pd-items th{font-size:7.5px;letter-spacing:.04em;padding:5px 4px}.pd-items td{padding:4px 4px}
.pd-items .c{display:none}.pd-colh{width:62px}.pd-ch{white-space:normal}.pd-cn{font-size:9px;letter-spacing:0}.pd-dot{margin-right:3px}.pd-pic img{width:44px;height:55px}
.pd-ds{float:none;display:block;margin-top:1px}
.pd-tot,.pd-tot>tbody,.pd-tot>tbody>tr{display:block}.pd-wd,.pd-tbx{display:block;width:auto;box-sizing:border-box}.pd-wd{padding:0 0 8px!important}.pd-amt{font-size:19px!important}
.pd-sign{margin-top:32px}.pd-sign td{font-size:8px;padding:0 3px}.pd-terms{font-size:9px}}
@media print{.po-doc{container-type:normal;padding:0}}`;
