// Customer App — staff side on the server (rulebook "Rulebook – Customer App" + PRE-ORDER, 30 Nov 2026 night, TEST).
// Customers do not sign in yet (Ankit). Staff: Book for a customer (shop → cart kept on the server → order; repeat designs only,
// free stock and price checked on the server) · Orders (Super Admin approves / rejects / steps back; staff pack / dispatch;
// Packed → Dispatched by itself when a parcel to that customer is in Parcels) · Customers (page: orders, account + PDF, parcels
// with Track, insights; Super Admin: View as customer, switch off / on) · Balances (Manager and up).
// Pre-order: designs in production are shown with the ready date; booking them waits for Ankit's go (setting "Pre-order Live").
// Customers' own app (openCustomerSelf) = the same parts; the server keeps each customer to their own data. Real logins OFF until Ankit says so.
// Super Admin: Logins (live now, recent), sign-ups (TEST only while closed), New TEST shop. Send PIN: Manager and up (TEST shops only while closed).
import { rpc } from '../../shared/auth.js';
import { softly, softSet } from '../../shared/soft.js';
import { save, plain } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu, stats } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtMonth, fmtTime, fmtStamp } from '../../shared/format.js';
import { toast, sure, printPaper, paperWord } from '../../shared/ui.js';
import { askBilling, billingLines } from './billing.js';
const BLW = () => ({ hi: 'बिलिंग', bn: 'বিলিং' }[lang()] || 'Billing');
const BLT = (i) => ({ en: ['Order through', 'Bill to', 'Send goods to', 'Transport'], hi: ['ऑर्डर किसके ज़रिए', 'बिल किसके नाम', 'माल कहाँ भेजें', 'ट्रांसपोर्ट'], bn: ['অর্ডার কার মাধ্যমে', 'বিল কার নামে', 'মাল কোথায় যাবে', 'ট্রান্সপোর্ট'] }[lang()] || [])[i] || ['Order through', 'Bill to', 'Send goods to', 'Transport'][i];
import { openScan } from '../../shared/scan.js';
import { xlsxBlob } from '../../shared/xlsx_write.js';
import { saveBlob, fileName } from '../../shared/share.js';
import { esc, LS } from '../../shared/core.js';
import { viewRealOf } from '../../shared/config.js';
import { pmHero, pmAv, pmThumbs, pmSteps, pmGradeBig, PW } from '../../shared/premium.js';
import { openMyPeople, myPeopleWord } from '../../shared/cust_people.js';
const viewReal = () => viewRealOf('customer');   // this side's own PRACTICE / LIVE switch (5 Dec)
import { DESIGN_CARD_CSS, designTile, fixPics, colourName, naTile, retryPic } from '../../shared/design_card.js';
// LIGHT OPEN (2 Jan 2027): four helpers that are used only after a tap (customer card, My details, statement, file reader:
// about a quarter of what this screen used to fetch) are fetched on their first use. They are also fetched quietly once the
// first screen is up, so the phone keeps them for a later open with no connection. No connection on the very first tap = a plain message.
const NONET = () => ({ hi: 'कनेक्शन नहीं। फिर से दबाएँ।', bn: 'সংযোগ নেই। আবার চাপুন।' }[lang()] || 'No connection. Tap again.');
const LATER = { card: () => import('./card.js'), det: () => import('./mydetails.js'), stmt: () => import('../../shared/statement.js'), read: () => import('../../shared/smart_read.js') };
const later = (k) => LATER[k]().catch(() => { toast(NONET(), true); return null; });
let warmed = false;
const warm = () => { if (warmed) return; warmed = true; setTimeout(() => Object.values(LATER).forEach((f) => f().catch(() => { warmed = false; })), 2500); };
export { customerSignIn } from './signin.js';   // the customer's sign-in screen (main.js opens it when customer logins are on)

