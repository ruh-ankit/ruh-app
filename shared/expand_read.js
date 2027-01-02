// Reads our own reports (Expand ERP exports, bank statement, salary sheet, ad spend) into clean rows for the books (erp.*).
// A straight port of the old Google Business Analysis reader (parseReport_, parseLedger_, parseBooks_, 1 Dec 2026), so the same
// file gives the same rows and the same keys as before: a file given twice adds nothing twice.
// The dues reports are mapped by Expand's own headings first (Doc Number / Voucher Date / Receivable; INVOICENO / SECONDCOLUMN / PAYABLE):
// a bill counts for what is still to pay on it; lines of unadjusted receipts, payments and credit notes carry 0 there and are left out.
// Not read here (kept in the inbox only): marketplace order / payment files, the Uniware order list, the contact register.
const F = (k, need, re) => [k, need, re];
export const REPORTS = {
  sales: { tab: 'sales', fields: [F('date', 1, /^bill.?date|^(invoice |inv\.? |vch |voucher |doc |sale )?date$|^date|\bdt\b|date$/), F('bill', 0, /^bill.?no$|^bill.?num|bill.?no$|invoice.?no|inv.?no|vch.?no|voucher.?no|^bill$|^invoice$|doc.?no|^no\.?$|number/),
    F('party', 1, /^party|contact.?name|customer.?name|^customer$|buyer|client|ledger|account name|^account$|bill to|^name$|customer(?!.?code)/), F('status', 0, /^status$|bill.?status|cancel/),
    F('channel', 0, /sale type|sales type|platform|series|category of sale|channel/), F('sku', 0, /sku|barcode|item code|product code|products? ?no|prod.?num|ean|style code/),
    F('item', 0, /item.?name|products?.?name|prod.?name|^item$|^product$|description|particular|article/), F('design', 0, /design.?no|^design|d\.?\s?no|style.?no|art.?no|design/),
    F('colour', 0, /colou?r|shade/), F('size', 0, /^size/), F('qty', 0, /^qty$|quantity|qty|pcs|nos|units/), F('rate', 0, /^rate|^price|price|mrp|unit.?price/),
    F('gross', 0, /value.?before.?disc|before.?disc|gross.?value|gross.?amount/), F('discount', 0, /disc.?amt|disc.?amount|^proddisc$|^discount$|^disc$|disc/), F('tax', 0, /gst|tax|igst|cgst|sgst|vat/),
    F('amount', 1, /^value$|taxable|assessable|net.?value|^amount|net.?amount|bill.?amount|invoice.?value|total.?amount|^total$|^net$/)] },
  returns: { tab: 'returns', fields: [F('date', 1, /date/), F('bill', 0, /credit.?note|return.?no|cn.?no|^bill.?no$|^bill.?num|bill.?no$|vch.?no|voucher.?no|doc.?no|^no\.?$/), F('against', 0, /against|original|ref.?bill|sale.?bill|ref.?no/),
    F('party', 1, /^party|contact.?name|^contact$|customer.?name|^customer$|buyer|client|ledger|account name|^name$|^(?!rtn |return ).*customer(?!.?code)/), F('channel', 0, /platform|sale.?type|channel/),
    F('sku', 0, /sku|barcode|item code|product code|products? ?no|prod.?num/), F('item', 0, /item.?name|products?.?name|prod.?name|^item$|^product$|description|particular/),
    F('design', 0, /design.?no|^design|d\.?\s?no|style.?no|art.?no|design/), F('qty', 0, /^qty$|qty|quantity|pcs|nos/), F('amount', 1, /prod.?doc.?value|^value$|taxable|assessable|net.?amount|^amount|amount|value|total/), F('reason', 0, /reason|remark|why|cause/)] },
  purchase: { tab: 'purchase', fields: [F('date', 1, /date/), F('bill', 0, /bill.?no|invoice.?no|inv.?no|vch.?no|voucher.?no|supplier.?inv|ref.?no|^no\.?$/), F('party', 1, /supplier|vendor|party|ledger|account name|contact.?name|^name$/),
    F('item', 0, /item|product|description|particular|material|fabric/), F('design', 0, /design|d\.?\s?no/), F('qty', 0, /qty|quantity|pcs|mtr|meter/), F('uom', 0, /uom|unit/), F('rate', 0, /rate|price/),
    F('tax', 0, /gst|tax|igst|cgst|sgst/), F('amount', 1, /^product.?value$|net.?amount|amount|value|total/)] },
  expense: { tab: 'expense', fields: [F('date', 1, /date/), F('head', 1, /expense.?head|^head|ledger|account|particular|category|group/), F('party', 0, /paid to|party|payee|vendor|supplier|name/),
    F('amount', 1, /amount|debit|^dr$|value|total/), F('narration', 0, /narration|remark|description|detail|note/)] },
  debtors: { tab: 'outstanding', side: 'Debtor', fields: [F('party', 1, /party|customer|ledger|account name|^name$|debtor/), F('bill', 0, /^doc number$|^invoiceno$|bill|invoice|ref|vch|voucher|^no\.?$/), F('billDate', 0, /^voucher date$|^secondcolumn$|bill.?date|invoice.?date|^date|ref.?date/),
    F('dueDate', 0, /^docduedate$|due/), F('amount', 1, /^receivable$|^payable$|sub.?total|pending|balance|outstanding|due.?amount|amount|^dr$|debit/), F('asOn', 0, /as.?on|report.?date/)] },
  creditors: { tab: 'outstanding', side: 'Creditor', fields: [F('party', 1, /^customer$|party|supplier|vendor|ledger|account name|^name$|creditor/), F('bill', 0, /^invoiceno$|^doc number$|bill|invoice|ref|vch|voucher|^no\.?$/), F('billDate', 0, /^secondcolumn$|^voucher date$|bill.?date|invoice.?date|^date|ref.?date/),
    F('dueDate', 0, /^docduedate$|due/), F('amount', 1, /^payable$|^receivable$|sub.?total|pending|balance|outstanding|due.?amount|amount|^cr$|credit/), F('asOn', 0, /as.?on|report.?date/)] },
  bank: { tab: 'bank', fields: [F('date', 1, /^(txn |tran |transaction |value |posting )?date|date$/), F('narration', 0, /narration|description|particular|remark|details/), F('party', 0, /party|ledger|account name|marked|^name$|paid to|received from/),
    F('head', 0, /head|category|group|type of/), F('drcr', 0, /^dr ?cr|^cr ?dr|^type$|^txn type$|^transaction type$/),   // heads are compared with the slash already turned into a space; looked for BEFORE debit: a "Dr / Cr" head must not be taken for the debit column (2 Jan 2027)
    F('debit', 0, /debit|withdrawal|^dr|paid|payment/), F('credit', 0, /credit|deposit|^cr|receipt|received/), F('amount', 0, /^amount$|^amt$|txn.?amount/),
    F('ref', 0, /chq|cheque|ref|utr|txn.?id/)] },
  debtorsLedger: { tab: 'settlements', side: 'Debtor', ledger: true, fields: [] },
  creditorsLedger: { tab: 'settlements', side: 'Creditor', ledger: true, fields: [] },
  books: { tab: 'books', ledger: true, books: true, fields: [] },
  stockAge: { tab: 'stock', fields: [F('sku', 1, /prod.?name|^sku|item.?code|product.?code|^item$|^product$/), F('item', 0, /prod.?desc|description|item.?name|particular/), F('design', 0, /back.?office|design|model/),
    F('date', 0, /trans.?date|inward|grn.?date|receipt.?date|date/), F('qty', 1, /trans.?qty|closing.?qty|balance.?qty|stock.?qty|qty|quantity/), F('value', 0, /trans.?value|closing.?value|stock.?value|value|amount/), F('asOn', 0, /as.?on|report.?date/)] },
  salary: { tab: 'salary', fields: [F('month', 0, /month|period|date|salary.?for/), F('person', 1, /name|employee|staff|person/), F('dept', 0, /dept|department|section|designation/), F('amount', 1, /net.?pay|net.?salary|payable|salary|amount|total/)] },
  ads: { tab: 'ads', fields: [F('month', 1, /month|date|period|day/), F('platform', 0, /platform|channel|source|campaign|media/), F('amount', 1, /spend|amount|cost|value/)] },
};
export const REPORT_ORDER = ['sales', 'returns', 'purchase', 'expense', 'debtors', 'creditors', 'debtorsLedger', 'creditorsLedger', 'books', 'stockAge', 'bank', 'salary', 'ads'];
const NAMES = [['market', /DATATABLE_SEARCH_ORDERS|uniware|amazon|flipkart|myntra|_29064_|seller_(orders|returns)_report|return_delivery_report/i],
  ['returns', /sale.?return|sales.?return|credit.?note/i], ['sales', /sales?.?register|domestic.?sales?\b|^sales\b/i], ['purchase', /purchase/i], ['expense', /expense/i],
  ['debtors', /bills.?receivable|debtors.?outstanding|receivable.?ageing/i], ['creditors', /bills.?payable|creditors.?outstanding|payable.?ageing/i],
  ['debtorsLedger', /debtors.?ledger/i], ['creditorsLedger', /creditors.?ledger/i], ['books', /ledger.?details|ledger.?accounts/i],
  ['contacts', /contact.?register/i], ['stockAge', /ageing|aging|stock.?listing/i], ['bank', /bank|statement|hdfc|kotak/i], ['salary', /salary/i], ['ads', /\bads?\b|ad.?spend/i]];

