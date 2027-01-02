// Purchase — New entry (Ankit 1 Jan 2027): ONE entry screen for everything that comes from a vendor.
//   vendor first (type to search; a new vendor is made on the spot, its GST number sits on the vendor card) → Challan · Bill · Expense
//   Challan  = goods came, bill awaited: opens Receive goods for that vendor (stock goes up there, nothing is owed)
//   Bill     = tick the vendor's waiting challans; each line has its own rate, discount (₹ or %), HSN and GST rate
//   Expense  = a bill with no PO: pick a head, type the lines
// Nothing is paid here. The sums shown are from bill_calc.js; the server does them again on Save (ruh_po_bill2_save) and keeps its own.
// Practice writes TEST rows only (po_save.js). No rates tick = no Bill / Expense (the server refuses too).
import { toast } from '../../shared/ui.js';
import { askLeave } from '../../shared/back.js';
import { topBar } from '../../shared/clean.js';
import { save as saveOnce, poTest } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { setTitle } from '../../shared/title.js';
import { pickPhoto, cropPhoto, lightbox } from '../../shared/photo.js';
import { esc, numClean, todayIST, daysBetween } from '../../shared/core.js';
import { fmtNum, fmtDay, fmtMoney, fmtName, unitText } from '../../shared/format.js';
import { billCalc, billMatch, discOther, gstinOk, gstinClean, stateOf, stateName, hsnOk } from './bill_calc.js';

