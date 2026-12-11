// RUH — reads an OLD Excel file (.xls, Excel 97–2003) into rows, with no library (lead, 7 Dec 2026: Expand's "Ledger Detail" screen exports .xls).
// xlsTables(Uint8Array) → [{ name, rows: [[cell, …], …] }]. Cells are text; a date cell becomes "2026-12-06", a number its plain digits.
// Two layers: the file is a small "file system" (OLE compound file) holding one stream "Workbook"; the stream is a list of records (BIFF8).
const u16 = (b, o) => b[o] | (b[o + 1] << 8), u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const END = 0xFFFFFFFE, FREE = 0xFFFFFFFF;

function workbookStream(b) {
  if (u32(b, 0) !== 0xE011CFD0) throw new Error('not xls');
  const ss = 1 << u16(b, 30), ms = 1 << u16(b, 32), nFat = u32(b, 44), dir0 = u32(b, 48), cut = u32(b, 56), mini0 = u32(b, 60), dif0 = u32(b, 68);
  // STRM-01: sector s starts at (s+1)*ss — the header is one sector. For 512-byte files this is 512 + s*512 as before,
  // but for OLE v4 (4 KB sectors, u16(b,30)===12) sector 0 is at byte 4096, not 512.
  const at = (s) => (s + 1) * ss, fatSecs = [];
  for (let i = 0; i < 109 && fatSecs.length < nFat; i++) { const s = u32(b, 76 + i * 4); if (s < END) fatSecs.push(s); }
  for (let s = dif0, g = 0; s < END && g < 1e4 && fatSecs.length < nFat; g++) { const o = at(s); for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) { const v = u32(b, o + i * 4); if (v < END) fatSecs.push(v); } s = u32(b, o + ss - 4); }
  const fat = (s) => { const k = Math.floor(s / (ss / 4)); return k < fatSecs.length ? u32(b, at(fatSecs[k]) + (s % (ss / 4)) * 4) : END; };
  const chain = (s, size) => { const parts = []; let n = 0; for (let g = 0; s < END && g < 4e6; g++) { const o = at(s); if (o + ss > b.length + ss) break; parts.push(b.subarray(o, Math.min(o + ss, b.length))); n += ss; s = fat(s); }
    const out = new Uint8Array(n); let p = 0; for (const x of parts) { out.set(x, p); p += ss; } return size != null && size < n ? out.subarray(0, size) : out; };
  const dir = chain(dir0); let root = null, wb = null;
  for (let o = 0; o + 128 <= dir.length; o += 128) { const len = u16(dir, o + 64), type = dir[o + 66]; if (!type || len < 2) continue;
    let name = ''; for (let i = 0; i < len - 2; i += 2) name += String.fromCharCode(u16(dir, o + i));
    const e = { start: u32(dir, o + 116), size: u32(dir, o + 120) };
    if (type === 5) root = e; else if (type === 2 && /^(workbook|book)$/i.test(name) && (!wb || /^workbook$/i.test(name))) wb = e; }
  if (!wb) throw new Error('no workbook');
  if (wb.size >= cut || !root) return chain(wb.start, wb.size);
  // a small workbook lives in the "mini stream" (64-byte pieces inside the root entry's stream)
  const mini = chain(root.start, root.size), mfat = chain(mini0), out = new Uint8Array(Math.ceil(wb.size / ms) * ms); let p = 0;
  for (let s = wb.start, g = 0; s < END && g < 1e6 && p < out.length; g++) { out.set(mini.subarray(s * ms, s * ms + ms), p); p += ms; s = u32(mfat, s * 4); }
  return out.subarray(0, wb.size);
}

// a text inside records; `segs` = the record's data and the data of its CONTINUE records (a text may cross from one to the next)
function reader(segs) { let si = 0, o = 0;
  const left = () => segs[si].length - o, step = () => { si++; o = 0; };
  const need = () => { while (si < segs.length && left() <= 0) step(); return si < segs.length; };
  const byte = () => (need() ? segs[si][o++] : 0), w = () => byte() | (byte() << 8), d = () => (w() | (w() << 16)) >>> 0;
  const skip = (n) => { while (n > 0 && need()) { const k = Math.min(n, left()); o += k; n -= k; } };
  const text = (cch) => { let fl = byte(), runs = 0, ext = 0, s = ''; if (fl & 8) runs = w(); if (fl & 4) ext = d();
    for (let i = 0; i < cch; i++) { if (left() <= 0) { step(); if (si >= segs.length) break; fl = (fl & ~1) | (segs[si][o++] & 1); }   // a CONTINUE piece starts with its own "wide?" byte
      s += String.fromCharCode(fl & 1 ? (segs[si][o] | (segs[si][o + 1] << 8)) : segs[si][o]); o += fl & 1 ? 2 : 1; }
    skip(runs * 4 + ext); return s; };
  return { byte, w, d, text, more: () => need() }; }

const isDateFmt = (id, custom) => { if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58)) return true;
  // BIN-01: strip quoted text, [brackets], \escapes and _x / *x width-fill tokens, then require a run of ONLY date/
  // time letters. Accounting suffixes like Dr, Cr, Rs are letter-runs with other letters, so they stay literal, not dates.
  const f = String(custom[id] || '').replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '').replace(/[_*]./g, '');
  if (!f || /general/i.test(f)) return false; return (f.match(/[a-z]+/gi) || []).some((w) => /^[dmyhs]+$/i.test(w)); };
