// Ruh Production — lot numbers. Written FRESH from "Rulebook – Production" section c (29 Nov 2026), not copied from the
// Apps Script code. The same file runs on the phone and (later) on the server, so every screen counts the same way.
// Rulebook lines are quoted as [c: ...] next to the code that does them; docs/CHECK-production.md lists where each is tested.
import { s, lc, num, r3, kname, kkey, iso, daysBetween, tidyDesign } from '../../shared/core.js';

export const LATE_DAYS = 12;                    // [c: Late = more than 12 days since the last give and something still with the karigar]
const MODES = { 'part-wise': 'part', 'parts in, pieces out': 'stitch', pieces: 'pieces' };
const closedWord = (v) => ['short closed', 'cancelled'].includes(lc(v));

/** Stages tab -> order, mode and on/off. [c: stage names are matched without caring about capitals] */
export function stageBook(rows) {
  const list = [], by = {};
  (rows || []).forEach((r) => {
    const name = s(r.stage).replace(/\s+/g, ' '); if (!name || by[name.toLowerCase()]) return;
    const o = { name, order: num(r.sort), mode: MODES[lc(r.mode)] || 'part', on: r.active !== false };
    by[name.toLowerCase()] = o; list.push(o);
  });
  list.sort((a, b) => a.order - b.order);
  const canon = (v) => { const x = s(v).replace(/\s+/g, ' '); return by[x.toLowerCase()] ? by[x.toLowerCase()].name : x; };
  const info = (n) => by[lc(n)] || { name: n, order: 9999, mode: 'part', on: true };
  const sort = (names) => names.slice().sort((a, b) => info(a).order - info(b).order);
  return { list, canon, info, sort };
}

/** Server rows -> lots with their colours, parts, entries and quality cases. */
export function readLots(d) {
  const book = stageBook(d.stages), split = (v) => s(v).split(/\s*[>,]\s*/).filter(Boolean).map(book.canon);
  const lots = {}, order = [];
  (d.jobs || []).forEach((r) => {
    const no = s(r.job_no); if (!no || lots[no]) return;
    lots[no] = { no, date: iso(r.job_date), design: tidyDesign(r.design), due: iso(r.due_date), stages: split(r.stages),
      status: s(r.status) || 'Open', reason: s(r.close_reason), colours: [], parts: [], entries: [], holds: [] };
    order.push(no);
  });
  (d.cols || []).forEach((r) => { const L = lots[s(r.job_no)]; if (L) L.colours.push({ id: s(r.colour_id), name: s(r.colour), lot: num(r.lot_pcs), poLot: num(r.po_lot), status: s(r.status) || 'Open', sort: num(r.sort), reason: s(r.close_reason) }); });
  (d.lines || []).forEach((r) => { const L = lots[s(r.job_no)]; if (L) L.parts.push({ id: s(r.line_id), cid: s(r.colour_id), part: s(r.part), qty: num(r.qty), uom: unitOf(r.uom), route: book.sort(split(r.route)), status: s(r.status) || 'Open', sort: num(r.sort), shortQty: num(r.short_qty) }); });
  (d.moves || []).forEach((r) => {
    const L = lots[s(r.job_no)]; if (!L) return;
    const cancelled = lc(r.status) === 'cancelled';
    L.entries.push({ id: s(r.move_id), give: lc(r.type).charAt(0) !== 'r', stage: book.canon(r.stage), k: kname(r.karigar_unit), cid: s(r.colour_id), lid: s(r.line_id),
      qty: cancelled ? 0 : r3(num(r.qty) - num(r.cancelled_qty)), date: iso(r.date), dueBack: iso(r.due_back), slip: s(r.slip_no), doc: s(r.doc_no) });
  });
  (d.holds || []).forEach((r) => { const L = lots[s(r.job_no)]; if (L) L.holds.push({ stage: book.canon(r.stage), k: kname(r.karigar_unit), cid: s(r.colour_id), lid: s(r.line_id), qty: num(r.qty), status: lc(r.status) }); });
  order.forEach((no) => { lots[no].colours.sort((a, b) => a.sort - b.sort); lots[no].parts.sort((a, b) => a.sort - b.sort); });
  return { book, lots: order.map((no) => lots[no]) };
}
export function unitOf(v) {
  v = s(v).toUpperCase().replace(/\.$/, '');
  if (/^(MTRS?|MTS|MT|METERS?|METRES?)$/.test(v)) return 'MTR';
  if (/^(PCS?|PIECES?|)$/.test(v)) return 'PCS';
  if (/^SETS?$/.test(v)) return 'SETS';
  return v;
}
/** How many pieces one unit of a part makes. [c: pieces are counted per colour as the biggest part: 2 sleeves = 1 piece;
 *  fabric given in metres counts as pieces of the lot (pieces per metre = colour lot pieces ÷ planned fabric of that part)] */