const W = {
  en: { billCame: 'Bill came', title: 'New entry', back: 'Back', vendor: 'Vendor name — type to search', addV: 'Add new vendor', noV: 'No vendor with this name', gst: 'GST', noGst: 'No GST number', fillCard: 'Fill GST number',
    challan: 'Challan', bill: 'Bill', expense: 'Expense', needRates: 'Bill and Expense need the "See rates" tick.', count: 'Count the goods', countH: 'Goods came with a challan. Stock goes up; the bill is awaited.',
    waiting: 'Bill awaited', fromSis: 'Goods received from', days: 'days', none: 'Nothing is waiting for a bill.', billNo: 'Bill no.', date: 'Date', photo: 'Photo', taken: 'Taken ✓', take: 'Take',
    tick: 'Challans waiting for this bill', countNow: 'Goods came with this bill — count now', item: 'Item', qty: 'Qty', rate: 'Rate', disc: 'Disc.', amount: 'Amount',
    before: 'Before GST', qr: 'Quantity × rate', discount: 'Discount', gstAll: 'GST', igst: 'IGST', cs: 'CGST + SGST', total: 'Bill total', printed: 'Total printed on the bill ₹',
    match: 'Matches the bill', diff: 'Differs from the bill by', typeP: 'Type the total printed on the bill', billDisc: '＋ Bill discount', problem: 'Problem?', save: 'Save', saving: 'Saving…',
    owedNote: 'No payment here. The bill is added to what we owe.', head: 'Head', newHead: '＋ New head', headPh: 'Name of the new head', what: 'What is the bill for', addLine: '＋ Add line',
    hsnT: 'HSN — type the code or the name', hsnPh: 'e.g. 5407 or cotton', useTyped: 'Use {c} as typed', rateT: 'GST rate', newRate: 'New rate %', done: 'Done', remove: 'Remove', cancel: 'Cancel',
    discT: 'Discount', discOff: 'off', vT: 'Vendor card', vName: 'Vendor name', gstin: 'GST number', state: 'State', phone: 'Phone / WhatsApp', address: 'Address', contact: 'Contact person', optional: 'optional',
    saveV: 'Save vendor', badGst: 'GST number is not right. It has 15 letters and numbers.', p1: 'Rate differs from the PO', p2: 'Bill quantity differs from what came', pNote: 'Note (optional)',
    saved: 'Saved', owed: 'is owed to', another: 'Another entry', owe: 'We owe', err: 'Could not save. Please try again.', loading: 'Loading…', noTick: 'You need the "See vendor names" tick for this screen.',
    pickV: 'Pick the vendor first', noBillNo: 'Type the bill number', noLines: 'Tick the challan this bill is for', noHead: 'Pick the head', noHsn: 'Pick the HSN and GST rate on every line', came: 'came',
    more: 'The bill cannot be for more than came', enterBill: 'Enter the bill for these goods', hsnEmpty: 'HSN list not loaded yet. Type the code on the bill.', hsn: 'HSN', split: 'GST split', at: 'at' },
  hi: { billCame: 'बिल आया', title: 'नई एंट्री', back: 'वापस', vendor: 'वेंडर का नाम — लिखकर खोजें', addV: 'नया वेंडर जोड़ें', noV: 'इस नाम का कोई वेंडर नहीं', gst: 'GST', noGst: 'GST नंबर नहीं है', fillCard: 'GST नंबर भरें',
    challan: 'चालान', bill: 'बिल', expense: 'खर्च', needRates: 'बिल और खर्च के लिए "रेट देखें" टिक चाहिए।', count: 'माल गिनें', countH: 'माल चालान के साथ आया। स्टॉक बढ़ेगा; बिल बाकी रहेगा।',
    waiting: 'बिल बाकी', fromSis: 'माल इनके नाम से आया:', days: 'दिन', none: 'किसी माल का बिल बाकी नहीं।', billNo: 'बिल नं.', date: 'तारीख', photo: 'फोटो', taken: 'ली गई ✓', take: 'लें',
    tick: 'इस बिल के चालान', countNow: 'माल इसी बिल के साथ आया — अभी गिनें', item: 'आइटम', qty: 'मात्रा', rate: 'रेट', disc: 'छूट', amount: 'रकम',
    before: 'GST से पहले', qr: 'मात्रा × रेट', discount: 'छूट', gstAll: 'GST', igst: 'IGST', cs: 'CGST + SGST', total: 'बिल का कुल', printed: 'बिल पर छपा कुल ₹',
    match: 'बिल से मिलता है', diff: 'बिल से फ़र्क', typeP: 'बिल पर छपा कुल लिखें', billDisc: '＋ पूरे बिल पर छूट', problem: 'दिक्कत?', save: 'सेव करें', saving: 'सेव हो रहा है…',
    owedNote: 'यहाँ भुगतान नहीं होता। बिल हमारी देनदारी में जुड़ता है।', head: 'खाता', newHead: '＋ नया खाता', headPh: 'नए खाते का नाम', what: 'बिल किस चीज़ का है', addLine: '＋ लाइन जोड़ें',
    hsnT: 'HSN — कोड या नाम लिखें', hsnPh: 'जैसे 5407 या cotton', useTyped: '{c} जैसा लिखा वैसा लें', rateT: 'GST रेट', newRate: 'नया रेट %', done: 'ठीक', remove: 'हटाएँ', cancel: 'रद्द',
    discT: 'छूट', discOff: 'कम', vT: 'वेंडर कार्ड', vName: 'वेंडर का नाम', gstin: 'GST नंबर', state: 'राज्य', phone: 'फ़ोन / WhatsApp', address: 'पता', contact: 'संपर्क व्यक्ति', optional: 'चाहें तो',
    saveV: 'वेंडर सेव करें', badGst: 'GST नंबर सही नहीं है। इसमें 15 अक्षर और अंक होते हैं।', p1: 'रेट PO से अलग है', p2: 'बिल की मात्रा आए माल से अलग है', pNote: 'नोट (चाहें तो)',
    saved: 'सेव हो गया', owed: 'देना है —', another: 'एक और एंट्री', owe: 'हमें देना है', err: 'सेव नहीं हुआ। फिर कोशिश करें।', loading: 'लोड हो रहा है…', noTick: 'इस स्क्रीन के लिए "वेंडर नाम देखें" टिक चाहिए।',
    pickV: 'पहले वेंडर चुनें', noBillNo: 'बिल नंबर लिखें', noLines: 'इस बिल का चालान टिक करें', noHead: 'खाता चुनें', noHsn: 'हर लाइन पर HSN और GST रेट चुनें', came: 'आया',
    more: 'बिल आए माल से ज़्यादा का नहीं हो सकता', enterBill: 'इस माल का बिल भरें', hsnEmpty: 'HSN सूची अभी नहीं है। बिल पर छपा कोड लिखें।', hsn: 'HSN', split: 'GST का बँटवारा', at: 'पर' },
  bn: { billCame: 'বিল এল', title: 'নতুন এন্ট্রি', back: 'ফিরে যান', vendor: 'ভেন্ডরের নাম — লিখে খুঁজুন', addV: 'নতুন ভেন্ডর যোগ করুন', noV: 'এই নামে কোনো ভেন্ডর নেই', gst: 'GST', noGst: 'GST নম্বর নেই', fillCard: 'GST নম্বর লিখুন',
    challan: 'চালান', bill: 'বিল', expense: 'খরচ', needRates: 'বিল ও খরচের জন্য "রেট দেখুন" টিক লাগবে।', count: 'মাল গুনুন', countH: 'মাল চালানের সাথে এসেছে। স্টক বাড়বে; বিল বাকি থাকবে।',
    waiting: 'বিল বাকি', fromSis: 'মাল এসেছে এই নামে:', days: 'দিন', none: 'কোনো মালের বিল বাকি নেই।', billNo: 'বিল নং', date: 'তারিখ', photo: 'ছবি', taken: 'তোলা হয়েছে ✓', take: 'তুলুন',
    tick: 'এই বিলের চালান', countNow: 'মাল এই বিলের সাথেই এসেছে — এখন গুনুন', item: 'আইটেম', qty: 'পরিমাণ', rate: 'রেট', disc: 'ছাড়', amount: 'টাকা',
    before: 'GST-র আগে', qr: 'পরিমাণ × রেট', discount: 'ছাড়', gstAll: 'GST', igst: 'IGST', cs: 'CGST + SGST', total: 'বিলের মোট', printed: 'বিলে ছাপা মোট ₹',
    match: 'বিলের সাথে মিলছে', diff: 'বিলের সাথে ফারাক', typeP: 'বিলে ছাপা মোট লিখুন', billDisc: '＋ পুরো বিলে ছাড়', problem: 'সমস্যা?', save: 'সেভ করুন', saving: 'সেভ হচ্ছে…',
    owedNote: 'এখানে পেমেন্ট হয় না। বিল আমাদের দেনায় যোগ হয়।', head: 'খাত', newHead: '＋ নতুন খাত', headPh: 'নতুন খাতের নাম', what: 'বিল কীসের জন্য', addLine: '＋ লাইন যোগ করুন',
    hsnT: 'HSN — কোড বা নাম লিখুন', hsnPh: 'যেমন 5407 বা cotton', useTyped: '{c} যেমন লেখা তেমন নিন', rateT: 'GST রেট', newRate: 'নতুন রেট %', done: 'ঠিক আছে', remove: 'সরান', cancel: 'বাতিল',
    discT: 'ছাড়', discOff: 'কম', vT: 'ভেন্ডর কার্ড', vName: 'ভেন্ডরের নাম', gstin: 'GST নম্বর', state: 'রাজ্য', phone: 'ফোন / WhatsApp', address: 'ঠিকানা', contact: 'যোগাযোগের ব্যক্তি', optional: 'ইচ্ছে হলে',
    saveV: 'ভেন্ডর সেভ করুন', badGst: 'GST নম্বর ঠিক নয়। এতে ১৫টি অক্ষর ও সংখ্যা থাকে।', p1: 'রেট PO থেকে আলাদা', p2: 'বিলের পরিমাণ আসা মালের থেকে আলাদা', pNote: 'নোট (ইচ্ছে হলে)',
    saved: 'সেভ হয়েছে', owed: 'দিতে হবে —', another: 'আরেকটা এন্ট্রি', owe: 'আমাদের দেনা', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', loading: 'লোড হচ্ছে…', noTick: 'এই স্ক্রিনের জন্য "ভেন্ডরের নাম দেখুন" টিক লাগবে।',
    pickV: 'আগে ভেন্ডর বাছুন', noBillNo: 'বিল নম্বর লিখুন', noLines: 'এই বিলের চালানে টিক দিন', noHead: 'খাত বাছুন', noHsn: 'প্রতি লাইনে HSN ও GST রেট বাছুন', came: 'এসেছে',
    more: 'বিল আসা মালের বেশি হতে পারে না', enterBill: 'এই মালের বিল লিখুন', hsnEmpty: 'HSN তালিকা এখনো নেই। বিলে ছাপা কোড লিখুন।', hsn: 'HSN', split: 'GST ভাগ', at: 'এ' },
};
const L = pick(W);
// the two bill problems are saved in English (the owner's notice reads the same for everyone)
const FLAG_SAVE = { p1: 'Rate differs from the PO', p2: 'Bill quantity differs from what came' };
const up = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
const money = (v) => fmtMoney(v);

