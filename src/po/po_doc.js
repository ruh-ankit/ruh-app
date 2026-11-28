// Purchase Order document (live buildPOHtml_): Ruh logo, company, supplier, lines with photo, lot / main-item totals,
// amount in words (Indian style), terms and signature lines. Built on the phone from the PO data the server already sent,
// so it opens at once; Print / PDF uses the phone's own print. Rates and amounts only when the server sent them (rates tick).
export const COMPANY = { name: 'SHREE BALAJI', address: '12, Sir Hariram Goenka Street, 3rd Floor, Kolkata - 700 007', gstin: '19AFWPA1706Q1ZW' };
export const PO_TERMS = [
  'Please mention the PO No. on every challan and invoice.',
  "Goods must match the approved design, colour and quality. Rejected goods will be returned at the supplier's cost.",
  'Delivery is expected on or before the Expected Delivery date mentioned above.',
];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dmy = (d) => { if (!d) return '-'; const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return String(d).slice(8, 10) + '-' + m[Number(String(d).slice(5, 7)) - 1] + '-' + String(d).slice(0, 4); };
const q3 = (n) => (Math.round((Number(n) || 0) * 1000) / 1000).toLocaleString('en-IN');
const money = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
const qtyTxt = (m) => Object.keys(m).map((u) => q3(m[u]) + (u === '-' ? '' : ' ' + esc(u))).join(' &amp; ');

