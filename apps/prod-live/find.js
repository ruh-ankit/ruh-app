// Production "Find" — one search for a design, a karigar or a fabric; opens the matching card.
// Design + karigar cards: Current / History / Analysis from the production engine (History/Analysis fill
// in as "made" + QC are recorded). Fabric card: Current / History / Analysis from PO receipts + gives;
// rate / vendor / value only for Admin + Super Admin (the server leaves them out otherwise).
// Self-contained: opens its own sheet on document.body, calls the read-only RPCs. No change to other screens.
import { esc } from '../../shared/core.js';
import { rpc } from '../../shared/auth.js';
import { fmtNum, fmtDay } from '../../shared/format.js';

const W = {
  en: { find: 'Find design, karigar or fabric', ph: 'Design, karigar, or fabric (name / code)…', type: 'Type a design, karigar or fabric.', none: 'Nothing matches', designs: 'Designs', karigars: 'Karigars', fabrics: 'Fabrics',
    design: 'Design', karigar: 'Karigar', fabric: 'Fabric', back: 'Back to search', current: 'Current', history: 'History', analysis: 'Analysis',
    openLots: 'Open lots', withK: 'With karigars', late: 'late', colours: 'Colours', lotsNow: 'Lots now', pcsOut: 'Pieces out', fabOut: 'Fabric with him', free: 'Free — nothing with him',
    closing: 'Closing stock — in store now', over: 'Given out is more than received on a PO — please check.',
    openPo: 'Open POs — still to receive', ordered: 'ordered', received: 'received', due: 'due', left: 'left', overdue: 'overdue', noOpenPo: 'No open POs.', noneOut: 'None out now.',
    recv: 'Received', gave: 'Closed lots — given → made', noRecv: 'No receipts.', noGave: 'No closed lots yet.', mgr: '(manager)',
    times: 'Times made', totalMade: 'Total made', pastLots: 'Past lots', noPast: 'Not recorded yet.',
    madeAll: 'Made all-time', avgLot: 'Avg lot size', avgDays: 'Avg days', onTime: 'On time', rejected: 'Rejected', rework: 'Rework', fabricUsed: 'Fabric used', bestColours: 'Best colours', madeBy: 'Made by',
    lotsDone: 'Lots done', speedRank: 'Speed rank', fabHandled: 'Fabric handled', bestAt: 'Best at', topDesigns: 'Top designs', recvTotal: 'Total received', usedTotal: 'Total used / out', delivery: 'Avg delivery', price: 'Price low · avg · high', vendors: 'Vendors', days: 'days', ifRec: '(if recorded)', pcs: 'pcs', mtr: 'mtr', loading: 'Loading…', noAccess: "You don't have access." },
  hi: { find: 'डिज़ाइन, कारीगर या कपड़ा खोजें', ph: 'डिज़ाइन, कारीगर या कपड़ा (नाम / कोड)…', type: 'डिज़ाइन, कारीगर या कपड़ा लिखें।', none: 'कुछ नहीं मिला', designs: 'डिज़ाइन', karigars: 'कारीगर', fabrics: 'कपड़ा',
    design: 'डिज़ाइन', karigar: 'कारीगर', fabric: 'कपड़ा', back: 'खोज पर वापस', current: 'अभी', history: 'इतिहास', analysis: 'विश्लेषण',
    openLots: 'खुले लॉट', withK: 'कारीगरों के पास', late: 'देर', colours: 'रंग', lotsNow: 'अभी के लॉट', pcsOut: 'पीस बाहर', fabOut: 'उसके पास कपड़ा', free: 'खाली — कुछ नहीं',
    closing: 'बचा स्टॉक — अभी स्टोर में', over: 'PO से ज़्यादा दिया गया है — शायद पुराने स्टॉक से या रसीद दर्ज नहीं। जाँचें।',
    openPo: 'खुले PO — आना बाकी', ordered: 'ऑर्डर', received: 'मिला', due: 'तारीख', left: 'बाकी', overdue: 'देर', noOpenPo: 'कोई खुला PO नहीं।', noneOut: 'अभी कुछ बाहर नहीं।',
    recv: 'मिला', gave: 'बंद लॉट — दिया → बना', noRecv: 'कोई रसीद नहीं।', noGave: 'अभी कोई बंद लॉट नहीं।', mgr: '(मैनेजर)',
    times: 'कितनी बार बना', totalMade: 'कुल बना', pastLots: 'पुराने लॉट', noPast: 'अभी दर्ज नहीं।',
    madeAll: 'अब तक बना', avgLot: 'औसत लॉट', avgDays: 'औसत दिन', onTime: 'समय पर', rejected: 'रिजेक्ट', rework: 'रीवर्क', fabricUsed: 'कपड़ा लगा', bestColours: 'सबसे ज़्यादा रंग', madeBy: 'किसने बनाया',
    lotsDone: 'पूरे लॉट', speedRank: 'रफ़्तार रैंक', fabHandled: 'कपड़ा संभाला', bestAt: 'सबसे अच्छा', topDesigns: 'टॉप डिज़ाइन', recvTotal: 'कुल मिला', usedTotal: 'कुल बाहर', delivery: 'औसत डिलीवरी', price: 'दाम कम · औसत · ज़्यादा', vendors: 'वेंडर', days: 'दिन', ifRec: '(अगर दर्ज हो)', pcs: 'पीस', mtr: 'मीटर', loading: 'लोड हो रहा…', noAccess: 'आपकी पहुँच नहीं है।' },
  bn: { find: 'ডিজাইন, কারিগর বা কাপড় খুঁজুন', ph: 'ডিজাইন, কারিগর বা কাপড় (নাম / কোড)…', type: 'ডিজাইন, কারিগর বা কাপড় লিখুন।', none: 'কিছু মেলেনি', designs: 'ডিজাইন', karigars: 'কারিগর', fabrics: 'কাপড়',
    design: 'ডিজাইন', karigar: 'কারিগর', fabric: 'কাপড়', back: 'খোঁজে ফিরুন', current: 'এখন', history: 'ইতিহাস', analysis: 'বিশ্লেষণ',
    openLots: 'খোলা লট', withK: 'কারিগরদের কাছে', late: 'দেরি', colours: 'রং', lotsNow: 'এখনকার লট', pcsOut: 'পিস বাইরে', fabOut: 'তার কাছে কাপড়', free: 'ফাঁকা — কিছু নেই',
    closing: 'বাকি স্টক — এখন স্টোরে', over: 'PO-র চেয়ে বেশি দেওয়া হয়েছে — সম্ভবত পুরনো স্টক বা রসিদ ঢোকেনি। যাচাই করুন।',
    openPo: 'খোলা PO — আসা বাকি', ordered: 'অর্ডার', received: 'এসেছে', due: 'তারিখ', left: 'বাকি', overdue: 'দেরি', noOpenPo: 'কোনো খোলা PO নেই।', noneOut: 'এখন কিছু বাইরে নেই।',
    recv: 'এসেছে', gave: 'বন্ধ লট — দেওয়া → তৈরি', noRecv: 'কোনো রসিদ নেই।', noGave: 'এখনো কোনো বন্ধ লট নেই।', mgr: '(ম্যানেজার)',
    times: 'কতবার তৈরি', totalMade: 'মোট তৈরি', pastLots: 'পুরনো লট', noPast: 'এখনো রেকর্ড নেই।',
    madeAll: 'এ পর্যন্ত তৈরি', avgLot: 'গড় লট', avgDays: 'গড় দিন', onTime: 'সময়ে', rejected: 'বাতিল', rework: 'রিওয়ার্ক', fabricUsed: 'কাপড় লেগেছে', bestColours: 'সেরা রং', madeBy: 'কে তৈরি করেছে',
    lotsDone: 'শেষ লট', speedRank: 'গতি র‍্যাঙ্ক', fabHandled: 'কাপড় সামলেছে', bestAt: 'সেরা', topDesigns: 'টপ ডিজাইন', recvTotal: 'মোট এসেছে', usedTotal: 'মোট বাইরে', delivery: 'গড় ডেলিভারি', price: 'দাম কম · গড় · বেশি', vendors: 'ভেন্ডর', days: 'দিন', ifRec: '(রেকর্ড থাকলে)', pcs: 'পিস', mtr: 'মিটার', loading: 'লোড হচ্ছে…', noAccess: 'আপনার অ্যাক্সেস নেই।' } };
