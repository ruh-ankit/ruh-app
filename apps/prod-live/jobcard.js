// Production — the job card of one lot (Ankit 10 Dec 2026): ONE card per lot from the first purchase to the last piece.
// Number = design no. + lot no. (5126-1, 5126-2 …) — given once by the server, oldest lot first, never changed.
// Read only: every number comes from the same engine and the same slips as the rest of the app; nobody types a job card.
// Shown inside the lot view: one always-visible line ("what is stopping this lot" + expected ready day) and a folded page:
//   1 POs and fabric of the design   2 every job with Given / Back / Still out, a dot and a clock   3 yield
//   4 fabric per piece, plan against given   5 cost per piece (Super Admin only — rates never reach staff)
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { fmtName, fmtDay, fmtNum, fmtQty, fmtMoney, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { dueList } from './data.js';
import { stageTotals } from './clear_nums.js';

const W = {
  en: { card: 'Job card', stop: 'What is stopping this lot', none: 'Nothing. Every piece is back.', withK: 'with', days: 'days', hold: 'on hold for quality check',
    toGive: 'waiting in house to be given for', ready: 'Expected ready', po: 'POs and fabric of this design', noPo: 'No PO for this design.', ord: 'Ordered', rec: 'Received',
    jobs: 'Jobs', given: 'Given', back: 'Back', out: 'Still out', notYet: 'not started', yield: 'Yield', plan: 'Planned', fresh: 'Fresh pieces received', short: 'short',
    fab: 'Fabric per piece', planPer: 'plan', gotPer: 'given', more: 'more', less: 'less', cost: 'Cost per piece (only you see this)', fabCost: 'Fabric', workCost: 'Karigar work',
    noRate: 'rate missing', noWork: 'Karigar rates are not in the app yet.', per: 'per piece', total: 'Total', lot: 'Lot', late: 'late', closed: 'Closed', est: 'estimate' },
  hi: { card: 'जॉब कार्ड', stop: 'यह लॉट कहाँ रुका है', none: 'कुछ नहीं। सारे पीस वापस आ गए।', withK: '— पास है', days: 'दिन', hold: 'क्वालिटी जाँच के लिए रुके',
    toGive: 'घर में पड़े हैं, देना है —', ready: 'तैयार होने की उम्मीद', po: 'इस डिज़ाइन के PO और कपड़ा', noPo: 'इस डिज़ाइन का कोई PO नहीं।', ord: 'ऑर्डर', rec: 'आया',
    jobs: 'काम', given: 'दिया', back: 'वापस', out: 'अभी बाहर', notYet: 'शुरू नहीं', yield: 'कितना बना', plan: 'तय', fresh: 'अच्छे पीस आए', short: 'कम',
    fab: 'हर पीस में कपड़ा', planPer: 'तय', gotPer: 'दिया', more: 'ज़्यादा', less: 'कम', cost: 'हर पीस की लागत (सिर्फ़ आप देखते हैं)', fabCost: 'कपड़ा', workCost: 'कारीगर का काम',
    noRate: 'रेट नहीं है', noWork: 'कारीगर के रेट अभी ऐप में नहीं हैं।', per: 'हर पीस', total: 'कुल', lot: 'लॉट', late: 'देर', closed: 'बंद', est: 'अंदाज़ा' },
  bn: { card: 'জব কার্ড', stop: 'এই লট কোথায় আটকে', none: 'কিছু না। সব পিস ফিরে এসেছে।', withK: '— কাছে', days: 'দিন', hold: 'কোয়ালিটি দেখার জন্য আটকে',
    toGive: 'ঘরে পড়ে আছে, দিতে হবে —', ready: 'তৈরি হওয়ার আশা', po: 'এই ডিজাইনের PO ও কাপড়', noPo: 'এই ডিজাইনের কোনো PO নেই।', ord: 'অর্ডার', rec: 'এসেছে',
    jobs: 'কাজ', given: 'দেওয়া', back: 'ফেরত', out: 'এখনও বাইরে', notYet: 'শুরু হয়নি', yield: 'কত হল', plan: 'ঠিক করা', fresh: 'ভালো পিস এসেছে', short: 'কম',
    fab: 'প্রতি পিসে কাপড়', planPer: 'ঠিক', gotPer: 'দেওয়া', more: 'বেশি', less: 'কম', cost: 'প্রতি পিসের খরচ (শুধু আপনি দেখেন)', fabCost: 'কাপড়', workCost: 'কারিগরের কাজ',
    noRate: 'রেট নেই', noWork: 'কারিগরের রেট এখনও অ্যাপে নেই।', per: 'প্রতি পিস', total: 'মোট', lot: 'লট', late: 'দেরি', closed: 'বন্ধ', est: 'আন্দাজ' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000, r2 = (n) => Math.round(n * 100) / 100;
export const designKey = (d) => String(d || '').toUpperCase().replace(/^\s*RUH\s*/, '').replace(/\s+/g, '');
const up = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
const dayDiff = (a, b) => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5)) : 0);
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const DONE = ['Completed', 'Force Closed', 'Cancelled'];
export const LATE_DAYS = 12, HOUSE_DAYS = 2;   // the same two rules as the rest of the app: 12 days with a karigar, 2 days in house

