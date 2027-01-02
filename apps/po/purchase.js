// PO → Purchase tab (live "Purchase", head: Nancy; CHECK-po.md section 8), in cards (Ankit 30 Nov 11:49).
// Five small tabs: Pending (by vendor, oldest first, red after N days, late, sent back still owed) · Fabric stock (MTR: received −
// sent back − given to karigars, oldest PO first; Open lot = common stock) · Send back · Rates (rates tick) · Bills (vendors tick).
// Pending is worked out here from the PO lines the app already has; the rest comes from ruh_po_buy (one call, read again every 30 s
// while the tab is open). Rates / money / vendor names come only when the server sends them (ticks). Pilot: saves go to TEST rows.
import { save as saveOnce, saveDoor } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { esc, daysBetween, numClean } from '../../shared/core.js';
import { settingNum } from '../../shared/settings.js';
import { fmtNum, fmtDay, fmtMoney, fmtMonth, unitText, fmtName } from '../../shared/format.js';
import { card, grid, tints, icon } from '../../shared/dash.js';
import { F as FAB, fabSwitch, fabHtml, loadFab, wireFab } from './fabric_report.js';
import { index as pxIndex, report as pxReport } from './price_lens.js';   // price-difference report (item-to-item + design)

const W = {
  en: { supAll: 'All', abT: 'All bills', abSort: 'Sort', abSup: 'Supplier', abSt: 'Status', abMon: 'Month', abClr: 'Clear', abN: '{n} bills', abNone: 'No bill matches.', ab300: 'Only the latest 300 bills are listed here.', abS: { new: 'Newest first', old: 'Oldest first', hi: 'Amount: high first', lo: 'Amount: low first', az: 'Supplier A–Z' }, noGst: 'GST number missing', toEnter: 'Bills to enter', paidT: 'Paid', oweT: 'We owe', noWait: 'No goods are waiting for a bill.', noOwe: 'Nothing is owed.', noPaid: 'No bill is marked paid yet.', billCame: 'Bill came', owedW: 'Owed', clearedW: 'Paid', checkNew: 'New — please check', seenW: 'Seen ✓', paidNote: 'Paid is marked by bank, cash or staff entry. Not here.', expW: 'Expense', came: 'Came', noCame: 'Nothing has come yet.', more1: 'more lines', challanW: 'Challan', pend: 'Still to come', stock: 'Fabric stock', ret: 'Send back', rates: 'Rates', bills: 'Bills', cmp: 'Compare', cmpIntro: "Same item, each supplier's price — cheapest first. Received prices marked.", gap: 'gap', recv: 'received', noCmp: 'No prices recorded yet.', days: 'days', late: 'Late', back: 'Sent back',
    rec: 'Received', given: 'Given to karigar', inStock: 'In stock', open: 'Open stock', pickItem: 'Pick the item', why: 'Why?', howMuch: 'How much?', save: 'Save',
    reasons: { Damage: 'Damage', 'Wrong colour': 'Wrong colour', 'Short width': 'Short width', Other: 'Other' }, vendor: 'Vendor', billNo: 'Bill no.', billDate: 'Bill date',
    amount: 'Bill amount', tick: 'Tick the goods on this bill', st: { 'Ready to pay': 'Ready to pay', 'Not matching': 'Not matching', 'On hold': 'On hold', Paid: 'Paid' },
    accept: 'Accept', hold: 'Hold', redAfter: 'Red after', none: 'Nothing pending', lastBack: 'Last sent back', expected: 'Expected', diff: 'Difference', newBill: 'New bill',
    max: 'can go back', openPos: 'open POs', redL: 'red lines', lateL: 'late lines', setup: 'Coming soon. Pending works now.',
    saved: 'Saved', noQty: 'Type the quantity sent back', noWhy: 'Pick the reason', tooMuch: 'Only {n} can be sent back', nothing: 'Nothing here.', loading: 'Loading…', grnList: 'Goods not billed yet', noBillNo: 'Type the bill number', noGrn: 'Tick the goods on this bill', noAmt: 'Type the bill amount', badDays: 'Type the days (1 to 365)' },
  hi: { supAll: 'सब', abT: 'सब बिल', abSort: 'क्रम', abSup: 'सप्लायर', abSt: 'स्थिति', abMon: 'महीना', abClr: 'हटाएँ', abN: '{n} बिल', abNone: 'कोई बिल नहीं मिला।', ab300: 'यहाँ सिर्फ़ सबसे नए 300 बिल हैं।', abS: { new: 'नया पहले', old: 'पुराना पहले', hi: 'रकम: ज़्यादा पहले', lo: 'रकम: कम पहले', az: 'सप्लायर A–Z' }, noGst: 'GST नंबर नहीं', toEnter: 'बिल चढ़ाने हैं', paidT: 'चुका दिया', oweT: 'हमें देना है', noWait: 'किसी माल का बिल बाकी नहीं।', noOwe: 'कुछ देना बाकी नहीं।', noPaid: 'अभी कोई बिल चुका नहीं।', billCame: 'बिल आया', owedW: 'देना है', clearedW: 'चुका', checkNew: 'नया — देख लें', seenW: 'देख लिया ✓', paidNote: 'बिल सिर्फ़ बैंक, कैश या स्टाफ़ एंट्री से चुकता होता है। यहाँ कुछ नहीं चुकता।', expW: 'खर्च', came: 'आ गया', noCame: 'अभी कुछ नहीं आया।', more1: 'और लाइनें', challanW: 'चालान', pend: 'आना बाकी', stock: 'कपड़ा स्टॉक', ret: 'वापस भेजें', rates: 'रेट', bills: 'बिल', cmp: 'तुलना', cmpIntro: 'एक ही आइटम, हर सप्लायर का रेट — सबसे सस्ता पहले। मिला हुआ रेट अलग दिखाया।', gap: 'अंतर', recv: 'मिला', noCmp: 'अभी कोई रेट नहीं।', days: 'दिन', late: 'देर', back: 'वापस भेजा',
    rec: 'आया', given: 'कारीगर को दिया', inStock: 'स्टॉक में', open: 'खुला स्टॉक', pickItem: 'आइटम चुनें', why: 'क्यों?', howMuch: 'कितना?', save: 'सेव करें',
    reasons: { Damage: 'ख़राब', 'Wrong colour': 'गलत रंग', 'Short width': 'कम चौड़ाई', Other: 'अन्य' }, vendor: 'वेंडर', billNo: 'बिल नंबर', billDate: 'बिल की तारीख',
    amount: 'बिल की रकम', tick: 'इस बिल का माल टिक करें', st: { 'Ready to pay': 'भुगतान के लिए तैयार', 'Not matching': 'मेल नहीं खाता', 'On hold': 'रोका गया', Paid: 'भुगतान हुआ' },
    accept: 'मंज़ूर', hold: 'रोकें', redAfter: 'लाल होगा', none: 'कुछ बाकी नहीं', lastBack: 'पिछली वापसी', expected: 'होना चाहिए', diff: 'अंतर', newBill: 'नया बिल',
    max: 'वापस जा सकता है', openPos: 'खुले PO', redL: 'लाल लाइन', lateL: 'देर वाली लाइन', setup: 'जल्द आएगा। बाकी अभी चलता है।',
    saved: 'सेव हुआ', noQty: 'वापस भेजी मात्रा लिखें', noWhy: 'कारण चुनें', tooMuch: 'सिर्फ़ {n} वापस जा सकता है', nothing: 'यहाँ कुछ नहीं।', loading: 'लोड हो रहा है…', grnList: 'जिस माल का बिल नहीं आया', noBillNo: 'बिल नंबर लिखें', noGrn: 'इस बिल का माल टिक करें', noAmt: 'बिल की रकम लिखें', badDays: 'दिन लिखें (1 से 365)' },
  bn: { supAll: 'সব', abT: 'সব বিল', abSort: 'ক্রম', abSup: 'সাপ্লায়ার', abSt: 'অবস্থা', abMon: 'মাস', abClr: 'মুছুন', abN: '{n}টি বিল', abNone: 'কোনো বিল মেলেনি।', ab300: 'এখানে শুধু সবচেয়ে নতুন 300টি বিল আছে।', abS: { new: 'নতুন আগে', old: 'পুরনো আগে', hi: 'টাকা: বেশি আগে', lo: 'টাকা: কম আগে', az: 'সাপ্লায়ার A–Z' }, noGst: 'GST নম্বর নেই', toEnter: 'বিল তুলতে হবে', paidT: 'শোধ হয়েছে', oweT: 'দিতে হবে', noWait: 'কোনো মালের বিল বাকি নেই।', noOwe: 'কিছু দেনা নেই।', noPaid: 'এখনও কোনো বিল শোধ হয়নি।', billCame: 'বিল এল', owedW: 'দিতে হবে', clearedW: 'শোধ', checkNew: 'নতুন — দেখে নিন', seenW: 'দেখেছি ✓', paidNote: 'বিল শুধু ব্যাংক, ক্যাশ বা স্টাফ এন্ট্রিতে শোধ হয়। এখানে কিছু শোধ হয় না।', expW: 'খরচ', came: 'এসেছে', noCame: 'এখনও কিছু আসেনি।', more1: 'আরও লাইন', challanW: 'চালান', pend: 'আসা বাকি', stock: 'কাপড় স্টক', ret: 'ফেরত পাঠান', rates: 'রেট', bills: 'বিল', cmp: 'তুলনা', cmpIntro: 'একই আইটেম, প্রতি সাপ্লায়ারের দাম — সবচেয়ে সস্তা আগে। পাওয়া দাম চিহ্নিত।', gap: 'ফারাক', recv: 'পাওয়া', noCmp: 'এখনো কোনো দাম নেই।', days: 'দিন', late: 'দেরি', back: 'ফেরত পাঠানো',
    rec: 'এসেছে', given: 'কারিগরকে দেওয়া', inStock: 'স্টকে', open: 'খোলা স্টক', pickItem: 'আইটেম বাছুন', why: 'কেন?', howMuch: 'কত?', save: 'সেভ করুন',
    reasons: { Damage: 'খারাপ', 'Wrong colour': 'ভুল রং', 'Short width': 'কম চওড়া', Other: 'অন্য' }, vendor: 'ভেন্ডর', billNo: 'বিল নম্বর', billDate: 'বিলের তারিখ',
    amount: 'বিলের টাকা', tick: 'এই বিলের মাল টিক দিন', st: { 'Ready to pay': 'পেমেন্টের জন্য তৈরি', 'Not matching': 'মিলছে না', 'On hold': 'আটকে রাখা', Paid: 'পেমেন্ট হয়েছে' },
    accept: 'মঞ্জুর', hold: 'আটকান', redAfter: 'লাল হবে', none: 'কিছু বাকি নেই', lastBack: 'শেষ ফেরত', expected: 'হওয়া উচিত', diff: 'পার্থক্য', newBill: 'নতুন বিল',
    max: 'ফেরত যেতে পারে', openPos: 'খোলা PO', redL: 'লাল লাইন', lateL: 'দেরির লাইন', setup: 'শীঘ্র আসছে। বাকি এখন চলে।',
    saved: 'সেভ হয়েছে', noQty: 'ফেরত পাঠানো পরিমাণ লিখুন', noWhy: 'কারণ বাছুন', tooMuch: 'শুধু {n} ফেরত যেতে পারে', nothing: 'এখানে কিছু নেই।', loading: 'লোড হচ্ছে…', grnList: 'যে মালের বিল আসেনি', noBillNo: 'বিল নম্বর লিখুন', noGrn: 'এই বিলের মাল টিক দিন', noAmt: 'বিলের টাকা লিখুন', badDays: 'দিন লিখুন (১ থেকে ৩৬৫)' },
};
const L = pick(W);
const NE = pick({ en: { entry: 'New entry', owe: 'We owe', rcv: 'Goods came' }, hi: { entry: 'नई एंट्री', owe: 'हमें देना है', rcv: 'माल आया' }, bn: { entry: 'নতুন এন্ট্রি', owe: 'আমাদের দেনা', rcv: 'মাল এল' } });
const q3 = (v) => fmtNum(Math.round((Number(v) || 0) * 1000) / 1000);
const qty = (v, u) => `${q3(v)} <small>${esc(unitText(u || ''))}</small>`;
const hit = (q, ...t) => !q || t.join(' ').toLowerCase().includes(q);

