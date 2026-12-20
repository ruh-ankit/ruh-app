// PO → Vendor report. Format approved by Ankit 7 Dec 2026 (A4 sample PDF): both views print A4 portrait, pages grow as needed.
// Consolidated: totals per unit (metres and pieces never added), value, pending by age, delivery time, orders by design,
//   this period against the last, rank against other vendors, signatures.
// Detailed: PO by PO, every item with unit / lot / ordered / received / pending / extra / short / days, and under each item
//   every receipt (date, quantity, GRN, challan, who, issue), returns, short close, rates and remark.
// Bill rate is not shown yet (source to be decided). Rates and value only when the server sends them (rates tick).
import { rpc } from '../../shared/auth.js';
import { xlsxBlob } from '../../shared/xlsx_write.js';
import { saveBlob } from './po_view.js';
import { fmtNum, fmtDate, fmtDay, fmtName, fmtMoney } from '../../shared/format.js';
import { pick } from '../../shared/words.js';
import { DOC_CSS } from './vendor_report_doc.js';

const W = {
  en: { rtype: 'Report', consol: 'Consolidated', detail: 'Detailed', show: 'Show', all: 'All', complete: 'Complete', pending: 'Pending', part: 'Part received', none: 'Not received', short: 'Short closed',
    vendor: 'Vendor', allV: 'All vendors', dates: 'Dates', allTime: 'All time', custom: 'Custom range', from: 'From', to: 'To', go: 'Show report', rateOn: 'Rate on %n of %t lines only', noRate: 'Rate not entered', tapZoom: 'Tap the report to make it big or small', print: 'Print / PDF', excel: 'Excel', loading: 'Loading…', none2: 'Nothing to show',
    vr: 'Vendor report', start: 'Start', showAll: 'Complete and pending', ordered: 'Ordered', received: 'Received', pendingT: 'Pending', extra: 'Extra', shortT: 'Short', returned: 'Returned', fill: 'Fill rate', ontime: 'On time',
    u_MTR: 'Metres', u_PCS: 'Pieces', u_x: 'No unit', value: 'Value', age: 'Pending by age', ageNd: 'Not due yet', ageA: '1–15 days late', ageB: '16–30 days late', ageC: 'Over 30 days',
    time: 'Delivery time', promised: 'Days promised', taken: 'Days taken', diff: 'Difference', days: 'days', byDesign: 'Orders by design', byVendor: 'Orders by vendor',
    design: 'Design', colour: 'Colour', item: 'Item / fabric', uom: 'Unit', lot: 'Lot', status: 'Status', total: 'Total', lines: 'Lines',
    vsLast: 'This period against the last', last: 'Last period', now: 'This period', change: 'Change', better: 'Better', worse: 'Worse', same: 'Same', shortSup: 'Short supply', lateD: 'Days late',
    vsOthers: 'Against other vendors', rank: 'Rank', prep: 'Prepared by', chk: 'Checked by', appr: 'Approved by',
    orderedOn: 'Ordered', due: 'Due', by: 'By', items: 'items', dayCol: 'Days', late: 'late', early: 'early', left: 'left', onDay: 'On day', recOn: 'Received', challan: 'Challan', of: 'of', issue: 'Issue',
    noRec: 'Nothing received yet', retOn: 'Returned', closedOn: 'Short closed', rate: 'Rate', poRate: 'PO', lastRate: 'Last PO', remark: 'Remark', poTotal: 'PO total', page: 'Page', printed: 'Printed',
    lead: '%p still pending. %n lines are over 15 days late.', leadOk: 'Nothing is pending.', leadOn: 'Goods received so far came %o% on time.',
    xPo: 'PO No', xDate: 'PO date', xRec: 'Receipts', xRet: 'Returns', xClosed: 'Short close',
    itemW: 'Item wise', byItem: 'Orders by item', posN: 'POs', itemOne: 'Order by order',
    itemL: 'Item', allI: 'All items', findI: 'Type to search an item', vendorsN: 'Vendors', designsN: 'Designs', cmpV: 'Vendor comparison', usedIn: 'Used in these designs', avgRate: 'Rate', lowRate: 'Lowest rate', highRate: 'Highest rate', rateGap: 'Price difference', vsLow: 'Above lowest', lowest: 'Lowest', coloursN: 'Colours', firstIn: 'First goods in', noItem: 'No such item in this report', perItem: 'Item by item' },
  hi: { rtype: 'रिपोर्ट', consol: 'संक्षिप्त', detail: 'विस्तृत', show: 'दिखाएँ', all: 'सभी', complete: 'पूरे', pending: 'बाकी', part: 'कुछ मिला', none: 'नहीं मिला', short: 'कम में बंद',
    vendor: 'वेंडर', allV: 'सभी वेंडर', dates: 'तारीख़', allTime: 'शुरू से आज तक', custom: 'तारीख़ चुनें', from: 'से', to: 'तक', go: 'रिपोर्ट दिखाएँ', rateOn: 'रेट सिर्फ़ %t में से %n लाइनों पर है', noRate: 'रेट नहीं डाला', tapZoom: 'बड़ा या छोटा करने के लिए रिपोर्ट पर दबाएँ', print: 'प्रिंट / PDF', excel: 'एक्सेल', loading: 'लोड हो रहा…', none2: 'कुछ नहीं',
    vr: 'वेंडर रिपोर्ट', start: 'शुरू', showAll: 'पूरे और बाकी', ordered: 'ऑर्डर', received: 'मिला', pendingT: 'बाकी', extra: 'ज़्यादा', shortT: 'कम', returned: 'वापस', fill: 'कितना आया', ontime: 'समय पर',
    u_MTR: 'मीटर', u_PCS: 'पीस', u_x: 'यूनिट नहीं', value: 'रकम', age: 'बाकी कितना पुराना', ageNd: 'अभी समय है', ageA: '1–15 दिन देर', ageB: '16–30 दिन देर', ageC: '30 दिन से ऊपर',
    time: 'माल आने का समय', promised: 'वादे के दिन', taken: 'लगे दिन', diff: 'फ़र्क', days: 'दिन', byDesign: 'डिज़ाइन के हिसाब से ऑर्डर', byVendor: 'वेंडर के हिसाब से ऑर्डर',
    design: 'डिज़ाइन', colour: 'रंग', item: 'आइटम / कपड़ा', uom: 'यूनिट', lot: 'लॉट', status: 'स्थिति', total: 'कुल', lines: 'लाइनें',
    vsLast: 'यह समय और पिछला समय', last: 'पिछला', now: 'अभी', change: 'बदलाव', better: 'बेहतर', worse: 'ख़राब', same: 'वही', shortSup: 'कम सप्लाई', lateD: 'देर के दिन',
    vsOthers: 'दूसरे वेंडरों के सामने', rank: 'नंबर', prep: 'बनाने वाला', chk: 'जाँचने वाला', appr: 'मंज़ूर करने वाला',
    orderedOn: 'ऑर्डर', due: 'देना था', by: 'किसने', items: 'आइटम', dayCol: 'दिन', late: 'देर', early: 'पहले', left: 'बचे', onDay: 'उसी दिन', recOn: 'मिला', challan: 'चालान', of: 'का', issue: 'गड़बड़ी',
    noRec: 'अभी कुछ नहीं मिला', retOn: 'वापस', closedOn: 'कम में बंद', rate: 'रेट', poRate: 'PO', lastRate: 'पिछला PO', remark: 'नोट', poTotal: 'PO कुल', page: 'पेज', printed: 'प्रिंट',
    lead: '%p अभी बाकी है। %n लाइनें 15 दिन से ज़्यादा देर हैं।', leadOk: 'कुछ बाकी नहीं।', leadOn: 'अब तक आया माल %o% समय पर आया।',
    xPo: 'PO नं', xDate: 'PO तारीख़', xRec: 'रसीदें', xRet: 'वापसी', xClosed: 'कम में बंद',
    itemW: 'आइटम के हिसाब से', byItem: 'आइटम के हिसाब से ऑर्डर', posN: 'PO', itemOne: 'ऑर्डर दर ऑर्डर',
    itemL: 'आइटम', allI: 'सभी आइटम', findI: 'आइटम खोजने के लिए लिखें', vendorsN: 'वेंडर', designsN: 'डिज़ाइन', cmpV: 'वेंडरों की तुलना', usedIn: 'इन डिज़ाइनों में लगता है', avgRate: 'रेट', lowRate: 'सबसे कम रेट', highRate: 'सबसे ज़्यादा रेट', rateGap: 'रेट का फ़र्क', vsLow: 'सबसे कम से ऊपर', lowest: 'सबसे कम', coloursN: 'रंग', firstIn: 'पहला माल आया', noItem: 'इस रिपोर्ट में ऐसा आइटम नहीं', perItem: 'एक-एक आइटम' },
  bn: { rtype: 'রিপোর্ট', consol: 'সংক্ষিপ্ত', detail: 'বিস্তারিত', show: 'দেখান', all: 'সব', complete: 'সম্পূর্ণ', pending: 'বাকি', part: 'কিছু এসেছে', none: 'আসেনি', short: 'কমে বন্ধ',
    vendor: 'ভেন্ডর', allV: 'সব ভেন্ডর', dates: 'তারিখ', allTime: 'শুরু থেকে আজ', custom: 'তারিখ বাছুন', from: 'থেকে', to: 'পর্যন্ত', go: 'রিপোর্ট দেখান', rateOn: 'রেট শুধু %t এর মধ্যে %n লাইনে আছে', noRate: 'রেট দেওয়া নেই', tapZoom: 'বড় বা ছোট করতে রিপোর্টে চাপুন', print: 'প্রিন্ট / PDF', excel: 'এক্সেল', loading: 'লোড হচ্ছে…', none2: 'কিছু নেই',
    vr: 'ভেন্ডর রিপোর্ট', start: 'শুরু', showAll: 'সম্পূর্ণ ও বাকি', ordered: 'অর্ডার', received: 'এসেছে', pendingT: 'বাকি', extra: 'বেশি', shortT: 'কম', returned: 'ফেরত', fill: 'কতটা এসেছে', ontime: 'সময়ে',
    u_MTR: 'মিটার', u_PCS: 'পিস', u_x: 'ইউনিট নেই', value: 'টাকা', age: 'বাকি কত পুরনো', ageNd: 'এখনও সময় আছে', ageA: '১–১৫ দিন দেরি', ageB: '১৬–৩০ দিন দেরি', ageC: '৩০ দিনের বেশি',
    time: 'মাল আসার সময়', promised: 'কথা দেওয়া দিন', taken: 'লেগেছে দিন', diff: 'পার্থক্য', days: 'দিন', byDesign: 'ডিজাইন অনুযায়ী অর্ডার', byVendor: 'ভেন্ডর অনুযায়ী অর্ডার',
    design: 'ডিজাইন', colour: 'রং', item: 'আইটেম / কাপড়', uom: 'ইউনিট', lot: 'লট', status: 'অবস্থা', total: 'মোট', lines: 'লাইন',
    vsLast: 'এই সময় আর আগের সময়', last: 'আগের', now: 'এখন', change: 'বদল', better: 'ভালো', worse: 'খারাপ', same: 'একই', shortSup: 'কম সাপ্লাই', lateD: 'দেরির দিন',
    vsOthers: 'অন্য ভেন্ডরদের তুলনায়', rank: 'স্থান', prep: 'তৈরি করেছেন', chk: 'যাচাই করেছেন', appr: 'অনুমোদন',
    orderedOn: 'অর্ডার', due: 'দেওয়ার কথা', by: 'কে', items: 'আইটেম', dayCol: 'দিন', late: 'দেরি', early: 'আগে', left: 'বাকি', onDay: 'সেই দিনে', recOn: 'এসেছে', challan: 'চালান', of: 'এর', issue: 'সমস্যা',
    noRec: 'এখনও কিছু আসেনি', retOn: 'ফেরত', closedOn: 'কমে বন্ধ', rate: 'রেট', poRate: 'PO', lastRate: 'আগের PO', remark: 'নোট', poTotal: 'PO মোট', page: 'পাতা', printed: 'প্রিন্ট',
    lead: '%p এখনও বাকি। %n লাইন ১৫ দিনের বেশি দেরি।', leadOk: 'কিছু বাকি নেই।', leadOn: 'এ পর্যন্ত আসা মাল %o% সময়ে এসেছে।',
    xPo: 'PO নং', xDate: 'PO তারিখ', xRec: 'রসিদ', xRet: 'ফেরত', xClosed: 'কমে বন্ধ',
    itemW: 'আইটেম অনুযায়ী', byItem: 'আইটেম অনুযায়ী অর্ডার', posN: 'PO', itemOne: 'অর্ডার ধরে',
    itemL: 'আইটেম', allI: 'সব আইটেম', findI: 'আইটেম খুঁজতে লিখুন', vendorsN: 'ভেন্ডর', designsN: 'ডিজাইন', cmpV: 'ভেন্ডরদের তুলনা', usedIn: 'এই ডিজাইনগুলোতে লাগে', avgRate: 'রেট', lowRate: 'সবচেয়ে কম রেট', highRate: 'সবচেয়ে বেশি রেট', rateGap: 'রেটের পার্থক্য', vsLow: 'সবচেয়ে কমের উপরে', lowest: 'সবচেয়ে কম', coloursN: 'রং', firstIn: 'প্রথম মাল এসেছে', noItem: 'এই রিপোর্টে এমন আইটেম নেই', perItem: 'একটি একটি আইটেম' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => Number(v) || 0;
const n2 = (v) => fmtNum(Math.round(num(v) * 100) / 100);
const nz = (v) => (num(v) ? n2(v) : '–');
const dmy = (d) => (d ? fmtDate(d) : '–');
const dm = (d) => (d ? fmtDay(d) : '–');
const money = (v) => fmtMoney(num(v));
const uName = (u) => (u === 'MTR' ? L('u_MTR') : u === 'PCS' ? L('u_PCS') : u === '-' ? L('u_x') : u);
const uShort = (u) => (u === '-' ? '' : String(u || '').toLowerCase());
const ST = { complete: ['complete', 'ok'], short: ['short', 'bad'], part: ['part', 'wait'], none: ['none', 'wait'] };
const stTxt = (s) => L((ST[s] || ST.none)[0]);
const stHtml = (s) => `<span class="st ${(ST[s] || ST.none)[1]}">${esc(stTxt(s))}</span>`;
const pct = (v) => (v == null ? '–' : `${fmtNum(v)}%`);

// The pickers only choose; nothing changes until Show report is pressed (Ankit, 7 Dec 2026). `shown` = what is on the screen now.
export const rstate = { d: null, vendor: 'ALL', from: '', to: '', show: 'all', type: 'consolidated', dates: 'all', busy: false, err: '', shown: null, item: '' };   // item: '' = all items (Item wise view only)
const pickKey = () => [rstate.type, rstate.show, rstate.vendor, rstate.dates, rstate.dates === 'custom' ? rstate.from + '|' + rstate.to : '', rstate.type === 'item' ? itemKey(rstate.item) : ''].join('~');
const shownType = () => (rstate.shown ? rstate.shown.type : rstate.type);
const dirty = () => !rstate.shown || rstate.shown.key !== pickKey();
const canGo = () => rstate.dates !== 'custom' || (rstate.from && rstate.to && rstate.from <= rstate.to);   // audit #48: From is never after To

export async function reportLoad() {
  rstate.busy = true; rstate.err = '';
  const want = { key: pickKey(), type: rstate.type };
  const custom = rstate.dates === 'custom';
  try { rstate.d = await rpc('ruh_po_vendor_report', { p_vendor: rstate.vendor || 'ALL', p_from: custom && rstate.from ? rstate.from : null, p_to: custom && rstate.to ? rstate.to : null, p_show: rstate.show, p_real: false }); }
  catch (e) { rstate.err = 'offline'; }
  if (!rstate.err) rstate.shown = Object.assign(want, { item: rstate.item });
  rstate.busy = false;
}

// ---------- the report itself (same HTML on the screen and on paper) ----------
const logoUrl = () => new URL('./ruh-logo.png', document.baseURI).href;
function leadText(d) {
  const pend = (d.units || []).filter((u) => num(u.pending) > 0).map((u) => `${n2(u.pending)} ${uShort(u.u) || uName(u.u)}`);
  if (!pend.length) return L('leadOk');
  let late = 0; (d.pos || []).forEach((p) => (p.lines || []).forEach((l) => { if (num(l.pending) > 0 && num(l.gap) > 15) late += 1; }));
  const on = d.cur && d.cur.ontime_pct != null ? ' ' + L('leadOn').replace('%o', fmtNum(d.cur.ontime_pct)) : '';
  return L('lead').replace('%p', pend.join(' + ')).replace('%n', fmtNum(late)) + on;
}
function headHtml(d, kind) {
  const period = `${d.from ? dmy(d.from) : L('start')} – ${dmy(d.to)}`;
  return `<header class="rh"><img src="${esc(logoUrl())}" alt="Ruh"><div class="ti"><small>${esc(L('vr'))}</small><h1>${esc(kind)}</h1></div>
    <div class="meta"><b>${esc(d.is_all ? L('allV') : fmtName(d.vendor))}</b><span>${esc(period)}</span><span>${esc(d.show === 'all' ? L('showAll') : L(d.show))}</span></div></header>
    <p class="lead">${esc(leadText(d))}</p>`;
}
function figsHtml(d) {
  const rows = (d.units || []).map((u) => `<tr><th>${esc(uName(u.u))}</th><td>${n2(u.ordered)}</td><td>${n2(u.received)}</td><td class="hi">${n2(u.pending)}</td><td>${n2(u.extra)}</td><td>${n2(u.short)}</td><td>${n2(u.returned)}</td><td>${pct(u.fill)}</td><td>${pct(u.ontime_pct)}</td></tr>`).join('');
  return `<table class="fig"><thead><tr><th></th><th>${esc(L('ordered'))}</th><th>${esc(L('received'))}</th><th>${esc(L('pendingT'))}</th><th>${esc(L('extra'))}</th><th>${esc(L('shortT'))}</th><th>${esc(L('returned'))}</th><th>${esc(L('fill'))}</th><th>${esc(L('ontime'))}</th></tr></thead><tbody>${rows}</tbody></table>`;
}
const signHtml = () => `<div class="sign"><div><i></i>${esc(L('prep'))}</div><div><i></i>${esc(L('chk'))}</div><div><i></i>${esc(L('appr'))}</div></div>`;
const emptyP = () => `<p class="mut">${esc(L('none2'))}</p>`;

function cardsHtml(d) {
  const us = d.units || [], c = d.cur || {};
  const val = d.value ? `<div class="card"><h3>${esc(L('value'))}</h3><dl><dt>${esc(L('ordered'))}</dt><dd>${money(d.value.o)}</dd><dt>${esc(L('received'))}</dt><dd>${money(d.value.r)}</dd><dt>${esc(L('pendingT'))}</dt><dd>${money(d.value.p)}</dd></dl>${d.value.of != null && num(d.value.n) < num(d.value.of) ? `<p class="warn">${esc(L('rateOn').replace('%n', fmtNum(d.value.n)).replace('%t', fmtNum(d.value.of)))}</p>` : ''}</div>` : '';
  const ar = (k, lbl) => `<tr><td>${esc(lbl)}</td>${us.map((u) => `<td>${nz(u[k])}</td>`).join('')}</tr>`;
  const age = `<div class="card"><h3>${esc(L('age'))}</h3><table class="mini"><tr><th></th>${us.map((u) => `<th>${esc(uShort(u.u) || uName(u.u))}</th>`).join('')}</tr>${ar('age_nd', L('ageNd'))}${ar('age_a', L('ageA'))}${ar('age_b', L('ageB'))}${ar('age_c', L('ageC'))}</table></div>`;
  const df = c.promised != null && c.taken != null ? num(c.taken) - num(c.promised) : null;
  const time = `<div class="card"><h3>${esc(L('time'))}</h3><dl><dt>${esc(L('promised'))}</dt><dd>${c.promised == null ? '–' : fmtNum(c.promised)}</dd><dt>${esc(L('taken'))}</dt><dd>${c.taken == null ? '–' : fmtNum(c.taken)}</dd>
    <dt>${esc(L('diff'))}</dt><dd>${df == null ? '–' : `${df > 0 ? '+' : ''}${fmtNum(df)} ${esc(L('days'))}`}</dd></dl></div>`;
  return `<div class="three${val ? '' : ' two3'}">${val}${age}${time}</div>`;
}
function totRows(d, lead) {
  return (d.units || []).map((u) => `<tr class="tot"><td colspan="${lead}">${esc(L('total'))} · ${esc(uName(u.u))}</td><td class="n">${n2(u.ordered)}</td><td class="n">${n2(u.received)}</td><td class="n">${n2(u.pending)}</td><td class="n">${n2(u.extra)}</td><td class="n">${n2(u.short)}</td><td></td></tr>`).join('');
}
function designTable(d) {
  const rows = d.consolidated || [];
  const one = (x) => `<tr><td class="b">${esc(x.design)}</td><td>${esc(fmtName(x.colour))}</td><td>${esc(fmtName(x.item))}</td><td>${esc(x.u || x.uom)}</td><td class="n">${nz(x.lot)}</td><td class="n">${n2(x.ordered)}</td><td class="n">${nz(x.received)}</td><td class="n b">${nz(x.pending)}</td><td class="n">${nz(x.extra)}</td><td class="n">${nz(x.short)}</td><td>${stHtml(x.status)}</td></tr>`;
  const done = rows.filter((x) => num(x.pending) <= 0), pend = rows.filter((x) => num(x.pending) > 0);
  const grp = (lbl, list) => (list.length ? `<tr class="grp"><td colspan="11">${esc(lbl)}</td></tr>${list.map(one).join('')}` : '');
  return `<h2>${esc(L('byDesign'))}</h2>${rows.length ? `<table class="t"><colgroup><col style="width:8%"><col style="width:10%"><col style="width:20%"><col style="width:6%"><col style="width:6%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:6%"><col style="width:6%"><col style="width:11%"></colgroup>
    <thead><tr><th>${esc(L('design'))}</th><th>${esc(L('colour'))}</th><th>${esc(L('item'))}</th><th>${esc(L('uom'))}</th><th class="n">${esc(L('lot'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th><th class="n">${esc(L('extra'))}</th><th class="n">${esc(L('shortT'))}</th><th>${esc(L('status'))}</th></tr></thead>
    <tbody>${grp(L('complete'), done)}${grp(L('pending'), pend)}${totRows(d, 5)}</tbody></table>` : emptyP()}`;
}
function vendorTable(d) {
  const rows = d.by_vendor || [];
  return `<h2>${esc(L('byVendor'))}</h2>${rows.length ? `<table class="t"><colgroup><col style="width:30%"><col style="width:9%"><col style="width:8%"><col style="width:11%"><col style="width:11%"><col style="width:11%"><col style="width:7%"><col style="width:7%"><col style="width:6%"></colgroup>
    <thead><tr><th>${esc(L('vendor'))}</th><th>${esc(L('uom'))}</th><th class="n">${esc(L('lines'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th><th class="n">${esc(L('extra'))}</th><th class="n">${esc(L('shortT'))}</th><th class="n">${esc(L('ontime'))}</th></tr></thead>
    <tbody>${rows.map((v) => `<tr><td class="b">${esc(fmtName(v.vendor || '–'))}</td><td>${esc(v.u)}</td><td class="n">${fmtNum(v.lines)}</td><td class="n">${n2(v.ordered)}</td><td class="n">${nz(v.received)}</td><td class="n b">${nz(v.pending)}</td><td class="n">${nz(v.extra)}</td><td class="n">${nz(v.short)}</td><td class="n">${pct(v.ontime_pct)}</td></tr>`).join('')}</tbody></table>` : emptyP()}`;
}
function compareHtml(d) {
  const c = d.cur || {}, p = d.prev;
  const row = (lbl, a, b, moreIsGood, unit) => { const ok = a == null || b == null ? null : num(b) === num(a) ? 0 : (num(b) > num(a)) === moreIsGood ? 1 : -1;
    return `<tr><td>${esc(lbl)}</td><td class="n">${a == null ? '–' : fmtNum(a) + unit}</td><td class="n">${b == null ? '–' : fmtNum(b) + unit}</td><td class="n ${ok === 1 ? 'up' : ok === -1 ? 'down' : ''}">${ok == null ? '–' : esc(L(ok === 1 ? 'better' : ok === -1 ? 'worse' : 'same'))}</td></tr>`; };
  const last = p ? `<div><h2>${esc(L('vsLast'))}</h2><table class="t cmp"><thead><tr><th></th><th class="n">${esc(L('last'))}</th><th class="n">${esc(L('now'))}</th><th class="n">${esc(L('change'))}</th></tr></thead><tbody>
    ${row(L('ontime'), p.ontime_pct, c.ontime_pct, true, '%')}${row(L('fill'), p.fill, c.fill, true, '%')}${row(L('shortSup'), p.short_pct, c.short_pct, false, '%')}${row(L('taken'), p.taken, c.taken, false, '')}</tbody></table></div>` : '';
  const rk = (d.rank || []).length > 1 ? `<div><h2>${esc(L('vsOthers'))}</h2><table class="t cmp"><thead><tr><th>${esc(L('rank'))}</th><th>${esc(L('vendor'))}</th><th class="n">${esc(L('ontime'))}</th><th class="n">${esc(L('shortT'))}</th><th class="n">${esc(L('lateD'))}</th></tr></thead><tbody>
    ${d.rank.map((r) => `<tr class="${r.me ? 'me' : ''}"><td>${fmtNum(r.rank)}</td><td>${esc(fmtName(r.vendor))}</td><td class="n">${pct(r.ontime_pct)}</td><td class="n">${pct(r.short_pct)}</td><td class="n">${r.late_days == null ? '–' : fmtNum(r.late_days)}</td></tr>`).join('')}</tbody></table></div>` : '';
  return last || rk ? `<div class="two${last && rk ? '' : ' one'}">${last}${rk}</div>` : '';
}
function consolidatedHtml(d) {
  return headHtml(d, L('consol')) + figsHtml(d) + cardsHtml(d) + (d.is_all ? vendorTable(d) : designTable(d)) + compareHtml(d) + signHtml();
}

function gapHtml(l) {
  const g = l.gap; if (g == null) return '–';
  if (num(l.pending) > 0) return g > 0 ? `<span class="down">${fmtNum(g)} ${esc(L('late'))}</span>` : `${fmtNum(-g)} ${esc(L('left'))}`;
  return g > 0 ? `<span class="down">${fmtNum(g)} ${esc(L('late'))}</span>` : g < 0 ? `<span class="up">${fmtNum(-g)} ${esc(L('early'))}</span>` : esc(L('onDay'));
}
function gapTxt(l) {
  const g = l.gap; if (g == null) return '';
  if (num(l.pending) > 0) return g > 0 ? `${g} ${L('late')}` : `${-g} ${L('left')}`;
  return g > 0 ? `${g} ${L('late')}` : g < 0 ? `${-g} ${L('early')}` : L('onDay');
}
const SEP = ' &nbsp;·&nbsp; ';
function notesOf(d, l) {
  const u = uShort(l.uom), out = [];
  (l.rec || []).forEach((r) => out.push([`<b>${esc(L('recOn'))} ${dm(r.d)}</b> &nbsp;${n2(r.qty)} ${esc(u)}`, r.grn ? esc(r.grn) : '', r.ch ? `${esc(L('challan'))} ${esc(r.ch)}${r.chd ? ' · ' + dm(r.chd) : ''}` : '',
    r.by ? `${esc(L('by'))} ${esc(fmtName(r.by))}` : '', r.issue ? `<span class="down">${esc(L('issue'))}: ${esc(r.issue)}</span>` : ''].filter(Boolean).join(SEP)));
  if (!(l.rec || []).length && num(l.received) <= 0) out.push(esc(L('noRec')));
  (l.ret || []).forEach((r) => out.push([`<b>${esc(L('retOn'))} ${dm(r.d)}</b> &nbsp;${n2(r.qty)} ${esc(u)}`, r.why ? esc(r.why) : ''].filter(Boolean).join(SEP)));
  (l.closed || []).forEach((r) => out.push([`<b>${esc(L('closedOn'))} ${dm(r.d)}</b> &nbsp;${n2(r.qty)} ${esc(u)}`, r.why ? esc(r.why) : ''].filter(Boolean).join(SEP)));
  if (d.rates && !(num(l.rate) > 0)) out.push(`<span class="down">${esc(L('noRate'))}</span>`);
  else if (l.rate != null) out.push([`<b>${esc(L('rate'))}</b> &nbsp;${esc(L('poRate'))} ${money(l.rate)}`, l.last_rate != null ? `${esc(L('lastRate'))} ${money(l.last_rate)}` : ''].filter(Boolean).join(SEP));
  if (l.remark) out.push(`<b>${esc(L('remark'))}</b> &nbsp;${esc(l.remark)}`);
  return out;
}
function poHtml(d, p) {
  const body = (p.lines || []).map((l, i) => `<tr class="ln"><td>${i + 1}</td><td class="b">${esc(l.design)}</td><td>${esc(fmtName(l.colour))}</td><td>${esc(fmtName(l.item))}</td><td>${esc(l.uom)}</td><td class="n">${nz(l.lot)}</td><td class="n">${n2(l.ordered)}</td>
      <td class="n">${nz(l.received)}</td><td class="n b">${nz(l.pending)}</td><td class="n">${nz(l.extra)}</td><td class="n">${nz(l.short)}</td><td class="n">${gapHtml(l)}</td></tr>
    <tr class="nt"><td></td><td colspan="11">${notesOf(d, l).join('<br>')}</td></tr>`).join('');
  const us = [...new Set((p.lines || []).map((l) => l.uom))];
  const tots = us.map((u) => { const ls = p.lines.filter((l) => l.uom === u), s = (k) => ls.reduce((a, l) => a + num(l[k]), 0);
    return `<tr class="tot"><td colspan="6">${esc(L('poTotal'))} · ${esc(uName(u))}</td><td class="n">${n2(s('ordered'))}</td><td class="n">${n2(s('received'))}</td><td class="n">${n2(s('pending'))}</td><td class="n">${n2(s('extra'))}</td><td class="n">${n2(s('short'))}</td><td></td></tr>`; }).join('');
  return `<div class="po"><div class="ph"><b>PO ${esc(p.po || '–')}</b>${d.is_all && p.vendor ? `<span class="b">${esc(fmtName(p.vendor))}</span>` : ''}<span>${esc(L('orderedOn'))} ${dm(p.date)}</span><span>${esc(L('due'))} ${dm(p.due)}</span>
      ${p.by ? `<span>${esc(L('by'))} ${esc(fmtName(p.by))}</span>` : ''}<span>${fmtNum(p.items)} ${esc(L('items'))}</span>${num(p.value) > 0 ? `<span>${money(p.value)}</span>` : ''}<em>${p.done ? stHtml('complete') : `<span class="st wait">${esc(L('pending'))}</span>`}</em></div>
    <table class="t"><colgroup><col style="width:4%"><col style="width:8%"><col style="width:10%"><col style="width:20%"><col style="width:6%"><col style="width:6%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:6%"><col style="width:6%"><col style="width:7%"></colgroup>
    <thead><tr><th>#</th><th>${esc(L('design'))}</th><th>${esc(L('colour'))}</th><th>${esc(L('item'))}</th><th>${esc(L('uom'))}</th><th class="n">${esc(L('lot'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th><th class="n">${esc(L('extra'))}</th><th class="n">${esc(L('shortT'))}</th><th class="n">${esc(L('dayCol'))}</th></tr></thead>
    <tbody>${body}${tots}</tbody></table></div>`;
}
function detailedHtml(d) {
  const pos = d.pos || [];
  return headHtml(d, L('detail')) + figsHtml(d) + (pos.length ? pos.map((p) => poHtml(d, p)).join('') : emptyP()) + signHtml();
}

// ---------- Item wise (Ankit 20 Dec 2026): the same order lines, grouped by item / fabric. Metres and pieces are never added together,
// so one item bought in two units is two groups. Most pending first. Built on the phone from the lines the report already carries. ----------
export function itemGroups(d) {
  const map = new Map();
  (d.pos || []).forEach((p) => (p.lines || []).forEach((l) => {
    const item = String(l.item || '').trim() || '–', u = l.uom || '-', k = item.toUpperCase() + '|' + u;
    let g = map.get(k); if (!g) { g = { item, u, lines: 0, pos: new Set(), ordered: 0, received: 0, pending: 0, extra: 0, short: 0, rows: [] }; map.set(k, g); }
    g.lines += 1; g.pos.add(p.po || ''); ['ordered', 'received', 'pending', 'extra', 'short'].forEach((f) => { g[f] += num(l[f]); });
    g.rows.push({ p, l });
  }));
  const out = [...map.values()];
  out.forEach((g) => { g.npo = g.pos.size; delete g.pos; g.rows.sort((a, b) => String(a.p.date || '').localeCompare(String(b.p.date || '')) || String(a.p.po || '').localeCompare(String(b.p.po || ''))); });
  return out.sort((a, b) => (b.pending > 0) - (a.pending > 0) || b.pending - a.pending || a.item.localeCompare(b.item) || a.u.localeCompare(b.u));
}
const itemKey = (v) => String(v || '').trim().toUpperCase();
const dayN = (a, b) => (a && b ? Math.round((new Date(String(b).slice(0, 10)) - new Date(String(a).slice(0, 10))) / 86400000) : null);
const avg = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
/** one item's analysis: who supplies it, in how many days, at what rate, and which designs use it */
export function itemStudy(d, g) {
  const V = new Map(), D = new Map();
  g.rows.forEach(({ p, l }) => {
    const vn = p.vendor || d.vendor || '–', dn = l.design || '–';
    let v = V.get(vn); if (!v) { v = { vendor: vn, pos: new Set(), lines: 0, ordered: 0, received: 0, pending: 0, rq: 0, rv: 0, last: null, lastAt: '', prom: [], first: [], took: [], on: 0, got: 0 }; V.set(vn, v); }
    v.pos.add(p.po || ''); v.lines += 1; v.ordered += num(l.ordered); v.received += num(l.received); v.pending += num(l.pending);
    if (num(l.rate) > 0) { v.rq += num(l.ordered) || 1; v.rv += num(l.rate) * (num(l.ordered) || 1); if (String(p.date || '') >= v.lastAt) { v.lastAt = String(p.date || ''); v.last = num(l.rate); } }
    const pr = dayN(p.date, p.due); if (pr != null) v.prom.push(pr);
    const ds = (l.rec || []).map((r) => String(r.d || '').slice(0, 10)).filter(Boolean).sort();
    if (ds.length) { const f = dayN(p.date, ds[0]), t = dayN(p.date, ds[ds.length - 1]); if (f != null) v.first.push(f); if (t != null) v.took.push(t); v.got += 1; if (p.due && ds[ds.length - 1] <= String(p.due).slice(0, 10)) v.on += 1; }
    let x = D.get(dn); if (!x) { x = { design: dn, cols: new Set(), vendors: new Set(), lines: 0, ordered: 0, received: 0, pending: 0 }; D.set(dn, x); }
    x.cols.add(itemKey(l.colour)); x.vendors.add(vn); x.lines += 1; x.ordered += num(l.ordered); x.received += num(l.received); x.pending += num(l.pending);
  });
  const vendors = [...V.values()].map((v) => ({ vendor: v.vendor, npo: v.pos.size, lines: v.lines, ordered: v.ordered, received: v.received, pending: v.pending,
    rate: v.rq ? Math.round((v.rv / v.rq) * 100) / 100 : null, last: v.last, promised: avg(v.prom), first: avg(v.first), taken: avg(v.took), ontime: v.got ? Math.round((v.on / v.got) * 100) : null }));
  const rated = vendors.filter((v) => v.rate != null), low = rated.length ? Math.min(...rated.map((v) => v.rate)) : null, high = rated.length ? Math.max(...rated.map((v) => v.rate)) : null;
  vendors.forEach((v) => { v.over = v.rate != null && low != null ? Math.round((v.rate - low) * 100) / 100 : null; v.overPct = v.over != null && low > 0 ? Math.round((v.over / low) * 1000) / 10 : null; });
  vendors.sort((a, b) => (a.rate == null) - (b.rate == null) || (a.rate || 0) - (b.rate || 0) || b.ordered - a.ordered || a.vendor.localeCompare(b.vendor));
  const designs = [...D.values()].map((x) => ({ design: x.design, cols: x.cols.size, vendors: [...x.vendors].sort(), lines: x.lines, ordered: x.ordered, received: x.received, pending: x.pending }))
    .sort((a, b) => b.ordered - a.ordered || String(a.design).localeCompare(String(b.design)));
  return { vendors, designs, low, high, lowV: low == null ? '' : rated.find((v) => v.rate === low).vendor, highV: high == null ? '' : rated.find((v) => v.rate === high).vendor,
    gap: low != null && high != null ? Math.round((high - low) * 100) / 100 : null, gapPct: low > 0 && high != null ? Math.round(((high - low) / low) * 1000) / 10 : null };
}
const dnum = (v) => (v == null ? '–' : fmtNum(v));
function itemBlock(d, g, full) {
  const st = itemStudy(d, g), rt = !!d.rates, u = uShort(g.u);
  const card = (h, rows) => `<div class="card"><h3>${esc(h)}</h3><dl>${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${b}</dd>`).join('')}</dl></div>`;
  const cards = `<div class="three${rt ? '' : ' two3'}">${card(L('itemL'), [[L('vendorsN'), fmtNum(st.vendors.length)], [L('designsN'), fmtNum(st.designs.length)], [L('posN'), fmtNum(g.npo)]])}
    ${card(uName(g.u), [[L('ordered'), n2(g.ordered)], [L('received'), n2(g.received)], [L('pendingT'), n2(g.pending)]])}
    ${rt ? card(L('rateGap'), st.low == null ? [[L('noRate'), '–']] : [[L('lowRate'), `${money(st.low)}<br><small>${esc(fmtName(st.lowV))}</small>`], [L('highRate'), `${money(st.high)}<br><small>${esc(fmtName(st.highV))}</small>`], [L('rateGap'), st.gap ? `<span class="down">${money(st.gap)}${st.gapPct != null ? ` · ${fmtNum(st.gapPct)}%` : ''}</span>` : '–']]) : ''}</div>`;
  const vt = `<h2>${esc(L('cmpV'))}</h2><table class="t" data-itven><thead><tr><th style="width:${rt ? 22 : 30}%">${esc(L('vendor'))}</th><th class="n">${esc(L('posN'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th>
      ${rt ? `<th class="n">${esc(L('avgRate'))}</th><th class="n">${esc(L('lastRate'))}</th><th class="n">${esc(L('vsLow'))}</th>` : ''}<th class="n">${esc(L('promised'))}</th><th class="n">${esc(L('firstIn'))}</th><th class="n">${esc(L('taken'))}</th><th class="n">${esc(L('ontime'))}</th></tr></thead>
    <tbody>${st.vendors.map((v) => `<tr><td class="b">${esc(fmtName(v.vendor))}</td><td class="n">${fmtNum(v.npo)}</td><td class="n">${n2(v.ordered)}</td><td class="n">${nz(v.received)}</td><td class="n b">${nz(v.pending)}</td>
      ${rt ? `<td class="n b">${v.rate == null ? '–' : money(v.rate)}</td><td class="n">${v.last == null ? '–' : money(v.last)}</td><td class="n">${v.over == null ? '–' : v.over > 0 ? `<span class="down">+${money(v.over)}${v.overPct != null ? ` · ${fmtNum(v.overPct)}%` : ''}</span>` : `<span class="up">${esc(L('lowest'))}</span>`}</td>` : ''}
      <td class="n">${dnum(v.promised)}</td><td class="n">${dnum(v.first)}</td><td class="n">${v.taken == null ? '–' : v.promised != null && v.taken > v.promised ? `<span class="down">${fmtNum(v.taken)}</span>` : fmtNum(v.taken)}</td><td class="n">${pct(v.ontime)}</td></tr>`).join('')}</tbody></table>`;
  const dt = `<h2>${esc(L('usedIn'))}</h2><table class="t" data-itdes><thead><tr><th style="width:12%">${esc(L('design'))}</th><th class="n">${esc(L('coloursN'))}</th><th class="n">${esc(L('lines'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th><th style="width:38%">${esc(L('vendor'))}</th></tr></thead>
    <tbody>${st.designs.map((x) => `<tr><td class="b">${esc(x.design)}</td><td class="n">${fmtNum(x.cols)}</td><td class="n">${fmtNum(x.lines)}</td><td class="n">${n2(x.ordered)}</td><td class="n">${nz(x.received)}</td><td class="n b">${nz(x.pending)}</td><td>${esc(x.vendors.map(fmtName).join(', '))}</td></tr>`).join('')}</tbody></table>`;
  const ord = full ? `<h2>${esc(L('itemOne'))}</h2><table class="t" data-itord><thead><tr><th>${esc(L('xPo'))}</th><th style="width:17%">${esc(L('vendor'))}</th><th>${esc(L('orderedOn'))}</th><th>${esc(L('design'))}</th><th>${esc(L('colour'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th>${rt ? `<th class="n">${esc(L('rate'))}</th>` : ''}<th class="n">${esc(L('dayCol'))}</th></tr></thead>
    <tbody>${g.rows.map(({ p, l }) => `<tr><td class="b">${esc(p.po || '–')}</td><td>${esc(fmtName(p.vendor || d.vendor || '–'))}</td><td>${dm(p.date)}</td><td>${esc(l.design)}</td><td>${esc(fmtName(l.colour))}</td><td class="n">${n2(l.ordered)}</td><td class="n">${nz(l.received)}</td><td class="n b">${nz(l.pending)}</td>${rt ? `<td class="n">${num(l.rate) > 0 ? money(l.rate) : '–'}</td>` : ''}<td class="n">${gapHtml(l)}</td></tr>`).join('')}</tbody></table>` : '';
  return `<div class="po" data-itgrp><div class="ph"><b>${esc(fmtName(g.item))}</b><span class="b">${esc(uName(g.u))}</span><span>${fmtNum(g.lines)} ${esc(L('lines'))}</span><em>${g.pending > 0 ? `<span class="st wait">${esc(L('pending'))} ${n2(g.pending)} ${esc(u)}</span>` : stHtml('complete')}</em></div>${cards}${vt}${dt}${ord}</div>`;
}
const shownItem = () => (rstate.shown ? rstate.shown.item : rstate.item);
function itemHtml(d) {
  const all = itemGroups(d), want = itemKey(shownItem()), gs = want ? all.filter((g) => itemKey(g.item) === want) : all;
  const head = headHtml(d, want && gs.length ? `${L('itemW')} · ${fmtName(gs[0].item)}` : L('itemW'));
  if (want) return head + (gs.length ? gs.map((g) => itemBlock(d, g, true)).join('') : `<p class="mut">${esc(L('noItem'))}</p>`) + signHtml();
  const rt = !!d.rates, sts = gs.map((g) => itemStudy(d, g));
  const sum = `<h2>${esc(L('byItem'))}</h2>${gs.length ? `<table class="t" data-itsum><thead><tr><th style="width:${rt ? 24 : 32}%">${esc(L('item'))}</th><th>${esc(L('uom'))}</th><th class="n">${esc(L('vendorsN'))}</th><th class="n">${esc(L('designsN'))}</th><th class="n">${esc(L('posN'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('received'))}</th><th class="n">${esc(L('pendingT'))}</th>${rt ? `<th class="n">${esc(L('lowRate'))}</th><th class="n">${esc(L('highRate'))}</th>` : ''}</tr></thead>
    <tbody>${gs.map((g, i) => `<tr data-itrow><td class="b">${esc(fmtName(g.item))}</td><td>${esc(g.u)}</td><td class="n">${fmtNum(sts[i].vendors.length)}</td><td class="n">${fmtNum(sts[i].designs.length)}</td><td class="n">${fmtNum(g.npo)}</td><td class="n">${n2(g.ordered)}</td><td class="n">${nz(g.received)}</td><td class="n b">${nz(g.pending)}</td>${rt ? `<td class="n">${sts[i].low == null ? '–' : money(sts[i].low)}</td><td class="n">${sts[i].high == null || sts[i].high === sts[i].low ? '–' : `<span class="down">${money(sts[i].high)}</span>`}</td>` : ''}</tr>`).join('')}
    ${(d.units || []).map((u) => `<tr class="tot"><td colspan="5">${esc(L('total'))} · ${esc(uName(u.u))}</td><td class="n">${n2(u.ordered)}</td><td class="n">${n2(u.received)}</td><td class="n">${n2(u.pending)}</td>${rt ? '<td></td><td></td>' : ''}</tr>`).join('')}</tbody></table>` : emptyP()}`;
  return head + figsHtml(d) + sum + (gs.length ? `<h2>${esc(L('perItem'))}</h2>${gs.map((g) => itemBlock(d, g, false)).join('')}` : '') + signHtml();
}
const docHtml = (d) => `<div class="vd">${shownType() === 'detailed' ? detailedHtml(d) : shownType() === 'item' ? itemHtml(d) : consolidatedHtml(d)}</div>`;

// ---------- screen ----------
const itemNames = (d) => { const m = new Map(); itemGroups(d || {}).forEach((g) => { if (!m.has(itemKey(g.item))) m.set(itemKey(g.item), fmtName(g.item)); }); return [...m.values()].sort((a, b) => a.localeCompare(b)); };
const seg = (name, cur, opts) => `<div class="vr-seg"><span class="vr-sl">${esc(name)}</span>${opts.map(([k, v, lbl]) => `<button class="vr-pill${cur === v ? ' on' : ''}" data-rset="${esc(k)}" data-rval="${esc(v)}">${esc(lbl)}</button>`).join('')}</div>`;
export function reportHtml() {
  const d = rstate.d, vlist = d && Array.isArray(d.vendors) ? d.vendors : [], stale = dirty();
  const head = `<div class="vr-ctrl">
    ${seg(L('rtype'), rstate.type, [['type', 'consolidated', L('consol')], ['type', 'detailed', L('detail')], ['type', 'item', L('itemW')]])}
    ${seg(L('show'), rstate.show, [['show', 'all', L('all')], ['show', 'complete', L('complete')], ['show', 'pending', L('pending')]])}
    <div class="vr-seg"><span class="vr-sl">${esc(L('vendor'))}</span><select id="vrv" class="vr-in"><option value="ALL"${rstate.vendor === 'ALL' ? ' selected' : ''}>${esc(L('allV'))}</option>${vlist.map((v) => `<option value="${esc(v)}"${rstate.vendor === v ? ' selected' : ''}>${esc(fmtName(v))}</option>`).join('')}</select></div>
    ${rstate.type === 'item' ? `<div class="vr-seg"><span class="vr-sl">${esc(L('itemL'))}</span><input id="vri" class="vr-in" list="vril" placeholder="${esc(L('allI'))}" title="${esc(L('findI'))}" value="${esc(rstate.item)}" autocomplete="off"><datalist id="vril">${itemNames(d).map((n) => `<option value="${esc(n)}">`).join('')}</datalist>${rstate.item ? `<button class="vr-pill" id="vria">${esc(L('allI'))}</button>` : ''}</div>` : ''}
    ${seg(L('dates'), rstate.dates, [['dates', 'all', L('allTime')], ['dates', 'custom', L('custom')]])}
    ${rstate.dates === 'custom' ? `<div class="vr-seg"><span class="vr-sl">${esc(L('from'))}</span><input id="vrf" type="date" class="vr-in" value="${esc(rstate.from)}"><span class="vr-sl">${esc(L('to'))}</span><input id="vrt" type="date" class="vr-in" value="${esc(rstate.to)}"></div>` : ''}
    <div class="vr-dl"><button class="btn-main vr-go${stale ? ' need' : ''}" id="vrgo"${rstate.busy || !canGo() ? ' disabled' : ''}>${esc(L(rstate.busy ? 'loading' : 'go'))}</button>
      <button class="btn" id="vrprint"${d && !stale ? '' : ' disabled'}>${esc(L('print'))}</button><button class="btn" id="vrxl"${d && !stale ? '' : ' disabled'}>${esc(L('excel'))}</button></div></div>`;
  if (!d) return SCREEN_CSS + head + `<div class="vr-sheet"><p class="mut">${esc(L(rstate.busy ? 'loading' : 'none2'))}</p></div>`;
  return SCREEN_CSS + `<style>${DOC_CSS}</style>` + head + `<div class="vr-sheet${stale ? ' old' : ''}"><p class="vr-tip" id="vrtip" hidden>${esc(L('tapZoom'))}</p><div class="vr-scroll" id="vrdoc">${docHtml(d)}</div></div>`;
}

// ---------- Excel (the view on the screen) ----------
function xlRows(d) {
  if (shownType() === 'item') {
    const hi = [L('item'), L('uom'), L('xPo'), L('vendor'), L('xDate'), L('due'), L('design'), L('colour'), L('lot'), L('ordered'), L('received'), L('pendingT'), L('extra'), L('shortT'), L('dayCol'), L('status')].concat(d.rates ? [L('rate')] : []);
    const rows = [];
    itemGroups(d).filter((g) => !itemKey(shownItem()) || itemKey(g.item) === itemKey(shownItem())).forEach((g) => { g.rows.forEach(({ p, l }) => rows.push([g.item, g.u, p.po || '', p.vendor || '', p.date || '', p.due || '', l.design || '', l.colour || '', num(l.lot), num(l.ordered), num(l.received), num(l.pending), num(l.extra), num(l.short), gapTxt(l), stTxt(l.status)].concat(d.rates ? [num(l.rate) > 0 ? num(l.rate) : ''] : [])));
      rows.push([`${L('total')} ${g.item}`, g.u, '', '', '', '', '', '', '', g.ordered, g.received, g.pending, g.extra, g.short, '', ''].concat(d.rates ? [''] : [])); });
    return [hi].concat(rows);
  }
  if (shownType() === 'detailed') {
    const hd = [L('xPo'), L('vendor'), L('xDate'), L('due'), L('by'), L('design'), L('colour'), L('item'), L('uom'), L('lot'), L('ordered'), L('received'), L('pendingT'), L('extra'), L('shortT'), L('dayCol'), L('status'), L('xRec'), L('xRet'), L('xClosed')]
      .concat(d.rates ? [L('rate'), L('lastRate')] : []).concat([L('remark')]);
    const rows = [];
    (d.pos || []).forEach((p) => (p.lines || []).forEach((l) => {
      const rec = (l.rec || []).map((r) => [r.d, n2(r.qty), r.grn, r.ch ? `${L('challan')} ${r.ch}` : '', r.by, r.issue].filter(Boolean).join(' · ')).join(' | ');
      const ret = (l.ret || []).map((r) => [r.d, n2(r.qty), r.why].filter(Boolean).join(' · ')).join(' | ');
      const cl = (l.closed || []).map((r) => [r.d, n2(r.qty), r.why].filter(Boolean).join(' · ')).join(' | ');
      rows.push([p.po || '', p.vendor || '', p.date || '', p.due || '', p.by || '', l.design || '', l.colour || '', l.item || '', l.uom || '', num(l.lot), num(l.ordered), num(l.received), num(l.pending), num(l.extra), num(l.short), gapTxt(l), stTxt(l.status), rec, ret, cl]
        .concat(d.rates ? [num(l.rate) > 0 ? num(l.rate) : '', l.last_rate == null ? '' : num(l.last_rate)] : []).concat([l.remark || '']));
    }));
    return [hd].concat(rows);
  }
  if (d.is_all) {
    const hv = [L('vendor'), L('uom'), L('lines'), L('ordered'), L('received'), L('pendingT'), L('extra'), L('shortT'), L('ontime')];
    return [hv].concat((d.by_vendor || []).map((v) => [v.vendor || '', v.u || '', num(v.lines), num(v.ordered), num(v.received), num(v.pending), num(v.extra), num(v.short), v.ontime_pct == null ? '' : num(v.ontime_pct)]));
  }
  const hc = [L('design'), L('colour'), L('item'), L('uom'), L('lot'), L('ordered'), L('received'), L('pendingT'), L('extra'), L('shortT'), L('status')];
  const rc = (d.consolidated || []).map((x) => [x.design || '', x.colour || '', x.item || '', x.u || x.uom || '', num(x.lot), num(x.ordered), num(x.received), num(x.pending), num(x.extra), num(x.short), stTxt(x.status)]);
  const tt = (d.units || []).map((u) => [`${L('total')} ${uName(u.u)}`, '', '', u.u, '', num(u.ordered), num(u.received), num(u.pending), num(u.extra), num(u.short), '']);
  return [hc].concat(rc).concat(tt);
}
const fileName = (d, ext) => `Ruh vendor report ${d.is_all ? 'all vendors' : fmtName(d.vendor)} ${shownType()} ${String(d.to || '').slice(0, 10)}.${ext}`.replace(/[\\/:*?"<>|\x00-\x1F]/g, '');   // audit #48: Hindi / Bengali vendor names stay in the file name
function downloadExcel() {
  const d = rstate.d; if (!d) return;
  saveBlob(xlsxBlob(xlRows(d), shownType() === 'detailed' ? 'Detailed' : shownType() === 'item' ? 'Item wise' : 'Consolidated'), fileName(d, 'xlsx'));
}

// ---------- Print / PDF: always A4 portrait, pages grow as needed ----------
function printReport() {
  const d = rstate.d; if (!d) return;
  const who = (d.is_all ? L('allV') : fmtName(d.vendor)).replace(/["\\\n]/g, ' ');
  const page = `@page{size:A4 portrait;margin:14mm 12mm 16mm;
    @bottom-left{content:"Ruh · Shree Balaji · ${L('vr').replace(/["\\]/g, '')} · ${who}";font:7pt Arial,sans-serif;color:#8c7a5e}
    @bottom-right{content:"${L('printed').replace(/["\\]/g, '')} ${dmy(d.today)} · ${L('page').replace(/["\\]/g, '')} " counter(page) " / " counter(pages);font:7pt Arial,sans-serif;color:#8c7a5e}}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileName(d, 'pdf').replace(/\.pdf$/, ''))}</title><style>${page}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}${DOC_CSS}</style></head><body>${docHtml(d)}</body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* the phone has no print */ } setTimeout(() => f.remove(), 60000); };
  const doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close();
}

export function wireReport(root, redraw) {
  const go = async () => { if (rstate.busy || !canGo()) return; const run = reportLoad(); redraw(); await run; redraw(); };
  root.querySelectorAll('[data-rset]').forEach((b) => b.onclick = () => { const k = b.dataset.rset, v = b.dataset.rval; if (rstate[k] === v) return; rstate[k] = v; redraw(); });
  const v = root.querySelector('#vrv'); if (v) v.onchange = () => { rstate.vendor = v.value; redraw(); };
  const ff = root.querySelector('#vrf'); if (ff) ff.onchange = () => { rstate.from = ff.value; redraw(); };
  const tt = root.querySelector('#vrt'); if (tt) tt.onchange = () => { rstate.to = tt.value; redraw(); };
  const it = root.querySelector('#vri'); if (it) it.onchange = () => { rstate.item = it.value.trim(); redraw(); };
  const ia = root.querySelector('#vria'); if (ia) ia.onclick = () => { rstate.item = ''; redraw(); };
  const g = root.querySelector('#vrgo'); if (g) g.onclick = go;
  const sc = root.querySelector('#vrdoc'), vd = sc && sc.firstElementChild, tip = root.querySelector('#vrtip');
  if (vd) { const fit = () => { const w = sc.clientWidth, small = w > 0 && w < PAGE_W; if (tip) tip.hidden = !small; vd.style.zoom = small && !rstate.big ? String(w / PAGE_W) : ''; };
    fit(); sc.onclick = () => { if (sc.clientWidth >= PAGE_W) return; rstate.big = !rstate.big; fit(); }; }
  const p = root.querySelector('#vrprint'); if (p) p.onclick = printReport;
  const x = root.querySelector('#vrxl'); if (x) x.onclick = downloadExcel;
}

const PAGE_W = 680;   // the paper's width on the screen; a phone shows the whole page small, a tap makes it full size
const SCREEN_CSS = `<style>
.vr-tip{font-size:11px;color:var(--mute,#8a7e74);text-align:center;margin:0 0 8px}
.vr-ctrl{display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--card,#fff);border-radius:12px;padding:12px 14px;margin:0 0 12px;box-shadow:0 1px 6px rgba(43,36,33,.06)}
.vr-seg{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.vr-sl{font-size:11px;color:var(--mute,#8a7e74);font-weight:600}
.vr-pill{border:1px solid var(--line,#ede6dd);background:#fff;border-radius:999px;padding:6px 12px;font-size:12.5px;color:var(--mute,#8a7e74);font-weight:600;cursor:pointer;min-height:36px}
.vr-pill.on{background:var(--maroon,#6b1e32);color:#fff;border-color:var(--maroon,#6b1e32)}
.vr-in{border:1px solid var(--line,#ede6dd);border-radius:8px;padding:6px 10px;font-size:13px;background:#fff;min-height:38px;max-width:220px}
.vr-dl{margin-left:auto;display:flex;gap:8px}.vr-dl button{min-height:40px;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600}
.vr-dl .btn{border:1px solid var(--maroon,#6b1e32);color:var(--maroon,#6b1e32);background:#fff}
.vr-dl button:disabled{opacity:.45}.vr-go.need{box-shadow:0 0 0 3px rgba(176,141,87,.55)}.vr-sheet.old{opacity:.45}
.vr-sheet{background:#fff;border-radius:12px;padding:18px 16px;box-shadow:0 1px 6px rgba(43,36,33,.06)}.vr-scroll{overflow-x:auto}.vr-scroll .vd{min-width:680px}
.vr-sheet .mut{color:var(--mute,#8a7e74);text-align:center;padding:20px}
@media(max-width:760px){.vr-dl{margin-left:0}}
</style>`;