let JC = null, busy = false;   // server answer: { sa, lots: { job_no: lot_no }, po: [...], rates: [...] | null }
export async function loadJobCards(redraw) {
  if (busy) return; busy = true;
  try { const r = await rpc('ruh_prod_jobcards'); if (r && r.lots) { JC = r; if (redraw) redraw(); } } catch { /* the lot view works without it */ }
  busy = false;
}
/** Ankit 10 Dec: the old number (JC/26-27/0061) is taken off the screens step by step. Step 1: lots started on or after this day show
 *  only the new number; older lots keep the old number as a small line. It is never deleted — it stays the key of every slip and still searches. */
export const NEW_ONLY_FROM = '2026-12-10';
export const showOldNo = (b) => !lotLabel(b) || String(b.job.date || '') < NEW_ONLY_FROM;
/** for tests and for showing a saved copy */
export function setJobCards(o) { JC = o; }
/** which job cards are unfolded (kept across redraws and the smart refresh) */
const JC_OPEN = new Set();
export function bindJobCard(root) { root.querySelectorAll('details.jc-d[data-jc]').forEach((d) => { d.ontoggle = () => { if (d.open) JC_OPEN.add(d.dataset.jc); else JC_OPEN.delete(d.dataset.jc); }; }); }
/** "JC/5126/1" — the job card number of a lot ('' until the server has answered) */
export function lotLabel(b) { const n = JC && JC.lots && JC.lots[b.job.no]; return n ? `JC/${String(b.job.design || '').trim()}/${n}` : ''; }   // Ankit 10 Dec: JC/<design>/<lot>; the old number (JC/26-27/0061) stays as the small line and still searches