/** buy state, kept while the app is open */
export const B = { place: 'goods', sub: 'pend', only: '', d: null, at: 0, err: '', busy: false, ret: null, bill: { v: '', grns: {}, gst: 5 }, msg: '', ok: '', want: '' };

/** pending by vendor (live buyData part 1): open lines with something pending, oldest PO first; red after N days from the PO date,
 *  late when the expected date has passed; without the vendors tick one group per PO. Sent-back rows (still owed) join their group. */
export function pendingByVendor(d, today, red, q = '', back = []) {
  const by = {}, key = (sup, po) => (d.vendors ? sup : 'PO ' + po);
  const grp = (k, sup, po, date) => (by[k] = by[k] || { k, v: d.vendors ? sup : '', po: d.vendors ? '' : po, lines: [], back: [], oldest: date || '' });
  (d.lines || []).filter((l) => l.pend > 0).forEach((l) => {
    const g = grp(key(l.sup, l.po), l.sup, l.po, l.date), days = daysBetween(l.date, today);
    g.lines.push({ ...l, days, red: days > red, late: !!(l.exp && l.exp < today) });
    if (l.date && (!g.oldest || l.date < g.oldest)) g.oldest = l.date;
  });
  back.forEach((r) => { const g = by[r.k] || grp(r.k, r.k, r.po, r.date); g.back.push(r); });
  return Object.values(by).filter((g) => hit(q, g.k, ...g.lines.map((l) => [l.po, l.design, l.item, l.colour].join(' ')), ...g.back.map((r) => r.po + ' ' + r.item)))
    .map((g) => ({ ...g, lines: g.lines.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) }))
    .sort((a, b) => (a.oldest < b.oldest ? -1 : a.oldest > b.oldest ? 1 : a.k < b.k ? -1 : 1));
}

