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
import { softDraw } from '../../shared/soft.js';
import { save as saveOnce, saveDoor, poTest, practice, setPractice } from './po_save.js';
import { PO_MODE, canSeeMasterLinks } from '../../shared/config.js';
const PO_LIVE = () => PO_MODE === 'live';
import { rpc } from '../../shared/auth.js';
import { openLabels } from '../../shared/labels.js';
import { lang, pick } from '../../shared/words.js';
import { openGrn } from './grn_screen.js';
import { openLine } from './line_screen.js';
import { openNewPO, printPoDoc } from './new_screen.js';
import { cards as allCards, counts as allCounts, srcLines, tabCount, VIEWS, csv as allCsv, emptyFilter, SORTS, STATUSES, PAGE_STEP } from './allpos.js';
import { detailHtml } from './detail.js';
import { lightbox } from '../../shared/photo.js';
import { poImage, poPdf, saveBlob, shareFile, shareText, supplierEmail, emailPo, askKind, shareWhatsApp, swWords } from './po_view.js';
import { poDocHtml, PO_DOC_CSS } from './po_doc.js';
import { openEdit, openCancel } from './change_screen.js';
import { setTitle } from '../../shared/title.js';
import { setPhotos, mainIndexes, photoFor } from './po_doc.js';
import { reportHtml, reportLoad, wireReport, rstate } from './vendor_report.js';
import { openPoReportsFull } from '../../shared/po_reports_full.js';   // premium PO reports screen (mock port, live data, 3 languages)
import { navHtml, wireDash, icon } from '../../shared/dash.js';
import { overview, homeHtml, setBillsN } from './home.js';
import { buyHtml, wireBuy, loadBuy, B as BUY } from './purchase.js';
import { loadCards, cardLine, cardBtn, cardMissing } from './vendor_cards.js';   // 2 Jan 2027: the vendor card (GST number, phone, address) opens from the Suppliers place
import { fmtNum, fmtDay, fmtDate as dmy, fmtQty, fmtMoney, unitText, fmtName, plural, fmtTime, fmtStamp } from '../../shared/format.js';
import { stats, menu, listCard, statusChip, dots, topBar, wireMenus, howTo } from '../../shared/clean.js';
import { dupsHtml, loadDups, wireDups } from '../../shared/dups.js';
import { askItem, wireAsk } from './ask.js';
import { sure } from '../../shared/ui.js';
import { smart, readyHtml, briefHtml, nextChip, SMART_CSS, SW as SMW, setSX, timelineHtml } from './smart.js';
// ---- PO smart phase 2: promised date + supplier card ----
import { latestByPo, openPromise, pw as promW } from './promise.js';
import { supCardHtml } from './supplier_card.js';
import { cashHtml, cashBtn } from './cashout.js';   // PO phase 3: money-to-pay plan (read-only, rates tick)

const W = {
  en: { prOn: 'Practice', prBar: 'TEST – practice entries only', prOff: 'Back to real', chk: 'Run check now', chkOk: 'All good', chkLines: 'open lines checked', chkK: { missing: 'Details missing', totals: 'Sheet totals differ', unit: 'No unit', rate: 'No rate', name: 'Name will change', error: 'Cell error' }, sim: 'Similar names', same: 'Same', keep: 'keep', diff: 'Different', simNone: 'No look-alike names.', simKinds: { supplier: 'Supplier', colour: 'Colour', item: 'Item' }, lines2: 'lines', roles: 'Roles & powers', rOpens: 'Opens', rPeople: 'People', rEdit: 'Change levels and powers in Master Links.', notReady: 'Not ready on the server yet', delL: 'Deleted', newR: 'New', dups: 'Duplicates', arcd2: 'archived POs', sArc: 'Latest archived first', arcNote: 'Completed and dispute-closed POs are moved here by themselves. You can still view, print and download them.', copyNew: '⧉ Copy as new PO', delPo: 'Delete PO', whyDel: 'Why delete?', delReasons: ['Made by mistake', 'Same PO twice', 'Supplier refused the order', 'Other'], delRecv: 'Goods already came on this PO. Delete anyway?', restore: 'Bring back', arcNow: 'Archive closed POs now', arcNowN: 'closed POs moved to the archive', mine: 'My requests', stR: { Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected' }, openPos: 'open POs', lateL: 'late lines', moreT: 'More', editPo: 'Edit PO', cancelIt: 'Cancel item', waitAp: 'Waiting for approval', arc: 'Archive', arcHint: 'Type to search closed POs', archived: 'Archived', more: 'more – type to search', newPo: '+ New PO', printPo: 'Print PO', closePo: 'Close (dispute)', reopen: 'Reopen', wait: 'Waiting', why: 'Why close?', note: 'Note (optional)', saveClose: 'Close PO', back: 'Back', print: 'Print / PDF', approve: 'Approve', reject: 'Reject', accept: 'Accept', ret: 'Return to supplier', cancelE: 'Cancel entry', sent: 'Request sent to the Super Admin', done: 'Done', err: 'Could not save. Please try again.', sure: 'Sure?', reasons: ['Supplier stopped supply', 'Rate dispute', 'Quality dispute', 'Late delivery', 'Other'], grnBtn: 'Receive goods (GRN)', title: 'Purchase Order', pending: 'Pending', all: 'Orders', sups: 'Suppliers', rep: 'Report', search: 'Search PO, design, colour, item', home: 'Home', dups: 'Duplicates',
    loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Purchase Order. Ask Ankit.', none: 'Nothing here.', noneSearch: 'No match — try a PO or design number.',
    lines: 'lines', line1: 'line', rcvH: 'Goods came / history', histOnly: 'History', late: 'late', days: 'days', ordered: 'Ordered', rec: 'Received', pend: 'Pending', hold: 'On hold', can: 'Cancelled',
    exp: 'Expected', po: 'PO', by: 'By', buy: 'Goods in', billsP: 'Bills', closed: 'Closed (dispute)', grn: 'GRN', code: 'Code', start: 'Next from',
    st: { Pending: 'Pending', Partial: 'Part received', 'Under Review': 'On hold', Excess: 'Excess', Received: 'Received', Cancelled: 'Cancelled', Closed: 'Closed' } },
  hi: { prOn: 'अभ्यास', prBar: 'TEST – सिर्फ़ अभ्यास की एंट्री', prOff: 'असली पर लौटें', chk: 'अभी जाँचें', chkOk: 'सब ठीक', chkLines: 'खुली लाइनें जाँचीं', chkK: { missing: 'जानकारी अधूरी', totals: 'शीट का जोड़ अलग', unit: 'यूनिट नहीं', rate: 'रेट नहीं', name: 'नाम बदलेगा', error: 'सेल में गलती' }, sim: 'मिलते-जुलते नाम', same: 'एक ही', keep: 'रखें', diff: 'अलग', simNone: 'कोई मिलता-जुलता नाम नहीं।', simKinds: { supplier: 'सप्लायर', colour: 'रंग', item: 'आइटम' }, lines2: 'लाइन', roles: 'पद और अधिकार', rOpens: 'खुलता है', rPeople: 'लोग', rEdit: 'पद और अधिकार मास्टर लिंक्स में बदलें।', notReady: 'सर्वर पर अभी तैयार नहीं', delL: 'हटाए गए', newR: 'नया', dups: 'दोहरी एंट्री', arcd2: 'पुराने PO', sArc: 'हाल में रखे पहले', arcNote: 'पूरे और विवाद से बंद PO अपने आप यहाँ आ जाते हैं। इन्हें देख, प्रिंट और डाउनलोड कर सकते हैं।', copyNew: '⧉ नया PO (कॉपी)', delPo: 'PO हटाएँ', whyDel: 'क्यों हटाना?', delReasons: ['गलती से बना', 'एक ही PO दो बार', 'सप्लायर ने ऑर्डर नहीं लिया', 'और कुछ'], delRecv: 'इस PO पर माल आ चुका है। फिर भी हटाएँ?', restore: 'वापस लाएँ', arcNow: 'बंद PO अभी पुराने में भेजें', arcNowN: 'बंद PO पुराने में गए', mine: 'मेरे अनुरोध', stR: { Pending: 'इंतज़ार', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर' }, openPos: 'खुले PO', lateL: 'देर वाली लाइन', moreT: 'और', editPo: 'PO बदलें', cancelIt: 'आइटम कैंसल', waitAp: 'मंज़ूरी बाकी', arc: 'पुराने PO', arcHint: 'बंद PO खोजने के लिए लिखें', archived: 'पुराने में गया', more: 'और – खोजने के लिए लिखें', newPo: '+ नया PO', printPo: 'PO प्रिंट', closePo: 'बंद करें (विवाद)', reopen: 'फिर खोलें', wait: 'बाकी फ़ैसले', why: 'क्यों बंद?', note: 'नोट (चाहें तो)', saveClose: 'PO बंद करें', back: 'वापस', print: 'प्रिंट / PDF', approve: 'मंज़ूर', reject: 'नामंज़ूर', accept: 'माल ठीक, ले लिया', ret: 'सप्लायर को वापस', cancelE: 'एंट्री कैंसल', sent: 'अनुरोध सुपर एडमिन को गया', done: 'हो गया', err: 'सेव नहीं हुआ। फिर कोशिश करें।', sure: 'पक्का?', reasons: ['सप्लायर ने माल देना बंद किया', 'रेट का झगड़ा', 'क्वालिटी का झगड़ा', 'बहुत देर', 'और कुछ'], grnBtn: 'माल आया (GRN)', title: 'परचेज़ ऑर्डर', pending: 'बाकी', all: 'ऑर्डर', sups: 'सप्लायर', rep: 'रिपोर्ट', search: 'PO, डिज़ाइन, रंग, आइटम खोजें', home: 'होम',
    loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास परचेज़ ऑर्डर नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।', noneSearch: 'कोई मिलान नहीं — PO या डिज़ाइन नंबर से खोजें।',
    lines: 'लाइन', line1: 'लाइन', rcvH: 'माल आया / हिसाब', histOnly: 'हिसाब', late: 'देर', days: 'दिन', ordered: 'ऑर्डर', rec: 'आया', pend: 'बाकी', hold: 'रोका', can: 'कैंसल',
    exp: 'आने की तारीख', po: 'PO', by: 'किसने', buy: 'माल आया', billsP: 'बिल', closed: 'बंद (विवाद)', grn: 'GRN', code: 'कोड', start: 'अगला नंबर',
    st: { Pending: 'बाकी', Partial: 'कुछ आया', 'Under Review': 'रोका', Excess: 'ज़्यादा आया', Received: 'पूरा आया', Cancelled: 'कैंसल', Closed: 'बंद' } },
  bn: { prOn: 'অনুশীলন', prBar: 'TEST – শুধু অনুশীলনের এন্ট্রি', prOff: 'আসলে ফিরুন', chk: 'এখনই যাচাই', chkOk: 'সব ঠিক', chkLines: 'খোলা লাইন যাচাই হল', chkK: { missing: 'তথ্য অসম্পূর্ণ', totals: 'শিটের যোগফল আলাদা', unit: 'ইউনিট নেই', rate: 'রেট নেই', name: 'নাম বদলাবে', error: 'সেলে ভুল' }, sim: 'একরকম নাম', same: 'একই', keep: 'রাখুন', diff: 'আলাদা', simNone: 'একরকম কোনো নাম নেই।', simKinds: { supplier: 'সাপ্লায়ার', colour: 'রং', item: 'আইটেম' }, lines2: 'লাইন', roles: 'পদ ও ক্ষমতা', rOpens: 'খোলে', rPeople: 'লোক', rEdit: 'পদ ও ক্ষমতা মাস্টার লিংকসে বদলান।', notReady: 'সার্ভারে এখনও তৈরি নয়', delL: 'মোছা হয়েছে', newR: 'নতুন', dups: 'দুবার এন্ট্রি', arcd2: 'পুরনো PO', sArc: 'সম্প্রতি রাখা আগে', arcNote: 'সম্পূর্ণ ও বিবাদে বন্ধ PO নিজে থেকে এখানে আসে। দেখা, প্রিন্ট ও ডাউনলোড করা যায়।', copyNew: '⧉ নতুন PO (কপি)', delPo: 'PO মুছুন', whyDel: 'কেন মুছবেন?', delReasons: ['ভুল করে বানানো', 'একই PO দুবার', 'সাপ্লায়ার অর্ডার নেয়নি', 'অন্য কিছু'], delRecv: 'এই PO-তে মাল এসে গেছে। তবুও মুছবেন?', restore: 'ফিরিয়ে আনুন', arcNow: 'বন্ধ PO এখনই পুরনোতে পাঠান', arcNowN: 'বন্ধ PO পুরনোতে গেছে', mine: 'আমার অনুরোধ', stR: { Pending: 'অপেক্ষায়', Approved: 'অনুমোদিত', Rejected: 'বাতিল' }, openPos: 'খোলা PO', lateL: 'দেরির লাইন', moreT: 'আরও', editPo: 'PO বদলান', cancelIt: 'আইটেম বাতিল', waitAp: 'অনুমোদন বাকি', arc: 'পুরনো PO', arcHint: 'বন্ধ PO খুঁজতে লিখুন', archived: 'পুরনোতে গেছে', more: 'আরও – খুঁজতে লিখুন', newPo: '+ নতুন PO', printPo: 'PO প্রিন্ট', closePo: 'বন্ধ করুন (বিবাদ)', reopen: 'আবার খুলুন', wait: 'বাকি সিদ্ধান্ত', why: 'কেন বন্ধ?', note: 'নোট (ইচ্ছে হলে)', saveClose: 'PO বন্ধ করুন', back: 'ফিরে যান', print: 'প্রিন্ট / PDF', approve: 'অনুমোদন', reject: 'বাতিল', accept: 'মাল ঠিক, নেওয়া হল', ret: 'সাপ্লায়ারকে ফেরত', cancelE: 'এন্ট্রি বাতিল', sent: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে', done: 'হয়ে গেছে', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', sure: 'নিশ্চিত?', reasons: ['সাপ্লায়ার মাল দেওয়া বন্ধ করেছে', 'রেটের বিবাদ', 'কোয়ালিটির বিবাদ', 'অনেক দেরি', 'অন্য কিছু'], grnBtn: 'মাল এসেছে (GRN)', title: 'পারচেজ অর্ডার', pending: 'বাকি', all: 'অর্ডার', sups: 'সাপ্লায়ার', rep: 'রিপোর্ট', search: 'PO, ডিজাইন, রং, আইটেম খুঁজুন', home: 'হোম',
    loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার পারচেজ অর্ডার নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।', noneSearch: 'কোনো মিল নেই — PO বা ডিজাইন নম্বর দিয়ে খুঁজুন।',
    lines: 'লাইন', line1: 'লাইন', rcvH: 'মাল এল / হিসাব', histOnly: 'হিসাব', late: 'দেরি', days: 'দিন', ordered: 'অর্ডার', rec: 'এসেছে', pend: 'বাকি', hold: 'আটকে', can: 'বাতিল',
    exp: 'আসার তারিখ', po: 'PO', by: 'কে', buy: 'মাল এল', billsP: 'বিল', closed: 'বন্ধ (বিবাদ)', grn: 'GRN', code: 'কোড', start: 'পরের নম্বর',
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
    rmTab: 'Remove this tab?', tabSaved: 'Tab saved', arcd: 'Archived', viewPo: 'View PO', share: 'Share', image: 'Image', pdf: 'PDF', email: 'Email',
    mailTo: 'Supplier email', cc: 'Cc (optional)', msg: 'Message (optional)', send: 'Send', mailNote: 'The PO PDF goes with the mail. On the phone pick Gmail; on a PC the PDF is saved – attach it.',
    needTo: 'Enter the supplier email', wait: 'Please wait…', savedImg: 'Sharing is not possible here – saved instead', fail: 'Could not make the file: ' },
  hi: { filters: 'फ़िल्टर', sort: 'क्रम', sorts: ['नए पहले', 'पुराने पहले', 'जल्दी आने वाले', 'सबसे ज़्यादा देर', 'सबसे ज़्यादा बाकी', 'सबसे ज़्यादा रकम', 'सप्लायर A–Z', 'PO नंबर A–Z'],
    design: 'डिज़ाइन', remark: 'नोट', opt: 'विकल्प', showing: 'दिख रहे', openLines: 'खुली लाइनें', sup: 'सप्लायर', status: 'स्थिति', item: 'आइटम', colour: 'रंग', from: 'इस तारीख से', to: 'इस तारीख तक', all: 'सभी', clear: 'साफ़ करें', csv: '⬇ CSV डाउनलोड',
    stx: { Open: 'खुले (बंद नहीं)', Overdue: 'देर वाले', Dispute: 'विवाद', 'Closed ⚑': 'बंद ⚑', Short: 'कम आया', Flag: '⚑ गड़बड़ वाले', Due7: 'इस हफ़्ते आना है', NoExp: 'आने की तारीख नहीं' }, showMore: 'और PO दिखाएँ', of: 'में से',
    lotQty: 'लॉट', lotRec: 'लॉट आया', lotPen: 'लॉट बाकी', pin: '📌 ऊपर रखें', unpin: '📌 हटाएँ', nothing: 'इन फ़िल्टर में कुछ नहीं', value: 'रकम', short: 'कम आया',
    views: { open: 'खुले PO', excess: 'ज़्यादा आया', short: 'कम आया', dispute: 'विवाद से बंद' }, myTab: '＋ मेरा टैब',
    vnote: { excess: 'जिन लाइनों में ऑर्डर से ज़्यादा आया – खुले और पुराने PO।', short: 'जो लाइनें कम आकर बंद हुईं – खुले और पुराने PO।', dispute: 'विवाद से बंद PO – खुले और पुराने।' },
    tabHelp: 'अभी की खोज, फ़िल्टर और क्रम एक टैब में सेव होंगे, सिर्फ़ आपके लिए।', tabName: 'टैब का नाम', saveTab: 'टैब सेव करें', cancel: 'रहने दें', typeName: 'टैब का नाम लिखें',
    rmTab: 'यह टैब हटाएँ?', tabSaved: 'टैब सेव हुआ', arcd: 'पुराने में', viewPo: 'PO देखें', share: 'भेजें', image: 'फ़ोटो', pdf: 'PDF', email: 'ईमेल',
    mailTo: 'सप्लायर का ईमेल', cc: 'Cc (चाहें तो)', msg: 'संदेश (चाहें तो)', send: 'भेजें', mailNote: 'PO की PDF मेल के साथ जाएगी। फ़ोन पर Gmail चुनें; PC पर PDF सेव होगी – उसे जोड़ें।',
    needTo: 'सप्लायर का ईमेल लिखें', wait: 'रुकिए…', savedImg: 'यहाँ भेज नहीं सकते – सेव कर दिया', fail: 'फ़ाइल नहीं बनी: ' },
  bn: { filters: 'ফিল্টার', sort: 'ক্রম', sorts: ['নতুন আগে', 'পুরনো আগে', 'শীঘ্র আসবে', 'সবচেয়ে দেরি', 'সবচেয়ে বেশি বাকি', 'সবচেয়ে বেশি টাকা', 'সাপ্লায়ার A–Z', 'PO নম্বর A–Z'],
    design: 'ডিজাইন', remark: 'নোট', opt: 'বিকল্প', showing: 'দেখাচ্ছে', openLines: 'খোলা লাইন', sup: 'সাপ্লায়ার', status: 'অবস্থা', item: 'আইটেম', colour: 'রং', from: 'এই তারিখ থেকে', to: 'এই তারিখ পর্যন্ত', all: 'সব', clear: 'মুছুন', csv: '⬇ CSV ডাউনলোড',
    stx: { Open: 'খোলা (বন্ধ নয়)', Overdue: 'দেরি', Dispute: 'বিবাদ', 'Closed ⚑': 'বন্ধ ⚑', Short: 'কম এসেছে', Flag: '⚑ গোলমাল', Due7: 'এই সপ্তাহে আসার কথা', NoExp: 'আসার তারিখ নেই' }, showMore: 'আরও PO দেখান', of: 'এর মধ্যে',
    lotQty: 'লট', lotRec: 'লট এসেছে', lotPen: 'লট বাকি', pin: '📌 উপরে রাখুন', unpin: '📌 সরান', nothing: 'এই ফিল্টারে কিছু নেই', value: 'টাকা', short: 'কম এসেছে',
    views: { open: 'খোলা PO', excess: 'বেশি এসেছে', short: 'কম এসেছে', dispute: 'বিবাদে বন্ধ' }, myTab: '＋ আমার ট্যাব',
    vnote: { excess: 'যে লাইনে অর্ডারের চেয়ে বেশি এসেছে – খোলা ও পুরনো PO।', short: 'যে লাইন কম এসে বন্ধ হয়েছে – খোলা ও পুরনো PO।', dispute: 'বিবাদে বন্ধ PO – খোলা ও পুরনো।' },
    tabHelp: 'এখনকার খোঁজ, ফিল্টার ও ক্রম একটা ট্যাবে সেভ হবে, শুধু আপনার জন্য।', tabName: 'ট্যাবের নাম', saveTab: 'ট্যাব সেভ করুন', cancel: 'থাক', typeName: 'ট্যাবের নাম লিখুন',
    rmTab: 'এই ট্যাব সরাবেন?', tabSaved: 'ট্যাব সেভ হয়েছে', arcd: 'পুরনোতে', viewPo: 'PO দেখুন', share: 'পাঠান', image: 'ছবি', pdf: 'PDF', email: 'ইমেল',
    mailTo: 'সাপ্লায়ারের ইমেল', cc: 'Cc (ইচ্ছে হলে)', msg: 'বার্তা (ইচ্ছে হলে)', send: 'পাঠান', mailNote: 'PO-র PDF মেলের সাথে যাবে। ফোনে Gmail বাছুন; PC-তে PDF সেভ হবে – সেটা জুড়ে দিন।',
    needTo: 'সাপ্লায়ারের ইমেল লিখুন', wait: 'একটু অপেক্ষা…', savedImg: 'এখানে পাঠানো যায় না – সেভ করা হল', fail: 'ফাইল তৈরি হয়নি: ' },
};
const A = pick(AW);
const stName = (x) => (L('st') || {})[x] || A('stx')[x] || x;
const PINK = 'ruh.po.pins';
const myName = () => { try { return (JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).name || ''; } catch { return ''; } };
const getPins = () => { try { return JSON.parse(localStorage.getItem(PINK) || '[]'); } catch { return []; } };
let state = { d: null, ver: '', q: '', tab: 'home', hf: { sup: '', from: '', to: '' }, open: '', msg: '', doc: '', closing: '', del: false, reason: -1, note: '', busy: false, ok: '', arc: null,
  view: 'open', arcx: null, arcxAt: 0, myTabs: [], addTab: false, tabName: '', mail: null }, timer = null, root = null, onHome = null, arcT = null;

/** Super Admin's waiting list: close requests + goods kept on hold (live bell: getApprovals) */
export function waiting(d) {
  const byId = {}; (d.lines || []).forEach((l) => { byId[l.id] = l; });
  const held = (d.receipts || []).filter((r) => r.type === 'Received with Issue' && (r.approval || 'Pending') === 'Pending')
    .map((r) => ({ ...r, l: byId[r.line] || {} }));
  return { requests: d.requests || [], held, n: (d.requests || []).length + held.length };
}
/** audit #19 / #23: nothing read in one mode (practice / real) or by one person is shown in the other */
function wipeCaches() { state.arcx = null; state.arcxAt = 0; state.arc = null; state.skus = {}; state.doc = ''; state.mail = null; BUY.d = null; BUY.at = 0; BUY.ret = null; BUY.bill = { v: '', grns: {}, gst: 5 }; rstate.d = null; rstate.shown = null; }
const meKey = () => { try { const m = JSON.parse(localStorage.getItem('ruh.me') || 'null'); return m ? String(m.username || m.name || '') : ''; } catch { return ''; } };
/** My requests "seen" marks (live seen ticks): a decided request is new until the person opens My requests; kept on this phone */
const SEEN_K = 'ruh.po.seen', seenKey = (r) => r.id + '|' + r.status;
const seenSet = () => { try { return new Set(JSON.parse(LS.get(SEEN_K) || '[]')); } catch { return new Set(); } };
export const unseen = (d) => { const s = seenSet(); return ((d && d.mine) || []).filter((r) => r.status !== 'Pending' && !s.has(seenKey(r))); };
function markSeen(d) { const s = seenSet(); ((d && d.mine) || []).forEach((r) => { if (r.status !== 'Pending') s.add(seenKey(r)); }); LS.set(SEEN_K, JSON.stringify([...s].slice(-300))); }
/** the smart layer (smart.js): worked out once per data version + day; the server record (ruh_po_smart) adds closed POs */
let smMemo = { k: '', v: null };
function smartOf() { const d = state.d; if (!d) return null; const k = (d.ver || '') + '|' + todayIST() + '|' + (state.sx ? 1 : 0) + '|' + (d.lines || []).length;
  if (smMemo.k !== k) smMemo = { k, v: smart(d, todayIST(), state.sx) }; return smMemo.v; }
function smartLoad() { if (state.sxBusy) return; state.sxBusy = true;
  rpc('ruh_po_smart').then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) { state.sx = x; setSX(x); if (here() && !state.doc && ['home', 'smart', 'all'].includes(state.tab)) draw(); } }).catch(() => {}).finally(() => { state.sxBusy = false; });
  promLoad(); }
