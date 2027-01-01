// Production — Home (Ankit 1 Dec: "a Production HOME screen so he has more clarity and a better view").
// 28 Dec 2026 (Ankit "build" on the mock): one dark band that says what needs him today, then Do next (ready actions with their number
// and reason), the stages in order (busiest one dark), Late by karigar and Today so far. Same numbers, same data-hg doors as before.
// One job per block, numbers only from the data already on the phone (no new saves):
// 1 Today (given / received today, QC waiting, rework out) · 2 Late (late lots, most late karigars) · 3 In hand (pcs / mtr with karigars)
// 4 Stages (lots and pieces at each stage, a bar each) · 5 Needs action (corrections, quality holds, lots with no receive-by date).
// Every number is a button that opens its list (data-hg = the screen to open). The main button (Give / Receive) is the page's own.
import { noEntryN, noEntryHome } from './no_entry.js';
import { pick } from '../../shared/words.js';
import { fmtNum, fmtQty, fmtName, plural } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { stageName } from './stage_words.js';

const W = {
  en: { today: 'Today', given: 'Given today', back: 'Received today', qcw: 'QC waiting', rwk: 'Rework out', late: 'Late', lateLots: 'Late lots', none: 'Nothing late.',
    most: 'Most late', inHand: 'With karigars', stages: 'Stages', lot1: 'lot', lots: 'lots', act: 'Needs action', corr: 'Corrections waiting', holds: 'Quality on hold',
    noDue: 'No receive-by date', allOk: 'Nothing waiting.', slips: 'slips', slip1: 'slip', waitFab: 'Not given yet',
    needs: 'Needs you today', lateN: '{n} lots are late.', late1: '{n} lot is late.', alone: '{k} alone has {n}.', noneToday: 'Nothing is late today.', mostIn: '{s} has the most work',
    dueList: 'Due list', doNext: 'Do next', chase: 'Chase {k}', chaseWhy: 'Late lots, the most of all.', holdWhy: 'Lots waiting for a pass or reject.', noDueWhy: 'Lots given out with no date.',
    corrWhy: 'Staff asked for a change.', qcwWhy: 'Lots received, not checked yet.', openList: 'Open list', openQ: 'Open Quality', open1: 'Open', byKar: 'Late by karigar',
    todaySo: 'Today so far', where: 'Where the work is', most2: 'most work here' },
  hi: { today: 'आज', given: 'आज दिया', back: 'आज प्राप्त', qcw: 'QC बाकी', rwk: 'रीवर्क बाहर', late: 'देर', lateLots: 'देर वाले लॉट', none: 'कुछ देर नहीं।',
    most: 'सबसे ज़्यादा देर', inHand: 'कारीगरों के पास', stages: 'स्टेज', lot1: 'लॉट', lots: 'लॉट', act: 'काम बाकी', corr: 'सुधार बाकी', holds: 'क्वालिटी में रुका',
    noDue: 'वापसी की तारीख नहीं', allOk: 'कुछ बाकी नहीं।', slips: 'स्लिप', slip1: 'स्लिप', waitFab: 'अभी नहीं दिया',
    needs: 'आज आपका ध्यान चाहिए', lateN: '{n} लॉट देर से हैं।', late1: '{n} लॉट देर से है।', alone: 'अकेले {k} के पास {n}।', noneToday: 'आज कुछ देर नहीं।', mostIn: 'सबसे ज़्यादा काम {s} में',
    dueList: 'ड्यू लिस्ट', doNext: 'अब यह करें', chase: '{k} से पूछें', chaseWhy: 'देर वाले लॉट, सबसे ज़्यादा।', holdWhy: 'पास या रिजेक्ट के इंतज़ार में लॉट।', noDueWhy: 'बिना तारीख दिए गए लॉट।',
    corrWhy: 'स्टाफ ने बदलाव माँगा है।', qcwWhy: 'मिले लॉट, जाँच बाकी।', openList: 'सूची खोलें', openQ: 'क्वालिटी खोलें', open1: 'खोलें', byKar: 'कारीगर के हिसाब से देर',
    todaySo: 'आज अब तक', where: 'काम कहाँ है', most2: 'सबसे ज़्यादा काम' },
  bn: { today: 'আজ', given: 'আজ দেওয়া', back: 'আজ গ্রহণ', qcw: 'QC বাকি', rwk: 'রিওয়ার্ক বাইরে', late: 'দেরি', lateLots: 'দেরির লট', none: 'কিছু দেরি নেই।',
    most: 'সবচেয়ে দেরি', inHand: 'কারিগরদের কাছে', stages: 'স্টেজ', lot1: 'লট', lots: 'লট', act: 'কাজ বাকি', corr: 'সংশোধন বাকি', holds: 'কোয়ালিটিতে আটকে',
    noDue: 'ফেরতের তারিখ নেই', allOk: 'কিছু বাকি নেই।', slips: 'স্লিপ', slip1: 'স্লিপ', waitFab: 'এখনও দেওয়া হয়নি',
    needs: 'আজ আপনার নজর দরকার', lateN: '{n}টি লট দেরিতে।', late1: '{n}টি লট দেরিতে।', alone: 'শুধু {k}-এর কাছে {n}টি।', noneToday: 'আজ কিছু দেরি নেই।', mostIn: 'সবচেয়ে বেশি কাজ {s}-এ',
    dueList: 'ডিউ লিস্ট', doNext: 'এখন এটা করুন', chase: '{k}-কে তাগাদা দিন', chaseWhy: 'দেরির লট, সবচেয়ে বেশি।', holdWhy: 'পাস বা রিজেক্টের অপেক্ষায় লট।', noDueWhy: 'তারিখ ছাড়া দেওয়া লট।',
    corrWhy: 'স্টাফ পরিবর্তন চেয়েছে।', qcwWhy: 'পাওয়া লট, চেক বাকি।', openList: 'তালিকা খুলুন', openQ: 'কোয়ালিটি খুলুন', open1: 'খুলুন', byKar: 'কারিগর অনুযায়ী দেরি',
    todaySo: 'আজ এখন পর্যন্ত', where: 'কাজ কোথায়', most2: 'সবচেয়ে বেশি কাজ' },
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

const say = (k, o) => Object.keys(o).reduce((t, x) => t.split('{' + x + '}').join(o[x]), L(k));
const card = (go, hk, tone, n, title, why, btn) => `<button class="ph-dc ${tone}" data-hg="${esc(go)}"${hk ? ` data-hk="${esc(hk)}"` : ''}><b>${esc(fmtNum(n))}</b><strong>${esc(title)}</strong><span>${esc(why)}</span><em>${esc(btn)}</em></button>`;

/** the Home page body. canMgr = Manager and above (Today's slips, corrections) */
export function homeHtml(h, canMgr) {
  const top = h.top[0], busy = h.stages.slice().sort((a, b) => b.lots - a.lots)[0], maxK = Math.max(1, ...h.top.map((t) => t.n));
  const line = !h.lateN ? L('noneToday') : say(h.lateN === 1 ? 'late1' : 'lateN', { n: fmtNum(h.lateN) }) + (top && h.top.length > 1 ? ' ' + say('alone', { k: fmtName(top.k), n: fmtNum(top.n) }) : '');
  const sub = [`${L('inHand')}: ${qtys(h.hand)}`, busy && h.stages.length > 1 ? say('mostIn', { s: stageName(busy.stage) }) : ''].filter(Boolean).join(' · ');
  const todo = [
    canMgr && noEntryN() ? card('fab', '', 'amber', noEntryN(), noEntryHome().title, noEntryHome().why, L('open1')) : '',   // 1 Jan 2027: fabric given without an entry in Purchase
    top ? card('late', top.k, 'red', top.n, say('chase', { k: fmtName(top.k) }), L('chaseWhy'), L('openList')) : '',
    h.holds ? card('qc', '', 'amber', h.holds, L('holds'), L('holdWhy'), L('openQ')) : '',
    h.qcw ? card('qcc', '', 'amber', h.qcw, L('qcw'), L('qcwWhy'), L('openQ')) : '',
    h.noDue ? card('due', '', 'amber', h.noDue, L('noDue'), L('noDueWhy'), L('openList')) : '',
    canMgr && h.corr ? card('qc', '', 'amber', h.corr, L('corr'), L('corrWhy'), L('open1')) : ''].filter(Boolean).slice(0, 4);
  const slipTxt = (q, n) => esc((n ? qtys(q) + ' · ' : '') + plural(n, L('slip1'), L('slips')));
  const tr = (go, label, value, tone = '') => `<button class="ph-tr ${tone}" data-hg="${esc(go)}"><span>${esc(label)}</span><b>${value}</b></button>`;
  return `<div class="ph-home">
    <section class="ph-hero"><div><small>${esc(L('needs'))}</small><h2>${esc(line)}</h2><p>${esc(sub)}</p></div>
      <div class="ph-hb"><button class="ph-hbtn" data-hg="due">${esc(L('dueList'))}</button>${h.lateN ? `<button class="ph-hbtn main" data-hg="late">${esc(L('lateLots'))}</button>` : ''}</div></section>
    <h2 class="ph-h3">${esc(L('doNext'))}</h2>
    ${todo.length ? `<div class="ph-do">${todo.join('')}</div>` : `<p class="muted">${esc(L('allOk'))}</p>`}
    <section class="ph-card"><h2>${esc(L('where'))}</h2><div class="ph-sgs">
      ${h.wait ? `<button class="ph-sg" data-hg="job"><span>${esc(L('waitFab'))}</span><b>${esc(plural(h.wait, L('lot1'), L('lots')))}</b></button>` : ''}
      ${h.stages.map((s, i) => `<button class="ph-sg${s === busy && h.stages.length > 1 ? ' on' : ''}" data-hg="due" data-hs="${esc(s.stage)}"><span>${i + 1} · ${esc(stageName(s.stage))}${s === busy && h.stages.length > 1 ? ' · ' + esc(L('most2')) : ''}</span><b>${esc(qtys(s.q))}</b><i>${esc(plural(s.lots, L('lot1'), L('lots')))}</i></button>`).join('')}
    </div></section>
    <div class="ph-two">
      <section class="ph-card"><h2>${esc(L('byKar'))}</h2>${h.top.length ? `<div class="ph-list">${h.top.map((t) => `<button class="ph-kr" data-hg="late" data-hk="${esc(t.k)}"><span class="ph-av">${esc(fmtName(t.k).slice(0, 1))}</span><span class="ph-kn">${esc(fmtName(t.k))}<span class="ph-bar"><span style="width:${Math.round((t.n / maxK) * 100)}%"></span></span></span><b>${esc(plural(t.n, L('lot1'), L('lots')))}</b></button>`).join('')}</div>` : `<p class="muted">${esc(L('none'))}</p>`}</section>
      <section class="ph-card"><h2>${esc(L('todaySo'))}</h2><div class="ph-list">
        ${tr(canMgr ? 'tdy' : 'due', L('given'), slipTxt(h.giv, h.nG))}
        ${tr(canMgr ? 'tdy' : 'due', L('back'), slipTxt(h.bak, h.nB))}
        ${tr('qcc', L('qcw'), h.qcw === null ? '…' : esc(plural(h.qcw || 0, L('lot1'), L('lots'))), h.qcw ? 'amber' : '')}
        ${tr('qcc', L('rwk'), esc(fmtQty(h.rwk, 'PCS')), h.rwk ? 'amber' : '')}</div></section>
    </div>
  </div>`;
}

/** Home look (28 Dec 2026 mock: ivory page, white cards with a thin line, one dark maroon band; red = late, amber = hold / due) */
export const HOME_CSS = `
.ph-home{display:grid;gap:14px}
.ph-hero{background:var(--maroon-deep);border-radius:18px;padding:22px;color:var(--on-brand);display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}
.ph-hero>div:first-child{flex:1 1 280px;min-width:0}
.ph-hero small{color:#A9B2AD;font-weight:600;font-size:13px;display:block;margin-bottom:8px}
.ph-hero h2{margin:0;font-size:24px;line-height:1.25;font-weight:600;color:var(--on-brand)}
.ph-hero p{margin:8px 0 0;font-size:14px;line-height:1.5;color:var(--edge)}
.ph-hb{display:flex;flex-wrap:wrap;gap:8px}
.ph-hbtn{min-height:48px;padding:0 20px;border-radius:999px;border:1px solid var(--faint);background:transparent;color:var(--on-brand);font:inherit;font-weight:600;cursor:pointer}
.ph-hbtn.main{background:var(--card);color:var(--maroon-deep);border-color:var(--card)}
.ph-h3{font-size:15px;font-weight:600;margin:4px 0 -4px;color:var(--ink)}
.ph-do{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.ph-dc{display:flex;flex-direction:column;gap:4px;text-align:left;background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:16px;font:inherit;color:inherit;cursor:pointer}
.ph-home .ph-dc,.ph-home .ph-dc.red,.ph-home .ph-dc.amber{background:var(--card)}
.ph-dc b{font-size:26px;font-weight:600;line-height:1.1}.ph-dc.red b{color:var(--red)}.ph-dc.amber b{color:var(--gold-ink)}
.ph-dc strong{font-size:15px;font-weight:600}.ph-dc span{font-size:13px;color:var(--ink-2);flex:1}
.ph-dc em{font-style:normal;margin-top:8px;min-height:40px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:999px;border:1px solid #F3EADB;color:var(--maroon);font-weight:600;font-size:14px}
.ph-dc:first-child em{background:var(--maroon);border-color:var(--maroon);color:var(--on-brand)}
.ph-card{background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:18px;display:grid;gap:10px;align-content:start}
.ph-card h2{font-size:15px;font-weight:600;margin:0;color:var(--ink)}
.ph-sgs{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.ph-sg{text-align:left;background:var(--ivory);border:0;border-radius:12px;padding:14px;font:inherit;color:inherit;cursor:pointer;display:grid;gap:4px;align-content:start}
.ph-sg span{font-size:13px;font-weight:600;color:var(--ink-2)}.ph-sg b{font-size:17px;font-weight:600;overflow-wrap:anywhere}.ph-sg i{font-style:normal;font-size:13px;color:var(--ink-2)}
.ph-sg.on{background:var(--maroon-deep);color:var(--on-brand)}.ph-sg.on span{color:#A9B2AD}.ph-sg.on i{color:var(--edge)}
.ph-two{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.ph-list{display:grid}
.ph-kr{display:grid;grid-template-columns:36px 1fr auto;gap:12px;align-items:center;background:none;border:0;border-bottom:1px solid var(--gold-tint);padding:10px 0;min-height:56px;font:inherit;color:inherit;cursor:pointer;text-align:left}
.ph-kr,.ph-tr{border-radius:0}.ph-kr:last-child,.ph-tr:last-child{border-bottom:0}
.ph-av{width:36px;height:36px;border-radius:99px;background:var(--tint);color:var(--maroon);font-weight:600;display:flex;align-items:center;justify-content:center}
.ph-kn{font-weight:600;display:grid;gap:6px;min-width:0}.ph-bar{display:block;height:5px;border-radius:99px;background:var(--gold-tint)}.ph-bar span{display:block;height:5px;border-radius:99px;background:var(--red)}
.ph-kr b{color:var(--red);font-weight:600;white-space:nowrap}
.ph-tr{display:flex;justify-content:space-between;gap:10px;align-items:center;background:none;border:0;border-bottom:1px solid var(--gold-tint);padding:8px 0;min-height:48px;font:inherit;color:var(--ink-2);cursor:pointer;text-align:left}
.ph-tr b{color:var(--ink);font-weight:600;text-align:right}.ph-tr.amber b{color:var(--gold-ink)}
`;