export function pieceFactor(part, colour) {
  const q = num(part.qty), lot = num(colour && colour.lot);
  if (!(lot > 0) || !(q > 0)) return 1;
  if (part.uom === 'MTR') return lot / q;
  const m = Math.round(q / lot);                  // ×1 / ×2: a part planned at 2 per piece counts half
  return m >= 2 && Math.abs(q - m * lot) < 0.001 ? 1 / m : 1;
}

/**
 * Works out one lot. Returns {status, cells:{key: cell}, keys:[...], colours:{cid:{done, finished}}, stitch, pieceStages}.
 * A cell = one stage of one part of one colour (or the whole pieces of a colour at a pieces stage):
 *   plan, avail (can be given now), given, back, hold, rework, reject, good, pend (with karigars), toGive (still to give
 *   from what is ready), due (planned − given), closed, used (parts used up at Stitch), done, k: {karigar: {...}}.
 */
export function workLot(L, book, today) {
  const jobSt = lc(L.status), jobShut = jobSt === 'force closed' || jobSt === 'cancelled';
  const colOf = {}, partOf = {}; L.colours.forEach((c) => { colOf[c.id] = c; }); L.parts.forEach((p) => { partOf[p.id] = p; });
  const moved = (st) => L.entries.some((e) => e.stage === st && e.qty > 0);
  // [c: Finishing, QC and Packing exist but are switched off ... old entries keep them] -> a switched-off stage counts only if goods moved there
  const pieceStages = book.sort(L.stages.filter((st) => book.info(st).mode !== 'part' && (book.info(st).on || moved(st))));
  const stitch = pieceStages.find((st) => book.info(st).mode === 'stitch') || '';   // [c: only one "parts in, pieces out" stage per job card]
  const cells = {}, keys = [];
  const keyOf = (st, cid, lid) => st + '|' + cid + '|' + (lid || '');
  const cell = (st, cid, lid, uom) => {
    const k = keyOf(st, cid, lid);
    if (!cells[k]) { cells[k] = { key: k, stage: st, cid, lid: lid || '', uom, plan: 0, avail: 0, given: 0, back: 0, hold: 0, rework: 0, reject: 0, k: {}, names: {} }; keys.push(k); }
    return cells[k];
  };
  const kar = (c, name) => {   // [c: karigar names too ("SAIFUL ALI" = "Saiful Ali")] — the first spelling seen is shown
    const kk = kkey(name); if (!c.names[kk]) c.names[kk] = kname(name);
    const n = c.names[kk];
    return c.k[n] || (c.k[n] = { name: n, given: 0, back: 0, hold: 0, rework: 0, reject: 0, firstGive: '', lastGive: '', dueBack: '' });
  };
  L.parts.forEach((p) => p.route.forEach((st) => cell(st, p.cid, p.id, p.uom)));
  L.colours.forEach((c) => pieceStages.forEach((st) => cell(st, c.id, '', 'PCS')));
  let anyMove = false;
  L.entries.forEach((e) => {
    if (!(e.qty > 0)) return; anyMove = true;
    const c = cell(e.stage, e.cid, e.lid, e.lid && partOf[e.lid] ? partOf[e.lid].uom : 'PCS'), b = kar(c, e.k);
    if (e.give) {
      c.given += e.qty; b.given += e.qty;
      if (e.date) { if (!b.firstGive || e.date < b.firstGive) b.firstGive = e.date; if (e.date > b.lastGive) b.lastGive = e.date; }
      if (e.dueBack > b.dueBack) b.dueBack = e.dueBack;
    } else { c.back += e.qty; b.back += e.qty; }
  });
  // [Quality: On Hold / Accepted / Rework / Rejected / Cancelled] rework goes back to pending, reject is out, on hold waits
  L.holds.forEach((h) => {
    const f = { 'on hold': 'hold', rework: 'rework', rejected: 'reject' }[h.status]; if (!f || !(h.qty > 0)) return;
    const c = cell(h.stage, h.cid, h.lid, h.lid && partOf[h.lid] ? partOf[h.lid].uom : 'PCS');
    c[f] += h.qty; kar(c, h.k)[f] += h.qty;
  });
  // [c: at Stitch ("parts in, pieces out") parts given count as pieces with the karigar per colour (biggest part)]
  if (stitch) {
    const add = {};
    keys.forEach((k) => {
      const c = cells[k]; if (c.stage !== stitch || !c.lid) return;
      const p = partOf[c.lid], col = colOf[c.cid]; if (!p || !col || !(col.lot > 0)) return;
      const f = pieceFactor(p, col);
      Object.values(c.k).forEach((b) => { const a = (add[c.cid] = add[c.cid] || {}), v = r3(b.given * f); if (!(b.name in a) || v > a[b.name].v) a[b.name] = { v, b }; });
    });
    Object.keys(add).forEach((cid) => {
      const pc = cell(stitch, cid, '', 'PCS');
      Object.values(add[cid]).forEach(({ v, b }) => {
        const kb = kar(pc, b.name); pc.given = r3(pc.given + v); kb.given = r3(kb.given + v);
        if (b.firstGive && (!kb.firstGive || b.firstGive < kb.firstGive)) kb.firstGive = b.firstGive;
        if (b.lastGive > kb.lastGive) kb.lastGive = b.lastGive; if (b.dueBack > kb.dueBack) kb.dueBack = b.dueBack;
      });
    });
  }
  const settle = (c, b) => { b.good = r3(b.back - b.hold - b.rework - b.reject); b.pendRaw = c.used ? 0 : r3(b.given - b.back + b.rework); };
  keys.forEach((k) => {
    const c = cells[k];
    c.used = !!c.lid && c.stage === stitch;   // [c: stitch parts are used up in the finished sets and are never pending themselves]
    settle(c, c); Object.values(c.k).forEach((b) => settle(c, b));
  });
  // what can be given at each stage = good pieces back from the stage before (the first stage: the planned quantity)
  L.parts.forEach((p) => { let prev = null; p.route.forEach((st) => { const c = cells[keyOf(st, p.cid, p.id)]; c.plan = p.qty; c.avail = prev ? prev.good : p.qty; prev = c; }); });
  L.colours.forEach((col) => { let prev = null; pieceStages.forEach((st) => { const c = cells[keyOf(st, col.id, '')]; c.plan = col.lot; c.avail = prev ? prev.good : col.lot; prev = c; }); });
  keys.forEach((k) => {
    const c = cells[k], col = colOf[c.cid], p = c.lid ? partOf[c.lid] : null;
    c.closed = jobShut || !!(col && closedWord(col.status)) || !!(p && closedWord(p.status));
    c.extraGiven = r3(Math.max(0, c.given - c.avail));     // red flag: more given than was ready
    c.extraBack = r3(Math.max(0, -c.pendRaw));             // more back than given
    c.pend = c.closed ? 0 : r3(Math.max(0, c.pendRaw));    // [c: pending with a karigar = given − back (− cancelled)]
    c.toGive = c.closed ? 0 : r3(Math.max(0, c.avail - c.given));
    c.due = c.closed ? 0 : r3(Math.max(0, c.plan - c.given));   // [c: still to give = planned for the stage − given so far]
    c.left = 0;
    Object.values(c.k).forEach((b) => {
      b.pend = c.closed ? 0 : r3(Math.max(0, b.pendRaw));
      b.days = b.pend > 0 && b.lastGive ? daysBetween(b.lastGive, today) : 0;
      b.late = b.pend > 0 && b.days > LATE_DAYS;
    });
  });
  // [c: once a colour's sets are all done, leftover parts no longer block]
  if (stitch) L.colours.forEach((col) => {
    const sc = cells[keyOf(stitch, col.id, '')];
    if (!sc || sc.toGive || sc.pend || sc.hold) return;
    L.parts.forEach((p) => { if (p.cid !== col.id) return; const c = cells[keyOf(stitch, col.id, p.id)]; if (!c) return; if (c.toGive > 0) { c.left = c.toGive; c.toGive = 0; } c.due = 0; });
  });
  keys.forEach((k) => { const c = cells[k]; c.done = c.toGive === 0 && c.pend === 0 && (c.closed || c.hold === 0); });
  const colours = {}; let allDone = L.colours.length > 0;
  L.colours.forEach((col) => {
    let done = closedWord(col.status) || jobShut;
    if (!done) done = L.parts.every((p) => p.cid !== col.id || closedWord(p.status) || p.route.every((st) => cells[keyOf(st, col.id, p.id)].done))
      && pieceStages.every((st) => cells[keyOf(st, col.id, '')].done);
    const last = pieceStages.length ? cells[keyOf(pieceStages[pieceStages.length - 1], col.id, '')] : null;
    colours[col.id] = { done, finished: last ? last.good : 0 };   // [c: finished pieces = good pieces back from the last piece stage]
    if (!done) allDone = false;
  });
  // [c: Job status: Open → In Progress → Completed; or Force Closed / Cancelled]
  const status = jobSt === 'force closed' ? 'Force Closed' : jobSt === 'cancelled' ? 'Cancelled' : allDone && anyMove ? 'Completed' : anyMove ? 'In Progress' : 'Open';
  return { status, cells, keys, colours, stitch, pieceStages, keyOf };
}

