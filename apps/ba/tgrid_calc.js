// Business Analysis › Plan › Customer targets — the sums only (no screen). Year = April to March, 12 months, index 0 = April.
// A box the owner typed is a "typed mark" (Y, Q1..Q4 or a month like 2026-11). The app never changes a typed box by itself;
// it only fills the free months under it, in the shape of the customer's app target (else last year's shape, else equal).
// solve / edit work on ONE level's typed marks (the screen runs them for Base, My target and Stretch).
export const QM = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]];
export const LEVELS = ['base', 'target', 'stretch'];
export const fyMonths = (fy) => Array.from({ length: 12 }, (_, i) => `${i < 9 ? fy : fy + 1}-${String(((i + 3) % 12) + 1).padStart(2, '0')}`);
export const perIdx = (per) => (typeof per === 'number' ? [per] : per === 'Y' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : QM[Number(per[1]) - 1]);
/** sum that stays null when every part is null */
export const sumN = (a) => { let s = null; for (const v of a) if (v != null) s = (s || 0) + Number(v); return s; };
export function weights(c) {
  for (const a of [c.s, c.h1]) { const w = (a || []).map((v) => Math.max(0, Number(v) || 0)); if (w.length === 12 && w.reduce((x, y) => x + y, 0) > 0) return w; }
  return Array(12).fill(1);
}
function spread(total, idx, w, out) {
  if (!idx.length) return; const t = Math.max(0, Math.round(total)); let sw = idx.reduce((s, i) => s + w[i], 0); const eq = !(sw > 0); if (eq) sw = idx.length;
  let left = t; idx.forEach((i, n) => { const v = n === idx.length - 1 ? left : Math.min(left, Math.round((t * (eq ? 1 : w[i])) / sw)); out[i] = v; left -= v; });
}
/** the 12 month figures that follow from one level's typed marks; a month under no mark stays null (= the app's figure is used) */
export function solve(typed, w, ym) {
  const t = typed || {}, out = Array(12).fill(null), mt = (i) => (t[ym[i]] != null ? Number(t[ym[i]]) : null);
  let locked = 0; const free = [];
  QM.forEach((ms, q) => { const Q = t['Q' + (q + 1)]; ms.forEach((i) => { if (mt(i) != null) out[i] = mt(i); });
    const fr = ms.filter((i) => mt(i) == null), lk = ms.reduce((s, i) => s + (mt(i) || 0), 0);
    if (Q != null) { spread(Number(Q) - lk, fr, w, out); locked += Number(Q); } else { locked += lk; free.push(...fr); } });
  if (t.Y != null) spread(Number(t.Y) - locked, free, w, out);
  return out;
}
/** type (or clear, v = null) one box of one level. Returns { ok, min?, raised, typed } — typed is the new marks (not mutated in place). */
export function edit(typed, w, per, v, ym) {
  const t = { ...(typed || {}) }, key = typeof per === 'number' ? ym[per] : per, raised = [];
  if (v == null) delete t[key]; else t[key] = Math.max(0, Math.round(v));
  const mt = (i) => (t[ym[i]] != null ? Number(t[ym[i]]) : null);
  let lockedY = 0, freeY = 0;
  for (let q = 0; q < 4; q++) { const k = 'Q' + (q + 1), ms = QM[q], lk = ms.reduce((s, i) => s + (mt(i) || 0), 0), fr = ms.filter((i) => mt(i) == null).length;
    if (t[k] != null && (lk > t[k] || (!fr && lk !== t[k]))) { if (key === k) return { ok: false, min: lk }; if (fr) t[k] = lk; else delete t[k]; raised.push(k); }
    if (t[k] != null) lockedY += Number(t[k]); else { lockedY += lk; freeY += fr; } }
  if (t.Y != null && (lockedY > t.Y || (!freeY && lockedY !== t.Y))) { if (key === 'Y') return { ok: false, min: lockedY }; if (freeY) t.Y = lockedY; else delete t.Y; raised.push('Y'); }
  return { ok: true, raised, typed: t };
}
/** a month's working figure for one level: the owner's figure where there is one, else the app's */
export const effAt = (my, s, i) => (my && my[i] != null ? my[i] : (s ? s[i] : null));
export const effValOf = (my, s, per) => sumN(perIdx(per).map((i) => effAt(my, s, i)));
export const hasMyOf = (my, per) => perIdx(per).some((i) => my && my[i] != null);
export const isTypedOf = (typed, per, ym) => (typed || {})[typeof per === 'number' ? ym[per] : per] != null;
// ---- past years: Expand sales, with the owner's typed figure on top where there is one (j = 1 last year, 2, 3)
export const histKey = (per, y) => (typeof per === 'number' ? fyMonths(y)[per] : per === 'Y' ? 'Y' + y : `Q${y}-${per[1]}`);
export function histVal(c, j, per, fy) {
  const y = fy - j, h = c.hist || {}, a = c['h' + j] || [], ymj = fyMonths(y);
  const mv = (i) => (h[ymj[i]] != null ? Number(h[ymj[i]]) : a[i] != null ? a[i] : null);
  const qv = (q) => (h[`Q${y}-${q + 1}`] != null ? Number(h[`Q${y}-${q + 1}`]) : sumN(QM[q].map(mv)));
  if (typeof per === 'number') return mv(per);
  if (per === 'Y') return h['Y' + y] != null ? Number(h['Y' + y]) : sumN([0, 1, 2, 3].map(qv));
  return qv(Number(per[1]) - 1);
}
export const histTyped = (c, j, per, fy) => (c.hist || {})[histKey(per, fy - j)] != null;