const str = (v) => String(v == null ? '' : v).trim();
export const nameKey = (s) => String(s || '').toLowerCase().replace(/\b(m\/s|ms|mrs|mr|shri|sri|pvt|ltd|private|limited)\b/g, '').replace(/[^a-z0-9]/g, '');
export const headKey = (h) => String(h == null ? '' : h).toLowerCase().replace(/[\s_.:\-\/()]+/g, ' ').replace(/[^a-z0-9₹% ]/g, '').trim();
function tidy(v, style) { let s = str(v).replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])(?=[A-Za-z])/g, '$1 ').trim(); if (!s) return s;
  if (style === 'title') s = s.toLowerCase().replace(/(^|[\s(\/&+-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  if (style === 'upper') s = s.toUpperCase();
  if (style === 'sentence') { s = s.charAt(0).toUpperCase() + s.slice(1); if (!/[.!?)]$/.test(s)) s += '.'; }
  return s; }
function findHeadRow(rows, rep) { let best = 0, bestN = -1;
  for (let i = 0; i < Math.min(30, rows.length); i++) { const keys = (rows[i] || []).map(headKey); if (keys.filter(String).length < 2) continue;
    let n = 0; rep.fields.forEach((f) => { if (keys.some((k) => k && f[2].test(k))) n += f[1] ? 2 : 1; }); if (n > bestN) { bestN = n; best = i; } }
  return best; }
const ALT = {};
function alts(re) { const src = re.source; if (ALT[src]) return ALT[src]; const parts = []; let depth = 0, cur = '';
  for (let i = 0; i < src.length; i++) { const c = src[i]; if (c === '\\') { cur += c + (src[i + 1] || ''); i++; continue; }
    if (c === '(' || c === '[') depth++; if (c === ')' || c === ']') depth--; if (c === '|' && depth === 0) { parts.push(cur); cur = ''; continue; } cur += c; }
  parts.push(cur); return (ALT[src] = parts.map((p) => { try { return new RegExp(p); } catch { return re; } })); }
function guessMap(head, rep) { const keys = head.map(headKey), used = {}, map = {};
  rep.fields.forEach((f) => { const A = alts(f[2]); let hit = -1, best = 999;
    for (let i = 0; i < keys.length; i++) { if (!keys[i] || used[i] || keys[i].length > 40) continue; for (let a = 0; a < A.length && a < best; a++) if (A[a].test(keys[i])) { best = a; hit = i; break; } }
    if (hit > -1) { map[f[0]] = hit; used[hit] = 1; } else map[f[0]] = -1; });
  const bad = (i) => /gstn|gstin|gst ?no|number/.test(keys[i] || '');   // a GST NUMBER is never a tax amount
  if (rep.fields.some((f) => f[0] === 'tax')) { const tc = keys.map((k, i) => (/^(c|s|i|u)?gst|tax amount|^tax$|igst|cgst|sgst/.test(k) && !/rate|%|percent|no|number|gstin|gstn/.test(k) ? i : -1)).filter((i) => i > -1);
    if (tc.length > 1) map.tax = tc; else if (map.tax > -1 && bad(map.tax)) map.tax = -1; }
  return map; }
const cell = (r, m) => (Array.isArray(m) ? m.map((i) => r[i]) : m > -1 ? r[m] : '');
export function amt(v) { if (Array.isArray(v)) return v.reduce((s, x) => s + amt(x), 0); if (typeof v === 'number') return isFinite(v) ? v : 0;
  let s = str(v); if (!s || s === '-') return 0; const neg = /^\(.*\)$/.test(s) || /^-/.test(s); s = s.replace(/[^\d.]/g, ''); const n = Number(s); return isNaN(n) ? 0 : neg ? -n : n; }
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const okYmd = (y, mo, d) => (y > 1990 && y < 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= new Date(y, mo, 0).getDate() ? `${y}-${('0' + mo).slice(-2)}-${('0' + d).slice(-2)}` : '');   // BUG-05: reject impossible days (2026-02-31) that abort the whole 2000-row chunk on the PG date cast
/** any date the reports use → 'yyyy-MM-dd' ('' if not a date). Day first (Indian style). An Excel day number counts too. */
export function ymd(v) { if (v === null || v === undefined || v === '') return ''; const s = str(v);
  if (/^\d{5}(\.\d+)?$/.test(s)) { const n = Math.floor(+s); return n > 20000 && n < 80000 ? new Date((n - 25569) * 864e5).toISOString().slice(0, 10) : ''; }   // the day part only: a bill made at 7 pm is still that day's bill
  let m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/); if (m) return okYmd(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-\/.\s](\d{1,2})[-\/.\s](\d{2,4})/);
  if (m) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; return +m[2] > 12 && +m[1] <= 12 ? okYmd(y, +m[1], +m[2]) : okYmd(y, +m[2], +m[1]); }
  m = s.match(/^(\d{1,2})[-\/.\s]*([A-Za-z]{3,9})[-\/.,\s]*(\d{2,4})/);
  if (m) { const mo = MON[m[2].slice(0, 4).toLowerCase()] || MON[m[2].slice(0, 3).toLowerCase()]; if (mo) return okYmd(m[3].length === 2 ? 2000 + +m[3] : +m[3], mo, +m[1]); }
  m = s.match(/^([A-Za-z]{3,9})[-\s.,]*(\d{1,2}),?[-\s]*(\d{4})/); if (m && MON[m[1].slice(0, 3).toLowerCase()]) return okYmd(+m[3], MON[m[1].slice(0, 3).toLowerCase()], +m[2]);
  return ''; }
