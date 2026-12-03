// Production: server rows -> the same objects the live app builds (jobObj_, colObj_, lineObj_, moveObj_, holdObj_, stageInfo_
// in the live Code.gs), then the live engine. Shared by the phone (web/) and the server (supabase/functions/production).
import { ENG } from './engine.js';

const JOB_ST = ['Open', 'In Progress', 'Completed', 'Force Closed', 'Cancelled'];
const LINE_ST = ['Open', 'Short Closed', 'Cancelled'];
const MOV_ST = ['Active', 'Part Cancelled', 'Cancelled'];
const QC_ST = ['On Hold', 'Accepted', 'Rework', 'Rejected', 'Cancelled'];
const MODES = ['Part-wise', 'Parts in, pieces out', 'Pieces'];

const s = (v) => (v === null || v === undefined ? '' : String(v).trim());
const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const lc = (v) => s(v).toLowerCase();
const pick = (w, list, d) => list.find((x) => x.toLowerCase() === lc(w)) || d;
const iso = (v) => (v ? String(v).slice(0, 10) : '');
const isActive = (v) => v === true || ['', 'yes', 'y', 'true', 'active', '1'].includes(lc(v));
export function canonUom(v) {
  v = s(v).toUpperCase().replace(/\.$/, '');
  if (/^(MTRS?|MTS|MT|METERS?|METRES?|MTR\.?)$/.test(v)) return 'MTR';
  if (/^(PCS?|PIECES?)$/.test(v)) return 'PCS';
  if (/^SETS?$/.test(v)) return 'SETS';
  return v;
}

export function stageInfo(stages) {
  const SI = {}, list = [];
  (stages || []).forEach((r) => {
    const name = s(r.stage);
    if (!name || SI[name] || list.some((x) => x.name.toLowerCase() === name.toLowerCase())) return;
    const o = { name, order: num(r.sort), mode: pick(r.mode, MODES, 'Part-wise'), active: r.active !== false };
    SI[name] = o; list.push(o);
  });
  list.sort((a, b) => a.order - b.order);
  const key = {}; list.forEach((x) => { key[x.name.toLowerCase()] = x.name; });
  const canon = (v) => { const t = s(v).replace(/\s+/g, ' '); return key[t.toLowerCase()] || t; };
  return { SI, list, canon };
}

export function toObjects(d) {
  const st = stageInfo(d.stages);
  const sl = (v) => s(v).split(/\s*[>,]\s*/).filter(Boolean).map(st.canon);
  const kmap = (v) => { const o = {}; s(v).split(';').forEach((x) => { const i = x.indexOf(':'); if (i > 0) { const k = st.canon(x.slice(0, i)), n = s(x.slice(i + 1)); if (k && n) o[k] = n; } }); return o; };
  const jobs = (d.jobs || []).map((r) => ({ no: s(r.job_no), date: iso(r.job_date), design: s(r.design), due: iso(r.due_date), stages: sl(r.stages),
    status: pick(r.status, JOB_ST, 'Open'), remark: s(r.remark), reason: s(r.close_reason), karigars: kmap(r.karigars), photo: s(r.photo_id) }));
  const cols = (d.cols || []).map((r) => ({ job: s(r.job_no), id: s(r.colour_id), name: s(r.colour), lot: num(r.lot_pcs), poLot: num(r.po_lot), why: s(r.lot_reason),
    photo: s(r.photo_id), sort: num(r.sort), status: pick(r.status, LINE_ST, 'Open'), reason: s(r.close_reason), shortQty: 0 }));
  const lines = (d.lines || []).map((r) => ({ job: s(r.job_no), id: s(r.line_id), cid: s(r.colour_id), part: s(r.part), fabric: s(r.fabric),
    qty: num(r.qty), uom: canonUom(r.uom) || 'PCS', rate: num(r.rate), route: sl(r.route), remark: s(r.remark), sort: num(r.sort),
    status: pick(r.status, LINE_ST, 'Open'), reason: s(r.close_reason), shortQty: num(r.short_qty), from: s(r.fabric_from) }));
  const moves = (d.moves || []).map((r) => {
    const qty = num(r.qty), cq = num(r.cancelled_qty), stt = pick(r.status, MOV_ST, 'Active');
    return { id: s(r.move_id), doc: s(r.doc_no), type: lc(r.type).charAt(0) === 'r' ? 'R' : 'I', job: s(r.job_no), stage: st.canon(r.stage),
      k: s(r.karigar_unit), cid: s(r.colour_id), lid: s(r.line_id), q0: qty, qty: stt === 'Cancelled' ? 0 : r3(qty - cq), cq,
      slip: s(r.slip_no), stype: s(r.slip_type), sdate: iso(r.slip_date), date: iso(r.date), dueBack: iso(r.due_back), sizes: s(r.sizes),
      status: stt, tg: stt === 'Cancelled' ? 0 : num(r.to_give), flag: s(r.flag), bk: s(r.breakup), aq: stt === 'Cancelled' ? 0 : num(r.alt_qty), au: s(r.alt_uom) };
  });
  const holds = (d.holds || []).map((r) => ({ id: s(r.hold_id), mid: s(r.move_id), job: s(r.job_no), stage: st.canon(r.stage), k: s(r.karigar_unit),
    cid: s(r.colour_id), lid: s(r.line_id), qty: num(r.qty), itype: s(r.issue_type), st: pick(r.status, QC_ST, 'On Hold') }));
  return { st, jobs, cols, lines, moves, holds };
}

