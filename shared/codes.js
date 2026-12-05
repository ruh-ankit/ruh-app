// Ruh — barcode (Code 128) and QR code, drawn as SVG in the browser. No outside library (Ankit 5 Dec 2026: labels can print a barcode or a QR code).
// Code 128 uses code set B (every letter, number and sign on a keyboard). QR: byte mode, error level M, sizes 1–6 (up to 106 letters).
const P128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');   // bar/space widths of the 107 symbols (start B = 104, stop = 106)

/** the bar widths of a Code 128 symbol for this text, or null when the text has a letter the code cannot carry */
export function code128(text) {
  const t = String(text ?? ''); if (!t || /[^\x20-\x7e]/.test(t)) return null;
  const v = [104, ...[...t].map((ch) => ch.charCodeAt(0) - 32)];
  v.push(v.reduce((a, x, i) => a + x * (i || 1), 0) % 103, 106);
  return v.map((x) => P128[x]).join('');
}
/** SVG of the barcode. w / h in any unit (the SVG scales); quiet zone of 10 modules each side is inside. */
export function code128Svg(text, { height = 40 } = {}) {
  const w = code128(text); if (!w) return '';
  let x = 10, d = ''; [...w].forEach((n, i) => { const k = Number(n); if (i % 2 === 0) d += `M${x} 0h${k}v${height}h-${k}z`; x += k; });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 10} ${height}" preserveAspectRatio="none" shape-rendering="crispEdges" data-code128><path d="${d}" fill="#000"/></svg>`;
}

// ---------- QR ----------
const QV = [null, [26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2], [172, 16, 4]];   // version: total codewords, EC per block, blocks (level M)
const QA = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
(() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function rs(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); g.forEach((c, j) => { ng[j] ^= c; ng[j + 1] ^= gmul(c, EXP[i]); }); g = ng; }
  const r = new Array(n).fill(0);
  data.forEach((b) => { const f = b ^ r.shift(); r.push(0); for (let j = 0; j < n; j++) r[j] ^= gmul(g[j + 1], f); });
  return r;
}
/** QR matrix (array of rows of 0/1) or null when the text is too long */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(String(text ?? ''))]; if (!bytes.length) return null;
  let ver = 0; for (let v = 1; v <= 6; v++) { const [tot, ec, nb] = QV[v]; if (bytes.length + 2 <= tot - ec * nb) { ver = v; break; } }
  if (!ver) return null;
  const [tot, ecn, nb] = QV[ver], dn = tot - ecn * nb, bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8)); put(0, Math.min(4, dn * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; cw.length < dn; i++) cw.push(i % 2 ? 17 : 236);
  const per = dn / nb, blocks = [], ecs = [];
  for (let b = 0; b < nb; b++) { const d = cw.slice(b * per, (b + 1) * per); blocks.push(d); ecs.push(rs(d, ecn)); }
  const out = []; for (let i = 0; i < per; i++) blocks.forEach((d) => out.push(d[i])); for (let i = 0; i < ecn; i++) ecs.forEach((e) => out.push(e[i]));
  const n = 17 + 4 * ver, M = Array.from({ length: n }, () => new Array(n).fill(0)), F = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (r, c, v) => { M[r][c] = v ? 1 : 0; F[r][c] = true; };
  const finder = (r0, c0) => { for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) { const rr = r0 + r, cc = c0 + c; if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
    set(rr, cc, r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))); } };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (let i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const al = QA[ver]; al.forEach((r) => al.forEach((c) => { if (F[r][c]) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  set(n - 8, 8, 1);
  for (let i = 0; i < 9; i++) { if (!F[8][i]) { F[8][i] = true; } if (!F[i][8]) { F[i][8] = true; } }
  for (let i = 0; i < 8; i++) { F[8][n - 1 - i] = true; F[n - 1 - i][8] = true; }
  const stream = []; out.forEach((b) => { for (let i = 7; i >= 0; i--) stream.push((b >> i) & 1); });
  let k = 0, up = true;
  for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; for (const cc of [c, c - 1]) if (!F[r][cc]) { M[r][cc] = stream[k++] || 0; } } up = !up; }
  const masks = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
  const fmt = (m) => { const d = (0 << 3) | m; let x = d << 10; for (let i = 14; i >= 10; i--) if ((x >> i) & 1) x ^= 0x537 << (i - 10); return ((d << 10) | x) ^ 0x5412; };
  const build = (m) => { const G = M.map((row) => row.slice());
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!F[r][c] && masks[m](r, c)) G[r][c] ^= 1;
    const f = fmt(m), bit = (i) => (f >> i) & 1;
    for (let i = 0; i <= 5; i++) G[8][i] = bit(14 - i); G[8][7] = bit(8); G[8][8] = bit(7); G[7][8] = bit(6); for (let i = 0; i <= 5; i++) G[5 - i][8] = bit(5 - i);
    for (let i = 0; i <= 6; i++) G[n - 1 - i][8] = bit(14 - i); for (let i = 0; i <= 7; i++) G[8][n - 8 + i] = bit(7 - i);
    return G; };
  const score = (G) => { let s = 0;
    for (let a = 0; a < 2; a++) for (let r = 0; r < n; r++) { let run = 1; for (let c = 1; c < n; c++) { const x = a ? G[c][r] : G[r][c], y = a ? G[c - 1][r] : G[r][c - 1]; if (x === y) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) if (G[r][c] === G[r][c + 1] && G[r][c] === G[r + 1][c] && G[r][c] === G[r + 1][c + 1]) s += 3;
    let dark = 0; G.forEach((row) => row.forEach((x) => { dark += x; })); s += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
    return s; };
  let best = null, bs = Infinity; for (let m = 0; m < 8; m++) { const G = build(m), s = score(G); if (s < bs) { bs = s; best = G; } }
  return best;
}
/** SVG of the QR code (quiet zone of 4 modules inside) */
export function qrSvg(text) {
  const G = qr(text); if (!G) return ''; const n = G.length; let d = '';
  G.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" data-qr><path d="${d}" fill="#000"/></svg>`;
}
