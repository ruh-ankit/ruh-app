// Production → Karigar report. By design (approved mock 10 Dec 2026): Given = Received + With karigar; Due = lot left.
// Reads the live engine's per-karigar rollup (karigarCards → kgBuild), grouped by design. A4 portrait print + Excel, 3 languages.
// Payable is a placeholder — karigar rates are owner-only and not on the server yet (parked). Reject-per-design + SKC repairs: a later pass (Balance BKC).
import { karigarCards } from './sheets.js';
import { xlsxBlob } from '../../shared/xlsx_write.js';
import { fmtNum, fmtDate, fmtName } from '../../shared/format.js';
import { pick } from '../../shared/words.js';
import { DOC_CSS } from './karigar_report_doc.js';
import { loadPartFlow, partFlowReportHtml } from './part_flow.js';

const W = {
  en: { rtype: 'Report', consol: 'Consolidated', detail: 'Detailed', karigar: 'Karigar', allK: 'All karigars', print: 'Print / PDF', excel: 'Excel', none2: 'Nothing to show', tapZoom: 'Tap the report to make it big or small',
    kr: 'Karigar report', byDesign: 'Work by design', design: 'Design', colour: 'Colour', stage: 'Stage', lots: 'Lots', given: 'Given', received: 'Received', withK: 'With karigar', due: 'Due', reject: 'Reject', rejectPct: 'Reject %',
    total: 'Total', pieces: 'Pieces', quality: 'Quality', ontime: 'On time', workload: 'Workload', inHand: 'Lots in hand', pcsHand: 'Pieces with him', avgDays: 'Avg days held', payable: 'Payable', rateNo: 'Rate not set (owner only)',
    vsOthers: 'Against other karigars', rank: 'Rank', done: 'Done', late: 'Late', days: 'days', job: 'Job', byK: 'All karigars', prep: 'Checker', chk: 'Production Head', appr: 'Super Admin',
    lead1: "%k's work by design: given, received, with karigar, and due.",
    leadAll: 'Every karigar now: pieces with each, late lots, on-time, reject.', krNote: 'Payable needs karigar rates (owner only, not on the server yet). Reject-per-design and SKC repairs come from Balance BKC in a later pass.',
    xDesign: 'Design', xStage: 'Stage', xLots: 'Lots', printed: 'Printed', page: 'Page' },
  hi: { rtype: 'रिपोर्ट', consol: 'संक्षिप्त', detail: 'विस्तृत', karigar: 'कारीगर', allK: 'सभी कारीगर', print: 'प्रिंट / PDF', excel: 'एक्सेल', none2: 'कुछ नहीं', tapZoom: 'बड़ा या छोटा करने के लिए रिपोर्ट पर दबाएँ',
    kr: 'कारीगर रिपोर्ट', byDesign: 'डिज़ाइन के हिसाब से काम', design: 'डिज़ाइन', colour: 'रंग', stage: 'स्टेज', lots: 'लॉट', given: 'दिया', received: 'मिला', withK: 'कारीगर के पास', due: 'बाकी', reject: 'रिजेक्ट', rejectPct: 'रिजेक्ट %',
    total: 'कुल', pieces: 'पीस', quality: 'क्वालिटी', ontime: 'समय पर', workload: 'काम का भार', inHand: 'हाथ में लॉट', pcsHand: 'उसके पास पीस', avgDays: 'औसत दिन', payable: 'देय', rateNo: 'रेट नहीं (सिर्फ़ ओनर)',
    vsOthers: 'दूसरे कारीगरों के सामने', rank: 'नंबर', done: 'पूरे', late: 'देर', days: 'दिन', job: 'जॉब', byK: 'सभी कारीगर', prep: 'जाँचकर्ता', chk: 'प्रोडक्शन हेड', appr: 'सुपर एडमिन',
    lead1: '%k का काम डिज़ाइन के हिसाब से — दिया, मिला, कारीगर के पास क्या है और कितना बाकी।',
    leadAll: 'अभी हर कारीगर — किसके पास कितने पीस, देर वाले लॉट, समय पर और रिजेक्ट।', krNote: 'देय के लिए कारीगर रेट चाहिए (सिर्फ़ ओनर, अभी सर्वर पर नहीं)। डिज़ाइन-वार रिजेक्ट और SKC मरम्मत आगे Balance BKC से आएँगे।',
    xDesign: 'डिज़ाइन', xStage: 'स्टेज', xLots: 'लॉट', printed: 'प्रिंट', page: 'पेज' },
  bn: { rtype: 'রিপোর্ট', consol: 'সংক্ষিপ্ত', detail: 'বিস্তারিত', karigar: 'কারিগর', allK: 'সব কারিগর', print: 'প্রিন্ট / PDF', excel: 'এক্সেল', none2: 'কিছু নেই', tapZoom: 'বড় বা ছোট করতে রিপোর্টে চাপুন',
    kr: 'কারিগর রিপোর্ট', byDesign: 'ডিজাইন অনুযায়ী কাজ', design: 'ডিজাইন', colour: 'রং', stage: 'স্টেজ', lots: 'লট', given: 'দেওয়া', received: 'এসেছে', withK: 'কারিগরের কাছে', due: 'বাকি', reject: 'বাতিল', rejectPct: 'বাতিল %',
    total: 'মোট', pieces: 'পিস', quality: 'কোয়ালিটি', ontime: 'সময়ে', workload: 'কাজের চাপ', inHand: 'হাতে লট', pcsHand: 'তার কাছে পিস', avgDays: 'গড় দিন', payable: 'প্রদেয়', rateNo: 'রেট নেই (শুধু ওনার)',
    vsOthers: 'অন্য কারিগরদের তুলনায়', rank: 'স্থান', done: 'শেষ', late: 'দেরি', days: 'দিন', job: 'জব', byK: 'সব কারিগর', prep: 'যাচাইকারী', chk: 'প্রোডাকশন হেড', appr: 'সুপার অ্যাডমিন',
    lead1: '%k-এর কাজ ডিজাইন অনুযায়ী — দেওয়া, এসেছে, কারিগরের কাছে কী আছে ও কত বাকি।',
    leadAll: 'এখন প্রতি কারিগর — কার কাছে কত পিস, দেরি লট, সময়ে ও বাতিল।', krNote: 'প্রদেয়ের জন্য কারিগর রেট দরকার (শুধু ওনার, এখনো সার্ভারে নেই)। ডিজাইন-ভিত্তিক বাতিল ও SKC মেরামত পরে Balance BKC থেকে আসবে।',
    xDesign: 'ডিজাইন', xStage: 'স্টেজ', xLots: 'লট', printed: 'প্রিন্ট', page: 'পাতা' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => Number(v) || 0;
const n0 = (v) => fmtNum(Math.round(num(v)));
const nz = (v) => (num(v) ? n0(v) : '–');
const pct = (v) => (v == null ? '–' : `${fmtNum(v)}%`);
const pcsOf = (o) => { if (!o || typeof o !== 'object') return num(o); let s = 0; for (const k in o) if (k === 'PCS' || k === 'SETS') s += num(o[k]); return s; };

export const krstate = { type: 'consolidated', karigar: 'ALL', big: false };

// ---------- adapt the engine rollup (karigarCards → kgBuild list) ----------
let KG = null;   // the last-built {list, lateDays}
function build(d) { try { KG = d ? karigarCards(d) : { list: [] }; } catch (e) { KG = { list: [] }; } return KG; }
const kList = () => (KG && Array.isArray(KG.list) ? KG.list : []);
const oneK = () => kList().find((o) => o.n === krstate.karigar) || null;

function designRows(o) {
  const m = {};
  (o.lots || []).forEach((l) => {
    const r = m[l.d] || { design: l.d, lots: 0, given: 0, received: 0, out: 0, due: 0, late: 0, stages: {} };
    r.given += pcsOf(l.given); r.received += pcsOf(l.back); r.out += pcsOf(l.out); r.due += num(l.due); r.lots += 1; if (l.late) r.late += 1; r.stages[l.stage] = 1;
    m[l.d] = r;
  });
  return Object.values(m).sort((a, b) => (b.out - a.out) || String(a.design).localeCompare(String(b.design)));
}
const sumRows = (rows, keys) => keys.reduce((o, k) => (o[k] = rows.reduce((a, r) => a + num(r[k]), 0), o), {});

// ---------- the report (same HTML on screen and paper) ----------
const logoUrl = () => new URL('./ruh-logo.png', document.baseURI).href;
function headHtml(kind, who, leadTxt) {
  return `<header class="rh"><img src="${esc(logoUrl())}" alt="Ruh"><div class="ti"><small>${esc(L('kr'))}</small><h1>${esc(kind)}</h1></div>
    <div class="meta"><b>${esc(who)}</b><span>${esc(fmtDate(new Date().toISOString().slice(0, 10)))}</span></div></header>
    <p class="lead">${esc(leadTxt)}</p>`;
}
const signHtml = () => `<div class="sign"><div><i></i>${esc(L('prep'))}</div><div><i></i>${esc(L('chk'))}</div><div><i></i>${esc(L('appr'))}</div></div>`;
const emptyP = () => `<p class="mut">${esc(L('none2'))}</p>`;
const noteP = () => `<div class="skc"><b>${esc(L('payable'))}:</b> ${esc(L('rateNo'))}. <span class="mut">${esc(L('krNote'))}</span></div>`;

function figsOne(o, rows) {
  const t = sumRows(rows, ['given', 'received', 'out', 'due']);
  return `<table class="fig"><thead><tr><th></th><th>${esc(L('given'))}</th><th>${esc(L('received'))}</th><th>${esc(L('withK'))}</th><th>${esc(L('due'))}</th><th>${esc(L('rejectPct'))}</th><th>${esc(L('ontime'))}</th><th>${esc(L('lots'))}</th></tr></thead>
    <tbody><tr><th>${esc(L('pieces'))}</th><td>${n0(t.given)}</td><td>${n0(t.received)}</td><td class="hi">${n0(t.out)}</td><td>${n0(t.due)}</td><td>${pct(o.rejPct)}</td><td>${pct(o.on)}</td><td>${fmtNum(o.inHand || 0)}</td></tr></tbody></table>`;
}
function cardsOne(o) {
  const quality = `<div class="card"><h3>${esc(L('quality'))}</h3><div style="font-size:15pt;font-weight:700;color:${num(o.rejPct) > 4 ? '#a3302b' : '#2b2421'}">${pct(o.rejPct)} <span style="font-size:8pt;color:#6f655d;font-weight:400">${esc(L('reject'))}</span></div><div class="bar"><i style="width:${Math.min(100, num(o.rejPct) * 5)}%"></i></div><dl style="margin-top:4px"><dt>${esc(L('ontime'))}</dt><dd>${pct(o.on)}</dd><dt>${esc(L('avgDays'))}</dt><dd>${o.avg == null ? '–' : fmtNum(o.avg)}</dd></dl></div>`;
  const work = `<div class="card"><h3>${esc(L('workload'))}</h3><dl><dt>${esc(L('inHand'))}</dt><dd>${fmtNum(o.inHand || 0)}</dd><dt>${esc(L('pcsHand'))}</dt><dd>${n0(o.pcs)}</dd><dt>${esc(L('late'))}</dt><dd class="${o.late ? 'down' : ''}">${fmtNum(o.late || 0)}</dd><dt>${esc(L('done'))}</dt><dd>${fmtNum(o.done || 0)}</dd></dl></div>`;
  const pay = `<div class="card"><h3>${esc(L('payable'))}</h3><div style="font-size:12pt;font-weight:600;color:#6f655d">${esc(L('rateNo'))}</div></div>`;
  return `<div class="three">${quality}${work}${pay}</div>`;
}
function designTableOne(rows) {
  const body = rows.map((r) => `<tr><td class="b">${esc(r.design)}</td><td class="n">${fmtNum(r.lots)}</td><td class="n">${n0(r.given)}</td><td class="n">${n0(r.received)}</td><td class="n b">${nz(r.out)}</td><td class="n">${nz(r.due)}</td><td class="n">${r.late ? `<span class="down">${fmtNum(r.late)}</span>` : '–'}</td></tr>`).join('');
  const t = sumRows(rows, ['lots', 'given', 'received', 'out', 'due', 'late']);
  const tot = `<tr class="tot"><td>${esc(L('total'))}</td><td class="n">${fmtNum(t.lots)}</td><td class="n">${n0(t.given)}</td><td class="n">${n0(t.received)}</td><td class="n">${n0(t.out)}</td><td class="n">${n0(t.due)}</td><td class="n">${t.late ? fmtNum(t.late) : '–'}</td></tr>`;
  return `<h2>${esc(L('byDesign'))}</h2><table class="t"><colgroup><col style="width:22%"><col style="width:10%"><col style="width:14%"><col style="width:14%"><col style="width:16%"><col style="width:14%"><col style="width:10%"></colgroup>
    <thead><tr><th>${esc(L('design'))}</th><th class="n">${esc(L('lots'))}</th><th class="n">${esc(L('given'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('withK'))}</th><th class="n">${esc(L('due'))}</th><th class="n">${esc(L('late'))}</th></tr></thead>
    <tbody>${body || ''}${rows.length ? tot : ''}</tbody></table>${rows.length ? '' : emptyP()}`;
}
function rankTable() {
  const list = kList().slice().sort((a, b) => num(b.pcs) - num(a.pcs)).slice(0, 8);
  if (list.length < 2) return '';
  return `<h2>${esc(L('vsOthers'))}</h2><table class="t cmp"><thead><tr><th>${esc(L('karigar'))}</th><th class="n">${esc(L('pcsHand'))}</th><th class="n">${esc(L('late'))}</th><th class="n">${esc(L('ontime'))}</th><th class="n">${esc(L('rejectPct'))}</th></tr></thead>
    <tbody>${list.map((o) => `<tr class="${o.n === krstate.karigar ? 'me' : ''}"><td class="b">${esc(fmtName(o.n))}</td><td class="n">${n0(o.pcs)}</td><td class="n">${fmtNum(o.late || 0)}</td><td class="n">${pct(o.on)}</td><td class="n">${pct(o.rejPct)}</td></tr>`).join('')}</tbody></table>`;
}
function consolidatedOne(o) {
  const rows = designRows(o);
  return headHtml(L('consol'), fmtName(o.n), L('lead1').replace('%k', fmtName(o.n))) + figsOne(o, rows) + noteP() + cardsOne(o) + designTableOne(rows) + rankTable() + signHtml();
}
function detailedOne(o) {
  const rows = designRows(o);
  const blocks = rows.map((r) => {
    const lots = (o.lots || []).filter((l) => l.d === r.design);
    const colRows = [];
    lots.forEach((l) => (l.cols || []).forEach((c) => { if (num(c.given) || num(c.back) || num(c.out)) colRows.push({ c: c.c, stage: l.stage, given: num(c.given), received: num(c.back), out: num(c.out), due: num(c.due), job: l.job, late: l.late, days: l.days }); }));
    const body = colRows.map((c) => `<tr><td class="b">${esc(fmtName(c.c))}</td><td>${esc(c.stage || '')}</td><td class="n">${n0(c.given)}</td><td class="n">${n0(c.received)}</td><td class="n b">${nz(c.out)}</td><td class="n">${c.due == null ? '–' : nz(c.due)}</td><td class="n">${c.days ? `${fmtNum(c.days)}${c.late ? ` <span class="down">${esc(L('late'))}</span>` : ''}` : '–'}</td></tr>`).join('');
    const tt = sumRows(colRows, ['given', 'received', 'out', 'due']);
    return `<div class="dz"><div class="ph"><b>${esc(L('design'))} ${esc(r.design)}</b><span>${esc(Object.keys(r.stages).join(', '))}</span><span>${fmtNum(r.lots)} ${esc(L('lots'))}</span>${r.late ? `<em class="st bad">${fmtNum(r.late)} ${esc(L('late'))}</em>` : `<em class="st ok">${esc(L('ontime'))}</em>`}</div>
      <table class="t"><colgroup><col style="width:22%"><col style="width:18%"><col style="width:13%"><col style="width:13%"><col style="width:12%"><col style="width:11%"><col style="width:11%"></colgroup>
      <thead><tr><th>${esc(L('colour'))}</th><th>${esc(L('stage'))}</th><th class="n">${esc(L('given'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('withK'))}</th><th class="n">${esc(L('due'))}</th><th class="n">${esc(L('days'))}</th></tr></thead>
      <tbody>${body || `<tr><td colspan="7" class="mut">${esc(L('none2'))}</td></tr>`}<tr class="tot"><td colspan="2">${esc(L('total'))} ${esc(r.design)}</td><td class="n">${n0(tt.given)}</td><td class="n">${n0(tt.received)}</td><td class="n">${n0(tt.out)}</td><td class="n">${n0(tt.due)}</td><td></td></tr></tbody></table></div>`;
  }).join('');
  const seen = {}, jobs = [];
  (o.lots || []).forEach((l) => { if (l.job && !seen[l.job]) { seen[l.job] = 1; jobs.push({ job: l.job, label: L('design') + ' ' + l.d }); } });
  const inputs = partFlowReportHtml(jobs);
  return headHtml(L('detail'), fmtName(o.n), L('lead1').replace('%k', fmtName(o.n))) + noteP() + (rows.length ? blocks : emptyP()) + inputs + signHtml();
}
function allHtml() {
  const list = kList().slice().sort((a, b) => num(b.pcs) - num(a.pcs));
  const body = list.map((o) => `<tr><td class="b">${esc(fmtName(o.n))}</td><td class="n">${fmtNum(o.inHand || 0)}</td><td class="n b">${n0(o.pcs)}</td><td class="n">${o.late ? `<span class="down">${fmtNum(o.late)}</span>` : '–'}</td><td class="n">${pct(o.on)}</td><td class="n">${pct(o.rejPct)}</td><td class="n">${fmtNum(o.done || 0)}</td></tr>`).join('');
  return headHtml(L('consol') + ' — ' + L('allK'), L('allK'), L('leadAll')) + noteP() +
    `<table class="t"><colgroup><col style="width:22%"><col style="width:12%"><col style="width:14%"><col style="width:10%"><col style="width:12%"><col style="width:14%"><col style="width:10%"></colgroup>
    <thead><tr><th>${esc(L('karigar'))}</th><th class="n">${esc(L('inHand'))}</th><th class="n">${esc(L('pcsHand'))}</th><th class="n">${esc(L('late'))}</th><th class="n">${esc(L('ontime'))}</th><th class="n">${esc(L('rejectPct'))}</th><th class="n">${esc(L('done'))}</th></tr></thead>
    <tbody>${body || `<tr><td colspan="7" class="mut">${esc(L('none2'))}</td></tr>`}</tbody></table>` + signHtml();
}
function docHtml() {
  if (krstate.karigar === 'ALL') return `<div class="vd">${allHtml()}</div>`;
  const o = oneK();
  if (!o) return `<div class="vd">${headHtml(L('consol'), fmtName(krstate.karigar), '')}${emptyP()}</div>`;
  return `<div class="vd">${krstate.type === 'detailed' ? detailedOne(o) : consolidatedOne(o)}</div>`;
}

// ---------- screen ----------
const seg = (name, cur, opts) => `<div class="kr-seg"><span class="kr-sl">${esc(name)}</span>${opts.map(([k, v, lbl]) => `<button class="kr-pill${cur === v ? ' on' : ''}" data-krset="${esc(k)}" data-krval="${esc(v)}">${esc(lbl)}</button>`).join('')}</div>`;
export function karigarReportHtml(d) {
  build(d);
  const names = kList().map((o) => o.n);
  const head = `<div class="kr-ctrl">
    ${seg(L('rtype'), krstate.type, [['type', 'consolidated', L('consol')], ['type', 'detailed', L('detail')]])}
    <div class="kr-seg"><span class="kr-sl">${esc(L('karigar'))}</span><select id="krk" class="kr-in"><option value="ALL"${krstate.karigar === 'ALL' ? ' selected' : ''}>${esc(L('allK'))}</option>${names.map((v) => `<option value="${esc(v)}"${krstate.karigar === v ? ' selected' : ''}>${esc(fmtName(v))}</option>`).join('')}</select></div>
    <div class="kr-dl"><button class="btn" id="krprint">${esc(L('print'))}</button><button class="btn" id="krxl">${esc(L('excel'))}</button></div></div>`;
  return SCREEN_CSS + `<style>${DOC_CSS}</style>` + head + `<div class="kr-sheet"><p class="kr-tip" id="krtip" hidden>${esc(L('tapZoom'))}</p><div class="kr-scroll" id="krdoc">${docHtml()}</div></div>`;
}

// ---------- Excel ----------
function xlRows() {
  if (krstate.karigar === 'ALL') {
    const hd = [L('karigar'), L('inHand'), L('pcsHand'), L('late'), L('ontime'), L('rejectPct'), L('done')];
    return [hd].concat(kList().slice().sort((a, b) => num(b.pcs) - num(a.pcs)).map((o) => [o.n, num(o.inHand), Math.round(num(o.pcs)), num(o.late), o.on == null ? '' : num(o.on), o.rejPct == null ? '' : num(o.rejPct), num(o.done)]));
  }
  const o = oneK(); if (!o) return [[L('design')]];
  const hd = [L('xDesign'), L('xLots'), L('given'), L('received'), L('withK'), L('due'), L('late')];
  return [hd].concat(designRows(o).map((r) => [r.design, num(r.lots), Math.round(num(r.given)), Math.round(num(r.received)), Math.round(num(r.out)), Math.round(num(r.due)), num(r.late)]));
}
const fileName = (ext) => `Ruh karigar report ${krstate.karigar === 'ALL' ? 'all' : fmtName(krstate.karigar)} ${krstate.karigar === 'ALL' ? 'summary' : krstate.type} ${new Date().toISOString().slice(0, 10)}.${ext}`.replace(/[\\/:*?"<>|\x00-\x1F]/g, '');
function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function downloadExcel() { saveBlob(xlsxBlob(xlRows(), krstate.karigar === 'ALL' ? 'Karigars' : krstate.type === 'detailed' ? 'Detailed' : 'Consolidated'), fileName('xlsx')); }

// ---------- Print / PDF: A4 portrait ----------
function printReport() {
  const who = (krstate.karigar === 'ALL' ? L('allK') : fmtName(krstate.karigar)).replace(/["\\\n]/g, ' ');
  const today = fmtDate(new Date().toISOString().slice(0, 10));
  const page = `@page{size:A4 portrait;margin:14mm 12mm 16mm;
    @bottom-left{content:"Ruh · Shree Balaji · ${L('kr').replace(/["\\]/g, '')} · ${who}";font:7pt Arial,sans-serif;color:#8c7a5e}
    @bottom-right{content:"${L('printed').replace(/["\\]/g, '')} ${today} · ${L('page').replace(/["\\]/g, '')} " counter(page) " / " counter(pages);font:7pt Arial,sans-serif;color:#8c7a5e}}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileName('pdf').replace(/\.pdf$/, ''))}</title><style>${page}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}${DOC_CSS}</style></head><body>${docHtml()}</body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* phone has no print */ } setTimeout(() => f.remove(), 60000); };
  const doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close();
}

const PAGE_W = 680;
export function wireKarigarReport(root, redraw) {
  if (krstate.karigar !== 'ALL' && krstate.type === 'detailed') { const o = oneK(); if (o) { const seen = {}; (o.lots || []).forEach((l) => { if (l.job && !seen[l.job]) { seen[l.job] = 1; loadPartFlow(l.job, redraw); } }); } }   // 16 Dec: load the inputs/journey for this karigar's lots, then redraw
  root.querySelectorAll('[data-krset]').forEach((b) => b.onclick = () => { const k = b.dataset.krset, v = b.dataset.krval; if (krstate[k] === v) return; krstate[k] = v; redraw(); });
  const k = root.querySelector('#krk'); if (k) k.onchange = () => { krstate.karigar = k.value; redraw(); };
  const sc = root.querySelector('#krdoc'), vd = sc && sc.firstElementChild, tip = root.querySelector('#krtip');
  if (vd) { const fit = () => { const w = sc.clientWidth, small = w > 0 && w < PAGE_W; if (tip) tip.hidden = !small; vd.style.zoom = small && !krstate.big ? String(w / PAGE_W) : ''; };
    fit(); sc.onclick = () => { if (sc.clientWidth >= PAGE_W) return; krstate.big = !krstate.big; fit(); }; }
  const p = root.querySelector('#krprint'); if (p) p.onclick = printReport;
  const x = root.querySelector('#krxl'); if (x) x.onclick = downloadExcel;
}

const SCREEN_CSS = `<style>
.kr-tip{font-size:11px;color:var(--mute,#8a7e74);text-align:center;margin:0 0 8px}
.kr-ctrl{display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--card,#fff);border-radius:12px;padding:12px 14px;margin:0 0 12px;box-shadow:0 1px 6px rgba(43,36,33,.06);min-width:0;max-width:100%}
.kr-seg{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.kr-sl{font-size:11px;color:var(--mute,#8a7e74);font-weight:600}
.kr-pill{border:1px solid var(--line,#ede6dd);background:#fff;border-radius:999px;padding:6px 12px;font-size:12.5px;color:var(--mute,#8a7e74);font-weight:600;cursor:pointer;min-height:36px}
.kr-pill.on{background:var(--maroon,#6b1e32);color:#fff;border-color:var(--maroon,#6b1e32)}
.kr-in{border:1px solid var(--line,#ede6dd);border-radius:8px;padding:6px 10px;font-size:13px;background:#fff;min-height:38px;max-width:220px}
.kr-dl{margin-left:auto;display:flex;gap:8px}.kr-dl button{min-height:40px;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600;border:1px solid var(--maroon,#6b1e32);color:var(--maroon,#6b1e32);background:#fff}
.kr-sheet{background:#fff;border-radius:12px;padding:18px 16px;box-shadow:0 1px 6px rgba(43,36,33,.06);min-width:0;max-width:100%}.kr-scroll{overflow-x:auto;min-width:0}.kr-scroll .vd{min-width:680px}
.kr-sheet .mut{color:var(--mute,#8a7e74);text-align:center;padding:20px}
@media(max-width:760px){.kr-dl{margin-left:0}}
</style>`;
