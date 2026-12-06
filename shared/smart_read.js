// Smart reader (6 Dec 2026, Ankit): a person gives ANY file — Excel, CSV / text, PDF, a web-page table — and the app finds the
// data by itself. Everything is read on the phone; nothing is sent until the rows are clean. Photos, scanned PDFs and the old
// .xls format are NOT read yet: readAny() says so (need: 'photo' | 'xls') and the screen shows a plain message.
// Used by: Customer App (counter sales / goods received), Business Analysis (file inbox). pdf.js (Mozilla, Apache-2.0) is in
// web/vendor/pdfjs and is loaded only when a PDF is picked.
const td = new TextDecoder();
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e <= 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    const off = v.getUint32(p + 42, true), name = td.decode(u8.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = u8.subarray(start, start + size);
    out[name] = async () => td.decode(method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    p += 46 + nl + xl + cl;
  }
  return out;
}
const colNo = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
async function xlsxTables(buf) {
  const z = await unzip(buf), dp = new DOMParser(), x = async (n) => (z[n] ? dp.parseFromString(await z[n](), 'application/xml') : null);
  const ss = await x('xl/sharedStrings.xml'), shared = ss ? [...ss.getElementsByTagName('si')].map((s) => [...s.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  const wb = await x('xl/workbook.xml'), rels = await x('xl/_rels/workbook.xml.rels'), out = [];
  const relOf = (rid) => { const r = rels && [...rels.getElementsByTagName('Relationship')].find((y) => y.getAttribute('Id') === rid); return r ? 'xl/' + r.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, '') : ''; };
  const sheets = wb ? [...wb.getElementsByTagName('sheet')].map((s) => ({ name: s.getAttribute('name') || '', file: relOf(s.getAttribute('r:id')) })) : [];
  if (!sheets.length) sheets.push({ name: '', file: 'xl/worksheets/sheet1.xml' });
  for (const s of sheets.slice(0, 12)) { const sh = await x(s.file); if (!sh) continue;
    const rows = [...sh.getElementsByTagName('row')].map((row) => { const r = [];
      for (const c of row.getElementsByTagName('c')) { const t = c.getAttribute('t'), vv = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
        r[colNo(c.getAttribute('r') || 'A1')] = t === 's' ? shared[+vv?.textContent] ?? '' : t === 'inlineStr' ? is?.textContent ?? '' : vv ? vv.textContent : ''; }
      for (let i = 0; i < r.length; i++) if (r[i] === undefined) r[i] = '';
      return r; });
    if (rows.length) out.push({ name: s.name, rows }); }
  return out;
}
/** text with any separator (comma, tab, ; or |) → rows */
export function textRows(text) {
  const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/), head = lines.slice(0, 15).join('\n');
  const sep = [',', '\t', ';', '|'].map((s) => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  return lines.filter((l) => l.trim()).map((line) => { const r = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === sep) { r.push(cur.trim()); cur = ''; } else cur += ch; }
    r.push(cur.trim()); return r; });
}
const htmlTables = (text) => [...new DOMParser().parseFromString(text, 'text/html').querySelectorAll('table')].map((t, i) => ({ name: 'Table ' + (i + 1),
  rows: [...t.querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => c.textContent.replace(/\s+/g, ' ').trim())) })).filter((t) => t.rows.length);