// one door, five places (2 Jan 2027): the Bills place shows only the Bills screen; Goods in shows the rest
// Rates and Compare sit under Suppliers (one door, step 6); a login with rates but no Suppliers place (no vendor-names tick) keeps them in Goods in
const subTabsAll = (b) => [['pend', L('pend')], ['came', L('came')], ['stock', L('stock')], ['ret', L('ret')]].concat(b && b.rates && !b.vendors ? [['rate', L('rates')], ['cmp', L('cmp')]] : []);
const SUP_SUBS = (b) => [['list', L('supAll')], ['nogst', L('noGst')]].concat(b && b.rates ? [['rate', L('rates')], ['cmp', L('cmp')]] : []);
/** Bills (one door, step 5): Bills to enter · We owe · Paid — three views of the bill figures the We owe screen reads (ruh_po_bill2_data); nothing is saved or paid here */
const BILL_SUBS = () => [['enter', L('toEnter')], ['owe', L('oweT')], ['paid', L('paidT')], ['all', L('supAll')]];
const subTabs = (b) => (B.place === 'bills' ? (b && b.vendors ? BILL_SUBS() : []) : B.place === 'sup' ? SUP_SUBS(b) : subTabsAll(b));

function pendHtml(d, today, q) {
  const red = (B.d && B.d.red) || settingNum('Pending Red Days', 15), gs = pendingByVendor(d, today, red, q, (B.d && B.d.back) || []);
  const all = gs.flatMap((g) => g.lines), sup = d.can && d.can.super, keep = (l) => !B.only || l[B.only];
  const head = card('b-sum', 'clock', L('pend'), tints([{ n: new Set(all.map((l) => l.po)).size, label: L('openPos'), tone: 'sand', go: 'bt:all' },
    { n: all.filter((l) => l.red).length, label: `${L('redL')} · ${red}+ ${L('days')}`, tone: 'rose', go: 'bt:red', on: B.only === 'red' },
    { n: all.filter((l) => l.late).length, label: L('lateL'), tone: 'mist', go: 'bt:late', on: B.only === 'late' }])
    + (sup ? `<div class="chips" style="align-items:center;margin-top:8px"><span class="label">${L('redAfter')}</span><input id="byred" class="num" inputmode="numeric" value="${esc(B.redT ?? red)}" style="width:72px">
      <span class="label">${L('days')}</span><button class="chip" id="byreds">${L('save')}</button></div>` : ''));
  const cards = gs.map((g) => ({ ...g, lines: g.lines.filter(keep), back: B.only ? [] : g.back })).filter((g) => g.lines.length || g.back.length).map((g) => { const reds = g.lines.filter((l) => l.red).length;
    return card('b-v-' + g.k, 'truck', fmtName(g.v || '') || 'PO ' + g.po, (reds ? `<span class="st red" style="justify-self:start">${reds} · ${red}+ ${L('days')}</span>` : '')
      + g.lines.map((l) => `<div class="line" data-line="${esc(l.id)}"><span style="min-width:0"><b>${esc(l.po)}</b> · ${fmtDay(l.date)} · ${esc(l.design)}<br><small class="muted">${esc(fmtName(l.item))} · ${esc(fmtName(l.colour))}</small></span>
        <span class="num" style="white-space:nowrap;text-align:right"><b class="${l.red ? 'red' : ''}">${qty(l.pend, l.uom)}</b><br><small class="${l.late ? 'red' : 'muted'}">${l.days} ${L('days')}${l.late ? ' · ' + L('late') : ''}</small></span></div>`).join('')
      + g.back.map((r) => `<div class="line"><span><small class="amber">${L('back')}</small> · <b>${esc(r.po)}</b> · ${fmtDay(r.date)}<br><small class="muted">${esc(fmtName(r.item))} · ${esc(fmtName(r.colour))} · ${esc((L('reasons') || {})[r.reason] || r.reason)}</small></span>
        <span class="num"><b>${qty(r.qty, r.uom)}</b></span></div>`).join('')); });
  return grid([head].concat(cards.length ? cards : [card('b-none', 'check', L('pend'), `<p class="muted">${L('none')}</p>`)]));
}

/** Goods in > Came (one door, step 4): what has come, newest first, one row per receipt slip. Read from the receipts the app already holds; a row opens that PO line (its history and slip). */
const CAME_RE = /^(Full|Partial|Received)/;
export function cameRows(d, q) {
  const Lb = {}; (d.lines || []).forEach((l) => { Lb[l.id] = l; });
  const by = {}, out = [];
  (d.receipts || []).forEach((r, i) => { const l = Lb[r.line]; if (!l || !CAME_RE.test(r.type || '') || !(Number(r.qty) > 0)) return;
    const k = r.grn || 'x' + i; let g = by[k];
    if (!g) { g = by[k] = { k, grn: r.grn || '', line: l.id, po: l.po, sup: l.sup || '', date: String(r.date || '').slice(0, 10), at: r.at || r.date || '', challan: r.challan || '', design: l.design || '', item: l.item || '', colour: l.colour || '', uom: l.uom, qty: 0, n: 0, mixed: false, i }; out.push(g); }
    g.qty += Number(r.qty) || 0; g.n += 1; if (l.uom !== g.uom) g.mixed = true; });
  return out.filter((g) => hit(q, g.po, g.sup, g.grn, g.challan, g.design, g.item)).sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.i - a.i));
}
// Every slip comes from its own read (ruh_po_came): the receipts the app holds only cover the lines of open orders. Until that read answers
// (or if it is not there), the list is drawn from what the app holds, as before.
let CAME = null, cameAt = 0, cameBusy = false, cameTest = null;
export async function loadCame(test, force, redraw) { if (cameTest !== !!test) { CAME = null; cameAt = 0; cameTest = !!test; }
  if (cameBusy || (!force && Date.now() - cameAt < 29000)) return; cameBusy = true;
  try { const r = await rpc('ruh_po_came', { p_test: !!test }); if (r && r.ok && Array.isArray(r.rows)) CAME = r; } catch { /* the list stays as it was */ }
  cameAt = Date.now(); cameBusy = false; if (redraw) redraw(); }