/** One bundle per job (cols/lines sorted like the live app), each with the engine result. */
export function computeAll(d, today) {
  const o = toObjects(d), by = {};
  o.jobs.forEach((j) => { by[j.no] = { job: j, cols: [], lines: [], moves: [], holds: [] }; });
  o.cols.forEach((x) => by[x.job] && by[x.job].cols.push(x));
  o.lines.forEach((x) => by[x.job] && by[x.job].lines.push(x));
  o.moves.forEach((x) => by[x.job] && by[x.job].moves.push(x));
  o.holds.forEach((x) => by[x.job] && by[x.job].holds.push(x));
  return Object.values(by).map((b) => {
    b.cols.sort((a, c) => a.sort - c.sort); b.lines.sort((a, c) => a.sort - c.sort);
    b.res = ENG.compute(b.job, b.cols, b.lines, b.moves, b.holds, o.st.SI, today);
    return b;
  });
}

export const LATE_DAYS = 12;
/** Due list: every karigar who still has goods, per job / colour / part / stage, oldest give first. */
export function dueList(bundles, today) {
  const out = [];
  bundles.forEach((b) => {
    const U = b.res.units, colName = {}, part = {};
    b.cols.forEach((c) => { colName[c.id] = c.name; });
    b.lines.forEach((l) => { part[l.id] = l; });
    b.res.order.forEach((key) => {
      const u = U[key]; if (u.closed || u.used) return;
      Object.keys(u.K).forEach((k) => {
        const kb = u.K[k], pend = r3(Math.max(0, kb.P)); if (!(pend > 0)) return;
        const gives = b.moves.filter((m) => m.type === 'I' && m.stage === u.stage && m.cid === u.cid && (m.lid || '') === (u.lid || '') && lc(m.k).replace(/\s+/g, ' ') === lc(k).replace(/\s+/g, ' ') && m.qty > 0);
        const ds = gives.map((m) => m.date).filter(Boolean).sort(), first = ds[0] || '', lastGive = ds[ds.length - 1] || '';
        const dueBack = gives.map((m) => m.dueBack).filter(Boolean).sort().pop() || '';
        out.push({ job: b.job.no, design: b.job.design, stage: u.stage, karigar: k, colour: colName[u.cid] || '', cid: u.cid, lid: u.lid,
          part: u.lid ? (part[u.lid] || {}).part || '' : '', uom: u.lid ? u.uom : 'PCS',   // T1: Stitch gives pieces out — one unit (pcs) on every screen
          pending: pend, given: kb.I, back: kb.R, since: first, dueBack,
          days: first && today ? Math.round((Date.parse(today) - Date.parse(first)) / 86400000) : 0,
          // rulebook c: late = more than 12 days since the last give and something still with the karigar
          late: !!(lastGive && today && (Date.parse(today) - Date.parse(lastGive)) / 86400000 > LATE_DAYS) });
      });
    });
  });
  return out.sort((a, c) => (a.since || '9').localeCompare(c.since || '9') || a.karigar.localeCompare(c.karigar));
}

