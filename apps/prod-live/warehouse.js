// WAREHOUSE tab (Ankit 6 Dec 2026): the warehouse is the centre — goods are either in the warehouse or with a karigar.
// One tab, three parts:
//   Fabric        — lots whose first job has not been given yet (fabric lying with us, ready to give)
//   In house      — goods that came back from one job and are waiting for the next one (oldest first, red after 2 days)
//   With karigar  — who has what now, and where it goes next
// Nothing is saved here and no new number is invented: every figure comes from the same engine the Due list uses
// (unit.toIssue = ready to give at a stage; karigar balance = given − back). "Give to karigar" opens the normal Give slip.
import { esc } from '../../shared/core.js';
import { fmtNum, fmtDate } from '../../shared/format.js';
import { pick } from '../../shared/words.js';
import { jcShow } from './jobcard.js';
import { dueList } from './data.js';

export const LYING_DAYS = 2;   // Ankit 6 Dec: red after 2 days in house
const W = {
  en: { title: 'Warehouse', fab: 'Fabric', house: 'In house', out: 'With karigar', over: 'Over 2 days', ready: 'ready', lying: 'Lying', day: 'day', days: 'days', today: 'Today',
    back: 'came back from', next: 'Next', for_: 'For', then: 'Then', give: 'Give to karigar', none: 'Nothing here', pick: 'pick karigar', last: 'last time',
    late: 'late', onTime: 'On time', due: 'Due', given: 'Given', with: 'with', finish: 'Finished after this', lot: 'Lot', more: 'more', nLying: 'lots lying more than 2 days', nLate: 'lots are late with karigars', notStarted: 'not given yet', short: 'short', byK: 'By karigar', fabK: 'fabric', lotsW: 'lots', neverBack: 'not returned' },
  hi: { title: 'गोदाम', fab: 'कपड़ा', house: 'घर में', out: 'कारीगर के पास', over: '2 दिन से ज़्यादा', ready: 'तैयार', lying: 'पड़ा है', day: 'दिन', days: 'दिन', today: 'आज',
    back: 'से वापस आया', next: 'अगला काम', for_: 'किसके लिए', then: 'फिर', give: 'कारीगर को दें', none: 'कुछ नहीं', pick: 'कारीगर चुनें', last: 'पिछली बार',
    late: 'देर', onTime: 'समय पर', due: 'वापसी', given: 'दिया', with: 'के पास', finish: 'इसके बाद तैयार', lot: 'लॉट', more: 'और', nLying: 'लॉट 2 दिन से ज़्यादा पड़े हैं', nLate: 'लॉट कारीगरों के पास देर से हैं', notStarted: 'अभी दिया नहीं', short: 'कम', byK: 'कारीगर के हिसाब से', fabK: 'कपड़ा', lotsW: 'लॉट', neverBack: 'वापस नहीं आया' },
  bn: { title: 'গুদাম', fab: 'কাপড়', house: 'ঘরে আছে', out: 'কারিগরের কাছে', over: '২ দিনের বেশি', ready: 'তৈরি', lying: 'পড়ে আছে', day: 'দিন', days: 'দিন', today: 'আজ',
    back: 'থেকে ফিরেছে', next: 'পরের কাজ', for_: 'কার জন্য', then: 'তারপর', give: 'কারিগরকে দিন', none: 'কিছু নেই', pick: 'কারিগর বাছুন', last: 'গতবার',
    late: 'দেরি', onTime: 'সময়মতো', due: 'ফেরত', given: 'দেওয়া', with: 'এর কাছে', finish: 'এর পরে তৈরি', lot: 'লট', more: 'আরও', nLying: 'টি লট ২ দিনের বেশি পড়ে আছে', nLate: 'টি লট কারিগরের কাছে দেরিতে', notStarted: 'এখনও দেওয়া হয়নি', short: 'কম', byK: 'কারিগর অনুযায়ী', fabK: 'কাপড়', lotsW: 'লট', neverBack: 'ফেরত আসেনি' },
};
export const WL = pick(W);
const L = WL;
const DONE = ['Completed', 'Force Closed', 'Cancelled'];
const daysBetween = (a, b) => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 86400000)) : 0);
const up = (s) => String(s || '').trim().toUpperCase();