/** what is still open on this lot, in plain words (pure): [{ t: 'k' | 'hold' | 'give', q, uom, who, stage, days, late }] */
export function stoppers(b, today) {
  if (DONE.includes(b.res.status)) return [];
  const out = [], byK = {};
  dueList([b], today).forEach((r) => { const k = up(r.karigar) + '|' + r.stage + '|' + r.uom, o = (byK[k] = byK[k] || { t: 'k', q: 0, uom: r.uom, who: r.karigar, stage: r.stage, days: 0 });
    o.q = Math.max(o.q, r.pending); o.days = Math.max(o.days, r.days || 0); });
  Object.values(byK).forEach((o) => { o.late = o.days > LATE_DAYS; out.push(o); });
  const hold = (b.holds || []).filter((h) => h.st === 'On Hold' && h.qty > 0).reduce((a, h) => a + h.qty, 0);
  if (hold > 0) out.push({ t: 'hold', q: r3(hold), uom: 'PCS', late: true });
  // lying in house: ready for a job but not given yet (the biggest unit of each job counts once)
  const give = {};
  (b.res.order || []).forEach((key) => { const u = b.res.units[key]; if (!u || u.closed || u.used || !(u.toIssue > 0)) return;
    const uom = u.lid ? u.uom || 'PCS' : 'PCS', g = (give[u.stage] = give[u.stage] || { t: 'give', q: 0, uom, stage: u.stage }); if (u.toIssue > g.q) { g.q = u.toIssue; g.uom = uom; } });
  // only the first open step is "waiting in house": a later job cannot be given while an earlier one is still out
  const ord = (b.job.stages || []).map((s) => String(s).toLowerCase()), at = (s) => { const i = ord.indexOf(String(s).toLowerCase()); return i < 0 ? 999 : i; };
  const firstOpen = Math.min(999, ...out.filter((x) => x.stage).map((x) => at(x.stage)), ...Object.values(give).map((g) => at(g.stage)));
  Object.values(give).forEach((g) => { if (at(g.stage) <= firstOpen) out.push(g); });
  return out.sort((a, c) => (c.late ? 1 : 0) - (a.late ? 1 : 0) || (c.days || 0) - (a.days || 0));
}
/** every job of the lot with its clock (pure): [{ stage, given, back, out, uom, any, done, first, last, days, tone }] */
export function stageClock(b, today, stages) {   // stages = lotStages(b) of lot_view.js (passed in: no import circle)
  const ST = stageTotals(b), due = dueList([b], today);
  return (stages || []).map((s) => { const t = ST[s.stage] || { g: s.I, b: r3(s.R - s.H), o: r3(Math.max(0, s.I - s.R)) };
    const mv = b.moves.filter((m) => m.stage === s.stage && m.qty > 0 && m.status !== 'Cancelled'), ds = (ty) => mv.filter((m) => m.type === ty).map((m) => m.date).filter(Boolean).sort();
    const first = ds('I')[0] || '', lastR = ds('R').pop() || '', fin = s.any && s.done && !t.o;
    const out = Math.max(0, ...due.filter((r) => r.stage === s.stage).map((r) => r.days || 0));
    return { stage: s.stage, given: t.g, back: t.b, out: t.o, uom: s.uom, any: s.any, done: fin, first, last: lastR, kg: s.kg,
      days: !s.any ? 0 : fin ? dayDiff(first, lastR) : dayDiff(first, today), tone: !s.any ? 'grey' : fin ? 'green' : out > LATE_DAYS ? 'red' : 'amber' }; });
}
/** expected ready day (an estimate from the two rules: each job still open gets its 12 days, plus 2 days in house between jobs) */
export function readyBy(b, today, stages) {
  if (DONE.includes(b.res.status)) return '';
  const open = stageClock(b, today, stages).filter((s) => !s.done); if (!open.length) return today;
  let n = 0; open.forEach((s, i) => { n += s.any ? Math.max(1, LATE_DAYS - s.days) : LATE_DAYS; if (i) n += HOUSE_DAYS; });
  return addDays(today, n);
}
/** yield + fabric per piece (pure) */
export function yieldOf(b) {
  const lot = b.cols.reduce((a, c) => a + (Number(c.lot) || 0), 0), fresh = b.cols.reduce((a, c) => a + (Number((b.res.cols[c.id] || {}).ready) || 0), 0);
  const col = {}; b.cols.forEach((c) => { col[c.id] = c; });
  const fab = b.lines.filter((l) => !/^(PCS|SETS)$/i.test(l.uom || 'PCS')).map((l) => { const c = col[l.cid] || {}, first = (l.route || [])[0] || '';
    const given = r3(b.moves.filter((m) => m.type === 'I' && m.lid === l.id && (!first || m.stage === first) && m.status !== 'Cancelled').reduce((a, m) => a + m.qty, 0));
    const pcs = Number(c.lot) || 0;
    return { part: l.part, fabric: l.fabric || l.part, colour: c.name || '', uom: l.uom, plan: Number(l.qty) || 0, given, pcs, planPer: pcs ? r2((Number(l.qty) || 0) / pcs) : 0, gotPer: pcs && given ? r2(given / pcs) : 0 }; });
  return { lot, fresh, done: b.res.status === 'Completed', fab };
}
/** the POs of this lot's design, from the server answer (ordered / received; rate only when the server sent it) */
export function posOf(b) { const k = designKey(b.job.design); return ((JC && JC.po) || []).filter((p) => p.d === k); }
/** fabric cost of the lot (Super Admin only): metres given × the average PO rate of that fabric for the design */
export function costOf(b) {
  if (!JC || !JC.sa) return null;
  const po = posOf(b), y = yieldOf(b); let fabCost = 0, miss = 0;
  y.fab.forEach((f) => { const hit = (rows) => rows.filter((p) => p.rate != null && Number(p.rate) > 0);
    const same = hit(po.filter((p) => up(p.item) === up(f.fabric) && (!p.colour || up(p.colour) === up(f.colour)))), any = same.length ? same : hit(po.filter((p) => up(p.item) === up(f.fabric)));
    if (!any.length) { if (f.given > 0) miss++; return; }
    const q = any.reduce((a, p) => a + (Number(p.ord) || 0), 0), v = any.reduce((a, p) => a + (Number(p.ord) || 0) * Number(p.rate), 0), rate = q > 0 ? v / q : Number(any[0].rate);
    fabCost += f.given * rate; });
  const pcs = y.fresh > 0 ? y.fresh : y.lot;
  return { fab: r2(fabCost), miss, pcs, per: pcs > 0 ? r2(fabCost / pcs) : 0, work: (JC.rates || []).length > 0 };
}