/** New lot at a stage: the parts this design normally gets here (live pxPartsFor_: from its earlier lots in Job Parts whose route
 *  has this stage), each with the unit it had there. Order and duplicates are handled like the live app. */
export function partsFor(d, design, stage) {
  if (!design || !stage) return [];
  const o = toObjects(d), dk = ENG.nameKey(ENG.tidyDesign(design)), st = ENG.nameKey(o.st.canon(stage)), jobs = {}, seen = {}, out = [];
  o.jobs.forEach((j) => { if (ENG.nameKey(ENG.tidyDesign(j.design)) === dk) jobs[j.no] = 1; });
  o.lines.forEach((l) => {
    if (!jobs[l.job] || !l.part) return;
    if (!l.route.map(ENG.nameKey).includes(st)) return;
    const k = ENG.nameKey(l.part); if (seen[k]) return; seen[k] = 1; out.push({ part: l.part, uom: l.uom || 'PCS' });
  });
  return out;
}
/** how a stage counts goods (live MODES): parts, or whole pieces */
export function stageCountsParts(d, stage) {
  const r = (d.stages || []).find((x) => String(x.stage || '').toLowerCase() === String(stage || '').toLowerCase());
  return !r || String(r.mode || 'Part-wise').toLowerCase() !== 'pieces';
}

/** Pieces finished per month (live monthlyOutput_, word for word): goods taken back (R, whole pieces, no part line) at the
 *  last pieces stage of each job card, by the month of the entry date; the last 6 months that have any. */
export function monthlyOutput(d) {
  const o = toObjects(d), SI = o.st.SI, last = {}, out = {};
  o.jobs.forEach((j) => { const st = ENG.sortStages(SI, j.stages).filter((x) => ENG.modeOf(SI, x) !== 'P'); if (st.length) last[j.no] = st[st.length - 1]; });
  o.moves.forEach((m) => {
    if (m.type !== 'R' || m.lid || !m.qty || last[m.job] !== m.stage) return;
    const mon = (m.date || '').slice(0, 7); if (!mon) return;
    out[mon] = r3((out[mon] || 0) + m.qty);
  });
  const res = {}; Object.keys(out).sort().slice(-6).forEach((k) => { res[k] = out[k]; });
  return res;
}

/** Designs chips (parity line "At dye / At hand work / At stitch / Waiting for fabric"): per design, the stages where its open lots have
 *  goods with karigars now (pieces / metres per unit) and whether an open lot has had nothing given yet (= waiting for fabric).
 *  Data only — the Designs screen (look chat L2) draws the chips. Returns { [design]: { at: { STAGE: { UOM: qty } }, waiting: n lots } } */
export function designWhere(bundles) {
  const out = {};
  (bundles || []).forEach((b) => {
    if (['Completed', 'Force Closed', 'Cancelled'].includes(b.res.status)) return;
    const g = (out[b.job.design] = out[b.job.design] || { at: {}, waiting: 0 });
    let given = 0;
    (b.res.order || []).forEach((k) => { const u = b.res.units[k]; if (!u) return; given += Number(u.I) || 0;
      if (u.closed || !(u.pend > 0)) return;
      const uom = u.lid ? canonUom(u.uom) || 'PCS' : 'PCS', s = (g.at[u.stage] = g.at[u.stage] || {});
      s[uom] = Math.round(((s[uom] || 0) + u.pend) * 1000) / 1000; });
    if (!given) g.waiting++;
  });
  return out;
}