const STYLE = `<style>.be{display:grid;gap:8px;padding:10px;max-width:640px;margin:0 auto}
.be .in{border:1px solid var(--edge-soft);border-radius:10px;padding:6px 10px;background:var(--card);min-height:40px;display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.be .in small,.be small.s{color:var(--mute);font-size:12px}.be .in input{border:0;background:transparent;min-height:28px;padding:0;width:100%;font:inherit;min-width:0}
.be .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.be .g3 .in{display:block;padding:4px 9px}.be .g3 small{display:block}
.be .sw{display:grid;grid-template-columns:repeat(3,1fr);background:var(--gold-soft);border-radius:999px;padding:3px}.be .sw button{min-height:38px;border-radius:999px;background:transparent;font-size:14px;padding:0 4px}
.be .sw button.on{background:var(--maroon);color:var(--on-brand);font-weight:600}.be .sw button:disabled{opacity:.45}
.be table{width:100%;border-collapse:collapse;font-size:13px;background:var(--card);border:1px solid var(--edge-soft);border-radius:10px;overflow:hidden}
.be th{font-weight:500;color:var(--mute);font-size:11px;text-align:right;padding:5px 5px;background:var(--tint)}.be th:first-child{text-align:left}
.be td{padding:5px 5px;border-top:1px solid var(--edge-soft);text-align:right;font-variant-numeric:tabular-nums;vertical-align:top}.be td:first-child{text-align:left;overflow-wrap:anywhere}
.be td .tag{display:block;color:var(--gold-ink);font-size:11px;background:none;border:0;padding:2px 0;min-height:24px;text-align:left;cursor:pointer}.be td .tag.need{color:var(--red);font-weight:600}
.be tr.d td{background:var(--gold-tint);font-weight:600;text-align:left}
.be .q{width:54px;border:1.5px solid var(--gold);border-radius:7px;padding:4px 3px;text-align:center;font-weight:600;background:var(--card);min-height:32px;font:inherit;font-weight:600}
.be button.q{cursor:pointer}.be .q.e{color:var(--faint);font-weight:400;border-color:var(--edge-soft)}.be .q.w{width:100%;text-align:left;font-weight:400}.be td small.o{display:block;color:var(--gold-ink);font-size:11px}
.be .tot{color:var(--ink);background:var(--card);border:1px solid var(--edge-soft);border-radius:10px;padding:8px 10px;font-size:14px;display:grid;gap:2px}.be .tot>div{display:flex;justify-content:space-between;gap:8px}
.be .tot .big{font-weight:700;font-size:16px}.be .tot .sp{color:var(--mute);font-size:12px}.be .okc{color:var(--green);font-weight:600}.be .bad{color:var(--red);font-weight:600}
.be .bt{display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:6px}.be .bt button{min-height:46px;border-radius:999px;font-size:14px}
.be .lst{border:1px solid var(--edge-soft);border-radius:10px;overflow:hidden;background:var(--card)}.be .lst>*{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 10px;border-top:1px solid var(--edge-soft);font-size:14px;width:100%;background:var(--card);border-left:0;border-right:0;border-bottom:0;border-radius:0;text-align:left;min-height:44px}
.be .lst>*:first-child{border-top:0}.be .lst .on{background:var(--green-soft)}.be .lst .alt{color:var(--gold-ink);background:var(--gold-tint);font-weight:600}.be .lst small{color:var(--mute);display:block}
.be .tg{font-size:11px;border-radius:999px;padding:1px 8px;background:var(--gold-tint);color:var(--gold-ink);white-space:nowrap}.be .tg.late{background:var(--red-soft);color:var(--red)}
.be .lnk{color:var(--gold-ink);font-size:13px;background:none;border:0;text-align:left;min-height:40px;padding:0;cursor:pointer}
.be-pop{position:fixed;inset:0;z-index:60;background:rgba(10,42,36,.35);display:flex;align-items:flex-end;justify-content:center}
.be-pop>div{background:var(--card);border-radius:18px 18px 0 0;padding:14px;width:100%;max-width:520px;max-height:88vh;overflow:auto;display:grid;gap:8px;border-top:3px solid var(--gold)}
.be-pop h4{margin:0;font-size:14px;color:var(--gold-ink)}.be-pop input{width:100%}.be-pop .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.be-pop .sw{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--gold-soft);border-radius:999px;padding:3px}.be-pop .sw button{min-height:38px;border-radius:999px;background:transparent}
.be-pop .sw button.on{background:var(--maroon);color:var(--on-brand);font-weight:600}.be-pop .res{border:1px solid var(--edge-soft);border-radius:10px;overflow:hidden;max-height:230px;overflow-y:auto}
.be-pop .res button{display:block;width:100%;text-align:left;background:var(--card);border:0;border-top:1px solid var(--edge-soft);border-radius:0;padding:9px 10px;min-height:42px;font-size:13px}
.be-pop .res button:first-child{border-top:0}.be-pop .res button.on{background:var(--green-soft);font-weight:600}
@media(min-width:700px){.be-pop{align-items:center}.be-pop>div{border-radius:18px}}</style>`;

let S = null, root = null, data = null, B = null, onBack = null, onSaved = null, hsnT = 0, hsnSeq = 0;
const fresh = (o = {}) => ({ mode: '', v: '', vq: '', vOpen: false, no: '', date: todayIST(), photo: '', grns: {}, lines: {}, ex: [], head: '', newHead: false, billDisc: { kind: '', value: '' },
  printed: '', flags: {}, flagNote: '', pop: null, split: false, saving: false, saved: null, err: '', ...o });
const card = () => (B && B.vendorList || []).find((x) => up(x.name) === up(S.v)) || null;
const cardDone = (c) => !!c && (!!c.gstin || c.unreg);
const reg = () => { const c = card(); return !!(c && c.gstin); };
const intra = () => { const c = card(); return !!(c && c.gstin && c.state === B.ourState); };
// sister firms: the order went to one firm, the bill may come from the other — its waiting challans are offered too, under its name
const sisOf = () => ((B && B.sisters) || {})[up(S.v)] || [];
const waitOf = () => { const ss = sisOf().map(up); return (B && B.wait || []).filter((w) => up(w.v) === up(S.v) || ss.includes(up(w.v))); };
const waitList = (ws, row) => { const own = ws.filter((w) => up(w.v) === up(S.v));
  return own.map(row).join('') + sisOf().map((n) => { const r = ws.filter((w) => up(w.v) === up(n)); return r.length ? `<div class="sis"><small><b>${L('fromSis')} ${esc(fmtName(n))}</b></small></div>` + r.map(row).join('') : ''; }).join(''); };
const xid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const newEx = () => ({ id: xid(), item: '', uom: '', qty: '', rate: '', dk: '', dv: '', hsn: '', gst: '' });

/** the lines of the bill as they stand: goods = the lines of the ticked challans, expense = the typed lines */
function billLines() {
  if (S.mode === 'expense') return S.ex.map((e) => ({ key: e.id, ex: true, ...e, st: e }));
  const out = [];
  waitOf().filter((w) => S.grns[w.grn]).forEach((w) => (w.lines || []).forEach((l) => {
    const st = (S.lines[l.rid] = S.lines[l.rid] || { qty: String(l.qty), rate: l.rate != null ? String(l.rate) : '', dk: '', dv: '', hsn: l.hsn || '', gst: l.gst != null ? String(l.gst) : '' });
    out.push({ key: l.rid, rid: l.rid, grn: w.grn, design: l.design, colour: l.colour, item: l.item, uom: l.uom, came: l.qty, poRate: l.poRate, ...st, st });
  }));
  return out;
}
const calcNow = () => { const ls = billLines(); return { ls, c: billCalc(ls.map((l) => ({ qty: l.qty, rate: l.rate, discKind: l.dk, discValue: l.dv, hsn: l.hsn, gst: l.gst })), S.billDisc, reg(), intra()) }; };

