/* Production — design number first (Ankit 19 Dec 2026: "Just as we did for po … Design number 1st, new order, history then everything else" + "Make the app smart").
 * Pure sums only: no screen, no server. Every figure is read from the lots, the sales read and the PO read the caller hands in.
 * Nothing here opens a lot, picks a karigar or changes a number — the slip only OFFERS what these return. */
import { dKey, designLots, groups, fabricPer, daysBetween, lotSales, sizeGuess, madePcs, isOpen } from './centre_calc.js';

const up = (s) => String(s == null ? '' : s).trim().toUpperCase().replace(/\s+/g, ' ');
const fin = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100, r3 = (n) => Math.round(n * 1000) / 1000;
const SHUT = ['Force Closed', 'Cancelled'];
const median = (a) => { const s = a.filter((x) => x >= 0).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const byDate = (a, c) => String(a.job.date).localeCompare(String(c.job.date)) || String(a.job.no).localeCompare(String(c.job.no), undefined, { numeric: true });

/** colours are the same when their letters and digits are the same (RANI PINK = Rani-Pink) */
export const colKey = (c) => up(c).replace(/[^A-Z0-9]/g, '');

/** the real lots of one design, oldest first (cancelled and force-closed lots and practice lots left out) */
export function lotsOfDesign(bundles, design) {
  const k = dKey(design); if (!k) return [];
  return (bundles || []).filter((b) => b && b.job && dKey(b.job.design) === k && !SHUT.includes(b.res.status) && !/^TEST-/i.test(String(b.job.no))).sort(byDate);
}

/** colours this design was made in before → [{ colour, key, lots, last, lot }] newest first. lot = the lot size last typed for it (0 = not typed). */
export function coloursBefore(bundles, design) {
  const by = {};
  lotsOfDesign(bundles, design).forEach((b) => b.cols.forEach((c) => {
    if ((c.status || 'Open') === 'Cancelled' || !colKey(c.name)) return;
    const o = (by[colKey(c.name)] = by[colKey(c.name)] || { colour: c.name, key: colKey(c.name), lots: 0, last: '', lot: 0 });
    o.lots++; if (String(b.job.date) >= o.last) { o.last = String(b.job.date || ''); o.colour = c.name; if (fin(c.lot) > 0) o.lot = fin(c.lot); }
  }));
  return Object.values(by).sort((a, c) => c.last.localeCompare(a.last) || a.colour.localeCompare(c.colour));
}

/** is this colour new for the design? near = an earlier colour whose name sits inside this one or the other way round (MUSTARD / MUSTARD YELLOW).
 *  A design never made before has nothing to compare with: never "new". */
export function colourCheck(colour, before) {
  const k = colKey(colour); if (!k || !(before || []).length) return { isNew: false, near: '' };
  if (before.some((b) => b.key === k)) return { isNew: false, near: '' };
  const n = before.find((b) => b.key.length >= 3 && k.length >= 3 && (b.key.includes(k) || k.includes(b.key)));
  return { isNew: true, near: n ? n.colour : '' };
}

/** History of one design: every lot (newest first) with its colours, who worked on it at each stage, days taken, pieces short, rejects.
 *  o = { sales: { sold, ret } | null }  → { n, open, pcs, made, lots, colours, sale } */
export function designHistory(bundles, design, today, o = {}) {
  const lots = lotsOfDesign(bundles, design), g = designLots(lots, today)[0], rows = g ? g.lots : [];
  const byNo = {}; lots.forEach((b) => { byNo[b.job.no] = b; });
  const out = rows.map((l) => {
    const b = byNo[l.job], work = {};
    groups(b).forEach((x) => { const k = up(x.stage) + '|' + x.karigar, w = (work[k] = work[k] || { stage: x.stage, karigar: x.name, given: {}, back: {}, pending: {}, first: '', lastBack: '', due: '' });
      const u = /^(PCS|SETS)$/i.test(x.uom || 'PCS') ? 'PCS' : up(x.uom);
      w.given[u] = r3((w.given[u] || 0) + x.given); w.back[u] = r3((w.back[u] || 0) + x.back); if (x.pending > 0.001) w.pending[u] = r3((w.pending[u] || 0) + x.pending);
      if (x.first && (!w.first || x.first < w.first)) w.first = x.first; if (x.lastBack > w.lastBack) w.lastBack = x.lastBack; if (x.due > w.due) w.due = x.due; });
    const ws = Object.values(work).map((w) => { const open = Object.keys(w.pending).length > 0;
      return { ...w, open, days: w.first ? Math.max(0, daysBetween(w.first, open ? today : w.lastBack || today)) : 0, late: !!(w.due && (open ? today > w.due : w.lastBack > w.due)) }; })
      .sort((a, c) => String(a.first).localeCompare(String(c.first)));
    const rej = (b.holds || []).filter((h) => /^rejected$/i.test(String(h.st || ''))).reduce((a, h) => a + fin(h.qty), 0);
    return { ...l, colours: b.cols.filter((c) => (c.status || 'Open') !== 'Cancelled').map((c) => ({ colour: c.name, lot: fin(c.lot) })), work: ws,
      short: l.done && l.pcs > 0 ? Math.max(0, r3(l.pcs - l.made)) : 0, rej: r3(rej) };
  }).reverse();
  const sale = o.sales ? lotSales(rows, o.sales.sold, o.sales.ret) : null;
  if (sale) { const m = {}; sale.rows.forEach((r) => { m[r.job] = r; }); out.forEach((l) => { const r = m[l.job]; if (r) { l.sold = r.sold; l.left = r.left; } }); }
  return { n: out.length, open: out.filter((l) => !l.done).length, pcs: out.reduce((a, l) => a + l.pcs, 0), made: out.reduce((a, l) => a + l.made, 0),
    lots: out, colours: coloursBefore(bundles, design), sale: sale ? { sold: sale.sold, over: sale.over, left: sale.rows.reduce((a, r) => a + r.left, 0) } : null };
}

/** who did this stage of this design last time → { karigar, job, date } | null (the newest give of that stage on any lot of the design) */
export function lastKarigar(bundles, design, stage) {
  let best = null;
  lotsOfDesign(bundles, design).forEach((b) => b.moves.forEach((m) => {
    if (m.type !== 'I' || !(m.qty > 0) || up(m.stage) !== up(stage) || !m.k) return;
    if (!best || String(m.date) > best.date) best = { karigar: m.k, job: b.job.no, date: String(m.date || '') };
  }));
  return best;
}

/** usual days a give takes to come back, from finished gives only. The closest evidence wins:
 *  this design at this stage → this karigar at this stage → this stage. → { days, n, by: 'design' | 'karigar' | 'stage' } | null
 *  One finished give is not a pattern: by karigar needs 2, by stage needs 3. */
export function usualDays(bundles, design, stage, karigar) {
  const st = up(stage), kg = up(karigar), dk = dKey(design), all = [];
  (bundles || []).forEach((b) => { if (!b || !b.res || SHUT.includes(b.res.status) || /^TEST-/i.test(String(b.job.no))) return;
    groups(b).forEach((g) => { if (up(g.stage) !== st || !(g.given > 0) || g.pending > 0.001 || !g.first || !g.lastBack) return;
      all.push({ d: Math.max(0, daysBetween(g.first, g.lastBack)), des: dKey(g.design) === dk, kg: g.karigar === kg }); }); });
  const pick = (list, by, min) => (list.length >= min ? { days: Math.round(median(list.map((x) => x.d))), n: list.length, by } : null);
  return (dk && pick(all.filter((x) => x.des), 'design', 1)) || (kg && pick(all.filter((x) => x.kg), 'karigar', 2)) || pick(all, 'stage', 3);
}

/** what the data says about a karigar at this stage, as plain facts → { held, lots, overdue, worst, rej, rejOf } | null
 *  rej = pieces rejected from him at this stage (quality holds), rejOf = pieces he has returned there. No score, no verdict. */
export function karigarFacts(bundles, stage, karigar, today) {
  const st = up(stage), kg = up(karigar); if (!st || !kg) return null;
  const o = { held: 0, lots: new Set(), overdue: 0, worst: 0, rej: 0, rejOf: 0 };
  (bundles || []).forEach((b) => { if (!b || !b.res || SHUT.includes(b.res.status) || /^TEST-/i.test(String(b.job.no))) return;
    groups(b).forEach((g) => { if (g.karigar !== kg) return;
      if (g.pending > 0.001 && /^(PCS|SETS)$/i.test(g.uom || 'PCS')) { o.held = r3(o.held + g.pending); o.lots.add(g.job); }
      if (g.pending > 0.001 && g.due && today && g.due < today) { o.overdue++; o.worst = Math.max(o.worst, daysBetween(g.due, today)); }
      if (up(g.stage) === st && /^(PCS|SETS)$/i.test(g.uom || 'PCS')) o.rejOf = r3(o.rejOf + g.back); });
    (b.holds || []).forEach((h) => { if (up(h.k) === kg && up(h.stage) === st && /^rejected$/i.test(String(h.st || ''))) o.rej = r3(o.rej + fin(h.qty)); }); });
  return { ...o, lots: o.lots.size };
}

/** the last lot of the design, ready to fill a new one: colours with their lot size and planned sizes, and fabric per piece.
 *  planOf(job, colour) → { size: pcs } | null. → { job, date, colours: [{ colour, lot, sizes }], fab: [{ fabric, uom, per }] } | null */
export function lastLot(bundles, design, planOf) {
  const b = lotsOfDesign(bundles, design).pop(); if (!b) return null;
  return { job: b.job.no, date: b.job.date, stages: (b.job.stages || []).slice(),
    colours: b.cols.filter((c) => (c.status || 'Open') !== 'Cancelled').map((c) => ({ colour: c.name, lot: fin(c.lot), sizes: (planOf && planOf(b.job.no, c.name)) || null })),
    fab: fabricPer(b).filter((f) => f.per > 0).map((f) => ({ fabric: f.fabric, uom: f.uom, per: f.per })) };
}

/** fabric check before a lot opens: pieces of the new lot × fabric per piece (the last lot's own figure) against what is on hand.
 *  per = [{ fabric, uom, per }] · availOf(fabric) → number | null (null = not known → that fabric is left out, never guessed).
 *  → [{ fabric, uom, per, need, avail, short }] — only fabrics with a figure on both sides */
export function fabricCheck(per, pcs, availOf) {
  pcs = fin(pcs); if (!(pcs > 0)) return [];
  return (per || []).filter((f) => f.per > 0).map((f) => { const av = availOf ? availOf(f.fabric) : null; if (av == null || !Number.isFinite(Number(av))) return null;
    const need = r2(f.per * pcs); return { fabric: f.fabric, uom: f.uom, per: f.per, need, avail: r2(Number(av)), short: Math.max(0, r2(need - Number(av))) }; }).filter(Boolean);
}

/** pieces of this design still being made: lot pieces of the open lots less what has already come out good */
export function inWork(bundles, design) {
  const live = (b) => b.cols.filter((c) => (c.status || 'Open') !== 'Cancelled').reduce((a, c) => a + Math.max(0, fin(c.lot)), 0);   // a cancelled colour is not being made
  return lotsOfDesign(bundles, design).filter(isOpen).reduce((a, b) => a + Math.max(0, live(b) - madePcs(b)), 0);
}

/** suggested lot size. The rule is Ankit's: keep `weeks` weeks of stock. With no rule, no sales, or stock not known, there is no suggestion (null).
 *  s = { sold, ret, first, upto, stock } · rate = net pieces sold ÷ weeks from the first sale to the last sales date on file (at least 1 week).
 *  need = rate × weeks − stock in hand − pieces being made. → { rate, weeks, keep, stock, making, need } */
export function lotHint(s, weeks, making) {
  weeks = fin(weeks); if (!s || !(weeks > 0) || !s.first || !s.upto || s.stock == null) return null;   // stock not known → no suggestion
  const net = Math.max(0, fin(s.sold) - fin(s.ret)); if (!(net > 0)) return null;
  const span = Math.max(1, daysBetween(s.first, s.upto) / 7), rate = net / span, keep = rate * weeks;
  return { rate: r1(rate), weeks, keep: Math.round(keep), stock: fin(s.stock), making: fin(making), need: Math.max(0, Math.round(keep - fin(s.stock) - fin(making))) };
}

/** sizes for a lot in the share they sold (net of nothing — sales only), whole numbers adding up to the lot. sizes = { M: 40, L: 55 } */
export const sizeHint = (sizes, lot) => sizeGuess(sizes, lot);

/** planned sizes for each colour of a new lot, to save with the lot (manager and up; staff tick it on the slip).
 *  Per colour: the sizes that SOLD in their share (sales), else the last lot's plan for that colour — whole numbers adding up to the lot.
 *  Only the sizes the plan can hold (S … 5XL). A colour with no lot size, or with nothing to go by, is left out — never guessed.
 *  nw = [{ colour, lot }] · sold = { M: 65, … } | null · lastOf(colour) → { M: 40, … } | null → [{ colour, lot, sizes, from: 'sales' | 'last' }] */
const PLAN_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
export function planFor(nw, sold, lastOf) {
  const only = (o) => { const r = {}; PLAN_SIZES.forEach((k) => { if (o && Number(o[k]) > 0) r[k] = Number(o[k]); }); return Object.keys(r).length ? r : null; };
  const seen = new Set(), out = [];
  (nw || []).forEach((n) => { const k = colKey(n && n.colour), lot = Math.round(fin(n && n.lot)); if (!k || seen.has(k) || !(lot > 0)) return; seen.add(k);
    const s = only(sold), l = !s && lastOf ? only(lastOf(n.colour)) : null, sizes = sizeGuess(s || l, lot);
    if (sizes) out.push({ colour: n.colour, lot, sizes, from: s ? 'sales' : 'last' }); });
  return out;
}

/** "Make again": designs whose stock + pieces being made fall short of the weeks to keep, biggest need first.
 *  rows = [{ d, design, sold, ret, first, stock }] (ruh_prod_make_again) → [{ d, design, need, rate, stock, making }] */
export function makeAgain(rows, bundles, weeks, upto) {
  if (!(fin(weeks) > 0)) return [];
  const name = {}; (bundles || []).forEach((b) => { if (b && b.job) name[dKey(b.job.design)] = b.job.design; });
  return (rows || []).map((r) => { const design = name[r.d] || r.d, h = lotHint({ ...r, upto }, weeks, inWork(bundles, design));
    return h && h.need > 0 ? { d: r.d, design, need: h.need, rate: h.rate, stock: h.stock, making: h.making, keep: h.keep } : null; })
    .filter(Boolean).sort((a, c) => c.need - a.need || String(a.design).localeCompare(String(c.design), undefined, { numeric: true }));
}

/** the design's POs, short → [{ po, date, sup, open, lines: n, got: 'full' | 'part' | 'none', sum: [{ uom, qty, got }] }] newest first */
export function poRows(pos) {
  return (pos || []).map((p) => { const by = {};
    (p.lines || []).forEach((l) => { const u = up(l.uom) || 'PCS', o = (by[u] = by[u] || { uom: u, qty: 0, got: 0 }); o.qty = r3(o.qty + Math.max(0, fin(l.qty) - fin(l.cancelled))); o.got = r3(o.got + fin(l.got)); });
    const sum = Object.values(by), q = sum.reduce((a, x) => a + x.qty, 0), g = sum.reduce((a, x) => a + x.got, 0);
    return { po: p.po, date: p.date || '', exp: p.exp || '', sup: p.sup || '', open: !!p.open, lines: (p.lines || []).length, colours: [...new Set((p.lines || []).map((l) => l.colour).filter(Boolean))],
      sum, got: !(g > 0) ? 'none' : sum.every((x) => x.got >= x.qty - 0.001) ? 'full' : 'part' }; })
    .sort((a, c) => String(c.date).localeCompare(String(a.date)) || String(c.po).localeCompare(String(a.po)));
}