const W = {
  en: { scan: 'Scan tag', scanNo: 'not found in stock', scanNoShop: 'not in the shop list', scanErr: 'Could not check. Try again.', card: 'Customer card', title: 'Customer App', book: 'Book', orders: 'Orders', custs: 'Customers', bal: 'Balances', cart: 'Cart', pick: 'Pick customer', search: 'Search',
    add: 'Add', place: 'Place order', pre: 'Pre-order', inProd: 'In production', ready: 'Ready by', preSoon: 'Pre-order opens soon', pcs: 'pcs', total: 'Total', empty: 'Cart is empty',
    Placed: 'Placed', Approved: 'Approved', Packed: 'Packed', Dispatched: 'Dispatched', Rejected: 'Rejected', approve: 'Approve', reject: 'Reject',
    pack: 'Packed', dispatch: 'Dispatched', back: 'Back', stepBack: 'Step back', hold: 'On hold', holdOff: 'Holds not live yet', bills: 'Open bills', allBills: 'Bills', rets: 'Returns',
    paid: 'Payments', due: 'To pay', days: 'days', none: 'Nothing here', change: 'Other shop', all: 'All', open: 'Open', test: 'TEST', grade: 'Grade', ins: 'My buying', top: 'Most bought', payDays: 'Pays in', onTime: 'Paid on time', retPct: 'Returns', lastOrder: 'Last order',
    acct: 'Account', parcels: 'Parcels', track: 'Track', shop: 'Shop', viewAs: 'View as customer', viewing: 'Viewing as', exit: 'Exit', off: 'Off', swOff: 'Switch off', swOn: 'Switch on',
    few: 'Few left', min: 'Minimum order', pdf: 'PDF', again: 'Order again', like: 'New designs like theirs', sizes: 'Sizes', year: 'Year', months: 'Months', custN: 'customers', over90: 'Over 90 days', oldest: 'Oldest',
    sendPin: 'Send PIN', pinIs: 'New PIN', logins: 'Logins', live: 'Live now', signups: 'Sign-ups', newShop: 'New TEST shop', shopName: 'Shop name', mobile: 'Mobile', city: 'City', saveB: 'Save',
    mins: 'min', waiting: 'Waiting', signOut: 'Sign out', recent: 'Recent', askPrice: 'Price on request', pickParcel: 'Which parcel?', noParcel: 'No parcel yet', onOrder: 'on order', notInApp: 'Not in app',
    h1: 'Tap a size to add 1 pc. Change pcs in the cart. Stock and price are checked when you place the order.' },
  hi: { scan: 'टैग स्कैन करें', scanNo: 'स्टॉक में नहीं मिला', scanNoShop: 'दुकान की लिस्ट में नहीं', scanErr: 'जाँच नहीं हुई। फिर कोशिश करें।', card: 'ग्राहक कार्ड', title: 'कस्टमर ऐप', book: 'बुक', orders: 'ऑर्डर', custs: 'ग्राहक', bal: 'बाकी', cart: 'कार्ट', pick: 'ग्राहक चुनें', search: 'खोजें',
    add: 'जोड़ें', place: 'ऑर्डर करें', pre: 'प्री-ऑर्डर', inProd: 'बन रहा है', ready: 'तैयार', preSoon: 'प्री-ऑर्डर जल्द', pcs: 'पीस', total: 'कुल', empty: 'कार्ट खाली है',
    Placed: 'दिया', Approved: 'मंज़ूर', Packed: 'पैक', Dispatched: 'भेजा', Rejected: 'मना', approve: 'मंज़ूर', reject: 'मना',
    pack: 'पैक हुआ', dispatch: 'भेज दिया', back: 'वापस', stepBack: 'एक कदम पीछे', hold: 'रुका है', holdOff: 'रोक अभी चालू नहीं', bills: 'खुले बिल', allBills: 'बिल', rets: 'रिटर्न',
    paid: 'भुगतान', due: 'देना है', days: 'दिन', none: 'कुछ नहीं', change: 'दुकान', all: 'सभी', open: 'खुले', test: 'TEST', grade: 'ग्रेड', ins: 'मेरी ख़रीद', top: 'सबसे ज़्यादा ख़रीदा', payDays: 'भुगतान में', onTime: 'समय पर भुगतान', retPct: 'रिटर्न', lastOrder: 'आख़िरी ऑर्डर',
    acct: 'खाता', parcels: 'पार्सल', track: 'ट्रैक', shop: 'दुकान', viewAs: 'ग्राहक की तरह देखें', viewing: 'देख रहे हैं', exit: 'बंद', off: 'बंद', swOff: 'बंद करें', swOn: 'चालू करें',
    few: 'कुछ ही बचे', min: 'कम से कम ऑर्डर', pdf: 'PDF', again: 'फिर से मँगाएँ', like: 'इन जैसे नए डिज़ाइन', sizes: 'साइज़', year: 'साल', months: 'महीने', custN: 'ग्राहक', over90: '90 दिन से ज़्यादा', oldest: 'सबसे पुराना',
    sendPin: 'PIN भेजें', pinIs: 'नया PIN', logins: 'लॉगिन', live: 'अभी चालू', signups: 'नए खाते', newShop: 'नई TEST दुकान', shopName: 'दुकान का नाम', mobile: 'मोबाइल', city: 'शहर', saveB: 'सेव',
    mins: 'मिनट', waiting: 'बाकी', signOut: 'बाहर निकलें', recent: 'हाल के', askPrice: 'दाम पूछें', pickParcel: 'कौन सा पार्सल?', noParcel: 'पार्सल अभी नहीं', onOrder: 'ऑर्डर पर', notInApp: 'ऐप में नहीं',
    h1: 'साइज़ छुएँ = 1 पीस। पीस कार्ट में बदलें। ऑर्डर पर स्टॉक और दाम जाँचे जाते हैं।' },
  bn: { scan: 'ট্যাগ স্ক্যান করুন', scanNo: 'স্টকে পাওয়া যায়নি', scanNoShop: 'দোকানের তালিকায় নেই', scanErr: 'দেখা গেল না। আবার চেষ্টা করুন।', card: 'কাস্টমার কার্ড', title: 'কাস্টমার অ্যাপ', book: 'বুক', orders: 'অর্ডার', custs: 'গ্রাহক', bal: 'বাকি', cart: 'কার্ট', pick: 'গ্রাহক বাছুন', search: 'খুঁজুন',
    add: 'যোগ', place: 'অর্ডার দিন', pre: 'প্রি-অর্ডার', inProd: 'তৈরি হচ্ছে', ready: 'তৈরি', preSoon: 'প্রি-অর্ডার শীঘ্রই', pcs: 'পিস', total: 'মোট', empty: 'কার্ট খালি',
    Placed: 'দেওয়া', Approved: 'মঞ্জুর', Packed: 'প্যাক', Dispatched: 'পাঠানো', Rejected: 'না', approve: 'মঞ্জুর', reject: 'না',
    pack: 'প্যাক হয়েছে', dispatch: 'পাঠানো হয়েছে', back: 'ফিরে যান', stepBack: 'এক ধাপ পিছনে', hold: 'আটকে', holdOff: 'আটকানো এখনও চালু নয়', bills: 'খোলা বিল', allBills: 'বিল', rets: 'রিটার্ন',
    paid: 'পেমেন্ট', due: 'দিতে হবে', days: 'দিন', none: 'কিছু নেই', change: 'দোকান', all: 'সব', open: 'খোলা', test: 'TEST', grade: 'গ্রেড', ins: 'আমার কেনা', top: 'সবচেয়ে বেশি কেনা', payDays: 'পেমেন্টে', onTime: 'সময়ে পেমেন্ট', retPct: 'রিটার্ন', lastOrder: 'শেষ অর্ডার',
    acct: 'হিসাব', parcels: 'পার্সেল', track: 'ট্র্যাক', shop: 'দোকান', viewAs: 'গ্রাহকের মতো দেখুন', viewing: 'দেখছেন', exit: 'বন্ধ', off: 'বন্ধ', swOff: 'বন্ধ করুন', swOn: 'চালু করুন',
    few: 'অল্প বাকি', min: 'ন্যূনতম অর্ডার', pdf: 'PDF', again: 'আবার অর্ডার', like: 'এদের মতো নতুন ডিজাইন', sizes: 'সাইজ', year: 'বছর', months: 'মাস', custN: 'গ্রাহক', over90: '৯০ দিনের বেশি', oldest: 'সবচেয়ে পুরনো',
    sendPin: 'PIN পাঠান', pinIs: 'নতুন PIN', logins: 'লগইন', live: 'এখন চালু', signups: 'নতুন খাতা', newShop: 'নতুন TEST দোকান', shopName: 'দোকানের নাম', mobile: 'মোবাইল', city: 'শহর', saveB: 'সেভ',
    mins: 'মিনিট', waiting: 'বাকি', signOut: 'বেরিয়ে যান', recent: 'সাম্প্রতিক', askPrice: 'দাম জানতে চান', pickParcel: 'কোন পার্সেল?', noParcel: 'পার্সেল এখনও নেই', onOrder: 'অর্ডারে', notInApp: 'অ্যাপে নেই',
    h1: 'সাইজ ছুঁলে 1 পিস। পিস কার্টে বদলান। অর্ডারে স্টক ও দাম দেখা হয়।' },
};
const W2 = {
  en: { cancel: 'Cancel', Cancelled: 'Cancelled', chPin: 'Change PIN', oldPin: 'Current PIN', newPin: 'New PIN (4 numbers)', growth: 'This year vs last', avgM: 'Each month (average)',
    buy: 'Bought', unpaid: 'Unpaid', counter: 'Counter sales', upload: 'Upload counter sales', upHelp: 'Excel or CSV with SKU (or design), pcs and date', returned: 'Most returned',
    asks: 'Requests', ask: 'Ask Super Admin', 'Status back': 'Step back', 'Switch off': 'Switch off', Other: 'Other', why: 'Why?', Pending: 'Waiting', Withdrawn: 'Withdrawn', withdraw: 'Withdraw',
    photoSoon: 'Photo coming', kept: 'Kept', sold: 'Sold', withYou: 'With you', toShop: 'Go to shop', size: 'Size', unpaidOld: 'oldest', perMonth: 'a month', noRows: 'No rows found', note: 'Note', addCart: 'Add to cart', toPay: 'Amount to pay', openBills: 'open bills', oldestD: 'oldest {n} days', booksTo: 'Books up to', ageing: 'How old is the amount', d30: '0–30 days', d60: '31–60 days', d90: '61–90 days', d90p: 'Over 90 days', glance: 'This year at a glance', opening: 'Opening', billsW: 'Bills', returnsW: 'Returns', paymentsW: 'Payments', closingW: 'Closing', buying12: 'Buying, last 12 months', avgBuy: 'Avg monthly buying', daysPay: 'Avg days to pay', onTimeN: 'Paid within {n} days', lastFyW: 'Last year', sameDays: 'Same days last year', noBooks: 'No account in the books yet', pickSize: 'Tap a size', qty: 'Pcs', prev: 'Previous', next: 'Next', close: 'Close', 'Parcel no. coming': 'Parcel no. coming', ord: 'Order', toApprove: 'To approve', toPack: 'To pack', toDispatch: 'To dispatch', closed: 'Closed', sortNew: 'Newest', sortOld: 'Oldest', sortBig: 'Most pcs', sortAz: 'A–Z', sortLow: 'Price low', sortHigh: 'Price high', sortDno: 'Design no.', sortLogin: 'Last sign-in', designs: 'designs', inCart: 'in cart', soldOut: 'Sold out', onlyLeft: 'Only {n} left', noteUs: 'Note for us (optional)', sent: 'Order sent', confirmSoon: 'We will confirm it soon.', history: 'History', orderPdf: 'Order PDF', bookedBy: 'Booked by', withAccess: 'With access', noMob: 'No mobile', swOffd: 'Switched off', lastIn: 'Last sign-in', never: 'Never signed in', inCartN: 'pcs in cart', locked: 'Locked', copyMsg: 'Copy message', wa: 'Send on WhatsApp', copied: 'Copied', late: 'Late', expected: 'Expected', asOn: 'As on', dueOn: 'Due', statement: 'Statement', Bill: 'Bill', Return: 'Return', Payment: 'Payment', TDS: 'TDS', settings: 'Settings', checks: 'Checks', showPrices: 'Show prices', minOrder: 'Smallest order (₹)', fewAt: 'Few left at', autoDisp: 'Dispatch by itself from Parcels', shopNote: 'Shop note', colourNames: 'Colour names (GN = Green, one a line)', allClear: 'All checks passed', wait2: 'Orders waiting for approval more than 2 days', stuck5: 'Approved orders not dispatched after 5 days', nomob: 'Customers without a mobile', req7: 'Requests waiting more than 7 days', oldledger: 'Debtors list in Business Analysis is old' },
  hi: { cancel: 'रद्द करें', Cancelled: 'रद्द', chPin: 'PIN बदलें', oldPin: 'अभी का PIN', newPin: 'नया PIN (4 अंक)', growth: 'इस साल बनाम पिछला', avgM: 'हर महीने (औसत)',
    buy: 'ख़रीदा', unpaid: 'बाकी', counter: 'काउंटर बिक्री', upload: 'काउंटर बिक्री डालें', upHelp: 'Excel या CSV: SKU (या डिज़ाइन), पीस, तारीख', returned: 'सबसे ज़्यादा लौटे',
    asks: 'माँग', ask: 'सुपर एडमिन से माँगें', 'Status back': 'एक कदम पीछे', 'Switch off': 'बंद करें', Other: 'और कुछ', why: 'क्यों?', Pending: 'बाकी', Withdrawn: 'वापस लिया', withdraw: 'वापस लें',
    photoSoon: 'फ़ोटो जल्द', kept: 'रखे', sold: 'बिके', withYou: 'आपके पास', toShop: 'दुकान पर जाएँ', size: 'साइज़', unpaidOld: 'सबसे पुराना', perMonth: 'हर महीने', noRows: 'कोई लाइन नहीं', note: 'सूचना', addCart: 'कार्ट में डालें', toPay: 'देना बाकी', openBills: 'खुले बिल', oldestD: 'सबसे पुराना {n} दिन', booksTo: 'खाता तक', ageing: 'बाकी कितना पुराना', d30: '0–30 दिन', d60: '31–60 दिन', d90: '61–90 दिन', d90p: '90 दिन से ज़्यादा', glance: 'इस साल एक नज़र में', opening: 'शुरुआत', billsW: 'बिल', returnsW: 'रिटर्न', paymentsW: 'भुगतान', closingW: 'अंत', buying12: 'ख़रीद, पिछले 12 महीने', avgBuy: 'औसत महीने की ख़रीद', daysPay: 'भुगतान में औसत दिन', onTimeN: '{n} दिन में भुगतान', lastFyW: 'पिछला साल', sameDays: 'पिछले साल इन्हीं दिनों', noBooks: 'खाते में अभी नहीं', pickSize: 'साइज़ चुनें', qty: 'पीस', prev: 'पिछला', next: 'अगला', close: 'बंद करें', 'Parcel no. coming': 'पार्सल नंबर आ रहा है', ord: 'ऑर्डर', toApprove: 'मंज़ूरी बाकी', toPack: 'पैक बाकी', toDispatch: 'भेजना बाकी', closed: 'बंद', sortNew: 'नए', sortOld: 'पुराने', sortBig: 'ज़्यादा पीस', sortAz: 'A–Z', sortLow: 'कम दाम', sortHigh: 'ज़्यादा दाम', sortDno: 'डिज़ाइन नं.', sortLogin: 'आख़िरी साइन इन', designs: 'डिज़ाइन', inCart: 'कार्ट में', soldOut: 'ख़त्म', onlyLeft: 'सिर्फ़ {n} बचे', noteUs: 'हमारे लिए नोट (ज़रूरी नहीं)', sent: 'ऑर्डर भेजा', confirmSoon: 'हम जल्द पक्का करेंगे।', history: 'इतिहास', orderPdf: 'ऑर्डर PDF', bookedBy: 'बुक किया', withAccess: 'चालू', noMob: 'मोबाइल नहीं', swOffd: 'बंद', lastIn: 'आख़िरी साइन इन', never: 'कभी साइन इन नहीं', inCartN: 'पीस कार्ट में', locked: 'लॉक', copyMsg: 'मैसेज कॉपी', wa: 'WhatsApp पर भेजें', copied: 'कॉपी हुआ', late: 'देर', expected: 'पहुँचेगा', asOn: 'तारीख़', dueOn: 'देय', statement: 'स्टेटमेंट', Bill: 'बिल', Return: 'रिटर्न', Payment: 'भुगतान', TDS: 'TDS', settings: 'सेटिंग', checks: 'जाँच', showPrices: 'दाम दिखाएँ', minOrder: 'सबसे छोटा ऑर्डर (₹)', fewAt: 'कुछ ही बचे जब', autoDisp: 'पार्सल से अपने आप भेजा', shopNote: 'दुकान की सूचना', colourNames: 'रंग के नाम (GN = Green, एक लाइन में एक)', allClear: 'सब ठीक', wait2: '2 दिन से ज़्यादा मंज़ूरी बाकी', stuck5: '5 दिन से मंज़ूर पर भेजा नहीं', nomob: 'बिना मोबाइल ग्राहक', req7: '7 दिन से बाकी माँग', oldledger: 'बिज़नेस एनालिसिस में बकाया सूची पुरानी' },
  bn: { cancel: 'বাতিল করুন', Cancelled: 'বাতিল', chPin: 'PIN বদলান', oldPin: 'এখনকার PIN', newPin: 'নতুন PIN (৪ সংখ্যা)', growth: 'এই বছর বনাম গত বছর', avgM: 'প্রতি মাসে (গড়)',
    buy: 'কেনা', unpaid: 'বাকি', counter: 'কাউন্টার বিক্রি', upload: 'কাউন্টার বিক্রি দিন', upHelp: 'Excel বা CSV: SKU (বা ডিজাইন), পিস, তারিখ', returned: 'সবচেয়ে বেশি ফেরত',
    asks: 'অনুরোধ', ask: 'সুপার অ্যাডমিনকে বলুন', 'Status back': 'এক ধাপ পিছনে', 'Switch off': 'বন্ধ করুন', Other: 'অন্য কিছু', why: 'কেন?', Pending: 'অপেক্ষায়', Withdrawn: 'ফেরত নেওয়া', withdraw: 'ফেরত নিন',
    photoSoon: 'ছবি আসছে', kept: 'রাখা', sold: 'বিক্রি', withYou: 'আপনার কাছে', toShop: 'দোকানে যান', size: 'সাইজ', unpaidOld: 'সবচেয়ে পুরনো', perMonth: 'প্রতি মাসে', noRows: 'কোনো লাইন নেই', note: 'নোটিশ', addCart: 'কার্টে দিন', toPay: 'দেওয়া বাকি', openBills: 'খোলা বিল', oldestD: 'সবচেয়ে পুরনো {n} দিন', booksTo: 'খাতা পর্যন্ত', ageing: 'বাকি কত পুরনো', d30: '0–30 দিন', d60: '31–60 দিন', d90: '61–90 দিন', d90p: '90 দিনের বেশি', glance: 'এই বছর এক নজরে', opening: 'শুরু', billsW: 'বিল', returnsW: 'রিটার্ন', paymentsW: 'পেমেন্ট', closingW: 'শেষ', buying12: 'কেনা, গত 12 মাস', avgBuy: 'গড় মাসিক কেনা', daysPay: 'পেমেন্টে গড় দিন', onTimeN: '{n} দিনে পেমেন্ট', lastFyW: 'গত বছর', sameDays: 'গত বছর এই দিনগুলো', noBooks: 'খাতায় এখনও নেই', pickSize: 'সাইজ বাছুন', qty: 'পিস', prev: 'আগের', next: 'পরের', close: 'বন্ধ করুন', 'Parcel no. coming': 'পার্সেল নম্বর আসছে', ord: 'অর্ডার', toApprove: 'মঞ্জুরি বাকি', toPack: 'প্যাক বাকি', toDispatch: 'পাঠানো বাকি', closed: 'বন্ধ', sortNew: 'নতুন', sortOld: 'পুরনো', sortBig: 'বেশি পিস', sortAz: 'A–Z', sortLow: 'কম দাম', sortHigh: 'বেশি দাম', sortDno: 'ডিজাইন নং', sortLogin: 'শেষ সাইন ইন', designs: 'ডিজাইন', inCart: 'কার্টে', soldOut: 'শেষ', onlyLeft: 'মাত্র {n} বাকি', noteUs: 'আমাদের জন্য নোট (দরকার নেই)', sent: 'অর্ডার পাঠানো হয়েছে', confirmSoon: 'আমরা শীঘ্রই নিশ্চিত করব।', history: 'ইতিহাস', orderPdf: 'অর্ডার PDF', bookedBy: 'বুক করেছেন', withAccess: 'চালু', noMob: 'মোবাইল নেই', swOffd: 'বন্ধ', lastIn: 'শেষ সাইন ইন', never: 'কখনও সাইন ইন হয়নি', inCartN: 'পিস কার্টে', locked: 'লক', copyMsg: 'মেসেজ কপি', wa: 'WhatsApp-এ পাঠান', copied: 'কপি হয়েছে', late: 'দেরি', expected: 'পৌঁছবে', asOn: 'তারিখ', dueOn: 'দেয়', statement: 'স্টেটমেন্ট', Bill: 'বিল', Return: 'রিটার্ন', Payment: 'পেমেন্ট', TDS: 'TDS', settings: 'সেটিং', checks: 'চেক', showPrices: 'দাম দেখান', minOrder: 'সবচেয়ে ছোট অর্ডার (₹)', fewAt: 'অল্প বাকি যখন', autoDisp: 'পার্সেল থেকে নিজে পাঠানো', shopNote: 'দোকানের নোটিশ', colourNames: 'রঙের নাম (GN = Green, এক লাইনে একটা)', allClear: 'সব ঠিক', wait2: '২ দিনের বেশি মঞ্জুরি বাকি', stuck5: '৫ দিন মঞ্জুর, পাঠানো হয়নি', nomob: 'মোবাইল ছাড়া গ্রাহক', req7: '৭ দিনের বেশি অনুরোধ বাকি', oldledger: 'বিজনেস অ্যানালিসিসে বকেয়া তালিকা পুরনো' },
};
Object.keys(W2).forEach((k) => Object.assign(W[k], W2[k]));
// 6 Dec 2026: any file (Excel, CSV, PDF) is read by the app itself; how fast the goods sell (sent → received → rack → sold)
const W3 = {
  en: { upload: 'Upload any sales or goods file', upHelp: 'Excel, CSV or PDF from your billing software, as it is.', reading: 'Reading the file…',
    needPhoto: 'Photos and scans cannot be read yet. Give Excel, CSV or PDF.', needXls: 'Old Excel (.xls) cannot be read. Save as .xlsx or CSV.',
    fGoodsIn: 'Goods received', fRows: 'rows', fNoDate: 'no date in file — today is used', fTimes: 'with time', fFound: 'We found', cancelW: 'Cancel', fSaved: 'Saved', fLeft: '{n} rows left out (not a Ruh design, or no pcs)',
    fXl: 'Download in Ruh format', spTitle: 'How fast it sells', spDays: 'Bill to sale', sp30: 'Sold within 30 days', spTransit: 'Bill to received', spShelf: 'Received to rack', spRack: 'Rack to sale',
    spFast: 'Sells fastest', spSlow: 'Sitting longest', spBestDay: 'Best day', spBestHour: 'Best time', spDaysN: '{n} days', spFiles: 'Files given' },
  hi: { upload: 'बिक्री या माल की कोई भी फ़ाइल डालें', upHelp: 'Excel, CSV या PDF — जैसी आपके बिलिंग सॉफ़्टवेयर से निकले। डिज़ाइन, पीस, तारीख और समय हम ख़ुद ढूँढ लेंगे।', reading: 'फ़ाइल पढ़ रहे हैं…',
    needPhoto: 'फ़ोटो या स्कैन किया काग़ज़ अभी नहीं पढ़ा जा सकता। Excel, CSV या सॉफ़्टवेयर का PDF दें।', needXls: 'यह पुरानी Excel (.xls) अभी नहीं पढ़ी जा सकती। खोलकर .xlsx या CSV में सेव करें।',
    fGoodsIn: 'माल मिला', fRows: 'लाइन', fNoDate: 'फ़ाइल में तारीख नहीं — आज की लगेगी', fTimes: 'समय के साथ', fFound: 'हमें मिला', cancelW: 'रद्द', fSaved: 'सेव हुआ', fLeft: '{n} लाइन छोड़ी (Ruh डिज़ाइन नहीं, या पीस नहीं)',
    fXl: 'Ruh फ़ॉर्मेट में डाउनलोड', spTitle: 'कितनी जल्दी बिकता है', spDays: 'बिल से बिक्री', sp30: '30 दिन में बिका', spTransit: 'बिल से माल मिलने तक', spShelf: 'मिलने से रैक तक', spRack: 'रैक से बिक्री',
    spFast: 'सबसे जल्दी बिकते', spSlow: 'सबसे देर से पड़े', spBestDay: 'सबसे अच्छा दिन', spBestHour: 'सबसे अच्छा समय', spDaysN: '{n} दिन', spFiles: 'दी गई फ़ाइलें' },
  bn: { upload: 'বিক্রি বা মালের যেকোনো ফাইল দিন', upHelp: 'Excel, CSV বা PDF — আপনার বিলিং সফটওয়্যার যেমন দেয়। ডিজাইন, পিস, তারিখ ও সময় আমরাই খুঁজে নেব।', reading: 'ফাইল পড়া হচ্ছে…',
    needPhoto: 'ছবি বা স্ক্যান করা কাগজ এখনও পড়া যায় না। Excel, CSV বা সফটওয়্যারের PDF দিন।', needXls: 'এই পুরনো Excel (.xls) এখনও পড়া যায় না। খুলে .xlsx বা CSV হিসেবে সেভ করুন।',
    fGoodsIn: 'মাল পাওয়া', fRows: 'লাইন', fNoDate: 'ফাইলে তারিখ নেই — আজকের ধরা হবে', fTimes: 'সময় সহ', fFound: 'আমরা পেয়েছি', cancelW: 'বাতিল', fSaved: 'সেভ হয়েছে', fLeft: '{n} লাইন বাদ (Ruh ডিজাইন নয়, বা পিস নেই)',
    fXl: 'Ruh ফরম্যাটে ডাউনলোড', spTitle: 'কত তাড়াতাড়ি বিক্রি হয়', spDays: 'বিল থেকে বিক্রি', sp30: '৩০ দিনে বিক্রি', spTransit: 'বিল থেকে মাল পাওয়া', spShelf: 'পাওয়া থেকে তাক', spRack: 'তাক থেকে বিক্রি',
    spFast: 'সবচেয়ে তাড়াতাড়ি বিক্রি', spSlow: 'সবচেয়ে বেশি দিন পড়ে', spBestDay: 'সেরা দিন', spBestHour: 'সেরা সময়', spDaysN: '{n} দিন', spFiles: 'দেওয়া ফাইল' },
};
Object.keys(W3).forEach((k) => Object.assign(W[k], W3[k]));
const DOWN = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], hi: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'], bn: ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি'] };
W.en.custN = 'Customers';
const L = pick(W);
// look (Ruh Look Spec): photo on top, chips under it, one chip row per colour, stepper in the cart, skeletons while loading
const CSS = DESIGN_CARD_CSS + `
.cu-ins{display:grid;gap:18px}.cu-ins h3{font-size:17px;font-weight:600;margin:0 0 10px}
[data-clist]{display:grid;gap:8px}
.cu-back{justify-self:start;min-height:36px;padding:0 10px 0 4px;font-size:14px}
.cu-pvp:has(.pl-ph.none){background:var(--ivory,var(--ivory))}.cu-pvp .pl-ph.none{background-size:72px;opacity:.55}.cu-pvp .pl-ph.na{opacity:1;width:100%;height:32vh;aspect-ratio:auto}.cu-pvp .pl-ph.na b{font-size:22px}
.cu-pvb{padding-bottom:4px}
.cu-hero.soft{background:var(--card,var(--card));color:var(--ink,var(--ink));box-shadow:inset 0 0 0 1px var(--line,var(--sand))}.cu-hero.soft .v{color:var(--green);font-size:20px!important}
.cu-o2{display:block;margin-top:2px}
.cu-steps{display:flex;gap:4px;margin:6px 0 2px}.cu-steps i{flex:1;height:4px;border-radius:9px;background:var(--line,var(--sand))}.cu-steps i.d{background:var(--maroon,var(--maroon))}
.cu-strip{display:flex;gap:6px;flex-wrap:wrap}.cu-strip button{min-height:36px;padding:0 12px;font-size:13px;background:var(--gold-soft,var(--gold-tint));border-radius:999px}.cu-strip button.on{background:var(--maroon,var(--maroon));color:var(--on-brand)}.cu-strip button small{margin-left:6px;font-weight:700}
.cu-foot{position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));z-index:3;display:flex;align-items:center;gap:12px;background:var(--card,var(--card));border:1px solid var(--line,var(--sand));border-radius:16px;padding:10px 12px;box-shadow:0 6px 18px rgba(34,27,24,.08)}.cu-foot .t{flex:1;display:grid;font-weight:600}.cu-foot .t small{font-weight:400;color:var(--mute);font-size:12px}.cu-foot .btn-main{flex:none;min-height:48px;padding:0 26px}
@media (min-width:900px){.cu-foot{bottom:12px}}
.cu-kv{display:grid;gap:0;margin:6px 0}.cu-kv div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line,var(--sand));font-size:13px}.cu-kv div:first-child{border-top:0}.cu-kv b{font-weight:600}.cu-kv span{color:var(--mute);text-align:right}
.cu-hero{background:var(--maroon,var(--maroon));color:var(--on-brand);border-radius:18px;padding:22px 20px;display:grid;gap:6px}.cu-hero .k{font-size:13px;opacity:.8}.cu-hero .v{font-size:34px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.1}.cu-hero .s{font-size:13px;opacity:.85}
.cu-agebar{display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--line)}.cu-agebar i{display:block;height:100%}
.cu-age{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}.cu-age div{background:var(--ivory);border-radius:12px;padding:10px;display:grid;gap:2px;font-size:12px;color:var(--mute)}.cu-age b{font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums}.cu-age span{display:flex;align-items:center;gap:6px}.cu-age em{width:8px;height:8px;border-radius:50%;display:inline-block;font-style:normal}
@media(max-width:600px){.cu-age{grid-template-columns:repeat(2,minmax(0,1fr))}}
.cu-glance{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;align-items:end}.cu-glance div{display:grid;gap:2px;font-size:12px;color:var(--mute);min-width:0}.cu-glance b{font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cu-glance .op{font-size:12px;color:var(--mute)}
@media(max-width:600px){.cu-glance{grid-template-columns:1fr}.cu-glance div{grid-template-columns:1fr auto;align-items:baseline}.cu-glance div:last-child{border-top:1px solid var(--line);padding-top:6px}}
.cu-bars{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;align-items:end;height:150px}.cu-bars div{display:grid;align-content:end;justify-items:center;gap:4px;height:100%;min-width:0}
.cu-bars i{display:block;width:100%;max-width:28px;border-radius:6px 6px 2px 2px;background:var(--maroon,var(--maroon));min-height:2px}.cu-bars i.z{background:var(--line)}.cu-bars small{font-size:10px;color:var(--mute)}
.cu-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.cu-kpi div{background:var(--card,var(--card));box-shadow:var(--shadow);border-radius:14px;padding:14px;display:grid;gap:4px}.cu-kpi span{font-size:12px;color:var(--mute)}.cu-kpi b{font-size:20px;font-variant-numeric:tabular-nums}
@media(max-width:600px){.cu-kpi{grid-template-columns:repeat(2,minmax(0,1fr))}}
.cu-pv{align-items:center;z-index:80}.cu-pvb{position:relative;background:var(--card,var(--card));border-radius:14px;width:min(560px,100%);max-height:94vh;overflow:auto;display:grid}
.cu-pvp{position:relative;background:#111;display:grid;place-items:center;min-height:200px;touch-action:pan-y}.cu-pvp img{width:100%;max-height:56vh;object-fit:contain;display:block}.cu-pvp .pl-ph{width:auto;height:36vh;aspect-ratio:3/4}@media(max-width:600px){.cu-pvp img{max-height:44vh}.cu-pvp{min-height:160px}.cu-pvp .pl-ph{height:30vh}}
.cu-nav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.9);font-size:26px;line-height:1;padding:0;z-index:2}
.cu-nav.l{left:8px}.cu-nav.r{right:8px}.cu-x{position:absolute;top:8px;right:8px;z-index:3;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.9);padding:0;font-size:18px}
.cu-pvi{padding:12px 14px 16px;display:grid;gap:10px}.cu-add{display:grid;grid-template-columns:1fr 84px;gap:8px;align-items:center}.cu-add .btn-main{grid-column:1/-1}.cu-add input{text-align:center;font-size:18px}
.cu-ds{display:grid;gap:12px;max-width:560px;margin:auto;max-height:90vh;overflow:auto}.cu-dh{display:flex;gap:12px;align-items:flex-start}.cu-dh img{width:96px;aspect-ratio:3/4;object-fit:cover;border-radius:8px;cursor:zoom-in}
.cu-sg{display:grid;gap:6px}.cu-sgr{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.cu-sgc{display:grid;gap:2px;padding:6px;border-radius:12px;box-shadow:inset 0 0 0 1px var(--sand);font-size:13px;font-weight:500;text-align:center}.cu-sgc small{font-size:11px;color:var(--mute);font-weight:400}.cu-s .pre{color:var(--amber);font-weight:500}.pk-card{display:grid;gap:0;max-height:94vh;overflow-y:auto;padding:0!important}.pk-in{padding:18px 20px 6px}.pk-th{width:76px;height:98px;object-fit:cover;border-radius:14px}.pk-dn{font-size:26px;font-weight:600;line-height:1.1}.pk-pr{font-weight:600;color:var(--maroon)}
.pk-cols,.pk-sets,.pk-mem{display:flex;gap:8px;flex-wrap:wrap}.pk-cols{margin-top:14px}.pk-col{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;background:var(--card);color:var(--mute);box-shadow:inset 0 0 0 1px var(--sand);font-weight:500}
.pk-col.on{color:var(--ink);font-weight:600;box-shadow:inset 0 0 0 1.5px var(--maroon)}.pk-col i{width:12px;height:12px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}.pk-col em,.pk-m em{font-style:normal;font-size:12px;border-radius:999px;padding:1px 8px;font-weight:600;background:var(--maroon);color:var(--on-brand)}
.pk-lbl{font-size:12px;color:var(--mute);font-weight:600;margin:18px 0 8px}.pk-set{min-height:40px;padding:0 14px;border-radius:12px;background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px var(--sand);font-size:13px;font-weight:500}.pk-set.on{background:var(--maroon);color:var(--on-brand);box-shadow:none}.pk-set small{opacity:.8;margin-left:6px}
.pk-m{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;background:var(--card);color:var(--mute);box-shadow:inset 0 0 0 1px var(--sand);font-size:13px;font-weight:500}.pk-m.on{background:var(--maroon);color:var(--on-brand);box-shadow:none;font-weight:600}.pk-m.on em{background:rgba(255,255,255,.22)}
.pk-sz{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-top:1px solid var(--sand)}.pk-sz b{font-size:17px;font-weight:600}.pk-sz span{display:block;font-size:12.5px;margin-top:1px}.pk-sz .k{color:var(--mute)}.pk-sz .p,.pk-bar .p{color:var(--amber);font-weight:500}.pk-sz.hit b{color:var(--maroon)}
.pk-stp{display:inline-flex;align-items:center;background:var(--card);border-radius:999px;box-shadow:inset 0 0 0 1px var(--sand);height:44px;flex:none}.pk-stp button{width:44px;min-width:0;height:44px;min-height:0;padding:0;border-radius:50%;background:transparent;box-shadow:none;font-size:20px;color:var(--maroon)}.pk-stp button:disabled{color:var(--edge)}
.pk-stp input{width:44px;min-height:0;height:40px;padding:0;border:0;box-shadow:none;background:transparent;text-align:center;font-size:16px;font-weight:600;-moz-appearance:textfield}.pk-stp input::-webkit-outer-spin-button,.pk-stp input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}.pk-stp.z input{font-weight:400}
.pk-bar{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;background:var(--card);box-shadow:0 -1px 0 var(--sand)}.pk-bar b{font-size:16px}.pk-bar .k{color:var(--mute)}.pk-bar span{display:block;font-size:12.5px}.pk-bar .btn-main{flex:none;width:auto;padding:0 24px}.pk-x{margin:0 20px 14px;background:transparent;box-shadow:none;color:var(--mute)}
.ol{display:grid;gap:8px;padding:12px;border-radius:14px;background:var(--gold-soft)}.ol-sz{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.ol-sz label{display:grid;gap:2px;font-size:11px;color:var(--mute);text-align:center}.ol-sz input{min-height:40px;padding:0;text-align:center;width:100%}.ol-add{justify-self:start;color:var(--maroon)}.ol-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ol-mb{border:1.5px solid var(--sand);background:var(--card);border-radius:12px;padding:10px;text-align:center;line-height:1.25}.ol-mb b{display:block;font-size:14px;color:var(--ink)}.ol-mb span{display:block;font-size:11px;color:var(--mute);margin-top:2px}.ol-mb.on{border-color:var(--maroon);background:var(--maroon)}.ol-mb.on b,.ol-mb.on span{color:var(--on-brand)}.ol-big{flex:1;min-width:0;min-height:52px;font-size:24px;font-weight:600;text-align:center;border:1.5px solid var(--gold);border-radius:12px;color:var(--maroon)}.ol-tot{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:var(--card);border-radius:10px}.ol-tot b{font-size:18px;color:var(--maroon)}.lc-2 .pre,.cu-line .pre,.card .pre{color:var(--amber);font-weight:500}.cu-more{display:block;width:100%;margin:12px 0 4px;min-height:48px;border-radius:999px;background:var(--card);color:var(--maroon);box-shadow:inset 0 0 0 1px var(--sand);font-weight:600}.cu-line{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)}.cu-sgs{display:grid;grid-template-columns:32px minmax(0,1fr) 32px;gap:2px;align-items:center}.cu-sgs button{min-width:0;min-height:40px;padding:0;font-size:18px}.cu-sgc input{min-height:40px;text-align:center;padding:0 2px;width:100%}.cu-sgc.hit{box-shadow:inset 0 0 0 2px var(--maroon);background:var(--gold-soft)}.cu-mx{overflow-x:auto}.cu-mx table{border-collapse:collapse;width:100%}.cu-mx th{font-size:12px;color:var(--mute);font-weight:500;padding:4px;text-align:left;white-space:nowrap}.cu-mx td{padding:3px}.cu-mx .chip{min-width:44px;min-height:40px;justify-content:center;font-variant-numeric:tabular-nums}
.cu-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}
.cu-d{background:var(--card,var(--card));border-radius:var(--r,14px);box-shadow:var(--shadow);overflow:hidden;display:grid;align-content:start}
.cu-ph{width:100%;aspect-ratio:4/5;object-fit:cover;object-position:top;display:block;background:var(--ivory);cursor:zoom-in}
.cu-ph.none{display:grid;place-items:center;align-content:center;gap:6px;color:var(--mute);font-size:12px;cursor:default;background:var(--ivory)}.cu-ph.none img{width:44px;height:auto;opacity:.35}
.cu-c .chips,.cu-in .chips{flex-wrap:wrap;overflow:visible;-webkit-mask-image:none;mask-image:none}.cu-c .chip{min-height:36px;padding:4px 10px;font-size:13px}.cu-in{min-width:0}
input.cu-q,#oq,#cq{text-align:left!important;direction:ltr;padding-left:38px!important;background:var(--card,var(--card)) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' fill='none' stroke='%238C837B' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='8' cy='8' r='6'/%3E%3Cpath d='m17 17-4.5-4.5'/%3E%3C/svg%3E") no-repeat 12px center!important}
.cu-as{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;background:var(--gold-soft);border-radius:10px;font-size:14px}.cu-as button{min-height:32px;padding:2px 12px;font-size:13px}
.cu-cartbtn{position:relative;display:inline-grid;place-items:center;flex:none;width:40px;height:40px;min-height:40px;padding:0;border-radius:50%;background:var(--card,var(--card));box-shadow:inset 0 0 0 1px var(--sand);color:var(--maroon)}.cu-cartbtn i{position:absolute;top:-5px;right:-5px;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:var(--maroon);color:var(--on-brand);font-style:normal;font-size:11px;font-weight:600;line-height:19px;text-align:center}@media (max-width:520px){.cu-hascart .rh-ct{display:none}}.cu-cartbtn svg{width:20px;height:20px}
.cu-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cu-top b{flex:1 1 auto;min-width:0}.cu-top .btn-main{margin-left:auto}
.cu-q{text-align:left}
.cu-in{padding:12px 14px 14px;display:grid;gap:8px}.cu-t{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cu-t b{font-size:16px}
.cu-s{font-size:13px;color:var(--mute)}.cu-c{display:grid;gap:6px}.cu-c>span{font-size:12px;color:var(--mute)}.cu-c .chips{gap:6px}
.cu-c .chip{font-variant-numeric:tabular-nums}
.cu-l{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
.cu-l img,.cu-l .thumb{width:48px;height:60px;border-radius:10px;object-fit:cover;background:var(--gold-soft)}
.cu-step{display:inline-flex;align-items:center;gap:4px}.cu-step button{min-width:40px;min-height:40px;padding:0;font-size:18px}
.cu-step input{width:56px;text-align:center;min-height:40px}
.cu-note{background:var(--gold-soft);border-radius:var(--r,14px);padding:12px 14px;font-size:14px}
.cu-empty{display:grid;gap:12px;justify-items:center;text-align:center;padding:28px 16px}
.cu-sk{height:96px;border-radius:var(--r,14px);background:linear-gradient(90deg,var(--ivory) 25%,var(--gold-soft) 50%,var(--ivory) 75%);background-size:200% 100%;animation:cu-sk 1.2s linear infinite}
@keyframes cu-sk{to{background-position:-200% 0}}
.cu-row{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px;font-variant-numeric:tabular-nums}
.cu-row:last-child{border-bottom:0}.cu-row span:last-child{text-align:right}
.cu-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cu-bar input{flex:1 1 160px;min-width:0}.cu-sqw{position:relative;flex:3 1 200px;min-width:0;display:flex}.cu-sqw~.cu-sel{flex:1 1 104px;min-width:0;width:auto}.cu-sqw input{flex:1;width:100%}.cu-sqw.sc input{padding-right:104px}.cu-sqb{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;gap:6px;min-height:40px;height:40px;padding:0 12px;border-radius:12px;background:var(--maroon);color:var(--on-brand);font-weight:600;font-size:14px;box-shadow:none}.cu-sqb svg{width:18px;height:18px}.cu-sel{min-height:44px;max-width:160px}
.cu-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.cu-chips .chip{white-space:nowrap;flex:none}.cu-chips small{opacity:.7;margin-left:4px}
.cu-tag{position:absolute;top:8px;left:8px;background:var(--maroon);color:var(--on-brand);border-radius:999px;font-size:12px;padding:2px 8px}.cu-tag.out{background:var(--ink)}.cu-d{position:relative}
.cu-hist{white-space:pre-line;font-size:12px;color:var(--mute)}.cu-pin{font-size:34px;font-weight:600;text-align:center}
.cu-ta{width:100%;min-height:90px}`;
// Group order (Ankit 4 Dec): branches of one customer, or several customers together — each says their own pieces per design
const GW = { en: { preReady: 'Stock has come', moveO: 'Move to order', inSt: 'in stock', askCh: 'Ask for a change', askT: 'Dispatch asks', why_notfound: 'Piece not found', why_damaged: 'Piece damaged', why_wrong: 'Wrong size or colour', why_other: 'Other', noteO: 'Note (if any)', doneB: 'Done', toSee: 'Edited orders to check', seenB: 'Seen', grpXl: 'Group Excel', editedM: 'Edited after booking',
    editO: 'Edit order', editT: 'Change this order', saveCh: 'Save changes', edited: 'Edited', editBy: 'Edited by', addMore: 'Add more designs',  moreW: 'Show more', scanS: 'Scan', weChoose: 'We choose', justPcs: 'Just pieces', szWise: 'Size-wise', addOpen: 'Add open line', pieces: 'Pieces', cartons: 'Cartons', openNote: 'Note: what the customer said', openSz: 'Sizes, if given', waitSales: 'Waiting for sales', toChoose: 'To choose', choose: 'Choose designs', askSales: 'Ask sales', asked: 'Dispatch is waiting', chosen: 'Chosen', sendDisp: 'Send to dispatch', of: 'of', late: 'Late', preSub: 'subject to availability', onDisp: 'on dispatch', form: 'Order form', excel: 'Excel', bookedBy: 'Booked by', stockAmt: 'Stock amount', fromSt: 'From stock', sets: 'Sets', sizes: 'Sizes', inStock: 'in stock', leftG: 'left for the group', preOnly: 'Pre-order only', fromStock: 'from stock', preO: 'pre-order', whoFor: 'Who is this for', scanned: 'pcs scanned. Now pick the customer or a group.', group: 'Group order', newGroup: 'New group', addMember: 'Add member', members: 'members', branch: 'Branch name (optional)', placeAll: 'Place orders', oneBill: 'One bill',
    eachBill: 'Bill for each branch', moveTo: 'Move to', left: 'left', noMembers: 'Add the members first.', saveNext: 'Save and scan next', openGroups: 'Open groups', arch: 'Archive', who: 'Tap the name, then type pieces.', direct: 'Direct', billHow: 'How to bill the branches?' },
  hi: { preReady: 'स्टॉक आ गया', moveO: 'ऑर्डर में जोड़ें', inSt: 'स्टॉक में', askCh: 'बदलाव माँगें', askT: 'डिस्पैच ने पूछा', why_notfound: 'पीस नहीं मिला', why_damaged: 'पीस ख़राब है', why_wrong: 'साइज़ या रंग गलत', why_other: 'अन्य', noteO: 'नोट (अगर हो)', doneB: 'हो गया', toSee: 'बदले ऑर्डर देखें', seenB: 'देख लिया', grpXl: 'ग्रुप Excel', editedM: 'बुकिंग के बाद बदला',
    editO: 'ऑर्डर बदलें', editT: 'यह ऑर्डर बदलें', saveCh: 'बदलाव सेव करें', edited: 'बदला गया', editBy: 'बदला', addMore: 'और डिज़ाइन जोड़ें', moreW: 'और दिखाएँ', scanS: 'स्कैन', weChoose: 'हम चुनेंगे', justPcs: 'सिर्फ़ पीस', szWise: 'साइज़ वाइज़', addOpen: 'ओपन लाइन जोड़ें', pieces: 'पीस', cartons: 'कार्टन', openNote: 'नोट: ग्राहक ने क्या कहा', openSz: 'साइज़, अगर बताए', waitSales: 'सेल्स का इंतज़ार', toChoose: 'चुनना बाकी', choose: 'डिज़ाइन चुनें', askSales: 'सेल्स से पूछें', asked: 'डिस्पैच इंतज़ार में है', chosen: 'चुन लिया', sendDisp: 'डिस्पैच को भेजें', of: 'में से', late: 'देर', preSub: 'उपलब्ध होने पर', onDisp: 'डिस्पैच पर', form: 'ऑर्डर फ़ॉर्म', excel: 'एक्सेल', bookedBy: 'बुक किया', stockAmt: 'स्टॉक की रकम', fromSt: 'स्टॉक से', sets: 'सेट', sizes: 'साइज़', inStock: 'स्टॉक में', leftG: 'ग्रुप के लिए बचे', preOnly: 'सिर्फ़ प्री-ऑर्डर', fromStock: 'स्टॉक से', preO: 'प्री-ऑर्डर', whoFor: 'यह किसके लिए है', scanned: 'पीस स्कैन हुए। अब ग्राहक या ग्रुप चुनें।', group: 'ग्रुप ऑर्डर', newGroup: 'नया ग्रुप', addMember: 'सदस्य जोड़ें', members: 'सदस्य', branch: 'ब्रांच का नाम (ज़रूरी नहीं)', placeAll: 'ऑर्डर करें', oneBill: 'एक बिल',
    eachBill: 'हर ब्रांच का अलग बिल', moveTo: 'इसे दें', left: 'बचे', noMembers: 'पहले सदस्य जोड़ें।', saveNext: 'सेव करें, अगला स्कैन', openGroups: 'खुले ग्रुप', arch: 'आर्काइव', who: 'नाम छुएँ, फिर पीस लिखें।', direct: 'सीधा', billHow: 'ब्रांच का बिल कैसे बने?' },
  bn: { preReady: 'স্টক এসেছে', moveO: 'অর্ডারে যোগ করুন', inSt: 'স্টকে', askCh: 'বদল চান', askT: 'ডিসপ্যাচ জিজ্ঞাসা', why_notfound: 'পিস পাওয়া যায়নি', why_damaged: 'পিস নষ্ট', why_wrong: 'সাইজ বা রং ভুল', why_other: 'অন্য', noteO: 'নোট (থাকলে)', doneB: 'হয়ে গেছে', toSee: 'বদলানো অর্ডার দেখুন', seenB: 'দেখেছি', grpXl: 'গ্রুপ Excel', editedM: 'বুকিংয়ের পরে বদলানো',
    editO: 'অর্ডার বদলান', editT: 'এই অর্ডার বদলান', saveCh: 'বদল সেভ করুন', edited: 'বদলানো', editBy: 'বদলেছেন', addMore: 'আরও ডিজাইন যোগ', moreW: 'আরও দেখান', scanS: 'স্ক্যান', weChoose: 'আমরা বাছব', justPcs: 'শুধু পিস', szWise: 'সাইজ অনুযায়ী', addOpen: 'ওপেন লাইন যোগ', pieces: 'পিস', cartons: 'কার্টন', openNote: 'নোট: গ্রাহক যা বললেন', openSz: 'সাইজ, যদি বলেন', waitSales: 'সেলসের অপেক্ষা', toChoose: 'বাছা বাকি', choose: 'ডিজাইন বাছুন', askSales: 'সেলসকে বলুন', asked: 'ডিসপ্যাচ অপেক্ষায়', chosen: 'বাছা হয়েছে', sendDisp: 'ডিসপ্যাচে পাঠান', of: 'এর মধ্যে', late: 'দেরি', preSub: 'পাওয়া গেলে', onDisp: 'ডিসপ্যাচে', form: 'অর্ডার ফর্ম', excel: 'এক্সেল', bookedBy: 'বুক করেছেন', stockAmt: 'স্টকের টাকা', fromSt: 'স্টক থেকে', sets: 'সেট', sizes: 'সাইজ', inStock: 'স্টকে', leftG: 'গ্রুপের জন্য বাকি', preOnly: 'শুধু প্রি-অর্ডার', fromStock: 'স্টক থেকে', preO: 'প্রি-অর্ডার', whoFor: 'এটা কার জন্য', scanned: 'পিস স্ক্যান হয়েছে। এবার গ্রাহক বা গ্রুপ বাছুন।', group: 'গ্রুপ অর্ডার', newGroup: 'নতুন গ্রুপ', addMember: 'সদস্য যোগ', members: 'সদস্য', branch: 'ব্রাঞ্চের নাম (ঐচ্ছিক)', placeAll: 'অর্ডার দিন', oneBill: 'এক বিল',
    eachBill: 'প্রতি ব্রাঞ্চে আলাদা বিল', moveTo: 'একে দিন', left: 'বাকি', noMembers: 'আগে সদস্য যোগ করুন।', saveNext: 'সেভ, পরের স্ক্যান', openGroups: 'খোলা গ্রুপ', arch: 'আর্কাইভ', who: 'নাম ছুঁয়ে পিস লিখুন।', direct: 'সরাসরি', billHow: 'ব্রাঞ্চের বিল কীভাবে হবে?' } };