/** the body the server expects (ruh_po_bill2_save) */
export function billPayload(st, lines) {
  return { kind: st.mode === 'expense' ? 'expense' : 'goods', v: st.v, no: st.no, date: st.date, photo: st.photo || '', head: st.mode === 'expense' ? st.head : '', printedTotal: String(st.printed || '').trim(),
    billDisc: { kind: st.billDisc.kind || '', value: String(st.billDisc.value || '') }, grns: st.mode === 'expense' ? [] : Object.keys(st.grns).filter((g) => st.grns[g]),
    flags: Object.keys(st.flags).filter((k) => st.flags[k]).map((k) => ({ type: FLAG_SAVE[k] || k, note: (st.flagNote || '').trim() })),
    lines: lines.map((l) => ({ ...(l.ex ? { item: (l.item || '').trim(), uom: l.uom || '' } : { rid: l.rid }), qty: String(l.qty || '0'), rate: String(l.rate || ''), discKind: l.dk || '', discValue: String(l.dv || ''), hsn: l.hsn || '', gst: String(l.gst ?? '') })) };
}

const discBtn = (l, base) => { const o = discOther(base, l.dk, l.dv), has = l.dk && Number(l.dv) > 0;
  return `<button class="q${has ? '' : ' e'}" data-dsc="${esc(l.key)}">${has ? (l.dk === 'pct' ? esc(l.dv) + '%' : '₹' + fmtNum(l.dv)) : '—'}</button>${o ? `<small class="o">${o.rs != null ? money(o.rs) : o.pct + '%'}</small>` : ''}`; };
const hsnTag = (l) => reg() ? `<button class="tag${hsnOk(l.hsn) && String(l.gst) !== '' ? '' : ' need'}" data-hsn="${esc(l.key)}">${hsnOk(l.hsn) ? esc(l.hsn) : L('hsn')} · ${String(l.gst) !== '' ? esc(l.gst) + '%' : L('gst') + ' %'} ▾</button>` : '';

function totalsHtml(c) {
  const m = billMatch(c.total, S.printed, B.roundOff), inter = !intra();
  return `<div><span>${L('qr')}</span><span>${money(c.gross)}</span></div>${c.discount ? `<div><span>${L('discount')}</span><span>− ${money(c.discount)}</span></div>` : ''}
    <div><span>${L('before')}</span><span>${money(c.taxable)}</span></div>
    ${reg() ? `<div><button class="lnk keepcase" style="min-height:24px" id="espl">${L('gstAll')} (${inter ? L('igst') : L('cs')}) ▾</button><span>${money(c.gst)}</span></div>` : `<div class="sp"><span>${L('noGst')}</span><span>₹0</span></div>`}
    ${S.split && reg() ? c.split.map((g) => `<div class="sp"><span>${esc(g.hsn || '—')} · ${money(g.taxable)} ${L('at')} ${g.pct}%</span><span>${inter ? money(g.gst) : money(g.gst / 2) + ' + ' + money(g.gst / 2)}</span></div>`).join('') : ''}
    <div class="big"><span>${L('total')}</span><span data-etotal>${money(c.total)}</span></div>
    <div style="align-items:center"><span>${L('printed')}</span><input id="eprt" class="q" style="width:110px" inputmode="decimal" value="${esc(S.printed)}"></div>
    <div>${!m.typed ? `<span class="sp">${L('typeP')}</span>` : m.ok ? `<span class="okc" data-ematch="ok">✓ ${L('match')}${m.diff ? ' (' + (m.diff > 0 ? '+' : '−') + money(Math.abs(m.diff)) + ')' : ''}</span>` : `<span class="bad" data-ematch="no">${L('diff')} ${money(Math.abs(m.diff))}</span>`}<span></span></div>`;
}

function linesTable(ls, c) {
  const head = `<tr><th>${L('item')}</th><th>${L('qty')}</th><th>${L('rate')}</th><th>${L('disc')}</th><th>${L('amount')}</th></tr>`;
  let last = '';
  const rows = ls.map((l, i) => { const x = c.lines[i], grp = l.ex ? '' : `${l.design} · ${fmtName(l.colour)}`, gh = !l.ex && grp !== last ? `<tr class="d"><td colspan="5">${esc(grp)}</td></tr>` : ''; last = grp;
    return `${gh}<tr data-row="${esc(l.key)}"><td>${l.ex ? `<input class="q w" data-exi="${esc(l.key)}" maxlength="120" placeholder="${esc(L('what'))}" value="${esc(l.item)}">` : `${esc(fmtName(l.item))} <small class="s">${esc(unitText(l.uom))}</small>`}${hsnTag(l)}</td>
      <td><input class="q" inputmode="decimal" data-q="${esc(l.key)}" value="${esc(l.qty)}">${l.ex ? '' : `<small class="o">${L('came')} ${fmtNum(l.came)}</small>`}</td>
      <td><input class="q" inputmode="decimal" data-r="${esc(l.key)}" value="${esc(l.rate)}"></td>
      <td>${discBtn(l, x.gross)}</td><td data-amt="${esc(l.key)}">${fmtNum(x.net)}${l.ex && ls.length > 1 ? `<button class="tag" data-exx="${esc(l.key)}" style="text-align:right;width:100%">✕</button>` : ''}</td></tr>`; }).join('');
  return `<table>${head}${rows}</table>`;
}