/** the PO as HTML (one .po-doc block). d = PO data from the server, po = PO number */
export function poDocHtml(d, po) {
  const rows = (d.lines || []).filter((l) => l.po === po);
  if (!rows.length) return '';
  const h = rows[0], rates = d.rates && rows.some((l) => l.rate != null);
  const info = (d.supplierInfo || []).find((s) => String(s.name).toUpperCase() === String(h.sup).toUpperCase()) || {};
  const supTxt = [info.address, info.gstin ? 'GSTIN: ' + info.gstin : '', [info.contact, info.phone].filter(Boolean).join(' · ')].filter(Boolean)
    .map((s) => `<div class="pd-s">${esc(s)}</div>`).join('');
  const m0 = (n) => (rates ? money(n) : '');
  const img = (l, w, ht) => (l.img ? `<img src="${esc(l.img)}" alt="" style="width:${w}px;height:${ht}px;object-fit:cover;border-radius:4px">` : '');
  const all = {}; let amt = 0, body = '', lotTxt = '', lotNote = '', tot = '';
  const add = (m, u, q) => { u = String(u || '').trim() || '-'; m[u] = (m[u] || 0) + q; };
  const isLot = rows.some((l) => Number(l.lotPcs) > 0);
  if (isLot) {
    const groups = [], gi = {};
    rows.forEach((l) => { const k = String(l.design).toUpperCase() + '|' + String(l.colour).toUpperCase();
      if (!(k in gi)) { gi[k] = groups.length; groups.push({ rows: [], lot: 0 }); } const g = groups[gi[k]]; g.rows.push(l); g.lot = Math.max(g.lot, Number(l.lotPcs) || 0); });
    let n = 0, lotSum = 0;
    groups.forEach((g) => {
      lotSum += g.lot;
      const gAmt = g.rows.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
      body += `<tbody class="pd-g"><tr class="pd-gh"><td class="pd-pic" rowspan="${g.rows.length + 1}">${g.rows.map((l) => img(l, 96, 120)).find(Boolean) || '<div class="pd-nopic">No photo</div>'}</td>
        <td colspan="5"><b class="pd-gt">${esc(g.rows[0].design)} · ${esc(g.rows[0].colour)}</b> Lot <b>${q3(g.lot)} PCS</b> · ${g.rows.length} part${g.rows.length > 1 ? 's' : ''}</td>
        <td class="r">${rates && gAmt ? '₹ ' + money(gAmt) : ''}</td></tr>`;
      g.rows.forEach((l) => { const q = Number(l.qty) || 0, a = q * (Number(l.rate) || 0); add(all, l.uom, q); amt += a;
        body += `<tr><td class="c">${++n}</td><td><b>${esc(l.item)}</b></td><td>${esc(l.remark || '')}</td><td class="r"><b>${q3(q)}</b></td><td>${esc(l.uom || '')}</td>
          <td class="r">${rates ? m0(l.rate) + ' / ' + m0(a) : ''}</td></tr>`; });
      body += '</tbody>';
    });
    lotTxt = q3(lotSum) + ' PCS'; lotNote = groups.map((g) => esc(g.rows[0].colour) + ' ' + q3(g.lot)).join(' · ');
    tot = `<tr class="pd-t"><td colspan="4" class="r">LOT TOTAL</td><td colspan="3" class="r">${lotTxt}</td></tr>
      <tr class="pd-t"><td colspan="4" class="r">ALL PARTS</td><td colspan="3" class="r">${qtyTxt(all)}</td></tr>`;
  } else {
    const mi = mainIndexes(rows), lotU = {}, other = {}, lotItems = [];
    body = rows.map((l, i) => { const q = Number(l.qty) || 0, a = q * (Number(l.rate) || 0); add(all, l.uom, q); amt += a;
      if (mi.includes(i)) { add(lotU, l.uom, q); if (!lotItems.includes(l.item)) lotItems.push(l.item); } else add(other, l.uom, q);
      return `<tr><td class="c">${i + 1}</td><td class="c">${img(l, 72, 90)}</td><td>${esc(l.design)}</td><td>${esc(l.colour)}</td>
        <td><b>${esc(l.item)}</b>${mi.includes(i) ? ' <b style="color:#a07a3c">(Main)</b>' : ''}</td><td>${esc(l.remark || '')}</td>
        <td class="r"><b>${q3(q)}</b></td><td>${esc(l.uom || '')}</td><td class="r">${m0(l.rate)}</td><td class="r">${m0(a)}</td></tr>`; }).join('');
    if (mi.length) { lotTxt = qtyTxt(lotU); lotNote = lotItems.map(esc).join(', '); }
    const tr = (lb, q) => `<tr class="pd-t"><td colspan="6" class="r">${lb}</td><td colspan="2" class="r">${q}</td><td></td><td></td></tr>`;
    tot = !mi.length ? tr('TOTAL', qtyTxt(all)) : tr('LOT TOTAL', lotTxt) + (Object.keys(other).length ? tr('OTHER ITEMS', qtyTxt(other)) : '');
  }
  return `<div class="po-doc">
    <table class="pd-head"><tr><td style="width:70px"><img src="./ruh-logo.png" alt="Ruh" style="width:60px;height:60px;object-fit:contain"></td>
      <td><div class="pd-h1">${esc(COMPANY.name)}</div><div class="pd-s">${esc(COMPANY.address)}<br><b>GSTIN:</b> ${esc(COMPANY.gstin)}</div>
        <div style="margin-top:6px;font-weight:bold;letter-spacing:1px">PURCHASE ORDER</div></td>
      <td style="text-align:right"><div class="pd-no">${esc(po)}</div><div class="pd-s">PO Date: ${dmy(h.date)}</div></td></tr></table>
    <div class="pd-bar"></div>
    <table class="pd-meta"><tr><td class="k">Supplier</td><td class="v">${esc(h.sup)}${supTxt}</td><td class="k">Expected Delivery</td><td class="v">${dmy(h.exp)}</td></tr>
      <tr><td class="k">PO No.</td><td class="v">${esc(po)}</td><td class="k">Created By</td><td class="v">${esc(h.by || '')}</td></tr>
      <tr><td class="k">Lot Qty</td><td class="v">${lotTxt ? lotTxt + (lotNote ? ` <span style="font-weight:normal;color:#777">(${lotNote})</span>` : '') : '-'}</td>
        ${h.orderBy ? `<td class="k">Order By</td><td class="v">${esc(h.orderBy)}</td>` : '<td></td><td></td>'}</tr></table>
    <table class="pd-items">${isLot ? '<thead><tr><th>Photo</th><th class="c">#</th><th>Part / Item</th><th>Remark</th><th class="r">Qty</th><th>UOM</th><th class="r">' + (rates ? 'Rate / Amount' : '') + '</th></tr></thead>'
      : `<tr><th class="c">#</th><th>Image</th><th>Design No</th><th>Colour</th><th>Item</th><th>Remark</th><th class="r">Qty</th><th>UOM</th><th class="r">${rates ? 'Rate' : ''}</th><th class="r">${rates ? 'Amount' : ''}</th></tr>`}
      ${body}<tbody>${tot}${rates ? `<tr class="pd-t"><td colspan="${isLot ? 4 : 6}" class="r">TOTAL AMOUNT</td><td colspan="${isLot ? 3 : 4}" class="r">₹ ${money(amt)}</td></tr>` : ''}</tbody></table>
    ${rates ? `<div class="pd-words"><span>Amount in words:</span> ${esc(amountInWords(amt))}</div>` : ''}
    <div class="pd-terms"><b>Terms &amp; Conditions</b><ol>${PO_TERMS.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>
    <table class="pd-sign"><tr><td><div class="ln"></div>Prepared by: ${esc(h.by || '')}</td><td><div class="ln"></div>Supplier Acceptance</td>
      <td><div class="ln"></div>Authorised Signatory<br><span style="color:#777">for ${esc(COMPANY.name)}</span></td></tr></table></div>`;
}
export const PO_DOC_CSS = `.po-doc{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#222;background:#fff;padding:14px;border-radius:8px;overflow-x:auto}
.po-doc table{width:100%;border-collapse:collapse}.po-doc td,.po-doc th{text-align:left;vertical-align:top;padding:0}
.pd-h1{font-size:20px;letter-spacing:2px;font-family:Georgia,serif}.pd-s{color:#555;font-size:10px;line-height:1.5;margin-top:2px}
.pd-no{font-size:15px;font-weight:bold;color:#a07a3c}.pd-bar{border-top:3px solid #1F1A17;margin:10px 0 12px}
.pd-meta td{padding:3px 5px}.pd-meta .k{color:#777;width:100px}.pd-meta .v{font-weight:bold}
.pd-items{margin-top:10px}.pd-items th{background:#1F1A17;color:#fff;padding:5px;font-size:10px}.pd-items td{border-bottom:1px solid #ddd;padding:5px;vertical-align:middle}
.po-doc .r{text-align:right}.po-doc .c{text-align:center}.pd-t td{font-weight:bold;background:#f6f3ee;padding:6px 5px}
.pd-gh td{background:#f6f3ee}.pd-gt{font-size:12px;margin-right:8px}.pd-pic{width:104px;padding:6px!important;background:#fff}
.pd-nopic{width:96px;height:120px;border:1px dashed #ccc;border-radius:4px;color:#aaa;display:flex;align-items:center;justify-content:center;font-size:10px}
.pd-words{margin-top:8px;font-weight:bold}.pd-words span{color:#777;font-weight:normal}
.pd-terms{margin-top:8px;padding:8px 10px;border:1px solid #e3ded3;border-radius:6px;font-size:10px;color:#444}.pd-terms ol{margin:4px 0 0 16px;padding:0}
.pd-sign{margin-top:30px}.pd-sign td{width:33%;text-align:center;font-size:10px;padding:0 8px}.pd-sign .ln{border-top:1px solid #999;margin-bottom:4px}`;
