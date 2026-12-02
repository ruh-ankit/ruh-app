// Production — clear numbers (Ankit 2 Dec 19:08, approved mockup): every number is labelled Given / Back / Still out
// (for a karigar: "Still with him"), colour-wise, with totals that reconcile (Given = Back + Still out).
// Read only: counted from the lot's own entries (the same moves the engine uses). Cancelled entries count 0.
import { pick } from '../../shared/words.js';
import { fmtName, fmtNum, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { ENG } from './engine.js';

const W = {
  en: { lotTot: 'Lot total', recBack: 'Received back', stillK: 'Still with karigars', stillHim: 'Still with him', returned: 'Returned', given: 'Given', back: 'Back', out: 'Still out', him: 'With him',
    colour: 'Colour', total: 'Total', notGiven: 'Not yet given', done: 'Done', stillOutN: 'still out', lot: 'lot', prog: 'In progress' },
  hi: { lotTot: 'लॉट कुल', recBack: 'वापस मिला', stillK: 'कारीगरों के पास बाकी', stillHim: 'इनके पास बाकी', returned: 'लौटाया', given: 'दिया', back: 'वापस', out: 'अभी बाहर', him: 'इनके पास',
    colour: 'रंग', total: 'कुल', notGiven: 'अभी दिया नहीं', done: 'पूरा', stillOutN: 'अभी बाहर', lot: 'लॉट', prog: 'काम चालू' },
  bn: { lotTot: 'লট মোট', recBack: 'ফেরত এসেছে', stillK: 'কারিগরদের কাছে বাকি', stillHim: 'ওনার কাছে বাকি', returned: 'ফেরত দিয়েছেন', given: 'দেওয়া', back: 'ফেরত', out: 'এখনো বাইরে', him: 'ওনার কাছে',
    colour: 'রং', total: 'মোট', notGiven: 'এখনো দেওয়া হয়নি', done: 'শেষ', stillOutN: 'এখনো বাইরে', lot: 'লট', prog: 'কাজ চলছে' },
};
export const N = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000;

/** one block per stage + karigar of a lot: [{ stage, k, uom, cols: [{ c, g, b, o }], g, b, o }] in the lot's stage order.
 *  Full pieces (no part) are used when the stage counts pieces; else the biggest PCS part of each colour (parts are the same pieces, never added up). */
export function gbsBlocks(b, onlyK) {
  const line = {}, col = {}, A = {}, ok = onlyK ? ENG.nameKey(onlyK) : '';
  (b.lines || []).forEach((l) => { line[l.id] = l; }); (b.cols || []).forEach((c) => { col[c.id] = c; });
  (b.moves || []).forEach((m) => { const q = Number(m.qty) || 0; if (!q || m.status === 'Cancelled' || !m.k) return; if (ok && ENG.nameKey(m.k) !== ok) return;
    const key = m.stage + '|' + ENG.nameKey(m.k), blk = (A[key] = A[key] || { stage: m.stage, k: m.k, c: {} }), cc = (blk.c[m.cid] = blk.c[m.cid] || {}), x = (cc[m.lid || ''] = cc[m.lid || ''] || { I: 0, R: 0 });
    x[m.type === 'R' ? 'R' : 'I'] += q; });
  const order = b.job && b.job.stages && b.job.stages.length ? b.job.stages : [];
  return Object.values(A).map((blk) => { let uom = 'PCS';
    const cols = Object.keys(blk.c).map((cid) => { const by = blk.c[cid], lids = Object.keys(by);
      let pk = by[''] && by[''].I > 0 ? '' : lids.filter((l) => l && ((line[l] || {}).uom || 'PCS') === 'PCS').sort((a, c) => by[c].I - by[a].I)[0];
      if (pk === undefined) { pk = lids.sort((a, c) => by[c].I - by[a].I)[0]; uom = (line[pk] || {}).uom || 'PCS'; }
      const x = by[pk] || { I: 0, R: 0 }; return { c: (col[cid] || {}).name || '', sort: (col[cid] || {}).sort || 0, g: r3(x.I), b: r3(x.R), o: r3(Math.max(0, x.I - x.R)) }; })
      .filter((c) => c.g > 0 || c.b > 0).sort((a, c) => a.sort - c.sort);
    const sum = (f) => r3(cols.reduce((a, c) => a + c[f], 0));
    return { stage: blk.stage, k: blk.k, uom, cols, g: sum('g'), b: sum('b'), o: sum('o') }; })
    .filter((x) => x.cols.length).sort((a, c) => (order.indexOf(a.stage) + 1 || 99) - (order.indexOf(c.stage) + 1 || 99) || String(a.k).localeCompare(String(c.k)));
}
/** two tiles side by side: green = back / returned, amber = still out */
export const tilesHtml = (backLabel, back, outLabel, out, uom = 'PCS') => `<div class="cn-tiles"><div class="cn-t g"><small>${esc(backLabel)}</small><b>${fmtNum(back)} ${esc(unitText(uom))}</b></div>
  <div class="cn-t a"><small>${esc(outLabel)}</small><b>${fmtNum(out)} ${esc(unitText(uom))}</b></div></div>`;
/** Colour | Given | Back | Still out (him = "With him") with a Total row */
export function gbsTable(x, him) {
  const cell = (v, cls) => `<span class="cn-n${cls ? ' ' + cls : ''}">${v}</span>`;
  return `<div class="cn-tb"><div class="cn-r h"><span>${N('colour')}</span>${cell(N('given'))}${cell(N('back'))}${cell(him ? N('him') : N('out'))}</div>
    ${x.cols.map((c) => `<div class="cn-r"><span>${esc(fmtName(c.c))}</span>${cell(fmtNum(c.g))}${cell(fmtNum(c.b), c.b ? 'g' : 'm')}${cell(c.o ? fmtNum(c.o) : '0 ✓', c.o ? 'a' : 'm')}</div>`).join('')}
    <div class="cn-r t"><span>${N('total')}</span>${cell(fmtNum(x.g))}${cell(fmtNum(x.b), 'g')}${cell(fmtNum(x.o), 'a')}</div></div>`;
}
/** Design card: lot total, Received back, Still with karigars, then one labelled block per stage + karigar */
export function designNumsHtml(b) {
  const B = gbsBlocks(b), lot = (b.cols || []).reduce((a, c) => a + (Number(c.lot) || 0), 0);
  if (!B.length) return lot ? `<div class="cn"><div class="cn-l"><span>${N('lotTot')}</span><b>${fmtNum(lot)} ${esc(unitText('PCS'))}</b></div></div>` : '';
  const curStage = B[B.length - 1].stage, cur = B.filter((x) => x.stage === curStage && x.uom === 'PCS'), stillAll = r3(B.filter((x) => x.uom === 'PCS').reduce((a, x) => a + x.o, 0));
  const back = r3(cur.reduce((a, x) => a + x.b, 0)), given = r3(cur.reduce((a, x) => a + x.g, 0)), notYet = lot ? r3(Math.max(0, lot - given)) : 0;
  return `<div class="cn" data-cn="design"><div class="cn-l"><span>${N('lotTot')}</span><b>${lot ? fmtNum(lot) : '—'} ${esc(unitText('PCS'))}</b></div>
    ${tilesHtml(`${N('recBack')} · ${stageName(curStage)}`, back, N('stillK'), stillAll)}
    ${notYet ? `<small class="muted">${N('notGiven')} · ${esc(stageName(curStage))}: <b>${fmtNum(notYet)}</b></small>` : ''}
    ${B.map((x) => `<div class="cn-b"><div class="cn-bh"><b>${esc(stageName(x.stage))} · ${esc(fmtName(x.k))}</b><span class="${x.o ? 'a' : 'g'}">${x.o ? `${fmtNum(x.o)} ${N('stillOutN')}` : `✓ ${N('done')}`}</span></div>${gbsTable(x)}</div>`).join('')}</div>`;
}
/** stage totals of a lot { stage: { g, b, o } } — the stage chip uses these (all colours, all karigars), so it reconciles with the table; Done only at o = 0 */
export const stageTotals = (b) => { const o = {}; gbsBlocks(b).forEach((x) => { const t = (o[x.stage] = o[x.stage] || { g: 0, b: 0, o: 0 }); t.g = r3(t.g + x.g); t.b = r3(t.b + x.b); t.o = r3(t.o + x.o); }); return o; };
export const stageOut = (b) => { const t = stageTotals(b), o = {}; Object.keys(t).forEach((k) => { o[k] = t[k].o; }); return o; };
/** D (Ankit 2 Dec 19:49): one karigar, one stage, across all his lots — a karigar who works at several stages gets one block per stage, never mixed */
export function karigarStageHtml(list, karigar, stage) {
  const t = { g: 0, b: 0, o: 0 }; let uom = 'PCS';
  list.forEach((b) => gbsBlocks(b, karigar).filter((x) => x.stage === stage).forEach((x) => { t.g = r3(t.g + x.g); t.b = r3(t.b + x.b); t.o = r3(t.o + x.o); uom = x.uom; }));
  return `<div class="cn-sh" data-cn-stage="${esc(stage)}"><b>${esc(stageName(stage))}</b><span>${N('given')} <b>${fmtNum(t.g)}</b> · ${N('back')} <b class="g">${fmtNum(t.b)}</b> · ${N('him')} <b class="a">${fmtNum(t.o)}</b> ${esc(unitText(uom))}</span></div>`;
}
/** Karigar card, one lot at one stage: lot total, Returned, Still with him, colour-wise */
export function karigarNumsHtml(b, karigar, stage) {
  const x = gbsBlocks(b, karigar).find((y) => y.stage === stage); if (!x) return '';
  const lot = (b.cols || []).reduce((a, c) => a + (Number(c.lot) || 0), 0);
  return `<div class="cn" data-cn="karigar"><div class="cn-l"><span>${N('lotTot')}</span><b>${lot ? fmtNum(lot) : '—'} ${esc(unitText('PCS'))}</b></div>
    ${tilesHtml(N('returned'), x.b, N('stillHim'), x.o, x.uom)}${gbsTable(x, true)}</div>`;
}
export const CN_CSS = `.cn{display:grid;gap:8px}.cn-l{display:flex;justify-content:space-between;align-items:baseline;font-size:13px}.cn-l span{color:var(--muted,#8c7f76)}.cn-l b{font-size:16px}
.cn-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cn-t{border-radius:10px;padding:8px 10px;min-width:0}.cn-t small{display:block;font-size:11px;font-weight:600;color:#6b625b}
.cn-t b{font-size:17px;font-weight:800}.cn-t.g{background:#e6efe9}.cn-t.g b{color:#1e5438}.cn-t.a{background:#fbeee0}.cn-t.a b{color:#a2651f}
.cn-b{border-top:1px solid var(--sand,#eadfd4);padding-top:8px;display:grid;gap:4px}.cn-bh{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-size:14px}
.cn-bh span{font-size:12px;font-weight:700;white-space:nowrap}.cn .a{color:#a2651f}.cn .g{color:#1e5438}.cn .m{color:var(--muted,#8c7f76)}
.cn-r{display:grid;grid-template-columns:minmax(0,1fr) 58px 58px 70px;gap:6px;font-size:13.5px;padding:4px 0;border-top:1px solid #f3ece3;font-variant-numeric:tabular-nums}
.cn-r.h{font-size:11px;color:var(--muted,#8c7f76);border-top:0;padding:2px 0}.cn-r.t{font-weight:800;border-top:2px solid var(--sand,#eadfd4)}.cn-n{text-align:right;white-space:nowrap}.cn-sh{display:grid;gap:2px;background:#F7F1E6;border-radius:10px;padding:8px 10px;margin-top:8px;font-size:13px}.cn-sh>b{font-size:15px}.cn-n.a,.cn-n.g{font-weight:600}`;