// ---- PO smart phase 2: promised dates (ruh_po_promises) — read with the server record and again after a save ----
function promLoad() { rpc('ruh_po_promises').then((x) => { if (!Array.isArray(x)) return; const k = JSON.stringify(x); if (k === state.pxKey) return;
  state.pxKey = k; state.plist = x; state.px = latestByPo(x); if (timer && here() && !state.closing && (state.doc || state.tab === 'smart')) draw(); }).catch(() => {}); }
function promWire() {
  root.querySelectorAll('[data-promise]').forEach((b) => b.onclick = async () => {
    const ok = await openPromise({ pos: b.dataset.promise.split('|'), sup: b.dataset.psup || '', lg: lang(), today: todayIST() });
    if (ok) { state.ok = promW(lang())('saved'); promLoad(); draw(); } });
  root.querySelectorAll('[data-supback]').forEach((b) => b.onclick = () => { state.supCard = ''; draw(); window.scrollTo(0, 0); });
}
// ---- end phase 2 ----
function closedOf(d, po) { return (d.closures || []).find((c) => c.po === po) || null; }
/** the PO's data for View PO: open lines, or the archived lines of a flagged PO (problem tabs) */
const docData = () => (state.d.lines || []).some((l) => l.po === state.doc) ? state.d : { ...state.d, lines: (state.arcx || []).filter((l) => l.po === state.doc) };
// SKUs of the open PO: read once per PO (and again after 60 s), then the page is drawn again
function loadSkus(po) { state.skus = state.skus || {}; const c = state.skus[po]; if (c && (c.busy || Date.now() - c.at < 60000)) return;
  state.skus[po] = { ...(c || {}), busy: true, at: Date.now() };
  rpc('ruh_po_skus', { p_po: po }).then((r) => { state.skus[po] = { rows: Array.isArray(r) ? r : [], at: Date.now() }; if (state.doc === po && JSON.stringify(r) !== JSON.stringify((c || {}).rows)) draw(); })
    .catch(() => { state.skus[po] = { rows: (c || {}).rows || [], at: Date.now() }; }); }