const G = (k) => (GW[lang()] || GW.en)[k] || GW.en[k];
const skel = (n = 3) => `<div style="display:grid;gap:10px">${'<div class="cu-sk"></div>'.repeat(n)}</div>`;
const M = (v) => fmtMoney(v);
// a saved time (UTC) → its day in India (IST, Asia/Kolkata): 00:26 IST on 1 Dec is 1 Dec, not 30 Nov
const istDay = (ts) => { const t = Date.parse(ts); return isNaN(t) ? String(ts || '').slice(0, 10) : new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10); };
const photoUrl = (id) => (id ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w400` : '');
const picOf = (x) => (x && (x.img || photoUrl(x.photo))) || '';
const NEAT = `@media (max-width:640px){
.cu-hero{padding:14px 16px;border-radius:16px;gap:2px}.cu-hero .v{font-size:26px}.cu-hero .k,.cu-hero .s{font-size:12.5px}
.cu-hero .s{display:flex;flex-wrap:wrap;gap:0 8px;margin-top:4px}.cu-hero .s span{white-space:nowrap}
main .card>h3{font-size:15px;margin:0 0 8px}
.cu-agebar{height:8px}
.cu-age{grid-template-columns:1fr!important;gap:0;margin-top:8px}
.cu-age>div{display:flex;justify-content:space-between;align-items:center;background:none!important;padding:7px 0!important;border-radius:0!important;border-top:1px solid var(--line,var(--sand))}.cu-age>div:first-child{border-top:0}
.cu-age>div span{display:flex;align-items:center;gap:8px;font-size:13px}.cu-age>div b{font-size:14px;font-weight:600}
.cu-glance>div{padding:6px 0;font-size:13.5px}.cu-glance>div b{font-size:14px;font-weight:600}
.cu-bars{height:104px;gap:4px}.cu-bars i{max-width:18px;border-radius:4px 4px 1px 1px}
.cu-kpi{gap:8px}.cu-kpi>div{padding:10px 12px!important;display:grid;align-content:start;gap:2px;min-height:0}.cu-kpi>div>span{font-size:12px}.cu-kpi>div>b{font-size:17px!important;font-weight:600;line-height:1.25}
}`;
const NOPIC = (t) => `<div class="cu-ph none"><img src="./ruh-logo.png" alt="Ruh"><span>${t}</span></div>`;
const none = () => `<div class="card muted">${esc(L('none'))}</div>`;
// old level names (Admin / Manager / Employee) and the new ones (General Manager / Department Head / Staff) — same ranks as customer.rank() on the server
const RANK = { 'Super Admin': 5, Owner: 4, 'General Manager': 4, Admin: 4, 'Department Head': 3, Manager: 3, Staff: 2, Employee: 2 };
const BIG = /^(3XL|4XL|5XL|46|48|50)$/i;

/** The customer's own app (signed in with mobile + PIN): same parts as "View as customer"; the server keeps them to their own data. */
export const openCustomerSelf = (root, signOut) => openCustomer(root, signOut, null, { self: true });

export function openCustomer(root, goHome, me, opt = {}) {
  warm();
  const self = !!opt.self, host = (!opt.self && opt.host) || null;   // host = Sales and this app run as one app (sales/one.js)
  const lvl = self ? 'Customer' : (me && me.apps && me.apps['Customer App']) || (me && me.level) || '';
  const rank = RANK[lvl] || 1, sa = rank === 5, va = rank >= 4 /* View as customer: Admin and above (Ankit 6 Dec) */, canAcct = self || rank >= 3, canBook = !self && rank >= 2;
  const S = { tab: self ? 'custs' : 'book', lv: '', sup: 'live', live: null, sups: null, pinShow: null, shop: LS.json('ruh.cust.shop'), clients: LS.json('ruh.cust.clients'), set: LS.json('ruh.cust.set') || {}, orders: null, bal: null,
    cust: null, cart: [], q: '', cq: '', st: 'open', see: '', sub: self ? 'shop' : 'orders', as: self, acct: null, ins: null, parcels: null, open: '' };
  const byId = (id) => (S.clients || []).find((c) => c.id === id) || {};
  const client = () => byId(S.cust);
  const showPrice = () => !S.as || S.set.prices !== false;
  const lineRate = (l) => { const x = (S.shop || []).find((y) => y.d === l.d) || {}; return x.rate ? x.rate + (BIG.test(l.s || '') ? 100 : 0) : 0; };
  const cartTotal = () => S.cart.reduce((a, l) => a + (canOver() && l.s ? Math.min(l.qty, freeOf(l.d, l.c, l.s)) : l.qty) * lineRate(l), 0);   // amount = stock pieces; pre-order is billed on dispatch

  // cart on the server (same on every phone); quiet save 0.6 s after the last change
  let cartTimer = 0, lastSz = { k: '', t: 0 };
  const cartSave = () => { clearTimeout(cartTimer); if (!S.cust) return; const id = S.cust, lines = S.cart.map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty }));
    cartTimer = setTimeout(() => rpc('ruh_cust_cart_put', { p: { id, lines } }).catch(() => toast('Cart not saved', true)), 600); };
  const pickCust = async (id) => { const hold = S.cust ? [] : S.cart.slice(); S.cust = id; S.cart = []; S.ol = []; S.q = ''; draw();   // hold = pieces scanned before a customer was picked
    try { S.cart = ((await rpc('ruh_cust_cart', { p_id: id })) || []).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: Number(l.qty) || 0 })); } catch { }
    hold.forEach((h) => { const cur = S.cart.find((l) => l.d === h.d && l.c === h.c && l.s === h.s), q = canOver() ? (cur ? cur.qty : 0) + h.qty : Math.min(freeOf(h.d, h.c, h.s), (cur ? cur.qty : 0) + h.qty); if (cur) cur.qty = q; else if (q > 0) S.cart.push({ ...h, qty: q }); });
    S.cart.sort(lineSort); if (hold.length) { S.tab = 'cart'; cartSave(); } draw(); };

  const custRow = (c, attr) => listCard({ title: `<button class="lc-t" ${attr}="${esc(c.id)}">${esc(fmtName(c.n))}</button>`,
    status: (c.test ? statusChip(L('test'), 'amber') : '') + (c.grade && c.grade !== 'New' ? statusChip(`${L('grade')} ${c.grade}`) : '') + (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.active ? '' : c.off ? statusChip(L('off'), 'red') : statusChip(L('noMob'))),
    sub: esc(dots(fmtName(c.city || ''), c.mobile || '', c.agent || '', c.last ? `${L('lastIn')} ${fmtDate(istDay(c.last))}` : c.mobile ? L('never') : '', c.cart ? `${fmtNum(c.cart)} ${L('inCartN')}` : '')) + (c.locked ? ' ' + statusChip(L('locked'), 'red') : '') });
  // staff book for every customer: one with no mobile number has no app login of their own, but is still a customer. Only a switched-off one is hidden.
  const bookable = (c) => c.active || !c.off;
  const findCust = (k) => (S.clients || []).filter((c) => !k || `${c.n} ${c.city || ''} ${c.agent || ''} ${c.mobile || ''}`.toLowerCase().includes(k));
  // premium look inside the ONE Sales app (host): a big question, a gold Scan button and customer tiles
  const custTile = (c) => `<button class="pm-tile" data-cust="${esc(c.id)}">${pmAv(fmtName(c.n), c.grade)}<b>${esc(fmtName(c.n))}</b><small>${esc(dots(fmtName(c.city || ''), c.agent ? fmtName(c.agent) : ''))}</small>${c.mobile ? `<small>${esc(c.mobile)}</small>` : ''}
    <span class="pm-chips">${(c.test ? statusChip(L('test'), 'amber') : '') + (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.active || c.mobile ? '' : statusChip(L('noMob'))) + (c.cart ? statusChip(`${fmtNum(c.cart)} ${L('inCartN')}`) : '') + (c.locked ? statusChip(L('locked'), 'red') : '')}</span><span class="pm-go">${esc(PW('bookO'))} ›</span></button>`;
  const pickHtmlP = () => `${pmHero({ small: PW('newOrder'), title: PW('who'), right: canBook ? `<button data-gopen style="white-space:nowrap">${esc(G('group'))}</button><button class="btn-main pm-gold" data-scan style="white-space:nowrap">${esc(L('scan'))}</button>` : '' })}
    ${!S.cust && S.cart.length ? `<div class="card" data-hold><b>${fmtNum(S.cart.reduce((a, l) => a + l.qty, 0))}</b> ${esc(G('scanned'))}</div>` : ''}<input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">
    <div data-clist>${((rs) => (rs.length ? `<div class="pm-grid">${rs.slice(0, lim('pick', 60)).map(custTile).join('')}</div>` + moreBtn('pick', 60, rs.length) : none()))(findCust(S.cq.trim().toLowerCase()).filter(bookable))}</div>`;
  const pickHtml = () => host ? pickHtmlP() : `<div class="cu-top"><h2 style="font-size:20px;font-weight:600;margin:0">${esc(L('pick'))}</h2>${canBook ? `<button data-gopen style="white-space:nowrap">${esc(G('group'))} ›</button>` : ''}</div>
    ${!S.cust && S.cart.length ? `<div class="card" data-hold><b>${fmtNum(S.cart.reduce((a, l) => a + l.qty, 0))}</b> ${esc(G('scanned'))}</div>` : ''}<div style="display:flex;gap:8px"><input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}" style="flex:1;min-width:0">${canBook ? `<button class="btn-main" data-scan style="white-space:nowrap">${esc(L('scan'))}</button>` : ''}</div>
    <div data-clist>${((rs) => rs.slice(0, lim('pick', 60)).map((c) => custRow(c, 'data-cust')).join('') + moreBtn('pick', 60, rs.length) || none())(findCust(S.cq.trim().toLowerCase()).filter(bookable))}</div>`;

  // Google size label: M/38 (sizes are kept as 38 … 50)
  const SZN = { 38: 'M', 40: 'L', 42: 'XL', 44: '2XL', 46: '3XL', 48: '4XL', 50: '5XL' };
  const szL = (s) => (SZN[s] ? `${SZN[s]}/${s}` : s || '');
  const T = (k, n) => L(k).replace('{n}', n);
  const sel = (id, val, opts) => `<select id="${id}" class="cu-sel">${opts.map(([v, k]) => `<option value="${v}"${v === val ? ' selected' : ''}>${esc(L(k))}</option>`).join('')}</select>`;
  const cartQty = (d) => S.cart.filter((l) => l.d === d).reduce((a, l) => a + l.qty, 0);
  const freeOf = (d, c, s) => { const x = (S.shop || []).find((y) => y.d === d), v = x && (x.stock || []).find((y) => y.c === c && y.s === s);
    return v ? Math.max(0, (Number(v.q) || 0) - (viewReal() ? 0 : Number(v.t) || 0)) : 0; };
  const colName = (c) => colourName(c, S.set.colours);
  const DOT = { red: '#B3262E', maroon: '#6B1E2E', pink: '#E58AA6', rani: '#C2185B', yellow: '#E0B43A', mustard: '#C99A2E', green: '#3E8E5A', blue: '#2F6FB0', navy: '#1F2F56', black: '#222', white: '#F4F1EC', grey: '#9A9A9A', gray: '#9A9A9A', orange: '#E07B2E', purple: '#7A4FA3', wine: '#6B1E2E', peach: '#F2B694', cream: '#EFE3C8', brown: '#7A5234', teal: '#2C8C8C', lavender: '#B9A3D6', sky: '#7EC0E8', beige: '#D9C7A3', cherry: '#A3122E', magenta: '#B81F7A' };
  const dotOf = (c) => { const n = String(colName(c) || c).toLowerCase(); const k = Object.keys(DOT).find((w) => n.includes(w)); return k ? DOT[k] : '#CBBFB2'; };   // same names as the Price List
  const dash = (v, f) => (v === null || v === undefined || v === '' ? '–' : f(v));
  // shop card = the Price List card (shared/design_card.js) + customer extras: free pcs, few left / in production, in cart, price on request
  const SZ_ORDER = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '38', '40', '42', '44', '46', '48', '50'];
  // long lists show a first part, then "Show more" brings the rest (Ankit 4 Dec: the full list must be reachable)
  const lim = (key, first) => (S.lim && S.lim[key]) || first;
  const moreBtn = (key, first, total) => (total > lim(key, first) ? `<button class="cu-more" data-more="${key}" data-first="${first}">${esc(G('moreW'))} · ${fmtNum(total - lim(key, first))}</button>` : '');
  const szRank = (z) => { const u = String(z).toUpperCase(); if (u === 'S') return -1; const i = SZ_ORDER.indexOf(u); return i < 0 ? 99 : i % 7; };
  // every list of order lines is kept design-wise, then colour-wise, then size-wise (Ankit 4 Dec)
  const dNum = (d) => parseInt(String(d).replace(/\D/g, ''), 10) || 0;
  const lineSort = (a, b) => dNum(a.d) - dNum(b.d) || String(a.d).localeCompare(String(b.d)) || String(colName(a.c) || '').localeCompare(String(colName(b.c) || '')) || szRank(a.s) - szRank(b.s);
  const tintOf = (x) => { const c = ((x.stock || [])[0] || {}).c || ((x.production || [])[0] || {}).colour || ''; return c ? dotOf(c) : '#CBBFB2'; };
  const offer = (x) => {
    const sizes = x.stock || [], few = Number(S.set.few) || 3, tv = !viewReal();
    // q = real stock; t = pieces held by TEST orders (shown apart in TEST view, never taken off the real number)
    const fr = (z) => Math.max(0, (Number(z.q) || 0) - (tv ? Number(z.t) || 0 : 0));
    const pre = x.state === 'preorder', free = sizes.reduce((a, z) => a + fr(z), 0);
    return { sizes, fr, tv, pre, preOk: pre && S.set.pre_live === true, free, isFew: sizes.some((z) => fr(z) > 0 && fr(z) <= few),
      cols: pre ? (x.production || []).map((q) => q.colour) : [...new Set(sizes.map((z) => z.c))] };
  };
  const designCard = (x) => { const o = offer(x), inC = cartQty(x.d);
    return designTile({ d: x.d, name: dots(fmtName(x.name || ''), x.cat || ''), pic: picOf(x), tint: tintOf(x), attr: `data-dcard="${esc(x.d)}"`,
      price: showPrice() ? (x.rate ? `<span class="pl-pr">${M(x.rate)}</span>` : `<span class="pl-pr no">${esc(L('askPrice'))}</span>`) : '',
      corner: inC ? `${fmtNum(inC)} ${L('inCart')}` : !o.pre && !o.free ? L('soldOut') : '', cornerDark: !inC,
      tags: (o.pre ? statusChip(L('inProd'), 'amber') : `<span class="chip">${fmtNum(o.free)} ${esc(L('pcs'))}</span>${o.isFew ? statusChip(L('few'), 'amber') : ''}`)
        + (o.cols.length ? `<span class="pl-s" style="flex-basis:100%">${esc(o.cols.slice(0, 4).map(colName).join(' · '))}${o.cols.length > 4 ? ` +${o.cols.length - 4}` : ''}</span>` : '') }); };
  // tap a card = full photo view: < > (arrows, swipe) through the same list as the Shop; under the photo: colours × sizes with stock,
  // tap a size, type pcs, big Add to cart. Close: ✕, Esc, tap outside, phone Back.
  const bigPic = (x) => picOf(x).replace(/=w\d+$/, '=w1200');
  const designSheet = () => { const x = (S.shop || []).find((y) => y.d === S.dopen); if (!x) return '';
    const o = offer(x), zs = [...new Set(o.sizes.map((z) => z.s))].sort((a, b) => szRank(a) - szRank(b)), ord = S.shopOrder || [], at = ord.indexOf(x.d);
    const pk = S.dpick || '', pz = pk && o.sizes.find((z) => `${x.d}|${z.c}|${z.s}` === pk), cell = (c, zz) => { const z = o.sizes.find((y) => y.c === c && y.s === zz); if (!z) return '<td></td>';
      const k = `${x.d}|${c}|${zz}`; return `<td><button class="chip${pk === k ? ' on' : ''}" data-sz="${esc(k)}" ${o.fr(z) > 0 ? '' : 'disabled'}>${fmtNum(z.q)}${o.tv && z.t ? ` (${fmtNum(z.t)} ${esc(L('test'))})` : ''}</button></td>`; };
    return `<div class="rh-sheet cu-pv" data-dsheet><div class="cu-pvb" role="dialog" aria-label="${esc(x.d)}">
      <button class="cu-x" data-dclose aria-label="${esc(L('close'))}">✕</button>
      <div class="cu-pvp" data-swipe>${at > 0 ? `<button class="cu-nav l" data-dnav="-1" aria-label="${esc(L('prev'))}">‹</button>` : ''}
        ${picOf(x) ? `<img src="${esc(bigPic(x))}" alt="" data-nopic="" data-tint="${esc(tintOf(x))}">` : naTile(tintOf(x))}
        ${at > -1 && at < ord.length - 1 ? `<button class="cu-nav r" data-dnav="1" aria-label="${esc(L('next'))}">›</button>` : ''}</div>
      <div class="cu-pvi"><div class="rp-row" style="justify-content:space-between"><b style="font-size:20px">${esc(x.d)}</b>${showPrice() ? `<b style="font-size:18px">${x.rate ? M(x.rate) : esc(L('askPrice'))}</b>` : ''}</div>
        <div class="cu-s">${esc(dots(fmtName(x.name || ''), x.cat || '', o.cols.map(colName).join(', ')))}</div>
        ${o.pre ? `<div class="cu-s">${esc(dots(`${L('ready')} ${fmtDate(x.due)}`, o.preOk ? '' : L('preSoon')))}</div><div class="chips">${(x.production || []).map((q) => { const k = `${x.d}|${q.colour}|`;
            return `<button class="chip${pk === k ? ' on' : ''}" data-sz="${esc(k)}" ${o.preOk ? '' : 'disabled'}>${esc(colName(q.colour))} · ${fmtNum(q.pcs)}</button>`; }).join('')}</div>`
          : `<div data-pick>${szPickHtml(S.dP || (S.dP = pkNew(x)), S.dV || (S.dV = linesToV(S.cart, x.d)))}</div>${pickBar(S.dP, S.dV, null, L('addCart'))}`}
        <div class="cu-add" ${o.pre ? '' : 'hidden'}><span class="cu-s">${pk ? esc(dots(colName(pk.split('|')[1]), szL(pk.split('|')[2]))) : esc(L('pickSize'))}</span>
          <input id="dqty" type="number" inputmode="numeric" min="1" step="1" value="1" aria-label="${esc(L('qty'))}" ${pk ? '' : 'disabled'}>
          <button class="btn-main big" data-dadd ${pk ? '' : 'disabled'}>${esc(L('addCart'))}</button></div>
        ${cartQty(x.d) ? `<div class="cu-s">${fmtNum(cartQty(x.d))} ${esc(L('inCart'))}${pz ? '' : ''}</div>` : ''}</div></div></div>`; };
  const shopHtml = () => {
    const k = S.q.trim().toUpperCase();
    const all = S.shop || [], cats = {}; all.forEach((x) => { if (x.cat) cats[x.cat] = (cats[x.cat] || 0) + 1; });
    const by = S.ssort || 'new', num = (d) => parseInt(String(d).replace(/\D/g, ''), 10) || 0;
    const rows = all.filter((x) => (!S.cat || x.cat === S.cat) && (!k || String(x.d).startsWith(k.replace(/^RUH\s*/, '')) || `${x.d} ${x.name || ''} ${x.cat || ''}`.toUpperCase().includes(k)))
      .sort((a, b) => by === 'low' ? (a.rate || 0) - (b.rate || 0) : by === 'high' ? (b.rate || 0) - (a.rate || 0) : by === 'dno' ? num(a.d) - num(b.d) : String(b.t || '').localeCompare(String(a.t || '')) || num(b.d) - num(a.d));
    const list = rows.slice(0, lim('shop', 60)); S.shopOrder = rows.map((x) => x.d); const shopMore = moreBtn('shop', 60, rows.length);
    return `${S.set.note ? `<div class="cu-note" data-note>${esc(S.set.note)}</div>` : ''}<div class="cu-top">${S.as ? '' : `<button data-goback data-uncust>← ${esc(L('back'))}</button><b>${esc(fmtName(client().n || ''))}</b>${client().hold ? statusChip(L('hold'), 'amber') : ''}<button data-uncust>${esc(L('change'))}</button>`}</div>
      <div class="cu-bar"><span class="cu-sqw${canOver() ? ' sc' : ''}"><input id="sq" class="cu-q" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">${canOver() ? `<button type="button" class="cu-sqb" data-scan><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6"/></svg>${esc(G('scanS'))}</button>` : ''}</span>${sel('ssort', by, [['new', 'sortNew'], ['low', 'sortLow'], ['high', 'sortHigh'], ['dno', 'sortDno']])}</div>
      <div class="cu-chips"><button class="chip${!S.cat ? ' on' : ''}" data-cat="">${esc(L('all'))}<small>${all.length}</small></button>${Object.keys(cats).sort().map((c) => `<button class="chip${S.cat === c ? ' on' : ''}" data-cat="${esc(c)}">${esc(c)}<small>${cats[c]}</small></button>`).join('')}</div>
      <div class="cu-s" data-scount>${fmtNum(rows.length)} ${esc(L('designs'))}</div>
      <div data-slist class="pl-grid">${list.map(designCard).join('') || none()}</div>${shopMore}${howTo(esc(L('h1')))}`;
  };
  const cartHtml = () => { const tot = cartTotal(), min = Number(S.set.min) || 0;
    return `<div style="display:flex;justify-content:space-between;align-items:center"><button class="cu-back" data-tocart="0">← ${esc(L('back'))}</button>${self ? '' : `<button data-scan style="min-height:36px">${esc(L('scan'))}</button>`}</div><section class="card"><h3>${esc(L('cart'))} · ${esc(fmtName(client().n || ''))}</h3>
    ${S.cart.map((l, i) => { const x = (S.shop || []).find((y) => y.d === l.d) || {};
      return `<div class="cu-l">${picOf(x) ? `<img src="${esc(picOf(x))}" alt="" loading="lazy" data-nopic="">` : '<span class="thumb"></span>'}
      <div><b>${esc(l.d)}</b><div class="cu-s">${esc(dots(colName(l.c), l.s ? `${L('size')} ${szL(l.s)}` : L('pre')))}${l.s && l.qty > freeOf(l.d, l.c, l.s) ? (canOver() ? ` <span class="pre" data-pre>${freeOf(l.d, l.c, l.s) ? `${fmtNum(freeOf(l.d, l.c, l.s))} ${esc(G('fromStock'))} · ` : ''}${fmtNum(l.qty - freeOf(l.d, l.c, l.s))} ${esc(G('preO'))}</span>` : ` <span class="bad">${esc(T('onlyLeft', freeOf(l.d, l.c, l.s)))}</span>`) : ''}${lineRate(l) && showPrice() ? ' · ' + M(lineRate(l) * Math.min(l.qty, canOver() && l.s ? freeOf(l.d, l.c, l.s) : l.qty)) : ''}</div></div>
      <div class="cu-step"><button data-cstep="${i}" data-by="-1" aria-label="-">−</button><input type="number" inputmode="numeric" min="0" step="1" data-cq="${i}" value="${l.qty}"><button data-cstep="${i}" data-by="1" aria-label="+" ${l.s && !canOver() && l.qty >= freeOf(l.d, l.c, l.s) ? 'disabled' : ''}>+</button>
      <button data-cdel="${i}" aria-label="x">✕</button></div></div>`; }).join('') || `<div class="cu-empty"><p class="muted">${esc(L('empty'))}</p><button class="btn-main" data-tocart="0">${esc(L('toShop'))}</button></div>`}
    ${canOver() ? openLinesHtml() : ''}
    ${S.cart.length || openOk().length ? `<label class="cu-s">${esc(L('noteUs'))}<input id="onote" maxlength="300" value="${esc(S.onote || '')}"></label>` : ''}</section>
    ${S.cart.length || openOk().length ? `<div class="cu-foot" data-cfoot><span class="t"><span>${fmtNum(S.cart.reduce((a, l) => a + (Number(l.qty) || 0), 0))} ${esc(L('pcs'))}${showPrice() ? ` · <b data-ctotal>${esc(L('total'))} ${M(tot)}</b>` : ''}</span>${showPrice() && min && tot < min ? `<small class="bad">${esc(L('min'))} ${M(min)}</small>` : ''}</span><button class="btn-main" data-place ${S.cart.length && showPrice() && min && tot < min ? 'disabled' : ''}>${esc(L('place'))}</button></div>` : ''}`; };
  // open line ("we choose"): pieces or cartons, sizes if the customer gave them, and a note — no design, no fabric list (Ankit 4 Dec)
  const OSZ = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
  const openSum = (o) => OSZ.reduce((a, k) => a + (Number((o.sizes || {})[k]) || 0), 0);
  const openOk = () => (S.ol || []).map((o) => ({ qty: o.unit === 'cartons' ? Number(o.qty) || 0 : openSum(o) || Number(o.qty) || 0, unit: o.unit === 'cartons' ? 'cartons' : 'pcs',
    sizes: o.unit === 'cartons' ? {} : Object.fromEntries(OSZ.filter((k) => Number((o.sizes || {})[k]) > 0).map((k) => [k, Number(o.sizes[k])])), note: (o.note || '').trim() })).filter((o) => o.qty > 0);
  // one open line, two ways (Ankit 7 Dec, mock approved): "Just pieces" (a number, pcs or cartons) or "Size-wise" (a box per size, with a running total)
  const openLinesHtml = () => `${(S.ol || []).map((o, i) => { const size = o.mode === 'size'; const sum = openSum(o); return `<div class="ol" data-oline="${i}"><div class="rp-row" style="justify-content:space-between"><b>${esc(G('weChoose'))}</b><button data-odel="${i}" aria-label="x">✕</button></div>
      <div class="ol-seg"><button type="button" data-omode="${i}|tot" class="ol-mb${size ? '' : ' on'}"><b>${esc(G('justPcs'))}</b><span>${esc(G('pieces'))}</span></button><button type="button" data-omode="${i}|size" class="ol-mb${size ? ' on' : ''}"><b>${esc(G('szWise'))}</b><span>M · L · XL</span></button></div>
      ${size ? `<div class="ol-sz">${OSZ.map((k) => `<label><span>${k}</span><input type="number" inputmode="numeric" min="0" step="1" data-osz="${i}|${k}" value="${(o.sizes || {})[k] || ''}" placeholder="0" aria-label="${k}"></label>`).join('')}</div>
        <div class="ol-tot"><span>${esc(L('total'))}</span><b>${fmtNum(sum)} ${esc(L('pcs'))}</b></div>`
      : `<div class="rp-row" style="gap:8px"><select data-ounit="${i}" class="cu-sel" aria-label="${esc(G('pieces'))}"><option value="pcs"${o.unit === 'cartons' ? '' : ' selected'}>${esc(G('pieces'))}</option><option value="cartons"${o.unit === 'cartons' ? ' selected' : ''}>${esc(G('cartons'))}</option></select>
        <input class="ol-big" type="number" inputmode="numeric" min="0" step="1" data-oqty="${i}" value="${o.qty || ''}" placeholder="0" aria-label="${esc(G('pieces'))}"></div>`}
      <input data-onote="${i}" maxlength="300" placeholder="${esc(G('openNote'))}" value="${esc(o.note || '')}"></div>`; }).join('')}
    <button data-oadd class="ol-add">+ ${esc(G('addOpen'))}</button>`;

  // pre-order and open lines of an order; the person who booked (or a Manager and up) chooses the designs, dispatch can knock
  const waitOpen = (o) => (o.extras || []).filter((e) => e.kind === 'open' && e.status === 'Waiting');
  const canFill = (o) => canBook && (o.mine || rank >= 3) && ['Placed', 'Approved'].includes(o.status);
  const szText = (z) => OSZ.filter((k) => Number((z || {})[k]) > 0).map((k) => `${k} ${fmtNum(z[k])}`).join(' · ');
  // small to-do cards on top of Orders: dispatch asks (for the booker), edited orders (for the others), pre-order pieces whose stock has come
  const liveO = () => (S.orders || []).filter((o) => !viewReal() || !o.test);
  const myAsks = () => liveO().filter((o) => canBook && (o.mine || rank >= 3)).flatMap((o) => (o.asks || []).filter((k) => !k.done).map((k) => ({ o, k })));
  const toSee = () => liveO().filter((o) => canBook && ['Placed', 'Approved'].includes(o.status) && (o.edits || []).some((d) => !d.seen));
  const askLine = (k) => dots(G('why_' + k.why), k.note || '', k.by || '', `${fmtDate(istDay(k.at))}, ${fmtTime(k.at)}`);
  const todoCards = () => { const A0 = myAsks(), E0 = toSee(), P0 = (S.pre || []).filter((x) => liveO().some((o) => o.id === x.o)), C0 = myToChoose();
    const strip = [['asks', G('askT'), A0.length], ['see', G('toSee'), E0.length], ['pre', G('preReady'), P0.length], ['choose', G('toChoose'), C0.length]].filter((x) => x[2]);
    if (strip.length && !strip.some((x) => x[0] === S.td)) S.td = '';
    const A = S.td === 'asks' ? A0 : [], E = S.td === 'see' ? E0 : [], P = S.td === 'pre' ? P0 : [];
    return `${strip.length ? `<div class="cu-strip" data-todostrip>${strip.map(([k, n, c]) => `<button class="${S.td === k ? 'on' : ''}" data-td="${k}">${esc(n)}<small>${fmtNum(c)}</small></button>`).join('')}</div>` : ''}${A.length ? `<section class="card" data-asks style="display:grid;gap:8px"><b>${esc(G('askT'))} · ${fmtNum(A.length)}</b>${A.map(({ o, k }) => `<div class="cu-line"><div><b>${esc(fmtName(o.shop || ''))}</b><div class="cu-s">${esc(askLine(k))}</div></div><div class="rp-row" style="gap:6px">${canEdit(o) ? `<button class="btn-main" data-oedit="${esc(o.id)}">${esc(G('editO'))}</button>` : ''}<button data-adone="${esc(k.id)}">${esc(G('doneB'))}</button></div></div>`).join('')}</section>` : ''}
      ${E.length ? `<section class="card" data-tosee style="display:grid;gap:8px"><b>${esc(G('toSee'))} · ${fmtNum(E.length)}</b>${E.map((o) => `<div class="cu-line"><div><b>${esc(fmtName(o.shop || ''))}</b><div class="cu-s">${esc((o.edits || []).filter((d) => !d.seen).map((d) => `${d.by || ''}: ${d.what || ''}`).join(' · '))}</div></div><button class="btn-main" data-eseen="${esc(o.id)}">${esc(G('seenB'))}</button></div>`).join('')}</section>` : ''}
      ${P.length ? `<section class="card" data-preready style="display:grid;gap:8px"><b>${esc(G('preReady'))} · ${fmtNum(P.length)}</b>${P.map((x) => `<div class="cu-line"><div><b>${esc(fmtName(x.shop || ''))}</b><div class="cu-s">${esc(dots(x.d, colName(x.c), szL(x.s), `${fmtNum(x.q)} ${L('pcs')}`, `${fmtNum(x.free)} ${G('inSt')}`))}</div></div><button class="btn-main" data-ptake="${esc(x.id)}">${esc(G('moveO'))}</button></div>`).join('')}</section>` : ''}`; };
  const STEP = { Placed: 1, Approved: 2, Packed: 3, Dispatched: 4 };
  const stepsHtml = (o) => (STEP[o.status] && host && !self ? pmSteps([L('Placed'), L('Approved'), L('Packed'), L('Dispatched')], STEP[o.status]) : STEP[o.status] ? `<div class="cu-steps" data-steps="${STEP[o.status]}">${[1, 2, 3, 4].map((i) => `<i class="${i <= STEP[o.status] ? 'd' : ''}"></i>`).join('')}</div>` : '');
  const dAsksHtml = (o) => (o.asks || []).length ? `<div class="cu-hist" data-oasks>${o.asks.map((k) => `<b>${esc(G('askT'))}</b> · ${esc(askLine(k))}${k.done ? ` · ${esc(G('doneB'))} ✓` : ''}`).join('\n')}</div>` : '';
  const isLate = (e) => Date.now() - Date.parse(e.at) > 24 * 3600e3;
  const extrasHtml = (o) => (o.extras || []).filter((e) => e.status !== 'Cancelled').map((e) => e.kind === 'pre'
    ? `<div data-xpre><span class="pre">${esc(G('preO'))}</span> ${esc(dots(e.d, colName(e.c), szL(e.s)))} · ${fmtNum(e.q)} ${esc(L('pcs'))} <span class="cu-s">${esc(G('preSub'))}</span></div>`
    : `<div class="ol" data-xopen="${esc(e.id)}"><div class="rp-row" style="justify-content:space-between;gap:8px"><b>${esc(G('weChoose'))} · ${fmtNum(e.q)} ${esc(e.unit === 'cartons' ? G('cartons') : L('pcs'))}</b>${e.status === 'Waiting' ? statusChip(isLate(e) ? G('late') : G('waitSales'), isLate(e) ? 'red' : 'amber') : statusChip(G('chosen'), 'green')}</div>
        ${szText(e.sizes) || e.note ? `<div class="cu-s">${esc(dots(szText(e.sizes), e.note || ''))}</div>` : ''}${e.status === 'Waiting' && e.nudged ? `<div class="pre" data-xasked>${esc(G('asked'))}</div>` : ''}
        ${e.status === 'Waiting' && !self ? `<div class="rp-row" style="gap:8px">${canFill(o) ? `<button class="btn-main" data-ofill="${esc(e.id)}" data-oo="${esc(o.id)}">${esc(G('choose'))}</button>` : ''}${canBook ? `<button data-onudge="${esc(e.id)}">${esc(G('askSales'))}</button>` : ''}</div>` : ''}</div>`).join('');
  const myToChoose = () => (S.orders || []).filter((o) => (!viewReal() || !o.test) && canFill(o)).flatMap((o) => waitOpen(o).map((e) => ({ o, e })));
  // choose designs for one open line: pick from live stock until the pieces (and sizes) add up, then it goes to dispatch as a normal order
  const fillHtml = () => { const F = S.fill, e = F.e, got = F.lines.reduce((a, l) => a + l.qty, 0), need = e.unit === 'cartons' ? 0 : Number(e.q), k = (S.fq || '').trim().toUpperCase();
    const bySz = (key) => F.lines.filter((l) => szKey(l.s) === key).reduce((a, l) => a + l.qty, 0), wantSz = OSZ.filter((z) => Number((e.sizes || {})[z]) > 0);
    const okAll = got > 0 && (!need || got === need) && wantSz.every((z) => bySz(z) === Number(e.sizes[z]));
    const fits = (x) => { const o = offer(x); return !o.pre && o.sizes.some((z) => o.fr(z) > 0 && (!wantSz.length || wantSz.includes(szKey(z.s)))); };
    const rows = (S.shop || []).filter((x) => fits(x) && (!k || `${x.d} ${x.name || ''} ${x.cat || ''}`.toUpperCase().includes(k))).slice(0, 40);
    return `<button data-goback data-fillx>← ${esc(L('back'))}</button><section class="card" data-fill style="display:grid;gap:8px"><div class="rp-row" style="justify-content:space-between"><b style="font-size:18px">${esc(fmtName(F.o.shop || ''))}</b><b class="${okAll ? '' : 'pre'}" data-fgot>${fmtNum(got)}${need ? ` ${esc(G('of'))} ${fmtNum(need)}` : ''} ${esc(L('pcs'))}</b></div>
      ${wantSz.length ? `<div class="chips">${wantSz.map((z) => `<span class="chip${bySz(z) === Number(e.sizes[z]) ? ' on' : ''}">${z} ${fmtNum(bySz(z))}/${fmtNum(e.sizes[z])}</span>`).join('')}</div>` : ''}${e.note ? `<div class="cu-s">${esc(e.note)}</div>` : ''}
      ${F.lines.map((l, i) => `<div class="cu-line"><div><b>${esc(l.d)}</b><div class="cu-s">${esc(dots(colName(l.c), szKey(l.s)))}</div></div><div class="cu-step"><b>${fmtNum(l.qty)}</b><button data-fdel="${i}" aria-label="x">✕</button></div></div>`).join('')}
      <button class="btn-main big" data-fsend ${okAll ? '' : 'disabled'}>${esc(G('sendDisp'))}</button></section>
      <input id="fq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.fq || '')}"><div class="pl-grid" data-flist>${rows.map((x) => designTile({ d: x.d, name: dots(fmtName(x.name || ''), x.cat || ''), pic: picOf(x), tint: tintOf(x), attr: `data-fcard="${esc(x.d)}"`,
        price: showPrice() && x.rate ? `<span class="pl-pr">${M(x.rate)}</span>` : '', corner: F.lines.some((l) => l.d === x.d) ? `${fmtNum(F.lines.filter((l) => l.d === x.d).reduce((a, l) => a + l.qty, 0))} ${L('pcs')}` : '', cornerDark: false, tags: `<span class="chip">${fmtNum(offer(x).free)} ${esc(L('pcs'))}</span>` })).join('') || none()}</div>`; };
  // change a booked order (customer changed their mind): the person who booked it, until it is packed. The server logs every change.
  const canEdit = (o) => canBook && !self && !S.as && (o.mine || sa) && ['Placed', 'Approved'].includes(o.status);
  const edStart = (o) => { const m = {}, own = {}; (o.lines || []).forEach((l) => { const k = `${l.d}|${l.c}|${l.s}`; if (Number(l.q) > 0) { m[k] = (m[k] || 0) + Number(l.q); own[k] = (own[k] || 0) + Number(l.q); } });
    (o.extras || []).filter((e) => e.kind === 'pre' && e.status === 'Waiting').forEach((e) => { const k = `${e.d}|${e.c}|${e.s}`; m[k] = (m[k] || 0) + Number(e.q); });
    const lines = Object.entries(m).map(([k, q]) => { const [d, c, z] = k.split('|'); return { d, c, s: z, qty: q }; }).sort(lineSort);
    return { o, own, over: true, lines, was: JSON.stringify(lines) }; };
  const edMax = (l) => freeOf(l.d, l.c, l.s) + (S.ed.own[`${l.d}|${l.c}|${l.s}`] || 0);
  const editHtml = () => { const E = S.ed, got = E.lines.reduce((a, l) => a + l.qty, 0), same = JSON.stringify(E.lines) === E.was, k = (S.eq || '').trim().toUpperCase();
    const rows = (S.shop || []).filter((x) => !k || `${x.d} ${x.name || ''} ${x.cat || ''}`.toUpperCase().includes(k)), cut = rows.slice(0, lim('edit', 40));
    return `<button data-goback data-edx>← ${esc(L('back'))}</button><section class="card" data-edit style="display:grid;gap:8px"><div class="rp-row" style="justify-content:space-between;gap:8px"><span style="display:grid"><span class="cu-s">${esc(G('editT'))}</span><b style="font-size:18px">${esc(fmtName(E.o.shop || ''))}</b></span><b data-egot>${fmtNum(got)} ${esc(L('pcs'))}</b></div>
      ${E.lines.map((l, i) => { const pre = Math.max(0, l.qty - edMax(l)); return `<div class="cu-line"><div><b>${esc(l.d)}</b><div class="cu-s">${esc(dots(colName(l.c), szL(l.s)))}${pre ? ` <span class="pre">${fmtNum(pre)} ${esc(G('preO'))}</span>` : ''}</div></div>
        <div class="cu-step"><button data-estep="${i}" data-by="-1" aria-label="-">−</button><b style="min-width:28px;text-align:center">${fmtNum(l.qty)}</b><button data-estep="${i}" data-by="1" aria-label="+">+</button><button data-edel="${i}" aria-label="x">✕</button></div></div>`; }).join('')}
      <button class="btn-main big" data-esave ${same || !got ? 'disabled' : ''}>${esc(G('saveCh'))}</button></section>
      <b>${esc(G('addMore'))}</b><div class="cu-bar"><span class="cu-sqw sc"><input id="eq" class="cu-q" type="search" placeholder="${esc(L('search'))}" value="${esc(S.eq || '')}"><button type="button" class="cu-sqb" data-escan><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6"/></svg>${esc(G('scanS'))}</button></span></div>
      <div class="pl-grid" data-elist>${cut.map((x) => { const n = E.lines.filter((l) => l.d === x.d).reduce((a, l) => a + l.qty, 0); return designTile({ d: x.d, name: dots(fmtName(x.name || ''), x.cat || ''), pic: picOf(x), tint: tintOf(x), attr: `data-ecard="${esc(x.d)}"`,
        price: showPrice() && x.rate ? `<span class="pl-pr">${M(x.rate)}</span>` : '', corner: n ? `${fmtNum(n)} ${L('pcs')}` : '', cornerDark: false, tags: `<span class="chip">${fmtNum(offer(x).free)} ${esc(L('pcs'))}</span>` }); }).join('') || none()}</div>${moreBtn('edit', 40, rows.length)}`; };
  const editLog = (o) => (o.edits || []).length ? `<div class="cu-hist" data-elog>${o.edits.map((d) => `<b>${esc(G('editBy'))} ${esc(d.by || '')}</b> · ${esc(fmtDate(istDay(d.at)))}, ${esc(fmtTime(d.at))}\n${esc(d.what || '')}`).join('\n')}</div>` : '';
  const ordersHtml = (only) => {
    const real = viewReal(), staff = !only, q = (S.oq || '').trim().toLowerCase(), by = S.osort || 'new';
    const list = (S.orders || []).filter((o) => (!real || !o.test) && (only ? o.shop === only : true) && (only || stOk(o, S.st))
        && (!staff || !q || `${o.no || ''} ${o.shop || ''} ${o.city || ''} ${(o.lines || []).map((l) => l.d).join(' ')}`.toLowerCase().includes(q)))
      .sort((a, b) => by === 'old' ? String(a.at).localeCompare(String(b.at)) : by === 'big' ? (b.pcs || 0) - (a.pcs || 0) : by === 'az' ? String(a.shop).localeCompare(String(b.shop)) : String(b.at).localeCompare(String(a.at)));
    if (staff && S.ed) return editHtml();
    if (staff && S.fill) return fillHtml();
    if (staff && S.st === 'asks') return `${orderChips()}${asksHtml()}`;
    const todo = staff && S.td === 'choose' ? myToChoose() : [];
    const canCancel = (o) => o.status === 'Placed' && (self || sa || o.mine || (S.as && sa));
    return `${staff && host ? ordersHero() : ''}${staff ? todoCards() : ''}${todo.length ? `<section class="card" data-todo style="display:grid;gap:8px"><b>${esc(G('toChoose'))} · ${fmtNum(todo.length)}</b>${todo.map(({ o, e }) => `<div class="cu-line"><div><b>${esc(fmtName(o.shop || ''))}</b><div class="cu-s">${esc(dots(`${fmtNum(e.q)} ${e.unit === 'cartons' ? G('cartons') : L('pcs')}`, szText(e.sizes), e.note || ''))}${e.nudged ? ` <span class="pre">${esc(G('asked'))}</span>` : ''}${isLate(e) ? ` <span class="bad">${esc(G('late'))}</span>` : ''}</div></div><button class="btn-main" data-ofill="${esc(e.id)}" data-oo="${esc(o.id)}">${esc(G('choose'))}</button></div>`).join('')}</section>` : ''}${staff ? orderChips() + `<div class="cu-bar"><input id="oq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.oq || '')}">${sel('osort', by, [['new', 'sortNew'], ['old', 'sortOld'], ['big', 'sortBig'], ['az', 'sortAz']])}</div>
        <div class="cu-s">${fmtNum(list.length)} · ${fmtNum(list.reduce((a, o) => a + (Number(o.pcs) || 0), 0))} ${esc(L('pcs'))}</div>${sa ? checksHtml() : ''}` : ''}
      ${staff && host && list.length ? '<div class="pm-ogrid" data-pmogrid>' : ''}${list.map((o) => { const next = o.status === 'Placed' && sa ? ['approve', 'Approved'] : o.status === 'Approved' && canBook ? ['pack', 'Packed'] : o.status === 'Packed' && canBook ? ['dispatch', 'Dispatched'] : null;
        const opened = S.open === o.id, edit = staff && o.status === 'Placed' && sa;
        return listCard({ attr: ` data-oid="${esc(o.id)}"${opened ? ' data-oopened' : ''}`, title: `<button class="lc-t" data-oopen="${esc(o.id)}">${esc(only ? fmtDate(istDay(o.at)) : fmtName(o.shop))}</button>`,
          status: (o.test ? statusChip(L('test'), 'amber') : '') + statusChip(L(o.status) || o.status, o.status === 'Dispatched' ? 'green' : ['Rejected', 'Cancelled'].includes(o.status) ? 'red' : o.hold ? 'amber' : ''),
          main: next && staff ? `<button class="btn-main" data-oset="${esc(o.id)}" data-do="${next[0]}" ${next[0] === 'pack' && waitOpen(o).length ? 'disabled' : ''}>${esc(L(next[0]))}</button>` : !staff && canCancel(o) ? `<button data-oset="${esc(o.id)}" data-do="cancel">${esc(L('cancel'))}</button>` : '',
          menu: !staff ? menu('o' + o.id, [{ label: G('form'), attr: `data-opdf="${esc(o.id)}"` }]) : menu('o' + o.id, [{ label: G('form'), attr: `data-opdf="${esc(o.id)}"` }, { label: G('excel'), attr: `data-oxl="${esc(o.id)}"` }, /^Group G-/.test(o.note || '') ? { label: G('grpXl'), attr: `data-gxl="${esc(o.id)}"` } : null, canEdit(o) ? { label: G('editO'), attr: `data-oedit="${esc(o.id)}"` } : null, canBook && ['Placed', 'Approved'].includes(o.status) ? { label: BLW(), attr: `data-obill="${esc(o.id)}"` } : null, sa && ['Placed', 'Approved'].includes(o.status) ? { label: L('reject'), attr: `data-oset="${esc(o.id)}" data-do="reject"`, bad: true } : null,
            sa && !['Placed', 'Rejected', 'Cancelled'].includes(o.status) ? { label: L('stepBack'), attr: `data-oset="${esc(o.id)}" data-do="back"` } : null,
            canCancel(o) ? { label: L('cancel'), attr: `data-oset="${esc(o.id)}" data-do="cancel"`, bad: true } : null,
            !sa && canBook ? { label: L('ask'), attr: `data-ask="${esc(o.id)}" data-kind="order"` } : null]),
          sub: `<b style="color:var(--ink);font-weight:600">${dots(`${fmtNum(o.pcs != null ? o.pcs : (o.lines || []).reduce((a, l) => a + (Number(l.q) || 0), 0))} ${esc(L('pcs'))}`, showPrice() ? M(o.total) : '')}</b>`
            + ((t) => (t ? ' · ' + t : ''))(dots(waitOpen(o).length ? `<span class="pre" data-owait>${esc(G('waitSales'))}</span>` : '', (o.edits || []).length ? `<span class="pre" data-oedited>${esc(G('edited'))}</span>` : '', o.hold ? `<span class="pre">${esc(L('hold'))}</span>` : ''))
            + `<span class="cu-o2">${dots(`<span data-stamp>${esc(only ? fmtTime(o.at) : fmtStamp(o.at, ''))}</span>`, S.as || !o.by || o.by === 'customer' ? '' : `<span title="${esc(L('bookedBy'))}">${esc(fmtName(o.by_name || o.by))}</span>`, (() => { const bl = billingLines((S.bill || {})[o.id]); return bl ? `<span data-obline>${esc(bl.through)}</span>` : ''; })(), o.no && !o.test ? esc(o.no) : '', o.parcel ? esc(o.parcel) : '')}</span>` + (o.track ? ` <a href="${esc(o.track)}" target="_blank" rel="noopener">${esc(L('track'))}</a>` : '')
            + (host && !self ? thumbs(o) || `<div>${esc(summary(o))}</div>` : `<div>${esc(summary(o))}</div>`) + stepsHtml(o) + (o.reason && o.status === 'Rejected' ? `<div class="bad">${esc(o.reason)}</div>` : ''),
          extra: opened ? `<div class="lc-2">${[...(o.lines || [])].sort(lineSort).map((l) => `<div>${esc(dots(l.d, colName(l.c), szL(l.s)))} · ${edit ? `<input type="number" inputmode="numeric" min="0" step="1" data-lq="${esc(l.id)}" value="${l.q}" style="width:64px">` : fmtNum(l.q)} ${esc(L('pcs'))}${showPrice() ? ' · ' + M(l.rate) : ''}</div>`).join('')}${extrasHtml(o)}${(() => { const bl = staff ? billingLines((S.bill || {})[o.id]) : null; return bl ? `<div class="cu-kv" data-okv>${[[BLT(0), bl.through], [BLT(1), bl.bill], [BLT(2), bl.ship], [BLT(3), bl.transport]].filter((x) => x[1]).map(([k, v]) => `<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>` : ''; })()}${o.history ? `<div class="cu-hist"><b>${esc(L('history'))}</b>\n${esc(o.history)}</div>` : ''}${o.test || !o.history ? editLog(o) : ''}${staff ? dAsksHtml(o) : ''}<div class="rp-row" style="gap:8px;flex-wrap:wrap">${staff && canEdit(o) ? `<button class="btn-main" data-oedit="${esc(o.id)}">${esc(G('editO'))}</button>` : ''}<button data-opdf="${esc(o.id)}">${esc(G('form'))}</button><button data-oxl="${esc(o.id)}">${esc(G('excel'))}</button>${staff && canBook && !self && ['Placed', 'Approved', 'Packed'].includes(o.status) ? `<button data-oask="${esc(o.id)}" style="flex:1 1 100%">${esc(G('askCh'))}</button>` : ''}</div></div>` : '' }); }).join('')
        || none()}${staff && host && list.length ? '</div>' : ''}`;
  };

  // Google order filters: To approve · To pack · To dispatch · Dispatched · Closed · All (+ Open, Requests)
  const ST_OF = { open: ['Placed', 'Approved', 'Packed'], Placed: ['Placed'], Approved: ['Approved'], Packed: ['Packed'], Dispatched: ['Dispatched'], closed: ['Rejected', 'Cancelled'] };
  const stOk = (o, k) => k === 'all' || !ST_OF[k] || ST_OF[k].includes(o.status);
  // design photos of an order (premium look): one tile per design with its pieces; the photo guard shows NA when a photo will not open
  const thumbs = (o) => { const m = {}; (o.lines || []).forEach((l) => { if (Number(l.q) > 0) m[l.d] = (m[l.d] || 0) + Number(l.q); });
    return pmThumbs(Object.keys(m).map((d) => { const x = (S.shop || []).find((y) => y.d === d); return { d, q: fmtNum(m[d]), pic: x ? picOf(x) : '', tint: x ? tintOf(x) : '' }; })); };
  const ordersHero = () => { const all = liveO(), day = istDay(new Date().toISOString()), td = all.filter((o) => istDay(o.at) === day && !['Rejected', 'Cancelled'].includes(o.status));
    return pmHero({ small: `${PW('today')} · ${fmtDate(day)}`, title: PW('orders'), stats: [{ v: fmtNum(all.filter((o) => o.status === 'Placed').length), l: L('toApprove'), gold: true, attr: 'data-st="Placed"' },
      { v: fmtNum(all.filter((o) => o.status === 'Approved').length), l: L('toPack'), attr: 'data-st="Approved"' }, { v: fmtNum(td.reduce((a, o) => a + (Number(o.pcs) || 0), 0)), l: PW('pcsToday') },
      showPrice() ? { v: fmtMoney(td.reduce((a, o) => a + (Number(o.total) || 0), 0), { short: true }), l: PW('valToday'), gold: true } : null] }); };
  const summary = (o) => { const m = {}; (o.lines || []).forEach((l) => { if (Number(l.q) > 0) m[l.d] = (m[l.d] || 0) + Number(l.q); }); const k = Object.keys(m); return k.slice(0, 4).map((d) => `${d} × ${m[d]}`).join(' · ') + (k.length > 4 ? ` · +${fmtNum(k.length - 4)}` : ''); };
  const orderChips = () => { const all = (S.orders || []).filter((o) => !viewReal() || !o.test), n = (k) => all.filter((o) => stOk(o, k)).length;
    return `<div class="cu-chips">${[['open', 'open'], ['Placed', 'toApprove'], ['Approved', 'toPack'], ['Packed', 'toDispatch'], ['Dispatched', 'Dispatched'], ['closed', 'closed'], ['all', 'all'], canBook ? ['asks', 'asks'] : null].filter(Boolean)
      .map(([k, w]) => `<button class="chip${S.st === k ? ' on' : ''}" data-st="${k}">${esc(L(w))}<small>${k === 'asks' ? (S.asks ? S.asks.filter((q) => q.act).length : '') : n(k)}</small></button>`).join('')}</div>`; };
  const checksHtml = () => { const c = (S.checks || []).filter((x) => Number(x.n) > 0); if (!S.checks) return '';
    return c.length ? `<section class="card" data-checks><h3>${esc(L('checks'))}</h3>${c.map((x) => `<div class="cu-row"><span>${esc(L(x.k))}${x.list ? `<div class="cu-s">${esc(x.list)}</div>` : ''}</span><span><b>${fmtNum(x.n)}</b></span></div>`).join('')}</section>` : ''; };
  const asksHtml = () => !S.asks ? skel() : S.asks.map((q) => listCard({ title: `<span class="lc-t">${esc(q.info || q.ref)}</span>`,
    status: statusChip(L(q.status) || q.status, q.status === 'Approved' ? 'green' : q.status === 'Rejected' ? 'red' : q.status === 'Pending' ? 'amber' : ''),
    main: q.act ? `<button class="btn-main" data-qd="${esc(q.id)}" data-do="approve">${esc(L('approve'))}</button>` : '',
    menu: q.status === 'Pending' ? menu('q' + q.id, [q.act ? { label: L('reject'), attr: `data-qd="${esc(q.id)}" data-do="reject"`, bad: true } : null,
      q.mine ? { label: L('withdraw'), attr: `data-qd="${esc(q.id)}" data-do="withdraw"` } : null]) : '',
    sub: esc(dots(L(q.field) || q.field, q.old && q.new ? `${L(q.old) || q.old} → ${L(q.new) || q.new}` : q.new || '', q.reason || '', q.by, `${fmtDate(istDay(q.at))}, ${fmtTime(q.at)}`, q.note || '')) })).join('') || none();
  // one customer: the same parts the customer sees (Shop only when viewing as them)
  const lines = (rows, f) => rows && rows.length ? rows.map(f).join('') : `<p class="muted">${esc(L('none'))}</p>`;
  // the customer's own app: one button to their own details (people, transport, GST …). Never shown to staff viewing a customer.
  // ROLES (6 Dec): a person of the shop is the Owner, a Purchaser or Accounts. The server refuses what a role may not do
  // (customer.role_gate); here the tabs they cannot use are simply not shown. Staff and the Owner see everything as before.
  const roleOK = (k) => !self || !S.role || !!S.role[k];
  const myPplBtn = () => (self && S.role && S.role.owner ? `<button data-mypeople style="width:100%;min-height:48px;border-radius:14px;background:var(--card);border:1px solid var(--edge);font-weight:600;color:var(--maroon)">${esc(myPeopleWord())}</button>` : '');
  const myDetBtn = () => (self && roleOK('owner') ? `<button class="btn-main" data-mydet style="width:100%;min-height:48px">${esc(({ en: 'My details', hi: 'मेरी जानकारी', bn: 'আমার তথ্য' })[lang()] || 'My details')}</button>` : '');
  // ACCOUNT, new look (Ankit 6 Dec, mock approved): one card with the three numbers, two big buttons, bills by age, open bills, downloads.
  // The same screen for the customer and for staff looking at that customer.
  const AW = ({ en: { over: 'Overdue', old: 'Oldest bill', byAge: 'Bills by age', lateD: 'days late', dl: 'Downloads', credit: 'In your credit', clear: 'All paid up', ledgerAsOf: 'By ledger, up to', unmatched: 'Payments received, not yet matched to bills', recentBills: 'Recent bills, not yet in the dues report', yrB: 'All bills', ordB: 'My orders', d1: '0–30 days', d2: '31–60', d3: '61–90', d4: '90+' },
    hi: { over: 'बकाया', old: 'सबसे पुराना बिल', byAge: 'बिल की उम्र', lateD: 'दिन देर', dl: 'डाउनलोड', credit: 'आपके जमा में', clear: 'कुछ बाकी नहीं', ledgerAsOf: 'खाते के अनुसार, तक', unmatched: 'मिले भुगतान, अभी बिल से नहीं मिलाए', recentBills: 'हाल के बिल, अभी बकाया रिपोर्ट में नहीं', yrB: 'सभी बिल', ordB: 'मेरे ऑर्डर', d1: '0–30 दिन', d2: '31–60', d3: '61–90', d4: '90+' },
    bn: { over: 'বাকি', old: 'সবচেয়ে পুরনো বিল', byAge: 'বিলের বয়স', lateD: 'দিন দেরি', dl: 'ডাউনলোড', credit: 'আপনার জমায়', clear: 'সব পরিশোধ', ledgerAsOf: 'খাতা অনুযায়ী, পর্যন্ত', unmatched: 'পাওয়া পেমেন্ট, এখনও বিলের সাথে মেলানো হয়নি', recentBills: 'সাম্প্রতিক বিল, এখনও বাকি রিপোর্টে নেই', yrB: 'সব বিল', ordB: 'আমার অর্ডার', d1: '০–৩০ দিন', d2: '৩১–৬০', d3: '৬১–৯০', d4: '৯০+' } })[lang()] || {};
  const ACSS = `<style>.ac-hero{border-radius:22px;padding:18px;background:linear-gradient(150deg,var(--maroon-2),var(--maroon-deep));color:var(--on-brand);display:grid;gap:2px}.ac-hero.soft{background:linear-gradient(150deg,var(--green),var(--green))}.ac-hero .k{font-size:13px;opacity:.85}.ac-hero .v{font-size:28px;font-weight:700}