const tx = (k, lg) => (W[lg] && W[lg][k]) || W.en[k] || k;
const num = (v) => (v == null || v === '' ? '—' : fmtNum(v));
const day = (s) => (s ? fmtDay(s) : '—');
const past = (s) => { if (!s) return false; const d = new Date(s); return !isNaN(d) && d < new Date(new Date().toDateString()); };

export const FIND_CSS = `.fnd-ov{position:fixed;inset:0;z-index:70;background:rgba(34,27,24,.4)}
.fnd-sh{position:fixed;left:0;right:0;bottom:0;z-index:71;background:var(--ivory,var(--ivory));border-radius:20px 20px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.22);max-height:88vh;display:flex;flex-direction:column;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}
@media(min-width:760px){.fnd-sh{left:50%;right:auto;bottom:auto;top:50%;transform:translate(-50%,-50%);width:560px;border-radius:18px;max-height:84vh}}
.fnd-top{display:flex;align-items:center;gap:10px;margin-bottom:10px}.fnd-top b{font:600 16px var(--sans)}
.fnd-x{margin-left:auto;width:36px;height:36px;min-height:36px;border-radius:50%;padding:0;background:var(--gold-soft);color:var(--maroon)}
.fnd-sb{position:relative}.fnd-sb svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mute);pointer-events:none}
.fnd-sb input{width:100%;min-height:48px;padding:0 14px 0 42px;border:1px solid var(--sand);border-radius:14px;background:var(--card);font-size:16px}
.fnd-res{margin-top:10px;overflow-y:auto;display:grid;gap:6px}
.fnd-h{font-size:12px;color:var(--gold);font-weight:600;margin:8px 6px 2px}
.fnd-row{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;border-radius:14px;background:var(--card);box-shadow:var(--shadow);border:0;width:100%;text-align:left;color:var(--ink);font:inherit;cursor:pointer}
.fnd-ic{width:38px;height:38px;flex:0 0 auto;border-radius:11px;display:grid;place-items:center;background:var(--gold-soft);color:var(--maroon)}
.fnd-ic.k{background:var(--maroon-soft)}.fnd-ic.f{background:var(--green-soft);color:var(--green)}
.fnd-nm{flex:1;min-width:0}.fnd-nm b{font-size:15px;display:block}.fnd-nm small{color:var(--mute);font-size:12px}
.fnd-tag{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--gold-soft);color:var(--maroon)}.fnd-tag.k{background:var(--maroon-soft)}.fnd-tag.f{background:var(--green-soft);color:var(--green)}
.fnd-card{background:var(--card);border-radius:14px;box-shadow:var(--shadow);overflow:hidden}
.fnd-ch{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--line)}
.fnd-cph{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--gold-soft);color:var(--maroon);flex:0 0 auto}
.fnd-cph.k{background:var(--maroon-soft)}.fnd-cph.f{background:var(--green-soft);color:var(--green)}
.fnd-cn b{font-size:17px;color:var(--maroon);display:block}.fnd-cn small{color:var(--mute);font-size:12px}
.fnd-tabs{display:flex;gap:4px;padding:8px 12px 0;border-bottom:1px solid var(--line)}
.fnd-tab{min-height:40px;padding:0 16px;border:0;background:none;color:var(--mute);font:600 14px var(--sans);cursor:pointer}
.fnd-tab.on{color:var(--maroon);box-shadow:inset 0 -2px 0 var(--maroon)}
.fnd-b{padding:10px 16px 16px}
.fnd-lbl{font-size:12px;color:var(--gold);font-weight:600;margin:12px 2px 2px}
.fnd-ln{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:14px}.fnd-ln:last-child{border-bottom:0}
.fnd-ln small{color:var(--mute);font-size:12px}.fnd-ln b{font-variant-numeric:tabular-nums;white-space:nowrap}
.fnd-big{display:flex;align-items:baseline;gap:8px;padding:8px 0 2px}.fnd-big b{font-size:24px;color:var(--maroon)}.fnd-big.d b{color:var(--red)}
.fnd-warn{background:var(--tint);color:var(--red);border-radius:10px;padding:8px 10px;font-size:12px;margin:6px 0}
.fnd-ch2{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.fnd-ch2 span{font-size:12px;padding:3px 10px;border-radius:999px;background:var(--gold-soft);color:var(--ink)}
.fnd-ow{font-size:11px;color:var(--mute);font-weight:400}
.fnd-none{color:var(--mute);padding:12px 2px;font-size:13px}
.fnd-back{margin-top:10px;background:none;border:0;color:var(--maroon);font-weight:600;min-height:40px;padding:0 6px;cursor:pointer}
.fnd-red{color:var(--red)}`;

