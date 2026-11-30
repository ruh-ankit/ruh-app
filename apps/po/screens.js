// Purchase Order app (step 5b) — part 1: read screens. One call (public.ruh_po_data) gives every open PO line with the live app's
// received / cancelled / on hold / pending and status; saved data shows at once, then every 20 s "anything changed?" (ruh_po_ver).
// Tabs: Pending (by supplier, oldest first, late in red) · All POs (one card per PO, search) · Suppliers (list + details).
// Rates only with the "rates" tick and supplier names only with the "vendors" tick — the server leaves them out, not the screen.
// Part 3: New PO, Print PO (with logo), close with dispute (reason picked from a list) / reopen, and the Super Admin's Waiting tab
// (close requests + goods kept on hold: Accept / Return / Cancel). During the pilot every save goes to the server's TEST rows.
// Part 4: Edit PO and Cancel item (staff → request, Super Admin → done; the Waiting tab decides edit / cancel / short-close requests too),
// and the Archive tab (search closed POs on the server, 40 at a time).
// Part 5 (28 Nov 19:00): Super Admin can Delete a PO (reason from a list; kept in "Deleted POs", nothing is erased) and bring an
// archived PO back ("Bring back" in the Archive tab); Reopen also brings an archived PO back first, like the live app.
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { PO_MODE } from '../../shared/config.js';
import { openGrn } from './grn_screen.js';
import { openLine } from './line_screen.js';
import { openNewPO } from './new_screen.js';
import { cards as allCards, counts as allCounts, srcLines, tabCount, VIEWS, csv as allCsv, emptyFilter, SORTS, STATUSES, PAGE_STEP } from './allpos.js';
import { detailHtml } from './detail.js';
import { lightbox } from '../../shared/photo.js';
import { poImage, poPdf, saveBlob, shareFile, shareText, supplierEmail, emailPo } from './po_view.js';
import { poDocHtml, PO_DOC_CSS } from './po_doc.js';
import { openEdit, openCancel } from './change_screen.js';
import { setTitle } from '../../shared/title.js';
import { setPhotos, mainIndexes, photoFor } from './po_doc.js';
import { navHtml, wireDash } from '../../shared/dash.js';
import { overview, homeHtml } from './home.js';
import { fmtNum, fmtDay, fmtDate as dmy, fmtQty, fmtMoney, unitText } from '../../shared/format.js';