/** { fab:[], house:[], out:[], counts:{fab,house,out,over,late} } — pure, from the engine result of every open lot */
export function whData(bundles, today) {
  const fab = [], house = [], lastK = {};   // lastK[design|stage] = the karigar who did this job for this design last (the suggestion)
  (bundles || []).forEach((b) => (b.moves || []).forEach((m) => { if (m.type !== 'I' || !m.k || !(m.qty > 0)) return;
    const key = up(b.job.design) + '|' + m.stage, cur = lastK[key]; if (!cur || (m.date || '') >= cur.date) lastK[key] = { k: m.k, date: m.date || '' }; }));
  const sugg = (design, stage) => (lastK[up(design) + '|' + stage] || {}).k || '';
  const nextOf = {};   // job|cid|lid|stage → the stage after it on the same route
  (bundles || []).forEach((b) => {
    if (!b.res || DONE.includes(b.res.status)) return;
    const U = b.res.units || {}, colName = {}, line = {}, chains = {};
    b.cols.forEach((c) => { colName[c.id] = c.name; }); b.lines.forEach((l) => { line[l.id] = l; });
    (b.res.order || []).forEach((key) => { const u = U[key]; if (!u) return; (chains[u.cid + '|' + (u.lid || '')] = chains[u.cid + '|' + (u.lid || '')] || []).push(u); });
    Object.values(chains).forEach((ch) => ch.forEach((u, i) => {
      nextOf[b.job.no + '|' + u.cid + '|' + (u.lid || '') + '|' + u.stage] = ch[i + 1] ? ch[i + 1].stage : '';
      if (u.closed || u.used || !(u.toIssue > 0)) return;
      const l = u.lid ? line[u.lid] || {} : {}, base = { job: b.job.no, design: b.job.design, colour: colName[u.cid] || '', part: l.part || '', fabric: l.fabric || '', qty: u.toIssue,
        uom: u.lid ? u.uom || 'PCS' : 'PCS', stage: u.stage, karigar: sugg(b.job.design, u.stage), cid: u.cid, lid: u.lid || '' };
      const prev = ch[i - 1];
      if (!prev && u.lid) { fab.push({ ...base, since: b.job.date || '', days: daysBetween(b.job.date, today) }); return; }   // first job of a part: the fabric is with us
      // came back from the job before: the last day it was received there, and from whom
      let since = '', from = '', fromStage = prev ? prev.stage : '';
      (b.moves || []).forEach((m) => { if (m.type !== 'R' || !(m.qty > 0)) return;
        const same = prev ? m.stage === prev.stage && m.cid === u.cid && (m.lid || '') === (u.lid || '') : m.cid === u.cid;
        if (same && (m.date || '') >= since) { since = m.date || ''; from = m.k || ''; if (!prev) fromStage = m.stage; } });
      // audit #12: a lot where nothing has come back yet is not "in house ready for stitching" — its fabric rows already show it;
      // when it does belong here (fabric goes straight to this job) it is counted from the lot's date, not shown as "Today"
      if (!prev && !u.lid && !since) { if (b.lines.some((l) => l.cid === u.cid && (l.route || []).length && l.route[0] !== u.stage)) return; since = b.job.date || ''; }
      house.push({ ...base, from, fromStage, since, days: daysBetween(since, today) });
    }));
  });
  // per karigar (6 Dec): what he holds now — pieces and fabric (metres) — how many lots are late, and what never came back on
  // work that is already closed (given − returned on a closed part = the short receipt)
  const byK = {}, kOf = (k) => (byK[up(k)] = byK[up(k)] || { name: k, pcs: 0, mtr: 0, lots: 0, late: 0, shortPcs: 0, shortMtr: 0 });   // audit #12: "Ajijul" and "AJIJUL" are one karigar
  const isM = (u) => /^(mtr|m|meter|metre)s?$/i.test(String(u || ''));
  (bundles || []).forEach((b) => { const U = (b.res && b.res.units) || {};
    Object.keys(U).forEach((key) => { const u = U[key]; if (!u.closed || u.used) return;
      Object.keys(u.K || {}).forEach((k) => { const gap = Math.round(((u.K[k].I || 0) - (u.K[k].R || 0)) * 1000) / 1000; if (!(gap > 0)) return;
        const o = kOf(k); if (isM(u.lid ? u.uom : 'PCS')) o.shortMtr += gap; else o.shortPcs += gap; }); }); });
  const out = dueList(bundles, today).map((r) => { const nx = nextOf[r.job + '|' + r.cid + '|' + (r.lid || '') + '|' + r.stage] || '';
    return { ...r, next: nx, nextK: nx ? sugg(r.design, nx) : '' }; });
  fab.sort((a, c) => c.days - a.days || a.design.localeCompare(c.design)); house.sort((a, c) => c.days - a.days || a.design.localeCompare(c.design));
  out.sort((a, c) => (c.late ? 1 : 0) - (a.late ? 1 : 0) || c.days - a.days);
  out.forEach((r) => { const o = kOf(r.karigar); if (isM(r.uom)) o.mtr += r.pending; else o.pcs += r.pending; o.lots++; if (r.late) o.late++; });
  const karigars = Object.values(byK).filter((o) => o.pcs || o.mtr || o.shortPcs || o.shortMtr).sort((a, c) => c.late - a.late || c.pcs - a.pcs || a.name.localeCompare(c.name));
  return { fab, house, out, karigars, counts: { fab: fab.length, house: house.length, out: out.length, over: house.filter((x) => x.days > LYING_DAYS).length, late: out.filter((x) => x.late).length } };
}