function cameHtml(d, q) {
  const open = {}; (d.lines || []).forEach((l) => { open[l.id] = 1; });
  const all = CAME ? CAME.rows.map((g) => ({ ...g, sup: g.v || '', date: String(g.date || '').slice(0, 10), shut: !open[g.line] })).filter((g) => hit(q, g.po, g.sup, g.grn, g.challan, g.design, g.item)) : cameRows(d, q), rows = all.slice(0, 150);
  if (!rows.length) return grid([card('b-none', 'check', L('came'), `<p class="muted">${L('noCame')}</p>`)]);
  return grid([card('b-came', 'receive', L('came'), rows.map((g) => `<div class="line"${g.shut ? '' : ` data-line="${esc(g.line)}"`} data-came="${esc(g.k)}"><span style="min-width:0"><b>${esc(g.po)}</b> · ${fmtDay(g.date)}${g.sup ? ' · ' + esc(fmtName(g.sup)) : ''}<br>
      <small class="muted">${esc(g.design || fmtName(g.item))}${g.colour ? ' · ' + esc(fmtName(g.colour)) : ''}${g.n > 1 ? ` · +${g.n - 1} ${L('more1')}` : ''}</small><br><small class="muted">${g.grn ? esc(g.grn) : ''}${g.challan ? `${g.grn ? ' · ' : ''}${L('challanW')} ${esc(g.challan)}` : ''}</small></span>
      <span class="num" style="white-space:nowrap"><b>${g.mixed ? g.n : g.uom ? qty(Math.round(g.qty * 1000) / 1000, g.uom) : q3(Math.round(g.qty * 1000) / 1000)}</b></span></div>`).join('') + (all.length > rows.length ? `<p class="muted">+${all.length - rows.length}</p>` : ''))]);
}

function stockHtml(b, q) {
  const cs = b.stock.filter((x) => hit(q, x.d, ...x.lots.map((l) => l.po + ' ' + l.item))).slice(0, 60).map((x) => card('b-s-' + x.d, 'box', x.open ? L('open') : x.d,
    `<div class="kpi"><span class="label">${L('inStock')}</span><b>${qty(x.left, 'mtr')}</b></div>` + x.lots.map((l) => `<div class="line"${l.left <= 0 ? ' style="opacity:.55"' : ''}>
      <span style="min-width:0"><b>${esc(l.po)}</b> · ${fmtDay(l.date)}<br><small class="muted">${esc(fmtName(l.item))} · ${esc(fmtName(l.colour))}</small><br>
      <small class="muted">${L('rec')} ${q3(l.rec)}${l.ret ? ` · ${L('back')} ${q3(l.ret)}` : ''} · ${L('given')} ${q3(l.given)}</small></span>
      <span class="num"><b>${qty(l.left, 'mtr')}</b></span></div>`).join('')));
  return grid(cs.length ? cs : [card('b-none', 'box', L('stock'), `<p class="muted">${L('nothing')}</p>`)]);
}

function retHtml(b, q) {
  if (!b.canWork) return `<p class="muted">${L('nothing')}</p>`;
  const R = B.ret;
  if (R) return grid([card('b-r', 'give', `${R.design} · ${R.item}`, `<span class="muted">${esc(R.colour)} · ${esc(R.po)}${R.v ? ' · ' + esc(R.v) : ''} · ${qty(R.max, R.uom)} ${L('max')}</span>
    <div class="label" style="margin-top:10px">${L('why')}</div><div class="chips">${b.reasons.map((r) => `<button class="chip${R.reason === r ? ' on' : ''}" data-bwhy="${esc(r)}">${esc((L('reasons') || {})[r] || r)}</button>`).join('')}</div>
    <div class="label" style="margin-top:10px">${L('howMuch')} (${esc(unitText(R.uom))})</div><input id="byrq" class="num big" inputmode="decimal" value="${esc(R.qty || '')}">
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:12px"><button id="byrx" class="big">✕</button><button id="byrs" class="btn-main big">${L('save')}</button></div>`)]);
  const list = b.canReturn.filter((l) => hit(q, l.po, l.design, l.item, l.colour, l.v)).slice(0, 40);
  return grid([card('b-rp', 'give', L('pickItem'), list.length ? list.map((l) => `<button class="line" data-bpick="${esc(l.id)}" style="width:100%;text-align:left;background:none;border:0">
      <span style="min-width:0"><b>${esc(l.design)} · ${esc(fmtName(l.item))}</b><br><small class="muted">${esc(fmtName(l.colour))} · ${esc(l.po)}${l.v ? ' · ' + esc(l.v) : ''}</small></span><span class="num">${qty(l.max, l.uom)}</span></button>`).join('') : `<p class="muted">${L('nothing')}</p>`),
    b.returns.length ? card('b-rl', 'receive', L('lastBack'), b.returns.slice(0, 10).map((r) => `<div class="line"><span>${fmtDay(r.date)} · <b>${esc(r.po)}</b><br><small class="muted">${esc(fmtName(r.item))} · ${esc(fmtName(r.colour))} · ${esc((L('reasons') || {})[r.reason] || r.reason)}</small></span>
      <span class="num"><b>${qty(r.qty, r.uom)}</b></span></div>`).join('')) : null].filter(Boolean));
}

function rateHtml(b, q) {
  const cs = (b.rateHist || []).filter((x) => hit(q, x.item)).slice(0, 80).map((x) => card('b-rt-' + x.item, 'rupee', x.item, x.list.map((r, i) => {
    const prev = x.list[i + 1], up = i === 0 && prev && prev.rate !== r.rate ? (r.rate > prev.rate ? 1 : -1) : 0;
    return `<div class="line"><span>${fmtDay(r.date)} · ${esc(r.po)}${r.v ? `<br><small class="muted">${esc(r.v)}</small>` : ''}</span>
      <span class="num"><b>${fmtMoney(r.rate)}</b><small> / ${esc(unitText(r.uom))}</small>${up ? `<br><small class="${up > 0 ? 'red' : 'green'}">${up > 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(r.rate - prev.rate))}</small>` : ''}</span></div>`; }).join('')));
  return grid(cs.length ? cs : [card('b-none', 'rupee', L('rates'), `<p class="muted">${L('nothing')}</p>`)]);
}

