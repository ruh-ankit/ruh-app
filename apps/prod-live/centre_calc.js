// Production — job card at the centre (Ankit 19 Dec 2026): the pure sums behind the Fill later list, the owner's daily list,
// "all lots of one design" and the smart lines on a job card. No imports and no screen code, so the same file runs in a test.
// Every number comes from the lots the app has already loaded (computeAll): nothing here reads or writes the server.
// Rule (Ankit 17 + 19 Dec): nothing here ever stops a save. These are lists and warnings only.

const up = (s) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
export const dKey = (d) => String(d || '').toUpperCase().replace(/^\s*RUH\s*/, '').replace(/\s+/g, '');
export const daysBetween = (a, b) => { const v = a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 86400000) : 0; return Number.isFinite(v) ? v : 0; };   // a date that cannot be read counts as no days, never NaN
const fin = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const isPcs = (u) => /^(PCS|SETS)$/i.test(u || 'PCS');
const SHUT = ['Force Closed', 'Cancelled'];
export const isOpen = (b) => !SHUT.includes(b.res.status) && b.res.status !== 'Completed';
const alive = (b) => !SHUT.includes(b.res.status);
const median = (a) => { const s = a.filter((x) => x > 0).sort((x, y) => x - y); if (!s.length) return 0; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export const lotPcs = (b) => b.cols.reduce((a, c) => a + Math.max(0, fin(c.lot)), 0);
export const finalStage = (b) => (b.job.stages && b.job.stages.length ? b.job.stages[b.job.stages.length - 1] : 'STITCH');
const gives = (b) => b.moves.filter((m) => m.type === 'I' && m.qty > 0);
const backs = (b) => b.moves.filter((m) => m.type === 'R' && m.qty > 0);
export const firstGive = (b) => gives(b).map((m) => m.date).filter(Boolean).sort()[0] || '';
export const lastBack = (b) => backs(b).map((m) => m.date).filter(Boolean).sort().pop() || '';
/** good pieces made by the lot (the engine's "ready" per colour) */
export const madePcs = (b) => b.cols.reduce((a, c) => a + (Number(((b.res.cols || {})[c.id] || {}).ready) || 0), 0);

/** every karigar + stage + colour + part of a lot, from the engine's own units (so a "parts in, pieces out" stage counts whole pieces):
 *  given, back, with him, first give, last back, latest due-back date. A closed line counts as nothing pending. */
export function groups(b) {
  const col = {}, line = {}, out = [], U = (b.res && b.res.units) || {};
  b.cols.forEach((c) => { col[c.id] = c; }); b.lines.forEach((l) => { line[l.id] = l; });
  ((b.res && b.res.order) || Object.keys(U)).forEach((key) => {
    const u = U[key]; if (!u || u.used) return;
    Object.keys(u.K || {}).forEach((k) => {
      const kb = u.K[k]; if (!(kb.I > 0 || kb.R > 0)) return;
      const same = (m) => m.qty > 0 && m.stage === u.stage && m.cid === u.cid && up(m.k) === up(k) && (u.lid ? (m.lid || '') === u.lid : true);
      const gv = b.moves.filter((m) => m.type === 'I' && same(m)), bk = b.moves.filter((m) => m.type === 'R' && same(m));
      out.push({ job: b.job.no, design: b.job.design, stage: u.stage, karigar: up(k), name: k, cid: u.cid, lid: u.lid || '',
        colour: (col[u.cid] || {}).name || '', part: u.lid ? (line[u.lid] || {}).part || '' : '', uom: u.lid ? (line[u.lid] || {}).uom || 'PCS' : 'PCS',
        given: r3(kb.I), back: r3(kb.R), pending: u.closed ? 0 : r3(Math.max(0, kb.P)),
        first: gv.map((m) => m.date).filter(Boolean).sort()[0] || '', lastBack: bk.map((m) => m.date).filter(Boolean).sort().pop() || '',
        due: gv.map((m) => m.dueBack).filter(Boolean).sort().pop() || '' });
    });
  });
  return out;
}

/** per karigar: what he holds now, how many lots, his usual days to return, how often he is late, what is overdue */
export function karigarStats(bundles, today) {
  const K = {};
  bundles.filter(alive).forEach((b) => groups(b).forEach((g) => {
    if (!g.karigar) return;
    const o = (K[g.karigar] = K[g.karigar] || { karigar: g.karigar, name: g.name, held: {}, heldPcs: 0, lots: new Set(), done: 0, daySum: 0, lateN: 0, overdue: 0, worst: 0 });
    if (g.pending > 0.001) { const u = isPcs(g.uom) ? 'PCS' : up(g.uom); o.held[u] = r3((o.held[u] || 0) + g.pending); if (u === 'PCS') o.heldPcs = r3(o.heldPcs + g.pending); o.lots.add(g.job);
      if (g.due && today && g.due < today) { o.overdue++; o.worst = Math.max(o.worst, daysBetween(g.due, today)); } }
    else if (g.given > 0 && g.first && g.lastBack) { o.done++; o.daySum += Math.max(0, daysBetween(g.first, g.lastBack)); if (g.due && g.lastBack > g.due) o.lateN++; }
  }));
  Object.values(K).forEach((o) => { o.lots = o.lots.size; o.avgDays = o.done ? r1(o.daySum / o.done) : null; o.lateShare = o.done ? Math.round((o.lateN / o.done) * 100) : null; });
  return K;
}

/** gives still with a karigar after the due-back date, worst first */
export function overdueList(bundles, today) {
  const out = [];
  bundles.filter(isOpen).forEach((b) => groups(b).forEach((g) => { if (g.pending > 0.001 && g.due && today && g.due < today) out.push({ ...g, daysLate: daysBetween(g.due, today) }); }));
  return out.sort((a, c) => c.daysLate - a.daysLate || String(a.job).localeCompare(String(c.job)));
}

/** fabric of a lot: metres given ÷ lot pieces of the colours that use it = fabric per piece (the app's guess).
 *  The same fabric is often given twice (to DYE, then the dyed cloth to STITCH, on a second part line): per colour it is counted
 *  ONCE, at the earliest stage of the lot's route where it was given — the same rule as the PO fabric report. */
export function fabricPer(b) {
  const col = {}, by = {}, order = (b.job.stages || []).map(up), at = (st) => { const i = order.indexOf(up(st)); return i < 0 ? 99 : i; };
  b.cols.forEach((c) => { col[c.id] = c; });
  const cf = {};   // colour + fabric → stage → { given, src }
  b.lines.forEach((l) => {
    if (isPcs(l.uom)) return;
    const first = (l.route || [])[0] || '', fab = up(l.fabric || l.part); if (!fab) return;
    const given = b.moves.filter((m) => m.type === 'I' && m.lid === l.id && (!first || m.stage === first)).reduce((a, m) => a + m.qty, 0);
    if (!(given > 0)) return;
    const o = (cf[l.cid + '|' + fab] = cf[l.cid + '|' + fab] || { cid: l.cid, fab, name: l.fabric || l.part, uom: up(l.uom), st: {} });
    const x = (o.st[first] = o.st[first] || { given: 0, src: true }); x.given = r3(x.given + given); if (!l.from) x.src = false;
  });
  Object.values(cf).forEach((o) => {
    const st = Object.keys(o.st).sort((a, c) => at(a) - at(c))[0], x = o.st[st];
    const g = (by[o.fab] = by[o.fab] || { fabric: o.name, uom: o.uom, given: 0, pcs: 0, src: true });
    g.given = r3(g.given + x.given); g.pcs += Number((col[o.cid] || {}).lot) || 0; if (!x.src) g.src = false;
  });
  return Object.values(by).map((o) => ({ fabric: o.fabric, uom: o.uom, given: o.given, pcs: o.pcs, per: o.pcs > 0 ? r2(o.given / o.pcs) : 0, src: o.src }));
}

/** fabric cost of a lot (owner only): metres counted once (fabricPer) × the rate the caller knows for that fabric.
 *  rateOf(fabric, b) → ₹ a metre | null. A fabric with no rate is counted in miss, never guessed. Karigar work is not in here. */
export function lotCost(b, rateOf) {
  let fab = 0, miss = 0;
  fabricPer(b).forEach((f) => { const r = Number(rateOf(f.fabric, b)); if (r > 0) fab += f.given * r; else miss++; });
  const made = madePcs(b), pcs = made > 0 ? made : lotPcs(b);
  return { fab: r2(fab), miss, pcs, per: pcs > 0 && fab > 0 ? r2(fab / pcs) : 0 };
}

/** Fill later: what is missing, by kind. o = { hasPlan(job, colour), rates: [{k, stage}] | null, per: [{design, fabric}] | null }
 *  A kind the caller cannot check (rates = null, per = null) is left out, never guessed. */
export function fillLater(bundles, today, o = {}) {
  const kinds = { lot: [], sizes: [], per: [], src: [], slip: [], rate: [] };
  const perHas = o.per ? new Set(o.per.map((p) => dKey(p.design) + '|' + up(p.fabric))) : null;
  const rateHas = o.rates ? new Set(o.rates.map((r) => (up(r.k) ? up(r.k) + '|' + up(r.stage) : '|' + up(r.stage) + '|' + dKey(r.d)))) : null;
  const srcHas = o.src ? new Set(o.src.map((x) => x.job + '|' + up(x.fabric))) : null;   // sources set by hand or carried by the give (ruh_prod_src_get)
  const perSeen = new Set(), rateSeen = {};
  bundles.filter(isOpen).forEach((b) => {
    const age = daysBetween(b.job.date, today), base = { job: b.job.no, design: b.job.design, age };
    b.cols.forEach((c) => {
      if (c.status && c.status !== 'Open') return;
      if (!(c.lot > 0)) kinds.lot.push({ ...base, colour: c.name, cid: c.id });
      else if (o.hasPlan && !o.hasPlan(b.job.no, c.name)) kinds.sizes.push({ ...base, colour: c.name, cid: c.id, lot: c.lot });
    });
    fabricPer(b).forEach((f) => {
      if (!f.src && !(srcHas && srcHas.has(b.job.no + '|' + up(f.fabric)))) kinds.src.push({ ...base, fabric: f.fabric, given: f.given, uom: f.uom });
      const k = dKey(b.job.design) + '|' + up(f.fabric);
      if (perHas && !perHas.has(k) && !perSeen.has(k) && f.per > 0) { perSeen.add(k); kinds.per.push({ ...base, fabric: f.fabric, uom: f.uom, guess: f.per }); }
    });
    gives(b).forEach((m) => {
      if (!m.slip) kinds.slip.push({ ...base, stage: m.stage, karigar: m.k, date: m.date, age: daysBetween(m.date, today) });
      if (rateHas && m.k) { const k = up(m.k) + '|' + up(m.stage);
        // a rate typed for the whole stage (no karigar), or for the stage + this design, covers every karigar there
        if (!rateHas.has(k) && !rateHas.has('|' + up(m.stage) + '|') && !rateHas.has('|' + up(m.stage) + '|' + dKey(b.job.design))) { const r = (rateSeen[k] = rateSeen[k] || { karigar: m.k, stage: m.stage, lots: new Set(), since: m.date, age: 0 }); r.lots.add(b.job.no); if (m.date && m.date < r.since) r.since = m.date; } }
    });
  });
  kinds.rate = Object.values(rateSeen).map((r) => ({ ...r, lots: r.lots.size, age: daysBetween(r.since, today) }));
  const order = ['rate', 'src', 'sizes', 'per', 'lot', 'slip'];
  const list = order.filter((k) => (k !== 'rate' || rateHas) && (k !== 'per' || perHas) && (k !== 'sizes' || o.hasPlan))
    .map((k) => ({ k, n: kinds[k].length, rows: kinds[k].sort((a, c) => c.age - a.age) }));
  return { kinds: list, total: list.reduce((a, x) => a + x.n, 0), old: list.reduce((a, x) => a + x.rows.filter((r) => r.age > 7).length, 0) };
}

/** all lots of one design side by side. costOf(b) → { per } | null (owner only). Flags say which lot is out of line and why. */
export function designLots(bundles, today, o = {}) {
  const by = {};
  bundles.filter(alive).forEach((b) => {
    const start = firstGive(b), done = b.res.status === 'Completed', end = done ? lastBack(b) || start : '';
    const pcs = lotPcs(b), made = madePcs(b), fab = fabricPer(b), c = o.costOf ? o.costOf(b) : null;
    (by[dKey(b.job.design)] = by[dKey(b.job.design)] || { design: b.job.design, lots: [] }).lots.push({ job: b.job.no, date: b.job.date, pcs, made, status: b.res.status, done,
      start, days: start ? Math.max(0, daysBetween(start, end || today)) : 0, late: !!b.res.late, fab, cost: c && c.per > 0 ? c.per : null, costMiss: c ? c.miss || 0 : 0, flags: [] });
  });
  return Object.values(by).map((g) => {
    g.lots.sort((a, c) => String(a.date).localeCompare(String(c.date)) || String(a.job).localeCompare(String(c.job), undefined, { numeric: true }));
    g.lots.forEach((l, i) => {
      // a lot is compared with the lots BEFORE it: usual days of the finished ones, usual cost a piece
      const before = g.lots.slice(0, i), mDays = median(before.filter((x) => x.done).map((x) => x.days)), mCost = median(before.map((x) => x.cost || 0));
      if (mDays > 0 && l.days > mDays * 1.25 && l.days - mDays >= 3) l.flags.push({ t: 'slow', by: l.days - Math.round(mDays) });
      if (mCost > 0 && l.cost && l.cost > mCost * 1.05) l.flags.push({ t: 'cost', by: r2(l.cost - mCost), pct: Math.round((l.cost / mCost - 1) * 100) });
      const prev = g.lots.slice(0, i).reverse();
      l.fab.forEach((f) => { const p = prev.map((x) => x.fab.find((y) => up(y.fabric) === up(f.fabric) && y.per > 0)).find(Boolean);
        if (p && f.per > p.per * 1.05) l.flags.push({ t: 'fab', fabric: f.fabric, per: f.per, was: p.per, pct: Math.round((f.per / p.per - 1) * 100) }); });
    });
    g.n = g.lots.length; g.pcs = g.lots.reduce((a, l) => a + l.pcs, 0); g.open = g.lots.filter((l) => !l.done).length; g.flagged = g.lots.filter((l) => l.flags.length).length;
    return g;
  }).sort((a, c) => c.flagged - a.flagged || c.n - a.n || String(a.design).localeCompare(String(c.design), undefined, { numeric: true }));
}

/** smart lines for one lot's job card. ctx = { stats: karigarStats(), prev: the lot before it of the same design | null } */
export function smartLines(b, today, ctx = {}) {
  const out = [], st = ctx.stats || {}, gs = groups(b).filter((g) => g.pending > 0.001);
  let worst = null;
  gs.forEach((g) => { const s = st[g.karigar], avg = s && s.avgDays != null ? s.avgDays : null;
    const eta = avg != null && g.first ? new Date(Date.parse(g.first) + avg * 86400000).toISOString().slice(0, 10) : '';
    const by = g.due ? (g.due < today ? daysBetween(g.due, today) : eta && eta > g.due ? daysBetween(g.due, eta) : 0) : 0;
    if (by > 0 && (!worst || by > worst.by)) worst = { t: 'late', by, karigar: g.name, stage: g.stage, over: g.due < today, usual: avg }; });
  if (worst) out.push(worst);
  const fin = finalStage(b), atFin = (l) => b.moves.some((m) => m.type === 'I' && m.qty > 0 && m.lid === l.id && m.stage === fin);
  const need = b.lines.filter((l) => (l.status || 'Open') === 'Open' && (l.route || []).includes(fin));
  if (need.some(atFin)) { const miss = [...new Set(need.filter((l) => !atFin(l)).map((l) => l.part))]; if (miss.length) out.push({ t: 'part', stage: fin, parts: miss }); }
  const ks = [...new Set(gs.map((g) => g.karigar))].map((k) => st[k]).filter((s) => s && s.lots > 1 && s.heldPcs > 0).sort((a, c) => c.heldPcs - a.heldPcs);
  if (ks[0]) out.push({ t: 'load', karigar: ks[0].name, pcs: ks[0].heldPcs, lots: ks[0].lots });
  if (ctx.prev) { const pf = fabricPer(ctx.prev), mine = fabricPer(b), pcs = lotPcs(b);
    // fabric still to give: what the last lot used a piece × this lot's pieces − what is given so far (only a clear gap: over 2 % and over 1)
    pf.forEach((p) => { if (!(p.per > 0) || !(pcs > 0)) return; const f = mine.find((x) => up(x.fabric) === up(p.fabric)), need = r1(p.per * pcs - (f ? f.given : 0));
      if (need > 1 && need > p.per * pcs * 0.02) out.push({ t: 'need', fabric: p.fabric, qty: need, uom: p.uom, per: p.per }); });
    mine.forEach((f) => { const p = pf.find((x) => up(x.fabric) === up(f.fabric) && x.per > 0); if (p && f.per > p.per * 1.05) out.push({ t: 'waste', fabric: f.fabric, pct: Math.round((f.per / p.per - 1) * 100), per: f.per, was: p.per }); }); }
  return out;
}

/** the lot before this one of the same design (by date, then number) */
export function prevLot(bundles, b) {
  const k = dKey(b.job.design);
  return bundles.filter((x) => x !== b && alive(x) && dKey(x.job.design) === k && (String(x.job.date) < String(b.job.date) || (x.job.date === b.job.date && String(x.job.no) < String(b.job.no))))
    .sort((a, c) => String(c.job.date).localeCompare(String(a.job.date)) || String(c.job.no).localeCompare(String(a.job.no)))[0] || null;
}

/** the owner's daily list. o = fillLater options. Each line is a fact from the data; nothing is changed. */
export function dailyList(bundles, today, o = {}) {
  const stats = karigarStats(bundles, today), od = overdueList(bundles, today), byK = {};
  od.forEach((r) => { const x = (byK[r.karigar] = byK[r.karigar] || { karigar: r.name, n: 0, worst: 0, lots: new Set() }); x.n++; x.worst = Math.max(x.worst, r.daysLate); x.lots.add(r.job); });
  const noBack = [];
  bundles.filter(isOpen).forEach((b) => { const fin = finalStage(b), g = groups(b).filter((x) => x.stage === fin && x.given > 0);
    if (!g.length || g.some((x) => x.back > 0)) return; const since = g.map((x) => x.first).filter(Boolean).sort()[0] || '', d = daysBetween(since, today);
    if (d >= (o.noBackDays || 7)) noBack.push({ job: b.job.no, design: b.job.design, stage: fin, karigar: g[0].name, days: d, pcs: lotPcs(b) }); });
  const lots = designLots(bundles, today, o), waste = [], slow = [];
  lots.forEach((g) => g.lots.forEach((l) => l.flags.forEach((f) => { if (f.t === 'fab') waste.push({ job: l.job, design: g.design, ...f }); if (f.t === 'slow') slow.push({ job: l.job, design: g.design, ...f }); })));
  const twice = lots.filter((g) => g.open > 1).map((g) => ({ design: g.design, lots: g.lots.filter((l) => !l.done).map((l) => l.job) }));
  const fill = fillLater(bundles, today, o);
  return { stats, overdue: { n: od.length, rows: od, byK: Object.values(byK).map((x) => ({ ...x, lots: x.lots.size })).sort((a, c) => c.n - a.n || c.worst - a.worst) },
    noBack: noBack.sort((a, c) => c.days - a.days), waste, slow, twice, fillOld: fill.old, fillAll: fill.total };
}

/** one received number against two or more running lots of a design: oldest lot first, the rest spills to the next lot.
 *  lots = [{ job, date, pending }]. → { parts: [{ job, qty }], extra } (extra = more than every lot is waiting for) */
export function splitReceive(qty, lots) {
  let left = Math.max(0, Number(qty) || 0); const parts = [];
  (lots || []).filter((l) => l.pending > 0).sort((a, c) => String(a.date).localeCompare(String(c.date)) || String(a.job).localeCompare(String(c.job), undefined, { numeric: true }))
    .forEach((l) => { if (!(left > 0)) return; const q = Math.min(left, l.pending); parts.push({ job: l.job, qty: r3(q) }); left = r3(left - q); });
  return { parts, extra: left };
}

/** planned sizes for a new lot from the last lot's plan: same shares, whole numbers, adding up to the lot */
export function sizeGuess(prev, lot) {
  const keys = Object.keys(prev || {}).filter((k) => Number(prev[k]) > 0), sum = keys.reduce((a, k) => a + Number(prev[k]), 0);
  lot = Math.round(fin(lot)); if (!keys.length || !(lot > 0) || !(sum > 0) || !Number.isFinite(sum)) return null;
  const out = {}; let used = 0;
  keys.forEach((k) => { out[k] = Math.floor((Number(prev[k]) / sum) * lot); used += out[k]; });
  keys.map((k) => ({ k, f: (Number(prev[k]) / sum) * lot - out[k] })).sort((a, c) => c.f - a.f).slice(0, lot - used).forEach((x) => { out[x.k]++; });
  keys.forEach((k) => { if (!(out[k] > 0)) delete out[k]; });   // a size that gets no piece is left out
  return Object.keys(out).length ? out : null;
}

/** "Make this lot again": the colours, lot sizes, parts and route of a lot, ready to start the next one. Nothing is saved here. */
export function repeatPreset(b) {
  const col = {}; b.cols.forEach((c) => { col[c.id] = c; });
  return { design: b.job.design, stages: (b.job.stages || []).slice(), from: b.job.no,
    colours: b.cols.filter((c) => (c.status || 'Open') !== 'Cancelled').map((c) => ({ colour: c.name, lot: c.lot || 0,
      parts: b.lines.filter((l) => l.cid === c.id && (l.status || 'Open') !== 'Cancelled').map((l) => ({ part: l.part, fabric: l.fabric || '', qty: l.qty, uom: l.uom, route: (l.route || []).slice() })) })) };
}

/** lots with nothing left with any karigar but not finished (pieces short of the lot): they wait for a close, with the reason.
 *  → [{ job, design, pcs, made, short, days }] oldest first. A lot the engine already calls Completed is not here. */
export function readyClose(bundles, today) {
  return bundles.filter(isOpen).map((b) => {
    const g = groups(b), fin = finalStage(b), given = g.filter((x) => x.given > 0);
    if (!given.length || given.some((x) => x.pending > 0) || !given.some((x) => x.stage === fin && x.back > 0)) return null;
    const pcs = lotPcs(b), made = madePcs(b);
    return { job: b.job.no, design: b.job.design, pcs, made, short: Math.max(0, r3(pcs - made)), days: daysBetween(lastBack(b), today) };
  }).filter(Boolean).sort((a, c) => c.days - a.days);
}

/** pieces sold of a design spread over its lots, oldest lot first (the stock that was made first is taken as sold first).
 *  lots = [{ job, date, made }] · sold, ret = pieces billed and returned. → { rows: [{ job, made, sold, left }], sold (net), over } */
export function lotSales(lots, sold, ret = 0) {
  let left = Math.max(0, r3(Math.max(0, fin(sold)) - Math.max(0, fin(ret)))); const net = left;
  const rows = (lots || []).slice().sort((a, c) => String(a.date).localeCompare(String(c.date)) || String(a.job).localeCompare(String(c.job), undefined, { numeric: true }))
    .map((l) => { const made = Math.max(0, fin(l.made)), q = Math.min(left, made); left = r3(left - q); return { job: l.job, made, sold: r3(q), left: r3(made - q) }; });
  return { rows, sold: net, over: left };   // over = sold more than these lots made (old stock, or lots from before the app)
}

/** two or more lots of a design read as one: pieces, made, days from the first give to the last piece back, cost a piece by pieces.
 *  lots = rows of designLots(). → { n, pcs, made, days, cost, start, done } */
export function joinLots(lots, today) {
  const a = (lots || []).filter(Boolean); if (!a.length) return null;
  const start = a.map((l) => l.start).filter(Boolean).sort()[0] || '', done = a.every((l) => l.done);
  const end = a.map((l) => (l.start ? new Date(Date.parse(l.start) + l.days * 86400000).toISOString().slice(0, 10) : '')).filter(Boolean).sort().pop() || '';
  const cp = a.filter((l) => l.cost > 0 && l.pcs > 0), w = cp.reduce((x, l) => x + l.pcs, 0);
  return { n: a.length, pcs: a.reduce((x, l) => x + l.pcs, 0), made: a.reduce((x, l) => x + l.made, 0), start, done,
    days: start ? daysBetween(start, done ? end : today) : 0, cost: w > 0 ? r2(cp.reduce((x, l) => x + l.cost * l.pcs, 0) / w) : null };
}

/** common stock to count: the fabric report's items with the book figure, the last count and what is waiting for the owner.
 *  items = [{ k, item, uom, rec, ret, used }] (ruh_po_fabric_ledger) · counts = rows of ruh_prod_counts. Waiting first, then fabrics in minus, then the oldest count (never counted on top). */
export function countList(items, counts, today) {
  const wait = {}, last = {};
  const key = (k, u) => up(k) + '|' + up(u);   // one line per fabric AND unit, as the fabric report has it (a few old lines have no unit)
  (counts || []).forEach((c) => { const kk = key(c.k, c.uom); if (c.status === 'Asked') wait[kk] = c; else if (!last[kk]) last[kk] = c; });
  return (items || []).map((x) => { const k = up(x.k), book = r3(x.left != null ? fin(x.left) : fin(x.rec) - fin(x.ret) - fin(x.used)), /* left already holds approved counts */ l = last[key(k, x.uom)], w = wait[key(k, x.uom)];
    return { k, id: key(k, x.uom), item: x.name || x.item || x.k, uom: up(x.uom), book, wait: w || null, last: l || null, since: l ? daysBetween(String(l.decided_at || l.at).slice(0, 10), today) : null,
      due: !w && (!l || daysBetween(String(l.decided_at || l.at).slice(0, 10), today) >= 30) }; })
    .filter((r) => r.book !== 0 || r.wait)   // 19 Dec: a fabric the book shows in MINUS (given out with no receipt entered) must be countable — it comes first
    .sort((a, c) => (c.wait ? 1 : 0) - (a.wait ? 1 : 0) || (c.book < 0 ? 1 : 0) - (a.book < 0 ? 1 : 0) || (c.since == null ? 1e9 : c.since) - (a.since == null ? 1e9 : a.since) || Math.abs(c.book) - Math.abs(a.book));
}

/** Old stock the app took in with nothing behind it (Ankit 20 Dec 2026, four-gate flow): opening lots made on a Receive (ticked by staff, or
 *  added by the app when the karigar held nothing in the book) and fabrics given out with no receipt (the book would be in minus).
 *  Read only — made from the lots and the fabric report already loaded. */
export function oldStockList(bundles, items, today, days = 60) {
  const lots = (bundles || []).filter((b) => b && b.job && /^old (goods|stock)/i.test(b.job.remark || '') && daysBetween(b.job.date, today) <= days).map((b) => {
    const q = {}; (b.lines || []).forEach((l) => { const u = up(l.uom || 'PCS'); q[u] = r3((q[u] || 0) + fin(l.qty)); });
    if (!Object.keys(q).length) { const n = lotPcs(b); if (n > 0) q.PCS = n; }
    const ks = b.job.karigars || {}, who = Object.keys(ks).map((k) => ks[k]).filter(Boolean)[0] || '';
    return { no: b.job.no, design: b.job.design, date: b.job.date, auto: /added by the app/i.test(b.job.remark || ''), karigar: who,
      colours: (b.cols || []).map((c) => c.name).filter(Boolean), qty: Object.keys(q).map((u) => ({ uom: u, qty: q[u] })) }; })
    .sort((a, c) => (a.date < c.date ? 1 : a.date > c.date ? -1 : a.no < c.no ? 1 : -1));
  const gaps = (items || []).map((x) => ({ k: up(x.k), item: x.name || x.item || x.k, uom: up(x.uom), left: r3(x.left != null ? fin(x.left) : fin(x.rec) - fin(x.ret) - fin(x.used)) }))
    .filter((x) => x.left < 0).map((x) => ({ k: x.k, item: x.item, uom: x.uom, gap: r3(-x.left) })).sort((a, c) => c.gap - a.gap);
  // stage D (20 Dec 2026): the same slip number given for the same colour + part at two stages — allowed now, shown here for the owner
  const twice = [];
  (bundles || []).forEach((b) => { const seen = {};
    (b.moves || []).filter((m) => m.type === 'I' && m.qty > 0 && m.status !== 'Cancelled' && String(m.slip || '').trim()).forEach((m) => {
      const k = String(m.slip).trim().toLowerCase() + '|' + m.cid + '|' + (m.lid || ''), a = seen[k];
      if (!a) { seen[k] = [m]; return; }
      if (a.some((x) => x.stage === m.stage)) return;
      a.push(m);
      if (a.length === 2) twice.push({ no: b.job.no, design: b.job.design, slip: String(m.slip).trim(), qty: m.qty, uom: up(m.uom || 'PCS'), date: m.date || '', stages: a.map((x) => x.stage), karigars: a.map((x) => x.k) });
      else { const t = twice.filter((x) => x.no === b.job.no && x.slip.toLowerCase() === String(m.slip).trim().toLowerCase())[0]; if (t) { t.stages.push(m.stage); t.karigars.push(m.k); } }
    }); });
  twice.sort((a, c) => (a.date < c.date ? 1 : a.date > c.date ? -1 : 0));
  return { lots, gaps, twice, n: lots.length + gaps.length + twice.length, nAuto: lots.filter((l) => l.auto).length };
}
