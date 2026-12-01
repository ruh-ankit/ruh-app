// Customer App — counter sales file (Excel .xlsx or CSV) read on the phone; nothing is sent until the rows are clean.
// Same reader as the Price List app (copied, so this app keeps to its own folder).
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e <= 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), td = new TextDecoder();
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
async function readXlsx(buf) {
  const z = await unzip(buf), dp = new DOMParser(), x = async (n) => (z[n] ? dp.parseFromString(await z[n](), 'application/xml') : null);
  const ss = await x('xl/sharedStrings.xml'), shared = ss ? [...ss.getElementsByTagName('si')].map((s) => [...s.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  const wb = await x('xl/workbook.xml'), rels = await x('xl/_rels/workbook.xml.rels');
  let target = 'xl/worksheets/sheet1.xml';
  try { const rid = wb.getElementsByTagName('sheet')[0].getAttribute('r:id'); const r = [...rels.getElementsByTagName('Relationship')].find((y) => y.getAttribute('Id') === rid);
    if (r) target = 'xl/' + r.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, ''); } catch { /* first sheet file */ }
  const sh = await x(target) || await x('xl/worksheets/sheet1.xml'); if (!sh) throw new Error('sheet');
  return [...sh.getElementsByTagName('row')].map((row) => { const r = [];
    for (const c of row.getElementsByTagName('c')) { const t = c.getAttribute('t'), vv = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
      r[colNo(c.getAttribute('r') || 'A1')] = t === 's' ? shared[+vv?.textContent] ?? '' : t === 'inlineStr' ? is?.textContent ?? '' : vv ? vv.textContent : ''; }
    for (let i = 0; i < r.length; i++) if (r[i] === undefined) r[i] = '';
    return r; });
}
function readCsv(text) {
  return text.split(/\r?\n/).map((line) => { const r = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { r.push(cur); cur = ''; } else cur += ch; }
    r.push(cur); return r; });
}

/** file → rows (arrays of cells) */
export async function readSheet(file) {
  if (/\.csv$/i.test(file.name) || /csv/.test(file.type)) return readCsv(await file.text());
  return readXlsx(await file.arrayBuffer());
}
// "01/12/2026", "2026-12-01" or an Excel day number → 2026-12-01
const day = (v) => { v = String(v ?? '').trim(); if (!v) return '';
  if (/^\d{5}(\.\d+)?$/.test(v)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5).toISOString().slice(0, 10);
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return ''; };
/** rows → [{ date, sku, design, qty }]: finds the header row (SKU or design + pcs / qty); the server checks the rest */
export function sheetRows(rows) {
  const low = (r) => (r || []).map((c) => String(c ?? '').trim().toLowerCase());
  const h = rows.findIndex((r) => { const x = low(r); return x.some((c) => /sku|design|item|style/.test(c)) && x.some((c) => /^(qty|pcs|quantity|sold|sale qty|qty sold)$|qty|pcs|quantity/.test(c)); });
  if (h < 0) return [];
  const x = low(rows[h]), at = (re) => x.findIndex((c) => re.test(c));
  const iS = at(/sku|barcode/), iD = at(/design|item|style/), iQ = at(/qty|pcs|quantity|sold/), iT = at(/date|day/);
  return rows.slice(h + 1).map((r) => ({ date: iT >= 0 ? day(r[iT]) : '', sku: iS >= 0 ? String(r[iS] ?? '').trim() : '', design: iD >= 0 ? String(r[iD] ?? '').trim() : '',
    qty: ((q) => (/^\d+(\.0+)?$/.test(q) ? String(parseInt(q, 10)) : q))(String(r[iQ] ?? '').trim()) })).filter((r) => (r.sku || r.design) && r.qty !== '').slice(0, 30000);
}