function billHtml(b, today, q) {
  const F = B.bill, vs = [...new Set((b.grns || []).map((g) => g.v))], mine = (b.grns || []).filter((g) => g.v === F.v);
  const ticked = mine.filter((g) => F.grns[g.grn]), val = ticked.reduce((a, g) => a + (g.value || 0), 0), sup = b.superAdmin;
  const form = b.canWork ? card('b-nb', 'file', L('newBill'), `<div class="label">${L('vendor')}</div><div class="chips">${vs.map((v) => `<button class="chip${F.v === v ? ' on' : ''}" data-bv="${esc(v)}">${esc(v)}</button>`).join('') || `<span class="muted">${L('nothing')}</span>`}</div>
    ${F.v ? `<div class="label" style="margin-top:10px">${L('tick')}</div>${mine.map((g) => `<label class="line" style="cursor:pointer"><span><input type="checkbox" data-bg="${esc(g.grn)}"${F.grns[g.grn] ? ' checked' : ''} style="width:22px;height:22px;vertical-align:middle">
        <b>${esc(g.grn)}</b> · ${fmtDay(g.date)}<br><small class="muted">ch ${esc(g.challan)}</small></span><span class="num">${q3(g.qty)}${b.rates && g.value ? `<br><small>${fmtMoney(g.value)}</small>` : ''}</span></label>`).join('')}
      <div class="row2" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><label><span class="label">${L('billNo')}</span><input id="bybn" value="${esc(F.no || '')}"></label>
        <label><span class="label">${L('billDate')}</span><input id="bybd" type="date" value="${esc(F.date || today)}" max="${today}"></label></div>
      <label><span class="label">${L('amount')}</span><input id="byba" class="num" inputmode="decimal" value="${esc(F.amount || '')}"></label>
      <div class="chips" style="margin-top:8px">${[0, 5, 12, 18].map((g) => `<button class="chip${F.gst === g ? ' on' : ''}" data-bgst="${g}">GST ${g}%</button>`).join('')}</div>
      ${b.rates && ticked.length ? `<div class="kpi" style="margin-top:8px"><span class="label">${L('expected')}</span><b>${fmtMoney(Math.round(val * (1 + F.gst / 100)))}</b></div>` : ''}
      <button id="bybs" class="btn-main big" style="width:100%;margin-top:10px">${L('save')}</button>` : ''}`) : null;
  const tone = (s) => (s === 'Ready to pay' ? 'green' : s === 'Not matching' ? 'red' : 'amber');
  const list = (b.bills || []).filter((x) => hit(q, x.v, x.no, x.grns));
  const bills = list.length ? card('b-bl', 'list', L('bills'), list.map((x) => `<div class="line" style="flex-wrap:wrap"><span style="min-width:0"><b>${esc(x.v)}</b> · ${esc(x.no)} · ${fmtDay(x.date)}<br><small class="muted">${esc(x.grns)}</small></span>
      <span class="num"><small class="${tone(x.status)}" style="font-weight:600">${esc((L('st') || {})[x.status] || x.status)}</small>${b.rates && x.amount ? `<br><small>${fmtMoney(x.amount)}${x.diff ? ` · ${L('diff')} ${fmtMoney(x.diff)}` : ''}</small>` : ''}</span>
      ${sup && x.status === 'Not matching' ? `<div class="chips" style="width:100%"><button class="chip on" data-bok="${esc(x.id)}">${L('accept')}</button><button class="chip" data-bhold="${esc(x.id)}">${L('hold')}</button></div>` : ''}</div>`).join('')) : null;
  return grid([form, bills].filter(Boolean));
}

// Price compare (19 Dec, Ankit: compare order vs receive, item-to-item + same design same item): the price-difference report.
// Its own data from ruh_po_prices() on a 30 s gate, so it never slows the other Purchase tabs.
let CMP = null, cmpAt = 0, cmpBusy = false;
async function loadCmp(redraw) { if (cmpBusy || Date.now() - cmpAt < 29000) return; cmpBusy = true;
  try { const p = await rpc('ruh_po_prices'); CMP = (p && p.ok && p.rates) ? pxIndex(p) : null; } catch { /* keep the last */ }
  cmpBusy = false; cmpAt = Date.now(); redraw(); }
function cmpHtml(b, q) {
  if (!CMP) return `<p class="muted">${L('loading')}</p>`;
  let rows = pxReport(CMP); const qq = String(q || '').trim().toLowerCase();
  if (qq) rows = rows.filter((r) => String(r.item || '').toLowerCase().includes(qq));
  if (!rows.length) return `<p class="muted">${L('noCmp')}</p>`;
  return `<p class="muted" style="font-size:13px;margin:4px 0 10px">${L('cmpIntro')}</p>` + rows.slice(0, 60).map((r) => {
    const cheap = r.sups[0], dear = r.sups[r.sups.length - 1], same = r.spread <= 0;
    return `<div class="card" style="padding:10px 12px;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline">
        <b>${esc(fmtName(r.item))}</b>
        ${same ? `<span class="muted">${fmtMoney(cheap.rate)}${r.uom ? '/' + esc(unitText(r.uom)) : ''}</span>`
          : `<span><span style="color:var(--green);font-weight:600">${fmtMoney(cheap.rate)}</span> – <span style="color:var(--red);font-weight:600">${fmtMoney(dear.rate)}</span> <small class="muted">(${L('gap')} ${fmtMoney(r.spread)})</small></span>`}
      </div>
      <div style="font-size:12px;margin-top:5px;color:var(--ink-2)">${r.sups.map((s) => `<span style="margin-right:12px;white-space:nowrap">${esc(fmtName(s.sup) || '—')} <b>${fmtMoney(s.rate)}</b>${s.kind === 'received' ? ` <small>(${L('recv')})</small>` : ''}</span>`).join('')}</div>
    </div>`;
  }).join('');
}

let B2 = null, b2At = 0, b2Busy = false;
export async function loadBills(test, force, redraw) { if (b2Busy || (!force && Date.now() - b2At < 29000)) return; b2Busy = true;
  try { const r = await rpc('ruh_po_bill2_data', { p_test: !!test }); if (r && r.ok) B2 = r; } catch { /* keep the last answer */ }
  b2At = Date.now(); b2Busy = false; if (redraw) redraw(); }
