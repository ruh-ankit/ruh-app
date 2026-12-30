// RUH — the ONE central registry of reports (Ankit 21 Dec 2026).
// A report is defined once here; the Reports hub (Ruh Central) and each app's own Reports panel both read this list, and the
// report engine gives every entry View + PDF + Excel automatically. Adding a report = add ONE entry here — it then shows up and
// is downloadable in the hub AND inside its own app, with no extra code. No report is ever built as a one-off screen.
//
//   entry = {
//     id, group,                         // group: Owner | Purchase | Production | Sales | Accounts | Staff
//     name: { en, hi, bn },
//     rpc, params, modes,                // a WIRED report: the read function, its arguments, and whether it has Summary + Detailed
//     build(d, mode) -> spec             // maps the function's data to a report spec for the engine
//     app                                // OR an entry that opens the app's own report (until it is wired to the engine)
//   }
import { lang } from './words.js';
import { fmtNum, fmtDate, fmtMoney } from './format.js';
import { sumRows } from './report_engine.js';

const lw = (o) => (o && (o[lang()] || o.en)) || '';

// small helpers for the PO ops reports (read from ruh_po_report_ops: { lines, receipts, closures, rates })
const _d = (s) => (s ? new Date(s) : null);
const _days = (a, b) => Math.round((a - b) / 86400000);
const _lotOf = (ls) => { const l = Math.max(0, ...ls.map((x) => +x.lot || 0)); return l > 0 ? l : Math.max(0, ...ls.map((x) => +x.qty || 0)); };
const _grp = (arr, f) => { const m = {}; (arr || []).forEach((x) => { const k = f(x); (m[k] = m[k] || []).push(x); }); return m; };
const _issueKind = (v) => (/short/i.test(v) ? 'Short' : /excess/i.test(v) ? 'Excess' : /dispute/i.test(v) ? 'Dispute' : 'Other');
const _ym = (s) => { const x = _d(s); return x ? x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') : '—'; };
const _tc = (s) => (s || '—').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

// group → the person's language (the hub shows these as headings)
export const GROUPS = ['Owner', 'Purchase', 'Production', 'Sales', 'Accounts', 'Staff'];
const GW = {
  Owner: { en: 'Owner', hi: 'मालिक', bn: 'মালিক' }, Purchase: { en: 'Purchase', hi: 'परचेज़', bn: 'পারচেজ' },
  Production: { en: 'Production', hi: 'प्रोडक्शन', bn: 'প্রোডাকশন' }, Sales: { en: 'Sales', hi: 'सेल्स', bn: 'সেলস' },
  Accounts: { en: 'Accounts', hi: 'अकाउंट्स', bn: 'অ্যাকাউন্টস' }, Staff: { en: 'Staff', hi: 'स्टाफ़', bn: 'স্টাফ' },
};
export const groupName = (g) => lw(GW[g]) || g;

// column labels in all three languages (kept short so the "fewer words" check passes)
// words for the Owner reports added on 24 Dec 2026
// the job card report (28 Dec 2026)
const JW = {
  cards: { en: 'Job cards', hi: 'जॉब कार्ड', bn: 'জব কার্ড' }, running: { en: 'Running', hi: 'चालू', bn: 'চলছে' }, asOf: { en: 'As of', hi: 'तारीख', bn: 'তারিখ' }, lateCards: { en: 'Late', hi: 'देर', bn: 'দেরি' },
  flow: { en: 'how the goods moved', hi: 'माल कैसे चला', bn: 'মাল কীভাবে চলল' }, lot: { en: 'Lot', hi: 'लॉट', bn: 'লট' }, card: { en: 'Job card no.', hi: 'जॉब कार्ड नं.', bn: 'জব কার্ড নং' },
  step: { en: 'Step', hi: 'क़दम', bn: 'ধাপ' }, stage: { en: 'Job', hi: 'काम', bn: 'কাজ' }, karigar: { en: 'Karigar', hi: 'कारीगर', bn: 'কারিগর' },
  first: { en: 'First given', hi: 'पहली बार दिया', bn: 'প্রথম দেওয়া' }, last: { en: 'Last back', hi: 'आख़िरी वापसी', bn: 'শেষ ফেরত' }, due: { en: 'Due back', hi: 'वापसी तारीख', bn: 'ফেরতের তারিখ' },
  gp: { en: 'Given pcs', hi: 'दिए पीस', bn: 'দেওয়া পিস' }, bp: { en: 'Back pcs', hi: 'वापस पीस', bn: 'ফেরত পিস' }, op: { en: 'Out pcs', hi: 'बाहर पीस', bn: 'বাইরে পিস' },
  gm: { en: 'Given mtr', hi: 'दिए मीटर', bn: 'দেওয়া মিটার' }, bm: { en: 'Back mtr', hi: 'वापस मीटर', bn: 'ফেরত মিটার' }, om: { en: 'Out mtr', hi: 'बाहर मीटर', bn: 'বাইরে মিটার' },
  start: { en: 'Started', hi: 'शुरू', bn: 'শুরু' }, pcs: { en: 'Lot pcs', hi: 'लॉट पीस', bn: 'লট পিস' }, now: { en: 'Now with', hi: 'अभी किसके पास', bn: 'এখন কার কাছে' },
  late: { en: 'Days late', hi: 'दिन देर', bn: 'দিন দেরি' }, days: { en: 'Days running', hi: 'कितने दिन', bn: 'কত দিন' }, status: { en: 'Status', hi: 'स्थिति', bn: 'অবস্থা' },
  allBack: { en: 'All back', hi: 'सब वापस', bn: 'সব ফেরত' }, noSlip: { en: 'No slip yet', hi: 'अभी पर्ची नहीं', bn: 'এখনও স্লিপ নেই' },
};
const OW = {
  tally: { en: 'Tally', hi: 'टैली', bn: 'ট্যালি' },
  agGroup: { en: 'Agent group', hi: 'एजेंट ग्रुप', bn: 'এজেন্ট দল' }, agSub: { en: 'Sub-group', hi: 'उप-ग्रुप', bn: 'উপ-দল' }, agDue: { en: 'To collect', hi: 'लेना है', bn: 'পেতে হবে' },
  agAdv: { en: 'Advance with us', hi: 'हमारे पास एडवांस', bn: 'আমাদের কাছে অ্যাডভান্স' }, agNet: { en: 'Net', hi: 'शुद्ध', bn: 'নিট' }, agBal: { en: 'Balance', hi: 'बाकी', bn: 'বাকি' },
  agApp: { en: 'Agent in the app', hi: 'ऐप में एजेंट', bn: 'অ্যাপে এজেন্ট' }, agNot: { en: 'Not mapped', hi: 'मैप नहीं', bn: 'ম্যাপ হয়নি' }, agNoParty: { en: 'Not in party list', hi: 'पार्टी सूची में नहीं', bn: 'পার্টি তালিকায় নেই' },
  agSrc: { en: 'From the Expand Group Balances file', hi: 'Expand Group Balances फ़ाइल से', bn: 'Expand Group Balances ফাইল থেকে' }, agGroups: { en: 'Agent groups', hi: 'एजेंट ग्रुप', bn: 'এজেন্ট দল' },
  tallyOnly: { en: 'Only in Tally', hi: 'सिर्फ़ टैली में', bn: 'শুধু ট্যালিতে' },
  tallyNot: { en: 'From Tally, not verified', hi: 'टैली से, जाँचा नहीं गया', bn: 'ট্যালি থেকে, যাচাই হয়নি' },
  tallyOk: { en: 'From Tally, verified', hi: 'टैली से, जाँचा हुआ', bn: 'ট্যালি থেকে, যাচাই করা' },
  beforeGst: { en: 'Net sale = sales minus returns, before GST', hi: 'शुद्ध बिक्री = बिक्री घटा वापसी, GST से पहले', bn: 'নিট বিক্রি = বিক্রি বাদ ফেরত, GST-এর আগে' },
  what: { en: 'What', hi: 'क्या', bn: 'কী' }, now: { en: 'Now', hi: 'अभी', bn: 'এখন' }, against: { en: 'Against', hi: 'तुलना', bn: 'তুলনা' }, asOf: { en: 'Figures as of', hi: 'आँकड़े इस तारीख़ तक', bn: 'এই তারিখ পর্যন্ত হিসাব' },
  salesMonth: { en: 'Sales this month', hi: 'इस महीने की बिक्री', bn: 'এই মাসের বিক্রি' }, lastMonth: { en: 'last month', hi: 'पिछला महीना', bn: 'গত মাস' }, receiptsMonth: { en: 'Receipts this month', hi: 'इस महीने आया पैसा', bn: 'এই মাসে আসা টাকা' },
  dues: { en: 'Total dues to collect', hi: 'कुल वसूली बाकी', bn: 'মোট আদায় বাকি' }, over90: { en: 'Dues over 90 days', hi: '90 दिन से ऊपर बकाया', bn: '৯০ দিনের বেশি বকেয়া' }, ofDues: { en: 'of dues', hi: 'बकाया का', bn: 'বকেয়ার' },
  toPay: { en: 'To pay to suppliers', hi: 'सप्लायर को देना', bn: 'সাপ্লায়ারকে দিতে হবে' }, payDays: { en: 'Days to get paid', hi: 'पैसा आने में दिन', bn: 'টাকা পেতে দিন' }, days: { en: 'days', hi: 'दिन', bn: 'দিন' }, pcs: { en: 'pcs', hi: 'पीस', bn: 'পিস' },
  stock: { en: 'Finished stock', hi: 'तैयार स्टॉक', bn: 'তৈরি স্টক' }, lateLots: { en: 'Late production lines', hi: 'लेट प्रोडक्शन लाइनें', bn: 'দেরির প্রোডাকশন লাইন' }, worst: { en: 'worst', hi: 'सबसे ज़्यादा', bn: 'সবচেয়ে বেশি' },
  lateVendors: { en: 'Vendors with overdue POs', hi: 'जिन सप्लायर के PO लेट हैं', bn: 'যে সাপ্লায়ারের PO দেরিতে' }, lines: { en: 'lines', hi: 'लाइनें', bn: 'লাইন' }, health: { en: 'Business health score', hi: 'कारोबार की सेहत का स्कोर', bn: 'ব্যবসার স্বাস্থ্য স্কোর' },
  quiet: { en: 'Quiet', hi: 'शांत', bn: 'চুপচাপ' }, lost: { en: 'Lost', hi: 'छूट गए', bn: 'হারিয়ে গেছে' }, active: { en: 'Active', hi: 'चालू', bn: 'সক্রিয়' }, state: { en: 'State', hi: 'हाल', bn: 'অবস্থা' },
  parties: { en: 'Parties', hi: 'पार्टियाँ', bn: 'পার্টি' }, s12: { en: 'Sales, 12 months', hi: 'बिक्री, 12 महीने', bn: 'বিক্রি, ১২ মাস' }, party: { en: 'Party', hi: 'पार्टी', bn: 'পার্টি' }, city: { en: 'City', hi: 'शहर', bn: 'শহর' }, agent: { en: 'Agent', hi: 'एजेंट', bn: 'এজেন্ট' },
  lastBill: { en: 'Last bill', hi: 'आख़िरी बिल', bn: 'শেষ বিল' }, daysSince: { en: 'Days since', hi: 'कितने दिन हुए', bn: 'কত দিন হলো' }, phone: { en: 'Phone', hi: 'फ़ोन', bn: 'ফোন' }, cities: { en: 'Cities', hi: 'शहर', bn: 'শহর' }, share: { en: 'Share', hi: 'हिस्सा', bn: 'ভাগ' },
  designs: { en: 'Designs', hi: 'डिज़ाइन', bn: 'ডিজাইন' }, withStock: { en: 'With stock', hi: 'स्टॉक वाले', bn: 'স্টক আছে' }, noDesign: { en: 'Sales groups with no design no.', hi: 'बिना डिज़ाइन नं. की बिक्री', bn: 'ডিজাইন নং ছাড়া বিক্রি' },
  design: { en: 'Design', hi: 'डिज़ाइन', bn: 'ডিজাইন' }, sold: { en: 'Sold', hi: 'बिका', bn: 'বিক্রি' }, inStock: { en: 'In stock', hi: 'स्टॉक में', bn: 'স্টকে' }, soldPct: { en: 'Sold % (of sold + stock)', hi: 'बिका % (बिका + स्टॉक में से)', bn: 'বিক্রি % (বিক্রি + স্টকের মধ্যে)' }, billed: { en: 'Billed', hi: 'बिल', bn: 'বিল' },
  karigars: { en: 'Karigars', hi: 'कारीगर', bn: 'কারিগর' }, note: { en: 'Note', hi: 'ध्यान दें', bn: 'খেয়াল করুন' }, mixed: { en: 'pieces and metres are added together here', hi: 'यहाँ पीस और मीटर साथ जुड़े हैं', bn: 'এখানে পিস ও মিটার একসাথে যোগ হয়েছে' },
  karigar: { en: 'Karigar', hi: 'कारीगर', bn: 'কারিগর' }, stage: { en: 'Stage', hi: 'स्टेज', bn: 'স্টেজ' }, given: { en: 'Given', hi: 'दिया', bn: 'দেওয়া' }, back: { en: 'Back', hi: 'वापस', bn: 'ফেরত' }, backPct: { en: 'Back %', hi: 'वापस %', bn: 'ফেরত %' },
  pending: { en: 'Pending', hi: 'बाकी', bn: 'বাকি' }, lateLines: { en: 'Late lines', hi: 'लेट लाइनें', bn: 'দেরির লাইন' }, mostLate: { en: 'Most late, days', hi: 'सबसे ज़्यादा लेट, दिन', bn: 'সবচেয়ে দেরি, দিন' }, holds: { en: 'Holds', hi: 'रोके हुए', bn: 'আটকে রাখা' }, lastEntry: { en: 'Last entry', hi: 'आख़िरी एंट्री', bn: 'শেষ এন্ট্রি' },
};
const C = {
  vendor: { en: 'Vendor', hi: 'सप्लायर', bn: 'সাপ্লায়ার' }, unit: { en: 'Unit', hi: 'यूनिट', bn: 'ইউনিট' },
  lines: { en: 'Lines', hi: 'लाइन', bn: 'লাইন' }, ordered: { en: 'Ordered', hi: 'ऑर्डर', bn: 'অর্ডার' },
  received: { en: 'Received', hi: 'मिला', bn: 'এসেছে' }, pending: { en: 'Pending', hi: 'बाकी', bn: 'বাকি' },
  extra: { en: 'Extra', hi: 'ज़्यादा', bn: 'বেশি' }, short: { en: 'Short', hi: 'कम', bn: 'কম' },
  design: { en: 'Design', hi: 'डिज़ाइन', bn: 'ডিজাইন' }, colour: { en: 'Colour', hi: 'रंग', bn: 'রং' },
  item: { en: 'Item', hi: 'आइटम', bn: 'আইটেম' }, status: { en: 'Status', hi: 'स्थिति', bn: 'অবস্থা' },
  period: { en: 'Period', hi: 'अवधि', bn: 'সময়' }, all: { en: 'All dates', hi: 'सभी', bn: 'সব' },
  vendors: { en: 'Vendors', hi: 'सप्लायर', bn: 'সাপ্লায়ার' }, designs: { en: 'Designs', hi: 'डिज़ाइन', bn: 'ডিজাইন' },
  expected: { en: 'Expected', hi: 'देना था', bn: 'দেওয়ার কথা' }, late: { en: 'Days late', hi: 'देर दिन', bn: 'দেরি দিন' },
  overdue: { en: 'Overdue', hi: 'देर', bn: 'দেরি' }, date: { en: 'Date', hi: 'तारीख़', bn: 'তারিখ' },
  challan: { en: 'Challan', hi: 'चालान', bn: 'চালান' }, grn: { en: 'Receipt no', hi: 'रसीद नं', bn: 'রসিদ নং' },
  issue: { en: 'Issue', hi: 'गड़बड़ी', bn: 'সমস্যা' }, who: { en: 'By', hi: 'किसने', bn: 'কে' }, qty: { en: 'Qty', hi: 'मात्रा', bn: 'পরিমাণ' },
  reason: { en: 'Reason', hi: 'वजह', bn: 'কারণ' }, closed: { en: 'Closed', hi: 'बंद', bn: 'বন্ধ' }, reopened: { en: 'Reopened', hi: 'फिर खुला', bn: 'ফের খোলা' },
  person: { en: 'Person', hi: 'व्यक्ति', bn: 'ব্যক্তি' }, pos: { en: 'POs', hi: 'PO', bn: 'PO' }, last: { en: 'Last', hi: 'आख़िरी', bn: 'শেষ' },
  month: { en: 'Month', hi: 'महीना', bn: 'মাস' }, count: { en: 'Count', hi: 'गिनती', bn: 'সংখ্যা' },
  field: { en: 'Field', hi: 'जानकारी', bn: 'তথ্য' }, missing: { en: 'Missing', hi: 'नहीं भरा', bn: 'পূরণ হয়নি' },
  lots: { en: 'Lots', hi: 'लॉट', bn: 'লট' }, lotpcs: { en: 'Lot pcs', hi: 'लॉट पीस', bn: 'লট পিস' },
  disp: { en: 'Dispute', hi: 'झगड़ा', bn: 'বিরোধ' }, rate: { en: 'Rate', hi: 'रेट', bn: 'রেট' },
  fabric: { en: 'Fabric', hi: 'फ़ैब्रिक', bn: 'ফ্যাব্রিক' },
  chase: { en: 'Chase list', hi: 'पीछा सूची', bn: 'তাগাদা তালিকা' },
  odesigns: { en: 'Overdue designs', hi: 'देर डिज़ाइन', bn: 'দেরি ডিজাইন' },
};

// ---------- the registry ----------
// words of the staff settlement report (en / hi / bn)
const SA = {
  what: { en: 'Item', hi: 'मद', bn: 'বিষয়' }, value: { en: 'Value', hi: 'मान', bn: 'মান' }, h: { en: 'h', hi: 'घं', bn: 'ঘ' }, m: { en: 'm', hi: 'मि', bn: 'মি' },
  period: { en: 'Period', hi: 'अवधि', bn: 'সময়' }, rule: { en: 'Pay rule', hi: 'वेतन नियम', bn: 'বেতনের নিয়ম' }, first: { en: 'for the first', hi: 'पहले', bn: 'প্রথম' }, hrs: { en: 'hours', hi: 'घंटे', bn: 'ঘণ্টা' }, after: { en: 'an hour after', hi: 'हर अगला घंटा', bn: 'পরের প্রতি ঘণ্টা' },
  whole: { en: 'Whole hours', hi: 'पूरे घंटे', bn: 'পুরো ঘণ্টা' }, wholeHow: { en: 'in by :30 from the hour, out by :40 till the hour', hi: ':30 तक आए तो उसी घंटे से, :40 तक गए तो उसी घंटे तक', bn: ':30-এর মধ্যে এলে সেই ঘণ্টা থেকে, :40-এর মধ্যে গেলে সেই ঘণ্টা পর্যন্ত' },
  settle: { en: 'Settlement', hi: 'हिसाब', bn: 'হিসাব' }, pay: { en: 'Work pay', hi: 'काम का वेतन', bn: 'কাজের বেতন' }, counted: { en: 'counted hours', hi: 'गिने घंटे', bn: 'গোনা ঘণ্টা' },
  spent: { en: 'Spent for company and home', hi: 'कंपनी और घर का खर्च', bn: 'কোম্পানি ও বাড়ির খরচ' }, advTaken: { en: 'Advances taken', hi: 'लिया एडवांस', bn: 'নেওয়া অ্যাডভান্স' },
  cut: { en: 'Cut from old advance', hi: 'पुराने एडवांस से कटा', bn: 'পুরনো অ্যাডভান্স থেকে কাটা' }, add: { en: 'Added to old advance', hi: 'पुराने एडवांस में जुड़ा', bn: 'পুরনো অ্যাডভান্সে যোগ' },
  toPay: { en: 'To pay', hi: 'देना है', bn: 'দিতে হবে' }, toTake: { en: 'To take back', hi: 'वापस लेना है', bn: 'ফেরত নিতে হবে' }, oldAdv: { en: 'Old personal advance', hi: 'पुराना निजी एडवांस', bn: 'পুরনো ব্যক্তিগত অ্যাডভান্স' },
  waiting: { en: 'Waiting for approval', hi: 'मंज़ूरी बाकी', bn: 'অনুমোদন বাকি' }, w_hours: { en: 'Work days', hi: 'काम के दिन', bn: 'কাজের দিন' }, w_advance: { en: 'Advance', hi: 'एडवांस', bn: 'অ্যাডভান্স' }, w_purchase: { en: 'Bought', hi: 'खरीद', bn: 'কেনা' },
  w_fuel: { en: 'Fuel', hi: 'ईंधन', bn: 'জ্বালানি' }, w_parking: { en: 'Parking', hi: 'पार्किंग', bn: 'পার্কিং' }, w_odo: { en: 'Meter reading', hi: 'मीटर रीडिंग', bn: 'মিটার রিডিং' }, w_personal: { en: 'Personal advance', hi: 'निजी एडवांस', bn: 'ব্যক্তিগত অ্যাডভান্স' },
  work: { en: 'Work', hi: 'काम', bn: 'কাজ' }, days: { en: 'Days worked', hi: 'काम के दिन', bn: 'কাজের দিন' }, actual: { en: 'Actual time', hi: 'असल समय', bn: 'আসল সময়' }, countedH: { en: 'Counted hours', hi: 'गिने घंटे', bn: 'গোনা ঘণ্টা' },
  byCat: { en: 'Expenses by category', hi: 'खर्च — किस्म से', bn: 'খরচ — ধরন অনুযায়ী' }, cat: { en: 'Category', hi: 'किस्म', bn: 'ধরন' }, entries: { en: 'Entries', hi: 'एंट्री', bn: 'এন্ট্রি' }, amount: { en: 'Amount', hi: 'रकम', bn: 'টাকা' }, noCat: { en: 'No category', hi: 'किस्म नहीं', bn: 'ধরন নেই' },
  car: { en: 'Car', hi: 'गाड़ी', bn: 'গাড়ি' }, fuel: { en: 'Fuel', hi: 'ईंधन', bn: 'জ্বালানি' }, litres: { en: 'litres', hi: 'लीटर', bn: 'লিটার' }, meter: { en: 'Meter', hi: 'मीटर', bn: 'মিটার' }, mileage: { en: 'Mileage, full tank to full tank', hi: 'माइलेज, फुल टैंक से फुल टैंक', bn: 'মাইলেজ, ফুল ট্যাঙ্ক থেকে ফুল ট্যাঙ্ক' }, kpl: { en: 'km per litre', hi: 'km प्रति लीटर', bn: 'km প্রতি লিটার' },
  hoursT: { en: 'Work hours', hi: 'काम के घंटे', bn: 'কাজের ঘণ্টা' }, date: { en: 'Date', hi: 'तारीख', bn: 'তারিখ' }, actIO: { en: 'Actual in – out', hi: 'असल आना – जाना', bn: 'আসল আসা – যাওয়া' }, cntIO: { en: 'Counted from – to', hi: 'गिना — से – तक', bn: 'গোনা — থেকে – পর্যন্ত' },
  bought: { en: 'Bought', hi: 'खरीद', bn: 'কেনা' }, qty: { en: 'Quantity', hi: 'मात्रा', bn: 'পরিমাণ' }, whom: { en: 'For', hi: 'किसके लिए', bn: 'কার জন্য' }, note: { en: 'Note', hi: 'नोट', bn: 'নোট' },
  full: { en: 'full tank', hi: 'फुल टैंक', bn: 'ফুল ট্যাঙ্ক' }, selfPaid: { en: 'paid by the person', hi: 'खुद दिया', bn: 'নিজে দিয়েছে' }, ownerPaid: { en: 'owner paid', hi: 'मालिक ने दिया', bn: 'মালিক দিয়েছেন' }, rate: { en: 'Rate', hi: 'रेट', bn: 'রেট' },
};

// inFull: true = this report now lives only in the 12-tab Purchase reports page (Ruh Central > Reports > Purchase). Ankit 26 Dec 2026: one place, no copies.
// The entry stays here (links and the builder still work) but the hub list does not show it. To bring one back, remove the flag.
export const REPORTS = [
  // PURCHASE — purchase orders, fully wired to the engine (Summary = by vendor, Detailed = by design)
  {
    id: 'po-orders', group: 'Purchase', inFull: true,
    name: { en: 'Purchase orders', hi: 'परचेज़ ऑर्डर', bn: 'পারচেজ অর্ডার' },
    rpc: 'ruh_po_vendor_report', params: { p_vendor: 'ALL', p_from: null, p_to: null, p_show: 'all', p_real: false }, modes: true,
    build(d, mode) {
      const period = d && d.from && d.to ? `${fmtDate(d.from)} – ${fmtDate(d.to)}` : lw(C.all);
      const meta = [{ k: lw(C.period), v: period },
        { k: lw(C.vendors), v: fmtNum((d.by_vendor || []).length) }, { k: lw(C.designs), v: fmtNum((d.consolidated || []).length) }];
      if (mode === 'det') {
        const rows = d.consolidated || [];
        return { title: lw(this.name), mode, meta,
          columns: [{ key: 'design', label: lw(C.design) }, { key: 'colour', label: lw(C.colour), name: true }, { key: 'item', label: lw(C.item), name: true },
            { key: 'uom', label: lw(C.unit) }, { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true },
            { key: 'pending', label: lw(C.pending), num: true }, { key: 'status', label: lw(C.status), name: true }],
          rows, totals: sumRows(rows, ['ordered', 'received', 'pending']), fileBase: 'Ruh Purchase orders detailed' };
      }
      const rows = d.by_vendor || [];
      return { title: lw(this.name), mode, meta,
        columns: [{ key: 'vendor', label: lw(C.vendor), name: true }, { key: 'u', label: lw(C.unit) }, { key: 'lines', label: lw(C.lines), num: true },
          { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true },
          { key: 'extra', label: lw(C.extra), num: true }, { key: 'short', label: lw(C.short), num: true }],
        rows, totals: sumRows(rows, ['lines', 'ordered', 'received', 'pending', 'extra', 'short']), fileBase: 'Ruh Purchase orders by vendor' };
    },
  },

  // PURCHASE — overdue & pending (ops feed). Summary = by vendor, Detailed = pending lines by days late.
  {
    id: 'po-due', group: 'Purchase', inFull: true, name: { en: 'Overdue & pending', hi: 'देर और बाकी', bn: 'দেরি ও বাকি' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null }, modes: true,
    build(d, mode) {
      const T = new Date(), lines = (d && d.lines) || [];
      const meta = [{ k: lw(C.period), v: lw(C.all) }, { k: lw(C.lines), v: fmtNum(lines.length) }];
      if (mode === 'det') {
        // garment-lot basis: a design+colour+PO is ONE lot (lot = lot_pcs or the max order qty); received garments = min across its components.
        const byLot = _grp(lines, (l) => l.design + '|' + (l.colour || '—') + '|' + l.po_no);
        const colLots = Object.values(byLot).map((ls) => {
          const lot = _lotOf(ls);
          const recG = ls.length ? Math.min(...ls.map((x) => (+x.qty ? (+x.received * lot / +x.qty) : 0))) : 0;
          const rec = Math.max(0, Math.min(lot, Math.round(recG)));
          const e = _d(ls[0].expected_delivery);
          return { design: ls[0].design, colour: ls[0].colour || '—', po_no: ls[0].po_no, vendor: ls[0].vendor, expected: ls[0].expected_delivery, lot, received: rec, pending: Math.max(0, lot - rec), late: e ? _days(T, e) : null };
        }).filter((x) => x.pending > 0 && x.late !== null && x.late > 0); // only overdue garment lots
        const byDes = _grp(colLots, (x) => x.vendor + '|' + x.design + '|' + x.po_no);
        const cards = Object.values(byDes).map((cs) => {
          cs.sort((a, b) => b.late - a.late);
          const lotTot = cs.reduce((a, x) => a + x.lot, 0), recTot = cs.reduce((a, x) => a + x.received, 0), pendTot = cs.reduce((a, x) => a + x.pending, 0), maxLate = Math.max(...cs.map((x) => x.late));
          return {
            vendor: cs[0].vendor, title: '#' + cs[0].design,
            sub: lw(C.pos) + ' ' + cs[0].po_no + ' · ' + lw(C.expected) + ' ' + (cs[0].expected ? fmtDate(cs[0].expected) : '—') + ' · ' + fmtNum(cs.length) + ' ' + lw(C.colour),
            badges: [{ label: lw(C.overdue) + ' ' + fmtNum(pendTot) + ' / ' + fmtNum(lotTot) + ' ' + lw(C.lotpcs), tone: 'warn' }, { label: fmtNum(maxLate) + ' ' + lw(C.late), tone: 'warn' }],
            columns: [{ key: 'colour', label: lw(C.colour), name: true }, { key: 'lot', label: lw(C.lotpcs), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true }, { key: 'late', label: lw(C.late), num: true }],
            rows: cs, totals: { lot: lotTot, received: recTot, pending: pendTot }, _vendor: cs[0].vendor, _pending: pendTot,
          };
        }).sort((a, b) => b._pending - a._pending);
        const vm = {}; cards.forEach((c) => { const v = (vm[c._vendor] = vm[c._vendor] || { vendor: c._vendor, designs: 0, pending: 0 }); v.designs++; v.pending += c._pending; });
        const chase = Object.values(vm).sort((a, b) => b.pending - a.pending);
        const meta2 = [{ k: lw(C.odesigns), v: fmtNum(cards.length) }, { k: lw(C.pending), v: fmtNum(chase.reduce((a, x) => a + x.pending, 0)) + ' ' + lw(C.lotpcs) }];
        return {
          title: lw(this.name), mode, meta: meta2, fileBase: 'Ruh PO overdue detailed',
          blocks: [
            { kind: 'table', heading: lw(C.chase), columns: [{ key: 'vendor', label: lw(C.vendor), name: true }, { key: 'designs', label: lw(C.odesigns), num: true }, { key: 'pending', label: lw(C.pending), num: true }], rows: chase, totals: sumRows(chase, ['designs', 'pending']) },
            { kind: 'cards', heading: lw(C.odesigns), cards },
          ],
        };
      }
      const m = {}; lines.forEach((l) => { const v = (m[l.vendor] = m[l.vendor] || { vendor: l.vendor, lines: 0, ordered: 0, received: 0, pending: 0, overdue: 0 }); v.lines++; v.ordered += +l.qty || 0; v.received += +l.received || 0; v.pending += +l.pending || 0; const e = _d(l.expected_delivery); if (+l.pending > 0 && e && _days(T, e) > 0) v.overdue++; });
      const rows = Object.values(m).filter((v) => v.pending > 0).sort((a, b) => b.pending - a.pending);
      return { title: lw(this.name), mode, meta, columns: [{ key: 'vendor', label: lw(C.vendor), name: true }, { key: 'lines', label: lw(C.lines), num: true }, { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true }, { key: 'overdue', label: lw(C.overdue), num: true }], rows, totals: sumRows(rows, ['lines', 'ordered', 'received', 'pending', 'overdue']), fileBase: 'Ruh PO due by vendor' };
    },
  },
  // PURCHASE — delivered (received goods)
  {
    id: 'po-delivered', group: 'Purchase', inFull: true, name: { en: 'Delivered', hi: 'जो आया', bn: 'যা এসেছে' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null }, modes: true,
    build(d, mode) {
      const lines = (d && d.lines) || [], rec = lines.filter((l) => +l.received > 0);
      const meta = [{ k: lw(C.lines), v: fmtNum(rec.length) }];
      if (mode === 'det') {
        const rows = rec.map((l) => ({ design: l.design, colour: l.colour, item: l.item, vendor: l.vendor, ordered: +l.qty || 0, received: +l.received || 0, pending: +l.pending || 0, last: l.last_recv })).sort((a, b) => (_d(b.last) || 0) - (_d(a.last) || 0));
        return { title: lw(this.name), mode, meta, columns: [{ key: 'design', label: lw(C.design) }, { key: 'colour', label: lw(C.colour), name: true }, { key: 'item', label: lw(C.item), name: true }, { key: 'vendor', label: lw(C.vendor), name: true }, { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true }, { key: 'last', label: lw(C.last), date: true }], rows, totals: sumRows(rows, ['ordered', 'received', 'pending']), fileBase: 'Ruh PO delivered' };
      }
      const m = {}; rec.forEach((l) => { const v = (m[l.vendor] = m[l.vendor] || { vendor: l.vendor, lines: 0, ordered: 0, received: 0, pending: 0 }); v.lines++; v.ordered += +l.qty || 0; v.received += +l.received || 0; v.pending += +l.pending || 0; });
      const rows = Object.values(m).sort((a, b) => b.received - a.received);
      return { title: lw(this.name), mode, meta, columns: [{ key: 'vendor', label: lw(C.vendor), name: true }, { key: 'lines', label: lw(C.lines), num: true }, { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true }], rows, totals: sumRows(rows, ['lines', 'ordered', 'received', 'pending']), fileBase: 'Ruh PO delivered by vendor' };
    },
  },
  // PURCHASE — goods received (receipts). Summary = by challan, Detailed = each receipt.
  {
    id: 'po-receipts', group: 'Purchase', inFull: true, name: { en: 'Goods received', hi: 'माल रसीद', bn: 'মাল রসিদ' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null }, modes: true,
    build(d, mode) {
      const rc = (d && d.receipts) || [];
      const meta = [{ k: lw(C.lines), v: fmtNum(rc.length) }];
      if (mode === 'det') {
        const rows = rc.slice().sort((a, b) => (_d(b.date) || 0) - (_d(a.date) || 0)).map((r) => ({ date: r.date, po_no: r.po_no, vendor: r.vendor, design: r.design, colour: r.colour, item: r.item, qty: +r.qty || 0, challan: r.challan_no, receipt: r.grn_no, issue: r.issue_type || r.flag || '', who: r.entered_by }));
        return { title: lw(this.name), mode, meta, columns: [{ key: 'date', label: lw(C.date), date: true }, { key: 'po_no', label: lw(C.pos) }, { key: 'vendor', label: lw(C.vendor), name: true }, { key: 'design', label: lw(C.design) }, { key: 'colour', label: lw(C.colour), name: true }, { key: 'item', label: lw(C.item), name: true }, { key: 'qty', label: lw(C.qty), num: true }, { key: 'challan', label: lw(C.challan) }, { key: 'receipt', label: lw(C.grn) }, { key: 'issue', label: lw(C.issue), name: true }, { key: 'who', label: lw(C.who), name: true }], rows, totals: sumRows(rows, ['qty']), fileBase: 'Ruh PO receipts' };
      }
      const m = _grp(rc, (r) => r.challan_no || '—');
      const rows = Object.entries(m).map(([c, ls]) => ({ challan: c, date: (ls[0].challan_date || ls[0].date), vendor: ls[0].vendor, lines: ls.length, qty: ls.reduce((a, x) => a + (+x.qty || 0), 0) })).sort((a, b) => (_d(b.date) || 0) - (_d(a.date) || 0));
      return { title: lw(this.name), mode, meta, columns: [{ key: 'challan', label: lw(C.challan) }, { key: 'date', label: lw(C.date), date: true }, { key: 'vendor', label: lw(C.vendor), name: true }, { key: 'lines', label: lw(C.lines), num: true }, { key: 'qty', label: lw(C.qty), num: true }], rows, totals: sumRows(rows, ['lines', 'qty']), fileBase: 'Ruh PO challans' };
    },
  },
  // PURCHASE — quality issues (flagged receipts). Summary = by vendor kind counts, Detailed = each.
  {
    id: 'po-issues', group: 'Purchase', inFull: true, name: { en: 'Quality issues', hi: 'गड़बड़ी रिपोर्ट', bn: 'সমস্যা রিপোর্ট' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null }, modes: true,
    build(d, mode) {
      const fl = ((d && d.receipts) || []).filter((r) => r.issue_type || r.flag);
      const meta = [{ k: lw(C.count), v: fmtNum(fl.length) }];
      if (mode === 'det') {
        const rows = fl.slice().sort((a, b) => (_d(b.date) || 0) - (_d(a.date) || 0)).map((r) => ({ date: r.date, vendor: r.vendor, design: r.design, colour: r.colour, item: r.item, ordered: +r.ordered_qty || 0, received: +r.qty || 0, issue: r.issue_type || r.flag }));
        return { title: lw(this.name), mode, meta, columns: [{ key: 'date', label: lw(C.date), date: true }, { key: 'vendor', label: lw(C.vendor), name: true }, { key: 'design', label: lw(C.design) }, { key: 'colour', label: lw(C.colour), name: true }, { key: 'item', label: lw(C.item), name: true }, { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'issue', label: lw(C.issue), name: true }], rows, totals: sumRows(rows, ['ordered', 'received']), fileBase: 'Ruh PO issues' };
      }
      const m = {}; fl.forEach((r) => { const v = (m[r.vendor] = m[r.vendor] || { vendor: r.vendor, Short: 0, Excess: 0, Dispute: 0, total: 0 }); const k = _issueKind(r.issue_type || r.flag); if (v[k] != null) v[k]++; v.total++; });
      const rows = Object.values(m).sort((a, b) => b.total - a.total);
      return { title: lw(this.name), mode, meta, columns: [{ key: 'vendor', label: lw(C.vendor), name: true }, { key: 'Short', label: lw(C.short), num: true }, { key: 'Excess', label: lw(C.extra), num: true }, { key: 'Dispute', label: lw(C.disp), num: true }, { key: 'total', label: lw(C.count), num: true }], rows, totals: sumRows(rows, ['Short', 'Excess', 'Dispute', 'total']), fileBase: 'Ruh PO issues by vendor' };
    },
  },
  // PURCHASE — closed / disputed POs
  {
    id: 'po-closures', group: 'Purchase', inFull: true, name: { en: 'Closed POs', hi: 'बंद PO', bn: 'বন্ধ PO' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null },
    build(d) {
      const rows = ((d && d.closures) || []).map((c) => ({ po_no: c.po_no, vendor: c.supplier, reason: c.reason, status: c.status, closed: c.closed_at, reopened: c.reopened_at || '' }));
      return { title: lw(this.name), meta: [{ k: lw(C.count), v: fmtNum(rows.length) }], columns: [{ key: 'po_no', label: lw(C.pos) }, { key: 'vendor', label: lw(C.vendor), name: true }, { key: 'reason', label: lw(C.reason), name: true }, { key: 'status', label: lw(C.status), name: true }, { key: 'closed', label: lw(C.closed), date: true }, { key: 'reopened', label: lw(C.reopened), date: true }], rows, fileBase: 'Ruh PO closures' };
    },
  },
  // PURCHASE — who entered the POs
  {
    id: 'po-staff', group: 'Purchase', inFull: true, name: { en: 'PO entry by staff', hi: 'स्टाफ़ ने भरे PO', bn: 'স্টাফের তোলা PO' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null },
    build(d) {
      const m = {}; ((d && d.lines) || []).forEach((l) => { const k = _tc(l.creator); const v = (m[k] = m[k] || { person: k, _pos: new Set(), lines: 0, _des: new Set(), _lt: null, last: '' }); v._pos.add(l.po_no); v.lines++; v._des.add(l.design); const dd = _d(l.po_date); if (dd && (!v._lt || dd > v._lt)) { v._lt = dd; v.last = l.po_date; } });
      const rows = Object.values(m).map((v) => ({ person: v.person, pos: v._pos.size, lines: v.lines, designs: v._des.size, last: v.last })).sort((a, b) => b.lines - a.lines);
      return { title: lw(this.name), meta: [], columns: [{ key: 'person', label: lw(C.person), name: true }, { key: 'pos', label: lw(C.pos), num: true }, { key: 'lines', label: lw(C.lines), num: true }, { key: 'designs', label: lw(C.designs), num: true }, { key: 'last', label: lw(C.last), date: true }], rows, totals: sumRows(rows, ['pos', 'lines', 'designs']), fileBase: 'Ruh PO staff activity' };
    },
  },
  // PURCHASE — PO data still to complete
  {
    id: 'po-gaps', group: 'Purchase', inFull: true, name: { en: 'PO to complete', hi: 'अधूरे PO', bn: 'অসম্পূর্ণ PO' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null },
    build(d) {
      const L = (d && d.lines) || [];
      const mk = (label, f) => ({ field: label, missing: L.filter(f).length });
      const rows = [mk(lw(C.expected), (l) => !l.expected_delivery), ...(d && d.can && d.can.rates === false ? [] : [mk(lw(C.rate), (l) => !(+l.rate > 0))]), mk(lw(C.colour), (l) => !l.colour), mk(lw(C.item), (l) => !l.item)];
      return { title: lw(this.name), meta: [{ k: lw(C.lines), v: fmtNum(L.length) }], columns: [{ key: 'field', label: lw(C.field), name: true }, { key: 'missing', label: lw(C.missing), num: true }], rows, fileBase: 'Ruh PO data gaps' };
    },
  },
  // PURCHASE — order trend by month
  {
    id: 'po-trend', group: 'Purchase', inFull: true, name: { en: 'Order trend', hi: 'ऑर्डर चलन', bn: 'অর্ডার প্রবণতা' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null },
    build(d) {
      const m = {}; ((d && d.lines) || []).forEach((l) => { const k = _ym(l.po_date); const v = (m[k] = m[k] || { month: k, _pos: new Set(), lines: 0, ordered: 0 }); v._pos.add(l.po_no); v.lines++; v.ordered += +l.qty || 0; });
      const rows = Object.keys(m).sort().map((k) => ({ month: k, pos: m[k]._pos.size, lines: m[k].lines, ordered: m[k].ordered }));
      return { title: lw(this.name), meta: [], columns: [{ key: 'month', label: lw(C.month) }, { key: 'pos', label: lw(C.pos), num: true }, { key: 'lines', label: lw(C.lines), num: true }, { key: 'ordered', label: lw(C.ordered), num: true }], rows, totals: sumRows(rows, ['pos', 'lines', 'ordered']), fileBase: 'Ruh PO order trend' };
    },
  },
  // PURCHASE — garment lots by design (lot basis, not component count)
  {
    id: 'po-lot', group: 'Purchase', inFull: true, name: { en: 'Lots by design', hi: 'डिज़ाइन लॉट', bn: 'ডিজাইন লট' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null }, modes: true,
    build(d, mode) {
      const lines = ((d && d.lines) || []).filter((l) => (l.uom || '').toUpperCase().startsWith('P') || +l.lot > 0);
      const byLot = _grp(lines, (l) => l.design + '|' + (l.colour || '—') + '|' + l.po_no);
      const lots = Object.values(byLot).map((ls) => { const lot = _lotOf(ls); const recG = ls.length ? Math.min(...ls.map((x) => (+x.qty ? (+x.received * lot / +x.qty) : 0))) : 0; const rec = Math.max(0, Math.min(lot, Math.round(recG))); return { design: ls[0].design, colour: ls[0].colour, po_no: ls[0].po_no, vendor: ls[0].vendor, lot, received: rec, pending: Math.max(0, lot - rec) }; });
      const meta = [{ k: lw(C.lots), v: fmtNum(lots.length) }];
      if (mode === 'det') {
        const rows = lots.slice().sort((a, b) => b.pending - a.pending);
        return { title: lw(this.name), mode, meta, columns: [{ key: 'design', label: lw(C.design) }, { key: 'colour', label: lw(C.colour), name: true }, { key: 'po_no', label: lw(C.pos) }, { key: 'vendor', label: lw(C.vendor), name: true }, { key: 'lot', label: lw(C.lotpcs), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true }], rows, totals: sumRows(rows, ['lot', 'received', 'pending']), fileBase: 'Ruh PO lots' };
      }
      const m = {}; lots.forEach((x) => { const v = (m[x.design] = m[x.design] || { design: x.design, lots: 0, lot: 0, received: 0, pending: 0 }); v.lots++; v.lot += x.lot; v.received += x.received; v.pending += x.pending; });
      const rows = Object.values(m).sort((a, b) => b.pending - a.pending);
      return { title: lw(this.name), mode, meta, columns: [{ key: 'design', label: lw(C.design) }, { key: 'lots', label: lw(C.lots), num: true }, { key: 'lot', label: lw(C.lotpcs), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true }], rows, totals: sumRows(rows, ['lots', 'lot', 'received', 'pending']), fileBase: 'Ruh PO lots by design' };
    },
  },

  // PURCHASE — Fabric × Vendor heatmap (who supplies what, and where the pending sits). Summary = pending, Detailed = ordered.
  {
    id: 'po-heat', group: 'Purchase', inFull: true, name: { en: 'Fabric × Vendor', hi: 'फ़ैब्रिक × सप्लायर', bn: 'ফ্যাব্রিক × সাপ্লায়ার' },
    rpc: 'ruh_po_report_ops', params: { p_from: null, p_to: null }, modes: true,
    build(d, mode) {
      const lines = (d && d.lines) || [];
      const val = (l) => mode === 'det' ? (+l.qty || 0) : (+l.pending || 0);
      const fabs = {}, vends = {};
      lines.forEach((l) => { const f = l.item || '—', v = l.vendor || '—', x = val(l); if (!(x > 0)) return; (fabs[f] = fabs[f] || {})[v] = (fabs[f][v] || 0) + x; vends[v] = (vends[v] || 0) + x; });
      const vcols = Object.keys(vends).sort((a, b) => vends[b] - vends[a]).slice(0, 12);
      const frows = Object.keys(fabs).map((f) => ({ f, tot: vcols.reduce((a, v) => a + (fabs[f][v] || 0), 0) })).filter((r) => r.tot > 0).sort((a, b) => b.tot - a.tot);
      const rows = frows.map((r) => ({ label: r.f, cells: vcols.map((v) => ({ v: fabs[r.f][v] || 0 })) }));
      const meta = [{ k: lw(C.vendors), v: fmtNum(vcols.length) }, { k: lw(C.fabric), v: fmtNum(frows.length) }];
      return { title: lw(this.name) + ' · ' + (mode === 'det' ? lw(C.ordered) : lw(C.pending)), mode, meta, fileBase: 'Ruh PO fabric vendor', blocks: [{ kind: 'heatmap', colLabels: vcols, rows }] };
    },
  },

  // Entries that open the app's own report for now (they join the engine area by area — Ankit's phased plan).
  // OWNER — new reports (24 Dec 2026) read from the Owner's Desk data (ruh_ba_home): only a person with that app's access gets them
  {
    id: 'own-brief', group: 'Owner', name: { en: 'Morning brief', hi: 'सुबह का सार', bn: 'সকালের সারাংশ' },
    rpc: 'ruh_ba_home', params: {},
    build(d) {
      const T = (k) => lw(OW[k]), M = (v) => fmtMoney(v), N = (v) => fmtNum(v), ds = (d && d.dash) || {}, n = (d && d.nums) || {}, ll = (d && d.late_lots) || [], pl = (d && d.po_late) || [];
      const rows = [
        { what: T('salesMonth'), now: M(ds.month), against: `${T('lastMonth')} ${M(ds.month_prev)}` },
        { what: T('receiptsMonth'), now: M(ds.receipts_month), against: '' },
        { what: T('dues'), now: M(n.due), against: '' },
        { what: T('over90'), now: M(n.over90), against: n.due ? `${N(Math.round(100 * n.over90 / n.due))}% ${T('ofDues')}` : '' },
        { what: T('toPay'), now: M(ds.payable), against: '' },
        { what: T('payDays'), now: N(n.pay_days), against: T('days') },
        { what: T('stock'), now: N(ds.stock_pcs), against: T('pcs') },
        { what: T('lateLots'), now: N(ll.length), against: ll.length ? `${T('worst')} ${N(Math.max(...ll.map((x) => +x.late || 0)))} ${T('days')}` : '' },
        { what: T('lateVendors'), now: N(pl.length), against: pl.length ? `${N(pl.reduce((a, x) => a + (+x.lines || 0), 0))} ${T('lines')}` : '' },
        { what: T('health'), now: N(d && d.health), against: '100' },
      ];
      return { title: lw(this.name), meta: [{ k: T('asOf'), v: d && d.last ? fmtDate(d.last) : '' }], columns: [{ key: 'what', label: T('what') }, { key: 'now', label: T('now'), right: true }, { key: 'against', label: T('against') }], rows, fileBase: 'Ruh Owner - Morning brief' };
    },
  },
  {
    id: 'own-stopped', group: 'Owner', name: { en: 'Customers who stopped buying', hi: 'जिन ग्राहकों ने लेना बंद किया', bn: 'যে গ্রাহকরা কেনা বন্ধ করেছে' },
    rpc: 'ruh_ba_home', params: {}, modes: true,
    build(d, mode) {
      const T = (k) => lw(OW[k]), all = (d && d.customers) || [], asOf = d && d.last ? new Date(d.last) : new Date(), SN = { Quiet: T('quiet'), Lost: T('lost'), Active: T('active') };
      const st = all.filter((c) => c.state === 'Quiet' || c.state === 'Lost').map((c) => ({ party: c.p, city: c.city || '', agent: c.agent || '', state: SN[c.state] || c.state, last: c.last || '', days: c.last ? _days(asOf, _d(c.last)) : '', s12: +c.s12 || 0, o90: +c.o90 || 0, phone: c.phone || '', _s: c.state }))
        .sort((a, b) => b.s12 - a.s12 || b.o90 - a.o90);
      const meta = [{ k: T('quiet'), v: fmtNum(st.filter((x) => x._s === 'Quiet').length) }, { k: T('lost'), v: fmtNum(st.filter((x) => x._s === 'Lost').length) }, { k: T('active'), v: fmtNum(all.filter((c) => c.state === 'Active').length) }, { k: T('asOf'), v: d && d.last ? fmtDate(d.last) : '' }];
      if (mode !== 'detailed') {
        const g = ['Quiet', 'Lost'].map((k) => { const l = st.filter((x) => x._s === k); return { state: SN[k], parties: l.length, s12: l.reduce((a, x) => a + x.s12, 0), o90: l.reduce((a, x) => a + x.o90, 0) }; });
        return { title: lw(this.name), meta, columns: [{ key: 'state', label: T('state') }, { key: 'parties', label: T('parties'), num: true }, { key: 's12', label: T('s12'), money: true }, { key: 'o90', label: T('over90'), money: true }], rows: g, totals: sumRows(g, ['parties', 's12', 'o90']), fileBase: 'Ruh Owner - Customers who stopped buying' };
      }
      return { title: lw(this.name), meta, columns: [{ key: 'party', label: T('party'), name: true }, { key: 'city', label: T('city'), name: true }, { key: 'agent', label: T('agent'), name: true }, { key: 'state', label: T('state') }, { key: 'last', label: T('lastBill'), date: true }, { key: 'days', label: T('daysSince'), num: true }, { key: 's12', label: T('s12'), money: true }, { key: 'o90', label: T('over90'), money: true }, { key: 'phone', label: T('phone') }], rows: st, totals: sumRows(st, ['s12', 'o90']), fileBase: 'Ruh Owner - Customers who stopped buying' };
    },
  },
  {
    id: 'own-city', group: 'Owner', name: { en: 'Sales by city', hi: 'शहर के हिसाब से बिक्री', bn: 'শহর অনুযায়ী বিক্রি' },
    rpc: 'ruh_ba_home', params: {},
    build(d) {
      const T = (k) => lw(OW[k]), g = _grp((d && d.customers) || [], (c) => _tc(c.city || '—'));
      const rows = Object.entries(g).map(([city, l]) => ({ city, parties: l.length, active: l.filter((c) => c.state === 'Active').length, s12: l.reduce((a, c) => a + (+c.s12 || 0), 0), o90: l.reduce((a, c) => a + (+c.o90 || 0), 0) })).sort((a, b) => b.s12 - a.s12);
      const tot = rows.reduce((a, r) => a + r.s12, 0); rows.forEach((r) => { r.share = tot ? Math.round(1000 * r.s12 / tot) / 10 : 0; });
      return { title: lw(this.name), meta: [{ k: T('cities'), v: fmtNum(rows.length) }, { k: T('asOf'), v: d && d.last ? fmtDate(d.last) : '' }], columns: [{ key: 'city', label: T('city') }, { key: 'parties', label: T('parties'), num: true }, { key: 'active', label: T('active'), num: true }, { key: 's12', label: T('s12'), money: true }, { key: 'share', label: T('share'), pct: true }, { key: 'o90', label: T('over90'), money: true }], rows, totals: sumRows(rows, ['parties', 'active', 's12', 'o90']), fileBase: 'Ruh Owner - Sales by city' };
    },
  },
  {
    id: 'own-custyears', group: 'Owner', name: { en: 'Customer sales, year by year', hi: 'ग्राहक बिक्री, साल दर साल', bn: 'গ্রাহক বিক্রি, বছর অনুযায়ী' },
    rpc: 'ruh_cust_sales_years', params: {},
    build(d) {
      const T = (k) => lw(OW[k]), ver = !!(d && d.tally_verified), tag = ' (' + T('tally') + ')';
      const rows = ((d && d.rows) || []).map((r) => ({ party: r.p, city: r.to ? T('tallyOnly') : _tc(r.city || '—'), y2324: +r.y2324 || 0, y2425: +r.y2425 || 0, y2526: +r.y2526 || 0, y2627: +r.y2627 || 0 }));
      const meta = [{ k: T('parties'), v: fmtNum(rows.length) }, { k: T('asOf'), v: d && d.last ? fmtDate(d.last) : '' }, { k: '2023-24, 2024-25', v: T(ver ? 'tallyOk' : 'tallyNot') }, { k: T('note'), v: T('beforeGst') }];
      return { title: lw(this.name), meta, columns: [{ key: 'party', label: T('party'), name: true }, { key: 'city', label: T('city'), name: true }, { key: 'y2324', label: '2023-24' + tag, money: true }, { key: 'y2425', label: '2024-25' + tag, money: true }, { key: 'y2526', label: '2025-26', money: true }, { key: 'y2627', label: '2026-27', money: true }], rows, totals: sumRows(rows, ['y2324', 'y2425', 'y2526', 'y2627']), fileBase: 'Ruh Owner - Customer sales year by year' };
    },
  },
  {
    id: 'own-agentdues', group: 'Owner', name: { en: 'Customer dues by agent group', hi: 'एजेंट ग्रुप के हिसाब से ग्राहक बकाया', bn: 'এজেন্ট দল অনুযায়ী গ্রাহকের বাকি' },
    rpc: 'ruh_agent_balances', params: {}, modes: true,
    build(d, mode) {
      const T = (k) => lw(OW[k]), src = (d && d.rows) || [], n = (x) => +x || 0;
      const meta = [{ k: T('asOf'), v: d && d.as_on ? fmtDate(d.as_on) : '' }, { k: T('parties'), v: fmtNum(src.length) }, { k: T('agGroups'), v: fmtNum(new Set(src.map((r) => r.agent)).size) }, { k: T('note'), v: T('agSrc') }];
      const tot = {}; for (const r of src) tot[r.agent || '—'] = (tot[r.agent || '—'] || 0) + n(r.bal);
      const byAgent = (a, b) => (tot[b.agent] - tot[a.agent]) || String(a.agent).localeCompare(String(b.agent));
      if (mode === 'det') {
        const rows = src.map((r) => ({ agent: r.agent || '—', area: r.area || '—', party: r.p, bal: n(r.bal), app: !r.in_master ? T('agNoParty') : r.app_agent || T('agNot') }))
          .sort((a, b) => byAgent(a, b) || String(a.area).localeCompare(String(b.area)) || b.bal - a.bal);
        return { title: lw(this.name), mode, meta, columns: [{ key: 'agent', label: T('agGroup'), name: true }, { key: 'area', label: T('agSub'), name: true }, { key: 'party', label: T('party'), name: true },
          { key: 'bal', label: T('agBal'), money: true }, { key: 'app', label: T('agApp'), name: true }], rows, totals: sumRows(rows, ['bal']), fileBase: 'Ruh Owner - Customer dues by agent group detailed' };
      }
      const g = new Map();
      for (const r of src) { const k = r.agent + '|' + r.area; const x = g.get(k) || { agent: r.agent || '—', area: r.area || '—', parties: 0, due: 0, adv: 0, net: 0 };
        x.parties++; if (n(r.bal) > 0) x.due += n(r.bal); else x.adv += -n(r.bal); x.net += n(r.bal); g.set(k, x); }
      const rows = [...g.values()].sort((a, b) => byAgent(a, b) || b.net - a.net);
      return { title: lw(this.name), mode, meta, columns: [{ key: 'agent', label: T('agGroup'), name: true }, { key: 'area', label: T('agSub'), name: true }, { key: 'parties', label: T('parties'), num: true },
        { key: 'due', label: T('agDue'), money: true }, { key: 'adv', label: T('agAdv'), money: true }, { key: 'net', label: T('agNet'), money: true }], rows, totals: sumRows(rows, ['parties', 'due', 'adv', 'net']), fileBase: 'Ruh Owner - Customer dues by agent group' };
    },
  },
  {
    id: 'own-sell', group: 'Owner', name: { en: 'Sell-through by design', hi: 'डिज़ाइन कितना बिका', bn: 'ডিজাইন কত বিক্রি হয়েছে' },
    rpc: 'ruh_ba_home', params: {},
    build(d) {
      const T = (k) => lw(OW[k]), all = (d && d.designs) || [], named = all.filter((x) => x.d);
      const rows = named.map((x) => { const q = +x.qty || 0, s = Math.max(0, +x.stock || 0); return { design: '#' + x.d, sold: q, stock: s, pct: q + s > 0 ? Math.round(1000 * q / (q + s)) / 10 : 0, amt: +x.amt || 0 }; }).sort((a, b) => (b.stock > 0) - (a.stock > 0) || a.pct - b.pct || b.stock - a.stock);
      return { title: lw(this.name), meta: [{ k: T('designs'), v: fmtNum(rows.length) }, { k: T('withStock'), v: fmtNum(rows.filter((r) => r.stock > 0).length) }, { k: T('noDesign'), v: fmtNum(all.length - named.length) }, { k: T('asOf'), v: d && d.last ? fmtDate(d.last) : '' }], columns: [{ key: 'design', label: T('design') }, { key: 'sold', label: T('sold'), num: true }, { key: 'stock', label: T('inStock'), num: true }, { key: 'pct', label: T('soldPct'), pct: true }, { key: 'amt', label: T('billed'), money: true }], rows, totals: sumRows(rows, ['sold', 'stock', 'amt']), fileBase: 'Ruh Owner - Sell-through by design' };
    },
  },
  {
    id: 'own-karigar', group: 'Production', name: { en: 'Karigar scorecard', hi: 'कारीगर स्कोरकार्ड', bn: 'কারিগর স্কোরকার্ড' },
    rpc: 'ruh_ba_home', params: {},
    build(d) {
      const T = (k) => lw(OW[k]);
      const rows = ((d && d.karigars) || []).map((x) => ({ karigar: x.k, stage: x.stages || '', given: +x.given || 0, back: +x.back || 0, pct: +x.given ? Math.round(1000 * (+x.back || 0) / +x.given) / 10 : 0, pend: +x.pend || 0, late: +x.late || 0, worst: +x.late_days || 0, holds: +x.holds || 0, last: x.last || '' })).sort((a, b) => b.late - a.late || b.pend - a.pend);
      return { title: lw(this.name), meta: [{ k: T('karigars'), v: fmtNum(rows.length) }, { k: T('note'), v: T('mixed') }], columns: [{ key: 'karigar', label: T('karigar'), name: true }, { key: 'stage', label: T('stage'), name: true }, { key: 'given', label: T('given'), num: true }, { key: 'back', label: T('back'), num: true }, { key: 'pct', label: T('backPct'), pct: true }, { key: 'pend', label: T('pending'), num: true }, { key: 'late', label: T('lateLines'), num: true }, { key: 'worst', label: T('mostLate'), num: true }, { key: 'holds', label: T('holds'), num: true }, { key: 'last', label: T('lastEntry'), date: true }], rows, totals: sumRows(rows, ['late', 'holds']), fileBase: 'Ruh Production - Karigar scorecard' };
    },
  },
  { id: 'owner-overview', group: 'Owner', name: { en: 'Business overview', hi: 'कारोबार एक नज़र', bn: 'ব্যবসা এক নজরে' }, app: 'Business Analysis' },
  { id: 'owner-pl', group: 'Owner', name: { en: 'Profit & Loss', hi: 'लाभ-हानि', bn: 'লাভ-ক্ষতি' }, app: 'Business Analysis' },
  {
    // 28 Dec 2026 (Ankit): the job card report — every lot from start to end; Detailed shows how the goods flowed, step by step by date (nobody picks a route).
    id: 'prod-jc', group: 'Production', name: { en: 'Job card report', hi: 'जॉब कार्ड रिपोर्ट', bn: 'জব কার্ড রিপোর্ট' },
    rpc: 'ruh_prod_jc_report', params: {}, modes: true,
    build(d, mode) {
      const T = (k) => lw(JW[k]), today = new Date(), r1 = (n) => Math.round(n * 10) / 10;
      const jobs = ((d && d.jobs) || []).map((j) => {
        const daily = j.lot ? j.d + '/' + j.lot : j.no, full = j.lot ? 'JC/' + (j.fy || '') + '/' + (j.n ? j.n + '/' : '') + j.d + '/' + j.lot : j.no;
        const steps = (j.steps || []).map((x, i) => ({ ...x, i: i + 1, op: Math.max(0, r1((+x.gp || 0) - (+x.bp || 0))), om: Math.max(0, r1((+x.gm || 0) - (+x.bm || 0))) }));
        return { ...j, daily, full, steps };
      });
      const open = jobs.filter((j) => !/Completed|Closed/i.test(j.status || ''));
      const meta = [{ k: T('cards'), v: fmtNum(jobs.length) }, { k: T('running'), v: fmtNum(open.length) }, { k: T('asOf'), v: d && d.asof ? fmtDate(d.asof) : '' }];
      if (mode === 'det') {
        const rows = jobs.flatMap((j) => (j.steps.length ? j.steps : [{ i: 0, stage: T('noSlip'), k: '', first: '', last: '', due: '', gp: 0, bp: 0, op: 0, gm: 0, bm: 0, om: 0 }]).map((x) => ({
          lot: j.daily, card: j.full, step: x.i || '', stage: x.i ? _tc(x.stage) : x.stage, karigar: _tc(x.k || ''), first: x.first || '', last: x.last || '', due: x.due || '',
          gp: +x.gp || 0, bp: +x.bp || 0, op: x.op, gm: +x.gm || 0, bm: +x.bm || 0, om: x.om })));
        return { title: lw(this.name) + ' — ' + T('flow'), meta, columns: [{ key: 'lot', label: T('lot'), name: true }, { key: 'card', label: T('card'), name: true }, { key: 'step', label: T('step'), num: true }, { key: 'stage', label: T('stage'), name: true }, { key: 'karigar', label: T('karigar'), name: true },
          { key: 'first', label: T('first'), date: true }, { key: 'last', label: T('last'), date: true }, { key: 'due', label: T('due'), date: true },
          { key: 'gp', label: T('gp'), num: true }, { key: 'bp', label: T('bp'), num: true }, { key: 'op', label: T('op'), num: true }, { key: 'gm', label: T('gm'), num: true }, { key: 'bm', label: T('bm'), num: true }, { key: 'om', label: T('om'), num: true }],
          rows, totals: sumRows(rows, ['gp', 'bp', 'op', 'gm', 'bm', 'om']), fileBase: 'Ruh Production - Job card report (detailed)' };
      }
      const rows = jobs.map((j) => {
        const out = j.steps.filter((x) => x.op > 0 || x.om > 0), now = out.length ? out[out.length - 1] : null, due = now && now.due ? _d(now.due) : null;
        return { lot: j.daily, card: j.full, start: j.date || '', pcs: +j.pcs || 0, po: j.po || '', steps: j.steps.length,
          now: now ? _tc(now.stage) + ' · ' + _tc(now.k) : j.steps.length ? T('allBack') : T('noSlip'),
          op: r1(j.steps.reduce((a, x) => a + x.op, 0)), om: r1(j.steps.reduce((a, x) => a + x.om, 0)), due: now && now.due ? now.due : '',
          late: due && _days(today, due) > 0 ? _days(today, due) : 0, days: j.date ? Math.max(0, _days(today, _d(j.date))) : 0, status: j.status || '' };
      }).sort((a, b) => b.late - a.late || b.days - a.days);
      return { title: lw(this.name), meta: meta.concat([{ k: T('lateCards'), v: fmtNum(rows.filter((r) => r.late > 0).length) }]),
        columns: [{ key: 'lot', label: T('lot'), name: true }, { key: 'card', label: T('card'), name: true }, { key: 'start', label: T('start'), date: true }, { key: 'pcs', label: T('pcs'), num: true }, { key: 'po', label: 'PO', name: true },
          { key: 'now', label: T('now'), name: true }, { key: 'op', label: T('op'), num: true }, { key: 'om', label: T('om'), num: true }, { key: 'due', label: T('due'), date: true }, { key: 'late', label: T('late'), num: true }, { key: 'days', label: T('days'), num: true }, { key: 'status', label: T('status'), name: true }],
        rows, totals: sumRows(rows, ['pcs', 'op', 'om']), fileBase: 'Ruh Production - Job card report' };
    },
  },
  { id: 'prod-design', group: 'Production', name: { en: 'Design report', hi: 'डिज़ाइन रिपोर्ट', bn: 'ডিজাইন রিপোর্ট' }, app: 'Production' },
  { id: 'prod-karigar', group: 'Production', name: { en: 'Karigar report', hi: 'कारीगर रिपोर्ट', bn: 'কারিগর রিপোর্ট' }, app: 'Production' },
  { id: 'prod-fabric', group: 'Production', name: { en: 'Fabric card', hi: 'फ़ैब्रिक कार्ड', bn: 'ফ্যাব্রিক কার্ড' }, app: 'Production' },
  { id: 'sales-register', group: 'Sales', name: { en: 'Sales register', hi: 'बिक्री रजिस्टर', bn: 'বিক্রয় রেজিস্টার' }, app: 'Sales' },
  { id: 'sales-dues', group: 'Sales', name: { en: 'Collections & dues', hi: 'वसूली और बकाया', bn: 'আদায় ও বকেয়া' }, app: 'Collections' },
  { id: 'acc-ledger', group: 'Accounts', name: { en: 'Ledger & books', hi: 'बही-खाता', bn: 'খতিয়ান' }, app: 'Accounts' },
  // STAFF — settlement of a staff account (Ankit 24 Dec 2026): Summary = consolidated, Detailed = every entry.
  // Work hours show the actual login / logout AND what was counted (whole hours: in by :30 from the hour, out by :40 till the hour).
  // The Super Admin gets every active person; a staff person gets only their own (the server decides).
  {
    id: 'sa-settle', group: 'Staff', name: { en: 'Staff settlement', hi: 'स्टाफ़ का हिसाब', bn: 'স্টাফের হিসাব' },
    rpc: 'ruh_sa_settle_report', params: { p_user: null }, modes: true,
    build(d, mode) {
      const T = (k) => lw(SA[k]), M = (v) => fmtMoney(v), N = (v) => fmtNum(v);
      const t12 = (x) => { const m = /^(\d{1,2}):(\d\d)$/.exec(x || ''); if (!m) return ''; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`; };
      const span = (a, b) => (t12(a) && t12(b) ? `${t12(a)} – ${t12(b)}` : '—');
      const hm = (h) => { const mins = Math.round((Number(h) || 0) * 60); return `${N(Math.floor(mins / 60))} ${T('h')} ${String(mins % 60).padStart(2, '0')} ${T('m')}`; };
      const two = [{ key: 'k', label: T('what') }, { key: 'v', label: T('value'), right: true }];
      const blocks = [];
      ((d && d.people) || []).forEach((p) => {
        const c = p.calc || {}, r = p.rule || {}, nm = _tc(p.name || p.user), hs = p.hours || [], ok = hs.filter((x) => x.st === 'approved');
        const payOf = {}; (c.days || []).forEach((x) => { payOf[x.d] = x.p; });
        const act = ok.reduce((a, x) => a + (Number(x.a) || 0), 0), cnt = ok.reduce((a, x) => a + (Number(x.ch) || 0), 0);
        const buy = p.buy || [], adv = p.adv || [], fuel = p.fuel || [], odo = p.odo || {}, wait = p.wait || [];
        const rule = r.on && r.base_amount != null ? `${M(r.base_amount)} ${T('first')} ${N(r.base_hours)} ${T('hrs')} · ${M(r.extra_rate || 0)} ${T('after')}` : '';
        const meta = [{ k: T('period'), v: c.from ? `${fmtDate(c.from)} – ${fmtDate(c.to)}` : fmtDate(c.to) }].concat(rule ? [{ k: T('rule'), v: rule }] : []).concat([{ k: T('whole'), v: T('wholeHow') }]);
        const settle = { kind: 'table', heading: `${nm} — ${T('settle')}`, columns: two, rows: [
          { k: `${T('pay')} (${N(c.hours || 0)} ${T('counted')})`, v: M(c.pay || 0) }, { k: `${T('spent')} (${N(buy.length)})`, v: '+ ' + M(c.purchases || 0) }, { k: `${T('advTaken')} (${N(adv.length)})`, v: '− ' + M(c.advances || 0) }]
          .concat(Number(c.cut) > 0 ? [{ k: T('cut'), v: '− ' + M(c.cut) }] : []).concat(Number(c.add) > 0 ? [{ k: T('add'), v: '+ ' + M(c.add) }] : [])
          .concat([{ k: Number(c.balance) < 0 ? T('toTake') : T('toPay'), v: M(Math.abs(Number(c.balance) || 0)) }, { k: T('oldAdv'), v: M(c.loan_after || 0) }]) };
        const waitRows = wait.map((w) => ({ k: `${T('w_' + w.k) || w.k} (${N(w.n)})`, v: w.k === 'hours' ? `${N(w.ch)} ${T('counted')}` : M(w.amt) }));
        const waitB = waitRows.length ? [{ kind: 'table', heading: `${nm} — ${T('waiting')}`, columns: two, rows: waitRows }] : [];
        const fills = fuel.filter((f) => f.full && f.km != null), kpl = fills.length > 1 && Number(fills[fills.length - 1].l) > 0 ? (fills[fills.length - 1].km - fills[fills.length - 2].km) / Number(fills[fills.length - 1].l) : 0;
        const fuelAmt = fuel.reduce((a, f) => a + (Number(f.amt) || 0), 0), fuelL = fuel.reduce((a, f) => a + (Number(f.l) || 0), 0), kmRun = odo.n > 1 ? odo.km2 - odo.km1 : 0;
        if (mode !== 'det') {
          const cat = {}; buy.forEach((b) => { const k = b.cat || T('noCat'); (cat[k] = cat[k] || { cat: k, n: 0, amt: 0 }); cat[k].n++; cat[k].amt += Number(b.amt) || 0; });
          const crow = Object.values(cat).sort((a, b) => b.amt - a.amt);
          blocks.push({ kind: 'table', heading: `${nm} — ${T('work')}`, meta, columns: two, rows: [{ k: T('days'), v: N(new Set(ok.map((x) => x.d)).size) }, { k: T('actual'), v: hm(act) }, { k: T('countedH'), v: `${N(cnt)} ${T('h')}` }, { k: T('pay'), v: M(c.pay || 0) }] });
          blocks.push({ kind: 'table', heading: `${nm} — ${T('byCat')}`, columns: [{ key: 'cat', label: T('cat') }, { key: 'n', label: T('entries'), num: true }, { key: 'amt', label: T('amount'), money: true }], rows: crow, totals: sumRows(crow, ['n', 'amt']) });
          blocks.push({ kind: 'table', heading: `${nm} — ${T('advTaken')}`, columns: two, rows: [{ k: `${T('advTaken')} (${N(adv.length)})`, v: M(c.advances || 0) }] });
          if (fuel.length || kmRun) blocks.push({ kind: 'table', heading: `${nm} — ${T('car')}`, columns: two, rows: (fuel.length ? [{ k: `${T('fuel')} (${N(fuel.length)} · ${N(Math.round(fuelL * 100) / 100)} ${T('litres')})`, v: M(fuelAmt) }] : []).concat(kmRun ? [{ k: `${T('meter')} ${fmtDate(odo.d1)} – ${fmtDate(odo.d2)}`, v: `${N(kmRun)} km` }] : []).concat(kpl ? [{ k: T('mileage'), v: `${N(Math.round(kpl * 10) / 10)} ${T('kpl')}` }] : []) });
          blocks.push(settle); waitB.forEach((b) => blocks.push(b)); return;
        }
        const hrow = hs.map((x) => ({ d: x.d, io: span(x.f, x.t), a: hm(x.a), cio: span(x.cf, x.ct), ch: Number(x.ch) || 0, p: x.st === 'approved' && payOf[x.d] != null ? M(payOf[x.d]) : '', st: x.st === 'approved' ? '' : T('waiting') }));
        const seen = {}; hrow.forEach((x) => { if (x.p) { if (seen[x.d]) x.p = ''; seen[x.d] = 1; } });   // two entries on one day: the day's pay shows once
        blocks.push({ kind: 'table', heading: `${nm} — ${T('hoursT')}`, meta, columns: [{ key: 'd', label: T('date'), date: true }, { key: 'io', label: T('actIO') }, { key: 'a', label: T('actual'), right: true }, { key: 'cio', label: T('cntIO') }, { key: 'ch', label: T('countedH'), num: true }, { key: 'p', label: T('pay'), right: true }, { key: 'st', label: lw(C.status) }],
          rows: hrow, totals: { io: '', a: hm(act), ch: cnt, p: M(c.pay || 0) } });
        const brow = buy.map((b) => ({ d: b.d, cat: b.cat || T('noCat'), item: b.k === 'parking' ? [b.place, span(b.f, b.t) !== '—' ? span(b.f, b.t) : ''].filter(Boolean).join(' · ') : (b.item || ''), qty: b.qty != null ? `${N(b.qty)} ${b.unit || ''}`.trim() : '', whom: b.whom || '', amt: Number(b.amt) || 0 }));
        blocks.push({ kind: 'table', heading: `${nm} — ${T('bought')} (${N(brow.length)})`, columns: [{ key: 'd', label: T('date'), date: true }, { key: 'cat', label: T('cat') }, { key: 'item', label: lw(C.item) }, { key: 'qty', label: T('qty') }, { key: 'whom', label: T('whom'), name: true }, { key: 'amt', label: T('amount'), money: true }], rows: brow, totals: sumRows(brow, ['amt']) });
        const arow = adv.map((a) => ({ d: a.d, note: a.note || '', amt: Number(a.amt) || 0 }));
        blocks.push({ kind: 'table', heading: `${nm} — ${T('advTaken')}`, columns: [{ key: 'd', label: T('date'), date: true }, { key: 'note', label: T('note') }, { key: 'amt', label: T('amount'), money: true }], rows: arow, totals: sumRows(arow, ['amt']) });
        if (fuel.length) { const frow = fuel.map((f) => ({ d: f.d, what: [T('fuel'), f.full ? T('full') : '', f.self ? T('selfPaid') : T('ownerPaid'), f.note || ''].filter(Boolean).join(' · '), km: f.km != null ? N(f.km) : '', l: Number(f.l) || 0, rate: f.rate != null ? M(f.rate) : '', amt: Number(f.amt) || 0 }));
          blocks.push({ kind: 'table', heading: `${nm} — ${T('car')}${kmRun ? ` · ${N(kmRun)} km` : ''}${kpl ? ` · ${N(Math.round(kpl * 10) / 10)} ${T('kpl')}` : ''}`, columns: [{ key: 'd', label: T('date'), date: true }, { key: 'what', label: T('what') }, { key: 'km', label: T('meter'), right: true }, { key: 'l', label: T('litres'), num: true }, { key: 'rate', label: T('rate'), right: true }, { key: 'amt', label: T('amount'), money: true }], rows: frow, totals: sumRows(frow, ['l', 'amt']) }); }
        blocks.push(settle); waitB.forEach((b) => blocks.push(b));
      });
      return { title: lw(this.name), meta: [{ k: lw(C.count), v: fmtNum(((d && d.people) || []).length) }], blocks, fileBase: 'Ruh Staff settlement' };
    },
  },
  { id: 'staff-account', group: 'Staff', name: { en: 'Staff account', hi: 'स्टाफ़ खाता', bn: 'স্টাফ অ্যাকাউন্ট' }, app: 'Staff account' },
];

export const reportById = (id) => REPORTS.find((r) => r.id === id) || null;
export const reportsByGroup = () => { const m = {}; GROUPS.forEach((g) => { m[g] = REPORTS.filter((r) => r.group === g); }); return m; };
