// Production — Home (Ankit 1 Dec: "a Production HOME screen so he has more clarity and a better view").
// One job per block, numbers only from the data already on the phone (no new saves):
// 1 Today (given / received today, QC waiting, rework out) · 2 Late (late lots, most late karigars) · 3 In hand (pcs / mtr with karigars)
// 4 Stages (lots and pieces at each stage, a bar each) · 5 Needs action (corrections, quality holds, lots with no receive-by date).
// Every number is a button that opens its list (data-hg = the screen to open). The main button (Give / Receive) is the page's own.
import { pick } from '../../shared/words.js';
import { fmtNum, fmtQty, fmtName, plural } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { stageName } from './stage_words.js';

const W = {
  en: { today: 'Today', given: 'Given today', back: 'Received today', qcw: 'QC waiting', rwk: 'Rework out', late: 'Late', lateLots: 'Late lots', none: 'Nothing late.',
    most: 'Most late', inHand: 'With karigars', stages: 'Stages', lot1: 'lot', lots: 'lots', act: 'Needs action', corr: 'Corrections waiting', holds: 'Quality on hold',
    noDue: 'No receive-by date', allOk: 'Nothing waiting.', slips: 'slips', slip1: 'slip', waitFab: 'Not given yet' },
  hi: { today: 'आज', given: 'आज दिया', back: 'आज प्राप्त', qcw: 'QC बाकी', rwk: 'रीवर्क बाहर', late: 'देर', lateLots: 'देर वाले लॉट', none: 'कुछ देर नहीं।',
    most: 'सबसे ज़्यादा देर', inHand: 'कारीगरों के पास', stages: 'स्टेज', lot1: 'लॉट', lots: 'लॉट', act: 'काम बाकी', corr: 'सुधार बाकी', holds: 'क्वालिटी में रुका',
    noDue: 'वापसी की तारीख नहीं', allOk: 'कुछ बाकी नहीं।', slips: 'स्लिप', slip1: 'स्लिप', waitFab: 'अभी नहीं दिया' },
  bn: { today: 'আজ', given: 'আজ দেওয়া', back: 'আজ গ্রহণ', qcw: 'QC বাকি', rwk: 'রিওয়ার্ক বাইরে', late: 'দেরি', lateLots: 'দেরির লট', none: 'কিছু দেরি নেই।',
    most: 'সবচেয়ে দেরি', inHand: 'কারিগরদের কাছে', stages: 'স্টেজ', lot1: 'লট', lots: 'লট', act: 'কাজ বাকি', corr: 'সংশোধন বাকি', holds: 'কোয়ালিটিতে আটকে',
    noDue: 'ফেরতের তারিখ নেই', allOk: 'কিছু বাকি নেই।', slips: 'স্লিপ', slip1: 'স্লিপ', waitFab: 'এখনও দেওয়া হয়নি' },
};
const L = pick(W);
const uomOf = (u) => (/^(pcs|sets)$/i.test(String(u || 'PCS')) ? 'PCS' : String(u).toUpperCase());
const add = (o, u, q) => { const k = uomOf(u); o[k] = Math.round(((o[k] || 0) + (Number(q) || 0)) * 1000) / 1000; return o; };
const qtys = (o) => { const k = Object.keys(o || {}).filter((x) => o[x]); return k.length ? k.map((u) => fmtQty(o[u], u)).join(' · ') : '0'; };