// every SKU made from the open PO (Ankit 5 Dec: "Print labels for this PO" opens the label screen with them filled in)
const poSkuList = () => [...new Set((((state.skus || {})[state.doc] || {}).rows || []).flatMap((x) => (x.skus || []).map((y) => y.sku)).filter(Boolean))];
if (typeof document !== 'undefined' && !window.__ruhPoLbl) { window.__ruhPoLbl = 1; document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-po-labels]'); if (!b) return; const l = poSkuList(); if (l.length) openLabels(l); }); }
// SKU sticker (Ankit 11 Dec 23:07): one small block per design of this PO (design no. + RUH…colour codes) on A4-16 / A4-8 label sheets
if (typeof document !== 'undefined' && !window.__ruhPoStk) { window.__ruhPoStk = 1; document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-po-sticker]'); if (!b) return; import('../../shared/sku_sticker.js').then((m) => m.openPoSticker(state.doc, ((state.skus || {})[state.doc] || {}).rows)); }); }
// Own link for every screen (Ankit 26 Dec 2026): the address names the sub-tab, the Deleted list, Money to pay, an open supplier and an open PO.
// One place for reports (Ankit 26 Dec 2026): Ruh Central > Reports > Purchase. People who can open Ruh Central go there;
// everyone else keeps the same 12 tabs here, so nobody loses a report.
const REPW = { en: ['Purchase reports are in Ruh Central', 'Reports › Purchase — every purchase report in one place.', 'Open Purchase reports'], hi: ['परचेज़ रिपोर्ट Ruh Central में हैं', 'रिपोर्ट › परचेज़ — हर परचेज़ रिपोर्ट एक ही जगह।', 'परचेज़ रिपोर्ट खोलें'], bn: ['পারচেজ রিপোর্ট Ruh Central-এ আছে', 'রিপোর্ট › পারচেজ — সব পারচেজ রিপোর্ট এক জায়গায়।', 'পারচেজ রিপোর্ট খুলুন'] };
function goCentralReports() { stop(); location.assign('/central/reports/purchase'); }   // a plain address change: the app reopens straight on that page (the shared Back helper would treat a made-up Back as the person's own)
function routeItem() {
  if (inBuy()) return state.tab === 'pend' && BUY.sub && BUY.sub !== 'pend' ? BUY.sub : '';
  if (state.tab === 'arc') return state.arcView === 'del' ? 'deleted' : '';
  if (state.tab === 'cash') return 'cash';
  if (state.tab === 'sup' && state.open) return 'open/' + encodeURIComponent(state.open);
  if (state.tab === 'sup' && (BUY.sub === 'rate' || BUY.sub === 'cmp')) return BUY.sub;
  return '';
}
function docView() {
  loadSkus(state.doc);
  const d = state.d, m = state.mail, canMail = d.can && (d.can.email ?? d.can.create), dd = docData();
  // Ankit 27 Dec 2026: Edit, Copy, Close and Delete sit on the PO screen itself, not inside the ⋯ menu (Share / Image / PDF / Email / Print / Pin stay there)
  const acts = poActs(d, state.doc).filter(Boolean), onMain = (x) => /data-(edit|close|reopen|del)=/.test(x.attr || '') || (x.html && !x.attr);
  const mainActs = [...acts.filter((x) => onMain(x) && !x.bad), d.can && d.can.create ? { label: L('copyNew'), attr: `id="vcp" data-copy="${esc(state.doc)}"` } : null, ...acts.filter((x) => onMain(x) && x.bad)].filter(Boolean);
  const pend = (dd.lines || []).some((l) => l.po === state.doc && l.pend > 0), canRcv = pend && d.level !== 'Viewer' && !(d.can && d.can.receive === false) && !closedOf(d, state.doc) && (d.lines || []).some((l) => l.po === state.doc);   // audit #24 / #27: may receive, not closed with a dispute, and the PO is open (not an archive copy)
  return `${PO_CSS}<i hidden data-route="po/${esc(encodeURIComponent(state.doc))}"></i>${topBar({ title: L('po') + ' ' + state.doc, back: 'data-goback id="db"', backLabel: L('back'), tools: menu('doc:' + state.doc, [{ label: '↗ ' + A('share'), attr: 'id="vsh"' }, { label: '⬇ ' + A('image'), attr: 'id="vim"' }, { label: '⬇ ' + A('pdf'), attr: 'id="vpd"' },
        canMail ? { label: '✉ ' + A('email'), attr: 'id="vml"' } : null,
        canRcv ? { label: L('print'), attr: 'id="dp"' } : null, ...acts.filter((x) => !onMain(x))]) })}
    <main class="rh-enter" style="padding:16px;max-width:980px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:14px">
    <div class="noprint bar po-dact" style="justify-content:flex-end"><button id="vwa" class="${canRcv ? '' : 'btn-main'}" ${state.busy ? 'disabled' : ''}>${swWords(lang())[0]}</button>${canRcv ? `<button class="btn-main" id="vrc" data-hrcv="${esc(state.doc)}">${L('grnBtn')}</button>` : `<button id="dp">${L('print')}</button>`}
</div>
    ${mainActs.length ? `<div class="noprint bar po-dact po-dact2" style="justify-content:flex-end;flex-wrap:wrap;gap:8px">${mainActs.map((x) => x.html ? `<span class="chip" style="min-height:44px;display:inline-flex;align-items:center">${x.html}</span>` : `<button ${x.attr} style="min-height:44px${x.bad ? ';color:var(--red,var(--red-2));border-color:currentColor' : ''}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <div class="noprint">${timelineHtml(dd, state.doc, lang(), todayIST(), state.px ? state.px.of(state.doc) : null)}${pend && d.level !== 'Viewer' && (d.lines || []).some((l) => l.po === state.doc) ? `<button class="chip" data-promise="${esc(state.doc)}" data-psup="${esc(((dd.lines || []).find((l) => l.po === state.doc) || {}).sup || '')}" style="margin-top:8px;min-height:44px">📅 ${esc(promW(lang())('btn'))}</button>` : ''}</div>
    <div class="noprint">${detailHtml(dd, state.doc, ((state.skus || {})[state.doc] || {}).rows, lang())}
      ${poSkuList().length ? `<button class="btn-main" data-po-labels style="width:100%;margin-top:10px">${esc({ hi: 'इस PO के लेबल प्रिंट करें', bn: 'এই PO-র লেবেল প্রিন্ট' }[lang()] || 'Print labels for this PO')} · ${poSkuList().length} SKU</button>` : ''}
      ${poSkuList().length ? `<button data-po-sticker style="width:100%;margin-top:8px">🏷 ${esc({ hi: 'SKU स्टिकर प्रिंट करें', bn: 'SKU স্টিকার প্রিন্ট' }[lang()] || 'Print SKU sticker')}</button>` : ''}</div>
    ${state.msg ? `<div class="msg noprint">${esc(state.msg)}</div>` : ''}${state.ok ? `<div class="noprint" style="color:var(--green);font-weight:600">✓ ${esc(state.ok)}</div>` : ''}
    ${m ? `<div class="card noprint" style="display:grid;gap:10px"><h3>${A('email')} · ${L('po')} ${esc(state.doc)}</h3>${howTo(esc(A('mailNote')))}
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
    else if (kind === 'wa-pdf' || kind === 'wa-img') { await shareWhatsApp(d, po, kind === 'wa-pdf' ? 'pdf' : 'img', lang()); }
    else if (kind === 'share') { const r = await shareFile(await poImage(d, po), L('po') + ' ' + po, shareText(d, po)); state.ok = r === 'saved' ? A('savedImg') : ''; state.busy = false; draw(); return; }
    else if (kind === 'mail') { const m = state.mail; if (!m.to.trim()) { state.busy = false; state.ok = ''; state.msg = A('needTo'); draw(); return; }
      const r = await emailPo(d, po, { to: m.to.trim(), cc: m.cc.trim(), msg: m.msg }); if (r !== 'cancelled') state.mail = null; }
    state.ok = '';
  } catch (e) { state.ok = ''; state.msg = A('fail') + ((e && e.message) || e); }
  state.busy = false; draw();
}
function closeView() {
  const rs = L(state.del ? 'delReasons' : 'reasons');
  return `${PO_CSS}${topBar({ titleHtml: L(state.del ? 'delPo' : 'closePo'), back: 'id="cb"', backLabel: L('back') })}
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">
    <div class="card"><b style="font-size:16px">${esc(state.closing)}</b></div><label class="label">${L(state.del ? 'whyDel' : 'why')}</label>
    <div class="card po-pick">${rs.map((r, i) => `<button class="${state.reason === i ? 'on' : ''}" data-r="${i}">${state.reason === i ? '✓ ' : ''}${esc(r)}</button>`).join('')}</div>
    <input id="cn" placeholder="${L('note')}" value="${esc(state.note)}">
    ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
    <button id="cs" class="btn-main big" style="width:100%" ${state.reason < 0 || state.busy ? 'disabled' : ''}>${L(state.del ? 'delPo' : 'saveClose')}</button></main>`;
}
/** Delete PO (Super Admin) = kept in "Deleted POs" with the reason (live deletePO__); asks first when goods already came */
async function delPo(sure0) {
  if (state.busy) return; state.busy = true; state.msg = ''; draw();
  try { const r = await saveOnce('ruh_po_delete', { p_po: state.closing, p_reason: W.en.delReasons[state.reason], p_note: state.note.trim(), p_confirm: sure0 });
    state.busy = false;
    if (r && r.confirm && !sure0) { if (await sure(L('delRecv'))) return delPo(true); draw(); return; }
    if (r && r.ok) { state.ok = L('done'); state.closing = ''; state.del = false; state.open = ''; state.doc = ''; await load(); return; }
    state.msg = (r && r.msg) || L('err');
  } catch { state.busy = false; state.msg = L('err'); }
  draw();
}
async function act(fn, args) {
  if (state.busy) return; state.busy = true; state.msg = ''; draw();
  try { const r = await saveOnce(fn, args); state.busy = false;
    if (r && r.ok) { state.ok = r.pending ? L('sent') : L('done'); state.closing = ''; await load(); return r; }
    state.msg = (r && r.msg) || L('err');
  } catch { state.busy = false; state.msg = L('err'); }
  draw();
}
/** All POs totals (Ankit 1 Dec 02:30): at most 4 small cards, one number + one unit each — POs, Lot, Lot pending, Late lines.
 *  Tap any card for the full figures by unit (ordered, received, on hold, cancelled, pending, open lines). */
function totalsHtml(cs, today) {
  const u = () => ({}), add = (o, k, q) => { const n = Number(q) || 0; if (n) o[k || ''] = (o[k || ''] || 0) + n; };
  const lq = u(), lp = u(), ord = u(), rec = u(), can = u(), hold = u(), pen = u(); let open = 0, late = 0;
  cs.forEach((c) => { (c.lotF || c.lot || []).forEach((o) => { add(lq, o.u, o.qty); add(lp, o.u, o.pen); });
    c.lines.forEach((l) => { add(ord, l.uom, l.qty); add(rec, l.uom, l.rec); add(can, l.uom, l.can); add(hold, l.uom, l.hold); add(pen, l.uom, l.pend);
      if (l.pend > 0 || (l.hold || 0) > 0) open++; if (l.pend > 0 && l.exp && l.exp < today) late++; }); });
  const one = (o) => { const k = Object.keys(o).sort((x, y) => o[y] - o[x])[0]; return k === undefined ? 0 : { [k]: o[k] }; };   // the main unit only
  const mainU = Object.keys(lq).sort((x, y) => lq[y] - lq[x])[0];   // audit #14: Lot pending is shown in the same unit as Lot
  const top = stats([{ label: 'POs', q: cs.length, go: 'sum' }, { label: A('lotQty'), q: one(lq), kind: 'lot', go: 'sum' },
    { label: A('lotPen'), q: mainU === undefined ? one(lp) : (lp[mainU] ? { [mainU]: lp[mainU] } : 0), kind: 'lot', tone: 'amber', go: 'sum', dedupe: false }, { label: cap(L('lateL')), q: late, tone: late ? 'red' : '', go: 'sum' }], 'po-sum');
  if (!state.sumOpen) return top;
  const row = (k, q) => { const t = Object.keys(q).map((x) => fmtQty(q[x], x)).join(' · '); return t ? `<div class="line"><span class="muted">${k}</span><b class="num">${t}</b></div>` : ''; };
  return top + `<div class="card po-figs">${row(L('ordered'), ord)}${row(L('rec'), rec)}${row(L('hold'), hold)}${row(L('can'), can)}${row(L('pend'), pen)}
    <div class="line"><span class="muted">${A('openLines')}</span><b class="num">${n2(open)}</b></div></div>`;
}
/** one PO in All POs (Ankit 1 Dec 02:30, Look Spec): a clean list row — PO no · supplier, one grey line (date · lines · value), one
 *  status chip; tap anywhere opens the PO (detail: Receive, View / Print, Edit, Close, Delete …). Design photo only when there is one. */
function poCardHtml(d, c, pins, today) {
  const due = c.all.filter((l) => l.pend > 0 && l.exp).map((l) => l.exp).sort()[0], late = due && due < today, pinned = pins.includes(c.po);
  const tone = c.flagTxt || /Dispute|⚑|Cancelled/.test(c.status) ? 'red' : c.status === 'Received' || c.status === 'Closed' ? 'green' : c.status === 'Under Review' || late ? 'amber' : '';
  const chip = c.flagTxt ? '⚑ ' + c.flagTxt.replace('Excess', stName('Excess')).replace('Short', A('short')) : stName(c.status);
  const lot = c.lot.map((o) => `${fmtQty(o.qty, o.u)}${o.pen !== o.qty && o.rec ? ` (${n2(o.rec)} ${L('rec').toLowerCase()})` : ''}`).join(' · ');
  const dz = [...new Set((c.all || []).map((l) => String(l.design || '').trim()).filter(Boolean))];   // design no(s) of this PO — Ankit 18 Dec "see the design no. here"
  const des = dz.length ? (dz.length <= 2 ? dz.join(', ') : dz.slice(0, 2).join(', ') + ' +' + (dz.length - 2)) : '';
  const sub = dots(lot ? `<b class="po-q">${lot}</b>` : '', due ? `<span class="${late ? 'red' : ''}">${L('exp')} ${dm(due)}</span>` : dmy(c.date),
    plural(c.lines.length, L('line1'), L('lines')), d.rates && c.value ? fmtMoney(c.value) : '', (() => { const f = c.all.find((l) => l.at) || c.all[0] || {}; const st = fmtStamp(f.at, f.by); return st ? `<span data-stamp>${esc(st)}</span>` : ''; })());
  const ph = (c.all.map(photoFor).find(Boolean)) || '', sm = !c.arc && smartOf(), nx = sm ? nextChip(sm.next[c.po], lang()) : '';
  const title = `<span class="lc-t">${ph ? `<img class="po-th" src="${esc(ph)}" alt="" loading="lazy">` : ''}<span class="po-ttl">${pinned ? '<span class="po-pin">📌</span>' : ''}${des ? `<b class="po-des">${esc(des)}</b>` : ''}<b class="po-no">${esc(c.po)}</b><span class="po-sup">${esc(fmtName(c.sup || ''))}</span></span></span>`;
  return listCard({ title, status: statusChip(chip, tone), sub: nx ? sub + ' ' + nx : sub, attr: ` data-po-open="${esc(c.po)}" data-k="${esc(c.po)}" role="button" tabindex="0"` }).replace('<div class="lc"', '<div class="lc oc"');
}
/** the PO's own actions, in the detail's ⋯ menu (were on every card) */
function poActs(d, po) {
  const c = allCards(d, emptyFilter(), '', todayIST(), getPins(), 'open', state.arcx || []).find((x) => x.po === po) || { arc: true, closed: false, pend: 0 };
  const pinned = getPins().includes(po);
  return [!c.arc && d.can && d.can.edit && !c.closed ? ((d.waitEdit || []).includes(po) ? { html: `<span>${L('waitAp')}</span>` } : { label: L('editPo'), attr: `data-edit="${esc(po)}"` }) : null,
    !c.arc && d.can && d.can.close && c.pend > 0 && !c.closed ? { label: L('closePo'), attr: `data-close="${esc(po)}"` } : null,
    !c.arc && d.can && d.can.super && c.closed ? { label: L('reopen'), attr: `data-reopen="${esc(po)}"` } : null,
    { label: pinned ? A('unpin') : A('pin'), attr: `data-pin="${esc(po)}"` },
    !c.arc && d.can && d.can.super ? { label: L('delPo'), attr: `data-del="${esc(po)}"`, bad: true } : null];
}
/** PO screen look (Look Spec, 1 Dec): only for this app's own parts; shared colours / cards / chips come from ruh.css */
/** loading = light skeleton rows (Look Spec), never the word "Loading…" */
const SKEL = `<div class="po-list" aria-busy="true">${'<div class="lc po-sk"><i></i><i></i></div>'.repeat(4)}</div>`;
const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const PO_CSS = `<style>.po-new{position:fixed;right:16px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:30;border-radius:999px;padding:12px 18px;display:flex;align-items:center;gap:6px;box-shadow:0 6px 18px rgba(0,0,0,.22)}@media (min-width:900px){.po-new{bottom:24px;right:24px}}body:has(.rh-sheet) .po-new{display:none}.po-nav button[data-tab="smart"],.po-nav button[data-tab="wait"],.po-nav button[data-tab="mine"],.po-nav button[data-tab="arc"]{display:none!important}.po-ord{margin-bottom:8px}.po-one{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none}.po-one::-webkit-scrollbar{display:none}.po-one .chip{white-space:nowrap;flex:none}.po-bar{flex-wrap:nowrap}.po-bar #oq{flex:1 1 auto;min-width:0;width:auto}.po-bar .chip{white-space:nowrap;display:inline-flex;align-items:center;gap:6px}.po-sum{grid-template-columns:repeat(4,minmax(0,1fr))}.po-sum .stat{text-align:left;cursor:pointer;border:0;font:inherit;color:inherit;min-height:0}.po-figs{display:grid;gap:0;padding:6px 16px}.po-figs .line{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line,var(--sand))}.po-figs .line:first-child{border-top:0}.po-list{display:grid;gap:8px}.po-list .lc{cursor:pointer;transition:box-shadow .12s}.po-list .lc:hover{box-shadow:0 2px 10px rgba(43,36,33,.10)}.po-list .lc-t{display:flex;align-items:center;gap:10px}.po-ttl{display:flex;align-items:baseline;gap:4px 9px;flex-wrap:wrap}.po-des{font-weight:800;font-size:18px;line-height:1.05;color:var(--maroon);letter-spacing:.3px}.po-no{font-weight:700;color:var(--ink)}.po-sup{color:var(--mute);font-size:13px}.po-pin{font-size:13px}.po-list .lc-2{padding-left:0}.po-list .lc:has(.po-th) .lc-2{padding-left:50px}.po-q{color:var(--ink);font-weight:600}.po-th{width:44px;height:54px;object-fit:cover;border-radius:8px;flex:none}.po-sk i{display:block;height:14px;border-radius:7px;background:linear-gradient(90deg,var(--tint),var(--ivory),var(--tint));background-size:200% 100%;animation:posk 1.2s linear infinite}.po-sk i+i{width:55%;height:10px}@keyframes posk{to{background-position:-200% 0}}.po-pick{display:grid;padding:4px 16px}.po-pick button{justify-content:flex-start;text-align:left;width:100%;min-height:52px;border-radius:0;background:none;color:var(--ink);border-top:1px solid var(--line,var(--sand))}.po-pick button:first-child{border-top:0}.po-pick button.on{color:var(--maroon);font-weight:600}.po-filter{display:grid;gap:12px}.po-filter .chips{flex-wrap:wrap}.po-filter .chip{white-space:nowrap}.po-act{flex-wrap:wrap}.po-more{display:grid;gap:8px}.po-more button{display:flex;align-items:center;gap:12px;justify-content:flex-start;position:relative}.po-more button i{font-style:normal;font-size:11px;min-width:18px;height:18px;line-height:18px;border-radius:9px;background:var(--maroon);color:var(--on-brand);padding:0 5px;margin-left:auto}@media (max-width:899px){.po-dact{display:contents}.po-dact #vrc,.po-dact #dp.btn-main,.po-dact #vwa.btn-main{position:fixed;right:16px;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:7;min-height:52px;border-radius:26px;box-shadow:0 6px 16px rgba(107,30,50,.28)}body:has(.po-dact) main{padding-bottom:92px !important}}.po-nav[data-n="row"] button[data-tab]:not([data-tab="_new"]):not([data-tab="home"]):not([data-tab="all"]):not([data-tab="pend"]):not([data-tab="bills"]):not([data-tab="sup"]){display:none!important}.po-nav [data-tab="_new"]{order:-1}.po-nav [data-tab="_new"] svg{color:var(--green)}.po-nav[data-n="more"][data-p="4"] button:nth-child(n+5):not([data-tab="_more"]),.po-nav[data-n="more"][data-p="3"] button:nth-child(n+4):not([data-tab="_more"]){display:none}@media (max-width:899px){.po-nav{overflow-x:hidden !important}.po-nav.more-on [data-tab="_more"]{color:var(--maroon);background:var(--gold-soft)}.po-nav.ord-on [data-tab="all"]{color:var(--maroon);background:var(--gold-soft);font-weight:600}.po-bar #on{flex:none;white-space:nowrap}.po-bar:has(#ofl){flex-wrap:wrap}.po-bar:has(#ofl) #oq{flex:1 1 100%}.po-bar:has(#ofl) #on{margin-left:auto}.po-sum{grid-template-columns:repeat(2,minmax(0,1fr))}.po-list .lc:has(.po-th) .lc-2{padding-left:0}}</style>`;
/** the PO's own actions (All POs detail ⋯ menu, line rows) — the same handlers on the list and on the PO detail */
function wireActs() {
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openEdit(root, state.d, b.dataset.edit, back, saved); });
  root.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openCancel(root, state.d, b.dataset.cancel, back, saved); });
  root.querySelectorAll('[data-line]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; const id = b.dataset.line, ln = (state.d.lines || []).find((x) => x.id === id) || {};
    openLine(root, state.d, id, back, () => load(true), (lid) => openCancel(root, state.d, lid, back, saved), !!closedOf(state.d, ln.po)); window.scrollTo(0, 0); });
  root.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => { state.closing = b.dataset.close; state.del = false; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-reopen]').forEach((b) => b.onclick = async () => { if (await sure(L('sure'))) act('ruh_po_reopen', { p_po: b.dataset.reopen }); });
  root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { state.closing = b.dataset.del; state.del = true; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-pin]').forEach((b) => b.onclick = () => { const p = getPins(), po = b.dataset.pin, i = p.indexOf(po);
    if (i >= 0) p.splice(i, 1); else p.unshift(po); try { localStorage.setItem(PINK, JSON.stringify(p.slice(0, 30))); } catch { /* private */ } draw(); });
}
function draw(partial) {   // partial 'q' (A4, typing in search): the search box and what did not change stay as they are
  if (!root) return;
  if (state.d && state.wantDoc) { const po = state.wantDoc; state.wantDoc = ''; if ((state.d.lines || []).some((l) => l.po === po)) state.doc = po; }   // a link to one open PO
  if (state.out) return;   // an inner screen (New PO from its link; Receive, New entry, We owe from the Purchase place) is on screen: a late data answer must not draw over it
  if (state.d && state.wantNew && state.fresh) { state.wantNew = false; if (canNew(state.d)) { stop(); state.ok = ''; state.out = true; openNewPO(root, state.d, () => openPO(root, onHome), () => load(true)); return; } }   // a link to the New PO form (only for people who may create)
  setTitle('PO', state.doc ? 'Print PO' : { dup: 'Possible duplicates', home: 'Home', pend: 'Purchase', all: 'Orders', wait: 'Waiting', mine: 'My requests', sup: 'Suppliers', arc: 'Archive', rep: 'Report', smart: 'Ready for you', chk: 'Check', sim: 'Similar names', roles: 'Roles' }[state.tab] || 'PO');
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
  if (state.doc && state.d) {
    root.innerHTML = docView();
    const on = (id, fn) => { const e = root.querySelector(id); if (e) e.onclick = fn; };
    on('#db', () => { state.doc = ''; state.mail = null; state.msg = ''; state.ok = ''; draw(); });
    on('#dp', () => printPoDoc(state.doc));   // clean print → saved-PDF name is "Ruh PO <no>" (same as the New PO just-saved print), not the app page title
    on('#vrc', () => { stop(); const po = state.doc; state.doc = ''; openGrn(root, state.d, () => openPO(root, onHome), () => load(true), po); });
    root.querySelectorAll('[data-lb]').forEach((i) => i.onclick = () => lightbox(i.src));
    wireDash(root, () => {}); wireActs(); wireMenus(root, draw); promWire();
    on('#vwa', async () => { const k = await askKind(lang()); if (k) docAct(k === 'pdf' ? 'wa-pdf' : 'wa-img'); });
    on('#vsh', () => docAct('share')); on('#vim', () => docAct('img')); on('#vpd', () => docAct('pdf'));
    on('#vml', () => { state.mail = state.mail ? null : { to: supplierEmail(state.d, state.doc), cc: '', msg: '' }; state.msg = ''; draw(); });
    on('#mx', () => { state.mail = null; draw(); });
    on('#msend', () => docAct('mail'));
    [['#mto', 'to'], ['#mcc', 'cc'], ['#mmsg', 'msg']].forEach(([id, k]) => { const e = root.querySelector(id); if (e) e.oninput = () => { state.mail[k] = e.value; }; });
    on('#vcp', () => { stop(); const po = state.doc, d = docData(); state.doc = ''; state.ok = '';
      openNewPO(root, state.d, () => openPO(root, onHome), () => load(true), { po, lines: (d.lines || []).filter((l) => l.po === po) }); });
    return;
  }
  const f = document.activeElement && document.activeElement.id === 'oq' ? document.activeElement.selectionStart : null;   // refresh never disturbs typing
  const today = todayIST(), q = state.q.trim().toLowerCase(), d = state.d;
  let body = '';
  if (!d) body = state.msg ? '' : SKEL;
  else if (state.tab === 'home') { if (d.vendors && !BUY.d && !BUY.busy) loadBuy(poTest(), false, draw); setBillsN(d.vendors && BUY.d && BUY.d.vendors ? (BUY.d.grns || []).length : null);
    body = homeHtml(overview(d, state.hf, today), d, state.hf, lang(), stName, myName(), SMART_CSS + briefHtml(smartOf(), lang(), d.vendors !== false, d.rates !== false)); }
  else if (state.tab === 'smart' && state.supCard) body = SMART_CSS + supCardHtml(d, smartOf(), state.supCard, lang(), state.px, state.plist);   // phase 2: supplier card
  else if (state.tab === 'smart') body = (d.vendors ? '' : cashBtn(d)) + readyHtml(d, smartOf(), lang(), state.px);   // Money to pay sits with Bills; a login with no Bills place keeps it here
  else if (state.tab === 'cash') body = SMART_CSS + cashHtml(d, today);   // PO phase 3
  else if (inBuy()) { BUY.place = state.tab === 'bills' ? 'bills' : 'goods'; if (!BUY.d && !BUY.busy) loadBuy(poTest(), false, draw);   // opened by a typed address: ask for the lists at once
    body = (state.tab === 'bills' ? cashBtn(d) : '') + buyHtml(d, today, q); }   // Money to pay (the plan) sits with Bills only (one door, step 5)   // Purchase tab (live): Pending · Fabric stock · Send back · Rates · Bills
  else if (state.tab === 'dup') body = dupsHtml();
  else if (state.tab === 'all') {
    const fl = state.f || (state.f = emptyFilter()), pins = getPins(), vb = viewBase(), all = allCards(d, fl, q, today, pins, vb, state.arcx || []), cs = all.slice(0, state.page || PAGE_STEP);
    body = viewTabsHtml(d) + (state.fOpen ? filtersHtml(d, fl, q, today) : activeHtml(fl)) + totalsHtml(all, today)
      + (cs.length ? `<div class="po-list">${cs.map((c) => poCardHtml(d, c, pins, today)).join('')}</div>` : `<p class="muted">${q ? L('noneSearch') : L('none')}</p>`)
      + (all.length > cs.length ? `<button id="omp" class="big" style="width:100%">${A('showMore')} (${all.length - cs.length})</button>` : '');
  } else if (state.tab === 'mine') {
    const col = { Pending: 'var(--amber)', Approved: 'var(--green)', Rejected: 'var(--red)' };
    if (!state.fresh) { state.fresh = new Set(unseen(d).map(seenKey)); markSeen(d); }
    body = (d.mine || []).map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}${state.fresh.has(seenKey(r)) ? ` <span class="chip on">${L('newR')}</span>` : ''}<br>
        <b style="color:${col[r.status] || 'inherit'}">${esc((L('stR') || {})[r.status] || r.status)}</b>${r.by ? ' · ' + esc(fmtName(r.by)) : ''}${r.note ? ' · ' + esc(r.note) : ''} <small class="label">${dm(String(r.at || '').slice(0, 10))}</small></div>`).join('') || `<p class="muted">${L('none')}</p>`;
  } else if (state.tab === 'chk') {
    // live "Run check now" (Super Admin), read-only: what to look at in the open PO lines; nothing is changed
    const C = state.chk, K = L('chkK') || {}, cn = (C && C.counts) || {};
    body = !C ? SKEL : !C.ok ? `<p>${esc(C.msg || L('notReady'))}</p>`
      : `<div class="card" style="display:grid;gap:6px"><b>${Object.keys(cn).length ? Object.keys(cn).map((k) => `${esc(K[k] || k)}: ${n2(cn[k])}`).join(' · ') : '✓ ' + L('chkOk')}</b>
          <small class="muted">${n2(C.lines)} ${L('chkLines')} · ${esc(fmtTime(C.at))}</small></div>`
        + (C.problems || []).map((x) => `<div class="card" style="display:flex;gap:10px;flex-wrap:wrap"><span class="label">${esc(K[x.kind] || x.kind)}</span><b>${esc(x.po)}</b><small class="muted">${esc(x.id)}</small>${x.what ? `<span>${esc(fmtName(x.what))}</span>` : ''}</div>`).join('');
  } else if (state.tab === 'sim') {
    // live Similar names (Super Admin): Same = new entries use the kept name (old rows stay); Different = never asked again
    const S2 = state.sim, ps = (S2 && S2.pairs) || [];
    body = !S2 ? SKEL : !S2.ok ? `<p>${esc(S2.msg || L('notReady'))}</p>` : !ps.length ? `<p>${L('simNone')}</p>`
      : ps.map((x, i) => `<div class="card" style="display:grid;gap:8px"><span class="label">${esc((L('simKinds') || {})[x.kind] || x.kind)}</span>
        <div><b>${esc(fmtName(x.a))}</b> <small class="muted">${n2(x.na)} ${L('lines2')}</small> ≈ <b>${esc(fmtName(x.b))}</b> <small class="muted">${n2(x.nb)} ${L('lines2')}</small></div>
        ${x.note ? `<small class="muted">${esc(x.note)}</small>` : ''}
        <div class="chips"><button class="chip" data-simk="${i}" data-keep="a">${L('same')} · ${L('keep')} ${esc(fmtName(x.a))}</button>
          <button class="chip" data-simk="${i}" data-keep="b">${L('same')} · ${L('keep')} ${esc(fmtName(x.b))}</button>
          <button class="chip" data-simd="${i}">${L('diff')}</button></div></div>`).join('');
  } else if (state.tab === 'roles') {
    // live Roles & powers, read-only: actions down, levels across (Super Admin always has every power), people under each level
    const R = state.roles, lv = R && R.levels || [];
    body = !R ? SKEL : !R.ok ? `<p>${esc(R.msg || L('notReady'))}</p>` : `<div class="card scroll-x"><table style="width:100%;border-collapse:collapse;font-size:14px">
        <tr><th></th>${lv.map((l) => `<th style="text-align:center;padding:6px">${esc(l.level)}</th>`).join('')}</tr>
        ${(R.all || []).map((pw) => `<tr style="border-top:1px solid var(--sand)"><td style="padding:6px">${esc(pw)}</td>${lv.map((l) => `<td style="text-align:center">${l.level === 'Super Admin' || (l.can || []).includes(pw) ? '✓' : '–'}</td>`).join('')}</tr>`).join('')}
        <tr style="border-top:1px solid var(--sand)"><td style="padding:6px">${L('rOpens')}</td>${lv.map((l) => `<td style="text-align:center"><small>${esc((l.open || []).join(', ') || '–')}</small></td>`).join('')}</tr></table></div>
      <div class="card" style="display:grid;gap:6px"><b>${L('rPeople')}</b>${lv.map((l) => `<div><span class="label">${esc(l.level)}</span> ${(l.people || []).length ? esc(l.people.map(fmtName).join(', ')) : '–'}</div>`).join('')}</div>
      ${howTo(esc(L('rEdit')))}`;
  } else if (state.tab === 'arc') {
    const a = state.arc;
    // live Archive: "Showing x of y archived POs (latest first)", sort, and each PO with its lines, GRNs, flags and View / PDF / Restore
    const so = state.arcSort || 'arc', srt = { arc: (x, y) => String(y.archivedAt).localeCompare(String(x.archivedAt)), new: (x, y) => String(y.date).localeCompare(String(x.date)),
      old: (x, y) => String(x.date).localeCompare(String(y.date)), value: (x, y) => (y.value || 0) - (x.value || 0), sup: (x, y) => String(x.supplier).localeCompare(String(y.supplier)),
      po: (x, y) => String(x.po).localeCompare(String(y.po), undefined, { numeric: true }) }[so];
    const flagTxt = (p) => (p.flags || []).map((f) => stName(f.charAt(0) + f.slice(1).toLowerCase())).join(' · ');
    const del = state.arcView === 'del', views = d.can && d.can.super ? `<div class="chips"><button class="chip${del ? '' : ' on'}" data-arcv="arc">${L('arc')}</button><button class="chip${del ? ' on' : ''}" data-arcv="del">${L('delL')}</button></div>` : '';
    body = views + (!a ? SKEL : del ? `<small class="muted">${A('showing')} ${a.pos.length} ${A('of')} ${a.all ?? a.pos.length}</small>`
      + (a.pos.length ? a.pos.map((p) => `<div class="card" style="display:grid;gap:8px">
        <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:200px;display:grid;gap:2px">
          <b><span style="color:var(--maroon)">${esc(p.po)}</span> · ${esc(fmtName(p.supplier || ''))}</b>
          <small class="muted">${dmy(p.date)}${p.value != null ? ' · ' + fmtMoney(p.value) : ''} · ${L('delL')} ${dmy(String(p.deletedAt || '').slice(0, 10))}${p.by ? ' · ' + esc(fmtName(p.by)) : ''}</small>
          ${p.why ? `<small class="muted">${esc(p.why)}</small>` : ''}</div>
          <button class="btn-main" data-restore="${esc(p.po)}">${L('restore')}</button></div>
        <div style="display:flex;gap:6px 22px;flex-wrap:wrap">${(p.lines || []).map((l) => `<span><small class="muted">${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(fmtName(l.item))}</small> <b>${fmtQty(l.qty, l.uom)}</b></span>`).join('')}</div></div>`).join('')
        : `<p class="muted">${L('none')}</p>`) : `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <small class="muted">${A('showing')} ${a.pos.length} ${A('of')} ${a.all ?? (a.total || a.pos.length)} ${L('arcd2')}</small>
        <span style="display:flex;gap:6px;align-items:center"><select id="oas" style="width:auto">${[['arc', L('sArc')], ['new', { hi: 'नया पहले', bn: 'নতুন আগে' }[lang()] || 'Newest first'], ['old', { hi: 'पुराना पहले', bn: 'পুরনো আগে' }[lang()] || 'Oldest first'], ['value', { hi: 'सबसे ज़्यादा कीमत', bn: 'সবচেয়ে বেশি দাম' }[lang()] || 'Highest value'], ['sup', { hi: 'सप्लायर A–Z', bn: 'সাপ্লায়ার A–Z' }[lang()] || 'Supplier A–Z'], ['po', { hi: 'PO नं. A–Z', bn: 'PO নং A–Z' }[lang()] || 'PO No. A–Z']]
          .map(([k, t]) => `<option value="${k}"${so === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${d.can && d.can.super ? menu('arcnow', [{ label: L('arcNow'), attr: 'data-arcnow="1"' }])   /* Roles & powers, Similar names and Run check now moved to More (Ankit 26 Dec 2026: they are not archive jobs) */ : ''}</span></div>
      ${howTo(esc(L('arcNote')))}`
      + (a.pos.length ? a.pos.slice().sort(srt).map((p) => `<div class="card" style="display:grid;gap:10px">
        <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:200px;display:grid;gap:2px">
          <button class="oc" data-k="${esc(p.po)}" style="padding:0;min-height:0;justify-content:start;text-align:left;color:var(--ink)"><b style="color:var(--maroon)">${esc(p.po)}</b> · ${esc(fmtName(p.supplier || ''))}</button>
          <small class="muted">${dmy(p.date)}${p.value != null ? ' · ' + fmtMoney(p.value) : ''}${p.by ? ' · ' + esc(fmtName(p.by)) : ''} · ${L('archived')} ${dmy(String(p.archivedAt || '').slice(0, 10))}</small></div>
          <span class="chips">${p.dispute || (p.flags || []).length ? `<span class="chip" style="pointer-events:none;color:var(--red)">${L('closed')} ⚑</span>` : `<span class="chip" style="pointer-events:none">${L('closed')}</span>`}
          ${flagTxt(p) ? `<span class="chip" style="pointer-events:none;color:var(--red)">⚑ ${esc(flagTxt(p))}</span>` : ''}</span></div>
        <div style="display:flex;gap:6px 22px;flex-wrap:wrap">${p.lines.map((l) => `<span><small class="muted">${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(fmtName(l.item))}</small> <b>${n2(l.rec)} / ${fmtQty(l.qty, l.uom)}</b>${l.can ? ` <small class="muted">${L('can')} ${n2(l.can)}</small>` : ''}</span>`).join('')}</div>
        ${p.dispute ? `<small style="color:var(--red)">${esc(p.dispute)}</small>` : ''}
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="chips" style="flex:1">${(p.grns || []).map((g) => `<span class="chip" style="pointer-events:none">${esc(g)}</span>`).join('')}</span>
          <button class="btn-main" data-adoc="${esc(p.po)}">${A('viewPo')}</button>${menu('arc:' + p.po, [{ label: 'PDF', attr: `data-apdf="${esc(p.po)}"` },
            d.can && d.can.create ? { label: L('copyNew'), attr: `data-acopy="${esc(p.po)}"` } : null,
            d.can && d.can.super ? { label: L('restore'), attr: `data-restore="${esc(p.po)}"` } : null])}</div></div>`).join('')
      + (a.total > a.pos.length ? `<button class="btn-ghost" data-arcmore="1" ${state.arcBusy ? 'disabled' : ''}>${{ hi: 'और दिखाएँ', bn: 'আরও দেখান' }[lang()] || 'Show more'} · +${a.total - a.pos.length}</button>` : '') : `<p class="muted">${L('none')}</p>`));
  } else if (state.tab === 'wait') {
    const w = waiting(d);
    body = (w.requests.map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}<br><small>${esc(fmtName(r.by))}</small>
        <div class="langs" style="justify-content:flex-start;margin-top:6px"><button class="chip on" data-ap="${esc(r.id)}">${L('approve')}</button><button class="chip" data-rj="${esc(r.id)}">${L('reject')}</button></div></div>`).join('')
      + w.held.map((h) => `<div class="card"><b>${esc(h.l.po || '')}</b> · ${esc(h.l.design || '')} · ${esc(fmtName(h.l.colour || ''))} · <b>${esc(fmtName(h.l.item || ''))}</b><br>
        <b>${fmtQty(h.qty, h.l.uom || '')}</b> · <span style="color:var(--amber)">${esc(h.issue || '')}</span>${h.what ? ' · ' + esc(h.what) : ''}<br><small class="muted">${esc(fmtName(h.by))} · ${dm(h.date)}${h.grn ? ' · ' + esc(h.grn) : ''}</small>
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap;margin-top:6px"><button class="chip on" data-is="${esc(h.id)}" data-a="Accepted">${L('accept')}</button>
          <button class="chip" data-is="${esc(h.id)}" data-a="Returned">${L('ret')}</button><button class="chip" data-is="${esc(h.id)}" data-a="Cancelled">${L('cancelE')}</button></div></div>`).join(''))
      || `<p class="muted">${L('none')}</p>`;
  } else if (state.tab === 'rep') { const w = REPW[lang()] || REPW.en;
    body = canSeeMasterLinks() ? `<div class="card" style="padding:18px;text-align:center"><p style="font-weight:700;font-size:17px;margin:0 0 6px">${esc(w[0])}</p><p class="muted" style="margin:0 0 14px">${esc(w[1])}</p><button id="repGo" class="btn-main" style="min-height:48px;padding:0 22px">${esc(w[2])} ›</button></div>` : '<div id="rpfHost"></div>';
  } else {
    const info = {}; (d.supplierInfo || []).forEach((s) => { info[String(s.name).toUpperCase()] = s; });
    // Suppliers (one door, step 6): All · GST number missing · Rates · Compare. The chips come from purchase.js; Rates and Compare are its own screens.
    const isSup = state.tab === 'sup'; let top = '';
    if (isSup) { if (BUY.place !== 'sup') { BUY.place = 'sup'; if (!['list', 'nogst', 'rate', 'cmp'].includes(BUY.want)) BUY.sub = 'list'; } if (!BUY.d && !BUY.busy) loadBuy(poTest(), false, draw); top = buyHtml(d, today, q); }
    const list = (d.suppliers || []).filter((s) => !q || s.name.toLowerCase().includes(q)).filter((s) => !(isSup && BUY.sub === 'nogst') || cardMissing(s.name));
    if (isSup && (BUY.sub === 'rate' || BUY.sub === 'cmp')) body = top;
    else body = top + (list.length ? `<div class="po-list">${list.map((s) => { const i = info[String(s.name).toUpperCase()] || {};
      return listCard({ title: `<span class="lc-t"><b style="color:var(--ink)">${esc(fmtName(s.name))}</b></span>`, status: s.code ? statusChip(s.code) : '',
        sub: dots(s.start ? L('start') + ' ' + esc(s.start) : '', esc([i.contact, i.phone].filter(Boolean).join(' · ')), cardLine(s.name) || (i.gstin ? 'GSTIN ' + esc(i.gstin) : '')), extra: cardBtn(s.name) }); }).join('')}</div>` : `<p class="muted">${L('none')}</p>`);
    if (state.tab === 'sup') loadCards(poTest(), () => { if (state.tab === 'sup' && !state.out) draw(); });   // once in 30 s; the list shows each supplier's GST number from its vendor card
  }
  const sa = d && d.can && d.can.super, mineBell = !sa && d && (d.mine || []).length;
  if (state.tab !== 'mine') state.fresh = null;
  const H = `${PO_CSS}${topBar({ title: L('title'), me: myName(), live: !state.off, tools: moreBtn(), bell: sa ? 'data-bell="wait"' : mineBell ? 'data-bell="mine"' : '', n: sa ? waiting(d).n : mineBell ? unseen(d).length : 0,
    more: [askItem(), sa && !practice() && PO_LIVE() ? { label: L('prOn') + ' (TEST)', attr: 'data-practice="1"' } : null].filter(Boolean) })}${practice() ? `<div class="rh-testbar" style="position:sticky;top:0;z-index:50;display:flex;gap:8px;align-items:center;justify-content:center;padding:6px 10px;background:var(--red-soft);color:var(--red);font-weight:600">${L('prBar')} <button class="chip" data-practice="0">${L('prOff')}</button></div>` : ''}
    <main class="po-main" style="padding:16px;max-width:${['home', 'all', 'pend', 'bills'].includes(state.tab) ? 1100 : 860}px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap)"><i hidden data-route="${esc(routeItem())}"></i>

      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(state.ok)}</div>` : ''}
      ${ordChips(d)}
      ${state.tab === 'home' ? '' : (() => { const mk = d && d.can && d.can.create, isAll = state.tab === 'all';   // ONE row: search + Filter + ⋯ + the one main button (Look Spec)
        const on = isAll ? ['sup', 'status', 'item', 'colour', 'from', 'to'].filter((k) => (state.f || {})[k]).length + (state.view && state.view !== 'open' ? 1 : 0) : 0;
        return `<div class="bar po-bar">${state.tab === 'arc' ? '' : `<input id="oq" type="search" placeholder="${L('search')}" value="${esc(state.q)}">`}
          ${isAll ? `<button class="chip${on || state.fOpen ? ' on' : ''}" id="ofl">${FIL} ${A('filters')}${on ? ' · ' + on : ''}</button>
            ${menu('allx', [{ label: A('csv'), attr: 'id="ocsv"' }, { label: A('myTab'), attr: 'id="oadd"' }])}` : ''}
          ${mk ? `<button id="on" style="display:none">${L('newPo')}</button>` : ''}</div>`; })()}
      ${poNav(d)}${newBtn(d)}
      ${state.tab === 'arc' ? `<input id="oq" placeholder="${L('arcHint')}" value="${esc(state.q)}">` : ''}
      ${body}</main>`;
  const soft = partial === 'q' && softDraw(root, H, '#oq');
  if (!soft) root.innerHTML = H;
  const qi = root.querySelector('#oq');
  if (!soft && qi && f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  if (qi) qi.oninput = () => { state.q = qi.value; if (state.tab === 'arc') { clearTimeout(arcT); arcT = setTimeout(arcLoad, 400); } else draw('q'); };
  { const pn = root.querySelector('#pnew'); if (pn) pn.onclick = () => newSheet(d); const pm = root.querySelector('#pmore'); if (pm) pm.onclick = () => moreSheet(d); }
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { if (b.dataset.tab === '_more') return moreSheet(d); if (b.dataset.tab === '_new') return newSheet(d); if (b.dataset.tab === 'rep' && canSeeMasterLinks()) return goCentralReports(); state.tab = b.dataset.tab; state.open = ''; draw(); if (state.tab === 'arc') arcLoad(); if (state.tab === 'roles') rolesLoad(); if (state.tab === 'dup') loadDups('Purchase Order', draw); if (inBuy()) loadBuy(poTest(), false, draw); });   // SUPERVISOR 2 Jan 2027: Bills is a place now — it loads its list when opened from the menu, as Goods in does
  root.querySelectorAll('[data-oc]').forEach((b) => b.onclick = () => { state.tab = 'all'; state.open = ''; state.f = state.f || emptyFilter(); if (b.dataset.oc === 'late') state.f.status = 'Overdue'; else if (state.f.status === 'Overdue') state.f.status = ''; draw(); });
  if (state.tab === 'dup') wireDups(root, draw);
  if (state.tab === 'rep') { const host = root.querySelector('#rpfHost'); if (host) openPoReportsFull(host, { rpc, me: myName() }); const g = root.querySelector('#repGo'); if (g) g.onclick = goCentralReports; }
  wireActs();
  // Suppliers › "Vendor card": New entry's own card editor opens straight on that supplier and comes back here after Save or Cancel
  root.querySelectorAll('[data-vcard]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); const nm = b.dataset.vcard; stop(); state.out = true;
    import('./bill_screen.js').then((m) => m.openEntry(root, state.d, () => { loadCards(poTest(), null, true); openPO(root, onHome); }, () => load(true), { v: nm, cardOnly: true })).catch(() => { state.out = false; }); });
  if ((inBuy() || state.tab === 'sup') && d) wireBuy(root, poTest(), draw, (fn) => { stop(); state.out = true; fn(root, state.d, () => openPO(root, onHome), () => load(true)); });   // out: a late answer of the Purchase lists must not draw over Receive, New entry or We owe (Back reopens this screen and clears it)
  root.querySelectorAll('.og,.oc:not([data-po-open]),.ocm').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  { const oh = root.querySelector('#oh'); if (oh) oh.onclick = () => { stop(); onHome && onHome(); }; }   // audit #51: no crash when the bar has no Home button
  wireMenus(root, draw);
  wireAsk(root, undefined, () => ({ d: state.d, s: smartOf(), today: todayIST() }));   // PO phase 3: number questions from the data
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { state.tab = b.dataset.bell; state.open = ''; draw(); });
  root.querySelectorAll('[data-practice]').forEach((b) => b.onclick = () => { setPractice(b.dataset.practice === '1'); try { localStorage.removeItem('ruh.po'); } catch { /* cache */ } wipeCaches(); state.d = null; state.tab = 'home'; state.open = ''; load(); });
  root.querySelectorAll('[data-doc]').forEach((b) => b.onclick = () => { state.doc = b.dataset.doc; draw(); });
  // archived PO: its lines go to the view (and PDF) like the flagged archive lines
  const arcOpen = (po) => { const p = ((state.arc || {}).pos || []).find((x) => x.po === po); if (!p) return false;
    state.arcx = (state.arcx || []).filter((l) => l.po !== po).concat(p.lines.map((l) => ({ ...l, po: p.po, date: p.date, sup: p.supplier, by: p.by, orderBy: l.orderBy ?? p.orderBy, dispute: l.dispute ?? p.dispute, arc: 1 }))); state.doc = po; return true; };
  root.querySelectorAll('[data-adoc]').forEach((b) => b.onclick = () => { if (arcOpen(b.dataset.adoc)) draw(); });
  root.querySelectorAll('[data-apdf]').forEach((b) => b.onclick = () => { if (arcOpen(b.dataset.apdf)) { draw(); docAct('pdf'); } });
  root.querySelectorAll('[data-arcv]').forEach((b) => b.onclick = () => { if (state.arcView === b.dataset.arcv) return; state.arcView = b.dataset.arcv; state.arc = null; draw(); arcLoad(); });
  root.querySelectorAll('[data-chk]').forEach((b) => b.onclick = () => { state.tab = 'chk'; state.chk = null; draw(); chkLoad(); });
  root.querySelectorAll('[data-sim]').forEach((b) => b.onclick = () => { state.tab = 'sim'; state.sim = null; draw(); simLoad(); });
  const simDo = async (i, same, keep) => { const x = ((state.sim || {}).pairs || [])[i]; if (!x) return;
    const r = await act('ruh_po_names_decide', { p: { kind: x.kind, a: x.a, b: x.b, same, keep: same ? (keep === 'a' ? x.a : x.b) : '' } });
    if (r) { state.sim.pairs.splice(i, 1); draw(); } };
  root.querySelectorAll('[data-simk]').forEach((b) => b.onclick = () => simDo(Number(b.dataset.simk), true, b.dataset.keep));
  root.querySelectorAll('[data-simd]').forEach((b) => b.onclick = () => simDo(Number(b.dataset.simd), false));
  root.querySelectorAll('[data-roles]').forEach((b) => b.onclick = () => { state.tab = 'roles'; state.roles = null; draw(); rolesLoad(); });
  const oas = root.querySelector('#oas'); if (oas) oas.onchange = () => { state.arcSort = oas.value; draw(); arcLoad(); };
  root.querySelectorAll('[data-arcmore]').forEach((b) => b.onclick = () => arcLoad(true));
  root.querySelectorAll('[data-arcnow]').forEach((b) => b.onclick = async () => { if (!(await sure(L('arcNow') + '?'))) return;
    const r = await act('ruh_po_archive_closed', { p_test: poTest() }); if (r) { state.ok = fmtNum(r.count || 0) + ' ' + L('arcNowN'); arcLoad(); } });
  root.querySelectorAll('[data-restore]').forEach((b) => b.onclick = async () => { if (!(await sure(L('sure')))) return;
    const r = await act('ruh_po_restore', { p_po: b.dataset.restore }); if (r) { state.arcx = (state.arcx || []).filter((l) => l.po !== b.dataset.restore); state.open = ''; arcLoad(); } });   // audit #27: the restored PO leaves the archive copy
  root.querySelectorAll('[data-ap],[data-rj]').forEach((b) => b.onclick = () => act('ruh_po_decide', { p_id: b.dataset.ap || b.dataset.rj, p_approve: !!b.dataset.ap, p_note: '' }));
  root.querySelectorAll('[data-is]').forEach((b) => b.onclick = () => act('ruh_po_issue', { p_id: b.dataset.is, p_action: b.dataset.a, p_remark: '' }));
  root.querySelectorAll('[data-copy]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; const po = b.dataset.copy;
    const own = (state.d.lines || []).filter((l) => l.po === po);
    openNewPO(root, state.d, () => openPO(root, onHome), () => load(true), { po, lines: own.length ? own : (state.arcx || []).filter((l) => l.po === po) }); });
  // Archive: Copy as new PO (live copyPO from the Archive) — the archived lines with their supplier and order-by
  root.querySelectorAll('[data-acopy]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; const po = b.dataset.acopy;
    const a = ((state.arc && state.arc.pos) || []).find((x) => x.po === po); if (!a) return;
    openNewPO(root, state.d, () => openPO(root, onHome), () => load(true), { po, lines: (a.lines || []).map((l) => ({ ...l, sup: a.supplier, orderBy: a.orderBy })) }); });
  // All POs: problem tabs and My tabs (live renderTabs / setView / addMyTab / removeMyTab)
  root.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => setView(b.dataset.v));
  root.querySelectorAll('[data-rm]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); removeMyTab(b.dataset.rm); });
  const oadd = root.querySelector('#oadd'); if (oadd) oadd.onclick = () => { state.addTab = !state.addTab; state.tabName = ''; draw(); const i = root.querySelector('#otn'); if (i) i.focus(); };
  const otn = root.querySelector('#otn'); if (otn) { otn.oninput = () => { state.tabName = otn.value; }; otn.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addMyTab(); } }; }
  const ots = root.querySelector('#ots'); if (ots) ots.onclick = addMyTab;
  const otx = root.querySelector('#otx'); if (otx) otx.onclick = () => { state.addTab = false; draw(); };
  // All POs: filters, sort, paging, pins, CSV
  root.querySelectorAll('[data-fl]').forEach((e) => e.onchange = () => { state.f[e.dataset.fl] = e.value; state.page = PAGE_STEP; draw(); });
  const ofl = root.querySelector('#ofl'); if (ofl) ofl.onclick = () => { state.fOpen = !state.fOpen; if (state.fOpen && d && d.can && d.can.arc) loadArcx(); draw(); };
  const ofd = root.querySelector('#ofd'); if (ofd) ofd.onclick = () => { state.fOpen = false; draw(); };
  root.querySelectorAll('[data-fx]').forEach((b) => b.onclick = () => { state.f[b.dataset.fx] = ''; state.page = PAGE_STEP; draw(); });
  root.querySelectorAll('[data-po-open]').forEach((b) => { const go = () => { state.doc = b.dataset.poOpen; state.msg = ''; state.ok = ''; draw(); window.scrollTo(0, 0); };
    b.onclick = (e) => { if (!e.target.closest('details,button,a')) go(); }; b.onkeydown = (e) => { if (e.key === 'Enter') go(); }; });
  root.querySelectorAll('[data-go="sum"]').forEach((b) => b.onclick = () => { state.sumOpen = !state.sumOpen; draw(); });
  const ofc = root.querySelector('#ofc'); if (ofc) ofc.onclick = () => { state.f = emptyFilter(); state.q = ''; state.page = PAGE_STEP; if (state.view && state.view !== 'open') setView('open'); else draw(); };
  const omp = root.querySelector('#omp'); if (omp) omp.onclick = () => { state.page = (state.page || PAGE_STEP) + PAGE_STEP; draw(); };
  const ocs = root.querySelector('#ocsv'); if (ocs) ocs.onclick = () => {
    const t = allCsv(state.d, state.f, state.q.trim().toLowerCase(), todayIST(), viewBase(), state.arcx || []); if (!t) { state.msg = A('nothing'); draw(); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
    a.download = 'POs ' + todayIST() + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  // Home (live Overview): summary filters, reload, quick cards, Receive on an overdue line
  root.querySelectorAll('[data-hf]').forEach((e) => e.onchange = () => { state.hf[e.dataset.hf] = e.value; draw(); });
  const hclr = root.querySelector('#hclr'); if (hclr) hclr.onclick = () => { state.hf = { sup: '', from: '', to: '' }; draw(); };
  const hrl = root.querySelector('#hrl'); if (hrl) hrl.onclick = () => load();
  const hk = root.querySelector('#hkpi'); if (hk) { hk.classList.toggle('show', !!state.kpiOpen); hk.onclick = () => { state.kpiOpen = !state.kpiOpen; hk.classList.toggle('show', state.kpiOpen); }; }
  const hmo = root.querySelector('#hmore'); if (hmo) { if (state.hmOpen) hmo.open = true; hmo.ontoggle = () => { state.hmOpen = hmo.open; }; }
  const hfw = root.querySelector('details.ovfw'); if (hfw) { if (state.hfOpen) hfw.open = true; hfw.ontoggle = () => { state.hfOpen = hfw.open; }; }
  wireDash(root, homeGo); root.querySelectorAll(".ph [data-go]").forEach((b) => { if (!b.closest(".dash")) b.onclick = () => homeGo(b.dataset.go); });   // PO Home (calm) is not inside .dash
  root.querySelectorAll('.sm [data-go]').forEach((b) => b.onclick = () => { if (b.dataset.go.startsWith('sup:')) { state.supCard = b.dataset.go.slice(4); draw(); window.scrollTo(0, 0); return; } homeGo(b.dataset.go); });   // Ready for you: supplier → its card (phase 2)
  promWire(); if (state.tab !== 'smart') state.supCard = '';
  root.querySelectorAll('[data-cash]').forEach((b) => b.onclick = () => { if (b.dataset.cash === 'open') { state.cashFrom = state.tab; state.tab = 'cash'; } else state.tab = state.cashFrom || 'smart'; state.open = ''; draw(); window.scrollTo(0, 0); });   // PO phase 3
  root.querySelectorAll('[data-smopen]').forEach((b) => b.onclick = () => { state.doc = b.dataset.smopen; state.msg = ''; state.ok = ''; draw(); window.scrollTo(0, 0); });
  const hgrn = root.querySelector('#hgrn'); if (hgrn) hgrn.onclick = () => { stop(); openGrn(root, state.d, () => openPO(root, onHome), () => load(true)); };
  root.querySelectorAll('[data-hrep]').forEach((b) => b.onclick = () => { if (canSeeMasterLinks()) return goCentralReports(); state.tab = 'rep'; state.open = ''; draw(); });   // Home's charts live in Reports now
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
const FIL = '<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg>';
/** All POs lists (Open POs, Excess, Short, Dispute, My tabs): now inside the Filter panel; only the "add My tab" box shows outside */
function viewTabsHtml(d) {
  if (!state.addTab) return '';
  return `<div class="card" style="display:grid;gap:8px"><label class="label">${A('tabName')}</label>
      <input id="otn" maxlength="30" value="${esc(state.tabName)}"><div class="chips"><button class="btn-main" id="ots">${A('saveTab')}</button><button id="otx">${A('cancel')}</button></div>${howTo(esc(A('tabHelp')))}</div>`;
}
function viewChips(d) {
  const b = (v, name, n) => `<button class="chip ${state.view === v || (!state.view && v === 'open') ? 'on' : ''}" data-v="${esc(v)}">${esc(name)}${n !== '' && n != null ? ` <b>${n}</b>` : ''}${
    v.startsWith('c:') && state.view === v ? ` <span data-rm="${esc(v.slice(2))}" title="✕" style="padding:0 4px">✕</span>` : ''}</button>`;
  const arcOk = d.can && d.can.arc;
  return `<div class="chips po-one">${VIEWS.map((v) => b(v, A('views')[v], v === 'open' ? tabCount(d, [], 'open') : (state.arcx || !arcOk) ? (tabCount(d, state.arcx || [], v) || '') : '…')).join('')}
    ${state.myTabs.map((t) => b('c:' + t.id, t.name, '')).join('')}</div>`;
}
/** what is switched on, as small chips with ✕ (shown while the Filter panel is closed) */
function activeHtml(f) {
  const v = state.view && state.view !== 'open' ? (String(state.view).startsWith('c:') ? (state.myTabs.find((t) => 'c:' + t.id === state.view) || {}).name : A('views')[state.view]) : '';
  const on = ['sup', 'status', 'item', 'colour', 'from', 'to'].filter((k) => f[k]);
  if (!v && !on.length) return '';
  const note = (A('vnote') || {})[viewBase()];
  return `<div class="chips po-act">${v ? `<button class="chip on" data-v="open">${esc(v)} ✕</button>` : ''}${on.map((k) => `<button class="chip on" data-fx="${k}">${esc(k === 'status' ? stName(f[k]) : k === 'from' || k === 'to' ? A(k) + ' ' + dmy(f[k]) : fmtName(f[k]))} ✕</button>`).join('')}</div>${v && note ? howTo(esc(note)) : ''}`;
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
  try { const r = await rpc('ruh_po_flagged', { p_test: poTest() }); state.arcx = (r && r.lines) || []; }
  catch { state.arcx = state.arcx || []; state.arcxAt = 0; }   // audit #52: a failed read is tried again next time, not after 5 minutes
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
  const t = state.myTabs.find((x) => x.id === id); if (!t || !(await sure(t.name + ' – ' + A('rmTab')))) return;
  if (await saveTabs(state.myTabs.filter((x) => x.id !== id))) { state.ok = ''; setView('open'); } else draw();
}
/** All POs Filter panel (closed until tapped): lists, sort, Supplier, Status, Item, Colour, From, To, Clear — every list shows its counts */
function filtersHtml(d, f, q, today) {
  const ls = srcLines(d, state.arcx || [], viewBase());
  const sel = (k, opts) => { const n = allCounts(ls, f, q, today, k);
    const list = opts || Object.keys(n).sort((a, b) => a.localeCompare(b));
    return `<span class="label">${A(k)}</span><select data-fl="${k}"><option value="">${A('all')}</option>${list.filter((x) => n[x] || f[k] === x)
      .map((x) => `<option value="${esc(x)}" ${f[k] === x ? 'selected' : ''}>${esc(k === 'status' ? stName(x) : fmtName(x))} (${n[x] || 0})</option>`).join('')}</select>`; };
  const note = (A('vnote') || {})[viewBase()];
  return `<div class="card po-filter">${viewChips(d)}${note ? howTo(esc(note)) : ''}
    <div class="frow"><label><span class="label">${A('sort')}</span><select data-fl="sort">${SORTS.map((s, i) => `<option value="${s}" ${f.sort === s ? 'selected' : ''}>${A('sorts')[i]}</option>`).join('')}</select></label>
    <label>${sel('sup')}</label><label>${sel('status', STATUSES)}</label><label>${sel('item')}</label><label>${sel('colour')}</label>
    <label><span class="label">${A('from')}</span><input type="date" data-fl="from" value="${esc(f.from)}"></label>
    <label><span class="label">${A('to')}</span><input type="date" data-fl="to" value="${esc(f.to)}"></label></div>
    <div class="chips" style="justify-content:flex-end"><button class="clr" id="ofc">${A('clear')}</button><button class="btn-main" id="ofd">${L('done')}</button></div></div>`;
}
const back = () => openPO(root, onHome);
const saved = (r) => { state.ok = r.requested || r.pending ? L('sent') : L('done'); openPO(root, onHome); };
async function chkLoad() {
  try { state.chk = await rpc('ruh_po_check'); } catch (e) { state.chk = { ok: false, msg: String(e && e.message) === 'server' ? L('notReady') : L('offline') }; }
  if (state.tab === 'chk') draw();
}
async function simLoad() {
  try { state.sim = await rpc('ruh_po_similar'); } catch (e) { state.sim = { ok: false, msg: String(e && e.message) === 'server' ? L('notReady') : L('offline') }; }
  if (state.tab === 'sim') draw();
}
async function rolesLoad() {
  try { state.roles = await rpc('ruh_po_roles'); } catch (e) { state.roles = { ok: false, msg: String(e && e.message) === 'server' ? L('notReady') : L('offline') }; }
  if (state.tab === 'roles') draw();
}
async function arcLoad(more) {
  const q = state.q.trim(), so = state.arcSort || 'arc';
  const del = state.arcView === 'del', have = more && state.arc && !del ? state.arc.pos : [];
  const stale = () => state.q.trim() !== q || state.tab !== 'arc' || del !== (state.arcView === 'del') || so !== (state.arcSort || 'arc');
  if (more) { if (state.arcBusy) return; state.arcBusy = true; draw(); }
  try {
    let r;
    if (del) r = await rpc('ruh_po_deleted', { p_q: q, p_test: poTest() });
    else {
      // paging + server sort (13 Dec): 100 a page; an older server without the new door answers through the old one
      try { r = await rpc('ruh_po_archive', { p_q: q, p_limit: 100, p_test: poTest(), p_offset: have.length, p_sort: so }); }
      catch (e) { if (String(e && e.message) !== 'server' || have.length) throw e; r = await rpc('ruh_po_archive', { p_q: q, p_limit: 100, p_test: poTest() }); }
    }
    if (stale()) { state.arcBusy = false; return; }
    if (r && r.ok && have.length) { const seen = new Set(have.map((x) => x.po)); r = { ...r, pos: have.concat((r.pos || []).filter((x) => !seen.has(x.po))) }; }
    state.arc = r && r.ok ? r : { pos: [], total: 0 }; if (r && !r.ok) state.msg = r.msg || ''; }
  catch (e) { if (del && String(e && e.message) === 'server') state.arc = { pos: [], total: 0, all: 0 }, state.msg = L('notReady'); else state.msg = L('offline'); }
  state.arcBusy = false; draw();
}
/** Tabs: the same on phone and PC; when there are more than 4, the extra ones sit under "More ▾" (common point 28 Nov 14:40) */
export function tabList(d) {
  const t = [['home', L('home')], ['pend', L('buy')], ['all', L('all')]];
  if (d) t.push(['smart', (SMW[lang()] || SMW.en).ready]);
  if (d && d.can && d.can.super) t.push(['wait', L('wait') + (waiting(d).n ? ' (' + waiting(d).n + ')' : '')]);
  else if (d && (d.mine || []).length) t.push(['mine', L('mine') + ((d.mine || []).filter((r) => r.status === 'Pending').length ? ' (' + d.mine.filter((r) => r.status === 'Pending').length + ')' : '')]);
  if (d && d.vendors) t.push(['bills', L('billsP')]);   // one door, five places (2 Jan 2027): Bills is a place; it shows the Bills screen of the old Purchase place
  if (d && d.vendors) t.push(['sup', L('sups')]);
  if (d) t.push(['rep', L('rep')]);
  if (d && d.can && d.can.arc) t.push(['arc', L('arc')]);
  if (d && d.can && d.can.super) t.push(['dup', L('dups')]);
  return t;
}
/** menu, the same on phone and computer. One door, five places (Ankit 2 Jan 2027 16:45, replaces decision 23): Home · Orders · Goods in · Bills · Suppliers,
 *  then More (until More moves under the top-right menu in a later step). Orders = key 'all', Goods in = key 'pend', Bills = key 'bills'.
 *  Receive goods is a screen, not a place: it opens from Home and from the first button of the Purchase place. New PO is a button on Home and in the top row. */
function navItems(d) {
  const t = tabList(d).map(([k, name]) => ({ key: k, name: name.replace(/ \(\d+\)$/, ''), ic: NAV_IC[k] || 'list', n: k === 'wait' ? waiting(d).n : 0 }));
  const first = PLACES, by = (k) => t.find((x) => x.key === k);
  return first.map(by).filter(Boolean).concat(t.filter((x) => !first.includes(x.key)));
}
const PLACES = ['home', 'all', 'pend', 'bills', 'sup'];
/** Orders is ONE list with chips (one door, step 3): All · Ready for you · Waiting approval (or My requests) · Late · Archive. The four lists are the old places, unchanged. */
const ORD = ['smart', 'wait', 'mine', 'arc'];
const inOrd = (t = state.tab) => t === 'all' || ORD.includes(t);
const ORDW = { en: { all: 'All', late: 'Late', wait: 'Waiting approval' }, hi: { all: 'सब', late: 'देर', wait: 'मंज़ूरी बाकी' }, bn: { all: 'সব', late: 'দেরি', wait: 'অনুমোদন বাকি' } };
function ordChips(d) {
  if (!d || !inOrd()) return '';
  const W = ORDW[lang()] || ORDW.en, t = tabList(d), has = (k) => t.find((x) => x[0] === k), late = state.tab === 'all' && (state.f || {}).status === 'Overdue';
  const c = (attr, name, on, n) => `<button class="chip${on ? ' on' : ''}" ${attr}>${esc(name)}${n ? ` <b>${n}</b>` : ''}</button>`;
  return `<div class="chips po-one po-ord">${c('data-oc="all"', W.all, state.tab === 'all' && !late)}${has('smart') ? c('data-tab="smart"', has('smart')[1], state.tab === 'smart') : ''}${
    has('wait') ? c('data-tab="wait"', W.wait, state.tab === 'wait', waiting(d).n) : has('mine') ? c('data-tab="mine"', has('mine')[1].replace(/ \(\d+\)$/, ''), state.tab === 'mine', (d.mine || []).filter((r) => r.status === 'Pending').length) : ''}${
    c('data-oc="late"', W.late, late)}${has('arc') ? c('data-tab="arc"', has('arc')[1], state.tab === 'arc') : ''}</div>`;
}
/** Goods in and Bills are two views of the same Purchase screens (purchase.js) */
const inBuy = (t = state.tab) => t === 'pend' || t === 'bills';
const placesOf = (d) => navItems(d).filter((x) => PLACES.includes(x.key)).length;
const canNew = (d) => !!(d && d.can && d.can.create);
const mayRcv = (d) => !!(d && d.level !== 'Viewer' && !(d.can && d.can.receive === false));
function poNav(d) {
  // step 7: the row is New · Home · Orders · Goods in · Bills · Suppliers. Every other place stays in the page unseen (old addresses and the
  // shared router press them); "More" is the ⋮ button of the top bar. "New" is LAST in the page and shown first, because the shared router
  // presses the first entry when the app is reopened.
  const it = navItems(d), hasNew = newChoices(d).length > 0;
  const list = it.concat([{ key: '_more', name: L('moreT'), ic: 'more' }], hasNew ? [{ key: '_new', name: NW('n'), ic: 'plus' }] : []);
  { const o = it.find((x) => x.key === 'all'), w = it.find((x) => x.key === 'wait'); if (o && w) o.n = w.n; }
  return navHtml(list, state.tab).replace('<nav class="rh-nav', `<nav data-n="row" data-p="${placesOf(d)}" data-cur="${esc(state.tab)}" class="po-nav${ORD.includes(state.tab) ? ' ord-on' : ''} rh-nav`);
}
/** the ⋮ button of the top bar (step 7): Reports · Checks · Problem · Roles and powers · the late-line limit */
const moreBtn = () => `<button class="chip${['rep', 'dup', 'roles', 'sim', 'chk'].includes(state.tab) ? ' on' : ''}" id="pmore" aria-label="${esc(L('moreT'))}" title="${esc(L('moreT'))}" style="min-width:44px;min-height:40px;font-size:20px;line-height:1">⋮</button>`;
/** ONE door (Ankit 2 Jan 2027): the only place anything is entered in Purchase. Each choice opens the same screen the old button opened. */
const NEWW = { en: { n: 'New', po: 'New order', grn: 'Goods came', bill: 'Bill came', exp: 'Expense' }, hi: { n: 'नया', po: 'नया ऑर्डर', grn: 'माल आया', bill: 'बिल आया', exp: 'खर्च' }, bn: { n: 'নতুন', po: 'নতুন অর্ডার', grn: 'মাল এল', bill: 'বিল এল', exp: 'খরচ' } };
const NW = (k) => (NEWW[lang()] || NEWW.en)[k];
const newChoices = (d) => !d ? [] : [d.can && d.can.create && ['po', 'plus'], mayRcv(d) && ['grn', 'receive'], mayRcv(d) && d.vendors !== false && ['bill', 'file'], mayRcv(d) && d.vendors !== false && ['exp', 'file']].filter(Boolean);
const newBtn = (d) => newChoices(d).length ? `<button id="pnew" style="display:none">${esc(NW('n'))}</button>` : '';   // step 7: "New" sits in the menu row; this stays unseen for old hooks
function newGo(k) {
  const bk = () => openPO(root, onHome), sv = () => load(true);
  stop(); state.ok = '';
  if (k === 'po') return openNewPO(root, state.d, bk, sv);
  if (k === 'grn') return openGrn(root, state.d, bk, sv);
  state.out = true;
  import('./bill_screen.js').then((m) => m.openEntry(root, state.d, bk, sv, { mode: k === 'exp' ? 'expense' : 'bill', only: true })).catch(() => { state.out = false; draw(); });
}
function newSheet(d) {
  const el = document.createElement('div'); el.className = 'rh-sheet'; el.id = 'pnews';
  el.innerHTML = `<div class="card po-more">${newChoices(d).map(([k, ic]) => `<button class="big" data-new="${k}">${icon(ic, 20)}<span>${esc(NW(k))}</span></button>`).join('')}<button class="big" data-new="">${L('back')}</button></div>`;
  document.body.appendChild(el);
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); const k = b && b.dataset.new; if (k) newGo(k); };
}
/** "More": the places after the first four, in an in-app sheet (never a browser pop-up); the same on phone and computer */
function moreSheet(d) {
  const it = navItems(d).slice(placesOf(d)).filter((x) => !ORD.includes(x.key)), el = document.createElement('div'); el.className = 'rh-sheet';
  el.innerHTML = `<div class="card po-more">${it.map((x) => `<button class="big" data-mt="${esc(x.key)}">${icon(x.ic, 20)}<span>${esc(x.name)}</span>${x.n ? `<i>${x.n}</i>` : ''}</button>`).join('')}${d && d.can && d.can.super ? [['sim', L('sim')], ['chk', L('chk')]].map(([k, n]) => `<button class="big" data-mt="${k}">${icon('check', 20)}<span>${esc(n)}</span></button>`).join('') : ''}
    <button class="big" data-report data-mt="">${icon('alert', 20)}<span>${esc({ hi: 'समस्या बताएँ', bn: 'সমস্যা জানান' }[lang()] || 'Problem')}</span></button>
    ${d && d.can && d.can.super ? `<button class="big" data-mt="roles">${icon('users', 20)}<span>${esc(L('roles'))}</span></button><button class="big" data-mt="_red">${icon('clock', 20)}<span>${esc({ hi: 'कितने दिन बाद लाल', bn: 'কত দিন পরে লাল' }[lang()] || 'Red after … days')}</span></button>` : ''}
    <button class="big" data-mt="">${L('back')}</button></div>`;
  document.body.appendChild(el);
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); const k = b && b.dataset.mt; if (!k) return;
    if (k === 'rep' && canSeeMasterLinks()) return goCentralReports();   // reports live in Ruh Central
    if (k === '_red') { state.tab = 'pend'; state.open = ''; BUY.place = 'goods'; BUY.sub = 'pend'; draw(); loadBuy(poTest(), false, draw); setTimeout(() => { const i = root && root.querySelector('#byred'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, 400); return; }   // the late-line limit sits on Still to come
    if (k === 'sim') state.sim = null; if (k === 'chk') state.chk = null; if (k === 'roles') state.roles = null;
    state.tab = k; state.open = ''; draw(); if (k === 'sim') simLoad(); if (k === 'chk') chkLoad(); if (k === 'arc') arcLoad(); if (k === 'roles') rolesLoad(); if (k === 'dup') loadDups('Purchase Order', draw);
    if (inBuy(k)) loadBuy(poTest(), false, draw); };   // audit #1: the phone's More sheet loads Purchase and Report like the PC tabs do
}
const NAV_IC = { bills: 'file', smart: 'check', roles: 'users', home: 'home', pend: 'box', all: 'list', wait: 'check', mine: 'file', sup: 'users', rep: 'file', arc: 'archive', dup: 'alert' };
/** a number on the Home cards opens the exact list behind it (tab:, st:<status>[|sort], view:<problem tab>, sup:<supplier>, act:) */
function homeGo(v) {
  const [k, rest] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
  if (k === 'act') return root.querySelector(rest === 'new' ? '#on' : '#hgrn') && (rest === 'new'
    ? (stop(), state.ok = '', openNewPO(root, state.d, () => openPO(root, onHome), () => load(true)))
    : (stop(), openGrn(root, state.d, () => openPO(root, onHome), () => load(true))));
  if (k === 'bt') { if (rest === 'all') { state.tab = 'all'; draw(); } else { BUY.only = BUY.only === rest ? '' : rest; draw(); } return; }   // Purchase → Pending numbers
  if (k === 'tab') { state.tab = rest; state.open = ''; draw(); if (rest === 'arc') arcLoad(); if (inBuy(rest)) loadBuy(poTest(), false, draw); return; }
  state.tab = 'all'; state.q = ''; state.page = PAGE_STEP; state.open = '';
  if (k === 'view') { setView(rest); draw(); return; }
  state.view = 'open'; state.f = emptyFilter();
  if (k === 'st') { const [st, sort] = rest.split('|'); state.f.status = st; if (sort) state.f.sort = sort; }
  if (k === 'sup') { state.f.sup = rest; state.f.status = 'Overdue'; }
  state.fOpen = true; draw();
}
async function load(quiet) {
  try { const d = await rpc(poTest() ? 'ruh_po_test_data' : 'ruh_po_data'); state.d = d; state.fresh = true; state.ver = d.ver; state.msg = ''; state.off = false; LS.set('ruh.po', JSON.stringify(d)); LS.set('ruh.po.u', meKey()); }
  catch (e) { state.off = true; state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline'); }
  if (!quiet && here()) draw();     // quiet = the GRN screen is open: only the data is refreshed
  return state.d;
}
const here = () => typeof window.__ruhOpen !== 'function' || window.__ruhOpen() === 'po';   // SPA-01: still the app on screen?
async function poll() {
  if (!here()) return stop();   // SPA-01: Home or another app is on screen
  if (document.hidden) return;
  if (root && !root.isConnected) return stop();   // audit #52: the screen is gone — stop asking
  { const a = document.activeElement; if (a && root && root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; }   // audit #2: never redraw under someone who is typing
  try { const v = await rpc('ruh_po_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
  if (inBuy() && !state.doc && !state.closing) loadBuy(poTest(), false, draw);
  if (state.tab === 'smart' || state.doc) promLoad();   // phase 2: promised dates (redraws only when they changed)
}
function stop() { clearInterval(timer); timer = null; }
// deep link: the Purchase sub-tab in the URL (/purchase/pend/<sub>) — Ankit 22 Dec "every tab its own link"; 26 Dec: Compare, Deleted, Money to pay, an open supplier, one PO and New PO too.
let poRouteOn = false;
function onPoRoute(e) { const r = e.detail || {}; if (r.app !== 'po' || !root || !timer) return;
  const it = r.item || [];
  if (it[0] === 'receive') {   // a link to Receive goods (and to one PO being received): Ankit 27 Dec 2026, every screen has its own link
    const t0 = Date.now(); const go = () => { if (Date.now() > t0 + 5000 || !root) return;
      if (!root.querySelector('#gb') && mayRcv(state.d)) { const po = it[1] && (state.d.lines || []).some((l) => l.po === it[1] && l.pend > 0) ? it[1] : undefined; stop(); openGrn(root, state.d, () => openPO(root, onHome), () => load(true), po); }
      if (Date.now() < t0 + 2800) setTimeout(go, 300); }; go(); return; }   // the list may not be drawn yet, and fresh data can draw over it once in the first seconds
  if (it[0] === 'entry' || it[0] === 'owe') {   // New entry and We owe have their own link (2 Jan 2027): opened from the Purchase place's own button once it is drawn
    if (state.tab !== 'bills' && state.d && state.d.vendors) { state.tab = 'bills'; draw(); loadBuy(poTest(), false, draw); }   // these two buttons live in the Bills place now
    const t0 = Date.now(), sel = it[0] === 'entry' ? '#bynew' : '#byowe'; const go = () => { if (Date.now() > t0 + 5000 || !root) return;
      if (state.tab !== 'bills' && state.d && state.d.vendors && !root.querySelector(`[data-route="${it[0]}"]`)) { state.tab = 'bills'; draw(); }
      if (!root.querySelector(`[data-route="${it[0]}"]`)) { const b = root.querySelector(sel); if (b) b.click(); }
      if (Date.now() < t0 + 2800) setTimeout(go, 300); }; go(); return; }
  if (it[0] === 'po' && it[1]) { if (state.doc !== it[1]) { state.wantDoc = it[1]; draw(); } return; }   // a link to one PO: opened as soon as its data is here
  if (state.doc && !state.wantDoc) { state.doc = ''; state.mail = null; draw(); }   // Back from a PO
  if (it[0] === 'new') { state.wantNew = true; draw(); return; }
  if (it[0] === 'cash') { if (state.tab !== 'cash') { state.cashFrom = state.tab; state.tab = 'cash'; draw(); } return; }
  if (state.tab === 'cash') { state.tab = state.cashFrom || 'smart'; draw(); return; }
  if (state.tab === 'arc') { const v = it[0] === 'deleted' && state.d && state.d.can && state.d.can.super ? 'del' : 'arc'; if ((state.arcView || 'arc') !== v) { state.arcView = v; state.arc = null; draw(); arcLoad(); } return; }
  if (state.tab === 'sup') { if (it[0] === 'rate' || it[0] === 'cmp') { if (BUY.sub !== it[0] || BUY.place !== 'sup') { BUY.want = it[0]; draw(); } return; }
    const k = it[0] === 'open' && it[1] ? it[1] : ''; if (state.open !== k) { state.open = k; draw(); } return; }
  if ((it[0] === 'rate' || it[0] === 'cmp') && r.tab === 'pend') {   // the old addresses of Rates and Compare (/purchase/pend/rate, /purchase/pend/cmp) open Suppliers, asked again until it holds
    const t0 = Date.now(), w = it[0]; const go = () => { if (Date.now() > t0 + 5000 || !root) return;
      if (state.tab === 'pend' && state.d && state.d.vendors && !state.doc) { state.tab = 'sup'; BUY.place = 'sup'; BUY.want = w; BUY.sub = w; draw(); loadBuy(poTest(), false, draw); }
      if (Date.now() < t0 + 4200) setTimeout(go, 300); }; go(); return; }
  if (it[0] === 'bill' && r.tab === 'pend') {   // the old address of the Bills small tab (/purchase/pend/bill) opens the Bills place. The shared router puts its own
    // tab back a few times in the first seconds, so this is asked again until it holds (the same way New entry and We owe are opened).
    const t0 = Date.now(); const go = () => { if (Date.now() > t0 + 5000 || !root) return;
      if (state.tab === 'pend' && state.d && state.d.vendors && !state.doc) { state.tab = 'bills'; draw(); loadBuy(poTest(), false, draw); }
      if (Date.now() < t0 + 4200) setTimeout(go, 300); }; go(); return; }
  if (state.tab !== 'pend') return;
  const want = it[0] && it[0] !== 'pend' ? it[0] : '';
  if (want) { if (BUY.sub !== want) { BUY.want = want; draw(); } } else if (BUY.sub !== 'pend') { BUY.sub = 'pend'; draw(); } }
export function openPO(el, goHome) {
  rpc('ruh_po_photos', { p_test: poTest() }).then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) setPhotos(x); }).catch(() => {});
  root = el; onHome = goHome; state.out = false; state.fresh = false; smartLoad();
  if (!poRouteOn) { poRouteOn = true; addEventListener('ruh:route', onPoRoute);
    // phone Back from an open PO closes it at once (its address is /purchase/<tab>/po/<number>)
    addEventListener('popstate', () => { if (!root || !timer || !state.doc) return; let pp = []; try { pp = location.pathname.split('/').filter(Boolean); } catch { return; } if (pp[2] !== 'po') { state.doc = ''; state.mail = null; draw(); } }); }
  try { const pp = location.pathname.split('/').filter(Boolean); if (pp[1] === 'pend' && pp[2] && pp[2] !== 'entry' && pp[2] !== 'owe' && pp[2] !== 'bill') BUY.want = pp[2]; } catch { }
  if (state.fOpen === undefined) state.fOpen = false;   // clean-screen rule 7: filters closed until opened
  rpc('ruh_po_mytabs').then((t) => { if (Array.isArray(t)) { state.myTabs = t; if (state.tab === 'all' && !state.doc) draw(); } }).catch(() => {});
  // audit #23: saved data is shown at once only to the person it was saved for (shared phones)
  if ((LS.get('ruh.po.u') || '') !== meKey()) { wipeCaches(); state.d = null; state.ver = ''; try { localStorage.removeItem('ruh.po'); } catch { /* cache */ } }
  else { try { state.d = JSON.parse(LS.get('ruh.po') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; } }
  draw(); load();
  stop(); timer = setInterval(poll, 20000);
}