const qtyTxt = (q, uom) => `${fmtNum(q)} ${esc(String(uom || 'PCS').toLowerCase() === 'pcs' ? 'pcs' : String(uom).toLowerCase() === 'mtr' ? 'm' : String(uom).toLowerCase())}`;
const lyingPill = (x) => (x.days > LYING_DAYS ? `<span class="wh-pill red">${esc(L('lying'))} ${x.days} ${esc(L('days'))}</span>` : x.days >= 1 ? `<span class="wh-pill gold">${esc(L('lying'))} ${x.days} ${esc(x.days === 1 ? L('day') : L('days'))}</span>` : `<span class="wh-pill grn">${esc(L('today'))}</span>`);
const ph = (photoOf, x) => { const u = photoOf ? photoOf(x.design, x.colour) : ''; return `<div class="wh-ph">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<span>${esc(String(x.design || '').slice(0, 8))}</span>`}</div>`; };
const giveBtn = (x) => `<button class="btn-main wh-give" data-whgive data-st="${esc(x.stage)}" data-k="${esc(x.karigar || '')}" data-d="${esc(x.design)}">${esc(L('give'))}</button>`;
const SHOW = 60;

/** o = { part:'fab'|'house'|'out', photoOf(design, colour), stageName(stage), canGive } */
export function whHtml(w0, o) {
  const old = o.old || { fab: [], house: [] }, OLw = o.OL || ((k) => k);
  const w = { fab: [...old.fab, ...w0.fab], house: [...old.house, ...w0.house], out: w0.out, karigars: w0.karigars || [], counts: { ...w0.counts, fab: w0.counts.fab + old.fab.length, house: w0.counts.house + old.house.length } };
  const part = o.part || 'house', sn = o.stageName || ((s) => s), c = w.counts;
  const tag = (x) => (x.old ? `<span class="wh-tag">${esc(OLw(x.po ? 'poTag' : 'tag'))}</span>` : '');
  const oldBtns = (x) => (x.old && !x.po && o.canOld ? `<button class="wh-given" data-osgiven="${esc(x.id)}">${esc(OLw('given'))}</button>` : '');
  const addOld = o.canOld && part !== 'out' ? `<button class="wh-old" data-osadd>+ ${esc(OLw('add'))}</button>` : '';
  const seg = [['fab', L('fab'), c.fab], ['house', L('house'), c.house], ['out', L('out'), c.out]];
  // the new job-card number (JC/design/lot) when it is known, same as the Jobs / Designs lists; falls back to "Lot <old no.>"
  const lotLbl = (x) => { const jn = jcShow(x.job, x.design); return jn && jn !== x.job ? esc(jn) : `${esc(L('lot'))} ${esc(x.job)}`; };   /* 27 Dec: the daily name 4078/2 */
  const title = (x) => `<b>${esc(x.design)}${x.colour ? ` · ${esc(x.colour)}` : ''}${tag(x)}</b><small>${x.old ? `${esc(x.job)}${x.by ? ` · ${esc(OLw('by'))} ${esc(x.by)}` : ''}` : lotLbl(x)}${x.part ? ` · ${esc(x.part)}` : ''}</small>`;
  const nextLine = (lab, stage, k) => `<div class="wh-next"><i>➜</i><span>${esc(lab)}: <b>${esc(stage ? sn(stage) : L('finish'))}</b>${stage ? ` · ${k ? esc(k) : `<u>${esc(L('pick'))}</u>`}` : ''}</span></div>`;
  const cards = part === 'fab' ? w.fab.slice(0, SHOW).map((x) => `<article class="wh-card" data-whrow="fab"${x.po ? ' data-whpo' : ''}><div class="wh-row">${ph(o.photoOf, x)}<div class="wh-t">${title(x)}
      ${x.fabric ? `<small>${esc(x.fabric)}</small>` : ''}<span class="wh-pill ${x.days > 7 ? 'red' : 'grn'}">${qtyTxt(x.qty, x.uom)} ${esc(L('ready'))}${x.days > 7 ? ` · ${x.days} ${esc(L('days'))}` : ''}</span></div></div>
      ${x.old ? '' : nextLine(L('for_'), x.stage, x.karigar)}${o.canGive && (!x.old || x.kind !== 'Fabric') ? giveBtn(x) : ''}${oldBtns(x)}</article>`)
    : part === 'house' ? w.house.slice(0, SHOW).map((x) => `<article class="wh-card" data-whrow="house"><div class="wh-row">${ph(o.photoOf, x)}<div class="wh-t">${title(x)}
      <small>${qtyTxt(x.qty, x.uom)}${x.from ? ` · ${esc(L('back'))} ${esc(x.from)}${x.fromStage ? ` (${esc(sn(x.fromStage))})` : ''}` : x.old && x.fromStage ? ` · ${esc(sn(x.fromStage))} ✓` : ''}</small>${x.old ? '' : lyingPill(x)}</div></div>
      ${x.old && !x.stage ? `<div class="wh-next"><i>✓</i><span><b>${esc(OLw('ready'))}</b></span></div>` : nextLine(L('next'), x.stage, x.karigar)}${o.canGive && x.stage ? giveBtn(x) : ''}${oldBtns(x)}</article>`)
    : w.out.slice(0, SHOW).map((x) => `<article class="wh-card" data-whrow="out"><div class="wh-row">${ph(o.photoOf, x)}<div class="wh-t">${title(x)}
      <small>${qtyTxt(x.pending, x.uom)} · ${esc(L('with'))} <b>${esc(x.karigar)}</b> (${esc(sn(x.stage))})</small>
      <small>${x.since ? `${esc(L('given'))} ${esc(fmtDate(x.since))}` : ''}${x.dueBack ? ` · ${esc(L('due'))} ${esc(fmtDate(x.dueBack))}` : ''}</small>
      <span class="wh-pill ${x.late ? 'red' : 'grn'}">${x.late ? `${x.days} ${esc(L('days'))} · ${esc(L('late'))}` : esc(L('onTime'))}</span></div></div>
      ${nextLine(L('then'), x.next, x.nextK)}</article>`);
  const list = part === 'fab' ? w.fab : part === 'house' ? w.house : w.out;
  const warn = part === 'house' && c.over ? `<div class="wh-warn">${c.over} ${esc(L('nLying'))}</div>` : part === 'out' && c.late ? `<div class="wh-warn">${c.late} ${esc(L('nLate'))}</div>` : '';
  return `<div class="wh" data-wh><div class="wh-cnt"><div><b>${c.fab}</b>${esc(L('fab'))}</div><div${c.over ? ' class="r"' : ''}><b>${c.house}</b>${esc(L('house'))}${c.over ? `<em>${c.over} · ${esc(L('over'))}</em>` : ''}</div><div${c.late ? ' class="r"' : ''}><b>${c.out}</b>${esc(L('out'))}</div></div>
    <div class="wh-seg">${seg.map(([k, n]) => `<button data-whpart="${k}" class="${part === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>${warn}${addOld}${part === 'out' && w.karigars.length ? `<details class="wh-k" data-whk${o.kOpen ? ' open' : ''}><summary>${esc(L('byK'))} · ${w.karigars.length}</summary>${w.karigars.map((k) => `<div class="wh-kr"><b>${esc(k.name)}</b><span>${k.pcs ? `${fmtNum(k.pcs)} pcs` : ''}${k.pcs && k.mtr ? ' · ' : ''}${k.mtr ? `${fmtNum(k.mtr)} m ${esc(L('fabK'))}` : ''}${k.lots ? ` · ${k.lots} ${esc(L('lotsW'))}` : ''}</span>${k.late ? `<i class="red">${k.late} ${esc(L('late'))}</i>` : ''}${k.shortPcs || k.shortMtr ? `<i class="gold">${esc(L('neverBack'))}: ${k.shortPcs ? `${fmtNum(k.shortPcs)} pcs` : ''}${k.shortPcs && k.shortMtr ? ' · ' : ''}${k.shortMtr ? `${fmtNum(k.shortMtr)} m` : ''}</i>` : ''}</div>`).join('')}</details>` : ''}
    ${cards.length ? cards.join('') : `<div class="wh-none">${esc(L('none'))}</div>`}${list.length > SHOW ? `<div class="wh-none">+ ${list.length - SHOW} ${esc(L('more'))}</div>` : ''}</div>`;
}

export const WH_CSS = `.wh{display:grid;gap:10px}.wh-cnt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.wh-cnt div{background:var(--card);border:1px solid var(--sand);border-radius:14px;padding:9px 4px;text-align:center;font-size:12px;color:var(--mute)}.wh-cnt b{display:block;font-size:21px;color:var(--ink)}.wh-cnt em{display:block;font-style:normal;font-size:11px;font-weight:600}.wh-cnt .r{background:var(--tint);border-color:var(--red-soft);color:var(--red)}.wh-cnt .r b{color:var(--red)}
.wh-seg{display:flex;gap:6px;background:var(--card);border:1px solid var(--edge-soft);border-radius:16px;padding:4px}.wh-seg button{flex:1;min-height:44px;border-radius:12px;font-weight:600;font-size:14.5px;color:var(--ink-2);background:none}.wh-seg button.on{background:var(--maroon);color:var(--on-brand)}
.wh-warn{padding:11px 14px;border-radius:14px;background:var(--tint);color:var(--red);font-weight:600;font-size:14px}
.wh-card{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;box-shadow:0 2px 10px rgba(70,30,25,.05);display:grid;gap:12px}.wh-row{display:flex;gap:12px;min-width:0}
.wh-ph{width:72px;height:92px;border-radius:12px;flex:none;overflow:hidden;background:linear-gradient(160deg,var(--gold-tint),var(--edge));display:grid;place-items:center}.wh-ph img{width:100%;height:100%;object-fit:cover}.wh-ph span{color:var(--maroon);font-size:11px;font-weight:600}
.wh-t{flex:1;min-width:0;display:grid;gap:2px;align-content:start}.wh-t b{font-size:16px;overflow-wrap:anywhere}.wh-t small{color:var(--mute);font-size:13px;overflow-wrap:anywhere}.wh-t small b{font-size:13px;color:var(--ink)}
.wh-pill{justify-self:start;display:inline-block;padding:4px 10px;border-radius:99px;font-size:12.5px;font-weight:600;margin-top:5px}.wh-pill.red{background:var(--tint);color:var(--red)}.wh-pill.gold{background:var(--gold-soft);color:var(--gold-ink)}.wh-pill.grn{background:var(--green-soft);color:var(--green)}
.wh-next{padding:11px 12px;border-radius:13px;background:var(--ivory);display:flex;align-items:center;gap:10px;font-size:14px}.wh-next i{font-style:normal;font-size:18px;color:var(--gold)}.wh-next b{font-size:15px}.wh-next u{text-decoration:none;color:var(--maroon);font-weight:600}
.wh-give{min-height:46px;border-radius:14px;font-size:15px;font-weight:600;width:100%}.wh-none{padding:18px;text-align:center;color:var(--mute);border:1px dashed var(--edge);border-radius:14px}
.wh-k{background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:4px 14px}.wh-k summary{min-height:48px;display:flex;align-items:center;font-weight:700;cursor:pointer;list-style:none}.wh-k summary::after{content:'▾';margin-left:auto;color:var(--mute)}.wh-k[open] summary::after{content:'▴'}
.wh-kr{display:grid;gap:3px;padding:10px 0;border-top:1px solid var(--gold-tint)}.wh-kr b{font-size:15px}.wh-kr span{font-size:13.5px;color:var(--mute)}.wh-kr i{font-style:normal;justify-self:start;padding:3px 9px;border-radius:99px;font-size:12.5px;font-weight:600}.wh-kr i.red{background:var(--tint);color:var(--red)}.wh-kr i.gold{background:var(--gold-soft);color:var(--gold-ink)}
@media (min-width:900px){.wh{grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}.wh>.wh-cnt,.wh>.wh-seg,.wh>.wh-warn,.wh>.wh-k,.wh>.wh-old{grid-column:1/-1}}`;