/** everything Home shows, worked out once per data version. rows = dueList(bundles, today) */
export function homeData({ bundles, rows, d, today, qc, holds }) {
  const giv = {}, bak = {}, slipsG = new Set(), slipsB = new Set();
  bundles.forEach((b) => { const uom = {}; b.lines.forEach((l) => { uom[l.id] = l.uom; });
    b.moves.forEach((m) => { if (m.date !== today || !(m.qty > 0)) return;
      if (m.type === 'I') { add(giv, m.lid ? uom[m.lid] : 'PCS', m.qty); slipsG.add(m.doc); } else { add(bak, m.lid ? uom[m.lid] : 'PCS', m.qty); slipsB.add(m.doc); } }); });
  // rework still out: Quality "Rework" pieces not back yet (per karigar, at most what was sent back) + QC rework out
  let rwk = qc ? qc.reworkOut : 0;
  bundles.forEach((b) => Object.values(b.res.units).forEach((u) => Object.values(u.K || {}).forEach((x) => { if (x.W > 0 && x.P > 0) rwk += Math.min(x.W, x.P); })));
  const late = rows.filter((r) => r.late), lateLots = new Set(late.map((r) => r.job)), byK = {};
  late.forEach((r) => { (byK[r.karigar] = byK[r.karigar] || new Set()).add(r.job); });
  const top = Object.keys(byK).map((k) => ({ k, n: byK[k].size })).sort((a, b) => b.n - a.n || a.k.localeCompare(b.k)).slice(0, 5);
  const hand = {}; rows.forEach((r) => add(hand, r.uom, r.pending));
  // stages in the app's order: lots and pieces / metres with karigars now
  const order = (d.stages || []).slice().sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0)).map((s) => String(s.stage || '').toUpperCase());
  const st = {}; rows.forEach((r) => { const k = String(r.stage || '').toUpperCase(); const o = (st[k] = st[k] || { lots: new Set(), q: {} }); o.lots.add(r.job); add(o.q, r.uom, r.pending); });
  let wait = 0; bundles.forEach((b) => { if (['Completed', 'Force Closed', 'Cancelled'].includes(b.res.status)) return; if (!b.moves.some((m) => m.type === 'I' && m.qty > 0)) wait++; });
  const stages = order.filter((k) => st[k]).map((k) => ({ stage: k, lots: st[k].lots.size, q: st[k].q }))
    .concat(Object.keys(st).filter((k) => !order.includes(k)).map((k) => ({ stage: k, lots: st[k].lots.size, q: st[k].q })));
  const noDue = new Set(rows.filter((r) => !r.dueBack).map((r) => r.job)).size;
  return { giv, bak, nG: slipsG.size, nB: slipsB.size, qcw: qc ? qc.waiting : null, rwk, lateN: lateLots.size, top, hand, stages, wait,
    corr: ((d.reqs || []).filter((r) => (r.status || 'Pending') === 'Pending')).length, holds, noDue };
}

const big = (go, label, value, sub, tone = '') => `<button class="ph-n ${tone}" data-hg="${esc(go)}"><span>${esc(label)}</span><b>${value}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</button>`;