function popHtml() {
  const P = S.pop; if (!P) return '';
  let b = '';
  if (P.t === 'vendor') { const g = gstinClean(P.gstin), st = stateOf(g);
    b = `<h4>${L('vT')}</h4><label><small class="s">${L('vName')}</small><input id="pvn" maxlength="80" autocapitalize="characters" value="${esc(P.name)}"${P.fixed ? ' readonly' : ''}></label>
      <label><small class="s">${L('gstin')}</small><input id="pvg" maxlength="15" autocapitalize="characters" autocomplete="off" value="${esc(P.unreg ? '' : P.gstin)}"${P.unreg ? ' disabled' : ''}></label>
      <small class="s" id="pvs">${st ? L('state') + ': <b>' + esc(stateName(st) || st) + '</b>' : ''}</small>
      <div class="g2"><label><small class="s">${L('phone')}</small><input id="pvp" inputmode="tel" maxlength="20" placeholder="${L('optional')}" value="${esc(P.phone)}"></label>
        <label><small class="s">${L('contact')}</small><input id="pvc" maxlength="60" placeholder="${L('optional')}" value="${esc(P.contact)}"></label></div>
      <label><small class="s">${L('address')}</small><input id="pva" maxlength="200" placeholder="${L('optional')}" value="${esc(P.address)}"></label>
      <button class="chip${P.unreg ? ' on' : ''}" id="pvu">${L('noGst')}</button>
      ${P.err ? `<div class="msg">${esc(P.err)}</div>` : ''}
      <div class="g2"><button class="big" data-px>${L('cancel')}</button><button class="btn-main big" id="pvs1">${L('saveV')}</button></div>`;
  } else if (P.t === 'hsn') {
    b = `<h4>${L('hsnT')}</h4><input id="phq" autocomplete="off" placeholder="${esc(L('hsnPh'))}" value="${esc(P.q)}">
      ${B.hsnLoaded ? '' : `<small class="s">${L('hsnEmpty')}</small>`}<div class="res" id="phr">${hsnRes(P)}</div>
      <h4>${L('rateT')}</h4><div class="sw">${(B.gstRates || []).map((r) => `<button data-prate="${r}" class="${String(P.gst) === String(r) ? 'on' : ''}">${r}%</button>`).join('')}<button data-prate="+" class="${P.newRate ? 'on' : ''}">＋</button></div>
      ${P.newRate ? `<input id="phn" inputmode="decimal" placeholder="${esc(L('newRate'))}" value="${esc(P.gst)}">` : ''}
      <div class="g2"><button class="big" data-px>${L('cancel')}</button><button class="btn-main big" id="phs">${L('done')}</button></div>`;
  } else if (P.t === 'disc') { const o = discOther(P.base, P.kind, P.value);
    b = `<h4>${L('discT')}</h4><div class="g2"><div class="sw"><button data-pdk="rs" class="${P.kind === 'rs' ? 'on' : ''}">₹</button><button data-pdk="pct" class="${P.kind === 'pct' ? 'on' : ''}">%</button></div>
      <input id="pdv" inputmode="decimal" value="${esc(P.value)}"></div><small class="s" id="pdo">${o ? '= ' + (o.rs != null ? money(o.rs) : o.pct + '%') + ' ' + L('discOff') + ' ' + money(P.base) : ''}</small>
      <div class="g2"><button class="big" id="pdr">${L('remove')}</button><button class="btn-main big" id="pds">${L('done')}</button></div>`;
  } else if (P.t === 'flag') {
    b = `<h4>${L('problem')}</h4>${['p1', 'p2'].map((k) => `<button class="chip${S.flags[k] ? ' on' : ''}" data-pfl="${k}" style="justify-self:start">${L(k)}</button>`).join('')}
      <input id="pfn" maxlength="100" placeholder="${esc(L('pNote'))}" value="${esc(S.flagNote)}"><button class="btn-main big" data-px>${L('done')}</button>`;
  }
  return `<div class="be-pop" data-pop="${P.t}"><div>${b}</div></div>`;
}
const hsnRes = (P) => { const q = String(P.q || '').replace(/\s/g, ''), typed = hsnOk(q) && !(P.list || []).some((x) => x.code === q);
  return (P.list || []).map((x) => `<button data-phc="${esc(x.code)}" class="${P.hsn === x.code ? 'on' : ''}"><b>${esc(x.code)}</b> · ${esc(x.name)}</button>`).join('')
    + (typed ? `<button data-phc="${esc(q)}" class="${P.hsn === q ? 'on' : ''}">${esc(L('useTyped').replace('{c}', q))}</button>` : '')
    + (P.hsn && !typed && !(P.list || []).some((x) => x.code === P.hsn) ? `<button class="on" data-phc="${esc(P.hsn)}"><b>${esc(P.hsn)}</b> ✓</button>` : ''); };