function ym(v, fallback) { const d = ymd(v); if (d) return d.slice(0, 7); const s = str(v);
  let m = s.match(/^([A-Za-z]{3,9})[-\s.,']*(\d{2,4})$/); if (m && MON[m[1].slice(0, 3).toLowerCase()]) return (m[2].length === 2 ? '20' + m[2] : m[2]) + '-' + ('0' + MON[m[1].slice(0, 3).toLowerCase()]).slice(-2);
  m = s.match(/^(\d{1,2})[-\/.](\d{4})$/); if (m && +m[1] <= 12) return m[2] + '-' + ('0' + m[1]).slice(-2);
  m = s.match(/^(\d{4})[-\/.](\d{1,2})$/); if (m && +m[2] <= 12) return m[1] + '-' + ('0' + m[2]).slice(-2);
  return fallback || ''; }
function designOf(sku, design, item) { let m = String(sku || '').toUpperCase().match(/RUH[\s\-_]*(\d{3,6})/); if (m) return m[1];
  m = String(design || '').toUpperCase().match(/(\d{3,6})/); if (m) return m[1]; m = String(sku || '').toUpperCase().match(/^(\d{3,6})/); if (m) return m[1];
  m = String(item || '').toUpperCase().match(/RUH[\s\-_]*(\d{3,6})|\b(\d{4,5})\b/); return m ? m[1] || m[2] : ''; }
const isTotal = (vals) => vals.some((v) => /^(grand\s*)?total|^sub\s*total|^closing|^opening balance|^balance b\/?f|^carried/i.test(str(v)));
function uom(u) { const k = String(u || '').toUpperCase().replace(/\./g, '').trim(); if (/^(MTRS?|METERS?|METRES?|MT|MTS|M)$/.test(k)) return 'MTR'; if (/^(PCS?|PIECES?|NOS?|NO)$/.test(k)) return 'PCS'; if (/^SETS?$/.test(k)) return 'SETS'; return k; }
function discOf(disc, gross, amount) { const g = amt(gross), a = Math.abs(amt(amount)); if (g > 0 && g >= a) return Math.round((g - a) * 100) / 100; if (/%/.test(String(disc))) return 0; return Math.abs(amt(disc)); }
const r2 = (n) => Math.round(n * 100) / 100, nn = (v) => (v === '' || v === undefined ? null : v);
const keyer = () => { const seen = {}; return (parts) => { const k = parts.map((p) => str(p).toUpperCase()).join('|'); seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? k + '#' + seen[k] : k; }; };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

/** one sheet → { report, tab, missing: [fields], rows: [clean rows with key], skipped, asOn, head } */
export function parseReport(report, grid, opts = {}) {
  const rep = REPORTS[report]; grid = (grid || []).filter(Array.isArray);
  if (!rep || !grid.length) return { report, missing: ['file'], rows: [], skipped: 0 };
  if (rep.books) return parseBooks(report, grid);
  if (rep.ledger) return parseLedger(report, grid);
  const hr = findHeadRow(grid, rep), head = (grid[hr] || []).map(str), map = guessMap(head, rep);
  const missing = rep.fields.filter((f) => f[1] && !(map[f[0]] > -1 || Array.isArray(map[f[0]]))).map((f) => f[0]);
  if (rep.tab === 'bank' && !(map.debit > -1 || map.credit > -1 || map.amount > -1)) missing.push('debit');
  const out = { report, tab: rep.tab, head, missing, rows: [], skipped: 0, asOn: '' };
  if (missing.length) return out;
  const today = todayIST();
  if (rep.tab === 'outstanding' || rep.tab === 'stock') {
    let a = map.asOn > -1 ? ymd((grid[hr + 1] || [])[map.asOn]) : '';
    if (!a) { const m = String(opts.fileName || '').match(/(\d{1,2}[-.\s]\d{1,2}[-.\s]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}[-\s]?[A-Za-z]{3,9}[-\s]?\d{2,4})/); if (m) a = ymd(m[1]); }
    if (!a) for (let i = 0; i < hr && !a; i++) (grid[i] || []).forEach((v) => { const m = String(v || '').match(/(\d{1,2}[-\/.]\d{1,2}[-\/.]\d{2,4}|\d{1,2}[-\s][A-Za-z]{3}[-\s]\d{2,4})/); if (!a && m) a = ymd(m[1]); });
    out.asOn = (a && a <= today ? a : '') || today; }
  const key = keyer(); let lastDate = '', lastBill = '', lastParty = '';
  grid.slice(hr + 1).forEach((r) => {
    if (!r || r.every((v) => v === '' || v === null || v === undefined)) return;
    const g = (f) => cell(r, map[f] === undefined ? -1 : map[f]);
    if (isTotal([g('party'), g('item'), g('head'), g('narration'), g('bill'), g('date'), g('person')])) { out.skipped++; return; }
    let o = null;
    if (rep.tab === 'sales' || rep.tab === 'returns' || rep.tab === 'purchase') {
      let d = ymd(g('date')), bill = str(g('bill')), party = str(g('party'));
      if (!d && !bill && !party && lastDate) { d = lastDate; bill = lastBill; party = lastParty; }   // the bill's date / no. / party are printed only on its first line
      const a = amt(g('amount')); if (!d || !party || !a) { out.skipped++; return; }
      lastDate = d; lastBill = bill; lastParty = party;
      if (rep.tab === 'sales' && /cancel/i.test(str(g('status')))) { out.skipped++; return; }
      const sku = rep.tab === 'purchase' ? '' : str(g('sku')).toUpperCase(), item = str(g('item')), design = designOf(sku, g('design'), item), pk = nameKey(party);
      if (rep.tab === 'sales') o = { date: d, bill_no: bill, party: tidy(party, 'upper'), party_key: pk, channel: str(g('channel')), design, sku, item: tidy(item, 'upper'), colour: tidy(g('colour'), 'upper'), size: str(g('size')).toUpperCase(),
        qty: amt(g('qty')), rate: amt(g('rate')), discount: discOf(g('discount'), g('gross'), a), tax: amt(g('tax')), amount: a, key: key([d, bill, pk, sku || item || design]) };
      else if (rep.tab === 'returns') o = { date: d, bill_no: bill, against_bill: str(g('against')), party: tidy(party, 'upper'), party_key: pk, channel: str(g('channel')), design, sku, item: tidy(item, 'upper'),
        qty: Math.abs(amt(g('qty'))), amount: Math.abs(a), reason: tidy(g('reason'), 'sentence'), key: key([d, bill, pk, sku || item || design]) };
      else o = { date: d, bill_no: bill, vendor: tidy(party, 'upper'), party_key: pk, item: tidy(item, 'upper'), design, qty: amt(g('qty')), uom: uom(g('uom')), rate: amt(g('rate')), tax: amt(g('tax')), amount: a, key: key([d, bill, pk, item]) };   // BA-02: keep the sign — a negative adjustment/credit line must reduce, not be flipped positive
    } else if (rep.tab === 'expense') { const d = ymd(g('date')), head2 = str(g('head')), a = amt(g('amount')); if (!d || !head2 || !a) { out.skipped++; return; } const party = str(g('party'));
      o = { date: d, head: tidy(head2, 'title'), party: tidy(party, 'upper'), party_key: party ? nameKey(party) : '', amount: a, narration: str(g('narration')).slice(0, 300), key: key([d, head2, party, str(g('narration')).slice(0, 40)]) };
    } else if (rep.tab === 'bank') { const d = ymd(g('date')); let dr = Math.abs(amt(g('debit'))), cr = Math.abs(amt(g('credit')));
      if (!dr && !cr && map.amount > -1) { const a = amt(g('amount')), t = str(g('drcr')).toLowerCase(); if (/^(dr|d|debit|paid|payment)\b|withdraw/.test(t) || (!t && a < 0)) dr = Math.abs(a); else cr = Math.abs(a); }   // "deposit" starts with d but is money in
      if (!d || (!dr && !cr)) { out.skipped++; return; } const nar = str(g('narration')), party = str(g('party'));
      o = { date: d, narration: nar.slice(0, 300), party: tidy(party, 'upper'), party_key: party ? nameKey(party) : '', head: tidy(g('head'), 'title'), debit: dr, credit: cr, ref: str(g('ref')), key: key([d, str(g('ref')), nar.slice(0, 60), dr, cr]) };
    } else if (rep.tab === 'outstanding') { let party = str(g('party')); const a = amt(g('amount'));
      if (!party && lastParty && (str(g('bill')) || g('billDate'))) party = lastParty;   // the party is printed only on its first bill
      if (party) lastParty = party; if (!party || !a) { out.skipped++; return; } const pk = nameKey(party), bill = str(g('bill'));
      o = { as_on: out.asOn, side: rep.side, party: tidy(party, 'upper'), party_key: pk, bill_no: bill, bill_date: nn(ymd(g('billDate'))), due_date: nn(ymd(g('dueDate'))), amount: a, key: key([rep.side, out.asOn, pk, bill, ymd(g('billDate'))]) };
    } else if (rep.tab === 'stock') { const sku = str(g('sku')).toUpperCase(), q = amt(g('qty')), v = amt(g('value')); if (!sku || (!q && !v)) { out.skipped++; return; }
      const item = str(g('item')), fg = /^RUH\d{3,5}[A-Z]*_/.test(sku), kind = fg ? 'Finished' : /tag|carton|strapping|tape|courier|curier|poly|box|label|hanger/i.test(item + ' ' + sku) ? 'Packing' : 'Fabric';
      o = { as_on: out.asOn, sku, design: fg ? designOf(sku, '', '') : designOf('', g('design'), ''), item: tidy(item, 'upper'), kind, inward_date: nn(ymd(g('date'))), qty: q, value: v, key: key([out.asOn, sku, ymd(g('date'))]) };
    } else if (rep.tab === 'salary') { const person = str(g('person')), a = amt(g('amount')); if (!person || !a) { out.skipped++; return; }
      const mo = ym(g('month'), ym(String(opts.fileName || '').replace(/\.\w+$/, '').replace(/.*?([A-Za-z]{3,9}[-\s']*\d{2,4}|\d{4}-\d{2}).*/, '$1'), today.slice(0, 7)));
      o = { month: mo, person: tidy(person, 'title'), department: tidy(g('dept'), 'title'), amount: Math.abs(a), key: key([mo, nameKey(person)]) };
    } else if (rep.tab === 'ads') { const mo = ym(g('month')), a = amt(g('amount')); if (!mo || !a) { out.skipped++; return; } const pl = tidy(g('platform') || 'Ads', 'title');
      o = { month: mo, platform: pl, amount: Math.abs(a), key: key([mo, pl]) }; }   // BA-02 (10 Dec 2026): key on month+platform so a revised monthly figure updates the row, not a duplicate
    if (o) out.rows.push(o);
  });
  return out;
}
/** Expand "Debtors Ledger (Invoice to Receipt)" / "Creditors Ledger (Bill to Payment)": party line, bill line, then what settled it */
function parseLedger(report, grid) { const rep = REPORTS[report], out = { report, tab: rep.tab, head: [], missing: [], rows: [], skipped: 0, asOn: '' }; let hr = -1, H = [];
  for (let i = 0; i < Math.min(40, grid.length); i++) { const k = (grid[i] || []).map(headKey);
    if (k.indexOf('type') > -1 && k.some((x) => /voucher no|payment no|receipt no/.test(x)) && k.filter((x) => x === 'date').length >= 2) { hr = i; H = k; break; } }
  if (hr < 0) { out.missing = ['ledger']; return out; }
  out.head = grid[hr].map(str);
  const dates = H.map((x, i) => (x === 'date' ? i : -1)).filter((i) => i > -1), amts = H.map((x, i) => (x === 'amount' ? i : -1)).filter((i) => i > -1);
  const C = { bd: dates[0], pd: dates[1], bill: H.findIndex((x) => /document no|bill no|invoice no/.test(x)), bamt: amts[0], vno: H.findIndex((x) => /voucher no|payment no|receipt no/.test(x)), type: H.indexOf('type'), adj: H.findIndex((x) => /adj/.test(x)) };
  if (C.adj < 0) C.adj = amts[1];
  const key = keyer(); let party = '', bill = null;
  grid.slice(hr + 1).forEach((r) => { r = r || []; const filled = r.map((v, i) => (v === '' || v === null || v === undefined ? -1 : i)).filter((i) => i > -1); if (!filled.length) return;
    const first = str(r[filled[0]]); if (/^(grand\s*)?total/i.test(first)) { bill = null; return; }
    const bd = ymd(r[C.bd]), pd = C.pd > -1 ? ymd(r[C.pd]) : '';
    if (filled.length === 1 && filled[0] === 0 && !bd) { party = first; bill = null; return; }
    if (bd && str(r[C.bill])) { bill = { no: str(r[C.bill]), d: bd, amt: amt(r[C.bamt]) }; return; }
    if (pd && bill && party && str(r[C.type])) { const a = amt(r[C.adj]); if (!a) { out.skipped++; return; } const pk = nameKey(party), vno = str(r[C.vno]);
      out.rows.push({ key: key([rep.side, pk, bill.no, vno, pd]), side: rep.side, party: tidy(party, 'upper'), party_key: pk, bill_no: bill.no, bill_date: bill.d, bill_amount: bill.amt, paid_date: pd, voucher: vno, type: str(r[C.type]).slice(0, 60), amount: a }); } });
  if (!out.rows.length) out.missing = ['ledger'];
  return out; }
/** Expand "Ledger Accounts" (all accounts): per ledger its opening, debits and credits month by month, and closing */
function parseBooks(report, grid) {
  // Format A — flat "Ledger Details" export: ACCOUNTNAME | VOUCHERNUMBER | VOUCHERDATE | AMOUNT | ISDEBIT | REMARKS (one file = one month)
  for (let i = 0; i < Math.min(30, grid.length); i++) { const k = (grid[i] || []).map(headKey); if (k.indexOf('accountname') > -1 && k.indexOf('isdebit') > -1 && k.indexOf('amount') > -1) return parseBooksFlat(report, grid, i, k); }
  // Format B — grouped "Ledger Accounts" export (voucher-no / debit / credit columns, one single-cell row per ledger)
  const out = { report, tab: 'books', head: [], missing: [], rows: [], skipped: 0, asOn: '' }; let hr = -1, H = [];
  for (let i = 0; i < Math.min(30, grid.length); i++) { const k = (grid[i] || []).map(headKey); if (k.indexOf('voucher no') > -1 && k.indexOf('debit') > -1 && k.indexOf('credit') > -1) { hr = i; H = k; break; } }
  if (hr < 0) { out.missing = ['books']; return out; }
  out.head = grid[hr].map(str);
  const C = { d: H.indexOf('date'), v: H.indexOf('voucher no'), t: H.indexOf('voucher type'), dr: H.indexOf('debit'), cr: H.indexOf('credit') }, L = {}; let cur = null, curN = '';
  const lines = [], lkey = keyer();   // every voucher line too (report "ledgerLines"): the server keeps the lines of party ledgers, so a statement is the Expand ledger itself
  grid.slice(hr + 1).forEach((r) => { r = r || []; const filled = r.map((v, i) => (v === '' || v === null || v === undefined ? -1 : i)).filter((i) => i > -1); if (!filled.length) return;
    const d = ymd(r[C.d]), v = str(r[C.v]);
    if (filled.length === 1 && filled[0] === C.d && !d) { const n = str(r[C.d]); curN = n; cur = L[n] = L[n] || { months: {}, open: null, openDate: '', close: null }; return; }
    if (!cur) return;
    if (d && v) { const dr = amt(r[C.dr]), cr = amt(r[C.cr]);
      { const pk = nameKey(curN), op = /^opening balance/i.test(v); if (pk) lines.push({ key: lkey(['LL', pk, d, op ? 'OPENING' : v]), ledger: tidy(curN, 'upper'), party_key: pk, date: d, voucher: v.slice(0, 80), type: op ? 'Opening' : (C.t > -1 ? str(r[C.t]) : '').slice(0, 60), debit: r2(dr), credit: r2(cr) }); }
      if (/^opening balance/i.test(v)) { if (cur.open === null || d < cur.openDate) { cur.open = dr - cr; cur.openDate = d; } return; }
      const m = d.slice(0, 7), x = cur.months[m] = cur.months[m] || { dr: 0, cr: 0, n: 0 }; x.dr += dr; x.cr += cr; x.n++; return; }
    if (r.some((c) => /closing balance/i.test(String(c)))) { cur.close = amt(r[C.dr]) - amt(r[C.cr]); cur = null; } });
  Object.keys(L).forEach((n) => { const l = L[n];
    Object.keys(l.months).forEach((m) => { const x = l.months[m]; out.rows.push({ key: (n + '|' + m).toUpperCase(), ledger: n, month: m, debit: r2(x.dr), credit: r2(x.cr), entries: x.n }); });
    if (l.open !== null) out.rows.push({ key: (n + '|OPEN|' + l.openDate).toUpperCase(), ledger: n, month: null, opening: r2(l.open), opening_date: l.openDate, closing: l.close === null ? null : r2(l.close) }); });
  if (!out.rows.length) out.missing = ['books'];
  else if (lines.length) out.also = { report: 'ledgerLines', rows: lines };
  return out; }

/** Expand "Ledger Details" (flat): one row per voucher with ACCOUNTNAME, VOUCHERNUMBER ("opening"/"closing"/voucher), VOUCHERDATE, AMOUNT, ISDEBIT (dr/cr), REMARKS. Same output as parseBooks. */
function parseBooksFlat(report, grid, hr, H) {
  const out = { report, tab: 'books', head: grid[hr].map(str), missing: [], rows: [], skipped: 0, asOn: '' };
  const C = { a: H.indexOf('accountname'), v: H.indexOf('vouchernumber'), d: H.indexOf('voucherdate'), amt: H.indexOf('amount'), is: H.indexOf('isdebit'), rem: H.indexOf('remarks') };
  const body = grid.slice(hr + 1);
  // opening / closing rows carry no date; use the file's dominant month for them (one Expand "Ledger Details" export covers one month)
  const mc = {}; body.forEach((r) => { const d = ymd((r || [])[C.d]); if (d) { const m = d.slice(0, 7); mc[m] = (mc[m] || 0) + 1; } });
  let fm = '', bn = -1; for (const m in mc) if (mc[m] > bn) { bn = mc[m]; fm = m; }
  const L = {}, lines = [], lkey = keyer();
  body.forEach((r0) => { const r = r0 || []; const acc = str(r[C.a]).trim(); if (!acc) return;
    const vn = str(r[C.v]).trim(), vl = vn.toLowerCase(), a = amt(r[C.amt]), isd = str(r[C.is]).toLowerCase();
    const dr = isd === 'dr' ? a : 0, cr = isd === 'cr' ? a : 0;
    const l = L[acc] = L[acc] || { months: {}, open: null, openDate: '', close: null };
    if (vl === 'opening') { l.open = r2(dr - cr); l.openDate = fm ? fm + '-01' : ''; return; }
    if (vl === 'closing') { l.close = r2(dr - cr); return; }
    const d = ymd(r[C.d]); if (!d || !vn) return;
    const pk = nameKey(acc); if (pk) lines.push({ key: lkey(['LL', pk, d, vn]), ledger: tidy(acc, 'upper'), party_key: pk, date: d, voucher: vn.slice(0, 80), type: (C.rem > -1 ? str(r[C.rem]) : '').slice(0, 60), debit: r2(dr), credit: r2(cr) });
    const m = d.slice(0, 7), x = l.months[m] = l.months[m] || { dr: 0, cr: 0, n: 0 }; x.dr += dr; x.cr += cr; x.n++; });
  Object.keys(L).forEach((n) => { const l = L[n];
    Object.keys(l.months).forEach((m) => { const x = l.months[m]; out.rows.push({ key: (n + '|' + m).toUpperCase(), ledger: n, month: m, debit: r2(x.dr), credit: r2(x.cr), entries: x.n }); });
    if (l.open !== null) out.rows.push({ key: (n + '|OPEN|' + l.openDate).toUpperCase(), ledger: n, month: null, opening: r2(l.open), opening_date: l.openDate, closing: l.close === null ? null : r2(l.close) }); });
  if (!out.rows.length) out.missing = ['books'];
  else if (lines.length) out.also = { report: 'ledgerLines', rows: lines };
  return out; }

/** Which report is this file, and its clean rows. → { report, parsed } when sure; { report: '', cands: [{ report, parsed }] } to let the person pick;
 *  { report: 'market' | 'contacts' } for files that are only kept. Headings first, then the file name and the title lines, then "the one report that fits". */
// ---- marketplace files → erp.market_lines (one row per order-item line) ----
// kind: 'sale' (orders), 'return' (returns/RTO), 'settlement' (money received).
// Linked to our designs through our seller SKU (RUH....). Amount is 0 where the
// file has no value (Myntra returns, Flipkart orders); money comes from settlement.
function mkRow(o) { return { platform: o.platform, kind: o.kind, sku: str(o.sku).slice(0, 60), design: designOf(o.sku, '', ''),
  order_id: str(o.order_id).slice(0, 60), order_item: str(o.order_item).slice(0, 60), date: o.date || '', qty: r2(o.qty || 0),
  sale_amount: r2(o.sale_amount || 0), fee: r2(o.fee || 0), received: r2(o.received || 0), status: str(o.status).slice(0, 40) }; }
export function parseMarket(fileName, tables) {
  const bad = /help|summary|guide|instruction|^mp fee|services$|^fines$|storage|non_order/i;
  const tabs = (tables || []).filter((t) => t.rows && t.rows.length && !bad.test(t.name || ''));
  const out = [], key = keyer();
  const findHdr = (rows) => { for (let i = 0; i < Math.min(6, rows.length); i++) { const k = (rows[i] || []).map(headKey); if (k.filter(String).length >= 3) return { i, k }; } return { i: -1, k: [] }; };
  for (const t of tabs) {
    const { i: hr, k } = findHdr(t.rows); if (hr < 0) continue; const col = (re) => k.findIndex((h) => re.test(h));
    const cSku = col(/^seller sku code$/), cOii = col(/^order item id$/), cFsn = col(/^fsn$/), cNeft = col(/^neft id$/), cBsv = col(/bank settlement value/);
    // Myntra Seller Returns (has data)
    if (cSku > -1 && col(/^quantity$/) > -1 && (col(/^return status$/) > -1 || col(/^return id$/) > -1)) {
      const cOrd = col(/^order id$/), cOl = col(/^order line id$/), cQty = col(/^quantity$/), cSt = col(/^return status$|^status$/);
      const dCols = [col(/^refunded date$/), col(/^return created date$/), col(/^order created date$/)].filter((x) => x > -1);
      for (let r = hr + 1; r < t.rows.length; r++) { const row = t.rows[r] || [], sku = str(row[cSku]); if (!sku) continue;
        let d = ''; for (const dc of dCols) { const v = ymd(row[dc]); if (v && v > '2000') { d = v; break; } }
        out.push(mkRow({ platform: 'Myntra', kind: 'return', sku, order_id: str(row[cOrd]), order_item: str(row[cOl]), date: d, qty: +str(row[cQty]) || 1, status: str(row[cSt]) })); }
      continue; }
    // Flipkart Settlement (money): grouped header — re-find the row with Order ID + Sale Amount
    if (cNeft > -1 && cBsv > -1) {
      let H = -1; for (let i = 0; i < Math.min(4, t.rows.length); i++) { const kk = (t.rows[i] || []).map(headKey); if (kk.some((h) => /order id/.test(h)) && kk.some((h) => /sale amount/.test(h))) { H = i; break; } }
      if (H < 0) continue; const kk = (t.rows[H] || []).map(headKey), c = (re) => kk.findIndex((h) => re.test(h));
      const cO = c(/^order id$/), cI = c(/order item id/), cS = c(/sale amount/), cF = c(/marketplace fee/), cR = c(/bank settlement value/), cD = c(/payment date/);
      for (let r = H + 1; r < t.rows.length; r++) { const row = t.rows[r] || [], oid = str(row[cO]); if (!oid) continue;
        out.push(mkRow({ platform: 'Flipkart', kind: 'settlement', order_id: oid, order_item: str(row[cI]), date: ymd(row[cD]), sale_amount: amt(row[cS]), fee: amt(row[cF]), received: amt(row[cR]) })); }
      continue; }
    // Flipkart Orders (no value in file)
    if (cOii > -1 && cFsn > -1) {
      const cSk = col(/^sku$/), cOrd = col(/^order id$/), cDt = col(/^order date$/), cQty = col(/^quantity$/), cSt = col(/^order item status$/);
      for (let r = hr + 1; r < t.rows.length; r++) { const row = t.rows[r] || [], oi = str(row[cOii]); if (!oi) continue;
        out.push(mkRow({ platform: 'Flipkart', kind: 'sale', sku: str(row[cSk]), order_id: str(row[cOrd]), order_item: oi, date: ymd(row[cDt]), qty: +str(row[cQty]) || 1, status: str(row[cSt]) })); }
      continue; }
    // TODO: Amazon, Mirraw, Uniware readers — no sample files yet, do not guess columns.
  }
  for (const o of out) o.key = key(['MK', o.platform, o.kind, o.order_item || o.order_id, o.sku]);
  return out.length ? { report: 'market', tab: 'market', head: [], rows: out, skipped: 0, missing: [] } : null;
}

// Expand's own input reports, known by their column heads and never by the file name (20 Dec 2026).
// kind = the reader that takes it today; '' = known but no reader yet: it is HELD, never filed as something else.
const EXPAND = [[15, 'sales', 'Domestic Sales', ['billnum', 'billdatetime', 'prodbeforedisc', 'sodateandtime']], [101, 'returns', 'Domestic Sale Return', ['billnum', 'rtnfromcust', 'rtnfromcustdt', 'reason']],
  [116, 'purchase', 'Purchase Register', ['bill no', 'bill date', 'extended value', 'postingtomainacc']], [61, '', 'GSTR2 Purchase Return on DocDate', ['contacts', 'invoice no', 'composition', 'itc']],
  [27, '', 'Order Vs. Invoice', ['docnum', 'invnum', 'orderqty', 'invoicedqty', 'pendingvalue']], [83, 'books', 'Ledger Details', ['accountname', 'vouchernumber', 'voucherdate', 'isdebit']],
  [326, 'debtors', 'Bills Receivable Details Summary', ['customer', 'doc type', 'doc number', 'unadjusted amount', 'receivable']], [358, 'creditors', 'Bills Payable Detail Summary', ['customer', 'invoiceno', 'secondcolumn', 'payable']],
  [310, '', 'Stock Listing Details', ['product num', 'stock valuation price', 'qtyinhand', 'closevalue']], [351, 'stockAge', 'Inventory Ageing Details', ['prodid', 'prodtransdate', 'prodtransqty', 'prodtransvalue']],
  [18, '', 'Product Master List', ['sku no', 'prodbarcodenum', 'createdon', 'active inactive']], [228, '', 'Product Price List', ['prodnum', 'pltypename', 'pricelistdate', 'prodplnetsellprice']],
  [286, 'contacts', 'Contact Register', ['code', 'contact name', 'limitdays', 'creditlimit', 'partyactive']], [404, '', 'List of Ledgers - Nominal Accounts', ['accountname', 'accountindex', 'accgroupname', 'accountactive']],
  [399, '', 'Store Wise Stock Value', ['prodnum', 'openingqty', 'inpurchesqty', 'closingqty', 'avgrate']], [68, '', 'Purchase Order Register', ['docnum', 'docstatusname', 'supplier', 'docqty', 'totalvalueininr']],
  [278, '', 'Purchase Goods Receipt Note', ['po num', 'vendor name', 'gin num', 'accepted qty']], [17, '', 'Audit Trail', ['date', 'document voucher no', 'deleted by user', 'metaname']],
  [13, '', 'BackDateEntry', ['docnum', 'doccreateddate', 'vouchercreateddate', 'voucherapprovedby']]];
// Report 101 (Domestic Sale Return) can come out of Expand with DISPLAY heads ("Bill No.", "Contact" …) instead of its field names
// (BILLNUM, CONTACTNAME …): found 2 Jan 2027, same columns. Read by the display heads, the customer was taken from the wrong column.
// So the head row is put back to the field names, IN PLACE, before anything reads the sheet: every reader after this sees one form.
const CAP101 = new Map('bill no>BILLNUM,bill date>BILLDATE,ref no>DOCREFNUM,ref date>DOCREFDATE,rtn from customer>RTNFROMCUST,rtn from customer date>RTNFROMCUSTDT,contact>CONTACTNAME,amount>DOCAMOUNT,gross amount>DOCGROSSAMOUNT,other charge>DOCOTHERCHARGETOTAL,designer name>DESIGNERNAME,prod no>PRODNUM,prod name>PRODNAME,hsn>PRODHSNCODE,uom>UOMNAME,prod contact qty>PRODCONTACTQTY,prod contact rate>PRODCONTACTRATE,prod discount %>PRODDISCPERCENTAGE,discount>PRODDISC,prod doc value>PRODDOCVALUE,igst %>OTHERCHARGEPERCENTAGE,igst>IGSTAMOUNT,cgst %>OTHERCHARGEPERCENTAGE1,cgst>CGSTAMOUNT,sgst %>OTHERCHARGEPERCENTAGE2,sgst>SGSTAMOUNT,prod assessable value>PRODASSESSABLEVALUE,assign to>ASSIGNTO,country>COUNTRYNAME,prod group name>PRODGROUPNAME,prod brand name>PRODBRANDNAME,month order>MONTHORDER,month>MMONTHNAME,channel>CHANNELNAME,city>BILLCITY,state>BILLSTATE,address>BILLADDRESS,notes>BILLNOTES,ship address>SHIPADDRESS,ship state>SHIPSTATE,ship city>SHIPCITY,lr no>LRNO,transporter>TRANSPORTERNAME,transporter gstn>TRANSPORTERGSTN,transporter address>TRANSPORTERADDRESS,transporter sate code>TRANSPORTERSTATECODE,transporter pin code>TRANSPORTERPINCODE,employee code>EMPLOYEECODE,employee>EMPLOYEENAME,customer code>CUSTOMERCODE,representative ph no>REPRESENTATIVEMOBILENUMBER,awb no>AWBNO,irn>DOCIRN,ack no>DOCACKNO,ack date>DOCACKDATE'.split(',').map((p) => p.split('>')));
const CAP101_SURE = ['bill no', 'rtn from customer', 'rtn from customer date', 'contact', 'prod doc value', 'prod assessable value', 'reason'];
function fieldHeads(tables) {
  for (const t of (tables || [])) for (let i = 0; i < Math.min(6, (t.rows || []).length); i++) { const row = t.rows[i] || [], k = row.map(headKey);
    if (CAP101_SURE.every((h) => k.includes(h)) && !k.includes('billnum')) { t.rows[i] = row.map((c, j) => CAP101.get(k[j]) || c); return; } }
}
export function expandKind(tables) {
  fieldHeads(tables);
  for (const t of (tables || [])) for (let i = 0; i < Math.min(6, (t.rows || []).length); i++) { const k = new Set((t.rows[i] || []).map(headKey)); if (k.size < 4) continue;
    const hit = EXPAND.find((e) => e[3].every((h) => k.has(h))); if (hit) return { index: hit[0], kind: hit[1], name: hit[2] }; }
  return null;
}
export function pickReport(fileName, tables) {
  const tabs = (tables || []).filter((t) => t.rows && t.rows.length), nm = String(fileName || '');
  for (const t of tabs) for (let i = 0; i < Math.min(6, t.rows.length); i++) { const k = (t.rows[i] || []).map(headKey), has = (re) => k.some((h) => re.test(h));
    if ((has(/^seller skus$/) && has(/^channel$/)) || has(/^amazon order id$/) || has(/^bank settlement value|^neft id$/) || (has(/^order item id$/) && (has(/^fsn$/) || has(/^return id$/)))
      || has(/^(seller sku code|myntra sku code|order line id|store order id|order release id)$/)) return { report: 'market', parsed: parseMarket(nm, tabs) }; }
  const best = (k) => { let b = null; for (const t of tabs) { let p; try { p = parseReport(k, t.rows, { fileName: nm }); } catch { p = null; } if (p && !p.missing.length && p.rows.length && (!b || p.rows.length > b.rows.length)) b = p; } return b; };
  const ex = expandKind(tabs);
  if (ex) { if (ex.kind === 'contacts') return { report: 'contacts', expand: ex.index, cands: [] }; const p = ex.kind ? best(ex.kind) : null;
    return p ? { report: ex.kind, parsed: p, expand: ex.index, cands: [] } : { report: 'held', expand: ex.index, name: ex.name, cands: [] }; }
  const title = tabs.map((t) => t.rows.slice(0, 4).map((r) => ((r || []).filter(Boolean).length <= 3 ? (r || []).filter(Boolean).join(' ') : '')).join(' ')).join(' ').slice(0, 2000);
  const cands = REPORT_ORDER.map((k) => ({ report: k, parsed: best(k) })).filter((c) => c.parsed);
  for (const [n, src] of [nm.replace(/[_]+/g, ' '), title].entries()) { const hit = NAMES.find((x) => (n === 0 || x[0] !== 'market') && x[1].test(src)); if (!hit) continue;   // a party called Myntra in the rows is not a marketplace file
    if (hit[0] === 'market') return { report: 'market', parsed: parseMarket(nm, tabs), cands }; if (hit[0] === 'contacts') return { report: 'contacts', cands };
    const c = cands.find((x) => x.report === hit[0]); if (c) return { ...c, cands }; }
  return cands.length === 1 ? { ...cands[0], cands } : { report: '', cands };
}
