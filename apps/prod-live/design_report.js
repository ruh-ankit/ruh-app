// Production → Design report (by design number). Same live-engine data as the Karigar report, pivoted by design:
// per design — which karigars hold it, given / received / with-karigar / due, colours and stages. A4 PDF + Excel, 3 languages.
// Figures come from the live engine (open work per karigar), same source as the Karigars screen. Reject-per-design + SKC: a later Balance-BKC pass.
import { karigarCards } from './sheets.js';
import { xlsxBlob } from '../../shared/xlsx_write.js';
import { fmtNum, fmtDate, fmtName } from '../../shared/format.js';
import { pick } from '../../shared/words.js';
import { DOC_CSS } from './karigar_report_doc.js';
import { loadPartFlow, partFlowReportHtml } from './part_flow.js';

const W = {
  en: { rtype: 'Report', consol: 'Consolidated', detail: 'Detailed', design: 'Design', allD: 'All designs', print: 'Print / PDF', excel: 'Excel', none2: 'Nothing to show', tapZoom: 'Tap the report to make it big or small',
    dr: 'Design report', byK: 'Work by karigar', karigar: 'Karigar', karigars: 'Karigars', colour: 'Colour', stage: 'Stage', stages: 'Stages', lots: 'Lots', given: 'Given', received: 'Received', withK: 'With karigar', due: 'Due', rejectPct: 'Reject %',
    total: 'Total', pieces: 'Pieces', late: 'Late', days: 'days', prep: 'Checker', chk: 'Production Head', appr: 'Super Admin',
    lead1: 'Design %d: given, received, with karigars and due, by karigar.', leadAll: 'Every design now: pieces given, received, with karigars and due.',
    drNote: 'Figures are live open work (same as the Karigars screen). Reject-per-design and SKC repairs come from Balance BKC in a later pass.',
    xDesign: 'Design', xKarigar: 'Karigar', printed: 'Printed', page: 'Page' },
  hi: { rtype: 'रिपोर्ट', consol: 'संक्षिप्त', detail: 'विस्तृत', design: 'डिज़ाइन', allD: 'सभी डिज़ाइन', print: 'प्रिंट / PDF', excel: 'एक्सेल', none2: 'कुछ नहीं', tapZoom: 'बड़ा या छोटा करने के लिए रिपोर्ट पर दबाएँ',
    dr: 'डिज़ाइन रिपोर्ट', byK: 'कारीगर के हिसाब से काम', karigar: 'कारीगर', karigars: 'कारीगर', colour: 'रंग', stage: 'स्टेज', stages: 'स्टेज', lots: 'लॉट', given: 'दिया', received: 'मिला', withK: 'कारीगर के पास', due: 'बाकी', rejectPct: 'रिजेक्ट %',
    total: 'कुल', pieces: 'पीस', late: 'देर', days: 'दिन', prep: 'जाँचकर्ता', chk: 'प्रोडक्शन हेड', appr: 'सुपर एडमिन',
    lead1: 'डिज़ाइन %d: दिया, मिला, कारीगरों के पास और बाकी, कारीगर के हिसाब से।', leadAll: 'अभी हर डिज़ाइन: दिया, मिला, कारीगरों के पास और बाकी पीस।',
    drNote: 'आँकड़े अभी के खुले काम के हैं (कारीगर स्क्रीन जैसे)। डिज़ाइन-वार रिजेक्ट और SKC मरम्मत आगे Balance BKC से आएँगे।',
    xDesign: 'डिज़ाइन', xKarigar: 'कारीगर', printed: 'प्रिंट', page: 'पेज' },
  bn: { rtype: 'রিপোর্ট', consol: 'সংক্ষিপ্ত', detail: 'বিস্তারিত', design: 'ডিজাইন', allD: 'সব ডিজাইন', print: 'প্রিন্ট / PDF', excel: 'এক্সেল', none2: 'কিছু নেই', tapZoom: 'বড় বা ছোট করতে রিপোর্টে চাপুন',
    dr: 'ডিজাইন রিপোর্ট', byK: 'কারিগর অনুযায়ী কাজ', karigar: 'কারিগর', karigars: 'কারিগর', colour: 'রং', stage: 'স্টেজ', stages: 'স্টেজ', lots: 'লট', given: 'দেওয়া', received: 'এসেছে', withK: 'কারিগরের কাছে', due: 'বাকি', rejectPct: 'বাতিল %',
    total: 'মোট', pieces: 'পিস', late: 'দেরি', days: 'দিন', prep: 'যাচাইকারী', chk: 'প্রোডাকশন হেড', appr: 'সুপার অ্যাডমিন',
    lead1: 'ডিজাইন %d: দেওয়া, এসেছে, কারিগরদের কাছে ও বাকি, কারিগর অনুযায়ী।', leadAll: 'এখন প্রতি ডিজাইন: দেওয়া, এসেছে, কারিগরদের কাছে ও বাকি পিস।',
    drNote: 'হিসাব এখনকার খোলা কাজের (কারিগর স্ক্রিনের মতো)। ডিজাইন-ভিত্তিক বাতিল ও SKC মেরামত পরে Balance BKC থেকে আসবে।',
    xDesign: 'ডিজাইন', xKarigar: 'কারিগর', printed: 'প্রিন্ট', page: 'পাতা' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => Number(v) || 0;
const n0 = (v) => fmtNum(Math.round(num(v)));
const nz = (v) => (num(v) ? n0(v) : '–');
const pcsOf = (o) => { if (!o || typeof o !== 'object') return num(o); let s = 0; for (const k in o) if (k === 'PCS' || k === 'SETS') s += num(o[k]); return s; };

export const drstate = { type: 'consolidated', design: 'ALL', big: false };

let KG = null;
function build(d) { try { KG = d ? karigarCards(d) : { list: [] }; } catch (e) { KG = { list: [] }; } return KG; }
const kList = () => (KG && Array.isArray(KG.list) ? KG.list : []);

// pivot every karigar's lots into one map keyed by design
function designMap() {
  const m = {};
  kList().forEach((o) => (o.lots || []).forEach((l) => {
    const g = pcsOf(l.given), b = pcsOf(l.back), out = pcsOf(l.out), due = num(l.due);
    const r = m[l.d] || { design: l.d, given: 0, received: 0, out: 0, due: 0, lots: 0, late: 0, stages: {}, cols: {}, kar: {}, jobs: [] };
    r.given += g; r.received += b; r.out += out; r.due += due; r.lots += 1; if (l.late) r.late += 1; r.stages[l.stage] = 1;
    if (l.job && !r.jobs.includes(l.job)) r.jobs.push(l.job);
    const k = r.kar[o.n] || { n: o.n, given: 0, received: 0, out: 0, due: 0, lots: 0, late: 0, stages: {} };
    k.given += g; k.received += b; k.out += out; k.due += due; k.lots += 1; if (l.late) k.late += 1; k.stages[l.stage] = 1;
    r.kar[o.n] = k;
    (l.cols || []).forEach((c) => { if (!(num(c.given) || num(c.back) || num(c.out))) return; const cc = r.cols[c.c] || { c: c.c, given: 0, received: 0, out: 0, due: 0 }; cc.given += num(c.given); cc.received += num(c.back); cc.out += num(c.out); cc.due += num(c.due); r.cols[c.c] = cc; });
    m[l.d] = r;
  }));
  return m;
}
const designList = () => Object.values(designMap()).sort((a, b) => (b.out - a.out) || String(a.design).localeCompare(String(b.design)));
const oneDesign = () => designMap()[drstate.design] || null;
const sumRows = (rows, keys) => keys.reduce((o, k) => (o[k] = rows.reduce((a, r) => a + num(r[k]), 0), o), {});

const logoUrl = () => new URL('./ruh-logo.png', document.baseURI).href;
function headHtml(kind, who, leadTxt) {
  return `<header class="rh"><img src="${esc(logoUrl())}" alt="Ruh"><div class="ti"><small>${esc(L('dr'))}</small><h1>${esc(kind)}</h1></div>
    <div class="meta"><b>${esc(who)}</b><span>${esc(fmtDate(new Date().toISOString().slice(0, 10)))}</span></div></header>
    <p class="lead">${esc(leadTxt)}</p>`;
}
const signHtml = () => `<div class="sign"><div><i></i>${esc(L('prep'))}</div><div><i></i>${esc(L('chk'))}</div><div><i></i>${esc(L('appr'))}</div></div>`;
const emptyP = () => `<p class="mut">${esc(L('none2'))}</p>`;
const noteP = () => `<div class="skc"><span class="mut">${esc(L('drNote'))}</span></div>`;

function consolAll() {
  const rows = designList();
  const body = rows.map((r) => `<tr><td class="b">${esc(r.design)}</td><td class="n">${fmtNum(Object.keys(r.kar).length)}</td><td class="n">${fmtNum(r.lots)}</td><td class="n">${n0(r.given)}</td><td class="n">${n0(r.received)}</td><td class="n b">${nz(r.out)}</td><td class="n">${nz(r.due)}</td><td class="n">${r.late ? `<span class="down">${fmtNum(r.late)}</span>` : '–'}</td></tr>`).join('');
  const t = sumRows(rows, ['lots', 'given', 'received', 'out', 'due', 'late']);
  const tot = `<tr class="tot"><td>${esc(L('total'))}</td><td class="n"></td><td class="n">${fmtNum(t.lots)}</td><td class="n">${n0(t.given)}</td><td class="n">${n0(t.received)}</td><td class="n">${n0(t.out)}</td><td class="n">${n0(t.due)}</td><td class="n">${t.late ? fmtNum(t.late) : '–'}</td></tr>`;
  return headHtml(L('consol') + ' — ' + L('allD'), L('allD'), L('leadAll')) + noteP() +
    `<table class="t"><colgroup><col style="width:20%"><col style="width:12%"><col style="width:9%"><col style="width:13%"><col style="width:13%"><col style="width:13%"><col style="width:12%"><col style="width:8%"></colgroup>
    <thead><tr><th>${esc(L('design'))}</th><th class="n">${esc(L('karigars'))}</th><th class="n">${esc(L('lots'))}</th><th class="n">${esc(L('given'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('withK'))}</th><th class="n">${esc(L('due'))}</th><th class="n">${esc(L('late'))}</th></tr></thead>
    <tbody>${body || `<tr><td colspan="8" class="mut">${esc(L('none2'))}</td></tr>`}${rows.length ? tot : ''}</tbody></table>` + signHtml();
}
function detailOne(r) {
  const kars = Object.values(r.kar).sort((a, b) => num(b.out) - num(a.out));
  const krBody = kars.map((k) => `<tr><td class="b">${esc(fmtName(k.n))}</td><td>${esc(Object.keys(k.stages).join(', '))}</td><td class="n">${fmtNum(k.lots)}</td><td class="n">${n0(k.given)}</td><td class="n">${n0(k.received)}</td><td class="n b">${nz(k.out)}</td><td class="n">${nz(k.due)}</td><td class="n">${k.late ? `<span class="down">${fmtNum(k.late)}</span>` : '–'}</td></tr>`).join('');
  const kt = sumRows(kars, ['lots', 'given', 'received', 'out', 'due', 'late']);
  const karTable = `<h2>${esc(L('byK'))}</h2><table class="t"><colgroup><col style="width:24%"><col style="width:20%"><col style="width:9%"><col style="width:12%"><col style="width:12%"><col style="width:12%"><col style="width:11%"><col style="width:8%"></colgroup>
    <thead><tr><th>${esc(L('karigar'))}</th><th>${esc(L('stage'))}</th><th class="n">${esc(L('lots'))}</th><th class="n">${esc(L('given'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('withK'))}</th><th class="n">${esc(L('due'))}</th><th class="n">${esc(L('late'))}</th></tr></thead>
    <tbody>${krBody || `<tr><td colspan="8" class="mut">${esc(L('none2'))}</td></tr>`}<tr class="tot"><td colspan="2">${esc(L('total'))}</td><td class="n">${fmtNum(kt.lots)}</td><td class="n">${n0(kt.given)}</td><td class="n">${n0(kt.received)}</td><td class="n">${n0(kt.out)}</td><td class="n">${n0(kt.due)}</td><td class="n">${kt.late ? fmtNum(kt.late) : '–'}</td></tr></tbody></table>`;
  const cols = Object.values(r.cols).sort((a, b) => num(b.out) - num(a.out));
  const colBody = cols.map((c) => `<tr><td class="b">${esc(fmtName(c.c))}</td><td class="n">${n0(c.given)}</td><td class="n">${n0(c.received)}</td><td class="n b">${nz(c.out)}</td><td class="n">${nz(c.due)}</td></tr>`).join('');
  const colTable = cols.length ? `<h2>${esc(L('colour'))}</h2><table class="t"><colgroup><col style="width:36%"><col style="width:16%"><col style="width:16%"><col style="width:16%"><col style="width:16%"></colgroup>
    <thead><tr><th>${esc(L('colour'))}</th><th class="n">${esc(L('given'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('withK'))}</th><th class="n">${esc(L('due'))}</th></tr></thead><tbody>${colBody}</tbody></table>` : '';
  const figs = `<table class="fig"><thead><tr><th></th><th>${esc(L('given'))}</th><th>${esc(L('received'))}</th><th>${esc(L('withK'))}</th><th>${esc(L('due'))}</th><th>${esc(L('lots'))}</th><th>${esc(L('karigars'))}</th></tr></thead>
    <tbody><tr><th>${esc(L('pieces'))}</th><td>${n0(r.given)}</td><td>${n0(r.received)}</td><td class="hi">${n0(r.out)}</td><td>${n0(r.due)}</td><td>${fmtNum(r.lots)}</td><td>${fmtNum(Object.keys(r.kar).length)}</td></tr></tbody></table>`;
  const jobs = (r.jobs || []).map((j, i) => ({ job: j, label: r.jobs.length > 1 ? (L('lots') + ' ' + (i + 1)) : '' }));
  const inputs = partFlowReportHtml(jobs);
  return headHtml(L('detail'), L('design') + ' ' + r.design, L('lead1').replace('%d', r.design)) + figs + noteP() + karTable + colTable + inputs + signHtml();
}
function docHtml() {
  if (drstate.design === 'ALL') return `<div class="vd">${consolAll()}</div>`;
  const r = oneDesign();
  if (!r) return `<div class="vd">${headHtml(L('detail'), L('design') + ' ' + drstate.design, '')}${emptyP()}</div>`;
  return `<div class="vd">${detailOne(r)}</div>`;
}

const seg = (name, cur, opts) => `<div class="kr-seg"><span class="kr-sl">${esc(name)}</span>${opts.map(([k, v, lbl]) => `<button class="kr-pill${cur === v ? ' on' : ''}" data-drset="${esc(k)}" data-drval="${esc(v)}">${esc(lbl)}</button>`).join('')}</div>`;
export function designReportHtml(d) {
  build(d);
  const designs = designList().map((r) => r.design);
  const head = `<div class="kr-ctrl">
    <div class="kr-seg"><span class="kr-sl">${esc(L('design'))}</span><select id="drd" class="kr-in"><option value="ALL"${drstate.design === 'ALL' ? ' selected' : ''}>${esc(L('allD'))}</option>${designs.map((v) => `<option value="${esc(v)}"${drstate.design === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
    <div class="kr-dl"><button class="btn" id="drprint">${esc(L('print'))}</button><button class="btn" id="drxl">${esc(L('excel'))}</button></div></div>`;
  return SCREEN_CSS + `<style>${DOC_CSS}</style>` + head + `<div class="kr-sheet"><p class="kr-tip" id="drtip" hidden>${esc(L('tapZoom'))}</p><div class="kr-scroll" id="drdoc">${docHtml()}</div></div>`;
}

function xlRows() {
  if (drstate.design === 'ALL') {
    const hd = [L('xDesign'), L('karigars'), L('lots'), L('given'), L('received'), L('withK'), L('due'), L('late')];
    return [hd].concat(designList().map((r) => [r.design, Object.keys(r.kar).length, num(r.lots), Math.round(num(r.given)), Math.round(num(r.received)), Math.round(num(r.out)), Math.round(num(r.due)), num(r.late)]));
  }
  const r = oneDesign(); if (!r) return [[L('xDesign')]];
  const hd = [L('xKarigar'), L('lots'), L('given'), L('received'), L('withK'), L('due'), L('late')];
  return [hd].concat(Object.values(r.kar).sort((a, b) => num(b.out) - num(a.out)).map((k) => [k.n, num(k.lots), Math.round(num(k.given)), Math.round(num(k.received)), Math.round(num(k.out)), Math.round(num(k.due)), num(k.late)]));
}
const fileName = (ext) => `Ruh design report ${drstate.design === 'ALL' ? 'all' : drstate.design} ${new Date().toISOString().slice(0, 10)}.${ext}`.replace(/[\\/:*?"<>|\x00-\x1F]/g, '');
function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function downloadExcel() { saveBlob(xlsxBlob(xlRows(), drstate.design === 'ALL' ? 'Designs' : 'Design ' + drstate.design), fileName('xlsx')); }

function printReport() {
  const who = (drstate.design === 'ALL' ? L('allD') : L('design') + ' ' + drstate.design).replace(/["\\\n]/g, ' ');
  const today = fmtDate(new Date().toISOString().slice(0, 10));
  const page = `@page{size:A4 portrait;margin:14mm 12mm 16mm;
    @bottom-left{content:"Ruh · Shree Balaji · ${L('dr').replace(/["\\]/g, '')} · ${who}";font:7pt Arial,sans-serif;color:#8c7a5e}
    @bottom-right{content:"${L('printed').replace(/["\\]/g, '')} ${today} · ${L('page').replace(/["\\]/g, '')} " counter(page) " / " counter(pages);font:7pt Arial,sans-serif;color:#8c7a5e}}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileName('pdf').replace(/\.pdf$/, ''))}</title><style>${page}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}${DOC_CSS}</style></head><body>${docHtml()}</body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* phone has no print */ } setTimeout(() => f.remove(), 60000); };
  const doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close();
}

const PAGE_W = 680;
export function wireDesignReport(root, redraw) {
  if (drstate.design !== 'ALL') { const r = oneDesign(); if (r) (r.jobs || []).forEach((j) => loadPartFlow(j, redraw)); }   // 16 Dec: load the inputs/journey for this design's lots, then redraw
  root.querySelectorAll('[data-drset]').forEach((b) => b.onclick = () => { const k = b.dataset.drset, v = b.dataset.drval; if (drstate[k] === v) return; drstate[k] = v; redraw(); });
  const d = root.querySelector('#drd'); if (d) d.onchange = () => { drstate.design = d.value; redraw(); };
  const sc = root.querySelector('#drdoc'), vd = sc && sc.firstElementChild, tip = root.querySelector('#drtip');
  if (vd) { const fit = () => { const w = sc.clientWidth, small = w > 0 && w < PAGE_W; if (tip) tip.hidden = !small; vd.style.zoom = small && !drstate.big ? String(w / PAGE_W) : ''; };
    fit(); sc.onclick = () => { if (sc.clientWidth >= PAGE_W) return; drstate.big = !drstate.big; fit(); }; }
  const p = root.querySelector('#drprint'); if (p) p.onclick = printReport;
  const x = root.querySelector('#drxl'); if (x) x.onclick = downloadExcel;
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
