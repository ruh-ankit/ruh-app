// Excel .xlsx bytes → rows of text cells, for the phone, the server door (Deno) and the tests (node) alike: no DOMParser.
// Made for real Expand files (6 Dec 2026): every tag has a prefix (<x:row>, <x:c>, <x:v>) and one sheet can be 150 MB of XML,
// so a sheet is read as a STREAM, row by row, and is never held whole in memory. Pictures and styles inside the file are skipped.
// supabase/functions/ba-drive-in/xlsx_rows.js is a copy of this file — change both together (tests/drive_grid_test.mjs checks).
const td = new TextDecoder();
function entries(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = {};
  if (u8.byteLength < 22) throw new Error('zip');                 // BUG-01: a file smaller than an empty EOCD is not a zip
  let e = u8.byteLength - 22; const lim = Math.max(0, e - 65557); // BUG-01: bound the back-scan to the 65557-byte comment window; allow EOCD at offset 0
  while (e >= lim && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < lim) throw new Error('zip');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    const off = v.getUint32(p + 42, true), name = td.decode(u8.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    out[name] = () => { const s = new Blob([u8.subarray(start, start + size)]).stream(); return (method === 0 ? s : s.pipeThrough(new DecompressionStream('deflate-raw'))).pipeThrough(new TextDecoderStream()); };
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function whole(z, n) { if (!z[n]) return ''; let s = ''; const r = z[n]().getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; s += value; } return s; }
const unx = (s) => (s.indexOf('&') < 0 ? s : s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&'));
const texts = (xml) => { let o = ''; for (const m of xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)) o += unx(m[1]); return o; };
const attr = (tag, k) => { const m = tag.match(new RegExp('(?:^|\\s)' + k + '="([^"]*)"')); return m ? m[1] : ''; };
const colNo = (ref) => { let n = 0; for (let i = 0; i < ref.length; i++) { const c = ref.charCodeAt(i); if (c < 65 || c > 90) break; n = n * 26 + c - 64; } return n - 1; };
const ROW = /<(?:\w+:)?row(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?row>/g, CELL = /<(?:\w+:)?c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g, VAL = /<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/;
function rowOf(inner, shared) { const r = []; let col = -1;
  for (const c of inner.matchAll(CELL)) { const ref = attr(c[1], 'r'); col = ref ? colNo(ref) : col + 1;   // BUG-01: a cell with no r="A1" is the next column, not column 0
    const t = attr(c[1], 't'), body = c[2] || '', vm = body.match(VAL);
    r[col] = t === 's' ? shared[+(vm ? vm[1] : -1)] ?? '' : t === 'inlineStr' ? texts(body) : vm ? unx(vm[1]) : ''; }
  for (let i = 0; i < r.length; i++) if (r[i] === undefined) r[i] = '';
  return r; }
/** .xlsx bytes (Uint8Array) → [{ name, rows }] for up to 12 sheets; at most `max` rows a sheet */
export async function xlsxTables(u8, max = 400000) {
  const z = entries(u8);
  const shared = [...(await whole(z, 'xl/sharedStrings.xml')).matchAll(/<(?:\w+:)?si(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => texts(m[1]));
  const wb = await whole(z, 'xl/workbook.xml'), rels = await whole(z, 'xl/_rels/workbook.xml.rels'), relOf = {};
  for (const m of rels.matchAll(/<Relationship\s([^>]*?)\/?>/g)) relOf[attr(m[1], 'Id')] = 'xl/' + attr(m[1], 'Target').replace(/^\/?xl\//, '').replace(/^\//, '');
  const sheets = [...wb.matchAll(/<(?:\w+:)?sheet\s([^>]*?)\/?>/g)].map((m) => ({ name: unx(attr(m[1], 'name')), file: relOf[attr(m[1], 'r:id')] })).filter((s) => s.file && z[s.file]);
  if (!sheets.length && z['xl/worksheets/sheet1.xml']) sheets.push({ name: '', file: 'xl/worksheets/sheet1.xml' });
  const out = [];
  for (const s of sheets.slice(0, 12)) { const rows = [], rd = z[s.file]().getReader(); let buf = '';
    for (;;) { const { done, value } = await rd.read(); if (value) buf += value;
      let end = 0; ROW.lastIndex = 0;
      for (let m; rows.length < max && (m = ROW.exec(buf));) { rows.push(rowOf(m[1], shared)); end = ROW.lastIndex; }
      if (end) buf = buf.slice(end);
      else if (buf.length > 5e6 && !/<(?:\w+:)?row[\s>]/.test(buf)) buf = buf.slice(-200);   // styles before the first row are dropped
      else if (buf.length > 60e6) throw new Error('This Excel file has a row too large to read.');   // STRM-02: bound one unclosed/huge row so the worker never runs out of memory
      if (done || rows.length >= max) { if (!done) rd.cancel().catch(() => {}); break; } }
    if (rows.length) out.push({ name: s.name, rows }); }
  return out;
}