const p2 = (n) => String(n).padStart(2, '0');
const num = (v) => (Number.isFinite(v) ? String(+v.toFixed(6)) : '');
const day = (v, d1904) => { if (!(v >= 1 && v < 110000)) return num(v); const t = new Date(Date.UTC(1899, 11, 30) + (Math.floor(v) + (d1904 ? 1462 : 0)) * 864e5);
  return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())}`; };
const rk = (v) => { let x; if (v & 2) x = v >> 2; else { const dv = new DataView(new ArrayBuffer(8)); dv.setUint32(4, v & 0xFFFFFFFC, true); dv.setUint32(0, 0, true); x = dv.getFloat64(0, true); } return v & 1 ? x / 100 : x; };

/** old Excel bytes → [{ name, rows }] (at most `max` rows a sheet) */
export function xlsTables(bytes, max = 400000) {
  const s = workbookStream(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)), dv = new DataView(s.buffer, s.byteOffset, s.byteLength);
  const recs = []; for (let o = 0; o + 4 <= s.length;) { const id = u16(s, o), len = u16(s, o + 2); recs.push([id, o + 4, len]); o += 4 + len; }
  const data = (r) => s.subarray(r[1], r[1] + r[2]), sst = [], xf = [], fmt = {}, names = [], sheets = []; let d1904 = false, depth = 0, cur = null, pend = null;
  const put = (r, c, v) => { if (!cur || r >= max || c > 255 || v === '' || v == null) return; (cur.cells[r] = cur.cells[r] || [])[c] = v; };
  const cell = (ix, v) => (isDateFmt((xf[ix] || 0), fmt) ? day(v, d1904) : num(v));
  for (let i = 0; i < recs.length; i++) { const r = recs[i], id = r[0], o = r[1], len = r[2];
    if (id === 0x809) { depth++; if (depth === 1) { const sub = u16(s, o + 2);   // BIN-01: decide by the substream type word, not by i>0 (a WRITEPROT/FILEPASS at record 0 pushes Globals to i=1)
      if (sub === 0x0005) cur = null;   // Workbook Globals (SST, formats): parse it wherever it sits
      else { cur = sub === 0x10 ? { name: names[sheets.length] || '', cells: [] } : { skip: true, cells: [] }; sheets.push(cur); } } continue; }
    if (id === 0x0A) { depth--; if (depth === 0) cur = null; continue; }
    if (!cur) {   // the workbook's own part: texts, formats, sheet names
      if (id === 0xFC) { const segs = [data(r)]; while (recs[i + 1] && recs[i + 1][0] === 0x3C) segs.push(data(recs[++i])); const rd = reader(segs); rd.d(); const n = rd.d(); for (let k = 0; k < n && rd.more(); k++) sst.push(rd.text(rd.w())); }
      else if (id === 0xE0) xf.push(u16(s, o + 2));
      else if (id === 0x41E) { const rd = reader([data(r)]); const ix = rd.w(); fmt[ix] = rd.text(rd.w()); }
      else if (id === 0x85) { const rd = reader([s.subarray(o + 6, o + len)]); names.push(rd.text(rd.byte())); }
      else if (id === 0x22) d1904 = u16(s, o) === 1;
      continue; }
    if (cur.skip || depth !== 1) continue;
    const row = len >= 6 ? u16(s, o) : 0, col = len >= 6 ? u16(s, o + 2) : 0, ix = len >= 6 ? u16(s, o + 4) : 0;
    if (id === 0xFD) put(row, col, sst[u32(s, o + 6)] || '');
    else if (id === 0x204) { const rd = reader([s.subarray(o + 6, o + len)]); put(row, col, rd.text(rd.w())); }
    else if (id === 0x203) put(row, col, cell(ix, dv.getFloat64(o + 6, true)));
    else if (id === 0x27E) put(row, col, cell(ix, rk(u32(s, o + 6))));
    else if (id === 0xBD) { const last = u16(s, o + len - 2); for (let c = col, p = o + 4; c <= last && p + 6 <= o + len - 2; c++, p += 6) put(row, c, cell(u16(s, p), rk(u32(s, p + 2)))); }
    else if (id === 0x06) { if (u16(s, o + 12) === 0xFFFF) { const t = s[o + 6]; if (t === 0) pend = [row, col]; else if (t === 1) put(row, col, s[o + 8] ? 'TRUE' : 'FALSE'); } else put(row, col, cell(ix, dv.getFloat64(o + 6, true))); }
    else if (id === 0x207 && pend) { const segs = [data(r)]; while (recs[i + 1] && recs[i + 1][0] === 0x3C) segs.push(data(recs[++i])); const rd = reader(segs); put(pend[0], pend[1], rd.text(rd.w())); pend = null; }
  }
  return sheets.filter((t) => !t.skip).map((t) => { const w = t.cells.reduce((m, r) => Math.max(m, r ? r.length : 0), 0), rows = [];
    for (let r = 0; r < t.cells.length; r++) { const src = t.cells[r] || [], line = new Array(w).fill(''); for (let c = 0; c < src.length; c++) if (src[c] != null) line[c] = src[c]; rows.push(line); }
    while (rows.length && rows[rows.length - 1].every((v) => v === '')) rows.pop();
    return { name: t.name, rows }; });
}