/** Every lot worked out. */
export function workAll(d, today) {
  const { book, lots } = readLots(d);
  return { book, lots: lots.map((L) => ({ ...L, w: workLot(L, book, today) })) };
}

/**
 * What every karigar has now: one row per lot · colour · stage, in pieces (biggest part per colour, metres as pieces).
 * The Home late list, the Karigars tab and the karigar card all use this one count, so they always agree.
 */
export function withKarigars(all) {
  const rows = [];
  all.lots.forEach((L) => {
    const colOf = {}, partOf = {}; L.colours.forEach((c) => { colOf[c.id] = c; }); L.parts.forEach((p) => { partOf[p.id] = p; });
    const group = {};
    L.w.keys.forEach((key) => {
      const c = L.w.cells[key]; if (c.used) return;
      Object.values(c.k).forEach((b) => {
        if (!(b.pend > 0)) return;
        const g = c.cid + '|' + c.stage + '|' + kkey(b.name);
        const pcs = c.lid ? r3(b.pend * pieceFactor(partOf[c.lid] || {}, colOf[c.cid])) : b.pend;
        const x = group[g] || (group[g] = { karigar: b.name, lot: L.no, design: L.design, stage: c.stage, cid: c.cid, colour: (colOf[c.cid] || {}).name || '',
          pieces: 0, parts: [], lastGive: '', firstGive: '', dueBack: '', days: 0, late: false });
        x.pieces = Math.max(x.pieces, Math.round(pcs * 1000) / 1000);
        x.parts.push({ part: c.lid ? (partOf[c.lid] || {}).part || '' : '', uom: c.uom, qty: b.pend });
        if (b.lastGive > x.lastGive) x.lastGive = b.lastGive;
        if (b.firstGive && (!x.firstGive || b.firstGive < x.firstGive)) x.firstGive = b.firstGive;
        if (b.dueBack > x.dueBack) x.dueBack = b.dueBack;
        if (b.days > x.days) x.days = b.days;
        x.late = x.late || b.late;
      });
    });
    rows.push(...Object.values(group));
  });
  return rows.sort((a, b) => (a.lastGive || '9').localeCompare(b.lastGive || '9') || a.karigar.localeCompare(b.karigar));
}
/** Karigar tiles: lots with him, pieces out, late. Free karigars (from the lists) come too, with 0. */
export function karigarTiles(rows, names = []) {
  const by = {};
  const tile = (n) => by[kkey(n)] || (by[kkey(n)] = { name: kname(n), lots: new Set(), pieces: 0, late: 0, lateLots: new Set(), rows: [] });
  names.forEach((n) => { if (s(n)) tile(n); });
  rows.forEach((r) => { const t = tile(r.karigar); t.lots.add(r.lot); t.pieces = r3(t.pieces + r.pieces); t.rows.push(r); if (r.late) { t.late++; t.lateLots.add(r.lot); } });
  return Object.values(by).map((t) => ({ ...t, lots: t.lots.size, lateLots: t.lateLots.size }))
    .sort((a, b) => b.pieces - a.pieces || a.name.localeCompare(b.name));
}