/** PDF text lines → rows whose cells sit under the header they belong to (by position on the page) */
export function linesToRows(lines) {
  const wordy = (l) => l.length >= 3 && l.filter((c) => !/\d/.test(c.s)).length >= l.length * 0.6;
  const h = lines.findIndex(wordy); if (h < 0) return lines.map((l) => l.map((c) => c.s));
  const H = lines[h], cut = H.slice(0, -1).map((c, i) => (c.x1 + H[i + 1].x0) / 2);
  const colOf = (c) => { const m = (c.x0 + c.x1) / 2; let i = 0; while (i < cut.length && m > cut[i]) i++; return i; };
  return lines.map((l, n) => { if (n < h) return l.map((c) => c.s); const r = H.map(() => '');
    for (const c of l) { const i = colOf(c); r[i] = r[i] ? r[i] + ' ' + c.s : c.s; } return r; });
}
let pdfjs = null;
async function pdfTables(buf) {
  if (!pdfjs) { pdfjs = await import(new URL('../vendor/pdfjs/pdf.min.js', import.meta.url).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.js', import.meta.url).href; }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise, lines = [];
  for (let p = 1; p <= Math.min(doc.numPages, 300); p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    const it = tc.items.filter((i) => i.str && i.str.trim()).map((i) => ({ s: i.str.trim(), x0: i.transform[4], x1: i.transform[4] + i.width, y: i.transform[5] })).sort((a, b) => b.y - a.y || a.x0 - b.x0);
    let cur = null;
    for (const i of it) { if (!cur || Math.abs(cur.y - i.y) > 3) { cur = { y: i.y, c: [] }; lines.push(cur.c); } cur.c.push(i); }
  }
  // words closer than a small gap are one cell
  const rows = lines.map((l) => { l.sort((a, b) => a.x0 - b.x0); const o = [];
    for (const i of l) { const k = o[o.length - 1]; if (k && i.x0 - k.x1 < 5) { k.s += (i.x0 - k.x1 > 0.8 ? ' ' : '') + i.s; k.x1 = Math.max(k.x1, i.x1); } else o.push({ s: i.s, x0: i.x0, x1: i.x1 }); }
    return o; });
  return rows.length ? [{ name: 'PDF', rows: linesToRows(rows) }] : [];
}

/** ANY file → { ok, type, tables: [{ name, rows }] } or { ok: false, need: 'photo' | 'xls' | 'empty' } */
export async function readAny(file) {
  const buf = await file.arrayBuffer(), b = new Uint8Array(buf.slice(0, 8)), nm = String(file.name || '').toLowerCase(), hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  let type = '', tables = [];
  try {
    if (hex.startsWith('504b0304')) { type = 'excel'; tables = await xlsxTables(buf); }
    else if (hex.startsWith('25504446')) { type = 'pdf'; tables = await pdfTables(buf); if (!tables.length) return { ok: false, type, need: 'photo' }; }
    else if (hex.startsWith('d0cf11e0')) return { ok: false, type: 'xls', need: 'xls' };
    else if (/^image\//.test(file.type || '') || /\.(jpe?g|png|heic|webp|gif|bmp)$/.test(nm) || /^(ffd8ff|89504e47)/.test(hex)) return { ok: false, type: 'photo', need: 'photo' };
    else { const text = td.decode(buf); if (/<table[\s>]/i.test(text.slice(0, 200000))) { type = 'web'; tables = htmlTables(text); } else { type = 'text'; tables = [{ name: '', rows: textRows(text) }]; } }
  } catch { return { ok: false, type, need: 'empty' }; }
  tables = tables.filter((t) => t.rows && t.rows.length > 1);
  return tables.length ? { ok: true, type, tables } : { ok: false, type, need: 'empty' };
}

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const p2 = (n) => String(n).padStart(2, '0');
const okDay = (y, m, d) => (y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${p2(m)}-${p2(d)}` : '');
/** any way of writing a day (and time) → { d: '2026-12-01', t: '14:35' }; day first, as written in India */
export function toDay(v) {
  v = String(v ?? '').trim(); if (!v) return { d: '', t: '' };
  let t = '', m = v.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?\.?m?\.?/i);
  if (m) { let h = +m[1]; const ap = (m[3] || '').toLowerCase(); if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0; if (h < 24 && +m[2] < 60) t = `${p2(h)}:${m[2]}`; }
  if (/^\d{5}(\.\d+)?$/.test(v)) { const f = +v - Math.floor(+v), mins = Math.round(f * 1440);
    return { d: new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5).toISOString().slice(0, 10), t: f > 0 ? `${p2(Math.floor(mins / 60) % 24)}:${p2(mins % 60)}` : '' }; }
  m = v.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (m) return { d: okDay(+m[1], +m[2], +m[3]), t };
  m = v.match(/(\d{1,2})[-/. ]+([A-Za-z]{3})[A-Za-z]*[-/. ,]+(\d{2,4})/); if (m && MON[m[2].toLowerCase()]) return { d: okDay(+(m[3].length === 2 ? '20' + m[3] : m[3]), MON[m[2].toLowerCase()], +m[1]), t };
  m = v.match(/([A-Za-z]{3})[A-Za-z]*[-/. ]+(\d{1,2})[-/. ,]+(\d{4})/); if (m && MON[m[1].toLowerCase()]) return { d: okDay(+m[3], MON[m[1].toLowerCase()], +m[2]), t };
  m = v.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) { let dd = +m[1], mm = +m[2]; if (mm > 12 && dd <= 12) [dd, mm] = [mm, dd]; return { d: okDay(+(m[3].length === 2 ? '20' + m[3] : m[3]), mm, dd), t }; }
  return { d: '', t };
}
const num = (v) => { const s = String(v ?? '').replace(/,/g, '').match(/-?\d+(\.\d+)?/); return s ? +s[0] : NaN; };

// what each column may be called (English, Hindi, Bengali, and the usual shop-software names). Order matters: the first match wins.
const COLS = [
  ['recv', /recei?v|inward|grn|arriv|goods\s*in|माल\s*आया|प्राप्त|মাল\s*এল|প্রাপ্ত/i],
  ['rack', /rack|shelf|display|रैक|তাক/i],
  ['time', /^\s*(sale\s*|bill\s*)?time\s*$|समय|সময়/i],
  ['date', /date|^\s*day\s*$|^\s*dt\.?\s*$|तारीख|दिनांक|তারিখ/i],
  ['sku', /sku|bar\s*code|ean|item\s*code|product\s*code|style\s*code|कोड|কোড/i],
  ['design', /design|style|article|item|product|particular|description|डिज़ाइन|डिजाइन|माल|ডিজাইন/i],
  ['qty', /qty|quantity|pcs|pieces|^\s*nos?\.?\s*$|units?|sold|पीस|मात्रा|নগ|পিস|সংখ্যা/i],
  ['bill', /bill|invoice|voucher|memo|बिल|বিল/i],
];
const low = (r) => (r || []).map((c) => String(c ?? '').trim());
function mapHead(head) {
  const m = {}, used = new Set();
  for (const [k, re] of COLS) { let i = -1;
    if (k === 'qty') i = head.findIndex((c, j) => !used.has(j) && /sold|sale|बिक|বিক্রি/i.test(c) && re.test(c) && !/date|time|amount|value|rate|price/i.test(c));
    if (i < 0) i = head.findIndex((c, j) => !used.has(j) && re.test(c) && !(k === 'qty' && /date|time|amount|value|rate|price/i.test(c)) && !(k === 'design' && /qty|date|rate|amount/i.test(c))
      && !((k === 'recv' || k === 'rack') && /qty|quantity|pcs|pieces|amount|value|\bno\b/i.test(c)));
    if (i >= 0) { m[k] = i; used.add(i); } }
  return m;
}
/** rows → the best reading: { ok, kind: 'sale' | 'in', rows: [{ sku, design, qty, date, time, recv, rack, bill }], read, total, cols, from, to } */
export function smartRows(rows) {
  rows = (rows || []).map(low);
  let h = -1, best = 0, M = {};
  rows.slice(0, 60).forEach((r, i) => { const m = mapHead(r), n = Object.keys(m).length; if ((m.sku != null || m.design != null) && m.qty != null && n > best) { best = n; h = i; M = m; } });
  if (h < 0) {   // no heading row: look at what the cells hold
    const body = rows.slice(0, 300), w = Math.max(0, ...body.map((r) => r.length)), sc = (f) => Array.from({ length: w }, (_, i) => body.filter((r) => f(r[i] || '')).length / Math.max(1, body.length));
    const top = (a, min) => { const i = a.indexOf(Math.max(...a)); return a[i] >= min ? i : -1; };
    const iS = top(sc((c) => /^RUH/i.test(c)), 0.3), iT = top(sc((c) => !!toDay(c).d && !/^\d{1,4}$/.test(c)), 0.3);
    const iQ = top(sc((c) => /^\d{1,3}(\.0+)?$/.test(c)).map((v, i) => (i === iS || i === iT ? 0 : v)), 0.3);
    if (iS < 0 || iQ < 0) return { ok: false, total: rows.length };
    M = { sku: iS, qty: iQ }; if (iT >= 0) M.date = iT; h = -1;
  }
  const at = (r, k) => (M[k] != null ? r[M[k]] || '' : ''), headRow = h >= 0 ? rows[h].join('|') : null;
  const out = [];
  for (const r of rows.slice(h + 1)) { if (headRow && r.join('|') === headRow) continue;
    const q = num(at(r, 'qty')), sku = at(r, 'sku'), design = at(r, 'design'); if (!(sku || design) || !(q > 0) || /total|कुल|মোট/i.test(sku + ' ' + design)) continue;
    const dt = toDay(at(r, 'date')), tm = M.time != null ? toDay(at(r, 'time')).t : dt.t;
    out.push({ sku, design, qty: String(Math.round(q)), date: dt.d, time: tm, recv: toDay(at(r, 'recv')).d, rack: toDay(at(r, 'rack')).d, bill: at(r, 'bill') }); }
  const kind = M.date == null && (M.recv != null || M.rack != null) ? 'in' : 'sale', days = out.map((r) => r.date || r.recv || r.rack).filter(Boolean).sort();
  return { ok: out.length > 0, kind, rows: out.slice(0, 30000), read: out.length, total: rows.length - (h + 1), cols: h >= 0 ? Object.fromEntries(Object.entries(M).map(([k, i]) => [k, rows[h][i]])) : { sku: '', qty: '' },
    from: days[0] || '', to: days[days.length - 1] || '', pcs: out.reduce((a, r) => a + +r.qty, 0), times: out.filter((r) => r.time).length };
}
/** the sheet (of several) that reads best */
export function bestRead(tables) { let b = null; for (const t of tables || []) { const r = smartRows(t.rows); if (r.ok && (!b || r.read > b.read)) b = { ...r, sheet: t.name }; } return b || { ok: false }; }

// Business Analysis: which of our own reports is this? (by the words in its headings and its file name)
const KINDS = [
  ['outstanding', /due\s*date|over\s*due|outstanding|pending\s*amount|ageing|aging/i],
  ['stock', /closing\s*(qty|stock|bal)|stock\s*value|inward\s*date|godown/i],
  ['returns', /credit\s*note|sales?\s*return|return\s*(qty|no)/i],
  ['market', /order\s*id|sub\s*order|awb|settlement|seller\s*sku/i],
  ['bank', /narration|withdrawal|deposit|che?que|utr/i],
  ['purchase', /purchase|supplier|vendor/i],
  ['sales', /(invoice|bill)\s*(no|number|date)|sales?\s*register/i],
  ['ledger', /debit|credit|particulars|ledger/i],
];
export function guessReport(tables, fileName) {
  const t = (tables || []).slice().sort((a, b) => b.rows.length - a.rows.length)[0]; if (!t) return { kind: 'unknown', rows: 0, head: [] };
  const top = t.rows.slice(0, 40).map(low), h = top.reduce((b, r, i) => (r.filter((c) => c && !/^\d/.test(c)).length > top[b].filter((c) => c && !/^\d/.test(c)).length ? i : b), 0);
  const words = top[h].join(' | '), k = KINDS.find(([, re]) => re.test(words)) || KINDS.find(([, re]) => re.test(String(fileName || '').replace(/[_-]+/g, ' ')));
  return { kind: k ? k[0] : 'unknown', sheet: t.name, head: top[h].filter(Boolean).slice(0, 40), at: h, rows: t.rows.length - h - 1, data: t.rows.slice(h + 1) };
}