function draw() {
  setTitle('PO', 'New entry');
  let body;
  if (!B) body = `<p class="muted">${L('loading')}</p>`;
  else if (!B.vendors) body = `<p class="muted">${L('noTick')}</p>`;
  else if (S.saved) { const r = S.saved;
    body = `<div class="tot"><div class="big okc"><span>✓ ${L('saved')}</span><span>${esc(r.no || '')}</span></div><div><span>${money(r.owed)} ${L('owed')} <b>${esc(fmtName(S.v))}</b></span></div>
      <div class="sp"><span>${L('before')} ${money(r.taxable)} · ${L('gstAll')} ${money(Number(r.cgst) + Number(r.sgst) + Number(r.igst))}</span></div><div class="sp"><span>${L('owedNote')}</span></div></div>
      <button class="btn-main big" id="enew">${L('another')}</button><button class="big" id="eowe">${L('owe')}</button>`;
  } else {
    const c0 = card(), q = up(S.vq), list = S.vOpen ? (B.vendorList || []).filter((x) => !q || up(x.name).includes(q)).slice(0, 8) : [], exact = (B.vendorList || []).some((x) => up(x.name) === q);
    const vbox = S.v ? `<div class="in"><span style="min-width:0"><b>${esc(fmtName(S.v))}</b><br><small>${c0 && c0.gstin ? L('gst') + ' ' + esc(c0.gstin) + (stateName(c0.state) ? ' · ' + esc(stateName(c0.state)) : '') : c0 && c0.unreg ? L('noGst') : `<span class="bad">${L('fillCard')}</span>`}</small></span>
        <span style="display:flex;gap:6px;flex:none"><button class="chip" id="evc">✎</button><button class="chip" id="evx">✕</button></span></div>`
      : `<div class="in"><input id="ev" autocomplete="off" autocapitalize="characters" placeholder="${esc(L('vendor'))}" value="${esc(S.vq)}"><span>⌕</span></div>
        ${S.vOpen ? `<div class="lst">${list.map((x) => `<button data-vp="${esc(x.name)}"><span><b>${esc(fmtName(x.name))}</b><small>${x.gstin ? L('gst') + ' ' + esc(x.gstin) : x.unreg ? L('noGst') : ''}${x.wait ? ` · ${x.wait} ${L('waiting').toLowerCase()}` : ''}</small></span><span>›</span></button>`).join('')}
          ${q.length >= 2 && !exact ? `${list.length ? '' : `<div><small>${L('noV')}</small></div>`}<button class="alt" id="evn"><span>＋ ${L('addV')} “${esc(S.vq.trim())}”</span><span>›</span></button>` : ''}</div>` : ''}`;
    const canBill = B.rates && B.canWork;
    const sw = `<div class="sw">${[['challan', L('challan'), B.canWork], ['bill', L('bill'), canBill], ['expense', L('expense'), canBill]].map(([k, n, ok]) => `<button data-mode="${k}" class="${S.mode === k ? 'on' : ''}"${ok ? '' : ' disabled'}>${n}</button>`).join('')}</div>${canBill ? '' : `<small class="s">${L('needRates')}</small>`}`;
    const ws = S.v ? waitOf() : [], today = B.today || todayIST();
    const waitRow = (w, tick) => { const d = daysBetween(w.date, today); return `<${tick ? 'button data-tk="' + esc(w.grn) + '"' : 'div'} class="${tick && S.grns[w.grn] ? 'on' : ''}"><span>${tick ? (S.grns[w.grn] ? '☑ ' : '☐ ') : ''}<b>${esc(w.challan || w.grn)}</b> · ${esc(w.po)}<small>${fmtDay(w.date)} · ${fmtNum(w.qty)}</small></span><span class="tg${d > 7 ? ' late' : ''}">${d} ${L('days')}</span></${tick ? 'button' : 'div'}>`; };
    let part = '';
    if (S.v && S.mode === 'challan') {
      part = `<button class="btn-main big" id="ecnt">${L('count')} ›</button><small class="s">${L('countH')}</small>
        <small class="s" style="margin-top:6px"><b>${L('waiting')}</b></small><div class="lst">${ws.length ? waitList(ws, (w) => waitRow(w, false)) : `<div><small>${L('none')}</small></div>`}</div>`;
    } else if (S.v && (S.mode === 'bill' || S.mode === 'expense')) {
      const { ls, c } = calcNow(), exp = S.mode === 'expense';
      const top = `<div class="g3"><label class="in"><small>${L('billNo')}</small><input id="eno" maxlength="40" autocapitalize="characters" value="${esc(S.no)}"></label>
        <label class="in"><small>${L('date')}</small><input id="edt" type="date" max="${todayIST()}" value="${esc(S.date)}"></label>
        <button class="in" id="eph" style="text-align:left"><small>${L('photo')}</small>${S.photo ? L('taken') : '📷 ' + L('take')}</button></div>`;
      const pick2 = exp ? `<small class="s"><b>${L('head')}</b></small><div class="chips" style="display:flex;gap:6px;flex-wrap:wrap">${(B.heads || []).map((h) => `<button class="chip${up(S.head) === up(h) && !S.newHead ? ' on' : ''}" data-hd="${esc(h)}">${esc(h)}</button>`).join('')}<button class="chip${S.newHead ? ' on' : ''}" id="ehn">${L('newHead')}</button></div>
          ${S.newHead ? `<input id="ehi" maxlength="40" placeholder="${esc(L('headPh'))}" value="${esc(S.head)}">` : ''}`
        : `<small class="s"><b>${L('tick')}</b></small><div class="lst">${waitList(ws, (w) => waitRow(w, true))}<button class="alt" id="ecn2"><span>${L('countNow')}</span><span>›</span></button></div>`;
      part = top + pick2 + (ls.length ? linesTable(ls, c) + (exp ? `<button class="lnk" id="eadd">${L('addLine')}</button>` : '') + `<div class="tot" id="etot">${totalsHtml(c)}</div>` : '')
        + (S.err ? `<div class="msg">${esc(S.err)}</div>` : '')
        + `<div class="bt"><button id="ebd" class="${S.billDisc.kind && Number(S.billDisc.value) > 0 ? 'chip on' : ''}">${S.billDisc.kind && Number(S.billDisc.value) > 0 ? L('discount') + ' ' + (S.billDisc.kind === 'pct' ? esc(S.billDisc.value) + '%' : money(S.billDisc.value)) : L('billDisc')}</button>
          <button id="efl" class="${Object.values(S.flags).some(Boolean) ? 'chip on' : ''}">${L('problem')}</button><button id="esv" class="btn-main" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button></div><small class="s">${L('owedNote')}</small>`;
    }
    body = vbox + (S.v ? (S.only ? (canBill ? '' : `<small class="s">${L('needRates')}</small>`) : sw) + part : '') + popHtml();   // only: opened from "+ New" as Bill came or Expense — no switch
  }
  root.innerHTML = `${STYLE}<i hidden data-route="entry"></i>${topBar({ titleHtml: S.only ? L(S.mode === 'expense' ? 'expense' : 'billCame') : L('title'), back: 'id="eb"', backLabel: L('back'), practice: poTest() })}<main class="be" data-entry="${esc(S.mode || 'start')}">${body}</main>`;
  wire();
}

function refreshTotals() {   // while typing: only the amounts and the totals are redrawn, so the keyboard stays up
  const { ls, c } = calcNow(), box = root.querySelector('#etot'); if (!box) return;
  if (S.err) { S.err = ''; const m = root.querySelector('.be .msg'); if (m) m.remove(); }
  const keep = document.activeElement && document.activeElement.id === 'eprt', pos = keep ? document.activeElement.selectionStart : 0;
  box.innerHTML = totalsHtml(c); wireTotals();
  if (keep) { const n = root.querySelector('#eprt'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* number box */ } } }
  ls.forEach((l, i) => { const a = [...root.querySelectorAll('[data-amt]')].find((x) => x.dataset.amt === l.key); if (a && a.firstChild) a.firstChild.nodeValue = fmtNum(c.lines[i].net); });
}
function wireTotals() {
  const p = root.querySelector('#eprt'); if (p) p.oninput = () => { const v = numClean(p.value); if (v !== p.value) p.value = v; S.printed = v; refreshTotals(); };
  const sp = root.querySelector('#espl'); if (sp) sp.onclick = () => { S.split = !S.split; refreshTotals(); };
}

function openVendorPop(name, fixed) { const c = (B.vendorList || []).find((x) => up(x.name) === up(name)) || {};
  S.pop = { t: 'vendor', name: c.name || up(name), fixed: !!fixed, gstin: c.gstin || '', unreg: !!c.unreg, phone: c.phone || '', address: c.address || '', contact: c.contact || '', err: '' }; draw(); }

async function hsnSearch() { const P = S.pop; if (!P || P.t !== 'hsn') return; const q = String(P.q || '').trim(), my = ++hsnSeq;
  if (q.length < 2 || !B.hsnLoaded) { P.list = []; } else { try { const r = await rpc('ruh_po_hsn_search', { p_q: q }); if (my !== hsnSeq || S.pop !== P) return; P.list = (r && r.list) || []; } catch { P.list = []; } }
  const box = root.querySelector('#phr'); if (box) { box.innerHTML = hsnRes(P); wireHsnRes(); } }
function wireHsnRes() { root.querySelectorAll('[data-phc]').forEach((b) => b.onclick = () => { S.pop.hsn = b.dataset.phc; const box = root.querySelector('#phr'); box.innerHTML = hsnRes(S.pop); wireHsnRes(); }); }