.ac-3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}.ac-3 div{background:rgba(255,255,255,.12);border-radius:14px;padding:10px;min-width:0}.ac-3 b{display:block;font-size:17px}.ac-3 span{font-size:11.5px;opacity:.85}
.ac-act{display:flex;gap:8px;flex-wrap:wrap}.ac-act button{flex:1 1 40%;min-height:50px;border-radius:14px;font-weight:700;font-size:15px}.ac-act button:not(.btn-main){background:var(--card);border:1px solid var(--edge);color:var(--maroon)}
.ac-card{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;display:grid;gap:8px}.ac-age{display:flex;height:12px;border-radius:99px;overflow:hidden}.ac-age i{display:block}
.ac-lg{display:flex;gap:4px 12px;flex-wrap:wrap;font-size:12.5px;color:var(--mute)}.ac-lg em{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px}
.ac-recon{display:flex;justify-content:space-between;gap:10px;align-items:center;background:var(--ivory);border:1px solid var(--edge);border-radius:12px;padding:10px 12px;font-size:13px;color:var(--ink-2);margin-top:2px}.ac-recon b{color:var(--ink);font-variant-numeric:tabular-nums}
.ac-bill{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--gold-tint)}.ac-bill:first-child{border-top:0}.ac-bill span{display:grid;gap:1px}.ac-bill b{font-size:14.5px}.ac-bill small{color:var(--mute);font-size:12.5px}.ac-bill .n{text-align:right}.ac-bill .bad{color:var(--red);font-weight:600}
.ac-sec{font-size:13px;font-weight:700;color:var(--mute);margin:6px 2px 0}</style>`;
  const acctHtml = () => { const a = S.acct; if (!a) return skel() + myDetBtn() + myPplBtn();
    const B = a.bills || [], late = B.filter((b) => b.late), over = late.reduce((t, b) => t + Number(b.amount || 0), 0), old = B.reduce((m, b) => Math.max(m, Number(b.days || 0)), 0);
    const bk = [0, 0, 0, 0]; B.forEach((b) => { const d = Number(b.days || 0); bk[d <= 30 ? 0 : d <= 60 ? 1 : d <= 90 ? 2 : 3] += Number(b.amount || 0); });
    const bt = bk.reduce((x, y) => x + y, 0) || 1, AC = ['#1F6B3A', '#B08D57', '#C96F2B', '#A32B1F'];
    const fl = !!a.from_ledger, due = Number(a.due || 0);   // fl: amount + transactions come from the real Expand ledger (7 Dec), so the Bills-Receivable aging is hidden to avoid two different numbers on one screen
    const heroK = due < 0 ? AW.credit : due > 0 ? L('toPay') : AW.clear, heroV = M(Math.abs(due));
    const asLine = fl ? (a.ledger_to ? `${AW.ledgerAsOf} ${fmtDate(a.ledger_to)}` : '') : (a.as_on ? `${L('asOn')} ${fmtDate(a.as_on)}` : '');
    return ACSS + myDetBtn() + myPplBtn() + `<div class="ac-hero${due > 0 ? '' : ' soft'}" data-ahero><span class="k">${esc(heroK)}</span><span class="v">${esc(heroV)}</span>
        ${fl ? '' : `<div class="ac-3"><div><b>${fmtNum(B.length)}</b><span>${esc(L('openBills'))}</span></div><div><b>${M(over)}</b><span>${esc(AW.over)}</span></div><div><b>${old ? `${fmtNum(old)} ${esc(L('days'))}` : '–'}</b><span>${esc(AW.old)}</span></div></div>`}</div>
      ${asLine ? `<div class="cu-s">${esc(asLine)}</div>` : ''}${a.hold ? `<div class="muted">${esc(L('hold'))} · ${esc(L('holdOff'))}</div>` : ''}
      ${fl && Math.abs(Number(a.bills_total || 0) - due) > 1000 ? `<div class="ac-recon">${esc(Number(a.bills_total || 0) > due ? AW.unmatched : AW.recentBills)}<b>${M(Math.abs(Number(a.bills_total || 0) - due))}</b></div>` : ''}
      <div class="ac-act"><button class="btn-main" data-stmt>${esc(L('statement'))} · ${esc(L('pdf'))}</button>${self ? '' : `<button data-card>${esc(L('card'))}</button>`}</div>
      ${!fl && B.length ? `<div class="ac-card" data-acage><b>${esc(AW.byAge)}</b><div class="ac-age">${bk.map((v, x) => (v ? `<i style="width:${(100 * v / bt).toFixed(1)}%;background:${AC[x]}"></i>` : '')).join('')}</div>
        <div class="ac-lg">${bk.map((v, x) => (v ? `<span><em style="background:${AC[x]}"></em>${esc(AW['d' + (x + 1)])} ${M(v)}</span>` : '')).join('')}</div></div>
      <div class="ac-sec">${esc(L('bills'))}</div><div class="ac-card">${B.map((b) => `<div class="ac-bill"><span><b>${esc(b.bill)}</b><small>${esc(dots(fmtDate(b.date), b.due ? `${L('dueOn')} ${fmtDate(b.due)}` : ''))}</small></span><span class="n"><b>${M(b.amount)}</b><small class="${b.late ? 'bad' : ''}">${fmtNum(b.days)} ${esc(L('days'))}${b.late ? ` · ${esc(L('late'))}` : ''}</small></span></div>`).join('')}</div>` : ''}
      <div class="ac-sec">${esc(AW.dl)}</div><div class="ac-card" data-acdl>${[['data-stmt2', L('statement')], (a.all_bills || []).length ? ['data-allbills', `${AW.yrB} · ${fmtNum(a.all_bills.length)}`] : null, ['data-ordpdf', AW.ordB]].filter(Boolean).map(([at, n]) => `<div class="ac-bill" style="align-items:center"><span><b>${esc(n)}</b></span><button class="btn-main" ${at} style="min-height:42px;padding:0 16px;border-radius:11px">${esc(L('pdf'))}</button></div>`).join('')}</div>
      ${self ? `<div class="ac-act"><button data-chpin>${esc(L('chPin'))}</button><button data-out>${esc(L('signOut'))}</button></div>` : ''}
      ${(a.entries || []).length ? `<section class="card"><h3>${esc(L('statement'))}</h3>${a.entries.slice(0, 120).map((e) => `<div class="cu-row"><span>${esc(dots(fmtDate(e.date), L(e.type) || e.type, e.no || '', e.pcs ? `${fmtNum(e.pcs)} ${L('pcs')}` : ''))}</span><span class="${e.cr ? 'ok' : ''}">${e.dr ? M(e.dr) : '− ' + M(e.cr)}</span></div>`).join('')}</section>` : ''}
      ${(a.all_bills || []).length ? `<section class="card"><h3>${esc(L('allBills'))}</h3>${lines(a.all_bills, (b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill, `${fmtNum(b.pcs)} ${L('pcs')}`))} · ${M(b.amount)}</div>`)}</section>` : ''}
      ${(a.returns || []).length ? `<section class="card"><h3>${esc(L('rets'))}</h3>${lines(a.returns, (b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill, `${fmtNum(b.pcs)} ${L('pcs')}`))} · ${M(b.amount)}</div>`)}</section>` : ''}
      ${(a.paid || []).length ? `<section class="card"><h3>${esc(L('paid'))}</h3>${lines(a.paid, (p) => `<div class="ag-todo">${esc(fmtDate(p.date))} · ${M(p.amount)}</div>`)}</section>` : ''}`; };
  const parcelsHtml = () => !S.parcels ? skel() : S.parcels.map((p) => listCard({
    title: `<span class="lc-t">${esc(p.waiting ? `${L('ord')} ${p.order || ''}` : dots(p.courier || '', p.no || ''))}</span>`,
    status: (p.test ? statusChip(L('test'), 'amber') : '') + (!p.done && !p.waiting && p.exp && p.exp < istDay(new Date().toISOString()) ? statusChip(L('late'), 'red') : '') + statusChip(L(p.status) || p.status || '', p.done ? 'green' : p.waiting ? 'amber' : ''),
    main: p.track ? `<a class="btn-main" href="${esc(p.track)}" target="_blank" rel="noopener">${esc(L('track'))}</a>` : '',
    sub: esc(dots(fmtDate(p.sent), !p.waiting && p.order ? `${L('ord')} ${p.order}` : '', p.exp && !p.done ? `${L('expected')} ${fmtDate(p.exp)}` : '', p.boxes ? `${fmtNum(p.boxes)} box` : '')) })).join('') || none();
  const insHtml = () => { const i = S.ins; if (!i) return skel();
    const yr = i.years || [], mo = (i.months || []).slice(0, 12), sz = Object.entries(i.sizes || {}).sort((a, b) => b[1] - a[1]), g = i.growth || {}, av = i.avg || {}, ct = i.counter || {};
    const amt = (o) => o.bv != null ? o.bv : o.amt, pq = (o) => o.bq != null ? o.bq : o.pcs, money = (v) => (showPrice() ? M(v || 0) : '');
    const row = (l, r) => `<div class="cu-row"><span>${l}</span><span>${r}</span></div>`;
    const tap = (d) => `<button class="chip" ${(canBook && !S.as) || self ? '' : 'disabled'} data-goshop="${esc(d)}">${esc(d)}</button>`;
    const up = self || (sa && S.as);
    const u = S.sum || {}, ag = u.age || {}, agT = (ag.a30 || 0) + (ag.a60 || 0) + (ag.a90 || 0) + (ag.a90p || 0) || 1;
    const AGE = [['a30', 'd30', '#2F6B4F'], ['a60', 'd60', '#C99A2E'], ['a90', 'd90', '#D9772B'], ['a90p', 'd90p', '#A3302B']];
    const mx = Math.max(1, ...(u.months || []).map((m) => m.v || 0));
    const top = !S.sum ? skel(2) : !u.books ? `<div class="card">${esc(L('noBooks'))}</div>` : `
      <div class="cu-hero" data-hero><span class="k">${esc(L('toPay'))}</span><span class="v">${M(u.due || 0)}</span>
        <span class="s">${[u.open_bills ? `${fmtNum(u.open_bills)} ${L('openBills')}` : '', u.oldest_days ? T('oldestD', fmtNum(u.oldest_days)) : '', u.upto ? `${L('booksTo')} ${fmtMonth(u.upto, 'year')}` : ''].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')}</span></div>
      ${u.due > 0 ? `<section class="card"><h3>${esc(L('ageing'))}</h3><div class="cu-agebar">${AGE.map(([k, , c]) => ag[k] ? `<i style="width:${(100 * ag[k] / agT).toFixed(1)}%;background:${c}"></i>` : '').join('')}</div>
        <div class="cu-age">${AGE.map(([k, w, c]) => `<div><span><em style="background:${c}"></em>${esc(L(w))}</span><b>${M(ag[k] || 0)}</b></div>`).join('')}</div></section>` : ''}
      <section class="card" data-glance><h3>${esc(L('glance'))} · ${esc(u.fy || '')}</h3><div class="cu-glance">
        <div><span>${esc(L('opening'))}</span><b>${M(u.fy_open || 0)}</b></div><div><span>+ ${esc(L('billsW'))}</span><b>${M(u.fy_bills || 0)}</b></div>
        <div><span>− ${esc(L('returnsW'))}</span><b>${M(u.fy_returns || 0)}</b></div><div><span>− ${esc(L('paymentsW'))}</span><b>${M(u.fy_paid || 0)}</b></div>
        <div><span>= ${esc(L('closingW'))}</span><b>${M(u.fy_close || 0)}</b></div></div></section>
      ${(u.months || []).some((m) => m.v) ? `<section class="card"><h3>${esc(L('buying12'))}</h3><div class="cu-bars" data-bars>${(u.months || []).map((m) => `<div title="${esc(fmtMonth(m.m, 'year'))} · ${M(m.v || 0)} · ${fmtNum(m.q || 0)} ${esc(L('pcs'))}"><i class="${m.v ? '' : 'z'}" style="height:${Math.max(2, Math.round(74 * (m.v || 0) / mx))}px"></i><small>${esc(fmtMonth(m.m).slice(0, 3))}</small></div>`).join('')}</div></section>` : ''}
      <div class="cu-kpi">
        <div><span>${esc(L('avgBuy'))}</span><b>${dash(u.avg_month, M)}</b></div>
        <div><span>${esc(L('retPct'))}</span><b>${dash(u.ret_pct, (v) => `${fmtNum(v)}%`)}</b></div>
        <div><span>${esc(L('daysPay'))}</span><b>${dash(u.pay_days, (v) => `${fmtNum(v)} ${L('days')}`)}</b>${u.on_time != null ? `<span>${esc(T('onTimeN', u.on_time_days || 30))} · ${fmtNum(u.on_time)}%</span>` : ''}</div>
        <div><span>${esc(L('lastOrder'))}</span><b>${dash(u.last_order, fmtDate)}</b></div>
        ${u.last_fy_buy ? `<div><span>${esc(L('lastFyW'))} · ${esc(u.last_fy)}</span><b>${M(u.last_fy_buy)}</b>${u.same_days_last ? `<span>${esc(L('sameDays'))} ${M(u.same_days_last)}</span>` : ''}</div>` : ''}
      </div>`;
    const sp = i.speed || {}, F = S.file, FD = S.fileDone, span = (a, b) => (a ? (a === b || !b ? fmtDate(a) : `${fmtDate(a)} – ${fmtDate(b)}`) : '');
    const fileCard = F ? `<section class="card" data-filecard><h3>${esc(L('fFound'))} · ${esc(F.name)}</h3>
        <div class="cu-s">${esc(dots(L(F.kind === 'in' ? 'fGoodsIn' : 'counter'), `${fmtNum(F.read)} ${L('fRows')}`, `${fmtNum(F.pcs)} ${L('pcs')}`, span(F.from, F.to) || L('fNoDate'), F.times ? L('fTimes') : ''))}</div>
        ${F.rows.slice(0, 5).map((x) => row(esc(x.sku || x.design), esc(dots(`${fmtNum(x.qty)} ${L('pcs')}`, x.date || x.recv || x.rack ? fmtDate(x.date || x.recv || x.rack) : '', x.time || '')))).join('')}
        <div class="rp-row"><button class="btn-main" data-filesave>${esc(L('saveB'))}</button><button data-filecancel>${esc(L('cancelW'))}</button></div></section>`
      : FD ? `<section class="card" data-filedone><h3>${esc(L('fSaved'))} ✓ · ${esc(FD.name)}</h3><div class="cu-s">${esc(dots(`${fmtNum(FD.rows)} ${L('fRows')}`, `${fmtNum(FD.pcs)} ${L('pcs')}`, span(FD.from, FD.to), FD.skipped ? T('fLeft', fmtNum(FD.skipped)) : ''))}</div>
        <div class="rp-row"><button data-filexl>${esc(L('fXl'))}</button></div></section>` : '';
    const dw = sp.dow || [], bd = dw.length && Math.max(...dw) > 0 ? dw.indexOf(Math.max(...dw)) : -1, hrs = sp.hours || [], bh = hrs.length ? hrs.reduce((a, b) => (b.q > a.q ? b : a)) : null;
    const hr = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`, dy = (v) => T('spDaysN', fmtNum(v));
    const kp = (k, v, f) => (v == null ? '' : `<div><span>${esc(L(k))}</span><b>${esc(f(v))}</b></div>`);
    const spHtml = sp.has ? `<section class="card" data-speed><h3>${esc(L('spTitle'))}</h3>
        <div class="cu-kpi">${kp('spDays', sp.days, dy)}${kp('sp30', sp.d30, (v) => `${fmtNum(v)}%`)}${kp('spTransit', sp.transit, dy)}${kp('spShelf', sp.shelf, dy)}${kp('spRack', sp.rack_sale, dy)}
          ${bd >= 0 ? `<div><span>${esc(L('spBestDay'))}</span><b>${esc((DOWN[lang()] || DOWN.en)[bd])}</b></div>` : ''}${bh ? `<div><span>${esc(L('spBestHour'))}</span><b>${esc(`${hr(bh.h)} – ${hr((bh.h + 1) % 24)}`)}</b></div>` : ''}</div>
        ${(sp.fast || []).length ? `<h3>${esc(L('spFast'))}</h3>${sp.fast.map((x) => row(tap(x.d), esc(dots(dy(x.days), `${fmtNum(x.pcs)} ${L('pcs')}`)))).join('')}` : ''}
        ${(sp.slow || []).length ? `<h3>${esc(L('spSlow'))}</h3>${sp.slow.map((x) => row(esc(x.d), esc(dots(dy(x.days), `${L('withYou')} ${fmtNum(x.with)}`)))).join('')}` : ''}
        ${(sp.files || []).length ? `<h3>${esc(L('spFiles'))}</h3>${sp.files.slice(0, 4).map((x) => row(esc(x.file || ''), esc(dots(fmtDate(x.at), `${fmtNum(x.rows)} ${L('fRows')}`)))).join('')}` : ''}</section>` : '';
    return `<div class="cu-ins">${top}${fileCard}${spHtml}
      ${(i.again || []).length ? `<section class="card"><h3>${esc(L('again'))}</h3><div class="chips">${i.again.map(tap).join('')}</div></section>` : ''}
      ${(i.like || []).length ? `<section class="card"><h3>${esc(L('like'))}</h3><div class="chips">${i.like.map(tap).join('')}</div></section>` : ''}
      ${(i.designs || []).length ? `<section class="card"><h3>${esc(L('top'))}</h3>${lines(i.designs, (x) => row(esc(x.d), dots(`${fmtNum(x.pcs)} ${esc(L('pcs'))}`, showPrice() ? M(x.amt) : '') + (x.ret ? ` · <span class="bad">${esc(L('rets'))} ${fmtNum(x.ret)}</span>` : '')))}</section>` : ''}
      ${(i.returned || []).length ? `<section class="card"><h3>${esc(L('returned'))}</h3>${i.returned.map((x) => row(esc(x.d), `${fmtNum(x.pcs)} ${esc(L('pcs'))}`)).join('')}</section>` : ''}
      ${sz.length ? `<section class="card"><h3>${esc(L('sizes'))}</h3><div class="chips">${sz.map(([s, q]) => `<span class="chip">${esc(s)} · ${fmtNum(q)}</span>`).join('')}</div></section>` : ''}
      ${(ct.designs || []).length || up ? `<section class="card"><h3>${esc(L('counter'))}</h3>${ct.from ? `<div class="cu-s">${esc(dots(fmtDate(ct.from), fmtDate(ct.to), `${L('sold')} ${fmtNum(ct.sold)} ${L('pcs')}`))}</div>` : ''}
        ${(ct.designs || []).slice(0, 30).map((x) => row(esc(x.d), esc(dots(`${L('kept')} ${fmtNum(x.kept)}`, `${L('sold')} ${fmtNum(x.sold)}`, `${L('withYou')} ${fmtNum(x.with)}`)))).join('')}
        ${up ? `<label class="btn-main" style="justify-self:start;cursor:pointer">${esc(L('upload'))}<input type="file" data-counter accept=".xlsx,.xls,.csv,.txt,.tsv,.pdf,.htm,.html,image/*" hidden></label><div class="cu-s">${esc(L('upHelp'))}</div>` : ''}</section>` : ''}</div>`; };
  // Google WhatsApp text for a new PIN (staff send it themselves; nothing is sent by the app)
  const WA = { en: `Namaste {name}! Your Ruh Customer App is ready. See our designs, place orders, check your account and parcels.\nOpen: {url}\nMobile: {mobile}\nPIN: {pin}`,
    hi: `नमस्ते {name}! आपका Ruh ग्राहक ऐप तैयार है। हमारे डिज़ाइन देखें, ऑर्डर दें, अपना खाता और पार्सल देखें।\nखोलें: {url}\nमोबाइल: {mobile}\nपिन: {pin}`,
    bn: `নমস্কার {name}! আপনার Ruh গ্রাহক অ্যাপ তৈরি। আমাদের ডিজাইন দেখুন, অর্ডার দিন, খাতা ও পার্সেল দেখুন।\nখুলুন: {url}\nমোবাইল: {mobile}\nপিন: {pin}` };
  const waText = (c, x) => (WA[lang()] || WA.en).replace('{name}', fmtName(c.n || '')).replace('{url}', location.origin + '/c/')   /* the customer's own door (6 Dec) */
    .replace('{mobile}', x.mobile || '').replace('{pin}', x.pin || '');
  const custHtml = () => {
    const c = byId(S.see), subs = [S.as ? 'shop' : '', 'orders', canAcct ? 'acct' : '', 'parcels', canAcct ? 'ins' : ''].filter(Boolean);
    if (!subs.includes(S.sub)) S.sub = subs[0];
    const waMsg = S.pinShow ? waText(c, S.pinShow) : '';
    const pinCard = S.pinShow && S.pinShow.id === c.id ? `<div class="card" data-pincard><b>${esc(L('pinIs'))}</b>${S.pinShow.test ? statusChip(L('test'), 'amber') : ''}<div class="cu-pin">${esc(S.pinShow.pin)}</div><div class="cu-s">${esc(S.pinShow.mobile)}</div>
      <div class="cu-hist">${esc(waMsg)}</div><div class="rp-row"><button data-copy>${esc(L('copyMsg'))}</button>${S.pinShow.test ? '' : `<a class="btn-main" href="https://wa.me/91${esc(S.pinShow.mobile)}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">${esc(L('wa'))}</a>`}</div></div>` : '';
    const head = self ? '' : S.as ? `<div class="cu-as" data-asbar><span>${esc(L('viewing'))} <b>${esc(fmtName(c.n || ''))}</b></span><button data-exitas>${esc(L('exit'))}</button></div>`
      : `<button class="cu-back" data-unsee>← ${esc(L('back'))}</button>${c.grade ? `<div class="pm-grline">${pmGradeBig(c.grade, L('grade'))}<span>${esc(fmtName(c.n || ''))}</span></div>` : ''}${listCard({ title: `<b class="lc-t">${esc(fmtName(c.n || ''))}</b>`,
        status: (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.active ? '' : c.off ? statusChip(L('off'), 'red') : statusChip(L('noMob'))),
        main: canBook && bookable(c) ? `<button class="btn-main" data-cust="${esc(c.id)}">${esc(L('book'))}</button>` : '',
        menu: canAcct ? menu('c' + c.id, [va ? { label: L('viewAs'), attr: 'data-as' } : null, { label: L('sendPin'), attr: 'data-pin' },
          sa ? { label: c.off ? L('swOn') : L('swOff'), attr: `data-sw="${c.off ? 'on' : 'off'}"`, bad: !c.off } : null,
          !sa && !c.off ? { label: L('ask'), attr: `data-ask="${esc(c.id)}" data-kind="cust"` } : null]) : '',
        sub: esc(dots(fmtName(c.city || ''), c.agent || '')) })}${pinCard}`;
    const body = S.sub === 'shop' ? (S.tab === 'cart' ? cartHtml() : !S.shop ? skel() : shopHtml())
      : S.sub === 'acct' ? acctHtml() : S.sub === 'parcels' ? parcelsHtml() : S.sub === 'ins' ? insHtml()
        : ordersHtml(c.n) + (self && !roleOK('money') ? `<div class="rp-row" data-pinrow style="margin-top:10px"><button data-chpin>${esc(L('chPin'))}</button><button data-out>${esc(L('signOut'))}</button></div>` : '');   // a Purchaser has no Account tab: his own PIN and Sign out sit under his orders
    return `${head}${self || S.as ? '' : `<div class="rp-row" data-oneseg>${host ? `<button class="chip" data-onecalls>${esc(host.w('calls'))}</button>` : ''}${subs.map((k) => `<button class="chip${S.sub === k ? ' on' : ''}" data-sub="${k}">${esc(L(k))}</button>`).join('')}${host && c.key ? `<button class="chip" data-card>${esc(host.w('card'))}</button>` : ''}</div>`}${body}`;
  };
  const CF = { on: (c) => c.active, nomob: (c) => !c.mobile, off: (c) => !c.active && !!c.mobile, '': () => true };
  const custsHtml = () => { if (S.see) return custHtml();
    const all = S.clients || [], f = CF[S.cf || ''] || CF[''], by = S.csort || 'az';
    const rows = findCust(S.cq.trim().toLowerCase()).filter(f).sort((a, b) => by === 'login' ? String(b.last || '').localeCompare(String(a.last || '')) : by === 'new' ? String(b.added || '').localeCompare(String(a.added || '')) : String(a.n).localeCompare(String(b.n)));
    return `<div class="cu-chips">${[['on', 'withAccess'], ['nomob', 'noMob'], ['off', 'swOffd'], ['', 'all']].map(([k, w]) => `<button class="chip${(S.cf || '') === k ? ' on' : ''}" data-cf="${k}">${esc(L(w))}<small>${all.filter(CF[k]).length}</small></button>`).join('')}</div>
    <div class="cu-bar"><input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">${sel('csort', by, [['az', 'sortAz'], ['login', 'sortLogin'], ['new', 'sortNew']])}</div>
    <div data-clist>${rows.slice(0, lim('custs', 100)).map((c) => custRow(c, 'data-see')).join('') + moreBtn('custs', 100, rows.length) || none()}</div>`; };
  const balHtml = () => (host ? host.pair('bal') : '') + balBody();
  const balBody = () => { if (!S.bal) return skel();
    const k = S.cq.trim().toLowerCase(), list = S.bal.filter((b) => !k || `${b.n} ${b.city || ''}`.toLowerCase().includes(k));
    return `${stats([{ label: L('due'), q: fmtMoney(S.bal.reduce((a, b) => a + (Number(b.due) || 0), 0), { short: true }) }, { label: L('custN'), q: S.bal.length },
      { label: L('over90'), q: fmtMoney(S.bal.reduce((a, b) => a + (Number(b.over90) || 0), 0), { short: true }), hideZero: true }])}
      <input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">
      <div data-clist>${list.slice(0, lim('bal', 80)).map((b) => listCard({ title: b.in_app === false ? `<span class="lc-t">${esc(fmtName(b.n))}</span>` : `<button class="lc-t" data-see="${esc(b.id)}">${esc(fmtName(b.n))}</button>`,
        status: (b.in_app === false ? statusChip(L('notInApp')) : '') + (b.grade && b.grade !== 'New' ? statusChip(`${L('grade')} ${b.grade}`) : '') + (b.hold ? statusChip(L('hold'), 'amber') : ''), main: `<b>${M(b.due)}</b>`,
        sub: esc(dots(fmtName(b.city || ''), b.old ? `${L('oldest')} ${fmtNum(b.old)} ${L('days')}` : '', b.paid ? `${L('paid')} ${fmtDate(b.paid)}` : ''))
          // the Payment contact from the customer card (Ankit 6 Dec): who to call for money, one tap
          + (b.pay && b.pay.name ? `<br><span data-paywho>${esc(({ en: 'Payment', hi: 'पेमेंट', bn: 'পেমেন্ট' })[lang()] || 'Payment')}: <b>${esc(fmtName(b.pay.name))}</b>${b.pay.phone ? ` <a href="tel:${esc(String(b.pay.phone).replace(/[^0-9+]/g, ''))}" style="color:var(--maroon);font-weight:600;text-decoration:none">${esc(b.pay.phone)}</a>` : ''}</span>` : '') })).join('') + moreBtn('bal', 80, list.length) || none()}</div>`; };

  const setHtml = () => { const s = S.set || {}, cn = Object.entries(s.colours || {}).map(([k, v]) => `${k} = ${v}`).join('\n');
    return `<section class="card" data-setform><label class="rp-row"><input type="checkbox" name="Show Prices" ${s.prices !== false ? 'checked' : ''}> ${esc(L('showPrices'))}</label>
      <label class="rp-row"><input type="checkbox" name="Auto Dispatch" ${s.auto !== false ? 'checked' : ''}> ${esc(L('autoDisp'))}</label>
      <label class="cu-s">${esc(L('minOrder'))}<input name="Minimum Order Amount" inputmode="numeric" value="${esc(String(s.min || 0))}"></label>
      <label class="cu-s">${esc(L('fewAt'))}<input name="Few Left At" inputmode="numeric" value="${esc(String(s.few || 3))}"></label>
      <label class="cu-s">${esc(L('shopNote'))}<input name="Shop Note" maxlength="200" value="${esc(s.note || '')}"></label>
      <label class="cu-s">${esc(L('colourNames'))}<textarea class="cu-ta" name="Colour Names">${esc(cn)}</textarea></label>
      <button class="btn-main big" data-setsave>${esc(L('saveB'))}</button></section>`; };
  const loginsHtml = () => `${host ? host.pair('logins') : ''}<div class="cu-chips">${['live', 'signups', 'newShop', 'settings', 'checks'].map((k) => `<button class="chip${S.sup === k ? ' on' : ''}" data-sup="${k}">${esc(L(k))}</button>`).join('')}</div>
    ${S.sup === 'settings' ? setHtml() : S.sup === 'checks' ? (!S.checks ? skel() : (S.checks.filter((x) => Number(x.n) > 0).length ? checksHtml() : `<div class="card">${esc(L('allClear'))}</div>`)) : S.sup === 'newShop' ? `<section class="card" data-newshop><input name="name" placeholder="${esc(L('shopName'))}"><input name="mobile" type="tel" inputmode="numeric" maxlength="10" placeholder="${esc(L('mobile'))}">
      <input name="city" placeholder="${esc(L('city'))}"><button class="btn-main big" data-mkshop>${esc(L('saveB'))}</button></section>`
    : S.sup === 'signups' ? (!S.sups ? skel() : S.sups.map((g) => listCard({ title: `<span class="lc-t">${esc(fmtName(g.shop))}</span>`,
        status: (g.test ? statusChip(L('test'), 'amber') : '') + statusChip(g.status === 'Waiting' ? L('waiting') : g.status, g.status === 'Approved' ? 'green' : g.status === 'Rejected' ? 'red' : ''),
        main: g.test && g.status === 'Waiting' ? `<button class="btn-main" data-sud="${esc(g.id)}" data-do="approve">${esc(L('approve'))}</button>` : '',
        menu: g.test && g.status === 'Waiting' ? menu('s' + g.id, [{ label: L('reject'), attr: `data-sud="${esc(g.id)}" data-do="reject"`, bad: true }]) : '',
        sub: esc(dots(fmtName(g.city || ''), g.mobile, g.person || '', `${fmtDate(istDay(g.at))}, ${fmtTime(g.at)}`)) })).join('') || none())
    : !S.live ? skel() : `<h3>${esc(L('live'))} · ${fmtNum(S.live.live.length)}</h3>${S.live.live.map((x) => listCard({ title: `<span class="lc-t">${esc(fmtName(x.n || ''))}</span>`,
        status: statusChip(L('live'), 'green'), sub: esc(dots(x.screen ? L(x.screen) || x.screen : '', `${fmtNum(x.mins)} ${L('mins')}`)) })).join('') || none()}
      <h3>${esc(L('recent'))}</h3>${S.live.logins.slice(0, 50).map((x) => `<div class="ag-todo">${esc(dots(fmtName(x.n || ''), x.screen ? L(x.screen) || x.screen : '', fmtDate(istDay(x.at)),
        x.secs ? `${fmtNum(Math.round(x.secs / 60))} ${L('mins')}` : ''))}</div>`).join('') || none()}`}`;

  // phone Back goes ONE step back inside the app (Ankit 4 Dec): every inner page has its own address (#customer/book/c/<id>/cart …) through the
  // shell's data-route, so Back walks cart → shop → pick customer, the group pages, a customer's page and "choose for an open line".
  const enc = (v) => encodeURIComponent(String(v));
  const routeNow = () => { if (self || (host && host.cur() !== 'cu')) return '';   /* inside the joined Sales app too (27 Dec): only the side on screen writes its mark */
    if (S.ed) return `edit/${enc(S.ed.o.id)}`;
    if (S.fill) return `fill/${enc(S.fill.e.id)}`;
    if ((S.tab === 'book' || S.tab === 'cart') && S.cust && !S.as) return `c/${enc(S.cust)}${S.tab === 'cart' ? '/cart' : ''}`;
    if (S.tab === 'book' && S.grpOn) return 'g' + (S.grp ? `/${enc(S.grp.id || 'new')}${S.gadd ? '/add' : ''}` : '');
    if (S.tab === 'custs' && S.see) return `see/${enc(S.see)}${S.sub && S.sub !== 'orders' && !S.as ? '/' + enc(S.sub) : ''}`;
    return ''; };
  const onRoute = (e) => { const r = e.detail || {}; if ((r.app !== 'customer' && !(host && r.app === 'sales')) || self || !root.isConnected) return; let it = r.item || [];
    if (it.indexOf('s') > -1) it = it.slice(0, it.indexOf('s'));   // an inner part of a list (/s/st.sent) is opened by the shell
    if (host) { if (it[0] === 'p' || it[0] === 'client' || (it[0] !== 'see' && host.owner(r.tab) !== 'cu')) return;   // the call side's screens
      if (host.cur() !== 'cu' && it[0] !== 'see') { host.show('cu'); if (S.tab !== r.tab && staffNav().find((x) => x && x.key === r.tab)) goTab(r.tab); } }
    if (it.join('/') === routeNow().split('/').map(decodeURIComponent).join('/')) return;
    if (it[0] === 'c' && it[1]) { if (S.cust !== it[1]) { S.tab = it[2] === 'cart' ? 'cart' : 'book'; S.grpOn = false; S.fill = null; return void pickCust(it[1]).then(() => { S.tab = it[2] === 'cart' ? 'cart' : 'book'; draw(); }); }
      S.tab = it[2] === 'cart' ? 'cart' : 'book'; S.fill = null; return draw(); }
    if (it[0] === 'g') { if (S.grp && it[1] && it[1] !== 'new' && S.grp.id && it[1] !== S.grp.id) { gSaveNow(); S.grp = null; S.gsee = ''; }   // "new" in the address is the group now open
      if (!it[1] && S.grp) { gSaveNow(); S.grp = null; S.gsee = ''; }
      if (it[1] && !S.grp) { const x = (S.grps || []).find((y) => y.id === it[1]); if (x) { S.grp = { id: x.id, name: x.name || '', members: (x.members || []).map((m) => ({ k: m.k, id: m.id, label: m.label || '' })), carts: {} };
          S.grp.members.forEach((m) => { S.grp.carts[m.k] = ((x.carts || {})[m.k] || []).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: Number(l.qty) || 0 })); }); } }
      S.grpOn = true; S.cust = null; S.cart = []; S.fill = null; S.tab = 'book'; S.gadd = !!(S.grp && it[2] === 'add'); draw();
      if (!S.grp) gChain.then(() => rpc('ruh_cust_groups')).then((g) => { S.grps = g; draw(); }).catch(() => {}); return; }
    if (it[0] === 'see' && it[1]) { S.tab = 'custs'; S.fill = null; S.as = false; if (host) host.show('cu'); if (S.see !== it[1]) { S.see = it[1]; S.sub = it[2] || S.sub || 'orders'; loadCust(); } else if (it[2] || host) S.sub = it[2] || 'orders'; return draw(); }
    if (it[0] === 'edit' && it[1]) { if (S.ed) return; const o = (S.orders || []).find((x) => x.id === it[1]); if (o && canEdit(o)) { S.ed = edStart(o); S.tab = 'orders'; } return draw(); }
    if (it[0] === 'fill' && it[1]) { if (S.fill) return; const o = (S.orders || []).find((x) => (x.extras || []).some((y) => y.id === it[1])), e2 = o && o.extras.find((y) => y.id === it[1]);
      if (e2 && e2.status === 'Waiting') { S.fill = { o, e: e2, lines: [] }; S.tab = 'orders'; } return draw(); }
    // no inner page in the address = the tab's first page
    if (S.fill) S.fill = null; if (S.ed) S.ed = null; if (S.tab === 'cart') S.tab = S.as ? 'custs' : 'book';
    if (S.tab === 'book') { if (S.grp) gSaveNow(); S.cust = null; S.cart = []; S.grpOn = false; S.grp = null; S.gadd = false; }
    if (S.tab === 'custs' && S.see) { S.see = ''; S.as = false; }
    draw(); };
  try { if (window.__ruhCuRoute) removeEventListener('ruh:route', window.__ruhCuRoute); window.__ruhCuRoute = onRoute; } catch { }   // one listener, for the app that is open now
  addEventListener('ruh:route', onRoute);
  const staffNav = () => [{ key: 'book', name: L('book'), ic: 'plus' }, { key: 'orders', name: L('orders'), ic: 'box', n: (S.orders || []).filter((o) => o.status === 'Placed').length + (S.orders ? myToChoose().length : 0) },
    host ? null : { key: 'custs', name: L('custs'), ic: 'users' }, canAcct ? { key: 'bal', name: L('bal'), ic: 'rupee' } : null, sa ? { key: 'logins', name: L('logins'), ic: 'user' } : null].filter(Boolean);
  const goTab = (key) => { S.tab = key; if (S.tab === 'logins') loadLogins(); S.see = ''; S.as = false; S.cq = ''; if (S.tab === 'orders') loadOrders().then(draw); if (S.tab === 'bal') loadBal(); draw(); };
  const draw = () => {
    const custNav = self || S.as;
    const navOK = { shop: roleOK('order'), acct: roleOK('money'), ins: roleOK('owner') };
    if (self && custNav && navOK[S.sub] === false) S.sub = 'orders';   // a tab this role may not use: show Orders
    const nav = custNav ? [['shop', 'plus'], ['orders', 'box'], ['acct', 'rupee'], ['parcels', 'truck'], ['ins', 'chart']].filter(([k]) => navOK[k] !== false).map(([k, ic]) => ({ key: k, name: L(k), ic })) : staffNav();
    const inCust = S.tab === 'custs' || (S.tab === 'cart' && S.as);
    const myName = self ? (S.set.me && S.set.me.n) || '' : me && me.name;
    const shopping = (custNav && S.sub === 'shop') || (!custNav && (S.tab === 'book' || S.tab === 'cart') && S.cust);
    const cartBtn = shopping ? `<button class="cu-cartbtn" data-tocart aria-label="${esc(L('cart'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>${S.cart.length ? `<i data-cartn>${fmtNum(S.cart.reduce((a, l) => a + (Number(l.qty) || 0), 0))}</i>` : ''}</button>` : '';
    // the cart is a round icon beside the bell (Ankit 4 Dec, option B); on a phone the clock text makes way so the app name shows in full
    const withCart = (h) => (!cartBtn ? h : (h.includes('<button class="rh-bell"') ? h.replace('<button class="rh-bell"', cartBtn + '<button class="rh-bell"') : h.replace('<span class="rh-right">', `<span class="rh-right">${cartBtn}`)).replace('class="top rh-top"', 'class="top rh-top cu-hascart"'));
    const slim = (h) => (h.includes('cu-hascart') ? h : h.replace('class="top rh-top"', 'class="top rh-top cu-hascart"'));
    softSet(root).innerHTML = slim(withCart(topBar({ title: self ? fmtName(myName) || 'Ruh' : host ? host.title() : L('title'), me: myName, homeId: 'cuh' }))) + (host && !custNav ? host.nav('cu', inCust ? 'clients' : S.tab === 'cart' ? 'book' : S.tab) : navHtml(nav, custNav ? (S.tab === 'cart' ? 'shop' : S.sub) : S.tab === 'cart' ? 'book' : S.tab)) +
      `<style>${CSS}${NEAT}</style><main class="rh-enter ag" style="padding:12px;max-width:1280px;margin:0 auto;display:grid;gap:var(--gap)">${routeNow() ? `<i hidden data-route="${esc(routeNow())}"></i>` : ''}${self && !S.see ? skel() : inCust ? custsHtml() : S.tab === 'orders' ? ordersHtml() : S.tab === 'bal' ? balHtml() : S.tab === 'logins' ? loginsHtml()
        : S.tab === 'cart' ? cartHtml() : !S.clients ? skel() : S.grpOn && canBook && !S.cust ? (!S.shop ? skel() : groupHtml()) : !S.cust ? pickHtml() : !S.shop ? skel() : shopHtml()}</main>`;
    // the photo view sits on the page itself (above the bottom bar), not inside the app box
    let pv = document.getElementById('cu-pv'); if (!pv) { pv = document.createElement('div'); pv.id = 'cu-pv'; document.body.appendChild(pv); }
    pv.innerHTML = S.dopen && S.tab !== 'cart' && root.isConnected ? `<style>${CSS}${NEAT}</style>${designSheet()}` : '';
    if (!host || host.cur() === 'cu') setTitle(host ? 'Sales' : 'Customer App', S.tab);
    wireMenus(root, draw); fixPics(root); fixPics(pv);
    [root, pv].forEach((rr) => rr.querySelectorAll('img[data-nopic]:not(.pl-ph)').forEach((i) => { const bad = () => retryPic(i, () => { if (i.classList.contains('cu-ph')) i.outerHTML = NOPIC(esc(i.dataset.nopic)); else if (i.closest('.cu-pvp')) i.outerHTML = naTile(i.dataset.tint); else i.outerHTML = '<span class="thumb"></span>'; });
      if (i.complete && i.naturalWidth === 0 && i.src) bad(); else i.onerror = bad; }));
    const on = (sel, f) => [root, pv].forEach((r) => r.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }));
    const after = async (r) => { if (r && r.ok) { toast(r.msg || 'OK'); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#cuh', () => goHome());
    on('[data-dcard]', (b) => { S.dopen = b.dataset.dcard; S.dpick = ''; S.dP = null; S.dV = null; draw(); popOpen(closeDesign); });
    on('[data-dclose]', () => popClose(closeDesign));
    const sh = pv.querySelector('[data-dsheet]'); if (sh) sh.onclick = (e) => { if (e.target === sh) popClose(closeDesign); };
    if (custNav) on('[data-tab]', (b) => { S.sub = b.dataset.tab; S.tab = 'custs'; if (self) ping(); else if (S.sub !== 'shop') loadCust(); draw(); });
    else on('[data-tab]', (b) => { if (host) return host.go(b.dataset.tab); goTab(b.dataset.tab); });
    if (host) { on('[data-slmore]', () => host.more()); on('[data-onecalls]', () => { const c = byId(S.see); host.go('clients', { open: c.key || '-' }); }); }
    on('[data-cust]', (b) => { S.tab = 'book'; S.see = ''; S.as = false; pickCust(b.dataset.cust); });
    on('[data-uncust]', () => { S.cust = null; S.cart = []; draw(); });
    if (window.IntersectionObserver) { if (window.__ruhCuMore) window.__ruhCuMore.disconnect(); const io = window.__ruhCuMore = new IntersectionObserver((es) => { const e = es.find((x) => x.isIntersecting); if (e && document.contains(e.target)) { io.disconnect(); e.target.click(); } }, { rootMargin: '300px' });
      root.querySelectorAll('[data-more]').forEach((b) => io.observe(b)); }
    on('[data-more]', (b) => { const k = b.dataset.more, f = Number(b.dataset.first) || 60, y = window.scrollY; S.lim = { ...(S.lim || {}), [k]: lim(k, f) + Math.max(200, f * 2) }; draw(); window.scrollTo(0, y); });
    // group order
    const loadGroups = async () => { try { S.grps = await rpc('ruh_cust_groups'); } catch { S.grps = S.grps || []; } };
    on('[data-gopen]', async () => { S.grpOn = true; S.grp = null; draw(); await Promise.all([loadGroups(), S.shop ? null : loadShop()]); draw(); });
    on('[data-gclose]', () => { S.grpOn = false; S.grp = null; draw(); });
    on('[data-gback]', async () => { await gSaveNow(); S.grp = null; S.gsee = ''; draw(); await loadGroups(); draw(); });
    on('[data-gnew]', () => { S.grp = { id: null, name: '', members: [], carts: {} }; S.gadd = true; S.gq = ''; draw(); });
    on('[data-gpick]', (b) => { const x = (S.grps || []).find((y) => y.id === b.dataset.gpick); if (!x) return;
      S.grp = { id: x.id, name: x.name || '', members: (x.members || []).map((m) => ({ k: m.k, id: m.id, label: m.label || '' })), carts: {} };
      S.grp.members.forEach((m) => { S.grp.carts[m.k] = ((x.carts || {})[m.k] || []).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: Number(l.qty) || 0 })); }); S.gadd = false; draw(); });
    on('[data-garch]', async (b) => { if (!(await sure())) return; if (await after(await save('ruh_cust_group_archive', { p_id: b.dataset.garch }))) { await loadGroups(); draw(); } });
    on('[data-gadd]', () => { S.gadd = true; S.gq = ''; draw(); });
    on('[data-gaddx]', () => { S.gadd = false; if (S.grp && !S.grp.members.length && !S.grp.id) S.grp = null; draw(); });
    on('[data-gmem]', (b) => { const g = S.grp, n = g.members.reduce((a, m) => Math.max(a, Number(m.k.slice(1)) || 0), 0) + 1, k = 'm' + n;
      g.members.push({ k, id: b.dataset.gmem, label: '' }); g.carts[k] = !S.cust && S.cart.length ? S.cart.splice(0) : []; S.gadd = false; S.gcur = k; if (g.members.some((m) => m.k !== k && m.id === b.dataset.gmem)) S.gsee = k; gSave(); draw(); });
    on('[data-gsee]', (b) => { S.gsee = S.gsee === b.dataset.gsee ? '' : b.dataset.gsee; draw(); });
    root.querySelectorAll('[data-glabel]').forEach((i) => i.oninput = () => { const m = S.grp.members.find((y) => y.k === i.dataset.glabel); if (m) { m.label = i.value.slice(0, 40); gSave(); } });
    on('[data-gstep]', (b) => { const [k, i] = b.dataset.gstep.split('|'), l = S.grp.carts[k][Number(i)]; l.qty += Number(b.dataset.by); if (l.qty <= 0) S.grp.carts[k].splice(Number(i), 1); gSave(); draw(); });
    on('[data-gdel]', (b) => { const [k, i] = b.dataset.gdel.split('|'); S.grp.carts[k].splice(Number(i), 1); gSave(); draw(); });
    on('[data-gmdel]', (b) => { const g = S.grp; g.members = g.members.filter((m) => m.k !== b.dataset.gmdel); delete g.carts[b.dataset.gmdel]; S.gsee = ''; gSave(); draw(); });
    root.querySelectorAll('[data-gmove]').forEach((x) => x.onchange = () => { if (!x.value) return; const [k, i] = x.dataset.gmove.split('|'), l = S.grp.carts[k].splice(Number(i), 1)[0], to = S.grp.carts[x.value] = S.grp.carts[x.value] || [];
      const same = to.find((y) => y.d === l.d && y.c === l.c && y.s === l.s); if (same) same.qty += l.qty; else to.push(l); gSave(); draw(); });
    on('[data-gscan]', () => scanOpen({ onCode: async (code) => {
      const f = await scanFind(code); if (f.bad) return { text: f.bad, bad: true };
      const n = await scanSheet(f.d, f.c, f.s, S.grp); if (n === null) return { text: `${f.d} — ${L('back')}` };
      gSave(); draw(); return { text: `✓ ${f.d} · ${fmtNum(n)} ${L('pcs')}` }; } }));
    on('[data-gplace]', async (b) => { const g = S.grp, live = g.members.filter((m) => gPcs(m.k)), multi = [...new Set(live.map((m) => m.id))].filter((id) => live.filter((m) => m.id === id).length > 1), bill = {};
      if (multi.length) { const v = await sheet(`<b>${esc(G('billHow'))}</b>${multi.map((id) => `<div class="cu-s">${esc(fmtName(byId(id).n || id))}</div>${[['each', 'eachBill'], ['one', 'oneBill']].map(([val, w], i) =>
          `<label class="rp-row"><input type="radio" name="b_${esc(id)}" value="${val}" ${i ? '' : 'checked'}> ${esc(G(w))}</label>`).join('')}`).join('')}`,
        (el) => { multi.forEach((id) => { const r = el.querySelector(`[name="b_${id}"]:checked`); bill[id] = r ? r.value : 'each'; }); return true; });
        if (!v) return; }
      await gSaveNow(); if (!g.id) return toast('Group not saved', true);
      const r = await save('ruh_cust_group_place', { p: { id: g.id, test: !viewReal() || undefined, bill } }, b);
      const gr = plain(r);
      if (await after(gr)) { S.grp = null; S.grpOn = false; S.gsee = ''; S.tab = 'orders'; await Promise.all([loadOrders(), loadShop()]); draw();
        // group order: billing is asked for each order, one after another (a customer with no card is skipped)
        const made = ((gr && gr.orders) || []).filter((x) => x && x.id); if (canBook && !self) { for (let i = 0; i < made.length; i++) await askBilling(made[i].id, null, { step: made.length > 1 ? `${fmtNum(i + 1)} / ${fmtNum(made.length)}` : '' }); if (made.length) { await loadOrders(); draw(); } } } });
    { const gq = root.querySelector('#gq'); if (gq) gq.oninput = () => { S.gq = gq.value; softly('#gq', draw); const n = root.querySelector('#gq'); if (n && n !== gq) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } }; }
    on('[data-tocart]', (b) => { S.tab = b.dataset.tocart === '0' ? (S.as ? 'custs' : 'book') : 'cart'; draw(); });
    on('[data-sz]', (b) => { S.dpick = b.dataset.sz; draw(); const q = pv.querySelector('#dqty'); if (q) { q.focus(); q.select(); } });
    on('[data-dadd]', () => {
      const now = Date.now(); if (now - lastSz.t < 450) return; lastSz = { k: S.dpick, t: now };   // a quick double tap adds once
      const [d, c, s] = String(S.dpick || '').split('|'), qi = pv.querySelector('#dqty'), q = qi ? qi.value.trim() : '1';
      if (!/^\d+$/.test(q) || Number(q) < 1) return toast(L('typePcs') || 'Type pcs: 1, 2, 3 …', true);
      const cur = S.cart.find((l) => l.d === d && l.c === c && l.s === s), want = (cur ? cur.qty : 0) + Number(q);
      if (s && want > freeOf(d, c, s)) return toast(T('onlyLeft', freeOf(d, c, s)), true);
      if (cur) cur.qty = want; else S.cart.push({ d, c, s, qty: Number(q) });
      cartSave(); toast(`${d} ${colName(c)} ${szL(s)} · ${q} ${L('pcs')} · ${L('add')}`); draw(); });
    on('[data-dnav]', (b) => navDesign(Number(b.dataset.dnav)));
    { const pk = pv.querySelector('[data-pick]'), bar = pv.querySelector('.pk-bar');   // photo view picker
      if (pk && S.dP) { const again = (keep) => { const sc = pv.querySelector('.cu-pvi'), top = sc ? sc.scrollTop : 0; draw(); const n = pv.querySelector('.cu-pvi'); if (n) n.scrollTop = top;
            if (keep) { const i = pv.querySelector(`[data-sq="${keep[0]}"]`); if (i) { i.focus(); i.value = keep[1]; try { i.setSelectionRange(keep[1].length, keep[1].length); } catch { } } } };
        pk.onclick = (e) => { e.stopPropagation(); if (pickAct(e, S.dP, S.dV) === 'paint') again(); };
        pk.oninput = (e) => { if (pickAct(e, S.dP, S.dV) === 'typed') again([e.target.dataset.sq, e.target.value]); };
        if (bar) bar.querySelector('[data-ok]').onclick = (e) => { e.stopPropagation(); const d = S.dP.d, n = Object.values(S.dV).reduce((a, q) => a + (q || 0), 0);
          S.cart = vToLines(S.cart, d, S.dV); cartSave(); toast(`${d} · ${fmtNum(n)} ${L('pcs')} · ${L('add')}`); draw(); }; } }
    const sw = pv.querySelector('[data-swipe]'); if (sw) { let x0 = null;
      sw.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      sw.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) navDesign(dx < 0 ? 1 : -1); }, { passive: true }); }
    root.querySelectorAll('[data-cq]').forEach((i) => i.onchange = () => { S.cart[+i.dataset.cq].qty = Math.max(0, Math.round(Number(i.value) || 0)); cartSave(); draw(); });
    on('[data-cdel]', (b) => { S.cart.splice(+b.dataset.cdel, 1); cartSave(); draw(); });
    on('[data-cstep]', (b) => { const l = S.cart[+b.dataset.cstep]; if (!l) return; l.qty = Math.max(0, l.qty + Number(b.dataset.by)); cartSave(); draw(); });
    on('[data-place]', async (b) => { clearTimeout(cartTimer);
      const r = await save('ruh_cust_order', { p: { customer: S.cust, test: !viewReal() || undefined, note: S.onote || undefined, lines: S.cart.filter((l) => l.qty > 0).sort(lineSort).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty })), open: canOver() && openOk().length ? openOk() : undefined } }, b);
      if (await after(r)) { S.cart = []; S.ol = []; S.onote = ''; if (r.no) toast(`${L('sent')} · ${r.no} · ${L('confirmSoon')}`); if (S.as) { S.tab = 'custs'; S.sub = 'orders'; } else { S.tab = 'orders'; S.st = 'open'; S.oq = ''; } if (r.id) S.open = r.id; ping(); await Promise.all([loadOrders(), loadShop()]); draw();
        if (r.id && canBook && !self) askBilling(r.id, async () => { await loadOrders(); draw(); }); }
    });
    on('[data-mydet]', async () => { if (!self) return; const m = await later('det'); if (m) m.openMyDetails(); });
    on('[data-mypeople]', () => { if (self) openMyPeople({ name: (S.set.me && S.set.me.n) || '', mobile: '' }); });
    on('[data-st]', (b) => { S.st = b.dataset.st; if (S.st === 'asks') loadAsks(); draw(); });
    on('[data-cat]', (b) => { S.cat = b.dataset.cat; draw(); });
    on('[data-cf]', (b) => { S.cf = b.dataset.cf; draw(); });
    [['ssort', 'ssort'], ['osort', 'osort'], ['csort', 'csort']].forEach(([id, k]) => { const el = root.querySelector('#' + id); if (el) el.onchange = () => { S[k] = el.value; draw(); }; });
    const nt = root.querySelector('#onote'); if (nt) nt.oninput = () => { S.onote = nt.value; };
    on('[data-copy]', () => { const c = byId(S.see); try { navigator.clipboard.writeText(S.pinShow ? waText(c, S.pinShow) : ''); toast(L('copied')); } catch { } });
    on('[data-setsave]', async (b) => { const f = root.querySelector('[data-setform]'), v = (n) => f.querySelector(`[name="${n}"]`);
      const cn = {}; v('Colour Names').value.split('\n').forEach((ln) => { const m = ln.match(/^\s*([A-Za-z]{1,3})\s*[=:-]\s*(.+)$/); if (m) cn[m[1].toUpperCase()] = m[2].trim(); });
      const r = await save('ruh_cust_settings_save', { p: { 'Show Prices': v('Show Prices').checked ? 'Yes' : 'No', 'Auto Dispatch': v('Auto Dispatch').checked ? 'Yes' : 'No',
        'Minimum Order Amount': v('Minimum Order Amount').value.trim() || '0', 'Few Left At': v('Few Left At').value.trim() || '3', 'Shop Note': v('Shop Note').value, 'Colour Names': JSON.stringify(cn) } }, b);
      if (await after(r)) { try { const s = await rpc('ruh_cust_settings'); if (s && 'pre_live' in s) { S.set = s; LS.put('ruh.cust.set', s); } } catch { } draw(); } });
    on('[data-qd]', async (b) => { if (b.dataset.do !== 'approve' && !(await sure())) return;
      if (await after(await save('ruh_cust_request_decide', { p: { id: b.dataset.qd, do: b.dataset.do } }, b))) { await Promise.all([loadAsks(), loadOrders(), loadClients()]); draw(); } });
    on('[data-ask]', async (b) => { const r = await askSheet(b.dataset.kind); if (!r) return;
      if (await after(await save('ruh_cust_request', { p: { ref: b.dataset.ask, field: r.field, new: r.text, reason: r.text } }))) { S.st = 'asks'; await loadAsks(); if (S.tab === 'orders') draw(); } });
    on('[data-chpin]', () => pinSheet());
    root.querySelectorAll('[data-counter]').forEach((inp) => inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return;
      inp.value = ''; const sr = await later('read'); if (!sr) return; const { readAny, bestRead } = sr;
      toast(L('reading')); let rd; try { rd = await readAny(f); } catch { rd = { ok: false, need: 'empty' }; }
      if (!rd.ok) return toast(L(rd.need === 'photo' ? 'needPhoto' : rd.need === 'xls' ? 'needXls' : 'noRows'), true);
      const b = bestRead(rd.tables); if (!b.ok) return toast(L('noRows'), true);
      S.file = { name: f.name, type: rd.type, ...b }; S.fileDone = null; draw(); });   // shown first: the person sees what was found, then Save
    on('[data-filecancel]', () => { S.file = null; draw(); });
    on('[data-filesave]', async (b) => { const F = S.file; if (!F) return;
      const r = await save('ruh_cust_file_save', { p: { customer: S.see, kind: F.kind, file: F.name, type: F.type, cols: F.cols, read: F.read, rows: F.rows } }, b);
      if (await after(r)) { S.fileDone = { ...r, name: F.name, keep: F.rows }; S.file = null; loadCust(); } });
    on('[data-filexl]', () => { const d = S.fileDone; if (!d) return;
      saveBlob(xlsxBlob([['Date', 'Time', 'SKU', 'Design', 'Pcs', 'Received', 'On rack', 'Bill'], ...d.keep.map((x) => [x.date, x.time, x.sku, x.design, Number(x.qty), x.recv, x.rack, x.bill])], 'Ruh'), fileName(`Ruh ${d.name.replace(/\.[a-z0-9]+$/i, '')}`, 'xlsx')); });
    on('[data-oopen]', (b) => { S.open = S.open === b.dataset.oopen ? '' : b.dataset.oopen; draw(); });
    on('[data-oset]', async (b) => {
      const d = b.dataset.do, id = b.dataset.oset;
      if (['reject', 'back', 'cancel'].includes(d) && !(await sure())) return;
      const ls = d === 'approve' ? Array.from(root.querySelectorAll(`[data-oid="${id}"] [data-lq]`)).map((i) => ({ id: i.dataset.lq, q: Number(i.value) })) : undefined;
      let parcel;
      if (d === 'dispatch') { parcel = await pickParcel(id); if (parcel === null) return; }
      if (await after(await save('ruh_cust_order_set', { p: { id, do: d, lines: ls, parcel: parcel || undefined } }, b))) { await loadOrders(); draw(); }
    });
    on('[data-see]', (b) => { S.tab = 'custs'; S.see = b.dataset.see; S.as = false; S.sub = 'orders'; loadCust(); });
    on('[data-td]', (b) => { S.td = S.td === b.dataset.td ? '' : b.dataset.td; draw(); });
    on('[data-unsee]', () => { if (host) { const c = byId(S.see); S.see = ''; return host.go('clients', { open: c.key || '-' }); } S.see = ''; draw(); });
    on('[data-out]', () => goHome());
    on('[data-sub]', (b) => { S.sub = b.dataset.sub; if (S.tab === 'cart') S.tab = 'custs'; draw(); });
    on('[data-as]', () => { S.as = true; S.sub = 'shop'; S.cust = S.see; pickCust(S.see); });
    on('[data-exitas]', () => { S.as = false; S.sub = 'orders'; S.tab = 'custs'; S.cust = null; S.cart = []; draw(); });
    on('[data-goshop]', (b) => { S.q = b.dataset.goshop; if (self) { S.sub = 'shop'; return draw(); } S.tab = 'book'; const id = S.see; S.see = ''; pickCust(id); });
    // Send PIN: NOT through save() — its answer (the TEST PIN) must never be kept in core.saves. A double tap only makes the newer PIN win.
    on('[data-pin]', async (b) => { if (b.disabled || !(await sure())) return; b.disabled = true;
      let r; try { r = plain(await rpc('ruh_cust_send_pin', { p: { id: S.see } })); } catch { r = null; } b.disabled = false;
      if (await after(r)) { S.pinShow = r.pin ? { id: S.see, pin: r.pin, mobile: r.mobile, test: r.test !== false } : null; await loadClients(); draw(); } });
    on('[data-sup]', (b) => { S.sup = b.dataset.sup; loadLogins(); draw(); });
    on('[data-sud]', async (b) => { if (b.dataset.do === 'reject' && !(await sure())) return;
      if (await after(await save('ruh_cust_signup_decide', { p: { id: b.dataset.sud, do: b.dataset.do } }, b))) { await Promise.all([loadLogins(), loadClients()]); draw(); } });
    on('[data-mkshop]', async (b) => { const f = root.querySelector('[data-newshop]'), v = (n) => f.querySelector(`[name="${n}"]`).value.trim();
      const r = await save('ruh_cust_test_shop', { p: { name: v('name'), mobile: v('mobile'), city: v('city') } }, b);
      if (await after(r)) { await loadClients(); S.tab = 'custs'; S.see = r.id; S.sub = 'orders'; loadCust(); } });
    on('[data-sw]', async (b) => { const off = b.dataset.sw === 'off'; if (!(await sure())) return;
      if (await after(await save('ruh_cust_switch', { p: { id: S.see, off } }, b))) { await loadClients(); draw(); } });
    on('[data-scan]', () => scanOpen({ onCode: async (code) => {   // a scan opens the whole design; with no customer yet the pieces wait for one
      const f = await scanFind(code); if (f.bad) return { text: f.bad, bad: true };
      const n = await scanSheet(f.d, f.c, f.s); if (n === null) return { text: `${f.d} — ${L('back')}` };
      cartSave(); draw(); return { text: `✓ ${f.d} · ${fmtNum(cartQty(f.d))} ${L('inCart')}` }; } }));
    on('[data-card]', async () => { const c = byId(S.see) || {}; if (!c.key) return; const m = await later('card'); if (m) m.openCard({ key: c.key, name: c.n || '' }); });
    on('[data-stmt]', async () => { const c = byId(S.see) || {}; const m = await later('stmt'); if (m) m.openStatement({ side: 'customer', name: c.n || '', load: (f, t) => rpc('ruh_cust_statement', { p_key: c.key || null, p_from: f, p_to: t }) }); });
    // Downloads (6 Dec): every paper carries the company name, address and GSTIN with the Ruh logo
    const coHead = `<div style="margin:0 0 8px"><b>SHREE BALAJI</b><br><small>12, Sir Hariram Goenka Street, 3rd Floor, Kolkata - 700 007 · GSTIN 19AFWPA1706Q1ZW</small></div>`;
    on('[data-stmt2]', () => { const b = root.querySelector('[data-stmt]'); if (b) b.click(); });
    on('[data-allbills]', () => { const c = byId(S.see) || {}, a = S.acct || {}, B = a.all_bills || [];
      printPaper(`${fmtName(c.n || '')} · ${L('allBills')}`, `${coHead}<table><thead><tr><th style="text-align:left">${esc(paperWord('date'))}</th><th style="text-align:left">${esc(paperWord('bill'))}</th><th style="text-align:right">${esc(paperWord('pcs'))}</th><th style="text-align:right">${esc(paperWord('amount'))}</th></tr></thead><tbody>${B.map((x) => `<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(x.bill)}</td><td style="text-align:right">${fmtNum(x.pcs)} ${esc(L('pcs'))}</td><td style="text-align:right">${M(x.amount)}</td></tr>`).join('')}
        <tr><td><b>${fmtNum(B.length)}</b></td><td></td><td style="text-align:right"><b>${fmtNum(B.reduce((t, x) => t + Number(x.pcs || 0), 0))}</b></td><td style="text-align:right"><b>${M(B.reduce((t, x) => t + Number(x.amount || 0), 0))}</b></td></tr></tbody></table>`); });
    on('[data-ordpdf]', () => { const c = byId(S.see) || {}, O = (S.orders || []).filter((o) => o.shop === c.n);
      printPaper(`${fmtName(c.n || '')} · ${L('orders')}`, `${coHead}<table><thead><tr><th style="text-align:left">${esc(paperWord('date'))}</th><th style="text-align:left">${esc(paperWord('order'))}</th><th style="text-align:left">${esc(paperWord('status'))}</th><th style="text-align:right">${esc(paperWord('pcs'))}</th><th style="text-align:right">${esc(paperWord('total'))}</th></tr></thead><tbody>${O.map((o) => `<tr><td>${esc(fmtDate(istDay(o.at)))}</td><td>${esc(o.no || '')}</td><td>${esc(L(o.status) || o.status || '')}</td><td style="text-align:right">${fmtNum(o.pcs != null ? o.pcs : (o.lines || []).reduce((t, l) => t + (Number(l.q) || 0), 0))} ${esc(L('pcs'))}</td><td style="text-align:right">${showPrice() ? M(o.total) : ''}</td></tr>`).join('') || `<tr><td>${esc(L('none'))}</td></tr>`}</tbody></table>`); });
    // open lines in the cart
    on('[data-oadd]', () => { S.ol = [...(S.ol || []), { unit: 'pcs', qty: '', sizes: {}, note: '', mode: 'tot' }]; draw(); });
    on('[data-odel]', (b) => { S.ol.splice(Number(b.dataset.odel), 1); draw(); });
    on('[data-omode]', (b) => { const [i, m] = b.dataset.omode.split('|'); const o = S.ol[+i]; o.mode = m; if (m === 'size') { o.unit = 'pcs'; o.qty = ''; } else o.sizes = {}; draw(); });
    root.querySelectorAll('[data-ounit]').forEach((x) => x.onchange = () => { S.ol[+x.dataset.ounit].unit = x.value; draw(); });
    root.querySelectorAll('[data-oqty]').forEach((x) => x.oninput = () => { S.ol[+x.dataset.oqty].qty = x.value; const pb = root.querySelector('[data-place]'); if (!pb && Number(x.value) > 0) { draw(); const n = root.querySelector(`[data-oqty="${x.dataset.oqty}"]`); if (n) { n.focus(); } } });
    root.querySelectorAll('[data-osz]').forEach((x) => x.onchange = () => { const [i, k] = x.dataset.osz.split('|'); S.ol[+i].sizes = { ...(S.ol[+i].sizes || {}), [k]: Math.max(0, Math.floor(Number(x.value) || 0)) }; draw(); });
    root.querySelectorAll('[data-onote]').forEach((x) => x.oninput = () => { S.ol[+x.dataset.onote].note = x.value; });
    // open lines in Orders: choose designs, knock, send
    on('[data-ofill]', async (b) => { const o = (S.orders || []).find((x) => x.id === b.dataset.oo), e = o && (o.extras || []).find((x) => x.id === b.dataset.ofill); if (!e) return;
      S.fill = { o, e, lines: [] }; S.fq = ''; S.tab = 'orders'; draw(); if (!S.shop) { await loadShop(); draw(); } });
    on('[data-fillx]', () => { S.fill = null; draw(); });
    on('[data-ptake]', async (b) => { if (await after(plain(await save('ruh_cust_pre_take', { p: { id: b.dataset.ptake } }, b)))) { await Promise.all([loadOrders(), loadShop()]); draw(); } });
    on('[data-adone]', async (b) => { if (await after(plain(await save('ruh_cust_ask_done', { p_id: b.dataset.adone }, b)))) { await loadOrders(); draw(); } });
    on('[data-eseen]', async (b) => { if (await after(plain(await save('ruh_cust_edit_seen', { p_id: b.dataset.eseen }, b)))) { await loadOrders(); draw(); } });
    on('[data-oask]', async (b) => { const v = await sheet(`<b>${esc(G('askCh'))}</b>${['notfound', 'damaged', 'wrong', 'other'].map((w, i) => `<label class="rp-row"><input type="radio" name="w" value="${w}" ${i ? '' : 'checked'}> ${esc(G('why_' + w))}</label>`).join('')}<input name="t" placeholder="${esc(G('noteO'))}" maxlength="300">`,
        (el) => ({ why: el.querySelector('[name=w]:checked').value, note: el.querySelector('[name=t]').value.trim() }));
      if (v && await after(plain(await save('ruh_cust_ask', { p: { id: b.dataset.oask, why: v.why, note: v.note } }, b)))) { await loadOrders(); draw(); } });
    on('[data-oedit]', async (b) => { const o = (S.orders || []).find((x) => x.id === b.dataset.oedit); if (!o) return; if (!S.shop) await loadShop();
      S.ed = edStart(o); S.eq = ''; S.tab = 'orders'; draw(); });
    on('[data-edx]', () => { S.ed = null; draw(); });
    on('[data-estep]', (b) => { const l = S.ed.lines[Number(b.dataset.estep)]; l.qty = Math.max(0, l.qty + Number(b.dataset.by)); if (!l.qty) S.ed.lines.splice(Number(b.dataset.estep), 1); draw(); });
    on('[data-edel]', (b) => { S.ed.lines.splice(Number(b.dataset.edel), 1); draw(); });
    on('[data-ecard]', async (b) => { const n = await scanSheet(b.dataset.ecard, undefined, undefined, null, S.ed); if (n !== null) draw(); });
    on('[data-escan]', () => scanOpen({ onCode: async (code) => { const f = await scanFind(code); if (f.bad) return { text: f.bad, bad: true };
      const n = await scanSheet(f.d, f.c, f.s, null, S.ed); draw(); return { text: n === null ? `${f.d} — ${L('back')}` : `✓ ${f.d}` }; } }));
    on('[data-esave]', async (b) => { const id = S.ed.o.id, r = await save('ruh_cust_order_edit', { p: { id, lines: S.ed.lines.map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty })) } }, b);
      if (await after(plain(r))) { S.ed = null; S.open = id; await Promise.all([loadOrders(), loadShop()]); draw(); } });
    { const eq = root.querySelector('#eq'); if (eq) eq.oninput = () => { S.eq = eq.value; softly('#eq', draw); const n = root.querySelector('#eq'); if (n && n !== eq) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } }; }
    on('[data-fcard]', async (b) => { const n = await scanSheet(b.dataset.fcard, undefined, undefined, null, S.fill); if (n !== null) draw(); });
    on('[data-fdel]', (b) => { S.fill.lines.splice(Number(b.dataset.fdel), 1); draw(); });
    on('[data-fsend]', async (b) => { const r = await save('ruh_cust_open_fill', { p: { id: S.fill.e.id, lines: S.fill.lines.map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty })) } }, b);
      if (await after(plain(r))) { S.fill = null; await Promise.all([loadOrders(), loadShop()]); draw(); } });
    on('[data-onudge]', async (b) => { if (await after(plain(await save('ruh_cust_open_nudge', { p_id: b.dataset.onudge }, b)))) { await loadOrders(); draw(); } });
    { const fq = root.querySelector('#fq'); if (fq) fq.oninput = () => { S.fq = fq.value; softly('#fq', draw); const n = root.querySelector('#fq'); if (n && n !== fq) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } }; }
    // order form in SKU format (RUH + design + colour + size), as a paper and as Excel for the ERP
    const skuOf = (l) => { const x = (S.shop || []).find((y) => y.d === l.d), v = x && (x.stock || []).find((y) => y.c === l.c && szKey(y.s) === szKey(l.s)); return `RUH${l.d}${l.c || ''}_${v ? v.s : l.s || ''}`; };
    const formRows = (o) => [...(o.lines || []).filter((l) => Number(l.q) > 0).sort(lineSort).map((l) => ({ type: 'Stock', sku: skuOf(l), d: l.d, c: l.c, s: l.s, q: Number(l.q), rate: Number(l.rate) || 0 })),
      ...(o.extras || []).filter((e) => e.kind === 'pre' && e.status !== 'Cancelled').map((e) => ({ ...e, s: e.s })).sort(lineSort).map((e) => ({ type: 'Pre-order', sku: skuOf({ d: e.d, c: e.c, s: e.s }), d: e.d, c: e.c, s: e.s, q: Number(e.q), rate: Number(e.rate) || 0 }))];
    // Provisional Order Form (Ankit 5 Dec 15:48): title, our GSTIN, 5 terms, bank details, two signature lines. The fixed lines are a
    // server setting (core.doc_settings) that only the owners change — they type the bank details themselves, from the paper.
    on('[data-obill]', (b) => askBilling(b.dataset.obill, async () => { await loadOrders(); draw(); }));
    const PF = { en: ['Provisional Order Form', 'Not a tax invoice', 'Terms and conditions', 'Bank details for payment', 'Account name', 'Bank', 'Account no.', 'IFSC', 'Branch', 'UPI', 'Please send the payment slip on WhatsApp after paying.', "Customer's signature", 'Authorised signatory', 'Company and bank details', 'Save', 'Back', 'Term', 'Amount before GST'],
      hi: ['प्रोविज़नल ऑर्डर फ़ॉर्म', 'टैक्स इनवॉइस नहीं', 'नियम और शर्तें', 'भुगतान के लिए बैंक जानकारी', 'खाते का नाम', 'बैंक', 'खाता नंबर', 'IFSC', 'शाखा', 'UPI', 'भुगतान के बाद स्लिप WhatsApp पर भेजें।', 'ग्राहक के हस्ताक्षर', 'अधिकृत हस्ताक्षर', 'कंपनी और बैंक जानकारी', 'सेव', 'वापस', 'शर्त', 'GST से पहले रकम'],
      bn: ['প্রভিশনাল অর্ডার ফর্ম', 'ট্যাক্স ইনভয়েস নয়', 'নিয়ম ও শর্ত', 'পেমেন্টের জন্য ব্যাংক তথ্য', 'অ্যাকাউন্টের নাম', 'ব্যাংক', 'অ্যাকাউন্ট নম্বর', 'IFSC', 'শাখা', 'UPI', 'পেমেন্টের পর স্লিপ WhatsApp-এ পাঠান।', 'গ্রাহকের সই', 'অনুমোদিত সই', 'কোম্পানি ও ব্যাংক তথ্য', 'সেভ', 'ফিরে যান', 'শর্ত', 'GST-র আগে টাকা'] };
    const pf = (i) => (PF[lang()] || PF.en)[i];
    const ofCfg = async () => { if (!S.ofc) { try { S.ofc = (await rpc('ruh_of_cfg')) || {}; } catch { S.ofc = {}; } } return S.ofc; };
    const OFK = [['gstin', 'GSTIN'], ['bank_acct_name', 4], ['bank_name', 5], ['bank_acct_no', 6], ['bank_ifsc', 7], ['bank_branch', 8], ['upi', 9]];
    const ofEdit = (c, reopen) => { const el = document.createElement('div'); el.className = 'rh-sheet'; el.dataset.ofset = '1'; el.style.zIndex = 30; el.style.overflow = 'auto';
      el.innerHTML = `<div class="card" style="max-height:92vh;overflow:auto"><b>${esc(pf(13))}</b>${OFK.map(([k, n]) => `<label style="display:grid;gap:4px;font-size:13px">${esc(typeof n === 'number' ? pf(n) : n)}<input data-ofk="${k}" value="${esc(c[k] || '')}" maxlength="120" autocomplete="off"></label>`).join('')}
        ${(c.terms || []).concat(['', '', '', '', '']).slice(0, 5).map((t, i) => `<label style="display:grid;gap:4px;font-size:13px">${esc(pf(16))} ${i + 1}<textarea data-oft="${i}" rows="3" maxlength="240">${esc(t)}</textarea></label>`).join('')}
        <div class="row2"><button class="big" data-n>${esc(pf(15))}</button><button class="big btn-main" data-y>${esc(pf(14))}</button></div></div>`;
      document.body.appendChild(el);
      el.onclick = async (e) => { const bt = e.target.closest('button'); if (!bt) return; if (bt.hasAttribute('data-n')) return el.remove();
        const p = Object.fromEntries([...el.querySelectorAll('[data-ofk]')].map((i) => [i.dataset.ofk, i.value.trim()])); p.terms = [...el.querySelectorAll('[data-oft]')].map((i) => i.value.trim()).filter(Boolean);
        try { const r = plain(await save('ruh_of_cfg_save', { p }, bt)); if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true); toast(r.msg || 'OK'); S.ofc = null; el.remove(); reopen(); } catch (x) { toast(String(x.message || x), true); } }; };
    on('[data-opdf]', async (b) => { const o = (S.orders || []).find((x) => x.id === b.dataset.opdf); if (!o) return; const C = await ofCfg(); const R = formRows(o), st = R.filter((r) => r.type === 'Stock'), pr = R.filter((r) => r.type !== 'Stock'), op = (o.extras || []).filter((e) => e.kind === 'open' && e.status === 'Waiting');
      // premium paper (Ankit 5 Dec): two cards on top, three numbers, one table per part with the design shown once, a maroon total, "Edited" mark
      const tbl = (rows, amt) => `<table class="of-t"><thead><tr><th>${esc(L('design') || 'Design')}</th><th>SKU</th><th>${esc(L('colour') || 'Colour')}</th><th>${esc(L('size'))}</th><th class="r">${esc(L('pcs'))}</th>${showPrice() ? `<th class="r">${esc(L('rate') || 'Rate')}</th><th class="r">${esc(L('amount') || 'Amount')}</th>` : ''}</tr></thead><tbody>${rows.map((r, i) =>
        `<tr${i && rows[i - 1].d !== r.d ? ' class="nd"' : ''}><td class="dn">${!i || rows[i - 1].d !== r.d ? esc(r.d) : ''}</td><td class="sku">${esc(r.sku)}</td><td>${esc(colName(r.c))}</td><td>${esc(szKey(r.s))}</td><td class="r"><b>${fmtNum(r.q)}</b></td>${showPrice() ? `<td class="r">${r.rate ? fmtNum(r.rate) : ''}</td><td class="r">${amt ? fmtNum(r.rate * r.q) : esc(G('onDisp'))}</td>` : ''}</tr>`).join('')}</tbody></table>`;
      const pcs = R.reduce((a, r) => a + r.q, 0) + op.filter((e) => e.unit !== 'cartons').reduce((a, e) => a + Number(e.q), 0), amt = st.reduce((a, r) => a + r.q * r.rate, 0);
      const ed = (o.edits || []).slice(-1)[0], nd = new Set(R.map((r) => r.d)).size;
      const hasBank = !!(C.bank_name || C.bank_acct_no || C.upi), bk = (n, v) => (v ? `<span>${esc(n)}</span><b>${esc(v)}</b>` : '');
      printPaper(`${pf(0)} ${o.no || o.id}`, `<style>.of-co{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--ink-2);margin:-2px 0 8px}.of-co b{color:var(--ink)}.of-pv{display:inline-block;background:var(--gold-tint);color:var(--gold-ink);border-radius:99px;padding:2px 10px;font-size:11px;font-weight:600}
          .of-two{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin-top:16px}.of-bx{border:1px solid var(--sand);border-radius:10px;padding:10px 12px;background:var(--card);break-inside:avoid}.of-bx h4{margin:0 0 6px;font-size:12px;color:var(--maroon)}.of-bx ol{margin:0;padding-left:18px;font-size:11px;line-height:1.5}
          .of-bk{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:11.5px}.of-bk span{color:var(--mute)}.of-bk b{font-weight:600;overflow-wrap:anywhere}.of-bx p{font-size:10.5px;color:var(--mute);margin:8px 0 0}
          .of-sg{display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-top:38px;font-size:11px;color:var(--ink-2);break-inside:avoid}.of-sg div{border-top:1px solid var(--ink);padding-top:6px}.of-sg div:last-child{text-align:right}
          @media(max-width:480px){.of-two{grid-template-columns:1fr}}@media print{.of-two{grid-template-columns:1.25fr 1fr!important}}
          .of{font-size:13px;color:var(--ink)}.of-m{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;margin:6px 0 12px}.of-c{border:1px solid var(--sand);border-top:3px solid var(--gold);border-radius:10px;padding:10px 12px;background:var(--card)}
          .of-c small{display:block;color:var(--mute);font-weight:600;font-size:11px;margin-bottom:2px}.of-c b.nm{font-size:19px;font-weight:700;color:var(--maroon);line-height:1.2}.of-c span{color:var(--mute);font-size:12px}
          .of-ed{display:inline-block;margin-top:6px;background:var(--gold-tint);color:var(--gold-ink);border-radius:99px;padding:2px 10px;font-size:11px;font-weight:600}
          .of-k{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:6px}.of-k div{background:var(--ivory);border-radius:10px;padding:8px 10px;text-align:center}.of-k b{display:block;font-size:20px;color:var(--maroon)}.of-k small{color:var(--mute);font-size:11px}
          .of-h{display:flex;justify-content:space-between;align-items:baseline;color:var(--maroon);font-weight:700;font-size:13px;margin:16px 0 6px;padding-left:8px;border-left:3px solid var(--gold)}.of-h span{color:var(--mute);font-weight:400;font-size:12px}
          .of-t{width:100%;border-collapse:collapse;font-size:12px}.of-t th{text-align:left;background:var(--ivory);color:var(--maroon);font-weight:600;font-size:11px;padding:7px 6px}.of-t td{padding:6px;border-bottom:1px solid var(--tint)}.of-t tr.nd td{border-top:1px solid var(--edge)}.of-t .r{text-align:right}
          .of-t .dn{font-weight:700;color:var(--maroon)}.of-t .sku{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;color:var(--ink-2)}
          .of-tot{display:flex;justify-content:flex-end;margin-top:16px}.of-tot div{background:var(--maroon);color:var(--on-brand);border-radius:10px;padding:10px 16px;display:flex;gap:22px;font-size:13px}.of-tot b{font-size:17px;margin-left:6px}
          .of-n{color:var(--mute);font-size:11px;margin-top:10px}.of-f{margin-top:18px;padding-top:8px;border-top:1px solid var(--sand);color:var(--mute);font-size:11px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
          @media(max-width:480px){.of-m{grid-template-columns:1fr}.of-t th,.of-t td{padding:5px 3px}.of-t .sku{font-size:10px}}@media print{.of-m{grid-template-columns:1.3fr 1fr!important}}</style><div class="of">
        <div class="of-co" data-ofco><span><span class="of-pv">${esc(pf(1))}</span></span><span><b>${esc(C.company || '')}</b>${C.city ? `, ${esc(C.city)}` : ''}${C.phone ? ` · ${esc(C.phone)}` : ''}${C.email ? ` · ${esc(C.email)}` : ''}${C.gstin ? ` · GSTIN ${esc(C.gstin)}` : ''}</span></div>
        <div class="of-m"><div class="of-c"><small>${esc(L('custs') || 'Customer')}</small><b class="nm">${esc(fmtName(o.shop || ''))}</b><br><span>${esc(fmtName(o.city || ''))}</span></div>
          <div class="of-c"><small>${esc(L('ord'))}</small><b>${esc(o.no || o.id)}</b><br><span data-ofat>${esc(fmtDate(istDay(o.at)))}, ${esc(fmtTime(o.at))}${o.by_name || o.by ? ` · ${esc(G('bookedBy'))} ${esc(o.by_name || o.by)}` : ''}</span>${ed ? `<br><span class="of-ed" data-ofed>${esc(G('editedM'))} · ${esc(fmtDate(istDay(ed.at)))}, ${esc(fmtTime(ed.at))}${ed.by ? ` · ${esc(ed.by)}` : ''}</span>` : ''}</div></div>
        <div class="of-k"><div><b>${fmtNum(pcs)}</b><small>${esc(L('pcs'))}</small></div><div><b>${fmtNum(nd)}</b><small>${esc(L('design') || 'Design')}</small></div><div><b>${showPrice() ? M(amt) : fmtNum(R.length)}</b><small>${esc(showPrice() ? pf(17) : 'SKU')}</small></div></div>${o.note ? `<div class="of-n">${esc(o.note)}</div>` : ''}
        ${st.length ? `<div class="of-h">${esc(G('fromSt'))}<span>${fmtNum(st.reduce((a, r) => a + r.q, 0))} ${esc(L('pcs'))}</span></div>${tbl(st, true)}` : ''}
        ${pr.length ? `<div class="of-h">${esc(G('preO').replace(/^./, (c) => c.toUpperCase()))}<span>${fmtNum(pr.reduce((a, r) => a + r.q, 0))} ${esc(L('pcs'))} · ${esc(G('preSub'))}</span></div>${tbl(pr, false)}` : ''}
        ${op.length ? `<div class="of-h">${esc(G('weChoose'))}<span>${esc(G('onDisp'))}</span></div><table class="of-t"><tbody>${op.map((e) => `<tr><td>${esc(dots(szText(e.sizes), e.note || '') || '–')}</td><td class="r"><b>${fmtNum(e.q)}</b> ${esc(e.unit === 'cartons' ? G('cartons') : L('pcs'))}</td></tr>`).join('')}</tbody></table>` : ''}
        <div class="of-tot"><div><span>${esc(L('pcs'))}<b>${fmtNum(pcs)}</b></span>${showPrice() ? `<span>${esc(G('stockAmt'))}<b>${M(amt)}</b></span>` : ''}</div></div>
        ${(() => { const bl = billingLines((S.bill || {})[o.id]); return bl ? `<div class="of-bx" data-ofbill style="margin-top:14px"><h4>${esc(BLW())}</h4><div class="of-bk">${bk(BLT(0), bl.through)}${bk(BLT(1), bl.bill)}${bk(BLT(2), bl.ship)}${bk(BLT(3), bl.transport)}</div></div>` : ''; })()}
        <div class="of-two">${(C.terms || []).length ? `<div class="of-bx" data-ofterms><h4>${esc(pf(2))}</h4><ol>${C.terms.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>` : '<span></span>'}
          ${hasBank ? `<div class="of-bx" data-ofbank><h4>${esc(pf(3))}</h4><div class="of-bk">${bk(pf(4), C.bank_acct_name)}${bk(pf(5), C.bank_name)}${bk(pf(6), C.bank_acct_no)}${bk(pf(7), C.bank_ifsc)}${bk(pf(8), C.bank_branch)}${bk(pf(9), C.upi)}</div><p>${esc(pf(10))}</p></div>` : '<span></span>'}</div>
        <div class="of-sg"><div>${esc(pf(11))}</div><div>${esc(C.company ? `${C.company} · ` : '')}${esc(pf(12))}</div></div>
        <div class="of-f"><span>Ruh · ruh.org.in</span>${pr.length ? `<span>${esc(G('preO').replace(/^./, (c) => c.toUpperCase()))}: ${esc(G('preSub'))}</span>` : ''}</div></div>`, `Provisional Order ${o.no || o.id}`);
      // owners: one button on the paper (never printed) to fill our GSTIN, the bank details and the 5 terms
      if (C.owner) { const pp = document.querySelector('.rh-paper'); if (pp && !pp.querySelector('[data-ofcfg]')) { const eb = document.createElement('button'); eb.className = 'noprint'; eb.dataset.ofcfg = '1'; eb.textContent = pf(13); eb.style.cssText = 'width:100%;margin:8px 0';
        eb.onclick = (e) => { e.stopPropagation(); ofEdit(C, () => { const x = pp.querySelector('[data-x]'); if (x) x.click(); b.click(); }); }; pp.querySelector('.paper').after(eb); } } });
    const XH = ['Order no', 'Date', 'Customer', 'City', 'SKU', 'Design', 'Colour', 'Size', 'Qty', 'Rate', 'Amount', 'Type', 'Booked by', 'Note'];
    const xlRows = (o) => { const day = fmtDate(istDay(o.at)), who = o.by_name || o.by || '';
      return [...formRows(o).map((r) => [String(o.no || o.id), day, fmtName(o.shop || ''), fmtName(o.city || ''), r.sku, String(r.d), String(r.c || ''), String(szKey(r.s)), r.q, r.rate, r.type === 'Stock' ? r.q * r.rate : 0, r.type, who, o.note || '']),
        ...(o.extras || []).filter((e) => e.kind === 'open' && e.status === 'Waiting').map((e) => [String(o.no || o.id), day, fmtName(o.shop || ''), fmtName(o.city || ''), '', '', '', szText(e.sizes), Number(e.q), 0, 0, e.unit === 'cartons' ? 'Open (cartons)' : 'Open', who, e.note || ''])]; };
    on('[data-oxl]', (b) => { const o = (S.orders || []).find((x) => x.id === b.dataset.oxl); if (!o) return;
      saveBlob(xlsxBlob([XH, ...xlRows(o)], 'Order'), fileName(`Order ${o.no || o.id}`, 'xlsx')); toast('Excel ✓'); });
    on('[data-gxl]', (b) => { const o = (S.orders || []).find((x) => x.id === b.dataset.gxl); if (!o) return; const all = (S.orders || []).filter((x) => x.note === o.note && x.test === o.test && !['Rejected', 'Cancelled'].includes(x.status)).sort((a, z) => String(a.shop).localeCompare(String(z.shop)));
      saveBlob(xlsxBlob([XH, ...all.flatMap(xlRows)], 'Group'), fileName(`${o.note}`, 'xlsx')); toast(`Excel ✓ ${fmtNum(all.length)}`); });
    const live = (id) => { const el = root.querySelector('#' + id); if (!el) return;
      el.oninput = () => { if (id === 'sq') S.q = el.value; else if (id === 'oq') S.oq = el.value; else S.cq = el.value; softly('#' + id, draw);
        const n = root.querySelector('#' + id); if (n && n !== el) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } }; };
    live('sq'); live('cq'); live('oq');
  };
  // Dispatched: pick the parcel from the Parcels app (recent parcels to this customer); "No parcel yet" dispatches without one; tap outside = cancel
  const pickParcel = async (id) => { let list = []; try { list = (await rpc('ruh_cust_order_parcels', { p_id: id })) || []; } catch { }
    return new Promise((res) => { const el = document.createElement('div'); el.className = 'rh-sheet';
      el.innerHTML = `<div class="card" style="display:grid;gap:8px"><b>${esc(L('pickParcel'))}</b>${list.map((p) => `<button class="${p.used ? '' : 'btn-main'}" data-par="${esc(p.id)}" ${p.used ? 'disabled' : ''}>${esc(dots(p.courier || '', p.no || '', fmtDate(p.sent), p.used ? `${L('onOrder')} ${p.used}` : ''))}</button>`).join('')}
        <button data-par="">${esc(L('noParcel'))}</button><button data-goback data-par-x>${esc(L('back'))}</button></div>`;
      document.body.appendChild(el);
      let pick = null; const shut = () => { el.remove(); res(pick); }; popOpen(shut);
      el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; pick = !b || b.hasAttribute('data-par-x') ? null : b.dataset.par; popClose(shut); }; }); };
  // ---------- one size picker for the photo view, the scan sheet and the group sheet (Ankit 4 Dec) ----------
  // colour pills → sets → sizes (− number +). Staff booking: pieces over stock become PRE-ORDER (shown in amber, subject to availability).
  const SETS = [['M', 'L', 'XL'], ['M', 'L'], ['L', 'XL', '2XL'], ['M', 'L', 'XL', '2XL'], ['3XL', '4XL', '5XL']];
  const szKey = (z) => SZN[z] || String(z || '').toUpperCase();
  const canOver = () => !self && !S.as;   // customers' own login keeps to stock until Ankit opens pre-order for them
  const pkNew = (x, c0, s0) => { const o = offer(x); return { d: x.d, col: c0 && o.cols.includes(c0) ? c0 : o.cols[0] || '', c0, s0 }; };
  // P = { d, col, c0, s0 }; V = this person's pieces { 'c|s': qty }; other(ck) = pieces the rest of the group took
  const pickParts = (P, V, other) => { const x = (S.shop || []).find((y) => y.d === P.d), o = offer(x), over = canOver() && !P.noOver;
    const zs = [...new Set(o.sizes.filter((z) => z.c === P.col).map((z) => z.s))].sort((a, b) => szRank(a) - szRank(b));
    const av = (ck) => { const [c, z] = ck.split('|'), v = o.sizes.find((y) => y.c === c && y.s === z); return Math.max(0, (v ? o.fr(v) : 0) + ((P.own || {})[ck] || 0) - (other ? other(ck) : 0)); };
    const tot = Object.values(V).reduce((a, q) => a + (q || 0), 0), pre = Object.entries(V).reduce((a, [ck, q]) => a + Math.max(0, (q || 0) - av(ck)), 0);
    return { x, o, zs, av, over, tot, pre, max: (ck) => (over ? 999 : av(ck)) }; };
  const szPickHtml = (P, V, other, grpLabel) => { const { o, zs, av, over, max } = pickParts(P, V, other), byKey = {}; zs.forEach((z) => { const k = szKey(z); if (!byKey[k] || av(`${P.col}|${z}`) > av(`${P.col}|${byKey[k]}`)) byKey[k] = z; });
    const cnt = (c) => Object.entries(V).filter(([ck]) => ck.split('|')[0] === c).reduce((a, [, q]) => a + (q || 0), 0);
    const sets = SETS.filter((st) => st.every((k) => byKey[k] && (over || av(`${P.col}|${byKey[k]}`) > 0)));
    const setN = (st) => Math.min(...st.map((k) => V[`${P.col}|${byKey[k]}`] || 0));
    return `<div class="pk-cols">${o.cols.map((c) => `<button type="button" class="pk-col${c === P.col ? ' on' : ''}" data-pc="${esc(c)}"><i style="background:${esc(dotOf(c))}"></i>${esc(colName(c))}${cnt(c) ? `<em>${fmtNum(cnt(c))}</em>` : ''}</button>`).join('')}</div>
      ${sets.length ? `<div class="pk-lbl">${esc(G('sets'))}</div><div class="pk-sets">${sets.map((st) => `<button type="button" class="pk-set${setN(st) ? ' on' : ''}" data-ps="${st.map((k) => esc(byKey[k])).join(',')}">${st.join(' · ')}${setN(st) ? `<small>× ${fmtNum(setN(st))}</small>` : ''}</button>`).join('')}</div>` : ''}
      <div class="pk-lbl">${esc(G('sizes'))}</div>
      ${zs.map((z) => { const ck = `${P.col}|${z}`, a = av(ck), q = Math.min(max(ck), V[ck] || 0), hit = P.col === P.c0 && z === P.s0;
        const sub = q > a ? `<span class="p">${a ? `${fmtNum(a)} ${esc(G('fromStock'))} · ` : ''}${fmtNum(q - a)} ${esc(G('preO'))}</span>` : `<span class="k">${!a && over ? esc(G('preOnly')) : `${fmtNum(grpLabel ? a - q : a)} ${esc(grpLabel ? G('leftG') : G('inStock'))}`}</span>`;
        return `<div class="pk-sz${hit ? ' hit' : ''}" data-pz="${esc(ck)}"><div><b>${esc(szKey(z))}</b>${sub}</div><div class="pk-stp${q ? '' : ' z'}"><button type="button" data-sp="${esc(ck)}" data-by="-1" aria-label="-" ${q > 0 ? '' : 'disabled'}>−</button><input type="number" inputmode="numeric" min="0" max="${max(ck)}" step="1" value="${q || ''}" placeholder="0" data-sq="${esc(ck)}" aria-label="${esc(colName(P.col))} ${esc(szKey(z))}" ${max(ck) > 0 ? '' : 'disabled'}><button type="button" data-sp="${esc(ck)}" data-by="1" aria-label="+" ${q < max(ck) ? '' : 'disabled'}>+</button></div></div>`; }).join('')}`; };
  const pickBar = (P, V, other, cta, head) => { const { tot, pre } = pickParts(P, V, other);
    return `<div class="pk-bar"><div><b>${fmtNum(tot)} ${esc(L('pcs'))}</b>${head ? `<span class="k">${esc(head)}</span>` : ''}${pre ? `<span class="p">${fmtNum(tot - pre)} ${esc(G('fromStock'))} · ${fmtNum(pre)} ${esc(G('preO'))}</span>` : ''}</div><button type="button" class="btn-main big" data-ok>${esc(cta)}</button></div>`; };
  // a tap or a typed number inside the picker; returns 'paint' when the picker must be drawn again
  const pickAct = (e, P, V, other) => { const t = e.target, { max, zs } = pickParts(P, V, other), put = (ck, q) => { q = Math.max(0, Math.min(max(ck), Math.floor(Number(q) || 0))); if (q) V[ck] = q; else delete V[ck]; };
    if (e.type === 'input') { const i = t.closest('[data-sq]'); if (!i) return ''; if (Number(i.value) > max(i.dataset.sq)) i.value = max(i.dataset.sq); put(i.dataset.sq, i.value); return 'typed'; }
    const pc = t.closest('[data-pc]'); if (pc) { P.col = pc.dataset.pc; return 'paint'; }
    const ps = t.closest('[data-ps]'); if (ps) { ps.dataset.ps.split(',').forEach((z) => put(`${P.col}|${z}`, (V[`${P.col}|${z}`] || 0) + 1)); return 'paint'; }
    const sp = t.closest('[data-sp]'); if (sp) { put(sp.dataset.sp, (V[sp.dataset.sp] || 0) + Number(sp.dataset.by)); return 'paint'; }
    return ''; };
  const linesToV = (lines, d) => { const V = {}; (lines || []).filter((l) => l.d === d).forEach((l) => { V[`${l.c}|${l.s}`] = l.qty; }); return V; };
  const vToLines = (lines, d, V) => [...(lines || []).filter((l) => l.d !== d), ...Object.entries(V).filter(([, q]) => q > 0).map(([ck, q]) => ({ d, c: ck.split('|')[0], s: ck.split('|')[1], qty: q }))].sort(lineSort);
  // scan sheet: single customer works on the cart; group: member names on top, stock shared by the group; bag = any other list of lines (open line)
  const scanSheet = (d, c0, s0, grp, bag) => new Promise((res) => { const x = (S.shop || []).find((y) => y.d === d);
    // a scan returns the SKU's own size code (M/L/XL); the shop keys sizes as 38/40/42… — snap the scanned size
    // onto this design's real stock row so the piece counts as stock (not pre-order) and shows in the size list (8 Dec 2026)
    if (x && s0 != null && s0 !== '') { const rows = x.stock || [];
      const sm = rows.find((z) => (c0 == null || z.c === c0) && szKey(z.s) === szKey(s0)) || rows.find((z) => szKey(z.s) === szKey(s0));
      if (sm) { s0 = sm.s; if (c0 != null && sm.c && !rows.some((z) => z.c === c0)) c0 = sm.c; } }
    const P = pkNew(x, c0, s0); if (bag) { P.noOver = !bag.over; if (bag.own) { P.own = {}; Object.entries(bag.own).forEach(([k, q]) => { const [d2, c2, z2] = k.split('|'); if (d2 === d) P.own[`${c2}|${z2}`] = q; }); } }
    const keys = grp ? grp.members.map((m) => m.k) : ['_'], lines = (k) => (grp ? grp.carts[k] || [] : bag ? bag.lines : S.cart), VV = {};
    keys.forEach((k) => { VV[k] = linesToV(lines(k), d); });
    let cur = grp ? (keys.includes(S.gcur) ? S.gcur : keys[0]) : '_';
    if (!grp && !bag && c0 !== undefined) { const ck = `${c0}|${s0}`; VV._[ck] = (VV._[ck] || 0) + 1; if (!canOver()) VV._[ck] = Math.min(freeOf(d, c0, s0), VV._[ck]); }
    const other = (ck) => keys.filter((k) => k !== cur).reduce((a, k) => a + (VV[k][ck] || 0), 0), tot = (k) => Object.values(VV[k]).reduce((a, q) => a + (q || 0), 0);
    const el = document.createElement('div'); el.className = 'rh-sheet'; el.style.zIndex = '120'; el.setAttribute('data-scsheet', d); document.body.appendChild(el);
    const onBack = () => { el.remove(); res(null); }, fin = (v) => { const i = POP.lastIndexOf(onBack); if (i > -1) { POP.splice(i, 1); popSkip++; try { history.back(); } catch { popSkip--; } } el.remove(); res(v); };
    popOpen(onBack);   // phone Back closes this sheet, it does not leave the page
    const paint = () => { const box = el.querySelector('.pk-card'), top = box ? box.scrollTop : 0;
      el.innerHTML = `<div class="card pk-card"><div class="pk-in"><div class="rp-row" style="gap:14px;align-items:center">${picOf(x) ? `<img src="${esc(picOf(x))}" alt="" class="pk-th">` : ''}
        <span style="display:grid;gap:2px"><b class="pk-dn">${esc(d)}</b>${showPrice() && x.rate ? `<span class="pk-pr">${M(x.rate)}</span>` : ''}<span class="cu-s">${esc(fmtName(x.name || ''))}</span></span></div>
        ${grp ? `<div class="pk-lbl">${esc(G('whoFor'))}</div><div class="pk-mem">${grp.members.map((m) => `<button type="button" class="pk-m${m.k === cur ? ' on' : ''}" data-gm="${m.k}">${esc(memName(m))}${tot(m.k) ? `<em>${fmtNum(tot(m.k))}</em>` : ''}</button>`).join('')}</div>` : ''}
        ${szPickHtml(P, VV[cur], other, !!grp)}</div>${pickBar(P, VV[cur], other, grp ? G('saveNext') : L('addCart'), grp ? memName(grp.members.find((m) => m.k === cur)) : '')}<button data-goback data-x class="pk-x">${esc(L('back'))}</button></div>`;
      el.querySelector('.pk-card').scrollTop = top; };
    paint();
    el.oninput = (e) => { if (pickAct(e, P, VV[cur], other) === 'typed') { const top = el.querySelector('.pk-card').scrollTop, id = e.target.dataset.sq, v = e.target.value; paint();
      const i = el.querySelector(`[data-sq="${id}"]`); if (i) { i.focus(); i.value = v; try { i.setSelectionRange(v.length, v.length); } catch { } } el.querySelector('.pk-card').scrollTop = top; } };
    el.onclick = (e) => { if (e.target === el || e.target.closest('[data-x]')) return fin(null);
      const gm = e.target.closest('[data-gm]'); if (gm) { cur = gm.dataset.gm; S.gcur = cur; return paint(); }
      if (e.target.closest('[data-ok]')) { let n = 0; keys.forEach((k) => { const nl = vToLines(lines(k), d, VV[k]); n += Object.values(VV[k]).reduce((a, q) => a + (q || 0), 0);
          if (grp) grp.carts[k] = nl; else if (bag) bag.lines = nl; else S.cart = nl; }); return fin(n); }
      if (pickAct(e, P, VV[cur], other) === 'paint') paint(); }; });
  // ---------- group order ----------
  const scanOpen = (o) => { let done = false; const fn = () => { const b = document.querySelector('[data-sc-close]'); if (b) b.click(); };
    popOpen(fn); openScan({ ...o, onClose: () => { if (done) return; done = true; const i = POP.lastIndexOf(fn); if (i > -1) { POP.splice(i, 1); popSkip++; try { history.back(); } catch { popSkip--; } } } }); };   // phone Back closes the scanner
  // a scanned tag, or a design number typed by hand when the barcode will not read (Ankit 4 Dec)
  const scanFind = async (code) => { const dn = String(code || '').toUpperCase().replace(/^RUH[\s-]*/, '').trim(), hit = (S.shop || []).find((y) => String(y.d).toUpperCase() === dn);
    if (hit && !offer(hit).pre) return { d: hit.d };
    let r = null; try { r = await rpc('ruh_cust_scan', { p_code: code }); } catch { return { bad: L('scanErr') }; }
    if (!r || !r.ok) return { bad: `${code} — ${L('scanNo')}` };
    if (!(S.shop || []).some((y) => y.d === r.d)) return { bad: `${r.d} — ${L('scanNoShop')}` };
    return { d: r.d, c: r.c, s: r.s }; };
  const memName = (m) => fmtName(byId(m.id).n || m.id) + (m.label ? ` · ${m.label}` : '');
  const gPcs = (k) => ((S.grp && S.grp.carts[k]) || []).reduce((a, l) => a + l.qty, 0), gAll = () => (S.grp ? S.grp.members.reduce((a, m) => a + gPcs(m.k), 0) : 0);
  const gUsed = (d, c, z, but) => S.grp.members.reduce((a, m) => a + ((S.grp.carts[m.k] || []).filter((l, i) => l.d === d && l.c === c && l.s === z && !(but && but[0] === m.k && but[1] === i)).reduce((b, l) => b + l.qty, 0)), 0);
  let gChain = Promise.resolve(), gTimer = 0;
  const gSaveNow = () => { clearTimeout(gTimer); const g = S.grp; if (!g) return gChain;
    gChain = gChain.then(async () => { try { const r = await rpc('ruh_cust_group_save', { p: { id: g.id || null, name: g.name || '', members: g.members, carts: g.carts } }); if (r && r.ok && !g.id) g.id = r.id; else if (r && r.ok === false) toast(plain(r).msg || 'Error', true); } catch { toast('Group not saved', true); } });
    return gChain; };
  const gSave = () => { clearTimeout(gTimer); gTimer = setTimeout(gSaveNow, 600); };
  const groupHtml = () => { const g = S.grp;
    if (!g) return `<button data-gclose>← ${esc(L('back'))}</button><h2 style="font-size:20px;font-weight:600;margin:0">${esc(G('group'))}</h2><button class="btn-main big" data-gnew>+ ${esc(G('newGroup'))}</button>
      ${!S.grps ? skel(2) : S.grps.length ? `<div class="cu-s">${esc(G('openGroups'))}</div>${S.grps.map((x) => listCard({ title: `<button class="lc-t" data-gpick="${esc(x.id)}">${esc(x.id)}</button>`,
        sub: esc(dots((x.members || []).map(memName).slice(0, 3).join(', ') + ((x.members || []).length > 3 ? ` +${x.members.length - 3}` : ''), `${fmtNum(Object.values(x.carts || {}).flat().reduce((a, l) => a + (Number(l.qty) || 0), 0))} ${L('pcs')}`, x.by || '')),
        menu: menu('grp:' + x.id, [{ label: G('arch'), attr: `data-garch="${esc(x.id)}"` }]) })).join('')}` : ''}`;
    if (S.gadd) return `<button data-goback data-gaddx>← ${esc(L('back'))}</button><h2 style="font-size:20px;font-weight:600;margin:0">${esc(G('addMember'))}</h2><input id="gq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.gq || '')}">
      <div data-gclist>${((rs) => rs.slice(0, lim('gadd', 40)).map((c) => custRow(c, 'data-gmem')).join('') + moreBtn('gadd', 40, rs.length) || none())(findCust((S.gq || '').trim().toLowerCase()).filter(bookable))}</div>`;
    return `<button data-gback>← ${esc(L('back'))}</button><div class="cu-top"><b style="font-size:20px">${esc(g.id || G('newGroup'))}</b><span class="cu-s">${fmtNum(g.members.length)} ${esc(G('members'))} · ${fmtNum(gAll())} ${esc(L('pcs'))}</span></div>
      <div class="rp-row" style="gap:8px;flex-wrap:wrap"><button class="btn-main big" data-gscan ${g.members.length ? '' : 'disabled'}>${esc(L('scan'))}</button><button data-gadd>+ ${esc(G('addMember'))}</button></div>
      ${g.members.length ? '' : `<div class="card muted">${esc(G('noMembers'))}</div>`}
      ${g.members.map((m) => { const ls = g.carts[m.k] || [], open = S.gsee === m.k, c = byId(m.id);
        return `<section class="card" data-gmrow="${m.k}" style="display:grid;gap:8px"><button class="lc-t" data-gsee="${m.k}" style="text-align:left"><b>${esc(memName(m))}</b>
          <div class="cu-s">${esc(dots(c.agent || G('direct'), `${fmtNum(new Set(ls.map((l) => l.d)).size)} ${L('designs')}`, `${fmtNum(gPcs(m.k))} ${L('pcs')}`))}</div></button>
          ${open ? `<input data-glabel="${m.k}" placeholder="${esc(G('branch'))}" maxlength="40" value="${esc(m.label || '')}">
            ${ls.map((l, i) => { const mxq = freeOf(l.d, l.c, l.s) - gUsed(l.d, l.c, l.s, [m.k, i]);
              return `<div class="cu-line" data-gline><div><b>${esc(l.d)}</b><div class="cu-s">${esc(dots(colName(l.c), szL(l.s)))}${l.qty > mxq ? ` <span class="bad">${esc(T('onlyLeft', Math.max(0, mxq)))}</span>` : ''}</div></div>
              <div class="cu-step"><button data-gstep="${m.k}|${i}" data-by="-1" aria-label="-">−</button><b style="min-width:28px;text-align:center">${fmtNum(l.qty)}</b><button data-gstep="${m.k}|${i}" data-by="1" aria-label="+" ${l.qty >= mxq ? 'disabled' : ''}>+</button>
              <button data-gdel="${m.k}|${i}" aria-label="x">✕</button></div>
              ${g.members.length > 1 ? `<select data-gmove="${m.k}|${i}" class="cu-sel" aria-label="${esc(G('moveTo'))}" style="flex-basis:100%"><option value="">${esc(G('moveTo'))}…</option>${g.members.filter((y) => y.k !== m.k).map((y) => `<option value="${y.k}">${esc(memName(y))}</option>`).join('')}</select>` : ''}</div>`; }).join('') || `<div class="cu-s">${esc(L('empty'))}</div>`}
            ${ls.length ? '' : `<button data-gmdel="${m.k}">✕ ${esc(memName(m))}</button>`}` : ''}</section>`; }).join('')}
      ${gAll() ? `<button class="btn-main big" data-gplace>${esc(G('placeAll'))} · ${fmtNum(g.members.filter((m) => gPcs(m.k)).length)}</button>` : ''}`; };
  const sheet = (html, onOk) => new Promise((res) => { const el = document.createElement('div'); el.className = 'rh-sheet';
    el.innerHTML = `<div class="card" style="display:grid;gap:10px">${html}<button class="btn-main big" data-ok>${esc(L('saveB'))}</button><button data-goback data-x>${esc(L('back'))}</button></div>`;
    document.body.appendChild(el);
    const shut = () => { el.remove(); res(null); }; popOpen(shut);
    el.onclick = async (e) => { if (e.target === el || e.target.closest('[data-x]')) return popClose(shut);
      if (e.target.closest('[data-ok]')) { const v = await onOk(el); if (v) { const i = POP.lastIndexOf(shut); if (i > -1) { POP.splice(i, 1); popSkip++; try { history.back(); } catch { popSkip--; } } el.remove(); res(v); } } }; });
  const askSheet = (kind) => sheet(`<b>${esc(L('ask'))}</b>${(kind === 'order' ? ['Status back', 'Other'] : ['Switch off', 'Other']).map((f, i) =>
      `<label class="rp-row"><input type="radio" name="f" value="${f}" ${i ? '' : 'checked'}> ${esc(L(f))}</label>`).join('')}<input name="t" placeholder="${esc(L('why'))}" maxlength="300">`,
    (el) => { const field = el.querySelector('[name=f]:checked').value, text = el.querySelector('[name=t]').value.trim();
      if (!text) { toast(L('why'), true); return null; } return { field, text }; });
  const pinSheet = () => sheet(`<b>${esc(L('chPin'))}</b><input name="o" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(L('oldPin'))}" autocomplete="current-password">
      <input name="n" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(L('newPin'))}" autocomplete="new-password">`,
    async (el) => { const v = (n) => el.querySelector(`[name=${n}]`).value.trim();
      // not through save(): a PIN is never kept in the saves log
      let r; try { r = plain(await rpc('ruh_cust_change_pin', { p: { old: v('o'), new: v('n') } })); } catch { r = null; }
      if (!r || !r.ok) { toast((r && r.msg) || 'Error', true); return null; }
      toast(r.msg); setTimeout(() => goHome(), 1200); return r; });
  const loadAsks = async () => { try { S.asks = await rpc('ruh_cust_requests'); } catch { S.asks = S.asks || []; } if (S.tab === 'orders' && S.st === 'asks' && !typing()) draw(); };
  const closeDesign = () => { S.dopen = ''; S.dpick = ''; S.dP = null; S.dV = null; draw(); };
  const navDesign = (d) => { const ord = S.shopOrder || [], i = ord.indexOf(S.dopen), j = i + d; if (i < 0 || j < 0 || j >= ord.length) return; S.dopen = ord[j]; S.dpick = ''; S.dP = null; S.dV = null; draw(); };
  const POP = []; let popSkip = 0;
  try { window.__ruhPopBusy = () => root.isConnected && (POP.length > 0 || popSkip > 0); } catch { /* no window */ }   // shared/back.js leaves Back to an open popup
  const popOpen = (close) => { POP.push(close); try { history.pushState({ cuPop: POP.length }, ''); } catch { } };
  const popClose = (close) => { const i = POP.lastIndexOf(close); if (i > -1) { POP.splice(i, 1); popSkip++; try { history.back(); } catch { popSkip--; } } close(); };
  const onPop = (e) => { if (popSkip) { popSkip--; e.stopImmediatePropagation(); return; } if (!POP.length) return; e.stopImmediatePropagation(); POP.pop()(); };
  const onKey = (e) => { if (!root.isConnected) return;
    if (e.key === 'Escape' && POP.length) { e.preventDefault(); popClose(POP[POP.length - 1]); return; }
    if (S.dopen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); navDesign(e.key === 'ArrowLeft' ? -1 : 1); } };
  addEventListener('popstate', onPop, true); addEventListener('keydown', onKey);
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const loadShop = async () => { if (!roleOK('order')) return; try { S.shop = await rpc('ruh_cust_shop'); LS.put('ruh.cust.shop', S.shop); } catch { } };
  const loadClients = async () => { try { S.clients = await rpc('ruh_cust_clients'); LS.put('ruh.cust.clients', S.clients); } catch { } };
  let lastAuto = 0;
  const loadOrders = async () => {
    if (canBook && !self && S.set.auto !== false && Date.now() - lastAuto > 60000) { lastAuto = Date.now(); try { await rpc('ruh_cust_auto_dispatch'); } catch { } }
    try { S.orders = await rpc('ruh_cust_orders'); } catch { S.orders = S.orders || []; }
    if (canBook && !self) { try { S.pre = await rpc('ruh_cust_pre_ready'); } catch { S.pre = S.pre || []; } }
    // billing of each order (route, bill to, goods to, transport) — staff only; a customer's own login is sent nothing
    if (canBook && !self) { try { S.bill = await rpc('ruh_cust_order_billing', { p_ids: (S.orders || []).slice(0, 400).map((o) => o.id) }) || {}; } catch { S.bill = S.bill || {}; } } };
  const loadBal = async () => { try { S.bal = await rpc('ruh_cust_balances'); } catch { S.bal = S.bal || []; } if (S.tab === 'bal' && !typing()) draw(); };
  const loadCust = async () => { const c = byId(S.see); S.acct = null; S.ins = null; S.sum = null; S.parcels = null; draw(); if (!S.orders) await loadOrders();
    if (!c.key) { S.parcels = []; return draw(); }
    const [a, i, p] = await Promise.all([canAcct && roleOK('money') ? rpc('ruh_cust_account', { p_key: c.key }).catch(() => null) : null,
      canAcct && roleOK('owner') ? rpc('ruh_cust_insights', { p_key: c.key }).catch(() => null) : null, rpc('ruh_cust_parcels', { p_key: c.key }).catch(() => [])]);
    if (S.see !== c.id) return; S.acct = a; S.ins = i; S.parcels = Array.isArray(p) ? p : []; draw();
    if (canAcct && roleOK('money')) { const u = await rpc('ruh_cust_summary', { p_key: c.key }).catch(() => null); if (S.see === c.id) { S.sum = u && typeof u === 'object' && !Array.isArray(u) ? u : {}; draw(); } } };
  const loadChecks = async () => { if (!sa) return; try { const c = await rpc('ruh_cust_checks'); S.checks = Array.isArray(c) ? c : []; } catch { S.checks = S.checks || []; } };
  const loadLogins = async () => { if (S.sup === 'checks') { await loadChecks(); if (S.tab === 'logins' && !typing()) draw(); return; } try { if (S.sup === 'signups') S.sups = await rpc('ruh_cust_signups'); else if (S.sup === 'live') S.live = await rpc('ruh_cust_live'); } catch { }
    if (S.tab === 'logins' && !typing()) draw(); };
  // customer's own app: which screen is open (live now), 15 min with no use signs out unless "Keep me signed in"
  let lastUse = Date.now(), keepIn = false;
  const ping = () => { if (self) rpc('ruh_cust_ping', { p_screen: S.sub }).then((r) => { keepIn = !!(r && r.keep); }).catch(() => {}); };
  if (self) ['pointerdown', 'keydown'].forEach((ev) => root.addEventListener(ev, () => { lastUse = Date.now(); }));
  if (host) host.reg('cu', { items: staffNav, draw: () => draw(),
    counts: () => ({ approve: (S.orders || []).filter((o) => o.status === 'Placed' && (!viewReal() || !o.test)).length, choose: S.orders ? myToChoose().length : 0, pre: (S.pre || []).length }),
    tab: (key, arg) => { const c = arg.key ? (S.clients || []).find((x) => x.key && x.key === arg.key) : null; if (arg.key && !c) return false;
      if (key === 'see' && arg.as && va) { S.tab = 'custs'; S.see = c.id; S.as = true; S.sub = 'shop'; S.cust = c.id; loadCust(); pickCust(c.id); return true; }   // "View as customer" from the customer's page (Super Admin)
      if (key === 'see') { S.tab = 'custs'; S.as = false; S.see = c.id; S.sub = arg.sub || 'orders'; loadCust(); return true; }
      if (key === 'book' && c) { S.tab = 'book'; S.see = ''; S.as = false; S.grpOn = false; pickCust(c.id); return true; }
      goTab(key); return true; } });
  (async () => { draw();
    try { const s = await rpc('ruh_cust_settings'); if (s && typeof s === 'object' && 'pre_live' in s) { S.set = s; if (!self) LS.put('ruh.cust.set', s); } } catch { }
    if (self) { const m = S.set.me; if (!m) return goHome();
      S.clients = [{ id: m.id, n: m.n, city: m.city, key: m.key, active: true }]; S.see = m.id; S.cust = m.id; ping();
      try { const r = await rpc('ruh_cust_my_role'); if (r && r.role) S.role = r; } catch { /* old server: Owner view; the server still refuses what is not allowed */ }
      await Promise.all([loadShop(), roleOK('order') ? pickCust(m.id) : null]); return loadCust(); }
    await loadClients(); draw();
    await Promise.all([loadShop(), loadOrders(), loadChecks()]); if (!typing()) draw(); if (host) host.redraw('sl'); })();
  const timer = setInterval(async () => { if (!root.querySelector('#cuh') || !root.isConnected) return clearInterval(timer);
    if (self) { if (!keepIn && Date.now() - lastUse > 15 * 60000) { clearInterval(timer); return goHome(); } ping(); }
    if (typing() || S.tab === 'cart') return;
    await Promise.all([loadShop(), loadOrders()]); if (!typing()) draw(); }, 30000);
}