const ic = { search: `<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/></svg>`,
  scissors: `<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a3 3 0 1 0 0-.01M6 21a3 3 0 1 0 0-.01M8.5 7.5L20 18M8.5 16.5L20 6"/></svg>`,
  user: `<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5"/></svg>`,
  box: `<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/></svg>` };

const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

export function resultsHtml(q, lists, lg) {
  const query = norm(q);
  if (!query) return `<div class="fnd-none">${esc(tx('type', lg))}</div>`;
  const ds = (lists.designs || []).filter((d) => norm(d).includes(query)).slice(0, 12);
  const ks = (lists.karigars || []).filter((k) => norm(k).includes(query)).slice(0, 12);
  const fs = (lists.fabrics || []).map((f) => (typeof f === 'string' ? { name: f, code: '' } : f))
    .filter((f) => norm(f.name).includes(query) || norm(f.code).includes(query)).slice(0, 12);
  let h = '';
  if (ds.length) h += `<div class="fnd-h">${esc(tx('designs', lg))}</div>` + ds.map((d) => `<button class="fnd-row" data-pick="design" data-key="${esc(d)}"><span class="fnd-ic">${ic.scissors}</span><span class="fnd-nm"><b>${esc(d)}</b></span><span class="fnd-tag">${esc(tx('design', lg))}</span></button>`).join('');
  if (ks.length) h += `<div class="fnd-h">${esc(tx('karigars', lg))}</div>` + ks.map((k) => `<button class="fnd-row" data-pick="karigar" data-key="${esc(k)}"><span class="fnd-ic k">${ic.user}</span><span class="fnd-nm"><b>${esc(k)}</b></span><span class="fnd-tag k">${esc(tx('karigar', lg))}</span></button>`).join('');
  if (fs.length) h += `<div class="fnd-h">${esc(tx('fabrics', lg))}</div>` + fs.map((f) => `<button class="fnd-row" data-pick="fabric" data-key="${esc(f.name)}"><span class="fnd-ic f">${ic.box}</span><span class="fnd-nm"><b>${esc(f.name)}</b>${f.code ? `<small>${esc(f.code)}</small>` : ''}</span><span class="fnd-tag f">${esc(tx('fabric', lg))}</span></button>`).join('');
  if (!h) h = `<div class="fnd-none">${esc(tx('none', lg))} “${esc(q)}”.</div>`;
  return h;
}