const upv = (v) => String(v ?? '').trim().toUpperCase();
// ---- Bills › All (Ankit 3 Jan 2027): every purchase bill, owed and paid, in one list with sort and filter — as All POs is for orders ----
export const AB = { sort: 'new', v: '', st: '', m: '' };
const AB_SORTS = ['new', 'old', 'hi', 'lo', 'az'];
const abMonth = (ym) => fmtMonth(ym, 'year');
function allBillsHtml(x2, q, rates) {
  const src = (x2.bills || []).filter((x) => hit(q, x.v, x.no, x.grns)), isPaid = (x) => x.status === 'Paid', mon = (x) => String(x.date || '').slice(0, 7);
  const keep = (x, skip) => (skip === 'v' || !AB.v || upv(x.v) === AB.v) && (skip === 'st' || !AB.st || (AB.st === 'paid') === isPaid(x)) && (skip === 'm' || !AB.m || mon(x) === AB.m);
  const cnt = (skip, key) => { const n = {}; src.filter((x) => keep(x, skip)).forEach((x) => { const k = key(x); n[k] = (n[k] || 0) + 1; }); return n; };   // each list counts what the OTHER filters leave
  const nv = cnt('v', (x) => upv(x.v)), ns = cnt('st', (x) => (isPaid(x) ? 'paid' : 'owe')), nm = cnt('m', mon);
  const opt = (v, cur, text, n) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(text)}${n == null ? '' : ` (${n})`}</option>`;
  const list = src.filter((x) => keep(x));
  const num = (x) => Number(x.amount) || 0, dt = (x) => String(x.date || '');
  list.sort(AB.sort === 'old' ? (a, c) => (dt(a) > dt(c) ? 1 : dt(a) < dt(c) ? -1 : 0) : AB.sort === 'hi' ? (a, c) => num(c) - num(a) : AB.sort === 'lo' ? (a, c) => num(a) - num(c)
    : AB.sort === 'az' ? (a, c) => upv(a.v).localeCompare(upv(c.v)) || (dt(a) < dt(c) ? 1 : -1) : (a, c) => (dt(a) < dt(c) ? 1 : dt(a) > dt(c) ? -1 : 0));
  const sorts = rates ? AB_SORTS : AB_SORTS.filter((k) => k !== 'hi' && k !== 'lo');   // no amounts without the rates tick
  const total = Math.round(list.reduce((a, x) => a + num(x), 0) * 100) / 100, any = AB.v || AB.st || AB.m || AB.sort !== 'new';
  const row = (x) => { const paid = isPaid(x); return `<div class="line" data-abrow="${esc(x.id)}"><span style="min-width:0"><b>${esc(x.no)}</b> · ${fmtDay(x.date)}<br><small class="muted">${esc(fmtName(x.v))}${x.kind === 'expense' ? ' · ' + L('expW') + (x.head ? ' · ' + esc(x.head) : '') : x.grns ? ' · ' + esc(x.grns) : ''}</small></span>
      <span class="num" style="white-space:nowrap;text-align:right">${rates && x.amount != null ? `<b>${fmtMoney(x.amount)}</b><br>` : ''}<small class="${paid ? 'green' : 'amber'}" style="font-weight:600">${paid ? L('clearedW') + (x.paidOn ? ' · ' + fmtDay(x.paidOn) : '') : L('owedW')}</small></span></div>`; };
  const filt = `<div class="frow" style="margin-bottom:8px">
      <label><span class="label">${L('abSort')}</span><select data-ab="sort">${sorts.map((k) => opt(k, AB.sort, L('abS')[k])).join('')}</select></label>
      <label><span class="label">${L('abSup')}</span><select data-ab="v"><option value="">${L('supAll')}</option>${Object.keys(nv).concat(AB.v && !nv[AB.v] ? [AB.v] : []).sort((a, c) => a.localeCompare(c)).map((k) => opt(k, AB.v, fmtName(k), nv[k] || 0)).join('')}</select></label>
      <label><span class="label">${L('abSt')}</span><select data-ab="st"><option value="">${L('supAll')}</option>${opt('owe', AB.st, L('oweT'), ns.owe || 0)}${opt('paid', AB.st, L('paidT'), ns.paid || 0)}</select></label>
      <label><span class="label">${L('abMon')}</span><select data-ab="m"><option value="">${L('supAll')}</option>${Object.keys(nm).concat(AB.m && !nm[AB.m] ? [AB.m] : []).filter(Boolean).sort().reverse().map((k) => opt(k, AB.m, abMonth(k), nm[k] || 0)).join('')}</select></label>
      ${any ? `<button class="chip" data-abclr style="flex:none">${L('abClr')}</button>` : ''}</div>`;
  return grid([card('b-all', 'list', L('abT'), filt
    + `<div class="kpi"><span class="label">${L('abN').replace('{n}', fmtNum(list.length))}</span>${rates ? `<b data-abtotal>${fmtMoney(total)}</b>` : ''}</div>`
    + (list.length ? list.slice(0, 300).map(row).join('') : `<p class="muted">${L('abNone')}</p>`)
    + ((x2.bills || []).length >= 300 ? `<p class="muted" style="margin-top:8px"><small>${L('ab300')}</small></p>` : ''))]);
}
function bills2Html(b, d, today, q, mayE) {
  const x2 = B2; if (!x2) return '<div class="card" data-wait="bills" style="text-align:center">…</div>';
  const day = x2.today || today, rates = !!x2.rates;
  if (B.sub === 'enter') {
    const by = {}; (x2.wait || []).filter((w) => hit(q, w.v, w.po, w.challan, w.grn)).forEach((w) => { (by[upv(w.v)] = by[upv(w.v)] || { v: w.v, rows: [] }).rows.push(w); });
    const vs = Object.values(by).sort((a, c) => (a.rows[0].date > c.rows[0].date ? 1 : -1));
    if (!vs.length) return grid([card('b-none', 'check', L('toEnter'), `<p class="muted">${L('noWait')}</p>`)]);
    return grid(vs.map((g) => card('b-w-' + upv(g.v), 'file', fmtName(g.v), g.rows.map((w) => { const n = daysBetween(w.date, day); return `<div class="line"><span style="min-width:0"><b>${esc(w.challan || w.grn)}</b> · ${fmtDay(w.date)}<br><small class="muted">${esc(w.po)}${w.challan && w.grn ? ' · ' + esc(w.grn) : ''}</small></span>
        <span class="num" style="white-space:nowrap;text-align:right"><b>${q3(w.qty)}</b><br><small class="${n > 7 ? 'red' : 'muted'}">${n} ${L('days')}</small></span></div>`; }).join('')
      + (mayE && x2.canWork ? `<button class="btn-main big" data-bc="${esc(g.v)}" style="width:100%;margin-top:8px">${L('billCame')} ›</button>` : ''))));
  }
  if (B.sub === 'all') return allBillsHtml(x2, q, rates);
  const all = (x2.bills || []).filter((x) => hit(q, x.v, x.no, x.grns)), paid = B.sub === 'paid', list = all.filter((x) => (x.status === 'Paid') === paid);
  const row = (x) => `<div class="line"><span style="min-width:0"><b>${esc(x.no)}</b> · ${fmtDay(x.date)}<br><small class="muted">${esc(fmtName(x.v))}${x.kind === 'expense' ? ' · ' + L('expW') + (x.head ? ' · ' + esc(x.head) : '') : x.grns ? ' · ' + esc(x.grns) : ''}</small></span>
      <span class="num" style="white-space:nowrap;text-align:right">${rates && x.amount != null ? `<b>${fmtMoney(x.amount)}</b><br>` : ''}<small class="${paid ? 'green' : 'amber'}" style="font-weight:600">${paid ? L('clearedW') + (x.paidOn ? ' · ' + fmtDay(x.paidOn) : '') : L('owedW')}</small></span></div>`;
  if (paid) return grid([card('b-paid', 'check', L('paidT'), (list.length ? list.slice(0, 80).map(row).join('') : `<p class="muted">${L('noPaid')}</p>`) + `<p class="muted" style="margin-top:8px"><small>${L('paidNote')}</small></p>`)]);
  const owed = Math.round(list.reduce((a, x) => a + (Number(x.amount) || 0), 0) * 100) / 100;
  const notes = (x2.notices || []).length ? card('b-chk', 'alert', L('checkNew'), x2.notices.map((n) => `<div class="line"><span style="min-width:0"><b>${esc(n.what)}</b><br><small class="muted">${esc(fmtName(n.by || ''))} · ${fmtDay(n.at)}</small></span><button class="chip" data-seen2="${esc(n.id)}">${L('seenW')}</button></div>`).join('')) : null;
  const old = (b.bills || []).filter((x) => x.status === 'Not matching' && hit(q, x.v, x.no, x.grns)), sup = b.superAdmin;   // a bill of the old form that did not match: the Super Admin still decides it here
  const oldCard = old.length ? card('b-bl', 'list', (L('st') || {})['Not matching'] || 'Not matching', old.map((x) => `<div class="line" style="flex-wrap:wrap"><span style="min-width:0"><b>${esc(x.v)}</b> · ${esc(x.no)} · ${fmtDay(x.date)}<br><small class="muted">${esc(x.grns)}</small></span>
      <span class="num">${b.rates && x.amount ? `<small>${fmtMoney(x.amount)}${x.diff ? ` · ${L('diff')} ${fmtMoney(x.diff)}` : ''}</small>` : ''}</span>
      ${sup ? `<div class="chips" style="width:100%"><button class="chip on" data-bok="${esc(x.id)}">${L('accept')}</button><button class="chip" data-bhold="${esc(x.id)}">${L('hold')}</button></div>` : ''}</div>`).join('')) : null;
  return grid([card('b-owe', 'file', L('oweT'), (rates ? `<div class="kpi"><span class="label">${L('owedW')}</span><b data-owed>${fmtMoney(owed)}</b></div>` : '') + (list.length ? list.slice(0, 80).map(row).join('') : `<p class="muted">${L('noOwe')}</p>`)
    + `<p class="muted" style="margin-top:8px"><small>${L('paidNote')}</small></p>`), notes, oldCard].filter(Boolean));
}

/** the tab body: small tabs on top, then the cards of that part */
export function buyHtml(d, today, q) {
  const b = B.d, subs = subTabs(b);
  if (B.place === 'bills' && B.want === 'bill') B.want = '';   // the old Bills small tab: the Bills place opens on Bills to enter
  if (B.want) { if (subs.some((s) => s[0] === B.want)) { B.sub = B.want; B.want = ''; } }   // deep link: apply the sub named in the URL once it is available (data/permission-dependent subs)
  if (!subs.some((s) => s[0] === B.sub)) B.sub = B.place === 'sup' ? 'list' : B.place === 'bills' && subs.length ? (B.want === 'owe' || B.want === 'paid' ? B.want : 'enter') : 'pend';
  const inBills = B.place === 'bills';
  if (B.place === 'sup') { const chips = `<div class="chips" role="tablist" style="flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-bottom:8px">${subs.map(([k, n]) => `<button class="chip${B.sub === k ? ' on' : ''}" data-bsub="${k}" style="white-space:nowrap;flex:none">${n}</button>`).join('')}</div>`;
    if (B.sub === 'list' || B.sub === 'nogst') return chips;   // the supplier list itself is drawn by screens.js under these chips
    return chips + (!b ? '<div class="card" data-wait="sup" style="text-align:center">…</div>' : B.sub === 'rate' ? rateHtml(b, q) : cmpHtml(b, q)); }
  if (inBills && !b) return '<div class="card" data-wait="bills" style="text-align:center">…</div>';   // the Bills lists are not here yet: never show the Goods in list in their place
  // New entry / We owe (1 Jan 2027): one entry for challans, bills and expenses; shown with the vendors tick, opened full screen by screens.js
  // Receive goods is the first button here (2 Jan 2027: it is no longer a place in the menu), for everyone who may receive
  const mayR = !inBills && !!(d && d.level !== 'Viewer' && !(d.can && d.can.receive === false)), bills = inBills && !!(d && d.vendors !== false), mayE = !!(d && d.level !== 'Viewer' && !(d.can && d.can.receive === false));
  const ent = d && B.take && (mayR || bills) ? `<style>.by-top{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:8px;margin-bottom:8px}.by-top.two{grid-template-columns:1.4fr 1fr}.by-top.one{grid-template-columns:1fr}.by-top #byrcv{display:flex;align-items:center;justify-content:center;gap:8px}.by-top #byrcv,.by-top #byowe{background:var(--gold-soft);border:0;border-radius:999px;font-weight:600}@media (max-width:599px){.by-top{grid-template-columns:1.4fr 1fr}.by-top #byrcv{grid-column:1/-1}}</style><div class="by-top one" style="display:none">${mayR ? `<button id="byrcv" style="display:none">${NE('rcv')}</button>` : ''}${bills ? `${mayE ? `<button id="bynew" style="display:none">${NE('entry')}</button>` : ''}<button id="byowe" style="display:none">${NE('owe')}</button>` : ''}</div>` : '';
  const bar = ent + `<div class="chips" role="tablist" style="flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none">${subs.map(([k, n]) => `<button class="chip${B.sub === k ? ' on' : ''}" data-bsub="${k}" style="white-space:nowrap;flex:none">${n}</button>`).join('')}</div>`
    + (B.msg ? `<div class="msg">${esc(B.msg)}</div>` : '') + (B.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(B.ok)}</div>` : '');
  if (B.sub === 'pend') return bar + pendHtml(d, today, q);
  if (B.sub === 'came') return bar + cameHtml(d, q);
  if (!b) return bar + `<p class="muted">${B.err ? L('setup') : L('loading')}</p>`;
  return bar + (B.sub === 'stock' ? fabSwitch() + (FAB.on ? fabHtml(q) : stockHtml(b, q)) : B.sub === 'ret' ? retHtml(b, q) : B.sub === 'rate' ? rateHtml(b, q) : B.sub === 'cmp' ? cmpHtml(b, q) : inBills ? bills2Html(b, d, today, q, mayE) : billHtml(b, today, q));
}

/** read the Purchase data (every 30 s at most unless forced) */
export async function loadBuy(test, force, redraw) {
  if (B.sub === 'stock' && FAB.on) loadFab(force, redraw);   // By fabric keeps itself fresh the same way (its own 30 s gate)
  if (B.busy || (!force && Date.now() - B.at < 29000)) return;
  B.busy = true;
  try { const r = await rpc('ruh_po_buy', { p_test: !!test }); if (r && r.ok) { B.d = r; B.err = ''; } else B.err = 'x'; }
  catch { B.err = 'x'; }
  B.busy = false; B.at = Date.now(); redraw();
}

async function save(fn, args, test, redraw, after) {
  B.msg = ''; B.ok = '';
  try { const r = await saveOnce(fn, args); if (r && r.ok) { B.ok = L('saved'); if (after) after(); } else B.msg = (r && r.msg) || 'Could not save'; }
  catch { B.msg = 'Could not save. Please try again.'; }
  await loadBuy(test, true, redraw);
}

/** clicks of the tab; go(what) = open a list from a number (bt:red etc.) */
export function wireBuy(root, test, redraw, take) {
  const on = (sel, fn) => root.querySelectorAll(sel).forEach((e) => e.onclick = () => fn(e));
  // take(fn): screens.js stops its own refresh and hands the whole screen to fn(root, data, back, saved)
  if (take && !B.take) { B.take = take; redraw(); return; }
  on('#byrcv', () => import('./grn_screen.js').then((m) => B.take((el, d, bk, sv) => m.openGrn(el, d, bk, sv))).catch(() => { }));
  on('#bynew', () => import('./bill_screen.js').then((m) => B.take((el, d, bk, sv) => m.openEntry(el, d, bk, sv))).catch(() => { }));
  on('#byowe', () => import('./owe_screen.js').then((m) => B.take((el, d, bk, sv) => m.openOwe(el, d, bk, sv))).catch(() => { }));
  if (B.place === 'bills') loadBills(test, false, redraw);
  root.querySelectorAll('[data-ab]').forEach((e) => { e.onchange = () => { AB[e.dataset.ab] = e.value; redraw(); }; });   // Bills › All: sort and filters
  on('[data-abclr]', () => { AB.sort = 'new'; AB.v = ''; AB.st = ''; AB.m = ''; redraw(); });
  on('[data-bc]', (e) => import('./bill_screen.js').then((m) => B.take((el, d, bk, sv) => m.openEntry(el, d, bk, sv, { mode: 'bill', only: true, v: e.dataset.bc }))).catch(() => { }));
  on('[data-seen2]', async (e) => { try { const r = await saveOnce('ruh_po_bill_notice_seen', { p_id: e.dataset.seen2 }); if (r && r.ok && B2) { B2.notices = (B2.notices || []).filter((n) => n.id !== e.dataset.seen2); redraw(); } } catch { /* stays listed */ } });
  wireFab(root, redraw);
  const keepBill = () => { const v = (id) => (root.querySelector(id) || {}).value; if (root.querySelector('#bybn')) Object.assign(B.bill, { no: v('#bybn'), date: v('#bybd'), amount: v('#byba') }); };
  if (B.sub === 'cmp' && !CMP) loadCmp(redraw);   // Compare opened from its own link
  on('[data-bsub]', (e) => { B.sub = e.dataset.bsub; B.ret = null; B.msg = ''; B.ok = ''; redraw(); if (B.sub === 'cmp') loadCmp(redraw); else if (B.sub !== 'pend' && B.sub !== 'list' && B.sub !== 'nogst') loadBuy(test, false, redraw); if (B.sub === 'came') loadCame(test, false, redraw); });
  if (B.place === 'goods' && B.sub === 'came') loadCame(test, false, redraw);   // Came opened by its address, and kept fresh (once in 30 s)
  // audit #2 / #35: what is being typed is kept in B as it is typed, so the 30-second refresh never wipes it; numbers take one dot and no commas
  const typed = (sel, dec, put) => { const e = root.querySelector(sel); if (e) e.oninput = () => { if (dec !== null) { const c = numClean(e.value, dec); if (c !== e.value) e.value = c; } put(e.value); }; };
  typed('#bybn', null, (v) => { B.bill.no = v; }); typed('#bybd', null, (v) => { B.bill.date = v; }); typed('#byba', true, (v) => { B.bill.amount = v; });
  typed('#byrq', true, (v) => { if (B.ret) B.ret.qty = v; }); typed('#byred', false, (v) => { B.redT = v; });
  on('#byreds', () => { const n = Math.round(Number(root.querySelector('#byred').value)); if (!(n >= 1 && n <= 365)) { B.msg = L('badDays'); B.ok = ''; return redraw(); }
    save('ruh_po_red_days_set', { p_days: n }, test, redraw, () => { B.redT = undefined; }); });
  on('[data-bpick]', (e) => { B.ret = { ...(B.d.canReturn.find((x) => x.id === e.dataset.bpick) || {}) }; B.msg = ''; B.ok = ''; redraw(); });
  on('#byrx', () => { B.ret = null; redraw(); });
  on('[data-bwhy]', (e) => { B.ret.qty = (root.querySelector('#byrq') || {}).value || ''; B.ret.reason = e.dataset.bwhy; redraw(); });
  on('#byrs', () => {
    const qn = Number((root.querySelector('#byrq') || {}).value);
    if (!B.ret.reason) { B.msg = L('noWhy'); return redraw(); }
    if (!(qn > 0)) { B.msg = L('noQty'); return redraw(); }
    if (qn > B.ret.max) { B.msg = L('tooMuch').replace('{n}', `${q3(B.ret.max)} ${unitText(B.ret.uom)}`); return redraw(); }
    save('ruh_po_return_save', { p: { lineId: B.ret.id, qty: qn, reason: B.ret.reason } }, test, redraw, () => { B.ret = null; });
  });
  on('[data-bv]', (e) => { keepBill(); B.bill = { v: e.dataset.bv, grns: {}, gst: B.bill.gst }; redraw(); });
  on('[data-bgst]', (e) => { keepBill(); B.bill.gst = Number(e.dataset.bgst); redraw(); });
  root.querySelectorAll('[data-bg]').forEach((c) => c.onchange = () => { keepBill(); B.bill.grns[c.dataset.bg] = c.checked; redraw(); });
  on('#bybs', () => { keepBill(); const F = B.bill, gl = Object.keys(F.grns).filter((k) => F.grns[k]);
    if (!String(F.no || '').trim()) { B.msg = L('noBillNo'); B.ok = ''; return redraw(); }   // audit #36: no bill without its number, goods and amount
    if (!gl.length) { B.msg = L('noGrn'); B.ok = ''; return redraw(); }
    if (!(Number(F.amount) > 0)) { B.msg = L('noAmt'); B.ok = ''; return redraw(); }
    save('ruh_po_bill_save', { p: { v: F.v, no: F.no, date: F.date, amount: F.amount, gst: F.gst, grns: Object.keys(F.grns).filter((k) => F.grns[k]) } }, test, redraw,
      () => { B.bill = { v: '', grns: {}, gst: F.gst }; }); });
  on('[data-bok]', (e) => save('ruh_po_bill_decide', { p_id: e.dataset.bok, p_accept: true }, test, redraw));
  on('[data-bhold]', (e) => save('ruh_po_bill_decide', { p_id: e.dataset.bhold, p_accept: false }, test, redraw));
}