function wire() {
  const $ = (s) => root.querySelector(s), on = (s, f) => { const e = $(s); if (e) e.onclick = f; }, all = (s, f) => root.querySelectorAll(s).forEach(f);
  const dirty = () => !S.saved && !!(S.no || S.photo || S.printed || Object.keys(S.grns).some((g) => S.grns[g]) || S.ex.some((e) => e.item || e.qty));
  on('#eb', async () => { if (S.pop) { S.pop = null; return draw(); } if (!(await askLeave(dirty(), root.querySelector('#esv')))) return; onBack(); });
  const ev = $('#ev'); if (ev) { ev.onfocus = () => { if (!S.vOpen) { S.vOpen = true; draw(); const n = $('#ev'); if (n) n.focus(); } };
    ev.oninput = () => { const c = ev.selectionStart; S.vq = ev.value; S.vOpen = true; draw(); const n = $('#ev'); if (n) { n.focus(); n.setSelectionRange(c, c); } }; }
  const pickV = (name) => { S.v = name; S.vq = ''; S.vOpen = false; S.grns = {}; S.lines = {}; S.err = ''; if (!S.mode) S.mode = waitOf().length && B.rates && B.canWork ? 'bill' : 'challan';
    if (S.mode !== 'challan' && !cardDone(card())) return openVendorPop(name, true); draw(); };
  all('[data-vp]', (b) => b.onclick = () => pickV(b.dataset.vp));
  on('#evn', () => openVendorPop(S.vq, false));
  on('#evx', async () => { if (!(await askLeave(dirty(), root.querySelector('#esv')))) return; S = fresh(); draw(); });
  on('#evc', () => openVendorPop(S.v, true));
  all('[data-mode]', (b) => b.onclick = () => { S.mode = b.dataset.mode; S.err = ''; if (S.mode === 'expense' && !S.ex.length) S.ex = [newEx()];
    if (S.mode !== 'challan' && !cardDone(card())) return openVendorPop(S.v, true); draw(); });
  // Challan = today's Receive goods for this vendor; "count now" from a bill comes back here with that challan ticked
  const toGrn = (forBill) => { const keep = { ...S, pop: null }, el = root, d0 = data, bk = onBack, sv = onSaved;
    const again = (o) => openEntry(el, d0, bk, sv, o);
    import('./grn_screen.js').then((m) => m.openGrn(el, d0, () => again({ v: keep.v, mode: keep.mode, only: keep.only, no: keep.no, date: keep.date, photo: keep.photo }), sv, undefined,
      { compact: true, sup: keep.v, challan: forBill ? keep.no : '', billBtn: B.rates && B.canWork ? { label: L('enterBill'), go: (done) => again({ v: keep.v, mode: 'bill', only: keep.only, no: forBill ? keep.no : '', date: keep.date, photo: keep.photo, tick: (done || []).map((r) => r.grn).filter(Boolean) }) } : null }))
      .catch(() => toast(L('err'), true)); };
  on('#ecnt', () => toGrn(false)); on('#ecn2', () => toGrn(true));
  all('[data-tk]', (b) => b.onclick = () => { const g = b.dataset.tk; S.grns[g] = !S.grns[g]; S.err = ''; draw(); });
  const typed = (sel, put, dec) => { const e = $(sel); if (e) e.oninput = () => { if (dec) { const c = numClean(e.value); if (c !== e.value) e.value = c; } put(e.value); }; };
  typed('#eno', (v) => { S.no = v.toUpperCase(); }); typed('#ehi', (v) => { S.head = v; });
  const dt = $('#edt'); if (dt) dt.onchange = () => { S.date = dt.value; };
  on('#eph', async () => { if (S.photo) return lightbox(S.photo); const raw = await pickPhoto(true); if (!raw) return; const cut = await cropPhoto(raw); if (!cut) return; S.photo = cut; draw(); });
  all('[data-hd]', (b) => b.onclick = () => { S.head = b.dataset.hd; S.newHead = false; draw(); });
  on('#ehn', () => { S.newHead = true; S.head = ''; draw(); const n = $('#ehi'); if (n) n.focus(); });
  const lineOf = (k) => (S.mode === 'expense' ? S.ex.find((e) => e.id === k) : S.lines[k]);
  all('[data-q]', (e) => e.oninput = () => { const c = numClean(e.value); if (c !== e.value) e.value = c; lineOf(e.dataset.q).qty = e.value; refreshTotals(); });
  all('[data-r]', (e) => e.oninput = () => { const c = numClean(e.value); if (c !== e.value) e.value = c; lineOf(e.dataset.r).rate = e.value; refreshTotals(); });
  all('[data-exi]', (e) => e.oninput = () => { lineOf(e.dataset.exi).item = e.value; });
  all('[data-exx]', (b) => b.onclick = () => { S.ex = S.ex.filter((x) => x.id !== b.dataset.exx); draw(); });
  on('#eadd', () => { const p = S.ex[S.ex.length - 1] || {}; S.ex.push({ ...newEx(), hsn: p.hsn || '', gst: p.gst || '' }); draw(); });
  all('[data-hsn]', (b) => b.onclick = () => { const l = lineOf(b.dataset.hsn); S.pop = { t: 'hsn', key: b.dataset.hsn, q: l.hsn || '', hsn: l.hsn || '', gst: l.gst ?? '', list: [], newRate: false }; draw(); hsnSearch(); });
  all('[data-dsc]', (b) => b.onclick = () => { const l = lineOf(b.dataset.dsc), base = Math.round((Number(l.qty) || 0) * (Number(l.rate) || 0) * 100) / 100; S.pop = { t: 'disc', key: b.dataset.dsc, kind: l.dk || 'rs', value: l.dv || '', base }; draw(); });
  on('#ebd', () => { const { c } = calcNow(); S.pop = { t: 'disc', key: '', kind: S.billDisc.kind || 'rs', value: S.billDisc.value || '', base: Math.round((c.gross - c.lineDisc) * 100) / 100 }; draw(); });
  on('#efl', () => { S.pop = { t: 'flag' }; draw(); });
  wireTotals();
  on('#esv', save); on('#enew', () => { S = fresh(); draw(); });
  on('#eowe', () => { const el = root, d0 = data, bk = onBack, sv = onSaved; import('./owe_screen.js').then((m) => m.openOwe(el, d0, bk, sv, up(S.v))).catch(() => toast(L('err'), true)); });
  // ── pop-ups
  const P = S.pop; if (!P) return;
  all('[data-px]', (b) => b.onclick = () => { if (P.t === 'flag') { const n = $('#pfn'); if (n) S.flagNote = n.value; } S.pop = null; if (S.cardOnly && P.t === 'vendor') return onBack && onBack(); draw(); });
  const bg = $('.be-pop'); if (bg) bg.onclick = (e) => { if (e.target === bg && P.t !== 'vendor') { S.pop = null; draw(); } };
  if (P.t === 'vendor') {
    const g = $('#pvg'); if (g) g.oninput = () => { const c = gstinClean(g.value); if (c !== g.value) g.value = c; P.gstin = c; if (P.err) { P.err = ''; const m = root.querySelector('.be-pop .msg'); if (m) m.remove(); } const st = stateOf(c); $('#pvs').innerHTML = st ? L('state') + ': <b>' + esc(stateName(st) || st) + '</b>' : ''; };
    [['#pvn', 'name'], ['#pvp', 'phone'], ['#pvc', 'contact'], ['#pva', 'address']].forEach(([s, k]) => { const e = $(s); if (e) e.oninput = () => { P[k] = e.value; }; });
    on('#pvu', () => { P.unreg = !P.unreg; P.err = ''; draw(); });
    on('#pvs1', async () => { if (!P.unreg && !gstinOk(P.gstin)) { P.err = L('badGst'); return draw(); }
      try { const r = await saveOnce('ruh_po_vendor_card_save', { p: { name: P.name, gstin: P.unreg ? '' : P.gstin, unregistered: !!P.unreg, phone: P.phone, address: P.address, contact: P.contact } });
        if (!r || !r.ok) { P.err = (r && r.msg) || L('err'); return draw(); }
        const c = r.card, i = (B.vendorList || []).findIndex((x) => up(x.name) === up(c.name)), row = { po: false, owed: 0, wait: 0, ...(i >= 0 ? B.vendorList[i] : {}), ...c };
        if (i >= 0) B.vendorList[i] = row; else (B.vendorList = B.vendorList || []).push(row);
        if (S.cardOnly) { S.pop = null; toast(L('saved')); return onBack && onBack(); }   // opened from Suppliers: back to the list, which reads the cards again
        const isNew = !S.v; S.v = row.name; S.vq = ''; S.vOpen = false; S.pop = null; if (isNew && !S.mode) S.mode = B.rates && B.canWork ? 'expense' : 'challan'; if (S.mode === 'expense' && !S.ex.length) S.ex = [newEx()]; draw();
      } catch { P.err = L('err'); draw(); } });
  } else if (P.t === 'hsn') {
    const q = $('#phq'); if (q) { q.oninput = () => { P.q = q.value; clearTimeout(hsnT); hsnT = setTimeout(hsnSearch, 250); const box = $('#phr'); box.innerHTML = hsnRes(P); wireHsnRes(); }; if (!P.hsn) q.focus(); }
    wireHsnRes();
    all('[data-prate]', (b) => b.onclick = () => { if (b.dataset.prate === '+') { P.newRate = true; P.gst = ''; } else { P.newRate = false; P.gst = b.dataset.prate; } draw(); const n = $('#phn'); if (n) n.focus(); });
    const nr = $('#phn'); if (nr) nr.oninput = () => { const c = numClean(nr.value); if (c !== nr.value) nr.value = c; P.gst = c; };
    on('#phs', () => { const l = lineOf(P.key); if (!l) { S.pop = null; return draw(); } const code = P.hsn || (hsnOk(P.q) ? String(P.q).replace(/\s/g, '') : '');
      l.hsn = code; l.gst = P.gst === '' ? '' : String(Number(P.gst));
      // the same item further down the bill takes the same HSN and rate when it has none yet
      const ls = billLines(), me = ls.find((x) => x.key === P.key);
      if (me && !me.ex) ls.forEach((x) => { if (x.key !== P.key && up(x.item) === up(me.item) && !x.st.hsn) { x.st.hsn = l.hsn; if (x.st.gst === '') x.st.gst = l.gst; } });
      S.pop = null; draw(); });
  } else if (P.t === 'disc') {
    all('[data-pdk]', (b) => b.onclick = () => { P.kind = b.dataset.pdk; const v = $('#pdv'); if (v) P.value = v.value; draw(); const n = $('#pdv'); if (n) n.focus(); });
    const v = $('#pdv'); if (v) { v.oninput = () => { const c = numClean(v.value); if (c !== v.value) v.value = c; P.value = c; const o = discOther(P.base, P.kind, P.value); $('#pdo').textContent = o ? '= ' + (o.rs != null ? money(o.rs) : o.pct + '%') + ' ' + L('discOff') + ' ' + money(P.base) : ''; }; v.focus(); }
    const put = (kind, value) => { if (P.key) { const l = lineOf(P.key); if (l) { l.dk = kind; l.dv = value; } } else S.billDisc = { kind, value }; S.pop = null; draw(); };
    on('#pds', () => put(Number(P.value) > 0 ? P.kind : '', Number(P.value) > 0 ? P.value : ''));
    on('#pdr', () => put('', ''));
  } else if (P.t === 'flag') {
    all('[data-pfl]', (b) => b.onclick = () => { const n = $('#pfn'); if (n) S.flagNote = n.value; S.flags[b.dataset.pfl] = !S.flags[b.dataset.pfl]; draw(); });
  }
}

