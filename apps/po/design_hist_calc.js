// PO design history — pure engine (no DOM, no network). Ankit 19 Dec: "design number first; history of every earlier
// order of this design — from whom, what, which colour; tap an old PO to see its lines and its receives; a short
// Order-vs-Receive analysis; copy an old PO as a new one; show the earlier colours so the same colour is not typed
// under a new name (Rani → Cherry = a second SKU)".
// Input = public.ruh_po_design_hist(design) → { pos: [ { po, date, exp, sup, orderBy, open, lines:[…], recs:[…] } ] }.
const K = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const N = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const U = (u) => String(u || '').trim().toUpperCase();
const GOT = /^(full|partial|received)/i, SHORT = /^(short close|force close)/i, CANCEL = /^cancel/i;
const NOCALC = (r) => String(r || '').replace(/\s*\[[^\]]*=[^\]]*\]\s*$/, '');   // a reused / copied line starts without the old calculation note
const days = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);

/** the colours this design was ordered in before — newest first, one per colour name */
export function prevColours(hist) {
  const out = [], seen = {};
  ((hist && hist.pos) || []).forEach((p) => (p.lines || []).forEach((l) => {
    const k = K(l.colour); if (!k || seen[k]) return; seen[k] = 1;
    out.push({ colour: String(l.colour).trim().toUpperCase(), po: p.po, date: p.date });
  }));
  return out;
}
/** is this colour new for the design? (false when there is no history to compare with) */
export function isNewColour(hist, colour) {
  const prev = prevColours(hist); if (!prev.length || !K(colour)) return false;
  return !prev.some((x) => K(x.colour) === K(colour));
}
/** the supplier used most for this design (ties → the latest); '' when names are hidden */
export function usualSupplier(hist) {
  const n = {}, order = [];
  ((hist && hist.pos) || []).forEach((p) => { const s = String(p.sup || '').trim(); if (!s || s === '—') return; if (!n[s]) order.push(s); n[s] = (n[s] || 0) + 1; });
  return order.sort((a, b) => n[b] - n[a])[0] || '';
}
/** the last ordered items of one colour (item, unit, rate, note, lot pieces) — for "tap to reuse" */
export function lastItemsOf(hist, colour) {
  for (const p of (hist && hist.pos) || []) {
    const ls = (p.lines || []).filter((l) => K(l.colour) === K(colour));
    if (ls.length) return { po: p.po, lotPcs: N(ls[0].lotPcs) > 0 ? String(N(ls[0].lotPcs)) : '', pmode: setMode(ls),
      items: ls.map((l) => ({ item: l.item || '', qty: '', uom: U(l.uom) || 'PCS', rate: l.rate != null && N(l.rate) > 0 ? String(N(l.rate)) : '', remark: NOCALC(l.remark) })) };
  }
  return null;
}
// a colour priced as a set: 2+ PCS print items with the rate on at most one of them
function setMode(ls) { const pcs = ls.filter((l) => U(l.uom) === 'PCS'); return pcs.length >= 2 && pcs.filter((l) => N(l.rate) > 0).length === 1 ? 'set' : undefined; }
/** an old PO's lines of this design → colour blocks for the New-PO screen (with quantities — "Copy as new") */
export function coloursFromPO(p) {
  const cs = [];
  (p.lines || []).forEach((l) => {
    let c = cs.find((x) => K(x.colour) === K(l.colour));
    if (!c) { c = { colour: String(l.colour || '').trim().toUpperCase(), lotPcs: N(l.lotPcs) > 0 ? String(N(l.lotPcs)) : '', open: false, items: [], _ls: [] }; cs.push(c); }
    c.items.push({ item: l.item || '', qty: l.qty != null ? String(N(l.qty)) : '', uom: U(l.uom) || 'PCS', rate: l.rate != null && N(l.rate) > 0 ? String(N(l.rate)) : '', remark: NOCALC(l.remark) });
    c._ls.push(l);
  });
  cs.forEach((c) => { const m = setMode(c._ls); if (m) c.pmode = m; delete c._ls; });
  if (cs[0]) cs[0].open = true;
  return cs;
}
/** one line for the History list: colours, quantity per unit, receive status */
export function summary(p) {
  const q = {}, cols = [];
  (p.lines || []).forEach((l) => { const u = U(l.uom) || '-'; q[u] = (q[u] || 0) + N(l.qty); const c = String(l.colour || '').trim().toUpperCase(); if (c && !cols.includes(c)) cols.push(c); });
  const a = analyse(p);
  return { colours: cols, qty: q, status: a.status, pct: a.pct };
}
/** Order vs Receive for one old PO. today = 'YYYY-MM-DD' (IST). Never guesses: a figure that is not known is null. */
export function analyse(p, today) {
  const lines = p.lines || [], recs = p.recs || [], byLine = {};
  lines.forEach((l) => { byLine[l.id] = { l, got: 0, short: 0, cancel: N(l.cancelled), recs: [] }; });
  let lastGot = null;
  recs.forEach((r) => { const b = byLine[r.line]; if (!b) return; const q = N(r.qty);
    if (GOT.test(r.type || '')) { b.got += q; b.recs.push(r); if (r.date && (!lastGot || r.date > lastGot)) lastGot = r.date; }
    else if (SHORT.test(r.type || '')) b.short += q;
    else if (CANCEL.test(r.type || '')) b.cancel = Math.max(b.cancel, q); });
  const units = {};
  Object.values(byLine).forEach((b) => { const u = U(b.l.uom) || '-', x = units[u] || (units[u] = { ord: 0, got: 0, short: 0, excess: 0, pending: 0 });
    const ord = N(b.l.qty); x.ord += ord; x.got += b.got; x.short += b.short;
    if (b.got > ord) x.excess += b.got - ord;
    x.pending += Math.max(0, ord - b.got - b.short - b.cancel); });
  const tot = Object.values(units).reduce((s, x) => ({ ord: s.ord + x.ord, got: s.got + Math.min(x.got, x.ord) }), { ord: 0, got: 0 });
  const pct = tot.ord > 0 ? Math.round(tot.got / tot.ord * 100) : null;
  const anyGot = Object.values(units).some((x) => x.got > 0), pend = Object.values(units).some((x) => x.pending > 0);
  const status = !anyGot ? (p.open ? 'none' : 'closed') : pend && p.open ? 'part' : Object.values(units).some((x) => x.short > 0) ? 'short' : 'full';
  // timing
  let timing = null;
  if (p.exp && lastGot) { const d = days(lastGot, p.exp); timing = { kind: d > 0 ? 'late' : 'ontime', days: Math.abs(d), last: lastGot }; }
  else if (p.exp && !anyGot && p.open && today && today > p.exp) timing = { kind: 'overdue', days: days(today, p.exp) };
  else if (lastGot) timing = { kind: 'nodue', last: lastGot };
  // rate: only where a received price was entered
  const changes = []; let known = 0;
  Object.values(byLine).forEach((b) => b.recs.forEach((r) => { if (r.rate == null) return; known++; const o = N(b.l.rate), g = N(r.rate);
    if (o > 0 && Math.abs(g - o) > 0.004) changes.push({ item: b.l.item, colour: b.l.colour, ordered: o, got: g, challan: r.challan || '' }); }));
  const rate = known ? { known, changes } : null;
  // money (only when rates are visible: a line rate that is null means "hidden")
  const hidden = lines.length > 0 && lines.every((l) => l.rate == null);
  const money = hidden ? null : {
    ordered: lines.reduce((s, l) => s + N(l.qty) * N(l.rate), 0),
    received: Object.values(byLine).reduce((s, b) => s + b.recs.reduce((t, r) => t + N(r.qty) * (r.rate != null ? N(r.rate) : N(b.l.rate)), 0), 0) };
  return { units, pct, status, timing, rate, money, lastGot };
}
/** receipts of one line, oldest first, each marked good / short-close / cancel */
export function recsOf(p, lineId) {
  return (p.recs || []).filter((r) => r.line === lineId).map((r) => ({ ...r, kind: GOT.test(r.type || '') ? 'got' : SHORT.test(r.type || '') ? 'short' : CANCEL.test(r.type || '') ? 'cancel' : 'other' }));
}