const qty = (q, u) => esc(fmtQty(q, String(u || 'PCS').toLowerCase()));
const stopLine = (x) => (x.t === 'k' ? `<b>${qty(x.q, x.uom)}</b> ${L('withK')} <b>${esc(fmtName(x.who))}</b> · ${esc(stageName(x.stage))} · ${x.days} ${L('days')}${x.late ? ` · <b>${L('late')}</b>` : ''}`
  : x.t === 'hold' ? `<b>${qty(x.q, x.uom)}</b> ${L('hold')}` : `<b>${qty(x.q, x.uom)}</b> ${L('toGive')} <b>${esc(stageName(x.stage))}</b>`);

/** the job card block of one lot. today = 'YYYY-MM-DD' (IST) */
export function jobCardBlock(b, today, stages) {
  const label = lotLabel(b); if (!label) return '';
  const shut = DONE.includes(b.res.status), st = stoppers(b, today), rb = readyBy(b, today, stages), y = yieldOf(b), clock = stageClock(b, today, stages), po = posOf(b), cost = costOf(b);
  const head = `<div class="jc-h"><span class="jc-no">${esc(label)}</span><small class="muted">${L('card')}${showOldNo(b) ? ' · ' + esc(b.job.no) : ''}</small>${rb ? `<span class="jc-rb">${L('ready')}: <b>${esc(fmtDay(rb))}</b> <small class="muted">(${L('est')})</small></span>` : ''}</div>`;
  const stop = shut ? '' : `<div class="jc-stop${st.some((x) => x.late) ? ' late' : ''}"><small>${L('stop')}</small>${st.length ? st.slice(0, 4).map((x) => `<div>${stopLine(x)}</div>`).join('') + (st.length > 4 ? `<div class="muted">+${st.length - 4}</div>` : '') : `<div>${L('none')}</div>`}</div>`;
  const poHtml = `<div class="jc-s"><b>${L('po')}</b>${po.length ? `<div class="jc-t">${po.map((p) => `<div class="jc-r"><span><b>${esc(p.po)}</b> · ${esc(fmtName(p.item))}${p.colour ? ' · ' + esc(fmtName(p.colour)) : ''}${p.sup ? `<br><small class="muted">${esc(fmtName(p.sup))}${p.date ? ' · ' + esc(fmtDay(p.date)) : ''}</small>` : ''}</span>
      <span class="n">${L('ord')} ${qty(p.ord, p.uom)}<br><span style="color:${Number(p.rec) >= Number(p.ord) ? 'var(--green)' : 'var(--amber,#9a5b00)'}">${L('rec')} ${qty(p.rec, p.uom)}</span>${p.rate != null ? `<br><small class="muted">${esc(fmtMoney(p.rate, { paise: true }))}</small>` : ''}</span></div>`).join('')}</div>` : `<p class="muted">${L('noPo')}</p>`}</div>`;
  const jobs = `<div class="jc-s"><b>${L('jobs')}</b><div class="jc-t">${clock.map((s) => `<div class="jc-r"><span><i class="jc-dot ${s.tone}"></i><b>${esc(stageName(s.stage))}</b>${s.kg && s.kg.length ? `<br><small class="muted">${esc(s.kg.join(', '))}</small>` : ''}</span>
      <span class="n">${s.any ? `${L('given')} ${fmtNum(s.given)} · ${L('back')} ${fmtNum(s.back)} · <b${s.out ? ' style="color:var(--amber,#9a5b00)"' : ''}>${L('out')} ${fmtNum(s.out)}</b> ${esc(unitText(s.uom))}<br><small class="muted">${s.days} ${L('days')}${s.first ? ' · ' + esc(fmtDay(s.first)) + (s.done && s.last ? ' → ' + esc(fmtDay(s.last)) : '') : ''}</small>` : `<small class="muted">${L('notYet')}</small>`}</span></div>`).join('')}</div></div>`;
  const shortN = y.lot - y.fresh;
  const yld = y.lot ? `<div class="jc-s"><b>${L('yield')}</b><div class="jc-y"><span><small>${L('plan')}</small><b>${qty(y.lot, 'PCS')}</b></span><span><small>${L('fresh')}</small><b>${qty(y.fresh, 'PCS')}</b></span>${y.done && shortN > 0 ? `<span><small>${L('short')}</small><b style="color:var(--red)">${qty(shortN, 'PCS')}</b></span>` : ''}</div></div>` : '';
  const fabRows = y.fab.filter((f) => f.pcs > 0 && f.plan > 0);
  const fab = fabRows.length ? `<div class="jc-s"><b>${L('fab')}</b><div class="jc-t">${fabRows.map((f) => { const d = f.gotPer && f.planPer ? Math.round(((f.gotPer - f.planPer) / f.planPer) * 100) : 0;
    return `<div class="jc-r"><span><b>${esc(fmtName(f.fabric))}</b>${f.colour ? ' · ' + esc(fmtName(f.colour)) : ''}</span><span class="n">${L('planPer')} ${fmtNum(f.planPer)} · ${L('gotPer')} ${f.gotPer ? fmtNum(f.gotPer) : '–'} ${esc(unitText(f.uom))}${Math.abs(d) >= 3 ? ` · <b style="color:${d > 0 ? 'var(--red)' : 'var(--green)'}">${Math.abs(d)}% ${d > 0 ? L('more') : L('less')}</b>` : ''}</span></div>`; }).join('')}</div></div>` : '';
  const costHtml = cost ? `<div class="jc-s jc-own"><b>${L('cost')}</b><div class="jc-y"><span><small>${L('fabCost')}</small><b>${esc(fmtMoney(cost.fab))}</b></span><span><small>${L('per')} (${fmtNum(cost.pcs)})</small><b>${esc(fmtMoney(cost.per, { paise: true }))}</b></span></div>
      ${cost.miss ? `<small style="color:var(--red)">${cost.miss} × ${L('fabCost')}: ${L('noRate')}</small><br>` : ''}${cost.work ? '' : `<small class="muted">${L('workCost')}: ${L('noWork')}</small>`}</div>` : '';
  return `<div class="jc">${head}${stop}<details class="jc-d" data-jc="${esc(b.job.no)}"${JC_OPEN.has(b.job.no) ? ' open' : ''}><summary>${esc(label)}</summary>${poHtml}${jobs}${yld}${fab}${costHtml}</details></div>`;
}