const W = {
  en: { arcd2: 'archived POs', sArc: 'Latest archived first', arcNote: 'Completed and dispute-closed POs are moved here by themselves. You can still view, print and download them.', copyNew: '⧉ Copy as new PO', delPo: 'Delete PO', whyDel: 'Why delete?', delReasons: ['Made by mistake', 'Same PO twice', 'Supplier refused the order', 'Other'], delRecv: 'Goods already came on this PO. Delete anyway?', restore: 'Bring back', mine: 'My requests', stR: { Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected' }, openPos: 'open POs', lateL: 'late lines', moreT: 'More', editPo: 'Edit PO', cancelIt: 'Cancel item', waitAp: 'Waiting for approval', arc: 'Archive', arcHint: 'Type to search closed POs', archived: 'Archived', more: 'more – type to search', newPo: '+ New PO', printPo: 'Print PO', closePo: 'Close (dispute)', reopen: 'Reopen', wait: 'Waiting', why: 'Why close?', note: 'Note (optional)', saveClose: 'Close PO', back: 'Back', print: 'Print / PDF', approve: 'Approve', reject: 'Reject', accept: 'Accept', ret: 'Return to supplier', cancelE: 'Cancel entry', sent: 'Request sent to the Super Admin', done: 'Done', err: 'Could not save. Please try again.', sure: 'Sure?', reasons: ['Supplier stopped supply', 'Rate dispute', 'Quality dispute', 'Late delivery', 'Other'], grnBtn: 'Receive goods (GRN)', test: 'TEST — practice only. The live app is still the real one.', title: 'Purchase Order', pending: 'Pending', all: 'All POs', sups: 'Suppliers', search: 'Search PO, design, colour, item', home: 'Home',
    loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Purchase Order. Ask Ankit.', none: 'Nothing here.',
    lines: 'lines', rcvH: 'Receive / history', histOnly: 'History', late: 'late', days: 'days', ordered: 'Ordered', rec: 'Received', pend: 'Pending', hold: 'On hold', can: 'Cancelled',
    exp: 'Expected', po: 'PO', by: 'By', lateOnly: 'Late only', everything: 'All', closed: 'Closed (dispute)', grn: 'GRN', code: 'Code', start: 'Next from',
    st: { Pending: 'Pending', Partial: 'Part received', 'Under Review': 'On hold', Excess: 'Excess', Received: 'Received', Cancelled: 'Cancelled', Closed: 'Closed' } },
  hi: { arcd2: 'पुराने PO', sArc: 'हाल में रखे पहले', arcNote: 'पूरे और विवाद से बंद PO अपने आप यहाँ आ जाते हैं। इन्हें देख, प्रिंट और डाउनलोड कर सकते हैं।', copyNew: '⧉ नया PO (कॉपी)', delPo: 'PO हटाएँ', whyDel: 'क्यों हटाना?', delReasons: ['गलती से बना', 'एक ही PO दो बार', 'सप्लायर ने ऑर्डर नहीं लिया', 'और कुछ'], delRecv: 'इस PO पर माल आ चुका है। फिर भी हटाएँ?', restore: 'वापस लाएँ', mine: 'मेरे अनुरोध', stR: { Pending: 'इंतज़ार', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर' }, openPos: 'खुले PO', lateL: 'देर वाली लाइन', moreT: 'और', editPo: 'PO बदलें', cancelIt: 'आइटम कैंसल', waitAp: 'मंज़ूरी बाकी', arc: 'पुराने PO', arcHint: 'बंद PO खोजने के लिए लिखें', archived: 'पुराने में गया', more: 'और – खोजने के लिए लिखें', newPo: '+ नया PO', printPo: 'PO प्रिंट', closePo: 'बंद करें (विवाद)', reopen: 'फिर खोलें', wait: 'बाकी फ़ैसले', why: 'क्यों बंद?', note: 'नोट (चाहें तो)', saveClose: 'PO बंद करें', back: 'वापस', print: 'प्रिंट / PDF', approve: 'मंज़ूर', reject: 'नामंज़ूर', accept: 'माल ठीक, ले लिया', ret: 'सप्लायर को वापस', cancelE: 'एंट्री कैंसल', sent: 'अनुरोध सुपर एडमिन को गया', done: 'हो गया', err: 'सेव नहीं हुआ। फिर कोशिश करें।', sure: 'पक्का?', reasons: ['सप्लायर ने माल देना बंद किया', 'रेट का झगड़ा', 'क्वालिटी का झगड़ा', 'बहुत देर', 'और कुछ'], grnBtn: 'माल आया (GRN)', test: 'टेस्ट — सिर्फ़ अभ्यास। असली काम अभी पुराने ऐप में।', title: 'परचेज़ ऑर्डर', pending: 'बाकी', all: 'सभी PO', sups: 'सप्लायर', search: 'PO, डिज़ाइन, रंग, आइटम खोजें', home: 'होम',
    loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास परचेज़ ऑर्डर नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।',
    lines: 'लाइन', rcvH: 'माल आया / हिसाब', histOnly: 'हिसाब', late: 'देर', days: 'दिन', ordered: 'ऑर्डर', rec: 'आया', pend: 'बाकी', hold: 'रोका', can: 'कैंसल',
    exp: 'आने की तारीख', po: 'PO', by: 'किसने', lateOnly: 'सिर्फ़ देर वाले', everything: 'सब', closed: 'बंद (विवाद)', grn: 'GRN', code: 'कोड', start: 'अगला नंबर',
    st: { Pending: 'बाकी', Partial: 'कुछ आया', 'Under Review': 'रोका', Excess: 'ज़्यादा आया', Received: 'पूरा आया', Cancelled: 'कैंसल', Closed: 'बंद' } },
  bn: { arcd2: 'পুরনো PO', sArc: 'সম্প্রতি রাখা আগে', arcNote: 'সম্পূর্ণ ও বিবাদে বন্ধ PO নিজে থেকে এখানে আসে। দেখা, প্রিন্ট ও ডাউনলোড করা যায়।', copyNew: '⧉ নতুন PO (কপি)', delPo: 'PO মুছুন', whyDel: 'কেন মুছবেন?', delReasons: ['ভুল করে বানানো', 'একই PO দুবার', 'সাপ্লায়ার অর্ডার নেয়নি', 'অন্য কিছু'], delRecv: 'এই PO-তে মাল এসে গেছে। তবুও মুছবেন?', restore: 'ফিরিয়ে আনুন', mine: 'আমার অনুরোধ', stR: { Pending: 'অপেক্ষায়', Approved: 'অনুমোদিত', Rejected: 'বাতিল' }, openPos: 'খোলা PO', lateL: 'দেরির লাইন', moreT: 'আরও', editPo: 'PO বদলান', cancelIt: 'আইটেম বাতিল', waitAp: 'অনুমোদন বাকি', arc: 'পুরনো PO', arcHint: 'বন্ধ PO খুঁজতে লিখুন', archived: 'পুরনোতে গেছে', more: 'আরও – খুঁজতে লিখুন', newPo: '+ নতুন PO', printPo: 'PO প্রিন্ট', closePo: 'বন্ধ করুন (বিবাদ)', reopen: 'আবার খুলুন', wait: 'বাকি সিদ্ধান্ত', why: 'কেন বন্ধ?', note: 'নোট (ইচ্ছে হলে)', saveClose: 'PO বন্ধ করুন', back: 'ফিরে যান', print: 'প্রিন্ট / PDF', approve: 'অনুমোদন', reject: 'বাতিল', accept: 'মাল ঠিক, নেওয়া হল', ret: 'সাপ্লায়ারকে ফেরত', cancelE: 'এন্ট্রি বাতিল', sent: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে', done: 'হয়ে গেছে', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', sure: 'নিশ্চিত?', reasons: ['সাপ্লায়ার মাল দেওয়া বন্ধ করেছে', 'রেটের বিবাদ', 'কোয়ালিটির বিবাদ', 'অনেক দেরি', 'অন্য কিছু'], grnBtn: 'মাল এসেছে (GRN)', test: 'টেস্ট — শুধু অনুশীলন। আসল কাজ এখনও পুরনো অ্যাপে।', title: 'পারচেজ অর্ডার', pending: 'বাকি', all: 'সব PO', sups: 'সাপ্লায়ার', search: 'PO, ডিজাইন, রং, আইটেম খুঁজুন', home: 'হোম',
    loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার পারচেজ অর্ডার নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।',
    lines: 'লাইন', rcvH: 'মাল এল / হিসাব', histOnly: 'হিসাব', late: 'দেরি', days: 'দিন', ordered: 'অর্ডার', rec: 'এসেছে', pend: 'বাকি', hold: 'আটকে', can: 'বাতিল',
    exp: 'আসার তারিখ', po: 'PO', by: 'কে', lateOnly: 'শুধু দেরি', everything: 'সব', closed: 'বন্ধ (বিবাদ)', grn: 'GRN', code: 'কোড', start: 'পরের নম্বর',
    st: { Pending: 'বাকি', Partial: 'কিছু এসেছে', 'Under Review': 'আটকে', Excess: 'বেশি এসেছে', Received: 'পুরো এসেছে', Cancelled: 'বাতিল', Closed: 'বন্ধ' } },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dm = (d) => fmtDay(d);
const n2 = fmtNum;
const daysBetween = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0);

// All POs words (filters, sort, lot figures, export, pins)
const AW = {
  en: { filters: 'Filters', sort: 'Sort', sorts: ['Newest first', 'Oldest first', 'Due soonest', 'Most late', 'Most pending', 'Highest value', 'Supplier A–Z', 'PO No. A–Z'],
    design: 'Design', remark: 'Remark', opt: 'Options', showing: 'Showing', openLines: 'Open lines', sup: 'Supplier', status: 'Status', item: 'Item', colour: 'Colour', from: 'From date', to: 'To date', all: 'All', clear: 'Clear', csv: '⬇ Export CSV',
    stx: { Open: 'Open (not closed)', Overdue: 'Overdue', Dispute: 'Dispute', 'Closed ⚑': 'Closed ⚑', Short: 'Short', Flag: '⚑ Red flags', Due7: 'Due this week', NoExp: 'No expected date' }, showMore: 'Show more POs', of: 'of',
    lotQty: 'Lot', lotRec: 'Lot received', lotPen: 'Lot pending', pin: '📌 Pin', unpin: '📌 Unpin', nothing: 'Nothing to export for these filters', value: 'Value', short: 'Short',
    views: { open: 'Open POs', excess: 'Excess received', short: 'Short received', dispute: 'Closed with dispute' }, myTab: '＋ My tab',
    vnote: { excess: 'Lines where more came than ordered – open and archived POs.', short: 'Lines closed short (less came than ordered) – open and archived POs.', dispute: 'POs closed with a dispute – open and archived.' },
    tabHelp: 'The search, filters and sorting you have now are saved as a tab, only for you.', tabName: 'Tab name', saveTab: 'Save tab', cancel: 'Cancel', typeName: 'Type a name for the tab',
    rmTab: 'Remove this tab? Only the tab goes. No PO data is changed.', tabSaved: 'Tab saved', arcd: 'Archived', viewPo: 'View PO', share: 'Share', image: 'Image', pdf: 'PDF', email: 'Email',
    mailTo: 'Supplier email', cc: 'Cc (optional)', msg: 'Message (optional)', send: 'Send', mailNote: 'The PO PDF goes with the mail. On the phone pick Gmail; on a PC the PDF is saved – attach it.',
    needTo: 'Enter the supplier email', wait: 'Please wait…', savedImg: 'Sharing is not possible here – saved instead', fail: 'Could not make the file: ' },
  hi: { filters: 'फ़िल्टर', sort: 'क्रम', sorts: ['नए पहले', 'पुराने पहले', 'जल्दी आने वाले', 'सबसे ज़्यादा देर', 'सबसे ज़्यादा बाकी', 'सबसे ज़्यादा रकम', 'सप्लायर A–Z', 'PO नंबर A–Z'],
    design: 'डिज़ाइन', remark: 'नोट', opt: 'विकल्प', showing: 'दिख रहे', openLines: 'खुली लाइनें', sup: 'सप्लायर', status: 'स्थिति', item: 'आइटम', colour: 'रंग', from: 'इस तारीख से', to: 'इस तारीख तक', all: 'सभी', clear: 'साफ़ करें', csv: '⬇ CSV डाउनलोड',
    stx: { Open: 'खुले (बंद नहीं)', Overdue: 'देर वाले', Dispute: 'विवाद', 'Closed ⚑': 'बंद ⚑', Short: 'कम आया', Flag: '⚑ गड़बड़ वाले', Due7: 'इस हफ़्ते आना है', NoExp: 'आने की तारीख नहीं' }, showMore: 'और PO दिखाएँ', of: 'में से',
    lotQty: 'लॉट', lotRec: 'लॉट आया', lotPen: 'लॉट बाकी', pin: '📌 ऊपर रखें', unpin: '📌 हटाएँ', nothing: 'इन फ़िल्टर में कुछ नहीं', value: 'रकम', short: 'कम आया',
    views: { open: 'खुले PO', excess: 'ज़्यादा आया', short: 'कम आया', dispute: 'विवाद से बंद' }, myTab: '＋ मेरा टैब',
    vnote: { excess: 'जिन लाइनों में ऑर्डर से ज़्यादा आया – खुले और पुराने PO।', short: 'जो लाइनें कम आकर बंद हुईं – खुले और पुराने PO।', dispute: 'विवाद से बंद PO – खुले और पुराने।' },
    tabHelp: 'अभी की खोज, फ़िल्टर और क्रम एक टैब में सेव होंगे, सिर्फ़ आपके लिए।', tabName: 'टैब का नाम', saveTab: 'टैब सेव करें', cancel: 'रहने दें', typeName: 'टैब का नाम लिखें',
    rmTab: 'यह टैब हटाएँ? सिर्फ़ टैब जाएगा। PO का कोई डेटा नहीं बदलेगा।', tabSaved: 'टैब सेव हुआ', arcd: 'पुराने में', viewPo: 'PO देखें', share: 'भेजें', image: 'फ़ोटो', pdf: 'PDF', email: 'ईमेल',
    mailTo: 'सप्लायर का ईमेल', cc: 'Cc (चाहें तो)', msg: 'संदेश (चाहें तो)', send: 'भेजें', mailNote: 'PO की PDF मेल के साथ जाएगी। फ़ोन पर Gmail चुनें; PC पर PDF सेव होगी – उसे जोड़ें।',
    needTo: 'सप्लायर का ईमेल लिखें', wait: 'रुकिए…', savedImg: 'यहाँ भेज नहीं सकते – सेव कर दिया', fail: 'फ़ाइल नहीं बनी: ' },
  bn: { filters: 'ফিল্টার', sort: 'ক্রম', sorts: ['নতুন আগে', 'পুরনো আগে', 'শীঘ্র আসবে', 'সবচেয়ে দেরি', 'সবচেয়ে বেশি বাকি', 'সবচেয়ে বেশি টাকা', 'সাপ্লায়ার A–Z', 'PO নম্বর A–Z'],
    design: 'ডিজাইন', remark: 'নোট', opt: 'বিকল্প', showing: 'দেখাচ্ছে', openLines: 'খোলা লাইন', sup: 'সাপ্লায়ার', status: 'অবস্থা', item: 'আইটেম', colour: 'রং', from: 'এই তারিখ থেকে', to: 'এই তারিখ পর্যন্ত', all: 'সব', clear: 'মুছুন', csv: '⬇ CSV ডাউনলোড',
    stx: { Open: 'খোলা (বন্ধ নয়)', Overdue: 'দেরি', Dispute: 'বিবাদ', 'Closed ⚑': 'বন্ধ ⚑', Short: 'কম এসেছে', Flag: '⚑ গোলমাল', Due7: 'এই সপ্তাহে আসার কথা', NoExp: 'আসার তারিখ নেই' }, showMore: 'আরও PO দেখান', of: 'এর মধ্যে',
    lotQty: 'লট', lotRec: 'লট এসেছে', lotPen: 'লট বাকি', pin: '📌 উপরে রাখুন', unpin: '📌 সরান', nothing: 'এই ফিল্টারে কিছু নেই', value: 'টাকা', short: 'কম এসেছে',
    views: { open: 'খোলা PO', excess: 'বেশি এসেছে', short: 'কম এসেছে', dispute: 'বিবাদে বন্ধ' }, myTab: '＋ আমার ট্যাব',
    vnote: { excess: 'যে লাইনে অর্ডারের চেয়ে বেশি এসেছে – খোলা ও পুরনো PO।', short: 'যে লাইন কম এসে বন্ধ হয়েছে – খোলা ও পুরনো PO।', dispute: 'বিবাদে বন্ধ PO – খোলা ও পুরনো।' },
    tabHelp: 'এখনকার খোঁজ, ফিল্টার ও ক্রম একটা ট্যাবে সেভ হবে, শুধু আপনার জন্য।', tabName: 'ট্যাবের নাম', saveTab: 'ট্যাব সেভ করুন', cancel: 'থাক', typeName: 'ট্যাবের নাম লিখুন',
    rmTab: 'এই ট্যাব সরাবেন? শুধু ট্যাব যাবে। PO-র কোনো ডেটা বদলাবে না।', tabSaved: 'ট্যাব সেভ হয়েছে', arcd: 'পুরনোতে', viewPo: 'PO দেখুন', share: 'পাঠান', image: 'ছবি', pdf: 'PDF', email: 'ইমেল',
    mailTo: 'সাপ্লায়ারের ইমেল', cc: 'Cc (ইচ্ছে হলে)', msg: 'বার্তা (ইচ্ছে হলে)', send: 'পাঠান', mailNote: 'PO-র PDF মেলের সাথে যাবে। ফোনে Gmail বাছুন; PC-তে PDF সেভ হবে – সেটা জুড়ে দিন।',
    needTo: 'সাপ্লায়ারের ইমেল লিখুন', wait: 'একটু অপেক্ষা…', savedImg: 'এখানে পাঠানো যায় না – সেভ করা হল', fail: 'ফাইল তৈরি হয়নি: ' },
};
const A = pick(AW);
const stName = (x) => (L('st') || {})[x] || A('stx')[x] || x;
const PINK = 'ruh.po.pins';
const myName = () => { try { return (JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).name || ''; } catch { return ''; } };
const getPins = () => { try { return JSON.parse(localStorage.getItem(PINK) || '[]'); } catch { return []; } };
let state = { d: null, ver: '', q: '', late: false, tab: 'home', hf: { sup: '', from: '', to: '' }, open: '', msg: '', doc: '', closing: '', del: false, reason: -1, note: '', busy: false, ok: '', arc: null,
  view: 'open', arcx: null, arcxAt: 0, myTabs: [], addTab: false, tabName: '', mail: null }, timer = null, root = null, onHome = null, arcT = null;

/** Pending by supplier (live Purchase → pending by vendor): oldest PO first, a line is late when its expected date has passed */
export function pendingGroups(d, today, q = '', lateOnly = false) {
  const by = {};
  (d.lines || []).filter((l) => l.pend > 0).forEach((l) => {
    const late = !!(l.exp && l.exp < today);
    if (lateOnly && !late) return;
    if (q && ![l.po, l.design, l.colour, l.item, l.sup].join(' ').toLowerCase().includes(q)) return;
    const k = d.vendors ? l.sup : l.po;
    const g = (by[k] = by[k] || { name: d.vendors ? l.sup : L('po') + ' ' + l.po, lines: [], late: 0, oldest: l.date || '', pend: {} });
    g.lines.push({ ...l, late, days: daysBetween(l.date, today) });
    if (late) g.late++;
    if (l.date && (!g.oldest || l.date < g.oldest)) g.oldest = l.date;
    g.pend[l.uom || ''] = (g.pend[l.uom || ''] || 0) + l.pend;
  });
  return Object.values(by).sort((a, b) => b.late - a.late || (a.oldest < b.oldest ? -1 : 1));
}
/** One card per PO (live All POs): its lines, totals and dispute close */
export function poCards(d, q = '') {
  const by = {}, closed = {};
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  (d.lines || []).forEach((l) => {
    if (q && ![l.po, l.design, l.colour, l.item, l.sup].join(' ').toLowerCase().includes(q)) return;
    const g = (by[l.po] = by[l.po] || { po: l.po, date: l.date, sup: l.sup, exp: l.exp, by: l.by, lines: [], pend: 0, closed: closed[l.po] || null });
    g.lines.push(l); g.pend += l.pend;
  });
  return Object.values(by).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.po < b.po ? 1 : -1));
}

