// Expand's GST registers -> one common row shape for erp.gst_lines (25 Dec 2026): GSTR Domestic Sales, GSTR Sales Return, GSTR-2 Purchase (RCM / non-RCM), GSTR Debit Note.
// Each is known by its own column heads, never by the file name. These rows are a GST register beside the books: nothing here changes sales, returns or purchases in the books.
// DATES: Expand writes dd/mm/yyyy as text. Excel turns a date whose day is 12 or less into a real date with day and month swapped (1 April becomes 4 January)
// and leaves the others as text. So in a column that still has text dates, every real-date cell is swapped back. A column with only real dates is right as it is.
const norm = (h) => String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, '');
const str = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const num = (x) => { if (typeof x === 'number') return isFinite(x) ? x : 0; const t = str(x).replace(/,/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? +t : 0; };
const r2 = (x) => Math.round(x * 100) / 100;
const p2 = (n) => String(n).padStart(2, '0');
const GST_HEADS = [['sales', ['invnum', 'invdate', 'taxablevalue', 'prodhsncode', 'typeofsupply']], ['return', ['creditnoteno', 'creditnotedate', 'taxablevalue']],
  ['purchase', ['invnum', 'invrcvdate', 'itc', 'composition']], ['debit', ['billnum', 'docrefnum', 'prodassessablevalue', 'igstper']]];

/** which GST register a file is ('' when it is none), and where its head row sits */
export function gstHead(tables) {
  for (const t of (tables || [])) for (let i = 0; i < Math.min(6, (t.rows || []).length); i++) {
    const k = (t.rows[i] || []).map(norm), set = new Set(k); if (set.size < 4) continue;
    const hit = GST_HEADS.find((g) => g[1].every((h) => set.has(h))); if (hit) return { kind: hit[0], rows: t.rows, h: i, heads: k }; }
  return null;
}
export const gstKind = (tables) => { const g = gstHead(tables); return g ? g.kind : ''; };

const TXT = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/, ISO = /^(\d{4})-(\d{2})-(\d{2})/;
const serial = (v) => { const n = typeof v === 'number' ? v : /^\d{5}(\.\d+)?$/.test(str(v)) ? +str(v) : NaN; if (!(n > 30000 && n < 80000)) return null;
  const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
/** reads one date column of the whole file -> a function cell -> 'yyyy-mm-dd' ('' when it is no date) */
export function dateReader(rows, h, c) {
  let hasText = false; if (c >= 0) for (let i = h + 1; i < rows.length && !hasText; i++) if (TXT.test(str((rows[i] || [])[c]))) hasText = true;
  return (v) => { if (v == null || v === '') return '';
    let y, m, d; const s = str(v), t = TXT.exec(s), iso = ISO.exec(s);
    if (t) { d = +t[1]; m = +t[2]; y = +t[3]; }
    else { const p = v instanceof Date ? [v.getFullYear(), v.getMonth() + 1, v.getDate()] : iso ? [+iso[1], +iso[2], +iso[3]] : serial(v); if (!p) return '';
      [y, m, d] = p; if (hasText && d <= 12) [m, d] = [d, m]; }
    return y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${p2(m)}-${p2(d)}` : ''; };
}

/** smart_read tables -> { kind, from, to, rows: [{ key, no, date, party, gstin, state, pos, hsn, sku, qty, uom, taxable, igst, cgst, sgst, rate, ref, ref_date, itc, d }] , bad } or null */
export function parseGst(tables) {
  const g = gstHead(tables); if (!g) return null; const { kind, rows, h, heads } = g;
  const col = (...names) => { for (const n of names) { const i = heads.indexOf(norm(n)); if (i >= 0) return i; } return -1; };
  const C = { sales: { no: col('INVNUM'), date: col('INVDATE'), party: col('CONTACTNAME'), gstin: col('GSTN'), state: col('STATE'), pos: col('POS'), hsn: col('PRODHSNCODE'), sku: col('PRODNUM'), qty: col('QTY'), uom: col('UOMNAME'),
      taxable: col('TAXABLEVALUE'), igst: col('IGST'), cgst: col('CGST'), sgst: col('SGST'), rate: col('GSTRATE'), ex: { supply: col('TYPEOFSUPPLY'), ctype: col('CONTACTTYPES'), ptype: col('PRODTYPENAME'), ewb: col('EWBNUM'), lr: col('LRNUM'), tr: col('TRANSPORTERNAME'), sale: col('TYPEOFSALE') } },
    return: { no: col('CREDITNOTENO'), date: col('CREDITNOTEDATE'), party: col('CONTACTNAME'), gstin: col('GSTN'), state: col('STATE'), pos: col('POS'), hsn: col('PRODHSNCODE'), sku: -1, qty: col('QTY'), uom: col('UOMNAME'),
      taxable: col('TAXABLEVALUE'), igst: col('IGST'), cgst: col('CGST'), sgst: col('SGST'), irate: col('IGSTRATE'), crate: col('CGSTRATE'), ref: col('Invoice No'), refd: col('Invoice Date'), ex: { value: col('CREDITNOTEVALUE') } },
    purchase: { no: col('INVNUM'), date: col('INVDATE'), party: col('CONTACTNAME'), gstin: col('GSTN'), state: col('STATE'), pos: col('POS'), hsn: col('PRODHSNCODE'), sku: -1, qty: col('QTY'), uom: col('UOMNAME'),
      taxable: col('TAXABLEVALUE'), igst: col('IGST'), cgst: col('CGST'), sgst: col('SGST'), irate: col('IGSTRATE'), crate: col('CGSTRATE'), itc: col('ITC'), ex: { nature: col('NATURE'), doc: col('DOCNUM'), acc: col('ACCOUNTNAME'), comp: col('COMPOSITION'), rcm: col('RCM'), value: col('INVVALUE') }, exd: { rcv: col('INVRCVDATE') } },
    debit: { no: col('BILLNUM'), date: col('BILLDATE'), party: col('Contact'), gstin: -1, state: -1, pos: -1, hsn: col('HSNCODE'), sku: col('Product Number'), qty: col('PRODDOCQTY'), uom: col('UOMNAME'),
      taxable: col('PRODASSESSABLEVALUE'), igst: col('IGST'), cgst: col('CGST'), sgst: col('SGST'), irate: col('IGSTPER'), crate: col('CGSTPER'), ref: col('DOCREFNUM'), refd: col('DOCREFDATE'), ex: { vtype: col('VOUCHERTYPENAME'), voucher: col('VOUCHERNUMBER'), supply: col('TYPEOFSUPPLY'), status: col('STATUS'), name: col('Product Name') } } }[kind];
  const dMain = dateReader(rows, h, C.date), dRef = dateReader(rows, h, C.refd == null ? -1 : C.refd), dEx = {}; for (const k of Object.keys(C.exd || {})) dEx[k] = dateReader(rows, h, C.exd[k]);
  const at = (r, c) => (c >= 0 ? r[c] : ''), out = [], seen = new Map(); let bad = 0, from = '', to = '';
  for (let i = h + 1; i < rows.length; i++) { const r = rows[i] || []; const no = str(at(r, C.no)), party = str(at(r, C.party)); if (!no && !party) continue;
    const date = dMain(at(r, C.date)); if (!no || !date) { bad++; continue; }
    const igst = num(at(r, C.igst)), cgst = num(at(r, C.cgst)), sgst = num(at(r, C.sgst));
    const rate = C.rate != null && C.rate >= 0 ? num(at(r, C.rate)) : (num(at(r, C.irate)) || 2 * num(at(r, C.crate)));
    const hsn = str(at(r, C.hsn)), sku = str(at(r, C.sku)).toUpperCase();
    const base = kind === 'sales' ? `${no}|${sku}` : kind === 'return' ? `${no}|${hsn}|${rate}` : kind === 'purchase' ? `${party.toUpperCase()}|${no}|${hsn}|${rate}` : `${no}|${sku}`;
    const n = (seen.get(base) || 0) + 1; seen.set(base, n);
    const d = {}; for (const k of Object.keys(C.ex || {})) { const v = str(at(r, C.ex[k])); if (v && v !== '0') d[k] = k === 'value' ? num(v) : v.slice(0, 80); }
    for (const k of Object.keys(dEx)) { const v = dEx[k](at(r, C.exd[k])); if (v) d[k] = v; }
    out.push({ key: (n > 1 ? `${base}|#${n}` : base).slice(0, 380), no, date, party, gstin: str(at(r, C.gstin)).toUpperCase(), state: str(at(r, C.state)), pos: str(at(r, C.pos)), hsn, sku, qty: num(at(r, C.qty)), uom: str(at(r, C.uom)),
      taxable: r2(num(at(r, C.taxable))), igst: r2(igst), cgst: r2(cgst), sgst: r2(sgst), rate, ref: C.ref != null ? str(at(r, C.ref)) : '', ref_date: C.refd != null ? dRef(at(r, C.refd)) : '', itc: C.itc != null ? str(at(r, C.itc)) : '', d });
    if (!from || date < from) from = date; if (!to || date > to) to = date; }
  return out.length ? { kind, from, to, rows: out, bad } : null;
}