export const JC_CSS = `.jc{display:grid;gap:6px;background:var(--card,#fff);border:1px solid var(--sand,#e7dcc8);border-radius:12px;padding:10px 12px}
.jc-h{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.jc-no{font-size:18px;font-weight:700;color:var(--maroon,#6B1E32)}.jc-rb{margin-left:auto;font-size:13px}
.jc-stop{background:#FFF8E8;border-radius:8px;padding:6px 8px;display:grid;gap:2px;font-size:14px}.jc-stop.late{background:#FDECEC}.jc-stop small{color:var(--muted,#7a6f66)}
.jc-d>summary{cursor:pointer;font-weight:600;min-height:36px;display:flex;align-items:center}.jc-s{display:grid;gap:4px;padding:8px 0;border-top:1px solid var(--sand,#e7dcc8)}
.jc-t{display:grid;gap:4px}.jc-r{display:flex;justify-content:space-between;gap:10px;font-size:14px;align-items:flex-start}.jc-r .n{text-align:right;font-variant-numeric:tabular-nums}
.jc-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:#bbb}.jc-dot.green{background:#2E7D32}.jc-dot.amber{background:#E0A100}.jc-dot.red{background:#C62828}
.jc-y{display:flex;gap:18px;flex-wrap:wrap}.jc-y span{display:grid}.jc-y small{color:var(--muted,#7a6f66)}.jc-y b{font-size:16px}.jc-own{background:#FAF6F0;border-radius:8px;padding:8px}`;
