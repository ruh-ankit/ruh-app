// Purchase bill entry — the sums, with no screen in them (so they can be tested alone: tests/po_bill_calc_test.mjs).
// The SERVER does the same sums again when the bill is saved (public.ruh_po_bill2_save) and its figures are the ones kept;
// this file only shows the person the same answer while typing.
//   line amount  = quantity × rate, less the line's own discount (rupees, or a percentage of the line)
//   bill discount = rupees or a percentage of all lines; shared over the lines by their amounts (the last line takes the paise left)
//   GST          = that amount × the rate picked on the line. Vendor in our state: half CGST, half SGST. Another state: IGST.
//                  A vendor with no GST number: no GST.
const r2 = (v) => Math.round((Number(v) || 0) * 100 + 1e-7) / 100;
const num = (v) => { const n = Number(String(v ?? '').trim()); return isFinite(n) && String(v ?? '').trim() !== '' ? n : 0; };

/** GST state codes (first two digits of a GST number) */
export const STATES = { '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan',
  '09': 'Uttar Pradesh', 10: 'Bihar', 11: 'Sikkim', 12: 'Arunachal Pradesh', 13: 'Nagaland', 14: 'Manipur', 15: 'Mizoram', 16: 'Tripura', 17: 'Meghalaya', 18: 'Assam', 19: 'West Bengal',
  20: 'Jharkhand', 21: 'Odisha', 22: 'Chhattisgarh', 23: 'Madhya Pradesh', 24: 'Gujarat', 26: 'Dadra & Nagar Haveli and Daman & Diu', 27: 'Maharashtra', 29: 'Karnataka', 30: 'Goa',
  31: 'Lakshadweep', 32: 'Kerala', 33: 'Tamil Nadu', 34: 'Puducherry', 35: 'Andaman & Nicobar', 36: 'Telangana', 37: 'Andhra Pradesh', 38: 'Ladakh' };
export const gstinClean = (v) => String(v ?? '').replace(/\s/g, '').toUpperCase();
export const gstinOk = (v) => /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gstinClean(v));
export const stateOf = (gstin) => { const g = gstinClean(gstin); return gstinOk(g) ? g.slice(0, 2) : ''; };
export const stateName = (code) => STATES[code] || STATES[String(Number(code))] || '';
export const hsnOk = (v) => /^(\d{4}|\d{6}|\d{8})$/.test(String(v ?? '').replace(/\s/g, ''));

/** one discount: { kind: 'rs' | 'pct', value } on a base amount → rupees (never more than the base) */
export function discOf(base, kind, value) {
  const v = num(value); if (!(v > 0)) return 0;
  return kind === 'pct' ? r2(base * Math.min(v, 100) / 100) : kind === 'rs' ? r2(v) : 0;
}
/** the other way of saying a discount, to show under the box: rupees ↔ per cent */
export function discOther(base, kind, value) {
  const d = discOf(base, kind, value); if (!(d > 0) || !(base > 0)) return '';
  return kind === 'pct' ? { rs: d } : { pct: Math.round(d / base * 1000) / 10 };
}

/** the whole bill. lines: [{ qty, rate, discKind, discValue, hsn, gst }] · billDisc: { kind, value } · reg: vendor has a GST number ·
 *  intra: vendor's state is ours. Returns per-line figures and the totals, and the GST split HSN-wise and rate-wise. */
export function billCalc(lines, billDisc, reg, intra) {
  const L = (lines || []).map((l) => { const qty = num(l.qty), rate = num(l.rate), gross = r2(qty * rate), disc = Math.min(gross, discOf(gross, l.discKind, l.discValue));
    return { qty, rate, gross, disc, net: r2(gross - disc), pct: reg ? num(l.gst) : 0, hsn: String(l.hsn ?? '').replace(/\s/g, '') }; });
  const sumNet = r2(L.reduce((a, l) => a + l.net, 0)), gross = r2(L.reduce((a, l) => a + l.gross, 0)), lineDisc = r2(L.reduce((a, l) => a + l.disc, 0));
  const bdisc = Math.min(sumNet, discOf(sumNet, billDisc && billDisc.kind, billDisc && billDisc.value));
  let last = -1; L.forEach((l, i) => { if (l.qty > 0) last = i; });
  let left = bdisc, taxable = 0, cgst = 0, sgst = 0, igst = 0;
  L.forEach((l, i) => {
    const share = !bdisc || !sumNet ? 0 : i === last ? left : Math.min(left, r2(bdisc * l.net / sumNet));
    left = r2(left - share); l.share = share; l.taxable = r2(l.net - share);
    if (intra) { const h = r2(l.taxable * l.pct / 200); l.gstAmt = r2(2 * h); cgst = r2(cgst + h); sgst = r2(sgst + h); }
    else { l.gstAmt = r2(l.taxable * l.pct / 100); igst = r2(igst + l.gstAmt); }
    taxable = r2(taxable + l.taxable);
  });
  const by = {};
  L.forEach((l) => { if (!(l.qty > 0)) return; const k = l.hsn + '|' + l.pct; const g = (by[k] = by[k] || { hsn: l.hsn, pct: l.pct, taxable: 0, gst: 0 }); g.taxable = r2(g.taxable + l.taxable); g.gst = r2(g.gst + l.gstAmt); });
  const gst = r2(cgst + sgst + igst);
  return { lines: L, gross, lineDisc, billDisc: bdisc, discount: r2(lineDisc + bdisc), taxable, cgst, sgst, igst, gst, total: r2(taxable + gst), split: Object.values(by) };
}
/** does the app's total agree with the total printed on the bill (within the allowed round-off)? */
export function billMatch(total, printed, limit = 1) {
  const p = num(printed); if (!(p > 0)) return { typed: false, ok: false, diff: 0 };
  const diff = r2(p - total); return { typed: true, ok: Math.abs(diff) <= limit + 1e-9, diff };
}