/** the Home page body. canMgr = Manager and above (Today's slips, corrections) */
export function homeHtml(h, canMgr) {
  const max = Math.max(1, ...h.stages.map((s) => s.lots));   // bar = lots at the stage (pieces and metres cannot share one bar)
  return `<div class="ph-home">
    <section class="ph-b"><h2>${esc(L('today'))}</h2><div class="ph-g">
      ${big(canMgr ? 'tdy' : 'due', L('given'), esc(qtys(h.giv)), plural(h.nG, L('slip1'), L('slips')))}
      ${big(canMgr ? 'tdy' : 'due', L('back'), esc(qtys(h.bak)), plural(h.nB, L('slip1'), L('slips')))}
      ${big('qcc', L('qcw'), h.qcw === null ? '…' : esc(fmtNum(h.qcw)), plural(h.qcw || 0, L('lot1'), L('lots')), h.qcw ? 'amber' : '')}
      ${big('qcc', L('rwk'), esc(fmtQty(h.rwk, 'PCS')), '', h.rwk ? 'amber' : '')}</div></section>
    <section class="ph-b"><h2>${esc(L('late'))}</h2>
      ${big('late', L('lateLots'), esc(fmtNum(h.lateN)), '', h.lateN ? 'red' : 'green')}
      ${h.top.length ? `<div class="ph-list"><small>${esc(L('most'))}</small>${h.top.map((t) => `<button class="ph-row" data-hg="late" data-hk="${esc(t.k)}"><span>${esc(fmtName(t.k))}</span><b>${esc(plural(t.n, L('lot1'), L('lots')))}</b></button>`).join('')}</div>` : `<p class="muted">${esc(L('none'))}</p>`}</section>
    <section class="ph-b"><h2>${esc(L('inHand'))}</h2>${big('due', L('inHand'), esc(qtys(h.hand)), '')}</section>
    <section class="ph-b ph-wide"><h2>${esc(L('stages'))}</h2><div class="ph-pipe">
      ${h.wait ? `<button class="ph-st" data-hg="job"><span>${esc(L('waitFab'))}</span><i style="width:0"></i><b>${esc(plural(h.wait, L('lot1'), L('lots')))}</b></button>` : ''}
      ${h.stages.map((s) => `<button class="ph-st" data-hg="due" data-hs="${esc(s.stage)}"><span>${esc(stageName(s.stage))}</span><i style="width:${Math.round((s.lots / max) * 100)}%"></i><b>${esc(plural(s.lots, L('lot1'), L('lots')))} · ${esc(qtys(s.q))}</b></button>`).join('')}
    </div></section>
    <section class="ph-b ph-wide"><h2>${esc(L('act'))}</h2>${h.corr || h.holds || h.noDue ? `<div class="ph-g">
      ${canMgr && h.corr ? big('qc', L('corr'), esc(fmtNum(h.corr)), '', 'amber') : ''}
      ${h.holds ? big('qc', L('holds'), esc(fmtNum(h.holds)), '', 'red') : ''}
      ${h.noDue ? big('due', L('noDue'), esc(fmtNum(h.noDue)), plural(h.noDue, L('lot1'), L('lots')), 'amber') : ''}</div>` : `<p class="muted">${esc(L('allOk'))}</p>`}</section>
  </div>`;
}

/** Home look (Ruh look spec: white cards, 12 px radius, maroon accents, one number + one unit) */
export const HOME_CSS = `
.ph-home{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.ph-b{background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(43,36,33,.08);padding:16px;display:grid;gap:10px;align-content:start}
.ph-b h2{font-size:15px;font-weight:600;margin:0;color:#6B1E32}
.ph-wide{grid-column:1/-1}
.ph-g{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
.ph-n{display:grid;gap:2px;text-align:left;background:#FAF6F0;border:1px solid #EDE6DD;border-radius:12px;padding:12px;min-height:84px;cursor:pointer;font:inherit;color:inherit}
.ph-n span{font-size:13px;color:#6F6863}.ph-n b{font-size:22px;font-weight:600;line-height:1.2;overflow-wrap:anywhere}.ph-n i{font-style:normal;font-size:12px;color:#6F6863}
.ph-n.red b{color:#A3302B}.ph-n.amber b{color:#9A6A14}.ph-n.green b{color:#2E7D32}
.ph-list{display:grid;gap:4px}.ph-row{display:flex;justify-content:space-between;gap:8px;background:none;border:0;border-bottom:1px solid #EDE6DD;padding:8px 2px;font:inherit;color:inherit;cursor:pointer;text-align:left}
.ph-row b{color:#A3302B;font-weight:600;white-space:nowrap}
.ph-pipe{display:grid;gap:6px}
.ph-st{display:grid;grid-template-columns:minmax(90px,30%) 1fr auto;align-items:center;gap:10px;background:none;border:0;padding:6px 0;font:inherit;color:inherit;cursor:pointer;text-align:left}
.ph-st i{display:block;height:10px;border-radius:6px;background:#6B1E32;opacity:.85;min-width:4px}
.ph-st b{font-weight:500;font-size:13px;white-space:nowrap}
@media (max-width:480px){.ph-st{grid-template-columns:1fr auto}.ph-st i{grid-column:1/-1;order:3}}
`;
