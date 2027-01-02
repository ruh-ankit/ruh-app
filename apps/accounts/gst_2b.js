// GSTR-2B from gst.gov.in (Returns › GSTR-2B › Generate Excel): the sheet "B2B" -> one row per supplier invoice;
// the sheet "B2B-CDNR" -> one row per supplier credit note or debit note.
// The sheet is known by its own column heads, never by the file name. Its heads sit on TWO rows (a group name above,
// the column name below), so each column is named by the lower cell, or the upper one when the lower is blank.
// An invoice with several GST rates comes as several rows: they are added up into one row here.
// The month is read from the "GSTR-1/IFF/GSTR-5 Period" column (the month most rows carry), else from the file name
// (MMYYYY_<GSTIN>_GSTR2B_...), else the person picks it on the screen. Nothing here changes any saved figure.
import { dateReader } from './gst_files.js';

const norm = (h) => String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, '');
const str = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const num = (x) => { if (typeof x === 'number') return isFinite(x) ? x : 0; const t = str(x).replace(/[,₹]/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? +t : 0; };
const r2 = (x) => Math.round(x * 100) / 100;
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const GSTIN = /^[0-9]{2}[A-Z0-9]{13}$/;

/** "Oct'26", "Oct-2026", "October 2026", "102026" -> '2026-10' ('' when it is no month) */
export function periodOf(v) {
  const s = str(v).toLowerCase(); let m = /^([a-z]{3})[a-z]*[\s'’\-./]*(\d{2}|\d{4})$/.exec(s);
  if (m && MON[m[1]]) { const y = m[2].length === 2 ? 2000 + +m[2] : +m[2]; return y >= 2017 && y <= 2100 ? `${y}-${String(MON[m[1]]).padStart(2, '0')}` : ''; }
  m = /^(0[1-9]|1[0-2])[\s\-./]?(20\d{2})$/.exec(s); return m ? `${m[2]}-${m[1]}` : '';
}

/** where the B2B sheet and its head rows are, or null when the file is not a GSTR-2B */
export function head2b(tables) {
  for (const t of (tables || [])) { const rows = t.rows || [];
    for (let i = 0; i < Math.min(12, rows.length); i++) { const a = (rows[i] || []).map(norm); if (!a.some((x) => x.startsWith('gstinofsupplier'))) continue;
      const b = (rows[i + 1] || []).map(norm), n = Math.max(a.length, b.length), heads = [];
      for (let c = 0; c < n; c++) heads.push(b[c] || a[c] || '');
      const has = (p) => heads.findIndex((h) => h.startsWith(p));
      if (has('invoicenumber') < 0 || has('taxablevalue') < 0 || has('integratedtax') < 0) continue;   // B2BA, CDNR and the others have other heads
      if (heads.some((h) => h.startsWith('originalinvoice') || h.startsWith('notenumber'))) continue;
      return { rows, h: b.some((x) => x.startsWith('invoicenumber')) ? i + 1 : i, heads, name: t.name || '' }; } }
  return null;
}
export const is2b = (tables) => !!head2b(tables);

/** The sheet "B2B-CDNR": the suppliers' credit notes and debit notes of the month (found in the real file of Oct 2026, 2 Jan 2027).
 *  A credit note takes input credit away; a debit note adds to it. Same two-row heads as B2B, with "Note number / Note type / Note date".
 *  The amendment sheets (B2BA, B2B-CDNRA: they start with "Original Details") are NOT read; their lines are only counted. */
export function notes2b(tables) {
  const out = new Map(); let amended = 0;
  for (const t of (tables || [])) { const rows = t.rows || [];
    for (let i = 0; i < Math.min(12, rows.length); i++) { const a = (rows[i] || []).map(norm), b = (rows[i + 1] || []).map(norm);
      const orig = a.some((x) => x.startsWith('invoicenumber') || x.startsWith('notetype') || x.startsWith('notenumber')) && a.some((x) => x.startsWith('gstinofsupplier')) && !(a[0] || '').startsWith('gstinofsupplier');
      if (orig) { for (let k = i + 2; k < rows.length; k++) if ((rows[k] || []).some((c) => GSTIN.test(str(c).toUpperCase()))) amended++; break; }
      if (!(a[0] || '').startsWith('gstinofsupplier') || !b.some((x) => x.startsWith('notenumber'))) continue;
      const n = Math.max(a.length, b.length), heads = []; for (let c = 0; c < n; c++) heads.push(b[c] || a[c] || '');
      const col = (...ps) => { for (const q of ps) { const j = heads.findIndex((x) => x.startsWith(q)); if (j >= 0) return j; } return -1; };
      const C = { gstin: col('gstinofsupplier'), name: col('tradelegalname', 'tradename', 'legalname'), no: col('notenumber'), type: col('notetype'), date: col('notedate'), value: col('notevalue'),
        pos: col('placeofsupply'), rcm: col('supplyattractreversecharge', 'reversecharge'), taxable: col('taxablevalue'), igst: col('integratedtax'), cgst: col('centraltax'), sgst: col('stateuttax', 'statetax'), cess: col('cess'), itc: col('itcavailability') };
      if (C.no < 0 || C.taxable < 0 || C.igst < 0) break;
      const dRead = dateReader(rows, i + 1, C.date), at = (r, c) => (c >= 0 ? r[c] : '');
      for (let k = i + 2; k < rows.length; k++) { const r = rows[k] || [], gstin = str(at(r, C.gstin)).toUpperCase(), no = str(at(r, C.no)); if (!GSTIN.test(gstin) || !no) continue;
        const type = /debit/i.test(str(at(r, C.type))) ? 'Debit Note' : 'Credit Note', key = gstin + '|' + no.toUpperCase() + '|' + type; let o = out.get(key);
        if (!o) { o = { gstin, name: str(at(r, C.name)).slice(0, 200), no: no.slice(0, 80), type, date: dRead(at(r, C.date)), value: r2(num(at(r, C.value))), pos: str(at(r, C.pos)).slice(0, 60),
          rcm: /^y/i.test(str(at(r, C.rcm))), taxable: 0, igst: 0, cgst: 0, sgst: 0, cess: 0, itc: str(at(r, C.itc)).slice(0, 20) }; out.set(key, o); }
        o.taxable = r2(o.taxable + num(at(r, C.taxable))); o.igst = r2(o.igst + num(at(r, C.igst))); o.cgst = r2(o.cgst + num(at(r, C.cgst))); o.sgst = r2(o.sgst + num(at(r, C.sgst))); o.cess = r2(o.cess + num(at(r, C.cess))); }
      break; } }
  return { notes: [...out.values()], amended };
}

/** smart_read tables (+ the file name) -> { period, gstin, rows: [{ gstin, name, no, type, date, value, pos, rcm, taxable, igst, cgst, sgst, cess, itc }], bad, lines, notes, amended } or null.
 *  rows = the invoices first, then the credit and debit notes (type 'Credit Note' / 'Debit Note'); notes = how many of the rows are notes. */
export function parse2b(tables, fileName = '') {
  const g = head2b(tables); if (!g) return null; const { rows, h, heads } = g;
  const col = (...ps) => { for (const p of ps) { const i = heads.findIndex((x) => x.startsWith(p)); if (i >= 0) return i; } return -1; };
  const C = { gstin: col('gstinofsupplier'), name: col('tradelegalname', 'tradename', 'legalname'), no: col('invoicenumber'), type: col('invoicetype'), date: col('invoicedate'), value: col('invoicevalue'),
    pos: col('placeofsupply'), rcm: col('supplyattractreversecharge', 'reversecharge'), taxable: col('taxablevalue'), igst: col('integratedtax'), cgst: col('centraltax'), sgst: col('stateuttax', 'statetax'),
    cess: col('cess'), per: col('gstr1iffgstr5period', 'gstr1gstr5period', 'gstr1period'), itc: col('itcavailability') };
  const dRead = dateReader(rows, h, C.date), at = (r, c) => (c >= 0 ? r[c] : ''), by = new Map(), pc = new Map(); let bad = 0, lines = 0;
  for (let i = h + 1; i < rows.length; i++) { const r = rows[i] || []; const gstin = str(at(r, C.gstin)).toUpperCase(), no = str(at(r, C.no)); if (!no && !GSTIN.test(gstin)) continue;   // a blank row or the Total row
    if (!GSTIN.test(gstin) || !no) { bad++; continue; } lines++;
    const type = str(at(r, C.type)).slice(0, 20), k = gstin + '|' + no.toUpperCase() + '|' + type; let o = by.get(k);
    if (!o) { o = { gstin, name: str(at(r, C.name)).slice(0, 200), no: no.slice(0, 80), type, date: dRead(at(r, C.date)), value: r2(num(at(r, C.value))), pos: str(at(r, C.pos)).slice(0, 60),
      rcm: /^y/i.test(str(at(r, C.rcm))), taxable: 0, igst: 0, cgst: 0, sgst: 0, cess: 0, itc: str(at(r, C.itc)).slice(0, 20) }; by.set(k, o); }
    o.taxable = r2(o.taxable + num(at(r, C.taxable))); o.igst = r2(o.igst + num(at(r, C.igst))); o.cgst = r2(o.cgst + num(at(r, C.cgst))); o.sgst = r2(o.sgst + num(at(r, C.sgst))); o.cess = r2(o.cess + num(at(r, C.cess)));
    const p = periodOf(at(r, C.per)); if (p) pc.set(p, (pc.get(p) || 0) + 1); }
  let period = [...pc.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0])[0] || '';
  const fm = /(^|[^0-9])(0[1-9]|1[0-2])(20\d{2})_([0-9]{2}[A-Z0-9]{13})_GSTR2B/i.exec(String(fileName || ''));
  if (!period && fm) period = `${fm[3]}-${fm[2]}`;
  const nt = notes2b(tables);
  return { period, gstin: fm ? fm[4].toUpperCase() : '', rows: [...by.values(), ...nt.notes], bad, lines, notes: nt.notes.length, amended: nt.amended };
}