async function save() {
  if (S.saving) return;
  const { ls, c } = calcNow(), exp = S.mode === 'expense', fail = (m) => { S.err = m; draw(); };
  if (!S.v) return fail(L('pickV'));
  if (!S.no.trim()) return fail(L('noBillNo'));
  if (!ls.length) return fail(L('noLines'));
  if (exp && !S.head.trim()) return fail(L('noHead'));
  if (!exp && ls.some((l) => Number(l.qty) > Number(l.came))) return fail(L('more'));
  if (reg() && ls.some((l) => Number(l.qty) > 0 && (!hsnOk(l.hsn) || String(l.gst) === ''))) return fail(L('noHsn'));
  const m = billMatch(c.total, S.printed, B.roundOff);
  if (!m.typed) return fail(L('typeP'));
  if (!m.ok) return fail(`${L('diff')} ${money(Math.abs(m.diff))}`);
  S.saving = true; S.err = ''; draw();
  try {
    const r = await saveOnce('ruh_po_bill2_save', { p: billPayload(S, ls) });
    S.saving = false;
    if (!r || !r.ok) return fail((r && r.msg) || L('err'));
    S.saved = r; draw();
    if (onSaved) onSaved().catch(() => { });
    load(true);
  } catch (e) { S.saving = false; fail(String(e && e.message) === 'signed-out' ? 'Please sign in again.' : L('err')); }
}

async function load(quiet) {
  try { const r = await rpc('ruh_po_bill2_data', { p_test: poTest() }); if (r && r.ok) { B = r; if (S.tick) { S.tick.forEach((g) => { S.grns[g] = true; }); S.tick = null; } } else if (!B) B = { vendors: false }; }
  catch { if (!B) B = { vendors: false }; }
  // 2 Jan 2027: opened from Purchase › Suppliers for one supplier's card only — the card opens at once (no tick for vendor names: the screen's own message shows)
  if (S.cardOnly && !S.cardShown && B && B.vendors) { S.cardShown = true; return openVendorPop(S.v, true); }
  if (!quiet || !S.saved) { if (!S.pop && !(quiet && root.querySelector('.be input:focus'))) draw(); }
}

/** open the entry screen. start: { v, mode, no, date, photo, tick: [grn…] } when coming back from Receive goods or from We owe */
export function openEntry(el, d, goBack, saved, start) {
  root = el; data = d; onBack = goBack; onSaved = saved || null; S = fresh(start || {});
  if (S.mode === 'expense' && !S.ex.length) S.ex = [newEx()];
  draw(); load();
}