const line = (label, val, red) => `<div class="fnd-ln"><span>${label}</span><b${red ? ' class="fnd-red"' : ''}>${val}</b></div>`;

function designTabs(d, lg) {
  const c = d.current || {}, hi = d.history || {}, a = d.analysis || {};
  const cur = line(tx('openLots', lg), `${c.openLots || 0}${c.late ? ` · <span class="fnd-red">${c.late} ${tx('late', lg)}</span>` : ''}`)
    + line(tx('withK', lg), `${num(c.withK)} ${tx('pcs', lg)}`)
    + (c.lots && c.lots.length ? c.lots.map((l) => `<div class="fnd-ln"><span><b>${esc(l.lot)}</b></span><b${l.late ? ' class="fnd-red"' : ''}>${num(l.pcs)} ${tx('pcs', lg)}${l.due ? ` · ${day(l.due)}` : ''}${l.late ? ' · ' + tx('overdue', lg) : ''}</b></div>`).join('') : '')
    + (c.colours && c.colours.length ? `<div class="fnd-lbl">${tx('colours', lg)}</div><div class="fnd-ch2">${c.colours.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : '');
  const his = line(tx('times', lg), hi.times || 0) + line(tx('totalMade', lg), `${num(hi.totalMade)} ${tx('pcs', lg)}`)
    + `<div class="fnd-lbl">${tx('pastLots', lg)}</div>` + (hi.lots && hi.lots.length ? hi.lots.map((l) => `<div class="fnd-ln"><span><b>${esc(l.lot)}</b><br><small>${day(l.on)}</small></span><b>${num(l.made)} ${tx('pcs', lg)}</b></div>`).join('') : `<div class="fnd-none">${tx('noPast', lg)}</div>`);
  const ana = line(tx('madeAll', lg), `${num(a.madeAll)} ${tx('pcs', lg)}`) + line(tx('avgLot', lg), a.avgLot == null ? '—' : num(a.avgLot))
    + line(tx('avgDays', lg), a.avgDays == null ? '—' : `${a.avgDays} ${tx('days', lg)}`)
    + line(`${tx('rejected', lg)} · ${tx('rework', lg)} <span class="fnd-ow">${tx('ifRec', lg)}</span>`, `${a.rejPct == null ? '—' : a.rejPct + '%'} · ${a.rework || 0}`)
    + line(tx('fabricUsed', lg), `${num(a.fabricUsed)} ${tx('mtr', lg)}`)
    + (a.colours && a.colours.length ? `<div class="fnd-lbl">${tx('bestColours', lg)}</div>` + a.colours.map((x) => line(esc(x.c), `${num(x.q)} ${tx('pcs', lg)}`)).join('') : '')
    + (a.byKar && a.byKar.length ? `<div class="fnd-lbl">${tx('madeBy', lg)}</div>` + a.byKar.map((x) => line(esc(x.kar), `${num(x.q)} ${tx('pcs', lg)}`)).join('') : '');
  return { cur, his, ana };
}

function karigarTabs(d, lg) {
  const c = d.current || {}, hi = d.history || {}, a = d.analysis || {};
  const cur = line(tx('lotsNow', lg), (c.lots || []).length) + line(tx('pcsOut', lg), num(c.pcsOut)) + line(tx('fabOut', lg), `${num(c.fabOut)} ${tx('mtr', lg)}`)
    + (c.lots && c.lots.length ? c.lots.map((l) => `<div class="fnd-ln"><span><b>${esc(l.design)}</b><br><small>${esc(l.stage || '')}${l.due ? ' · ' + day(l.due) : ''}</small></span><b${l.late ? ' class="fnd-red"' : ''}>${num(l.pcs)} ${tx('pcs', lg)}${l.late ? ' · ' + tx('late', lg) : ''}</b></div>`).join('') : `<div class="fnd-none">${tx('free', lg)}</div>`);
  const his = line(tx('lotsDone', lg), hi.lotsDone || 0) + line(tx('avgDays', lg), hi.avgDays == null ? '—' : `${hi.avgDays} ${tx('days', lg)}`) + line(tx('onTime', lg), hi.onPct == null ? '—' : hi.onPct + '%')
    + line(`${tx('rejected', lg)} <span class="fnd-ow">${tx('ifRec', lg)}</span>`, hi.rejPct == null ? '—' : hi.rejPct + '%')
    + `<div class="fnd-lbl">${tx('pastLots', lg)}</div>` + (hi.lots && hi.lots.length ? hi.lots.map((l) => `<div class="fnd-ln"><span><b>${esc(l.design)}</b><br><small>${day(l.on)}</small></span><b>${num(l.made)} ${tx('pcs', lg)}</b></div>`).join('') : `<div class="fnd-none">${tx('noPast', lg)}</div>`);
  const ana = line(tx('madeAll', lg), `${num(a.doneAll)} ${tx('pcs', lg)}`) + line(tx('lotsDone', lg), a.lotsDone || 0)
    + line(tx('avgDays', lg), a.avgDays == null ? '—' : `${a.avgDays} ${tx('days', lg)}`) + line(tx('onTime', lg), a.onPct == null ? '—' : a.onPct + '%')
    + line(`${tx('rejected', lg)} · ${tx('rework', lg)} <span class="fnd-ow">${tx('ifRec', lg)}</span>`, `${a.rejPct == null ? '—' : a.rejPct + '%'} · ${a.rework || 0}`)
    + line(tx('fabHandled', lg), `${num(a.fabHandled)} ${tx('mtr', lg)}`)
    + (a.stages && a.stages.length ? `<div class="fnd-lbl">${tx('bestAt', lg)}</div>` + a.stages.map((s) => line(esc(s.stage), `${num(s.q)} ${tx('pcs', lg)}`)).join('') : '')
    + (a.designs && a.designs.length ? `<div class="fnd-lbl">${tx('topDesigns', lg)}</div>` + a.designs.slice(0, 8).map((x) => line(esc(x.d), `${num(x.q)} ${tx('pcs', lg)}`)).join('') : '');
  return { cur, his, ana };
}

function fabricTabs(d, lg) {
  const c = d.current || {}, hi = d.history || {}, a = d.analysis || {}, money = !!d.money;
  const cur = `<div class="fnd-lbl">${tx('closing', lg)}</div><div class="fnd-big${d.over ? ' d' : ''}"><b>${num(c.closing)}</b> <span style="color:var(--mute)">${tx('mtr', lg)}</span></div>`
    + (d.over ? `<div class="fnd-warn">${tx('over', lg)}</div>` : '')
    + `<div class="fnd-lbl">${tx('withK', lg)}</div>` + (c.withK && c.withK.length ? c.withK.map((k) => `<div class="fnd-ln"><span>${esc(k.kar)}<br><small>${k.lots} lot${k.lots > 1 ? 's' : ''} · ${day(k.since)}</small></span><b>${num(k.q)} ${tx('mtr', lg)}</b></div>`).join('') : `<div class="fnd-none">${tx('noneOut', lg)}</div>`)
    + `<div class="fnd-lbl">${tx('openPo', lg)}</div>` + (c.openPo && c.openPo.length ? c.openPo.map((p) => `<div class="fnd-ln"><span><b>${esc(p.po)}</b>${p.v ? ' · ' + esc(p.v) : ''}<br><small>${tx('ordered', lg)} ${num(p.ordered)} · ${tx('received', lg)} ${num(p.rec)} · ${tx('due', lg)} ${day(p.due)}${past(p.due) ? ' · ' + tx('overdue', lg) : ''}</small></span><b class="fnd-red">${num(p.left)} ${tx('left', lg)}</b></div>`).join('') : `<div class="fnd-none">${tx('noOpenPo', lg)}</div>`);
  const his = `<div class="fnd-lbl">${tx('recv', lg)} ${money ? '' : '<span class="fnd-ow">' + tx('mgr', lg) + '</span>'}</div>`
    + (hi.recv && hi.recv.length ? hi.recv.map((r) => `<div class="fnd-ln"><span><b>${esc(r.po)}</b>${r.v ? ' · ' + esc(r.v) : ''}<br><small>${esc(r.grn || '')}${r.on ? ' · ' + day(r.on) : ''}${r.days != null ? ' · ' + r.days + ' ' + tx('days', lg) : ''}${r.rate ? ' · ₹' + num(r.rate) : ''}</small></span><b>${num(r.qty)} ${tx('mtr', lg)}</b></div>`).join('') : `<div class="fnd-none">${tx('noRecv', lg)}</div>`)
    + `<div class="fnd-lbl">${tx('gave', lg)}</div>` + (hi.gave && hi.gave.length ? hi.gave.map((g) => `<div class="fnd-ln"><span><b>${esc(g.lot)}</b>${g.colour ? ' · ' + esc(g.colour) : ''}<br><small>${num(g.given)} → ${num(g.back)} · ${day(g.on)}</small></span></div>`).join('') : `<div class="fnd-none">${tx('noGave', lg)}</div>`);
  const ana = line(`${tx('recvTotal', lg)} · ${tx('usedTotal', lg)}`, `${num(a.recvTotal)} · ${num(a.usedTotal)} ${tx('mtr', lg)}`)
    + line(tx('delivery', lg), a.delivery == null ? '—' : `${a.delivery} ${tx('days', lg)}`)
    + (money && a.price ? line(`${tx('price', lg)} <span class="fnd-ow">${tx('mgr', lg)}</span>`, `₹${num(a.price.min)} · ${num(a.price.avg)} · ${num(a.price.max)}`) : '')
    + (money && a.vendors && a.vendors.length ? `<div class="fnd-lbl">${tx('vendors', lg)} <span class="fnd-ow">${tx('mgr', lg)}</span></div>` + a.vendors.map((v) => `<div class="fnd-ln"><span><b>${esc(v.v)}</b><br><small>${v.recs} · ${v.days} ${tx('days', lg)}</small></span><b>${num(v.qty)} ${tx('mtr', lg)} · ₹${num(v.rate)}</b></div>`).join('') : '')
    + (a.designs && a.designs.length ? `<div class="fnd-lbl">${tx('topDesigns', lg)}</div>` + a.designs.slice(0, 8).map((x) => line(esc(x.d), `${num(x.qty)} ${tx('mtr', lg)}`)).join('') : '');
  return { cur, his, ana };
}

export function cardHtml(d, lg) {
  const kind = d.kind;
  const t = kind === 'fabric' ? fabricTabs(d, lg) : kind === 'karigar' ? karigarTabs(d, lg) : designTabs(d, lg);
  const icn = kind === 'fabric' ? ic.box : kind === 'karigar' ? ic.user : ic.scissors;
  const cls = kind === 'fabric' ? 'f' : kind === 'karigar' ? 'k' : '';
  const sub = kind === 'fabric' ? `${esc(d.code || '')} · MTR` : kind === 'karigar' ? tx('karigar', lg) : tx('design', lg);
  return `<div class="fnd-card"><div class="fnd-ch"><span class="fnd-cph ${cls}">${icn}</span><span class="fnd-cn"><b>${esc(d.name || '')}</b><small>${sub}</small></span></div>
    <div class="fnd-tabs"><button class="fnd-tab on" data-tab="cur">${esc(tx('current', lg))}</button><button class="fnd-tab" data-tab="his">${esc(tx('history', lg))}</button><button class="fnd-tab" data-tab="ana">${esc(tx('analysis', lg))}</button></div>
    <div class="fnd-b" data-pane="cur">${t.cur}</div>
    <div class="fnd-b" data-pane="his" style="display:none">${t.his}</div>
    <div class="fnd-b" data-pane="ana" style="display:none">${t.ana}</div></div>
    <button class="fnd-back" data-findback>‹ ${esc(tx('back', lg))}</button>`;
}

export function openFind(opts) {
  const lists = opts.lists || { designs: [], karigars: [], fabrics: [] };
  const lg = opts.lang || 'en';
  const ov = document.createElement('div');
  ov.className = 'fnd-ov';
  ov.innerHTML = `<style>${FIND_CSS}</style><div class="fnd-sh" role="dialog" aria-modal="true">
    <div class="fnd-top"><b data-findtitle>${esc(tx('find', lg))}</b><button class="fnd-x" data-findclose aria-label="Close">✕</button></div>
    <div class="fnd-sb" data-findsb>${ic.search}<input type="search" data-findq placeholder="${esc(tx('ph', lg))}" autocomplete="off"></div>
    <div class="fnd-res" data-findres></div></div>`;
  document.body.appendChild(ov);
  const q = ov.querySelector('[data-findq]'), res = ov.querySelector('[data-findres]'), sb = ov.querySelector('[data-findsb]'), title = ov.querySelector('[data-findtitle]');
  const close = () => { ov.remove(); };
  const toSearch = () => { sb.style.display = ''; title.textContent = tx('find', lg); res.innerHTML = resultsHtml(q.value, lists, lg); q.focus(); };
  const show = () => { res.innerHTML = resultsHtml(q.value, lists, lg); };
  q.addEventListener('input', show);
  ov.querySelector('[data-findclose]').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  res.addEventListener('click', async (e) => {
    const pick = e.target.closest('[data-pick]'); const back = e.target.closest('[data-findback]'); const tab = e.target.closest('[data-tab]');
    if (back) { toSearch(); return; }
    if (tab) { const p = tab.dataset.tab; ov.querySelectorAll('.fnd-tab').forEach((b) => b.classList.toggle('on', b === tab)); ov.querySelectorAll('[data-pane]').forEach((x) => x.style.display = x.dataset.pane === p ? '' : 'none'); return; }
    if (!pick) return;
    const kind = pick.dataset.pick, key = pick.dataset.key;
    sb.style.display = 'none'; title.textContent = tx(kind, lg); res.innerHTML = `<div class="fnd-none">${tx('loading', lg)}</div>`;
    const fn = kind === 'fabric' ? 'ruh_prod_fabric_card' : kind === 'karigar' ? 'ruh_prod_karigar_card' : 'ruh_prod_design_card';
    const arg = kind === 'fabric' ? { p_fabric: key } : kind === 'karigar' ? { p_kar: key } : { p_design: key };
    try { const d = await rpc(fn, arg); if (!d || d.ok === false) { res.innerHTML = `<div class="fnd-none">${tx('noAccess', lg)}</div><button class="fnd-back" data-findback>‹ ${esc(tx('back', lg))}</button>`; return; } res.innerHTML = cardHtml(d, lg); }
    catch { res.innerHTML = `<div class="fnd-none">${tx('noAccess', lg)}</div><button class="fnd-back" data-findback>‹ ${esc(tx('back', lg))}</button>`; }
  });
  toSearch();
  return close;
}