/** Top strip of the Pending tab: open POs, late lines, requests waiting (live Home numbers) */
export function summary(d, today) {
  const open = new Set(), w = d.can && d.can.super ? waiting(d).n : (d.mine || []).filter((r) => r.status === 'Pending').length;
  let late = 0; (d.lines || []).forEach((l) => { if (l.pend > 0) { open.add(l.po); if (l.exp && l.exp < today) late++; } });
  return { pos: open.size, late, wait: w };
}
/** Super Admin's waiting list: close requests + goods kept on hold (live bell: getApprovals) */
export function waiting(d) {
  const byId = {}; (d.lines || []).forEach((l) => { byId[l.id] = l; });
  const held = (d.receipts || []).filter((r) => r.type === 'Received with Issue' && (r.approval || 'Pending') === 'Pending')
    .map((r) => ({ ...r, l: byId[r.line] || {} }));
  return { requests: d.requests || [], held, n: (d.requests || []).length + held.length };
}
function closedOf(d, po) { return (d.closures || []).find((c) => c.po === po) || null; }
/** the PO's data for View PO: open lines, or the archived lines of a flagged PO (problem tabs) */
const docData = () => (state.d.lines || []).some((l) => l.po === state.doc) ? state.d : { ...state.d, lines: (state.arcx || []).filter((l) => l.po === state.doc) };
function docView() {
  const d = state.d, m = state.mail, canMail = d.can && (d.can.email ?? d.can.create), dd = docData();
  const pend = (dd.lines || []).some((l) => l.po === state.doc && l.pend > 0), canRcv = pend && d.level !== 'Viewer' && !(state.arcx || []).some((l) => l.po === state.doc);
  return `<header class="top noprint"><img src="./ruh-logo.png" alt="Ruh"><span class="ttl">${L('po')} ${esc(state.doc)}</span><button id="db">${L('back')}</button></header>
    <main class="rh-enter" style="padding:16px;max-width:980px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:14px">${d.test ? `<div class="testband noprint">${L('test')}</div>` : ''}
    <div class="noprint">${detailHtml(dd, state.doc)}</div>
    <div class="noprint" style="display:grid;gap:8px">${canRcv ? `<button class="btn-main big" id="vrc" style="width:100%">${L('grnBtn')}</button>` : `<button id="dp" class="btn-main big" style="width:100%">${L('print')}</button>`}
      <div class="chips" style="justify-content:center"><button id="vsh">↗ ${A('share')}</button><button id="vim">⬇ ${A('image')}</button><button id="vpd">⬇ ${A('pdf')}</button>
      ${canMail ? `<button id="vml">✉ ${A('email')}</button>` : ''}${d.can && d.can.create ? `<button id="vcp">${L('copyNew')}</button>` : ''}${canRcv ? `<button id="dp">${L('print')}</button>` : ''}</div></div>
    ${state.msg ? `<div class="msg noprint">${esc(state.msg)}</div>` : ''}${state.ok ? `<div class="noprint" style="color:var(--green);font-weight:600">✓ ${esc(state.ok)}</div>` : ''}
    ${m ? `<div class="card noprint" style="display:grid;gap:10px"><h3>${A('email')} · ${L('po')} ${esc(state.doc)}</h3><small class="muted">${A('mailNote')}</small>
      <label class="label">${A('mailTo')}</label><input id="mto" type="email" value="${esc(m.to)}"><label class="label">${A('cc')}</label><input id="mcc" type="email" value="${esc(m.cc)}">
      <label class="label">${A('msg')}</label><textarea id="mmsg" rows="3">${esc(m.msg)}</textarea>
      <div class="chips"><button class="btn-main big" id="msend" ${state.busy ? 'disabled' : ''}>${A('send')}</button><button class="big" id="mx">${A('cancel')}</button></div></div>` : ''}
    <style>${PO_DOC_CSS}</style><div class="slip" style="padding:0;min-width:0;overflow-x:auto">${poDocHtml(dd, state.doc)}</div></main>`;
}
async function docAct(kind) {
  if (state.busy) return; state.busy = true; state.msg = ''; state.ok = A('wait'); draw();
  const d = docData(), po = state.doc;
  try {
    if (kind === 'img') saveBlob(...Object.values(await poImage(d, po)));
    else if (kind === 'pdf') saveBlob(...Object.values(await poPdf(d, po)));
    else if (kind === 'share') { const r = await shareFile(await poImage(d, po), L('po') + ' ' + po, shareText(d, po)); state.ok = r === 'saved' ? A('savedImg') : ''; state.busy = false; draw(); return; }
    else if (kind === 'mail') { const m = state.mail; if (!m.to.trim()) { state.busy = false; state.ok = ''; state.msg = A('needTo'); draw(); return; }
      const r = await emailPo(d, po, { to: m.to.trim(), cc: m.cc.trim(), msg: m.msg }); if (r !== 'cancelled') state.mail = null; }
    state.ok = '';
  } catch (e) { state.ok = ''; state.msg = A('fail') + ((e && e.message) || e); }
  state.busy = false; draw();
}
function closeView() {
  const rs = L(state.del ? 'delReasons' : 'reasons');
  return `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="ttl">${L(state.del ? 'delPo' : 'closePo')}</span><button id="cb">${L('back')}</button></header>
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${state.d.test ? `<div class="testband">${L('test')}</div>` : ''}
    <div class="card"><b style="font-size:18px">${esc(state.closing)}</b></div><label class="label">${L(state.del ? 'whyDel' : 'why')}</label>
    ${rs.map((r, i) => `<button class="big ${state.reason === i ? 'btn-main' : ''}" data-r="${i}" style="width:100%;text-align:left">${esc(r)}</button>`).join('')}
    <input id="cn" placeholder="${L('note')}" value="${esc(state.note)}">
    ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
    <button id="cs" class="btn-main big" style="width:100%" ${state.reason < 0 || state.busy ? 'disabled' : ''}>${L(state.del ? 'delPo' : 'saveClose')}</button></main>`;
}
/** Delete PO (Super Admin) = kept in "Deleted POs" with the reason (live deletePO__); asks first when goods already came */
async function delPo(sure) {
  if (state.busy) return; state.busy = true; state.msg = ''; draw();
  try { const r = await rpc('ruh_po_delete', { p_po: state.closing, p_reason: W.en.delReasons[state.reason], p_note: state.note.trim(), p_confirm: sure });
    state.busy = false;
    if (r && r.confirm && !sure) { if (confirm(L('delRecv'))) return delPo(true); draw(); return; }
    if (r && r.ok) { state.ok = L('done'); state.closing = ''; state.del = false; state.open = ''; await load(); return; }
    state.msg = (r && r.msg) || L('err');
  } catch { state.busy = false; state.msg = L('err'); }
  draw();
}
async function act(fn, args) {
  if (state.busy) return; state.busy = true; state.msg = ''; draw();
  try { const r = await rpc(fn, args); state.busy = false;
    if (r && r.ok) { state.ok = r.pending ? L('sent') : L('done'); state.closing = ''; await load(); return r; }
    state.msg = (r && r.msg) || L('err');
  } catch { state.busy = false; state.msg = L('err'); }
  draw();
}
function lineHtml(l, today, extra = '') {
  const late = l.pend > 0 && l.exp && l.exp < today;
  return `<div style="border-top:1px solid var(--sand);padding:8px 0;display:flex;gap:10px;${late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
    ${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy" style="width:44px;height:56px;object-fit:cover;border-radius:6px;flex:none">` : ''}
    <span style="flex:1"><b>${esc(l.design)}</b> · ${esc(l.colour)} · <b>${esc(l.item)}</b><br>
    <b style="font-size:18px">${n2(l.pend)} ${esc(unitText(l.uom))}</b> ${L('pend')} <span class="label">(${L('ordered')} ${n2(l.qty)} · ${L('rec')} ${n2(l.rec)}${l.hold ? ' · ' + L('hold') + ' ' + n2(l.hold) : ''}${l.can ? ' · ' + L('can') + ' ' + n2(l.can) : ''})</span><br>
    <small>${L('po')} ${esc(l.po)} · ${dm(l.date)}${l.exp ? ' · ' + L('exp') + ' ' + dm(l.exp) : ''}${late ? ` · <b style="color:var(--red)">${daysBetween(l.exp, today)} ${L('days')} ${L('late')}</b>` : ''} · ${esc((L('st') || {})[l.status] || l.status)}${l.rate != null ? ' · ₹' + n2(l.rate) : ''}</small>${extra}
    ${l.arc ? '' : `<br><button class="chip" data-line="${esc(l.id)}" style="margin-top:4px">${l.pend > 0 && state.d && state.d.can && state.d.can.receive ? L('rcvH') : L('histOnly')}</button>`}</span></div>`;
}
/** live All POs totals strip (POs · Lot qty · Lot pending · Ordered · Received · Cancelled · On hold · Pending · Open lines), on the lines shown */
function totalsHtml(cs) {
  const u = () => ({}), add = (o, k, q) => { const n = Number(q) || 0; if (!n) return; const key = String(k || '').trim() || 'No UOM'; o[key] = (o[key] || 0) + n; };
  const lq = u(), lp = u(), ord = u(), rec = u(), can = u(), hold = u(), pen = u(); let open = 0;
  cs.forEach((c) => { (c.lot || []).forEach((o) => { add(lq, o.u, o.qty); add(lp, o.u, o.pen); });
    c.lines.forEach((l) => { add(ord, l.uom, l.qty); add(rec, l.uom, l.rec); add(can, l.uom, l.can); add(hold, l.uom, l.hold); add(pen, l.uom, l.pend); if (l.pend > 0 || (l.hold || 0) > 0) open++; }); });
  const v = (o) => { const ks = Object.keys(o).sort((a, b) => (a.toUpperCase() === 'PCS' ? -1 : b.toUpperCase() === 'PCS' ? 1 : o[b] - o[a]));
    return ks.length ? ks.map((k) => `${n2(Math.round(o[k] * 1000) / 1000)} <small>${esc(k)}</small>`).join('<br>') : '0'; };
  const k = (lab, val, cls = '') => `<div class="kpi ${cls}"><span class="label">${esc(lab)}</span><b style="font-size:22px">${val}</b></div>`;
  return `<div class="card kpis" style="grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:14px 18px">${k('POs', n2(cs.length))}${k(A('lotQty'), v(lq))}${k(A('lotPen'), v(lp))}
    ${k(L('ordered'), v(ord))}${k(L('rec'), v(rec), 'green')}${k(L('can'), v(can))}${k(L('hold'), v(hold))}${k(L('pend'), v(pen), 'amber')}${k(A('openLines'), n2(open))}</div>`;
}
/** one PO in All POs (live layout): header with PO no, supplier, lot, date, due, made by, order by, status and the buttons;
 *  on a PC every line shows at once as a row (image, design, colour, item + MAIN, remark, ordered … pending, status, Options) */
function poCardHtml(d, c, pins, today, wide) {
  const due = c.all.filter((l) => l.pend > 0 && l.exp).map((l) => l.exp).sort()[0], ob = (c.lines.find((l) => l.orderBy) || {}).orderBy;
  const mi = new Set(mainIndexes(c.all).map((i) => c.all[i] && c.all[i].id)), open = state.open === c.po, canRcv = !c.arc && c.pend > 0 && d.level !== 'Viewer';
  const head = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
      <button class="oc" data-k="${esc(c.po)}" style="flex:1;min-width:220px;height:auto;min-height:52px;padding:0;display:grid;gap:2px;text-align:left;border-radius:0;color:var(--ink)">
        <span><b style="font-size:18px;color:var(--maroon)">${pins.includes(c.po) ? '📌 ' : ''}${esc(c.po)}</b> <b>${esc(c.sup || '')}</b>
          ${c.lot.length ? c.lot.map((o) => `<span class="tot" style="margin-left:6px">${A('lotQty')} ${n2(o.qty)} ${esc(unitText(o.u))}</span> <small class="muted">${A('lotRec')} ${n2(o.rec)} · ${A('lotPen')} ${n2(o.pen)}</small>`).join('') : ''}
          ${c.arc ? `<span class="chip" style="min-height:0;padding:0 8px">${A('arcd')}</span>` : ''}</span>
        <small class="muted">${dm(c.date)}${due ? ' · ' + L('exp') + ' ' + dm(due) : ''}${c.by ? ' · ' + esc(c.by) : ''}${ob ? ' · Order by ' + esc(ob) : ''} · ${c.lines.length} ${L('lines')}${c.pend ? ' · ' + n2(c.pend) + ' ' + L('pend') : ''}${d.rates && c.value ? ' · ₹' + n2(c.value) : ''}</small>
        ${c.flagTxt ? `<small style="color:var(--red);font-weight:600">⚑ ${esc(c.flagTxt.replace('Excess', stName('Excess')).replace('Short', A('short')))}</small>` : ''}</button>
      <span class="chip" style="pointer-events:none;min-height:30px">${esc(stName(c.status))}</span>
      ${canRcv ? `<button class="btn-main" data-hrcv="${esc(c.po)}">${L('grnBtn')}</button>` : ''}
      <button data-doc="${esc(c.po)}">${A('viewPo')}</button>
      <button data-k="${esc(c.po)}" class="ocm" aria-label="${L('moreT')}">⋯</button>
      <button data-pin="${esc(c.po)}" title="${pins.includes(c.po) ? A('unpin') : A('pin')}" style="color:${pins.includes(c.po) ? 'var(--gold)' : 'var(--sand)'}">★</button></div>`;
  const row = (l) => `<tr${l.pend > 0 && l.exp && l.exp < today ? ' class="late"' : ''}><td>${photoFor(l) ? `<img class="thumb" src="${esc(photoFor(l))}" alt="" loading="lazy">` : '<span class="thumb" style="display:inline-block"></span>'}</td>
      <td><b>${esc(l.design)}</b></td><td>${esc(l.colour)}</td><td>${esc(l.item)}${mi.has(l.id) ? ' <span class="chip" style="min-height:0;padding:0 6px;font-size:11px">Main</span>' : ''}</td><td><small class="muted">${esc(l.remark || '')}</small></td>
      <td class="n">${n2(l.qty)} <small>${esc(unitText(l.uom))}</small></td><td class="n">${n2(l.rec || 0)}</td><td class="n">${l.can ? n2(l.can) : '–'}</td><td class="n">${l.hold ? n2(l.hold) : '–'}</td><td class="n"><b>${n2(l.pend)}</b></td>
      <td><small>${esc((L('st') || {})[l.status] || l.status)}</small></td><td>${l.arc ? '' : `<button data-line="${esc(l.id)}">${A('opt')}</button>`}${cancelBtn(d, c, l)}</td></tr>`;
  const table = `<div class="scroll-x"><table class="hist polines"><tr><th></th><th>${A('design')}</th><th>${A('colour')}</th><th>${A('item')}</th><th>${A('remark')}</th>
      <th class="n">${L('ordered')}</th><th class="n">${L('rec')}</th><th class="n">${L('can')}</th><th class="n">${L('hold')}</th><th class="n">${L('pend')}</th><th>${A('status')}</th><th></th></tr>${c.lines.map(row).join('')}</table></div>`;
  const actions = `<div class="chips" style="margin-top:4px">
      ${d.can && d.can.create ? `<button class="chip" data-copy="${esc(c.po)}">${L('copyNew')}</button>` : ''}
      ${c.arc ? '' : `${d.can && d.can.edit && !c.closed ? ((d.waitEdit || []).includes(c.po) ? `<span class="chip">${L('waitAp')}</span>` : `<button class="chip" data-edit="${esc(c.po)}">${L('editPo')}</button>`) : ''}
      ${d.can && d.can.close && c.pend > 0 && !c.closed ? `<button class="chip" data-close="${esc(c.po)}">${L('closePo')}</button>` : ''}
      ${d.can && d.can.super && c.closed ? `<button class="chip" data-reopen="${esc(c.po)}">${L('reopen')}</button>` : ''}
      ${d.can && d.can.super ? `<button class="chip" data-del="${esc(c.po)}" style="color:var(--red)">${L('delPo')}</button>` : ''}`}</div>`;
  return `<div class="card" style="display:grid;gap:10px${pins.includes(c.po) ? ';box-shadow:inset 3px 0 0 var(--gold),var(--shadow)' : ''}">${head}
    ${wide ? table : open ? c.lines.map((l) => lineHtml(l, today, cancelBtn(d, c, l))).join('') : ''}${open ? actions : ''}</div>`;
}
function draw() {
  if (!root) return;
  setTitle('PO', state.doc ? 'Print PO' : { home: 'Home', pend: 'Pending', all: 'All POs', wait: 'Waiting', mine: 'My requests', sup: 'Suppliers', arc: 'Archive' }[state.tab]);
  if (state.doc && state.d) {
    root.innerHTML = docView();
    const on = (id, fn) => { const e = root.querySelector(id); if (e) e.onclick = fn; };
    on('#db', () => { state.doc = ''; state.mail = null; state.msg = ''; state.ok = ''; draw(); });
    on('#dp', () => window.print());
    on('#vrc', () => { stop(); const po = state.doc; state.doc = ''; openGrn(root, state.d, () => openPO(root, onHome), () => load(true), po); });
    root.querySelectorAll('[data-lb]').forEach((i) => i.onclick = () => lightbox(i.src));
    wireDash(root, () => {});
    on('#vsh', () => docAct('share')); on('#vim', () => docAct('img')); on('#vpd', () => docAct('pdf'));
    on('#vml', () => { state.mail = state.mail ? null : { to: supplierEmail(state.d, state.doc), cc: '', msg: '' }; state.msg = ''; draw(); });
    on('#mx', () => { state.mail = null; draw(); });
    on('#msend', () => docAct('mail'));
    [['#mto', 'to'], ['#mcc', 'cc'], ['#mmsg', 'msg']].forEach(([id, k]) => { const e = root.querySelector(id); if (e) e.oninput = () => { state.mail[k] = e.value; }; });
    on('#vcp', () => { stop(); const po = state.doc, d = docData(); state.doc = ''; state.ok = '';
      openNewPO(root, state.d, () => openPO(root, onHome), () => load(true), { po, lines: (d.lines || []).filter((l) => l.po === po) }); });
    return;
  }
  if (state.closing && state.d) {
    root.innerHTML = closeView();
    root.querySelector('#cb').onclick = () => { state.closing = ''; state.del = false; state.msg = ''; draw(); };
    root.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { state.reason = Number(b.dataset.r); draw(); });
    root.querySelector('#cn').oninput = (e) => { state.note = e.target.value; };
    root.querySelector('#cs').onclick = () => {
      if (state.del) return delPo(false);
      const why = W.en.reasons[state.reason] + (state.note.trim() ? ' – ' + state.note.trim() : '');
      act('ruh_po_close', { p_po: state.closing, p_reason: why });
    };
    return;
  }
  const f = document.activeElement && document.activeElement.id === 'oq' ? document.activeElement.selectionStart : null;   // refresh never disturbs typing
  const today = todayIST(), q = state.q.trim().toLowerCase(), d = state.d;
  let body = '';
  if (!d) body = `<p>${state.msg ? '' : L('loading')}</p>`;
  else if (state.tab === 'home') body = homeHtml(overview(d, state.hf, today), d, state.hf, lang(), stName, myName());
  else if (state.tab === 'pend') {
    const gs = pendingGroups(d, today, q, state.late), sm = summary(d, today);
    body = `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><span class="chip" style="height:auto">${sm.pos} ${L('openPos')}</span>
      <span class="chip" style="height:auto;${sm.late ? 'background:#FDECEC;color:var(--red)' : ''}">${sm.late} ${L('lateL')}</span>${sm.wait ? `<span class="chip" style="height:auto">${sm.wait} ${L('waitAp')}</span>` : ''}</div>` + (gs.length ? gs.map((g) => `<div class="card"><button class="og" data-k="${esc(g.name)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left">
        <b style="flex:1;font-size:17px">${esc(g.name)}</b>
        ${g.late ? `<span class="chip" style="height:auto;background:#FDECEC;color:var(--red)">${g.late} ${L('late')}</span>` : ''}
        <span class="label">${g.lines.length} ${L('lines')} · ${Object.keys(g.pend).map((u) => n2(g.pend[u]) + ' ' + esc(u)).join(' · ')}</span></button>
        ${state.open === g.name ? g.lines.map((l) => lineHtml(l, today)).join('') : ''}</div>`).join('') : `<p>${L('none')}</p>`);
  } else if (state.tab === 'all') {
    const fl = state.f || (state.f = emptyFilter()), pins = getPins(), vb = viewBase(), all = allCards(d, fl, q, today, pins, vb, state.arcx || []), cs = all.slice(0, state.page || PAGE_STEP);
    const wide = typeof innerWidth === 'number' && innerWidth >= 900, nLines = all.reduce((a, c) => a + c.lines.length, 0);
    body = viewTabsHtml(d) + filtersHtml(d, fl, q, today) + `<small class="label">${A('showing')} ${cs.length} ${A('of')} ${all.length} POs · ${nLines} ${L('lines')}</small>` + totalsHtml(all)
      + (cs.length ? cs.map((c) => poCardHtml(d, c, pins, today, wide)).join('') : `<p>${L('none')}</p>`)
      + (all.length > cs.length ? `<button id="omp" class="big" style="width:100%">${A('showMore')} (${all.length - cs.length})</button>` : '');
  } else if (state.tab === 'mine') {
    const col = { Pending: '#9a5b00', Approved: 'var(--green)', Rejected: 'var(--red)' };
    body = (d.mine || []).map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}<br>
        <b style="color:${col[r.status] || 'inherit'}">${esc((L('stR') || {})[r.status] || r.status)}</b>${r.by ? ' · ' + esc(r.by) : ''}${r.note ? ' · ' + esc(r.note) : ''} <small class="label">${dm(String(r.at || '').slice(0, 10))}</small></div>`).join('') || `<p>${L('none')}</p>`;
  } else if (state.tab === 'arc') {
    const a = state.arc;
    // live Archive: "Showing x of y archived POs (latest first)", sort, and each PO with its lines, GRNs, flags and View / PDF / Restore
    const so = state.arcSort || 'arc', srt = { arc: (x, y) => String(y.archivedAt).localeCompare(String(x.archivedAt)), new: (x, y) => String(y.date).localeCompare(String(x.date)),
      old: (x, y) => String(x.date).localeCompare(String(y.date)), value: (x, y) => (y.value || 0) - (x.value || 0), sup: (x, y) => String(x.supplier).localeCompare(String(y.supplier)),
      po: (x, y) => String(x.po).localeCompare(String(y.po), undefined, { numeric: true }) }[so];
    const flagTxt = (p) => (p.flags || []).map((f) => stName(f.charAt(0) + f.slice(1).toLowerCase())).join(' · ');
    body = !a ? `<p>${L('loading')}</p>` : `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <small class="muted">${A('showing')} ${a.pos.length} ${A('of')} ${a.total || a.pos.length} ${L('arcd2')}</small>
        <select id="oas" style="width:auto">${[['arc', L('sArc')], ['new', A('sNew') || 'Newest first'], ['old', A('sOld') || 'Oldest first'], ['value', A('sValue') || 'Highest value'], ['sup', 'Supplier A–Z'], ['po', 'PO No. A–Z']]
          .map(([k, t]) => `<option value="${k}"${so === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      <small class="muted">${L('arcNote')}</small>`
      + (a.pos.length ? a.pos.slice().sort(srt).map((p) => `<div class="card" style="display:grid;gap:10px">
        <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:200px;display:grid;gap:2px">
          <button class="oc" data-k="${esc(p.po)}" style="padding:0;min-height:0;justify-content:start;text-align:left;color:var(--ink)"><b style="font-size:18px;color:var(--maroon)">${esc(p.po)}</b> <b>${esc(p.supplier || '')}</b></button>
          <small class="muted">${dmy(p.date)}${p.value != null ? ' · ' + fmtMoney(p.value) : ''}${p.by ? ' · ' + esc(p.by) : ''} · ${L('archived')} ${dmy(String(p.archivedAt || '').slice(0, 10))}</small></div>
          <span class="chips">${p.dispute || (p.flags || []).length ? `<span class="chip" style="pointer-events:none;color:var(--red)">${L('closed')} ⚑</span>` : `<span class="chip" style="pointer-events:none">${L('closed')}</span>`}
          ${flagTxt(p) ? `<span class="chip" style="pointer-events:none;color:var(--red)">⚑ ${esc(flagTxt(p))}</span>` : ''}</span></div>
        <div style="display:flex;gap:6px 22px;flex-wrap:wrap">${p.lines.map((l) => `<span><small class="muted">${esc(l.design)} · ${esc(l.colour)} · ${esc(l.item)}</small> <b>${n2(l.rec)} / ${fmtQty(l.qty, l.uom)}</b>${l.can ? ` <small class="muted">${L('can')} ${n2(l.can)}</small>` : ''}</span>`).join('')}</div>
        ${p.dispute ? `<small style="color:var(--red)">${esc(p.dispute)}</small>` : ''}
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="chips" style="flex:1">${(p.grns || []).map((g) => `<span class="chip" style="pointer-events:none">${esc(g)}</span>`).join('')}</span>
          <button data-adoc="${esc(p.po)}">${A('viewPo')}</button><button data-apdf="${esc(p.po)}">PDF</button>
          ${d.can && d.can.super ? `<button data-restore="${esc(p.po)}">${L('restore')}</button>` : ''}</div></div>`).join('')
      + (a.total > a.pos.length ? `<p class="label">+${a.total - a.pos.length} ${L('more')}</p>` : '') : `<p>${L('none')}</p>`);
  } else if (state.tab === 'wait') {
    const w = waiting(d);
    body = (w.requests.map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}<br><small>${esc(r.by)}</small>
        <div class="langs" style="justify-content:flex-start;margin-top:6px"><button class="chip on" data-ap="${esc(r.id)}">${L('approve')}</button><button class="chip" data-rj="${esc(r.id)}">${L('reject')}</button></div></div>`).join('')
      + w.held.map((h) => `<div class="card"><b>${esc(h.l.po || '')}</b> · ${esc(h.l.design || '')} · ${esc(h.l.colour || '')} · <b>${esc(h.l.item || '')}</b><br>
        <b>${n2(h.qty)} ${esc(unitText(h.l.uom || ''))}</b> · <span style="color:#9a5b00">${esc(h.issue || '')}</span>${h.what ? ' · ' + esc(h.what) : ''}<br><small>${esc(h.by)} · ${dm(h.date)}${h.grn ? ' · ' + esc(h.grn) : ''}</small>
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap;margin-top:6px"><button class="chip on" data-is="${esc(h.id)}" data-a="Accepted">${L('accept')}</button>
          <button class="chip" data-is="${esc(h.id)}" data-a="Returned">${L('ret')}</button><button class="chip" data-is="${esc(h.id)}" data-a="Cancelled">${L('cancelE')}</button></div></div>`).join(''))
      || `<p>${L('none')}</p>`;
  } else {
    const info = {}; (d.supplierInfo || []).forEach((s) => { info[String(s.name).toUpperCase()] = s; });
    const list = (d.suppliers || []).filter((s) => !q || s.name.toLowerCase().includes(q));
    body = list.length ? list.map((s) => { const i = info[String(s.name).toUpperCase()] || {};
      return `<div class="card"><b style="font-size:17px">${esc(s.name)}</b> <span class="label">${s.code ? L('code') + ' ' + esc(s.code) : ''}${s.start ? ' · ' + L('start') + ' ' + esc(s.start) : ''}</span>
        ${i.contact || i.phone ? `<br><small>${esc([i.contact, i.phone].filter(Boolean).join(' · '))}</small>` : ''}${i.gstin ? `<br><small>GSTIN ${esc(i.gstin)}</small>` : ''}</div>`; }).join('') : `<p>${L('none')}</p>`;
  }
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="ttl">${L('title')}</span><button id="oh">${L('home')}</button></header>
    <main style="padding:16px;max-width:${state.tab === 'home' || state.tab === 'all' ? 1180 : 860}px;margin:0 auto;display:grid;gap:12px">
      ${d && d.test ? `<div class="testband">${L('test')}</div>` : ''}
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(state.ok)}</div>` : ''}
      ${state.tab === 'home' ? '' : (() => { const mk = d && d.can && d.can.create, rv = d && d.level !== 'Viewer';   // one main action: New PO for those who make POs, else Receive (Home has them as tiles)
        return `<div style="display:grid;grid-template-columns:${mk && rv ? '1fr 1fr' : '1fr'};gap:8px">${mk ? `<button id="on" class="btn-main big">${L('newPo')}</button>` : ''}
          ${rv ? `<button id="og" class="${mk ? '' : 'btn-main '}big">${L('grnBtn')}</button>` : ''}</div>`; })()}
      ${navHtml(tabList(d).map(([k, name]) => ({ key: k, name: name.replace(/ \(\d+\)$/, ''), ic: NAV_IC[k] || 'list', n: k === 'wait' ? waiting(d).n : 0 })), state.tab)}
      ${state.tab === 'home' ? '' : `<input id="oq" placeholder="${state.tab === 'arc' ? L('arcHint') : L('search')}" value="${esc(state.q)}">`}
      ${state.tab === 'pend' ? `<div class="langs" style="justify-content:flex-start"><button class="chip ${state.late ? '' : 'on'}" data-l="0">${L('everything')}</button>
        <button class="chip ${state.late ? 'on' : ''}" data-l="1">${L('lateOnly')}</button></div>` : ''}
      ${body}</main>`;
  const qi = root.querySelector('#oq');
  if (qi && f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  if (qi) qi.oninput = () => { state.q = qi.value; if (state.tab === 'arc') { clearTimeout(arcT); arcT = setTimeout(arcLoad, 400); } else draw(); };
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.open = ''; draw(); if (state.tab === 'arc') arcLoad(); });
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openEdit(root, state.d, b.dataset.edit, back, saved); });
  root.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openCancel(root, state.d, b.dataset.cancel, back, saved); });
  root.querySelectorAll('[data-line]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; const id = b.dataset.line, ln = (state.d.lines || []).find((x) => x.id === id) || {};
    openLine(root, state.d, id, back, () => load(true), (lid) => openCancel(root, state.d, lid, back, saved), !!closedOf(state.d, ln.po)); window.scrollTo(0, 0); });
  root.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { state.late = b.dataset.l === '1'; draw(); });
  root.querySelectorAll('.og,.oc,.ocm').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  root.querySelector('#oh').onclick = () => { stop(); onHome && onHome(); };
  root.querySelectorAll('[data-doc]').forEach((b) => b.onclick = () => { state.doc = b.dataset.doc; draw(); });
  // archived PO: its lines go to the view (and PDF) like the flagged archive lines
  const arcOpen = (po) => { const p = ((state.arc || {}).pos || []).find((x) => x.po === po); if (!p) return false;
    state.arcx = (state.arcx || []).filter((l) => l.po !== po).concat(p.lines.map((l) => ({ ...l, po: p.po, date: p.date, sup: p.supplier, by: p.by, arc: 1 }))); state.doc = po; return true; };
  root.querySelectorAll('[data-adoc]').forEach((b) => b.onclick = () => { if (arcOpen(b.dataset.adoc)) draw(); });
  root.querySelectorAll('[data-apdf]').forEach((b) => b.onclick = () => { if (arcOpen(b.dataset.apdf)) { draw(); docAct('pdf'); } });
  const oas = root.querySelector('#oas'); if (oas) oas.onchange = () => { state.arcSort = oas.value; draw(); };
  root.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => { state.closing = b.dataset.close; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-reopen]').forEach((b) => b.onclick = () => { if (confirm(L('sure'))) act('ruh_po_reopen', { p_po: b.dataset.reopen }); });
  root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { state.closing = b.dataset.del; state.del = true; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-restore]').forEach((b) => b.onclick = async () => { if (!confirm(L('sure'))) return;
    const r = await act('ruh_po_restore', { p_po: b.dataset.restore }); if (r) { state.open = ''; arcLoad(); } });
  root.querySelectorAll('[data-ap],[data-rj]').forEach((b) => b.onclick = () => act('ruh_po_decide', { p_id: b.dataset.ap || b.dataset.rj, p_approve: !!b.dataset.ap, p_note: '' }));
  root.querySelectorAll('[data-is]').forEach((b) => b.onclick = () => act('ruh_po_issue', { p_id: b.dataset.is, p_action: b.dataset.a, p_remark: '' }));
  root.querySelectorAll('[data-copy]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; const po = b.dataset.copy;
    const own = (state.d.lines || []).filter((l) => l.po === po);
    openNewPO(root, state.d, () => openPO(root, onHome), () => load(true), { po, lines: own.length ? own : (state.arcx || []).filter((l) => l.po === po) }); });
  // All POs: problem tabs and My tabs (live renderTabs / setView / addMyTab / removeMyTab)
  root.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => setView(b.dataset.v));
  root.querySelectorAll('[data-rm]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); removeMyTab(b.dataset.rm); });
  const oadd = root.querySelector('#oadd'); if (oadd) oadd.onclick = () => { state.addTab = !state.addTab; state.tabName = ''; draw(); const i = root.querySelector('#otn'); if (i) i.focus(); };
  const otn = root.querySelector('#otn'); if (otn) { otn.oninput = () => { state.tabName = otn.value; }; otn.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addMyTab(); } }; }
  const ots = root.querySelector('#ots'); if (ots) ots.onclick = addMyTab;
  const otx = root.querySelector('#otx'); if (otx) otx.onclick = () => { state.addTab = false; draw(); };
  // All POs: filters, sort, paging, pins, CSV
  root.querySelectorAll('[data-fl]').forEach((e) => e.onchange = () => { state.f[e.dataset.fl] = e.value; state.page = PAGE_STEP; draw(); });
  const ofl = root.querySelector('#ofl'); if (ofl) ofl.onclick = () => { state.fOpen = !state.fOpen; draw(); };
  const ofc = root.querySelector('#ofc'); if (ofc) ofc.onclick = () => { state.f = emptyFilter(); state.q = ''; state.page = PAGE_STEP; draw(); };
  const omp = root.querySelector('#omp'); if (omp) omp.onclick = () => { state.page = (state.page || PAGE_STEP) + PAGE_STEP; draw(); };
  root.querySelectorAll('[data-pin]').forEach((b) => b.onclick = () => { const p = getPins(), po = b.dataset.pin, i = p.indexOf(po);
    if (i >= 0) p.splice(i, 1); else p.unshift(po); try { localStorage.setItem(PINK, JSON.stringify(p.slice(0, 30))); } catch { /* private */ } draw(); });
  const ocs = root.querySelector('#ocsv'); if (ocs) ocs.onclick = () => {
    const t = allCsv(state.d, state.f, state.q.trim().toLowerCase(), todayIST(), viewBase(), state.arcx || []); if (!t) { state.msg = A('nothing'); draw(); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
    a.download = 'POs ' + todayIST() + '.csv'; document.body.appendChild(a); a.click(); a.remove(); };
  // Home (live Overview): summary filters, reload, quick cards, Receive on an overdue line
  root.querySelectorAll('[data-hf]').forEach((e) => e.onchange = () => { state.hf[e.dataset.hf] = e.value; draw(); });
  const hclr = root.querySelector('#hclr'); if (hclr) hclr.onclick = () => { state.hf = { sup: '', from: '', to: '' }; draw(); };
  const hrl = root.querySelector('#hrl'); if (hrl) hrl.onclick = () => load();
  wireDash(root, homeGo);
  const hgrn = root.querySelector('#hgrn'); if (hgrn) hgrn.onclick = () => { stop(); openGrn(root, state.d, () => openPO(root, onHome), () => load(true)); };
  root.querySelectorAll('[data-hrcv]').forEach((b) => b.onclick = () => { stop(); openGrn(root, state.d, () => openPO(root, onHome), () => load(true), b.dataset.hrcv); });
  const on_ = root.querySelector('#on');
  if (on_) on_.onclick = () => { stop(); state.ok = ''; openNewPO(root, state.d, () => openPO(root, onHome), () => load(true)); };
  const og = root.querySelector('#og');
  if (og) og.onclick = () => { stop(); openGrn(root, state.d, () => openPO(root, onHome), () => load(true)); };
}
/** the tab's base list: a My tab keeps the base it was saved on (live viewBase) */
function viewBase() {
  if (String(state.view).startsWith('c:')) { const t = state.myTabs.find((x) => 'c:' + x.id === state.view); return t ? t.base : 'open'; }
  return state.view || 'open';
}
function viewTabsHtml(d) {
  const b = (v, name, n, warn) => `<button class="chip ${state.view === v ? 'on' : ''}" data-v="${esc(v)}" style="${warn && state.view !== v ? 'color:var(--red);' : ''}height:auto;min-height:40px">${esc(name)}${n !== '' && n != null ? ` <b>${n}</b>` : ''}${
    v.startsWith('c:') && state.view === v ? ` <span data-rm="${esc(v.slice(2))}" title="✕" style="padding:0 4px">✕</span>` : ''}</button>`;
  const arcOk = d.can && d.can.arc, vb = viewBase(), note = (A('vnote') || {})[vb];
  return `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap;gap:6px">${VIEWS.map((v) => b(v, A('views')[v], v === 'open' ? tabCount(d, [], 'open') : (state.arcx || !arcOk) ? (tabCount(d, state.arcx || [], v) || '') : '…', v !== 'open')).join('')}
    ${state.myTabs.map((t) => b('c:' + t.id, t.name, '')).join('')}<button class="chip" id="oadd">${A('myTab')}</button></div>
    ${state.addTab ? `<div class="card" style="display:grid;gap:8px"><small class="label">${A('tabHelp')}</small><label class="label">${A('tabName')}</label>
      <input id="otn" maxlength="30" value="${esc(state.tabName)}"><div class="langs" style="justify-content:flex-start;gap:6px"><button class="btn-main big" id="ots">${A('saveTab')}</button><button class="big" id="otx">${A('cancel')}</button></div></div>` : ''}
    ${note ? `<small class="label" style="color:var(--red)">${esc(note)}</small>` : ''}`;
}
/** live setView: a problem tab or My tab starts from clear filters (sort kept); a My tab then puts back its saved filters */
function setView(v) {
  state.view = v; state.open = ''; state.page = PAGE_STEP; state.addTab = false;
  const t = String(v).startsWith('c:') && state.myTabs.find((x) => 'c:' + x.id === v), sort = (state.f || emptyFilter()).sort;
  state.f = { ...emptyFilter(), sort }; state.q = '';
  if (t) { Object.keys(t.f || {}).forEach((k) => { if (k === 'q') state.q = String(t.f.q); else if (k in state.f) state.f[k] = String(t.f[k]); }); if (Object.values(t.f || {}).some(Boolean)) state.fOpen = true; }
  if (viewBase() !== 'open') loadArcx();
  draw();
}
async function loadArcx(force) {
  if (!force && state.arcx && Date.now() - state.arcxAt < 3e5) return;
  state.arcxAt = Date.now();
  try { const r = await rpc('ruh_po_flagged', { p_test: PO_MODE === 'test' }); state.arcx = (r && r.lines) || []; }
  catch { state.arcx = state.arcx || []; }
  if (state.tab === 'all' && !state.doc && !state.closing) draw();
}
async function saveTabs(tabs) {
  try { const r = await rpc('ruh_po_mytabs_save', { p_tabs: tabs }); if (r && r.ok) { state.myTabs = r.tabs || tabs; return true; } state.msg = (r && r.msg) || L('err'); }
  catch { state.msg = L('err'); }
  return false;
}
async function addMyTab() {
  const name = state.tabName.trim().replace(/\s+/g, ' ');
  if (!name) { state.msg = A('typeName'); draw(); return; }
  const f = {}; Object.entries(state.f || {}).forEach(([k, v]) => { if (v) f[k] = v; }); if (state.q.trim()) f.q = state.q.trim();
  const t = { id: Date.now().toString(36), name: name.slice(0, 30), base: viewBase(), f };
  if (await saveTabs(state.myTabs.concat([t]))) { state.view = 'c:' + t.id; state.addTab = false; state.ok = A('tabSaved'); state.msg = ''; }
  draw();
}
async function removeMyTab(id) {
  const t = state.myTabs.find((x) => x.id === id); if (!t || !confirm(t.name + ' – ' + A('rmTab'))) return;
  if (await saveTabs(state.myTabs.filter((x) => x.id !== id))) { state.ok = ''; setView('open'); } else draw();
}
/** All POs filter panel (live: Sort, Supplier, Status, Item, Colour, From, To, Clear, Export) — every list shows its counts */
function filtersHtml(d, f, q, today) {
  const ls = srcLines(d, state.arcx || [], viewBase()), on = ['sup', 'status', 'item', 'colour', 'from', 'to'].filter((k) => f[k]).length;
  const sel = (k, opts) => { const n = allCounts(ls, f, q, today, k);
    const list = opts || Object.keys(n).sort((a, b) => a.localeCompare(b));
    return `<label class="label">${A(k)}</label><select data-fl="${k}"><option value="">${A('all')}</option>${list.filter((x) => n[x] || f[k] === x)
      .map((x) => `<option value="${esc(x)}" ${f[k] === x ? 'selected' : ''}>${esc(k === 'status' ? stName(x) : x)} (${n[x] || 0})</option>`).join('')}</select>`; };
  const head = `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><button class="chip ${on ? 'on' : ''}" id="ofl">${A('filters')}${on ? ' (' + on + ')' : ''} ${state.fOpen ? '▴' : '▾'}</button>
    <select data-fl="sort" style="width:auto;min-height:44px">${SORTS.map((s, i) => `<option value="${s}" ${f.sort === s ? 'selected' : ''}>${A('sorts')[i]}</option>`).join('')}</select>
    <button class="chip" id="ocsv">${A('csv')}</button></div>`;
  if (!state.fOpen) return head;
  return head + `<div class="card" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">
    <span>${sel('sup')}</span><span>${sel('status', STATUSES)}</span><span>${sel('item')}</span><span>${sel('colour')}</span>
    <span><label class="label">${A('from')}</label><input type="date" data-fl="from" value="${esc(f.from)}"></span>
    <span><label class="label">${A('to')}</label><input type="date" data-fl="to" value="${esc(f.to)}"></span>
    <button class="big" id="ofc">${A('clear')}</button></div>`;
}
/** "Cancel item" button on a PO line (or "waiting for approval" when a cancel request is already sent) */
function cancelBtn(d, c, l) {
  if (!d.can || !d.can.cancel || c.closed || !(l.pend > 0)) return '';
  return (d.waitCancel || []).includes(l.id) ? `<br><span class="chip" style="height:auto">${L('waitAp')}</span>`
    : `<br><button class="chip" data-cancel="${esc(l.id)}" style="margin-top:4px">${L('cancelIt')}</button>`;
}
const back = () => openPO(root, onHome);
const saved = (r) => { state.ok = r.requested || r.pending ? L('sent') : L('done'); openPO(root, onHome); };
async function arcLoad() {
  const q = state.q.trim();
  try { const r = await rpc('ruh_po_archive', { p_q: q, p_limit: 40 }); if (state.q.trim() !== q || state.tab !== 'arc') return;
    state.arc = r && r.ok ? r : { pos: [], total: 0 }; if (r && !r.ok) state.msg = r.msg || ''; }
  catch { state.msg = L('offline'); }
  draw();
}
/** Tabs: the same on phone and PC; when there are more than 4, the extra ones sit under "More ▾" (common point 28 Nov 14:40) */
export function tabList(d) {
  const t = [['home', L('home')], ['pend', L('pending')], ['all', L('all')]];
  if (d && d.can && d.can.super) t.push(['wait', L('wait') + (waiting(d).n ? ' (' + waiting(d).n + ')' : '')]);
  else if (d && (d.mine || []).length) t.push(['mine', L('mine') + ((d.mine || []).filter((r) => r.status === 'Pending').length ? ' (' + d.mine.filter((r) => r.status === 'Pending').length + ')' : '')]);
  if (d && d.vendors) t.push(['sup', L('sups')]);
  if (d && d.can && d.can.arc) t.push(['arc', L('arc')]);
  return t;
}
const NAV_IC = { home: 'home', pend: 'clock', all: 'list', wait: 'check', mine: 'file', sup: 'users', arc: 'archive' };
/** a number on the Home cards opens the exact list behind it (tab:, st:<status>[|sort], view:<problem tab>, sup:<supplier>, act:) */
function homeGo(v) {
  const [k, rest] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
  if (k === 'act') return root.querySelector(rest === 'new' ? '#on' : '#hgrn') && (rest === 'new'
    ? (stop(), state.ok = '', openNewPO(root, state.d, () => openPO(root, onHome), () => load(true)))
    : (stop(), openGrn(root, state.d, () => openPO(root, onHome), () => load(true))));
  if (k === 'tab') { state.tab = rest; state.open = ''; draw(); if (rest === 'arc') arcLoad(); return; }
  state.tab = 'all'; state.q = ''; state.page = PAGE_STEP; state.open = '';
  if (k === 'view') { setView(rest); draw(); return; }
  state.view = 'open'; state.f = emptyFilter();
  if (k === 'st') { const [st, sort] = rest.split('|'); state.f.status = st; if (sort) state.f.sort = sort; }
  if (k === 'sup') { state.f.sup = rest; state.f.status = 'Overdue'; }
  state.fOpen = true; draw();
}
async function load(quiet) {
  try { const d = await rpc(PO_MODE === 'test' ? 'ruh_po_test_data' : 'ruh_po_data'); state.d = d; state.ver = d.ver; state.msg = ''; LS.set('ruh.po', JSON.stringify(d)); }
  catch (e) { state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline'); }
  if (!quiet) draw();     // quiet = the GRN screen is open: only the data is refreshed
  return state.d;
}
async function poll() {
  if (document.hidden) return;
  try { const v = await rpc('ruh_po_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }
export function openPO(el, goHome) {
  rpc('ruh_po_photos').then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) setPhotos(x); }).catch(() => {});
  root = el; onHome = goHome;
  if (state.fOpen === undefined) state.fOpen = typeof innerWidth === 'number' && innerWidth >= 900;   // live: the filters are always shown on a PC
  rpc('ruh_po_mytabs').then((t) => { if (Array.isArray(t)) { state.myTabs = t; if (state.tab === 'all' && !state.doc) draw(); } }).catch(() => {});
  try { state.d = JSON.parse(LS.get('ruh.po') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  draw(); load();
  stop(); timer = setInterval(poll, 20000);
}
