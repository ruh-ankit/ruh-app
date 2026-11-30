// Business Analysis (rulebook "Rulebook – Business Analysis"; server build 30 Nov 2026 night, part 2 by H13). READ-ONLY: the Google app
// still reads the Ruh Reports folder; the sync copies what it read and ba.refresh() works everything out every 15 minutes.
// Tabs: Health (+ Expand-style dashboard), Sales (month × channel, channels, sizes, colours, returns), Customers, Designs,
// Grades (customer / vendor suggestions A+ / A / B / C, Super Admin approves — TEST saves), Buying (vendors, late PO lines,
// karigars), Agents, Marketplace, Money, Uploads. Money screens only for "Full View Only For" (Settings).
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, stats, menu } from '../../shared/clean.js';
import { navHtml, card, grid, rows, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtDay, fmtNum, fmtMoney, fmtName, fmtMonth } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';
import { viewReal } from '../../shared/config.js';
// REAL VIEW (lead 01:05): no TEST row in any number — grade approvals and typed portal numbers are TEST saves, so they are hidden
const real = () => viewReal();

const W = {
  en: { title: 'Business Analysis', every: 'orders every ~%n days', checkStock: 'Check stock', cover: '~%n days of stock', tillDay: 'till %d', inJob: 'In a job card', dueIn30: 'due in 30 days', lateHalf: 'late, counted half', oldDues: 'Over 180 days late', toPayAll: 'To pay (all)', retReport: 'Returns report', partiesW: 'parties', lateLots: 'Late lots', job: 'Lot', stage: 'Stage', sett: 'Settings', hSet: 'Settings change in the Google app during the parallel run.', h_growth: 'Sales growth', h_ret: 'Returns', h_paid: 'Days to get paid', h_stockdays: 'Days of stock', h_ontime: 'Made and bought on time', h_top5: 'Sales from top 5 shops', doThis: 'Do this', hlt: 'Portal health', typeMonth: 'Type this month', saveW: 'Save', m_tier: 'Tier', m_rating: 'Rating', m_ret: 'Return %', m_sellerRet: 'Seller returns %', m_regional: 'Regional %', m_buyerRet: 'Buyer returns %', m_rto: 'RTO %', m_cancel: 'Cancellations %', t_ret: 'Comes back a lot', t_restock: 'Restock', t_search: 'Searched size in stock', t_slow: 'Designs in stock, 0–1 sold online in 90 days', perMonth: 'a month', shipped: 'shipped', amtW: 'Amount', daysH: 'Days', books: 'Books', checks: 'Checks', fc3: 'Next 3 months', missing: 'Cost missing this month', cashHigh: 'Cash piling up', avg: 'usually', closing: 'Balance', inc: 'In', outW: 'Out', ledgers: 'Ledgers', openBills: 'Open bills', bought: 'Designs bought', pays: 'Payments', months12: '12 months', close: 'Close', home: 'Health', cust: 'Customers', des: 'Designs', money: 'Money', mkt: 'Marketplace', up: 'Uploads',
    sal: 'Sales', gr: 'Grades', buy: 'Buying', ag: 'Agents',
    health: 'Business health', today: 'Do this today', growth: 'Growth', dues: 'Dues', returns: 'Returns', speed: 'Payment speed',
    collect: 'Collect', call: 'Call', make: 'Make again', clear: 'Clear stock', days: 'days', sales: 'Sales 90 days', prev: 'Before',
    o90: 'Over 90 days', payDays: 'Paid in', in30: 'Coming in · 30 days', out30: 'Going out · 30 days', forecast: 'Next month (forecast)',
    months: 'Sales by month', orders: 'Orders', ret: 'Returns', rto: 'RTO', stock: 'Stock', sold: 'Sold 90 days', last: 'Last order',
    Active: 'Active', Quiet: 'Quiet', Lost: 'Lost', search: 'Search', none: 'Nothing here', upto: 'Data up to', rows: 'rows', all: 'All',
    noMoney: 'Money screens are only for the owner.', h1: 'The Google app reads new reports. Here you see the results.',
    dash: 'This year', netSales: 'Net sales', thisMonth: 'This month', recv: 'To receive', pay: 'To pay', rcpt: 'Received this month',
    paid: 'Paid this month', pcs: 'pcs', topCust: 'Top customers', topDes: 'Top designs',
    byMonth: 'Months', byCh: 'Channels', bySize: 'Sizes', byCol: 'Colours', byRet: 'Returns', ch: 'Channel', month: 'Month', amt: 'Sales', qty: 'Pcs',
    retPct: 'Return %', size: 'Size', colour: 'Colour', design: 'Design', parties: 'Parties', d90: '90 days',
    cust1: 'Customers', vend1: 'Vendors', toApprove: 'To approve', approved: 'Approved', approve: 'Approve', approveAll: 'Approve all shown',
    score: 'Score', setTo: 'Set grade', saved: 'Saved', sureAll: 'Approve %n grades?', testOnly: 'TEST',
    why_black: 'black list', why_ret: 'high returns', why_slow: 'pays late', why_old: 'old dues', why_big: 'big buyer', why_steady: 'buys every month',
    why_small: 'small buyer', why_bigv: 'big supplier', why_none: 'no bills', Inactive: 'Inactive',
    bills: 'Bills', toPay: 'To pay', late: 'Late', latePo: 'Late PO lines', lines: 'lines', pend: 'Pending', kar: 'Karigars', given: 'Given',
    back: 'Back', withThem: 'With them', holds: 'Quality holds', ven: 'Vendors', cSide: 'Customer side', vSide: 'Vendor side', due: 'Due',
    adv: 'Advance', black: 'Black list', net: 'Net', can: 'Cancelled',
    hGr: 'Score out of 100. Customers: business 40, payment 25, old dues 15, returns 10, repeat 10. '
      + 'A+ 80+, A 65–79, B 45–64, C below 45. Returns over 30%, pay over 120 days or most dues over 90 days: at most B. '
      + 'Returns over 20%: at most A. Black list: C. Vendors: business 50, quality 50; A+ 85+, A 70–84, B 50–69, C below 50; returns over 25%: C. '
      + 'Approve keeps the grade; ⋯ changes it. During the parallel run approvals are TEST only.' },
  hi: { title: 'बिज़नेस एनालिसिस', every: 'हर ~%n दिन में ऑर्डर', checkStock: 'स्टॉक जाँचें', cover: '~%n दिन का स्टॉक', tillDay: '%d तक', inJob: 'जॉब कार्ड में', dueIn30: '30 दिन में देय', lateHalf: 'देर वाला, आधा गिना', oldDues: '180 दिन से ज़्यादा देर', toPayAll: 'देना है (सब)', retReport: 'रिटर्न रिपोर्ट', partiesW: 'पार्टी', lateLots: 'देर वाले लॉट', job: 'लॉट', stage: 'स्टेज', sett: 'सेटिंग', hSet: 'पैरेलल रन में सेटिंग Google ऐप में बदलें।', h_growth: 'बिक्री में बढ़त', h_ret: 'रिटर्न', h_paid: 'पैसा मिलने में दिन', h_stockdays: 'स्टॉक के दिन', h_ontime: 'समय पर बना और आया', h_top5: 'टॉप 5 दुकानों से बिक्री', doThis: 'यह करें', hlt: 'पोर्टल हेल्थ', typeMonth: 'इस महीने भरें', saveW: 'सेव', m_tier: 'टियर', m_rating: 'रेटिंग', m_ret: 'रिटर्न %', m_sellerRet: 'सेलर रिटर्न %', m_regional: 'रीजनल %', m_buyerRet: 'बायर रिटर्न %', m_rto: 'RTO %', m_cancel: 'कैंसल %', t_ret: 'बहुत वापस आता है', t_restock: 'फिर से स्टॉक करें', t_search: 'खोजा गया साइज़ स्टॉक में', t_slow: 'स्टॉक में डिज़ाइन, 90 दिन में ऑनलाइन 0–1 बिके', perMonth: 'महीने में', shipped: 'भेजे', amtW: 'रकम', daysH: 'दिन', books: 'खाते', checks: 'जाँच', fc3: 'अगले 3 महीने', missing: 'इस महीने खर्च नहीं आया', cashHigh: 'नकद बढ़ रहा है', avg: 'आमतौर पर', closing: 'बैलेंस', inc: 'आया', outW: 'गया', ledgers: 'खाते', openBills: 'खुले बिल', bought: 'ख़रीदे डिज़ाइन', pays: 'भुगतान', months12: '12 महीने', close: 'बंद करें', home: 'हेल्थ', cust: 'ग्राहक', des: 'डिज़ाइन', money: 'पैसा', mkt: 'मार्केटप्लेस', up: 'अपलोड',
    sal: 'बिक्री', gr: 'ग्रेड', buy: 'ख़रीद', ag: 'एजेंट',
    health: 'बिज़नेस हेल्थ', today: 'आज यह करें', growth: 'बढ़त', dues: 'बकाया', returns: 'रिटर्न', speed: 'भुगतान गति',
    collect: 'वसूली', call: 'फ़ोन', make: 'फिर बनाएँ', clear: 'स्टॉक निकालें', days: 'दिन', sales: 'बिक्री 90 दिन', prev: 'पहले',
    o90: '90 दिन से ऊपर', payDays: 'भुगतान में', in30: 'आएगा · 30 दिन', out30: 'जाएगा · 30 दिन', forecast: 'अगला महीना (अनुमान)',
    months: 'महीने की बिक्री', orders: 'ऑर्डर', ret: 'रिटर्न', rto: 'RTO', stock: 'स्टॉक', sold: 'बिका 90 दिन', last: 'आख़िरी ऑर्डर',
    Active: 'चालू', Quiet: 'शांत', Lost: 'खोया', search: 'खोजें', none: 'कुछ नहीं', upto: 'डेटा तक', rows: 'लाइन', all: 'सभी',
    noMoney: 'पैसे की स्क्रीन केवल मालिक के लिए।', h1: 'Google ऐप नई रिपोर्ट पढ़ता है। यहाँ नतीजे दिखते हैं।',
    dash: 'इस साल', netSales: 'शुद्ध बिक्री', thisMonth: 'इस महीने', recv: 'लेना है', pay: 'देना है', rcpt: 'इस महीने मिला',
    paid: 'इस महीने दिया', pcs: 'पीस', topCust: 'बड़े ग्राहक', topDes: 'बड़े डिज़ाइन',
    byMonth: 'महीने', byCh: 'चैनल', bySize: 'साइज़', byCol: 'रंग', byRet: 'रिटर्न', ch: 'चैनल', month: 'महीना', amt: 'बिक्री', qty: 'पीस',
    retPct: 'रिटर्न %', size: 'साइज़', colour: 'रंग', design: 'डिज़ाइन', parties: 'पार्टी', d90: '90 दिन',
    cust1: 'ग्राहक', vend1: 'वेंडर', toApprove: 'मंज़ूरी बाकी', approved: 'मंज़ूर', approve: 'मंज़ूर', approveAll: 'सब मंज़ूर करें',
    score: 'स्कोर', setTo: 'ग्रेड बदलें', saved: 'सेव हुआ', sureAll: '%n ग्रेड मंज़ूर करें?', testOnly: 'TEST',
    why_black: 'ब्लैक लिस्ट', why_ret: 'ज़्यादा रिटर्न', why_slow: 'देर से भुगतान', why_old: 'पुराना बकाया', why_big: 'बड़ा ग्राहक', why_steady: 'हर महीने ख़रीद',
    why_small: 'छोटा ग्राहक', why_bigv: 'बड़ा सप्लायर', why_none: 'कोई बिल नहीं', Inactive: 'बंद',
    bills: 'बिल', toPay: 'देना है', late: 'देर', latePo: 'देर वाली PO लाइन', lines: 'लाइन', pend: 'बाकी', kar: 'कारीगर', given: 'दिया',
    back: 'वापस', withThem: 'उनके पास', holds: 'क्वालिटी होल्ड', ven: 'वेंडर', cSide: 'ग्राहक की ओर', vSide: 'वेंडर की ओर', due: 'बकाया',
    adv: 'एडवांस', black: 'ब्लैक लिस्ट', net: 'शुद्ध', can: 'रद्द',
    hGr: '100 में स्कोर। ग्राहक: बिज़नेस 40, भुगतान 25, पुराना बकाया 15, रिटर्न 10, बार-बार 10। '
      + 'A+ 80+, A 65–79, B 45–64, C 45 से कम। रिटर्न 30% से ऊपर, भुगतान 120 दिन से ऊपर या ज़्यादातर बकाया 90 दिन से ऊपर: ज़्यादा से ज़्यादा B। '
      + 'रिटर्न 20% से ऊपर: ज़्यादा से ज़्यादा A। ब्लैक लिस्ट: C। वेंडर: बिज़नेस 50, क्वालिटी 50; A+ 85+, A 70–84, B 50–69, C 50 से कम; रिटर्न 25% से ऊपर: C। '
      + 'मंज़ूर से ग्रेड रहता है; ⋯ से बदलें। पैरेलल रन में मंज़ूरी सिर्फ़ TEST है।' },
  bn: { title: 'ব্যবসা বিশ্লেষণ', every: 'প্রতি ~%n দিনে অর্ডার', checkStock: 'স্টক দেখুন', cover: '~%n দিনের স্টক', tillDay: '%d পর্যন্ত', inJob: 'জব কার্ডে', dueIn30: '৩০ দিনে দেয়', lateHalf: 'দেরি, অর্ধেক ধরা', oldDues: '১৮০ দিনের বেশি দেরি', toPayAll: 'দেনা (সব)', retReport: 'রিটার্ন রিপোর্ট', partiesW: 'পার্টি', lateLots: 'দেরির লট', job: 'লট', stage: 'স্টেজ', sett: 'সেটিং', hSet: 'প্যারালাল রানে সেটিং Google অ্যাপে বদলান।', h_growth: 'বিক্রি বৃদ্ধি', h_ret: 'রিটার্ন', h_paid: 'টাকা পেতে দিন', h_stockdays: 'স্টকের দিন', h_ontime: 'সময়ে তৈরি ও কেনা', h_top5: 'সেরা ৫ দোকান থেকে বিক্রি', doThis: 'এটা করুন', hlt: 'পোর্টাল হেলথ', typeMonth: 'এই মাসে লিখুন', saveW: 'সেভ', m_tier: 'টিয়ার', m_rating: 'রেটিং', m_ret: 'রিটার্ন %', m_sellerRet: 'সেলার রিটার্ন %', m_regional: 'রিজিওনাল %', m_buyerRet: 'বায়ার রিটার্ন %', m_rto: 'RTO %', m_cancel: 'বাতিল %', t_ret: 'অনেক ফেরত আসে', t_restock: 'আবার স্টক করুন', t_search: 'খোঁজা সাইজ স্টকে', t_slow: 'স্টকে ডিজাইন, ৯০ দিনে অনলাইনে ০–১ বিক্রি', perMonth: 'মাসে', shipped: 'পাঠানো', amtW: 'টাকা', daysH: 'দিন', books: 'খাতা', checks: 'চেক', fc3: 'পরের ৩ মাস', missing: 'এই মাসে খরচ আসেনি', cashHigh: 'নগদ জমছে', avg: 'সাধারণত', closing: 'ব্যালান্স', inc: 'এল', outW: 'গেল', ledgers: 'খাতা', openBills: 'খোলা বিল', bought: 'কেনা ডিজাইন', pays: 'পেমেন্ট', months12: '১২ মাস', close: 'বন্ধ', home: 'হেলথ', cust: 'গ্রাহক', des: 'ডিজাইন', money: 'টাকা', mkt: 'মার্কেটপ্লেস', up: 'আপলোড',
    sal: 'বিক্রি', gr: 'গ্রেড', buy: 'কেনা', ag: 'এজেন্ট',
    health: 'ব্যবসার হেলথ', today: 'আজ এটা করুন', growth: 'বৃদ্ধি', dues: 'বকেয়া', returns: 'রিটার্ন', speed: 'পেমেন্টের গতি',
    collect: 'আদায়', call: 'ফোন', make: 'আবার বানান', clear: 'স্টক বের করুন', days: 'দিন', sales: 'বিক্রি ৯০ দিন', prev: 'আগে',
    o90: '৯০ দিনের বেশি', payDays: 'পেমেন্টে', in30: 'আসবে · ৩০ দিন', out30: 'যাবে · ৩০ দিন', forecast: 'পরের মাস (অনুমান)',
    months: 'মাসের বিক্রি', orders: 'অর্ডার', ret: 'রিটার্ন', rto: 'RTO', stock: 'স্টক', sold: 'বিক্রি ৯০ দিন', last: 'শেষ অর্ডার',
    Active: 'চালু', Quiet: 'চুপ', Lost: 'হারানো', search: 'খুঁজুন', none: 'কিছু নেই', upto: 'ডেটা পর্যন্ত', rows: 'লাইন', all: 'সব',
    noMoney: 'টাকার স্ক্রিন শুধু মালিকের জন্য।', h1: 'Google অ্যাপ নতুন রিপোর্ট পড়ে। এখানে ফল দেখা যায়।',
    dash: 'এই বছর', netSales: 'নেট বিক্রি', thisMonth: 'এই মাসে', recv: 'পাওনা', pay: 'দেনা', rcpt: 'এই মাসে পাওয়া',
    paid: 'এই মাসে দেওয়া', pcs: 'পিস', topCust: 'বড় গ্রাহক', topDes: 'বড় ডিজাইন',
    byMonth: 'মাস', byCh: 'চ্যানেল', bySize: 'সাইজ', byCol: 'রং', byRet: 'রিটার্ন', ch: 'চ্যানেল', month: 'মাস', amt: 'বিক্রি', qty: 'পিস',
    retPct: 'রিটার্ন %', size: 'সাইজ', colour: 'রং', design: 'ডিজাইন', parties: 'পার্টি', d90: '৯০ দিন',
    cust1: 'গ্রাহক', vend1: 'ভেন্ডর', toApprove: 'অনুমোদন বাকি', approved: 'অনুমোদিত', approve: 'অনুমোদন', approveAll: 'সব অনুমোদন',
    score: 'স্কোর', setTo: 'গ্রেড বদলান', saved: 'সেভ হয়েছে', sureAll: '%n গ্রেড অনুমোদন করবেন?', testOnly: 'TEST',
    why_black: 'ব্ল্যাক লিস্ট', why_ret: 'বেশি রিটার্ন', why_slow: 'দেরিতে পেমেন্ট', why_old: 'পুরনো বকেয়া', why_big: 'বড় ক্রেতা', why_steady: 'প্রতি মাসে কেনে',
    why_small: 'ছোট ক্রেতা', why_bigv: 'বড় সাপ্লায়ার', why_none: 'কোনো বিল নেই', Inactive: 'বন্ধ',
    bills: 'বিল', toPay: 'দেনা', late: 'দেরি', latePo: 'দেরির PO লাইন', lines: 'লাইন', pend: 'বাকি', kar: 'কারিগর', given: 'দেওয়া',
    back: 'ফেরত', withThem: 'ওদের কাছে', holds: 'কোয়ালিটি হোল্ড', ven: 'ভেন্ডর', cSide: 'গ্রাহকের দিক', vSide: 'ভেন্ডরের দিক', due: 'বকেয়া',
    adv: 'অ্যাডভান্স', black: 'ব্ল্যাক লিস্ট', net: 'নেট', can: 'বাতিল',
    hGr: '১০০-র মধ্যে স্কোর। গ্রাহক: ব্যবসা ৪০, পেমেন্ট ২৫, পুরনো বকেয়া ১৫, রিটার্ন ১০, বারবার ১০। '
      + 'A+ ৮০+, A ৬৫–৭৯, B ৪৫–৬৪, C ৪৫-এর কম। রিটার্ন ৩০%-এর বেশি, পেমেন্ট ১২০ দিনের বেশি বা বেশিরভাগ বকেয়া ৯০ দিনের বেশি: সর্বোচ্চ B। '
      + 'রিটার্ন ২০%-এর বেশি: সর্বোচ্চ A। ব্ল্যাক লিস্ট: C। ভেন্ডর: ব্যবসা ৫০, কোয়ালিটি ৫০; A+ ৮৫+, A ৭০–৮৪, B ৫০–৬৯, C ৫০-এর কম; রিটার্ন ২৫%-এর বেশি: C। '
      + 'অনুমোদনে গ্রেড থাকে; ⋯ দিয়ে বদলান। প্যারালাল রানে অনুমোদন শুধু TEST।' },
};
const L = pick(W);
const M = (v) => (v == null || v === '' ? '–' : fmtMoney(Math.round(Number(v) || 0), { short: true }));   // whole rupees (tester T4)
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const GRADES = ['A+', 'A', 'B', 'C'];
const HGO = { growth: 'sal', ret: 'sal', paid: 'money', stockdays: 'des', ontime: 'buy', top5: 'cust' };
const gTone = (g) => (g === 'A+' || g === 'A' ? 'green' : g === 'B' ? 'amber' : g === 'C' ? 'red' : '');
/** a small table: heads = [[label, numeric?]], body = rows of cells (strings already escaped / formatted) */
const tbl = (heads, body) => body.length ? `<div class="card" style="overflow-x:auto"><table class="ag-led tbl" style="width:100%"><thead><tr>${heads.map(([h, n]) => `<th${n ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${body.map((r) => `<tr>${r.map((c, i) => `<td${heads[i] && heads[i][1] ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="card muted">${esc(L('none'))}</div>`;
const chips = (list, on, attr = 'data-st') => `<div class="rp-row">${list.map(([k, w]) => `<button class="chip${on === k ? ' on' : ''}" ${attr}="${esc(k)}">${esc(w)}</button>`).join('')}</div>`;
const bar = (v, mx) => `<i style="display:block;height:10px;border-radius:5px;background:var(--rose,#8b3a4a);width:${Math.max(1, Math.round((v / Math.max(mx, 1)) * 100))}%"></i>`;
const PH = 'width:40px;height:40px;flex:none;margin-right:8px;border-radius:8px';
const z = (v) => (Number(v) ? fmtNum(v) : '–');
const ym = (m) => `${fmtMonth(m)} '${String(m).slice(2, 4)}`;

export function openBA(root, goHome, me) {
  const S = { d: LS.json('ruh.ba'), tab: 'home', q: '', st: 'all', sub: '', side: 'Customer', card: null, grp: '' };
  const pic = (d) => { const u = (D().photos || {})[d]; return u ? `<img class="photo" loading="lazy" src="${esc(u)}" alt="" style="${PH}">` : `<img class="photo" src="./ruh-logo.png" alt="" style="${PH};object-fit:contain;padding:6px">`; };
  // the month the data stops in is a part month: "Nov '26 · till 24 Nov" (tester T4)
  const part = (m) => { const l = String(D().last || ''); return l.slice(0, 7) === m && +l.slice(8, 10) < new Date(+l.slice(0, 4), +l.slice(5, 7), 0).getDate() ? ' · ' + L('tillDay').replace('%d', fmtDay(l)) : ''; };
  // one row per party in "Do this today" (the first = biggest money wins), also for data built before the server fix
  const oneEach = (list) => { const seen = new Set(); return (list || []).filter((t) => { const k = t.k === 'make' ? 'd:' + t.p : String(t.key || fmtName(t.p)).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const D = () => S.d || { me: {}, parts: {}, today: [], customers: [], designs: [], uploads: [], market: [] };

  const homeHtml = () => {
    const d = D(), n = d.nums || {}, k = d.dash;
    const hs = d.health6 && d.health6_score != null ? d.health6_score : d.health;   // the total always matches the parts shown under it
    const tone = hs >= 75 ? 'green' : hs >= 50 ? 'amber' : 'red';
    return `${grid([
      card('health', 'chart', L('health'), `<div class="stats"><div class="stat"><b class="${tone === 'red' ? 'bad' : ''}">${fmtNum(hs)}/100</b></div></div>
        ${d.health6 ? rows(d.health6.map((x) => ({ n: x.got == null ? '–' : Math.round(x.got), label: `${L('h_' + x.k)} /${x.max}${x.v == null ? '' : ` · ${fmtNum(x.v)}${x.u === '%' ? '%' : ' ' + L('days')}`}`,
            go: HGO[x.k] }))) : rows([{ n: d.parts.growth, label: L('growth') + ' /25', go: 'sal' }, { n: d.parts.dues, label: L('dues') + ' /25', go: 'money' },
          { n: d.parts.returns, label: L('returns') + ' /25', go: 'sal' }, { n: d.parts.speed, label: L('speed') + ' /25', go: 'gr' }])}`),
      d.me.money ? card('nums', 'rupee', L('sales'), `<div class="stats"><div class="stat"><span>${esc(L('amt'))}</span><b>${M(n.sales)}</b><i>${esc(L('prev'))} ${M(n.sales_prev)}</i></div>
        <div class="stat"><span>${esc(L('o90'))}</span><b class="bad">${M(n.over90)}</b></div><div class="stat"><span>${esc(L('returns'))}</span><b>${fmtNum(n.returns_pct)}%</b></div>
        <div class="stat"><span>${esc(L('payDays'))}</span><b>${fmtNum(n.pay_days)} ${esc(L('days'))}</b></div></div>`) : null,
      d.me.money && k ? card('dash', 'chart', L('dash'), stats([{ label: L('netSales'), q: M(k.sales_fy) }, { label: L('thisMonth'), q: M(k.month) },
        { label: L('returns'), q: `${fmtNum(pct(k.ret_fy, k.gross_fy))}%` }, { label: L('recv'), q: M(k.receivable), go: 'money' }, { label: L('pay'), q: M(k.payable), go: 'buy' },
        { label: L('rcpt'), q: M(k.receipts_month) }, { label: L('paid'), q: M(k.payments_month) }, { label: L('stock'), q: `${fmtNum(k.stock_pcs)} ${L('pcs')}` }])) : null,
      d.me.money && k ? card('top', 'users', L('topCust'), (k.top_cust || []).map((c) => `<div class="ag-todo">${esc(fmtName(c.p))} · <b>${M(c.amt)}</b></div>`).join('')
        + `<h4 style="margin-top:10px">${esc(L('topDes'))}</h4>` + (k.top_des || []).map((x) => `<div class="ag-todo">${esc(x.d)} · ${fmtNum(x.qty)} ${esc(L('pcs'))} · <b>${M(x.amt)}</b></div>`).join('')) : null,
    ].filter(Boolean))}
      ${d.me.money ? `<section class="card"><h3>${esc(L('today'))}</h3>${oneEach(d.today).map((t) => `<div class="ag-todo"><b>${esc(L(t.k))}</b> · ${esc(t.k === 'make' ? t.p : fmtName(t.p))}
        · ${M(t.amt)}${t.days ? ` · ${fmtNum(t.days)} ${esc(L('days'))}` : ''}${t.k === 'make' ? ` · ${esc(L('stock'))} ${fmtNum(t.stock)}${t.cover != null ? ' · ' + esc(L('cover').replace('%n', fmtNum(t.cover))) : ''}` : ''}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`
        : `<div class="card muted">${esc(L('noMoney'))}</div>`}
      <div class="muted">${esc(L('upto'))} ${esc(fmtDate(d.last))}</div>${howTo(esc(L('h1')))}`;
  };

  // ---------- Sales: months × channel, channels, sizes, colours, returns ----------
  const salHtml = () => {
    const s = D().sales || {}, sub = S.sub || 'm';
    const top = chips([['m', L('byMonth')], ['c', L('byCh')], ['s', L('bySize')], ['o', L('byCol')], ['r', L('byRet')]], sub, 'data-sub');
    if (sub === 'm') {
      const by = {}; (s.months || []).forEach((x) => { const o = by[x.m] = by[x.m] || { m: x.m, a: 0, ra: 0, ch: {} }; o.a += x.amt; o.ra += x.ramt; o.ch[x.ch] = (o.ch[x.ch] || 0) + x.amt; });
      const list = Object.values(by).sort((a, b) => (a.m < b.m ? 1 : -1)), mx = Math.max(1, ...list.map((x) => x.a)), chs = [...new Set((s.months || []).map((x) => x.ch))];
      return top + `<section class="card">${list.map((x) => `<div class="ag-todo" style="display:grid;grid-template-columns:56px 1fr 86px;gap:8px;align-items:center">
        <span>${esc(ym(x.m))}</span>${bar(x.a, mx)}<b class="n">${M(x.a)}</b></div>
        <div class="lc-2 muted">${esc(dots(part(x.m).slice(3), ...chs.filter((c) => x.ch[c]).map((c) => `${c} ${M(x.ch[c])}`), x.ra ? `${L('ret')} ${fmtNum(pct(x.ra, x.a))}%` : ''))}</div>`).join('') || esc(L('none'))}</section>`;
    }
    if (sub === 'c') return top + tbl([[L('ch')], [L('amt'), 1], [L('qty'), 1], [L('ret'), 1], [L('retPct'), 1], [L('parties'), 1]],
      (s.channels || []).map((x) => [esc(x.ch), M(x.amt), z(x.qty), z(x.rqty), `${fmtNum(pct(x.ramt, x.amt))}%`, z(x.parties)]));
    if (sub === 's') return top + tbl([[L('size')], [L('qty'), 1], [L('d90'), 1], [L('ret'), 1], [L('retPct'), 1], [L('amt'), 1]],
      (s.sizes || []).map((x) => [esc(x.sz), z(x.qty), z(x.q90), z(x.rqty), `${fmtNum(pct(x.rqty, x.qty))}%`, M(x.amt)]));
    if (sub === 'o') return top + tbl([[L('colour')], [L('qty'), 1], [L('d90'), 1], [L('ret'), 1], [L('retPct'), 1], [L('amt'), 1]],
      (s.colours || []).map((x) => [esc(x.co), z(x.qty), z(x.q90), z(x.rqty), `${fmtNum(pct(x.rqty, x.qty))}%`, M(x.amt)]));
    return top + tbl([[L('design')], [L('qty'), 1], [L('ret'), 1], [L('retPct'), 1], [L('amt'), 1]],
      (s.ret_designs || []).map((x) => [esc(x.d), z(x.qty), z(x.rqty), `${fmtNum(pct(x.rqty, x.qty))}%`, M(x.ramt)]));
  };

  const custHtml = () => {
    const k = S.q.trim().toLowerCase();
    const list = (D().customers || []).filter((c) => (S.st === 'all' || c.state === S.st) && (!k || `${c.p} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k)));
    return `${chips([['all', L('all')], ['Active', L('Active')], ['Quiet', L('Quiet')], ['Lost', L('Lost')]], S.st)}
      <input id="bq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}"><div data-blist>${list.slice(0, 100).map((c) => listCard({ title: `<b>${esc(fmtName(c.p))}</b>`, attr: ` data-cust="${esc(c.key)}" style="cursor:pointer"`,
      status: (gradeOf('Customer', c.key) ? statusChip(gradeOf('Customer', c.key), gTone(gradeOf('Customer', c.key))) : c.grade ? statusChip(c.grade) : '')
        + statusChip(L(c.state), c.state === 'Active' ? 'green' : c.state === 'Lost' ? 'red' : 'amber'),
      sub: dots(`<b>${M(c.s12)}</b>`, c.o90 ? `<span class="bad">${esc(L('o90'))} ${M(c.o90)}</span>` : '', `${esc(L('last'))} ${esc(fmtDate(c.last))}`, c.gap ? esc(L('every').replace('%n', fmtNum(c.gap))) : ''),
      extra: `<div class="lc-2 muted">${esc(dots(fmtName(c.city || ''), c.agent || '', c.credit ? c.credit + ' ' + L('days') : ''))}</div>` })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>`;
  };
  const desHtml = () => {
    const k = S.q.trim().toUpperCase();
    const list = (D().designs || []).filter((x) => x.d).map((x) => (x.stock < 0 ? { ...x, neg: true, act: x.act === 'make' ? 'check' : x.act } : x)).filter((x) => (S.st === 'all' || x.act === S.st) && (!k || String(x.d).includes(k)));
    return `${chips([['all', L('all')], ['make', L('make')], ['check', L('checkStock')], ['clear', L('clear')]], S.st)}
      <input id="bq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}"><div data-blist>${list.slice(0, 120).map((x) => listCard({ title: `${pic(x.d)}<b>${esc(x.d)}</b>`,
      status: (x.act === 'make' ? statusChip(L('make'), 'green') : x.act === 'clear' ? statusChip(L('clear'), 'red') : '') + (x.neg ? statusChip(L('checkStock'), 'amber') : '') + (x.in_job ? statusChip(L('inJob')) : ''),
      sub: dots(`${esc(L('sold'))} ${fmtNum(x.qty)}`, `${esc(L('stock'))} ${fmtNum(Math.max(0, x.stock || 0))}`, x.cover != null && x.qty ? esc(L('cover').replace('%n', fmtNum(x.cover))) : '', x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}` : '', x.amt ? M(x.amt) : ''),
      extra: x.sizes ? `<div class="lc-2 muted">${esc(Object.entries(x.sizes).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([s, q]) => `${s} ${fmtNum(q)}`).join(' · '))}${x.colours ? ' | ' + esc(Object.entries(x.colours).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s, q]) => `${s} ${fmtNum(q)}`).join(' · ')) : ''}</div>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>`;
  };

  // ---------- Grades: suggestions, Super Admin approves (TEST saves) ----------
  const dec = (side, key) => (real() ? undefined : (D().decided || {})[side + '|' + key]);
  const gradeOf = (side, key) => { const x = dec(side, key); return x ? x.g : ''; };
  const grList = () => {
    const g = D().grades || {}, list = (S.side === 'Customer' ? g.cust : g.vend) || [], k = S.q.trim().toLowerCase();
    return list.filter((x) => {
      const done = dec(S.side, x.key);
      if (S.st === 'todo' && (done || x.g === 'Inactive')) return false;
      if (S.st === 'done' && !done) return false;
      if (GRADES.includes(S.st) && (done ? done.g : x.g) !== S.st) return false;
      return !k || `${x.p} ${x.city || ''} ${x.agent || ''}`.toLowerCase().includes(k);
    });
  };
  const grHtml = () => {
    const list = grList(), can = D().me.approve && !real(), cust = S.side === 'Customer';
    const todo = list.filter((x) => !dec(S.side, x.key) && GRADES.includes(x.g));
    return `${chips([['Customer', L('cust1')], ['Vendor', L('vend1')]], S.side, 'data-side')}
      ${chips([['all', L('all')], ['todo', L('toApprove')], ['done', L('approved')], ...GRADES.map((g) => [g, g])], S.st)}
      <input id="bq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${can && todo.length ? `<button class="btn-main big" id="g-all" style="width:100%">${esc(L('approveAll'))} (${fmtNum(todo.length)})</button>` : ''}
      <div data-blist>${list.slice(0, 150).map((x) => {
        const d = dec(S.side, x.key), why = (x.why || []).map((w) => L('why_' + w)).join(', ');
        return listCard({ title: `<b>${esc(fmtName(x.p))}</b>`,
          status: statusChip(x.g === 'Inactive' ? L('Inactive') : x.g, d ? '' : gTone(x.g)) + (d ? statusChip('✓ ' + d.g, gTone(d.g)) : ''),
          main: can && !d && GRADES.includes(x.g) ? `<button class="btn-main" data-ok="${esc(x.key)}">${esc(L('approve'))}</button>` : '',
          menu: can ? menu('g:' + x.key, GRADES.map((g) => ({ label: `${L('setTo')} ${g}`, attr: `data-set="${esc(g)}" data-key="${esc(x.key)}"` }))) : '',
          sub: dots(`${esc(L('score'))} <b>${fmtNum(x.score)}</b>/100`, cust ? `<b>${M(x.net)}</b>` : `${esc(L('bills'))} <b>${M(x.bills)}</b>`,
            x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}%` : '', cust && x.days != null ? `${esc(L('payDays'))} ${fmtNum(x.days)} ${esc(L('days'))}` : '',
            cust && x.o90 ? `<span class="bad">${esc(L('o90'))} ${M(x.o90)}</span>` : '', !cust && x.to_pay ? `${esc(L('toPay'))} ${M(x.to_pay)}` : ''),
          extra: `<div class="lc-2 muted">${esc(dots(fmtName(x.city || ''), x.agent || '', why, d ? `${d.by || ''} ${fmtDate(String(d.at || '').slice(0, 10))} · ${L('testOnly')}` : ''))}</div>` });
      }).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>${howTo(esc(L('hGr')))}`;
  };

  // ---------- Buying: vendors, late PO lines, karigars ----------
  const buyHtml = () => {
    const d = D(), sub = S.sub || 'v';
    const top = chips([['v', L('ven')], ['p', L('latePo')], ['k', L('kar')], ['l', L('lateLots')]], sub, 'data-sub');
    if (sub === 'l') return top + tbl([[L('job')], [L('design')], [L('stage')], [L('kar')], [L('pend'), 1], [L('late'), 1]],
      (d.late_lots || []).map((x) => [esc(x.job), esc(x.design || ''), esc(fmtName(x.stage || '')), esc(fmtName(x.k || '')), z(x.pend), `${fmtNum(x.late)} ${esc(L('days'))}`]));
    if (sub === 'p') return top + tbl([[L('ven')], [L('lines'), 1], [L('pend'), 1], [L('late'), 1]],
      (d.po_late || []).map((x) => [esc(fmtName(x.v)), z(x.lines), z(x.pend), x.days ? `${fmtNum(x.days)} ${esc(L('days'))}` : '–']));
    if (sub === 'k') return top + (d.karigars || []).map((x) => listCard({ title: `<b>${esc(fmtName(x.k))}</b>`,
      status: x.late ? statusChip(`${L('late')} ${fmtNum(x.late)}`, 'red') : '',
      sub: dots(`${esc(L('withThem'))} <b>${fmtNum(x.pend)}</b>`, `${esc(L('given'))} ${fmtNum(x.given)}`, `${esc(L('back'))} ${fmtNum(x.back)}`,
        x.late_days ? `${fmtNum(x.late_days)} ${esc(L('days'))}` : '', x.holds ? `${esc(L('holds'))} ${fmtNum(x.holds)}` : ''),
      extra: `<div class="lc-2 muted">${esc(dots(fmtName(x.stages || ''), x.last ? fmtDate(x.last) : ''))}</div>` })).join('') || `<div class="card muted">${esc(L('none'))}</div>`;
    const v = ((d.grades || {}).vend || []).slice().sort((a, b) => b.bills - a.bills);
    return top + tbl([[L('ven')], [L('bills'), 1], [L('ret'), 1], [L('retPct'), 1], [L('toPay'), 1], [L('gr')]],
      v.map((x) => [esc(fmtName(x.p)), M(x.bills), x.ret_amt ? M(x.ret_amt) : '–', x.ret ? `${fmtNum(x.ret)}%` : '–', x.to_pay ? M(x.to_pay) : '–',
        esc(gradeOf('Vendor', x.key) || (x.g === 'Inactive' ? L('Inactive') : x.g))]));
  };

  // ---------- Agents (agent.party_map) ----------
  const agHtml = () => {
    const a = D().agents || {}, sub = S.sub || 'c';
    const top = chips([['c', L('cSide')], ['v', L('vSide')]], sub, 'data-sub');
    if (sub === 'v') return top + tbl([[L('ag')], [L('parties'), 1], [L('toPay'), 1], [L('bills'), 1]],
      (a.vend || []).map((x) => [esc(fmtName(x.a)), z(x.parties), x.to_pay ? M(x.to_pay) : '–', x.bills ? M(x.bills) : '–']));
    return top + (a.cust || []).map((x) => listCard({ title: `<b>${esc(fmtName(x.a))}</b>`, status: x.black ? statusChip(`${L('black')} ${fmtNum(x.black)}`, 'red') : '',
      sub: dots(`${esc(L('due'))} <b>${M(x.due)}</b>`, x.o90 ? `<span class="bad">${esc(L('o90'))} ${M(x.o90)}</span>` : '', x.sales ? `${esc(L('netSales'))} ${M(x.sales)}` : '',
        x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}%` : '', `${fmtNum(x.parties)} ${esc(L('parties'))}`),
      extra: `<div class="lc-2 muted">${esc(dots(...GRADES.filter((g) => x.grades && x.grades[g]).map((g) => `${g} ${fmtNum(x.grades[g])}`), x.adv ? `${L('adv')} ${M(x.adv)}` : ''))}</div>` })).join('')
      || `<div class="card muted">${esc(L('none'))}</div>`;
  };

  // ---------- Marketplace ----------
  const mktHtml = () => {
    const d = D(), k = d.mkt || {}, sub = S.sub || 'c';
    const top = chips([['c', L('byCh')], ['t', L('doThis')], ['m', L('byMonth')], ['s', L('bySize')], ['d', L('des')], ['h', L('hlt')]], sub, 'data-sub');
    if (sub === 't') { const t = d.mkt_todo || {};
      return top + [...(t.ret || []).map((x) => listCard({ title: `${pic(x.d)}<b>${esc(x.d)}</b>`, status: statusChip(L('t_ret'), 'red'),
          sub: dots(`${esc(L('ret'))} + ${esc(L('rto'))} <b>${fmtNum(x.pct)}%</b>`, `${fmtNum(x.back)} / ${fmtNum(x.shipped)} ${esc(L('shipped'))}`) })),
        ...(t.restock || []).map((x) => listCard({ title: `${pic(x.d)}<b>${esc(x.d)}</b>`, status: statusChip(L('t_restock'), 'amber'),
          sub: dots(`${esc(L('stock'))} <b>${fmtNum(x.stock)}</b>`, `~${fmtNum(x.per_month)} ${esc(L('perMonth'))}`) })),
        ...(t.search || []).map((x) => listCard({ title: `<b>${esc(x.w)}</b>`, status: statusChip(L('t_search'), x.have ? 'green' : 'red'), sub: `${esc(L('stock'))} <b>${fmtNum(x.have)}</b> ${esc(L('pcs'))}` })),
        t.slow ? listCard({ title: `<b>${fmtNum(t.slow)}</b>`, status: statusChip(L('t_slow'), 'amber') }) : ''].join('') || `<div class="card muted">${esc(L('none'))}</div>`; }
    if (sub === 'h') { const F = d.hfields || {}, H = real() ? [] : d.chealth || [], mon = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 7);
      return top + Object.keys(F).map((ch) => {
        const ms = [...new Set(H.filter((h) => h.ch === ch).map((h) => h.m))].sort().reverse().slice(0, 3), val = (m, k) => (H.find((h) => h.ch === ch && h.m === m && h.k === k) || {}).v;
        return `<section class="card"><h3>${esc(ch)}</h3>${tbl([[L('month')], ...F[ch].map(([k]) => [L('m_' + k), 1])], ms.map((m) => [esc(ym(m)), ...F[ch].map(([k]) => esc(val(m, k) ?? '–'))]))}
          ${d.me.approve && !real() ? `<details class="howto"><summary>${esc(L('typeMonth'))} · ${esc(ym(mon))}</summary><div class="rp-row" data-hform="${esc(ch)}">${F[ch].map(([k, kind]) => `<label style="display:grid;gap:4px;min-width:120px">
            <span class="label">${esc(L('m_' + k))}</span>${kind === 't' ? `<select data-hk="${k}"><option value=""></option>${['Platinum', 'Gold', 'Silver', 'Bronze', 'Basic'].map((o) => `<option${val(mon, k) === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`
              : `<input data-hk="${k}" inputmode="decimal" value="${esc(val(mon, k) ?? '')}">`}</label>`).join('')}
            <button class="btn-main" data-hsave="${esc(ch)}" data-hm="${mon}">${esc(L('saveW'))}</button></div></details>` : ''}</section>`; }).join(''); }
    if (sub === 'm') return top + tbl([[L('month')], [L('ch')], [L('orders'), 1], [L('ret'), 1], [L('rto'), 1], [L('can'), 1], [L('amt'), 1]],
      (k.months || []).slice().reverse().map((x) => [esc(ym(x.m) + part(x.m)), esc(x.ch), z(x.n), z(x.ret), z(x.rto), z(x.can), x.amt ? M(x.amt) : '–']));
    if (sub === 's') return top + tbl([[L('size')], [L('orders'), 1], [L('ret'), 1], [L('rto'), 1], [L('retPct'), 1]],
      (k.sizes || []).map((x) => [esc(x.sz), z(x.n), z(x.ret), z(x.rto), `${fmtNum(pct(x.ret + x.rto, x.n))}%`]));
    if (sub === 'd') return top + tbl([[L('design')], [L('orders'), 1], [L('ret'), 1], [L('rto'), 1], [L('amt'), 1]],
      (k.designs || []).map((x) => [esc(x.d), z(x.n), z(x.ret), z(x.rto), x.amt ? M(x.amt) : '–']));
    return top + ((d.market || []).map((c) => listCard({ title: `<b>${esc(c.ch)}</b>`, sub: dots(`${esc(L('orders'))} ${fmtNum(c.orders)}`,
      `${esc(L('ret'))} ${fmtNum(c.ret)} (${fmtNum(pct(c.ret, c.orders))}%)`, `${esc(L('rto'))} ${fmtNum(c.rto)} (${fmtNum(pct(c.rto, c.orders))}%)`, c.amt ? M(c.amt) : '₹ –') })).join('')
      || `<div class="card muted">${esc(L('none'))}</div>`);
  };
  const moneyHtml = () => {
    const d = D(), m = d.money || {}, sub = S.sub || 'm'; const mx = Math.max(1, ...(m.months || []).map((x) => x.sales));
    const top = chips([['m', L('money')], ['b', L('books')], ['k', L('checks')]], sub, 'data-sub');
    if (sub === 'b') return top + ((d.books || []).map((g) => listCard({ title: `<b>${esc(g.g)}</b>`, attr: ` data-grp="${esc(g.g)}"`,
      sub: dots(`${esc(L('inc'))} ${M(g.cr)}`, `${esc(L('outW'))} ${M(g.dr)}`, g.close ? `${esc(L('closing'))} <b>${M(g.close)}</b>` : ''),
      extra: S.grp === g.g ? `<div class="lc-2 muted">${(g.months || []).map((x) => esc(dots(ym(x.m), x.cr ? `${L('inc')} ${M(x.cr)}` : '', x.dr ? `${L('outW')} ${M(x.dr)}` : ''))).join('<br>')}</div>
        <div class="lc-2">${(g.top || []).map((x) => esc(dots(fmtName(x.l), x.cr ? `${L('inc')} ${M(x.cr)}` : '', x.dr ? `${L('outW')} ${M(x.dr)}` : ''))).join('<br>')}</div>` : '' })).join('')
      || `<div class="card muted">${esc(L('none'))}</div>`);
    if (sub === 'k') return top + ((d.checks || []).map((c) => listCard({ title: `<b>${esc(fmtName(c.l))}</b>`,
      status: statusChip(c.k === 'cash' ? L('cashHigh') : L('missing'), c.k === 'cash' ? 'amber' : 'red'),
      sub: c.k === 'cash' ? `${esc(L('closing'))} <b>${M(c.amt)}</b>` : `${esc(L('avg'))} ${M(c.avg)}` })).join('') || `<div class="card muted">${esc(L('none'))}</div>`);
    return top + `<div class="stats"><div class="stat"><span>${esc(L('in30'))}</span><b>${M(m.in30)}</b>${m.in30_due != null ? `<i>${M(m.in30_due)} ${esc(L('dueIn30'))} + ${M(m.in30_late)} ${esc(L('lateHalf'))}</i>` : ''}</div>
      <div class="stat"><span>${esc(L(m.out_all ? 'toPayAll' : 'out30'))}</span><b>${M(m.out30)}</b></div>${m.old_dues ? `<div class="stat"><span>${esc(L('oldDues'))}</span><b class="bad">${M(m.old_dues)}</b></div>` : ''}
      <div class="stat"><span>${esc(L('forecast'))}</span><b>${M(m.forecast)}</b></div></div>
      ${d.forecast3 ? `<section class="card"><h3>${esc(L('fc3'))}</h3>${d.forecast3.map((x) => `<div class="ag-todo">${esc(ym(x.m))} · <b>${M(x.amt)}</b></div>`).join('')}</section>` : ''}
      <section class="card"><h3>${esc(L('months'))}</h3>${(m.months || []).map((x) => `<div class="ag-todo" style="display:grid;grid-template-columns:64px 1fr 80px;gap:8px;align-items:center">
        <span>${esc(fmtMonth(x.m))}</span>${bar(x.sales, mx)}<b class="n">${M(x.sales)}</b></div>${part(x.m) ? `<div class="lc-2 muted">${esc(part(x.m).slice(3))}</div>` : ''}`).join('')}</section>`;
  };
  // one customer's card (live from the server)
  const cardHtml = () => {
    const c = S.card, p = c.data;
    const head = `<div class="rp-row"><button class="chip" id="b-close">← ${esc(L('close'))}</button></div><section class="card"><h3>${esc(fmtName(c.p))}</h3>`;
    if (!p) return head + '<p class="muted">…</p></section>';
    if (p.ok === false) return head + `<p class="muted">${esc(p.msg || L('none'))}</p></section>`;
    const mx = Math.max(1, ...p.months.map((x) => x.amt));
    return head + `<h4>${esc(L('months12'))}</h4>${p.months.map((x) => `<div class="ag-todo" style="display:grid;grid-template-columns:56px 1fr 86px;gap:8px;align-items:center">
        <span>${esc(ym(x.m))}</span>${bar(x.amt, mx)}<b class="n">${M(x.amt)}</b></div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`
      + tbl([[L('openBills')], [L('daysH'), 1], [L('amtW'), 1]], p.bills.map((b) => [esc(dots(b.no || '', fmtDate(b.date))), z(b.days), M(b.amt)]))
      + tbl([[L('bought')], [L('qty'), 1], [L('amt'), 1]], p.designs.map((x) => [esc(x.d), z(x.qty), M(x.amt)]))
      + tbl([[L('ret')], [L('qty'), 1], [L('amtW'), 1]], p.returns.map((x) => [esc(dots(x.d, x.why || '')), z(x.qty), M(x.amt)]))
      + tbl([[L('pays')], [L('daysH'), 1], [L('amtW'), 1]], p.payments.map((x) => [esc(fmtDate(x.date)), z(x.days), M(x.amt)]));
  };
  const upHtml = () => { const d = D(), sub = S.sub || 'u';
    const top = d.settings ? chips([['u', L('up')], ['s', L('sett')]], sub, 'data-sub') : '';
    if (sub === 's' && d.settings) return top + tbl([[L('sett')], ['']], d.settings.map((x) => [esc(x.k), esc(x.v ?? '–')])) + howTo(esc(L('hSet')));
    const tidy = (t) => String(t || '').replace(/party\(ies\)/g, L('partiesW')).replace(/agent\(s\)/g, L('ag'));
    return top + ((d.uploads || []).map((u) => listCard({ title: `<b>${esc(/seller_returns/i.test(u.file || '') ? L('retReport') : u.report || '')}</b>`, status: u.status ? statusChip(u.status, /fail|error|not/i.test(u.status) ? 'red' : '') : '',
      sub: dots(esc(u.file || ''), u.at ? esc(fmtDate(String(u.at).slice(0, 10))) : '', u.rows != null ? `${fmtNum(u.rows)} ${esc(L('rows'))}` : ''),
      extra: u.note && tidy(u.note) !== u.status && !String(u.status || '').includes(u.note) ? `<div class="lc-2 muted">${esc(tidy(u.note))}</div>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`); };

  const VIEW = { home: homeHtml, sal: salHtml, cust: custHtml, des: desHtml, gr: grHtml, buy: buyHtml, ag: agHtml, mkt: mktHtml, money: moneyHtml, up: upHtml };
  const draw = () => {
    const d = D(), money = d.me.money;
    const nav = [{ key: 'home', name: L('home'), ic: 'chart' }, money ? { key: 'sal', name: L('sal'), ic: 'rupee' } : null, money ? { key: 'cust', name: L('cust'), ic: 'users' } : null,
      { key: 'des', name: L('des'), ic: 'box' }, money && d.grades ? { key: 'gr', name: L('gr'), ic: 'check' } : null, money ? { key: 'buy', name: L('buy'), ic: 'scissors' } : null,
      money && d.agents ? { key: 'ag', name: L('ag'), ic: 'user' } : null, money ? { key: 'mkt', name: L('mkt'), ic: 'truck' } : null,
      money ? { key: 'money', name: L('money'), ic: 'archive' } : null, { key: 'up', name: L('up'), ic: 'file' }].filter(Boolean);
    if (!nav.find((x) => x.key === S.tab)) S.tab = 'home';
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'bah' }) + navHtml(nav, S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:960px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>' : S.card ? cardHtml() : VIEW[S.tab]()}</main>`;
    setTitle('Business Analysis', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    on('#bah', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.q = ''; S.st = 'all'; S.sub = ''; S.card = null; draw(); });
    on('#b-close', () => { S.card = null; draw(); });
    on('[data-grp]', (b) => { S.grp = S.grp === b.dataset.grp ? '' : b.dataset.grp; draw(); });
    on('[data-cust]', (b) => openCard(b.dataset.cust));
    on('[data-hsave]', async (b) => { const box = root.querySelector(`[data-hform="${b.dataset.hsave}"]`), vals = {};
      box.querySelectorAll('[data-hk]').forEach((i) => { if (String(i.value).trim()) vals[i.dataset.hk] = String(i.value).trim(); });
      try { const r = await save('ruh_ba_health_save', { p_month: b.dataset.hm, p_ch: b.dataset.hsave, p_vals: vals }, b);
        if (r && r.ok === false) return toast(r.msg, true); toast(L('saved')); load(); } catch (e) { toast(e.message || String(e), true); } });
    on('[data-st]', (b) => { S.st = b.dataset.st; draw(); });
    on('[data-sub]', (b) => { S.sub = b.dataset.sub; draw(); });
    on('[data-side]', (b) => { S.side = b.dataset.side; S.st = 'all'; draw(); });
    on('[data-ok]', (b) => setGrade(b.dataset.ok, null, b));
    on('[data-set]', (b) => setGrade(b.dataset.key, b.dataset.set, b));
    on('#g-all', async (b) => {
      const keys = grList().filter((x) => !dec(S.side, x.key) && GRADES.includes(x.g)).map((x) => x.key);
      if (!keys.length || !(await sure(L('sureAll').replace('%n', fmtNum(keys.length))))) return;
      try { const r = await save('ruh_ba_grade_accept', { p_side: S.side, p_keys: keys }, b); if (r && r.ok === false) return toast(r.msg, true); toast(L('saved')); load(); }
      catch (e) { toast(e.message || String(e), true); }
    });
    const bq = root.querySelector('#bq');
    if (bq) bq.oninput = () => { S.q = bq.value; const tmp = document.createElement('div'); tmp.innerHTML = VIEW[S.tab]();
      const nb = tmp.querySelector('[data-blist]'), ob = root.querySelector('[data-blist]'); if (nb && ob) { ob.replaceWith(nb); wireMenus(root, draw);
        root.querySelectorAll('[data-blist] [data-ok]').forEach((x) => x.onclick = () => setGrade(x.dataset.ok, null, x));
        root.querySelectorAll('[data-blist] [data-set]').forEach((x) => x.onclick = () => setGrade(x.dataset.key, x.dataset.set, x));
        root.querySelectorAll('[data-blist] [data-cust]').forEach((x) => x.onclick = () => openCard(x.dataset.cust)); } };
    wireDash(root, (go) => { S.tab = go; S.sub = ''; S.st = 'all'; draw(); });
  };
  async function openCard(key) {
    const c = (D().customers || []).find((x) => x.key === key) || { p: key };
    S.card = { key, p: c.p, data: null }; draw(); scrollTo(0, 0);
    try { const r = await rpc('ruh_ba_party', { p_key: key }); if (S.card && S.card.key === key) { S.card.data = r; draw(); } }
    catch (e) { if (S.card) { S.card.data = { ok: false, msg: e.message || String(e) }; draw(); } }
  }
  // approve the suggestion (grade = null) or set another grade; one save per tap (shared/save.js)
  async function setGrade(key, grade, btn) {
    const g = D().grades || {}, x = ((S.side === 'Customer' ? g.cust : g.vend) || []).find((y) => y.key === key);
    if (!x) return;
    try {
      const r = await save('ruh_ba_grade_set', { p_side: S.side, p_key: key, p_grade: grade || x.g }, btn);
      if (r && r.ok === false) return toast(r.msg, true);
      S.d.decided = { ...(S.d.decided || {}), [S.side + '|' + key]: { g: grade || x.g, by: me && me.username, at: new Date().toISOString() } };
      toast(L('saved')); draw(); load();
    } catch (e) { toast(e.message || String(e), true); }
  }
  const load = async () => {
    try { S.d = await rpc('ruh_ba_home'); LS.put('ruh.ba', S.d); } catch (e) { /* keep saved data */ }
    if (!document.activeElement || document.activeElement.id !== 'bq') draw();
  };
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#bah')) return clearInterval(timer); if (!document.body.dataset.saving && !root.querySelector('details.rmenu[open], details[open] [data-hform]')) load(); }, 60000);   // never while a form is open
}
