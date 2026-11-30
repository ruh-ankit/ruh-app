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
import { save as saveOnce, saveDoor } from '../../shared/save.js';
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { PO_MODE, showTest } from '../../shared/config.js';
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
import { buyHtml, wireBuy, loadBuy, B as BUY } from './purchase.js';
import { fmtNum, fmtDay, fmtDate as dmy, fmtQty, fmtMoney, unitText, fmtName, plural, fmtTime } from '../../shared/format.js';
import { stats, menu, listCard, statusChip, dots, topBar, wireMenus, howTo } from '../../shared/clean.js';
import { dupsHtml, loadDups, wireDups } from '../../shared/dups.js';
import { askBtn, wireAsk } from './ask.js';
import { sure } from '../../shared/ui.js';

const W = {
  en: { chk: 'Run check now', chkOk: 'All good', chkLines: 'open lines checked', chkK: { missing: 'Details missing', totals: 'Sheet totals differ', unit: 'No unit', name: 'Name will change', error: 'Cell error' }, sim: 'Similar names', same: 'Same', keep: 'keep', diff: 'Different', simNone: 'No look-alike names.', simKinds: { supplier: 'Supplier', colour: 'Colour', item: 'Item' }, lines2: 'lines', roles: 'Roles & powers', rOpens: 'Opens', rPeople: 'People', rEdit: 'Change levels and powers in Master Links.', notReady: 'Not ready on the server yet', delL: 'Deleted', newR: 'New', dups: 'Duplicates', arcd2: 'archived POs', sArc: 'Latest archived first', arcNote: 'Completed and dispute-closed POs are moved here by themselves. You can still view, print and download them.', copyNew: '⧉ Copy as new PO', delPo: 'Delete PO', whyDel: 'Why delete?', delReasons: ['Made by mistake', 'Same PO twice', 'Supplier refused the order', 'Other'], delRecv: 'Goods already came on this PO. Delete anyway?', restore: 'Bring back', arcNow: 'Archive closed POs now', arcNowN: 'closed POs moved to the archive', mine: 'My requests', stR: { Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected' }, openPos: 'open POs', lateL: 'late lines', moreT: 'More', editPo: 'Edit PO', cancelIt: 'Cancel item', waitAp: 'Waiting for approval', arc: 'Archive', arcHint: 'Type to search closed POs', archived: 'Archived', more: 'more – type to search', newPo: '+ New PO', printPo: 'Print PO', closePo: 'Close (dispute)', reopen: 'Reopen', wait: 'Waiting', why: 'Why close?', note: 'Note (optional)', saveClose: 'Close PO', back: 'Back', print: 'Print / PDF', approve: 'Approve', reject: 'Reject', accept: 'Accept', ret: 'Return to supplier', cancelE: 'Cancel entry', sent: 'Request sent to the Super Admin', done: 'Done', err: 'Could not save. Please try again.', sure: 'Sure?', reasons: ['Supplier stopped supply', 'Rate dispute', 'Quality dispute', 'Late delivery', 'Other'], grnBtn: 'Receive goods (GRN)', title: 'Purchase Order', pending: 'Pending', all: 'All POs', sups: 'Suppliers', search: 'Search PO, design, colour, item', home: 'Home', dups: 'Duplicates',
    loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Purchase Order. Ask Ankit.', none: 'Nothing here.',
    lines: 'lines', line1: 'line', rcvH: 'Receive / history', histOnly: 'History', late: 'late', days: 'days', ordered: 'Ordered', rec: 'Received', pend: 'Pending', hold: 'On hold', can: 'Cancelled',
    exp: 'Expected', po: 'PO', by: 'By', buy: 'Purchase', closed: 'Closed (dispute)', grn: 'GRN', code: 'Code', start: 'Next from',
    st: { Pending: 'Pending', Partial: 'Part received', 'Under Review': 'On hold', Excess: 'Excess', Received: 'Received', Cancelled: 'Cancelled', Closed: 'Closed' } },
  hi: { chk: 'अभी जाँचें', chkOk: 'सब ठीक', chkLines: 'खुली लाइनें जाँचीं', chkK: { missing: 'जानकारी अधूरी', totals: 'शीट का जोड़ अलग', unit: 'यूनिट नहीं', name: 'नाम बदलेगा', error: 'सेल में गलती' }, sim: 'मिलते-जुलते नाम', same: 'एक ही', keep: 'रखें', diff: 'अलग', simNone: 'कोई मिलता-जुलता नाम नहीं।', simKinds: { supplier: 'सप्लायर', colour: 'रंग', item: 'आइटम' }, lines2: 'लाइन', roles: 'पद और अधिकार', rOpens: 'खुलता है', rPeople: 'लोग', rEdit: 'पद और अधिकार मास्टर लिंक्स में बदलें।', notReady: 'सर्वर पर अभी तैयार नहीं', delL: 'हटाए गए', newR: 'नया', dups: 'दोहरी एंट्री', arcd2: 'पुराने PO', sArc: 'हाल में रखे पहले', arcNote: 'पूरे और विवाद से बंद PO अपने आप यहाँ आ जाते हैं। इन्हें देख, प्रिंट और डाउनलोड कर सकते हैं।', copyNew: '⧉ नया PO (कॉपी)', delPo: 'PO हटाएँ', whyDel: 'क्यों हटाना?', delReasons: ['गलती से बना', 'एक ही PO दो बार', 'सप्लायर ने ऑर्डर नहीं लिया', 'और कुछ'], delRecv: 'इस PO पर माल आ चुका है। फिर भी हटाएँ?', restore: 'वापस लाएँ', arcNow: 'बंद PO अभी पुराने में भेजें', arcNowN: 'बंद PO पुराने में गए', mine: 'मेरे अनुरोध', stR: { Pending: 'इंतज़ार', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर' }, openPos: 'खुले PO', lateL: 'देर वाली लाइन', moreT: 'और', editPo: 'PO बदलें', cancelIt: 'आइटम कैंसल', waitAp: 'मंज़ूरी बाकी', arc: 'पुराने PO', arcHint: 'बंद PO खोजने के लिए लिखें', archived: 'पुराने में गया', more: 'और – खोजने के लिए लिखें', newPo: '+ नया PO', printPo: 'PO प्रिंट', closePo: 'बंद करें (विवाद)', reopen: 'फिर खोलें', wait: 'बाकी फ़ैसले', why: 'क्यों बंद?', note: 'नोट (चाहें तो)', saveClose: 'PO बंद करें', back: 'वापस', print: 'प्रिंट / PDF', approve: 'मंज़ूर', reject: 'नामंज़ूर', accept: 'माल ठीक, ले लिया', ret: 'सप्लायर को वापस', cancelE: 'एंट्री कैंसल', sent: 'अनुरोध सुपर एडमिन को गया', done: 'हो गया', err: 'सेव नहीं हुआ। फिर कोशिश करें।', sure: 'पक्का?', reasons: ['सप्लायर ने माल देना बंद किया', 'रेट का झगड़ा', 'क्वालिटी का झगड़ा', 'बहुत देर', 'और कुछ'], grnBtn: 'माल आया (GRN)', title: 'परचेज़ ऑर्डर', pending: 'बाकी', all: 'सभी PO', sups: 'सप्लायर', search: 'PO, डिज़ाइन, रंग, आइटम खोजें', home: 'होम',
    loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास परचेज़ ऑर्डर नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।',
    lines: 'लाइन', line1: 'लाइन', rcvH: 'माल आया / हिसाब', histOnly: 'हिसाब', late: 'देर', days: 'दिन', ordered: 'ऑर्डर', rec: 'आया', pend: 'बाकी', hold: 'रोका', can: 'कैंसल',
    exp: 'आने की तारीख', po: 'PO', by: 'किसने', buy: 'ख़रीद', closed: 'बंद (विवाद)', grn: 'GRN', code: 'कोड', start: 'अगला नंबर',
    st: { Pending: 'बाकी', Partial: 'कुछ आया', 'Under Review': 'रोका', Excess: 'ज़्यादा आया', Received: 'पूरा आया', Cancelled: 'कैंसल', Closed: 'बंद' } },
  bn: { chk: 'এখনই যাচাই', chkOk: 'সব ঠিক', chkLines: 'খোলা লাইন যাচাই হল', chkK: { missing: 'তথ্য অসম্পূর্ণ', totals: 'শিটের যোগফল আলাদা', unit: 'ইউনিট নেই', name: 'নাম বদলাবে', error: 'সেলে ভুল' }, sim: 'একরকম নাম', same: 'একই', keep: 'রাখুন', diff: 'আলাদা', simNone: 'একরকম কোনো নাম নেই।', simKinds: { supplier: 'সাপ্লায়ার', colour: 'রং', item: 'আইটেম' }, lines2: 'লাইন', roles: 'পদ ও ক্ষমতা', rOpens: 'খোলে', rPeople: 'লোক', rEdit: 'পদ ও ক্ষমতা মাস্টার লিংকসে বদলান।', notReady: 'সার্ভারে এখনও তৈরি নয়', delL: 'মোছা হয়েছে', newR: 'নতুন', dups: 'দুবার এন্ট্রি', arcd2: 'পুরনো PO', sArc: 'সম্প্রতি রাখা আগে', arcNote: 'সম্পূর্ণ ও বিবাদে বন্ধ PO নিজে থেকে এখানে আসে। দেখা, প্রিন্ট ও ডাউনলোড করা যায়।', copyNew: '⧉ নতুন PO (কপি)', delPo: 'PO মুছুন', whyDel: 'কেন মুছবেন?', delReasons: ['ভুল করে বানানো', 'একই PO দুবার', 'সাপ্লায়ার অর্ডার নেয়নি', 'অন্য কিছু'], delRecv: 'এই PO-তে মাল এসে গেছে। তবুও মুছবেন?', restore: 'ফিরিয়ে আনুন', arcNow: 'বন্ধ PO এখনই পুরনোতে পাঠান', arcNowN: 'বন্ধ PO পুরনোতে গেছে', mine: 'আমার অনুরোধ', stR: { Pending: 'অপেক্ষায়', Approved: 'অনুমোদিত', Rejected: 'বাতিল' }, openPos: 'খোলা PO', lateL: 'দেরির লাইন', moreT: 'আরও', editPo: 'PO বদলান', cancelIt: 'আইটেম বাতিল', waitAp: 'অনুমোদন বাকি', arc: 'পুরনো PO', arcHint: 'বন্ধ PO খুঁজতে লিখুন', archived: 'পুরনোতে গেছে', more: 'আরও – খুঁজতে লিখুন', newPo: '+ নতুন PO', printPo: 'PO প্রিন্ট', closePo: 'বন্ধ করুন (বিবাদ)', reopen: 'আবার খুলুন', wait: 'বাকি সিদ্ধান্ত', why: 'কেন বন্ধ?', note: 'নোট (ইচ্ছে হলে)', saveClose: 'PO বন্ধ করুন', back: 'ফিরে যান', print: 'প্রিন্ট / PDF', approve: 'অনুমোদন', reject: 'বাতিল', accept: 'মাল ঠিক, নেওয়া হল', ret: 'সাপ্লায়ারকে ফেরত', cancelE: 'এন্ট্রি বাতিল', sent: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে', done: 'হয়ে গেছে', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', sure: 'নিশ্চিত?', reasons: ['সাপ্লায়ার মাল দেওয়া বন্ধ করেছে', 'রেটের বিবাদ', 'কোয়ালিটির বিবাদ', 'অনেক দেরি', 'অন্য কিছু'], grnBtn: 'মাল এসেছে (GRN)', title: 'পারচেজ অর্ডার', pending: 'বাকি', all: 'সব PO', sups: 'সাপ্লায়ার', search: 'PO, ডিজাইন, রং, আইটেম খুঁজুন', home: 'হোম',
    loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার পারচেজ অর্ডার নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।',
    lines: 'লাইন', line1: 'লাইন', rcvH: 'মাল এল / হিসাব', histOnly: 'হিসাব', late: 'দেরি', days: 'দিন', ordered: 'অর্ডার', rec: 'এসেছে', pend: 'বাকি', hold: 'আটকে', can: 'বাতিল',
    exp: 'আসার তারিখ', po: 'PO', by: 'কে', buy: 'কেনাকাটা', closed: 'বন্ধ (বিবাদ)', grn: 'GRN', code: 'কোড', start: 'পরের নম্বর',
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
/** My requests "seen" marks (live seen ticks): a decided request is new until the person opens My requests; kept on this phone */
const SEEN_K = 'ruh.po.seen', seenKey = (r) => r.id + '|' + r.status;
const seenSet = () => { try { return new Set(JSON.parse(LS.get(SEEN_K) || '[]')); } catch { return new Set(); } };
export const unseen = (d) => { const s = seenSet(); return ((d && d.mine) || []).filter((r) => r.status !== 'Pending' && !s.has(seenKey(r))); };
function markSeen(d) { const s = seenSet(); ((d && d.mine) || []).forEach((r) => { if (r.status !== 'Pending') s.add(seenKey(r)); }); LS.set(SEEN_K, JSON.stringify([...s].slice(-300))); }
function closedOf(d, po) { return (d.closures || []).find((c) => c.po === po) || null; }
/** the PO's data for View PO: open lines, or the archived lines of a flagged PO (problem tabs) */
const docData = () => (state.d.lines || []).some((l) => l.po === state.doc) ? state.d : { ...state.d, lines: (state.arcx || []).filter((l) => l.po === state.doc) };
function docView() {
  const d = state.d, m = state.mail, canMail = d.can && (d.can.email ?? d.can.create), dd = docData();
  const pend = (dd.lines || []).some((l) => l.po === state.doc && l.pend > 0), canRcv = pend && d.level !== 'Viewer' && !(state.arcx || []).some((l) => l.po === state.doc);
  return `<header class="top noprint"><img src="./ruh-logo.png" alt="Ruh" style="height:28px"><span class="ttl">${L('po')} ${esc(state.doc)}</span><button id="db">← ${L('back')}</button></header>
    <main class="rh-enter" style="padding:16px;max-width:980px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:14px">
    <div class="noprint">${detailHtml(dd, state.doc)}</div>
    <div class="noprint bar" style="justify-content:flex-end">${canRcv ? `<button class="btn-main" id="vrc">${L('grnBtn')}</button>` : `<button id="dp" class="btn-main">${L('print')}</button>`}
      ${menu('doc:' + state.doc, [{ label: '↗ ' + A('share'), attr: 'id="vsh"' }, { label: '⬇ ' + A('image'), attr: 'id="vim"' }, { label: '⬇ ' + A('pdf'), attr: 'id="vpd"' },
        canMail ? { label: '✉ ' + A('email'), attr: 'id="vml"' } : null, d.can && d.can.create ? { label: L('copyNew'), attr: 'id="vcp"' } : null,
        canRcv ? { label: L('print'), attr: 'id="dp"' } : null])}</div>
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
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">
    <div class="card"><b style="font-size:16px">${esc(state.closing)}</b></div><label class="label">${L(state.del ? 'whyDel' : 'why')}</label>
    ${rs.map((r, i) => `<button class="big ${state.reason === i ? 'btn-main' : ''}" data-r="${i}" style="width:100%;text-align:left">${esc(r)}</button>`).join('')}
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
    if (r && r.ok) { state.ok = L('done'); state.closing = ''; state.del = false; state.open = ''; await load(); return; }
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
function lineHtml(l, today, extra = '') {
  const late = l.pend > 0 && l.exp && l.exp < today;
  return `<div style="border-top:1px solid var(--sand);padding:8px 0;display:flex;gap:10px;${late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
    ${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy" style="width:44px;height:56px;object-fit:cover;border-radius:6px;flex:none">` : ''}
    <span style="flex:1"><b>${esc(l.design)}</b> · ${esc(fmtName(l.colour))} · <b>${esc(fmtName(l.item))}</b><br>
    <b>${fmtQty(l.pend, l.uom)}</b> ${L('pend')} <span class="label">(${L('ordered')} ${n2(l.qty)} · ${L('rec')} ${n2(l.rec)}${l.hold ? ' · ' + L('hold') + ' ' + n2(l.hold) : ''}${l.can ? ' · ' + L('can') + ' ' + n2(l.can) : ''})</span><br>
    <small>${L('po')} ${esc(l.po)} · ${dm(l.date)}${l.exp ? ' · ' + L('exp') + ' ' + dm(l.exp) : ''}${late ? ` · <b style="color:var(--red)">${daysBetween(l.exp, today)} ${L('days')} ${L('late')}</b>` : ''} · ${esc((L('st') || {})[l.status] || l.status)}${l.rate != null ? ' · ₹' + n2(l.rate) : ''}</small>${extra}
    ${l.arc ? '' : `<br><button class="chip" data-line="${esc(l.id)}" style="margin-top:4px">${l.pend > 0 && state.d && state.d.can && state.d.can.receive ? L('rcvH') : L('histOnly')}</button>`}</span></div>`;
}
/** live All POs totals, as one row of small equal cards (clean-screen rule 3): one big number + one unit each, a second unit as a
 *  small grey "+ … mtr" line; Cancelled / On hold only when not 0; Lot pending hidden when it is the same as Lot */
function totalsHtml(cs) {
  const u = () => ({}), add = (o, k, q) => { const n = Number(q) || 0; if (n) o[k || ''] = (o[k || ''] || 0) + n; };
  const lq = u(), lp = u(), ord = u(), rec = u(), can = u(), hold = u(), pen = u(); let open = 0;
  cs.forEach((c) => { (c.lot || []).forEach((o) => { add(lq, o.u, o.qty); add(lp, o.u, o.pen); });
    c.lines.forEach((l) => { add(ord, l.uom, l.qty); add(rec, l.uom, l.rec); add(can, l.uom, l.can); add(hold, l.uom, l.hold); add(pen, l.uom, l.pend); if (l.pend > 0 || (l.hold || 0) > 0) open++; }); });
  return stats([{ label: 'POs', q: cs.length }, { label: A('lotQty'), q: lq, kind: 'lot' }, { label: A('lotPen'), q: lp, kind: 'lot' },
    { label: L('ordered'), q: ord }, { label: L('rec'), q: rec, tone: 'green' }, { label: L('can'), q: can, hideZero: true }, { label: L('hold'), q: hold, hideZero: true },
    { label: L('pend'), q: pen, tone: 'amber' }, { label: A('openLines'), q: open }]);
}
const ruhMark = '<img class="thumb ph" src="./ruh-logo.png" alt="">';
/** one PO in All POs (clean-screen rules 4–6): line 1 = PO no · supplier + status + the one main button + ⋯ (View, Copy, Edit,
 *  Close, Reopen, Pin, Delete); line 2 = small grey details. On a PC every line shows as a table row with only the needed columns. */
function poCardHtml(d, c, pins, today, wide) {
  const due = c.all.filter((l) => l.pend > 0 && l.exp).map((l) => l.exp).sort()[0], ob = (c.lines.find((l) => l.orderBy) || {}).orderBy;
  const mi = new Set(mainIndexes(c.all).map((i) => c.all[i] && c.all[i].id)), open = state.open === c.po, canRcv = !c.arc && c.pend > 0 && d.level !== 'Viewer';
  const pinned = pins.includes(c.po), late = due && due < today;
  const tone = /Dispute|⚑|Cancelled/.test(c.status) ? 'red' : c.status === 'Received' || c.status === 'Closed' ? 'green' : c.status === 'Under Review' ? 'amber' : '';
  const lot = c.lot.length ? c.lot.map((o) => `${A('lotQty')} ${fmtQty(o.qty, o.u)}${o.pen !== o.qty ? ` (${n2(o.rec)} ${L('rec').toLowerCase()} · ${n2(o.pen)} ${L('pend').toLowerCase()})` : ''}`).join(' · ') : '';   // lot pending only when it differs
  const sub = dots(dmy(c.date), due ? `<span${late ? ' class="red"' : ''}>${L('exp')} ${dm(due)}</span>` : '', c.by ? esc(fmtName(c.by)) : '', ob ? esc(fmtName(ob)) : '',
    plural(c.lines.length, L('line1'), L('lines')), lot, d.rates && c.value ? fmtMoney(c.value) : '');
  const mn = menu('po:' + c.po, [{ label: A('viewPo'), attr: `data-doc="${esc(c.po)}"` },
    d.can && d.can.create ? { label: L('copyNew'), attr: `data-copy="${esc(c.po)}"` } : null,
    !c.arc && d.can && d.can.edit && !c.closed ? ((d.waitEdit || []).includes(c.po) ? { html: `<span>${L('waitAp')}</span>` } : { label: L('editPo'), attr: `data-edit="${esc(c.po)}"` }) : null,
    !c.arc && d.can && d.can.close && c.pend > 0 && !c.closed ? { label: L('closePo'), attr: `data-close="${esc(c.po)}"` } : null,
    !c.arc && d.can && d.can.super && c.closed ? { label: L('reopen'), attr: `data-reopen="${esc(c.po)}"` } : null,
    { label: pinned ? A('unpin') : A('pin'), attr: `data-pin="${esc(c.po)}"` },
    !c.arc && d.can && d.can.super ? { label: L('delPo'), attr: `data-del="${esc(c.po)}"`, bad: true } : null]);
  const title = `<button class="oc lc-t" data-k="${esc(c.po)}">${pinned ? '📌 ' : ''}<b>${esc(c.po)}</b> · ${esc(fmtName(c.sup || ''))}${c.arc ? ` <span class="st">${A('arcd')}</span>` : ''}</button>`;
  const flags = c.flagTxt ? `<div class="lc-2 red">⚑ ${esc(c.flagTxt.replace('Excess', stName('Excess')).replace('Short', A('short')))}</div>` : '';
  const anyCan = c.lines.some((l) => l.can), anyHold = c.lines.some((l) => l.hold), z = (v) => (Number(v) ? n2(v) : '–');
  const row = (l) => `<tr${l.pend > 0 && l.exp && l.exp < today ? ' class="late"' : ''}><td>${photoFor(l) ? `<img class="thumb" src="${esc(photoFor(l))}" alt="" loading="lazy">` : ruhMark}</td>
      <td><b>${esc(l.design)}</b></td><td>${esc(fmtName(l.colour))}</td><td>${esc(fmtName(l.item))}${mi.has(l.id) ? ' <span class="st">Main</span>' : ''}${l.remark ? `<span class="ell" title="${esc(l.remark)}">${esc(l.remark)}</span>` : ''}</td>
      <td class="n">${fmtQty(l.qty, l.uom)}</td><td class="n${l.rec ? '' : ' z'}">${z(l.rec)}</td>${anyCan ? `<td class="n${l.can ? '' : ' z'}">${z(l.can)}</td>` : ''}${anyHold ? `<td class="n${l.hold ? '' : ' z'}">${z(l.hold)}</td>` : ''}<td class="n"><b>${z(l.pend)}</b></td>
      <td><span class="st">${esc((L('st') || {})[l.status] || l.status)}</span></td><td class="n" style="white-space:nowrap">${l.arc ? '' : `<button data-line="${esc(l.id)}">${l.pend > 0 && d.can && d.can.receive ? A('opt') : L('histOnly')}</button>`}${lineMenu(d, c, l)}</td></tr>`;
  const table = `<div class="scroll-x"><table class="hist polines"><tr><th></th><th>${A('design')}</th><th>${A('colour')}</th><th>${A('item')}</th>
      <th class="n">${L('ordered')}</th><th class="n">${L('rec')}</th>${anyCan ? `<th class="n">${L('can')}</th>` : ''}${anyHold ? `<th class="n">${L('hold')}</th>` : ''}<th class="n">${L('pend')}</th><th>${A('status')}</th><th></th></tr>${c.lines.map(row).join('')}</table></div>`;
  return listCard({ title, status: statusChip(stName(c.status), tone), main: canRcv ? `<button class="btn-main" data-hrcv="${esc(c.po)}">${L('grnBtn')}</button>` : '',
    menu: mn, sub, extra: flags + (wide ? table : open ? c.lines.map((l) => lineHtml(l, today, lineMenu(d, c, l))).join('') : ''),
    attr: pinned ? ' style="box-shadow:inset 3px 0 0 var(--gold),var(--shadow)"' : '' });
}
function draw() {
  if (!root) return;
  setTitle('PO', state.doc ? 'Print PO' : { dup: 'Possible duplicates', home: 'Home', pend: 'Purchase', all: 'All POs', wait: 'Waiting', mine: 'My requests', sup: 'Suppliers', arc: 'Archive' }[state.tab]);
  if (state.doc && state.d) {
    root.innerHTML = docView();
    const on = (id, fn) => { const e = root.querySelector(id); if (e) e.onclick = fn; };
    on('#db', () => { state.doc = ''; state.mail = null; state.msg = ''; state.ok = ''; draw(); });
    on('#dp', () => window.print());
    on('#vrc', () => { stop(); const po = state.doc; state.doc = ''; openGrn(root, state.d, () => openPO(root, onHome), () => load(true), po); });
    root.querySelectorAll('[data-lb]').forEach((i) => i.onclick = () => lightbox(i.src));
    wireDash(root, () => {}); wireMenus(root, draw);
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
  else if (state.tab === 'pend') body = buyHtml(d, today, q);   // Purchase tab (live): Pending · Fabric stock · Send back · Rates · Bills
  else if (state.tab === 'dup') body = dupsHtml();
  else if (state.tab === 'all') {
    const fl = state.f || (state.f = emptyFilter()), pins = getPins(), vb = viewBase(), all = allCards(d, fl, q, today, pins, vb, state.arcx || []), cs = all.slice(0, state.page || PAGE_STEP);
    const wide = typeof innerWidth === 'number' && innerWidth >= 900, nLines = all.reduce((a, c) => a + c.lines.length, 0);
    body = viewTabsHtml(d) + filtersHtml(d, fl, q, today) + `<small class="label">${A('showing')} ${cs.length} ${A('of')} ${all.length} ${lang() === 'en' ? 'POs' : 'PO'} · ${plural(nLines, L('line1'), L('lines'))}</small>` + totalsHtml(all)
      + (cs.length ? cs.map((c) => poCardHtml(d, c, pins, today, wide)).join('') : `<p>${L('none')}</p>`)
      + (all.length > cs.length ? `<button id="omp" class="big" style="width:100%">${A('showMore')} (${all.length - cs.length})</button>` : '');
  } else if (state.tab === 'mine') {
    const col = { Pending: '#9a5b00', Approved: 'var(--green)', Rejected: 'var(--red)' };
    if (!state.fresh) { state.fresh = new Set(unseen(d).map(seenKey)); markSeen(d); }
    body = (d.mine || []).map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}${state.fresh.has(seenKey(r)) ? ` <span class="chip on">${L('newR')}</span>` : ''}<br>
        <b style="color:${col[r.status] || 'inherit'}">${esc((L('stR') || {})[r.status] || r.status)}</b>${r.by ? ' · ' + esc(fmtName(r.by)) : ''}${r.note ? ' · ' + esc(r.note) : ''} <small class="label">${dm(String(r.at || '').slice(0, 10))}</small></div>`).join('') || `<p>${L('none')}</p>`;
  } else if (state.tab === 'chk') {
    // live "Run check now" (Super Admin), read-only: what to look at in the open PO lines; nothing is changed
    const C = state.chk, K = L('chkK') || {}, cn = (C && C.counts) || {};
    body = !C ? `<p>${L('loading')}</p>` : !C.ok ? `<p>${esc(C.msg || L('notReady'))}</p>`
      : `<div class="card" style="display:grid;gap:6px"><b>${Object.keys(cn).length ? Object.keys(cn).map((k) => `${esc(K[k] || k)}: ${n2(cn[k])}`).join(' · ') : '✓ ' + L('chkOk')}</b>
          <small class="muted">${n2(C.lines)} ${L('chkLines')} · ${esc(fmtTime(C.at))}</small></div>`
        + (C.problems || []).map((x) => `<div class="card" style="display:flex;gap:10px;flex-wrap:wrap"><span class="label">${esc(K[x.kind] || x.kind)}</span><b>${esc(x.po)}</b><small class="muted">${esc(x.id)}</small>${x.what ? `<span>${esc(fmtName(x.what))}</span>` : ''}</div>`).join('');
  } else if (state.tab === 'sim') {
    // live Similar names (Super Admin): Same = new entries use the kept name (old rows stay); Different = never asked again
    const S2 = state.sim, ps = (S2 && S2.pairs) || [];
    body = !S2 ? `<p>${L('loading')}</p>` : !S2.ok ? `<p>${esc(S2.msg || L('notReady'))}</p>` : !ps.length ? `<p>${L('simNone')}</p>`
      : ps.map((x, i) => `<div class="card" style="display:grid;gap:8px"><span class="label">${esc((L('simKinds') || {})[x.kind] || x.kind)}</span>
        <div><b>${esc(fmtName(x.a))}</b> <small class="muted">${n2(x.na)} ${L('lines2')}</small> ≈ <b>${esc(fmtName(x.b))}</b> <small class="muted">${n2(x.nb)} ${L('lines2')}</small></div>
        ${x.note ? `<small class="muted">${esc(x.note)}</small>` : ''}
        <div class="chips"><button class="chip" data-simk="${i}" data-keep="a">${L('same')} · ${L('keep')} ${esc(fmtName(x.a))}</button>
          <button class="chip" data-simk="${i}" data-keep="b">${L('same')} · ${L('keep')} ${esc(fmtName(x.b))}</button>
          <button class="chip" data-simd="${i}">${L('diff')}</button></div></div>`).join('');
  } else if (state.tab === 'roles') {
    // live Roles & powers, read-only: actions down, levels across (Super Admin always has every power), people under each level
    const R = state.roles, lv = R && R.levels || [];
    body = !R ? `<p>${L('loading')}</p>` : !R.ok ? `<p>${esc(R.msg || L('notReady'))}</p>` : `<div class="card scroll-x"><table style="width:100%;border-collapse:collapse;font-size:14px">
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
    body = views + (!a ? `<p>${L('loading')}</p>` : del ? `<small class="muted">${A('showing')} ${a.pos.length} ${A('of')} ${a.all ?? a.pos.length}</small>`
      + (a.pos.length ? a.pos.map((p) => `<div class="card" style="display:grid;gap:8px">
        <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:200px;display:grid;gap:2px">
          <b><span style="color:var(--maroon)">${esc(p.po)}</span> · ${esc(fmtName(p.supplier || ''))}</b>
          <small class="muted">${dmy(p.date)}${p.value != null ? ' · ' + fmtMoney(p.value) : ''} · ${L('delL')} ${dmy(String(p.deletedAt || '').slice(0, 10))}${p.by ? ' · ' + esc(fmtName(p.by)) : ''}</small>
          ${p.why ? `<small class="muted">${esc(p.why)}</small>` : ''}</div>
          <button class="btn-main" data-restore="${esc(p.po)}">${L('restore')}</button></div>
        <div style="display:flex;gap:6px 22px;flex-wrap:wrap">${(p.lines || []).map((l) => `<span><small class="muted">${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(fmtName(l.item))}</small> <b>${fmtQty(l.qty, l.uom)}</b></span>`).join('')}</div></div>`).join('')
        : `<p>${L('none')}</p>`) : `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <small class="muted">${A('showing')} ${a.pos.length} ${A('of')} ${a.all ?? (a.total || a.pos.length)} ${L('arcd2')}</small>
        <span style="display:flex;gap:6px;align-items:center"><select id="oas" style="width:auto">${[['arc', L('sArc')], ['new', A('sNew') || 'Newest first'], ['old', A('sOld') || 'Oldest first'], ['value', A('sValue') || 'Highest value'], ['sup', 'Supplier A–Z'], ['po', 'PO No. A–Z']]
          .map(([k, t]) => `<option value="${k}"${so === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${d.can && d.can.super ? menu('arcnow', [{ label: L('arcNow'), attr: 'data-arcnow="1"' }, { label: L('roles'), attr: 'data-roles="1"' }, { label: L('sim'), attr: 'data-sim="1"' }, { label: L('chk'), attr: 'data-chk="1"' }]) : ''}</span></div>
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
      + (a.total > a.pos.length ? `<p class="label">+${a.total - a.pos.length} ${L('more')}</p>` : '') : `<p>${L('none')}</p>`));
  } else if (state.tab === 'wait') {
    const w = waiting(d);
    body = (w.requests.map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}<br><small>${esc(fmtName(r.by))}</small>
        <div class="langs" style="justify-content:flex-start;margin-top:6px"><button class="chip on" data-ap="${esc(r.id)}">${L('approve')}</button><button class="chip" data-rj="${esc(r.id)}">${L('reject')}</button></div></div>`).join('')
      + w.held.map((h) => `<div class="card"><b>${esc(h.l.po || '')}</b> · ${esc(h.l.design || '')} · ${esc(fmtName(h.l.colour || ''))} · <b>${esc(fmtName(h.l.item || ''))}</b><br>
        <b>${fmtQty(h.qty, h.l.uom || '')}</b> · <span style="color:#9a5b00">${esc(h.issue || '')}</span>${h.what ? ' · ' + esc(h.what) : ''}<br><small class="muted">${esc(fmtName(h.by))} · ${dm(h.date)}${h.grn ? ' · ' + esc(h.grn) : ''}</small>
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap;margin-top:6px"><button class="chip on" data-is="${esc(h.id)}" data-a="Accepted">${L('accept')}</button>
          <button class="chip" data-is="${esc(h.id)}" data-a="Returned">${L('ret')}</button><button class="chip" data-is="${esc(h.id)}" data-a="Cancelled">${L('cancelE')}</button></div></div>`).join(''))
      || `<p>${L('none')}</p>`;
  } else {
    const info = {}; (d.supplierInfo || []).forEach((s) => { info[String(s.name).toUpperCase()] = s; });
    const list = (d.suppliers || []).filter((s) => !q || s.name.toLowerCase().includes(q));
    body = list.length ? list.map((s) => { const i = info[String(s.name).toUpperCase()] || {};
      return `<div class="card"><b>${esc(fmtName(s.name))}</b> <span class="label">${s.code ? L('code') + ' ' + esc(s.code) : ''}${s.start ? ' · ' + L('start') + ' ' + esc(s.start) : ''}</span>
        ${i.contact || i.phone ? `<br><small>${esc([i.contact, i.phone].filter(Boolean).join(' · '))}</small>` : ''}${i.gstin ? `<br><small>GSTIN ${esc(i.gstin)}</small>` : ''}</div>`; }).join('') : `<p>${L('none')}</p>`;
  }
  const sa = d && d.can && d.can.super, mineBell = !sa && d && (d.mine || []).length;
  if (state.tab !== 'mine') state.fresh = null;
  root.innerHTML = `${topBar({ title: L('title'), me: myName(), live: !state.off, bell: sa ? 'data-bell="wait"' : mineBell ? 'data-bell="mine"' : '', n: sa ? waiting(d).n : mineBell ? unseen(d).length : 0 })
    .replace('<span class="rh-live">', askBtn() + '<span class="rh-live">')}
    <main style="padding:16px;max-width:${['home', 'all', 'pend'].includes(state.tab) ? 1180 : 860}px;margin:0 auto;display:grid;gap:var(--gap)">
      
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(state.ok)}</div>` : ''}
      ${state.tab === 'home' ? '' : (() => { const mk = d && d.can && d.can.create, rv = d && d.level !== 'Viewer';   // one main action: New PO for those who make POs, else Receive (Home has them as tiles)
        return `<div class="bar">${state.tab === 'arc' ? '' : `<input id="oq" style="flex:1 1 240px;width:auto" placeholder="${L('search')}" value="${esc(state.q)}">`}
          ${mk ? `<button id="on" class="btn-main">${L('newPo')}</button>` : ''}${rv ? `<button id="og" class="${mk ? '' : 'btn-main'}">${L('grnBtn')}</button>` : ''}</div>`; })()}
      ${navHtml(tabList(d).map(([k, name]) => ({ key: k, name: name.replace(/ \(\d+\)$/, ''), ic: NAV_IC[k] || 'list', n: k === 'wait' ? waiting(d).n : 0 })), state.tab)}
      ${state.tab === 'arc' ? `<input id="oq" placeholder="${L('arcHint')}" value="${esc(state.q)}">` : ''}
      ${body}</main>`;
  const qi = root.querySelector('#oq');
  if (qi && f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  if (qi) qi.oninput = () => { state.q = qi.value; if (state.tab === 'arc') { clearTimeout(arcT); arcT = setTimeout(arcLoad, 400); } else draw(); };
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.open = ''; draw(); if (state.tab === 'arc') arcLoad(); if (state.tab === 'roles') rolesLoad(); if (state.tab === 'dup') loadDups('Purchase Order', draw); if (state.tab === 'pend') loadBuy(showTest(PO_MODE), false, draw); });
  if (state.tab === 'dup') wireDups(root, draw);
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openEdit(root, state.d, b.dataset.edit, back, saved); });
  root.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openCancel(root, state.d, b.dataset.cancel, back, saved); });
  root.querySelectorAll('[data-line]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; const id = b.dataset.line, ln = (state.d.lines || []).find((x) => x.id === id) || {};
    openLine(root, state.d, id, back, () => load(true), (lid) => openCancel(root, state.d, lid, back, saved), !!closedOf(state.d, ln.po)); window.scrollTo(0, 0); });
  if (state.tab === 'pend' && d) wireBuy(root, PO_MODE === 'test', draw);
  root.querySelectorAll('.og,.oc,.ocm').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  root.querySelector('#oh').onclick = () => { stop(); onHome && onHome(); };
  wireMenus(root, draw);
  wireAsk(root);
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { state.tab = b.dataset.bell; state.open = ''; draw(); });
  root.querySelectorAll('[data-doc]').forEach((b) => b.onclick = () => { state.doc = b.dataset.doc; draw(); });
  // archived PO: its lines go to the view (and PDF) like the flagged archive lines
  const arcOpen = (po) => { const p = ((state.arc || {}).pos || []).find((x) => x.po === po); if (!p) return false;
    state.arcx = (state.arcx || []).filter((l) => l.po !== po).concat(p.lines.map((l) => ({ ...l, po: p.po, date: p.date, sup: p.supplier, by: p.by, arc: 1 }))); state.doc = po; return true; };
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
  const oas = root.querySelector('#oas'); if (oas) oas.onchange = () => { state.arcSort = oas.value; draw(); };
  root.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => { state.closing = b.dataset.close; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-reopen]').forEach((b) => b.onclick = async () => { if (await sure(L('sure'))) act('ruh_po_reopen', { p_po: b.dataset.reopen }); });
  root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { state.closing = b.dataset.del; state.del = true; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-arcnow]').forEach((b) => b.onclick = async () => { if (!(await sure(L('arcNow') + '?'))) return;
    const r = await act('ruh_po_archive_closed', { p_test: showTest(PO_MODE) }); if (r) { state.ok = fmtNum(r.count || 0) + ' ' + L('arcNowN'); arcLoad(); } });
  root.querySelectorAll('[data-restore]').forEach((b) => b.onclick = async () => { if (!(await sure(L('sure')))) return;
    const r = await act('ruh_po_restore', { p_po: b.dataset.restore }); if (r) { state.open = ''; arcLoad(); } });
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
    ${state.addTab ? `<div class="card" style="display:grid;gap:8px">${howTo(esc(A('tabHelp')))}<label class="label">${A('tabName')}</label>
      <input id="otn" maxlength="30" value="${esc(state.tabName)}"><div class="langs" style="justify-content:flex-start;gap:6px"><button class="btn-main big" id="ots">${A('saveTab')}</button><button class="big" id="otx">${A('cancel')}</button></div></div>` : ''}
    ${note ? howTo(esc(note)) : ''}`;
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
  try { const r = await rpc('ruh_po_flagged', { p_test: showTest(PO_MODE) }); state.arcx = (r && r.lines) || []; }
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
  const t = state.myTabs.find((x) => x.id === id); if (!t || !(await sure(t.name + ' – ' + A('rmTab')))) return;
  if (await saveTabs(state.myTabs.filter((x) => x.id !== id))) { state.ok = ''; setView('open'); } else draw();
}
/** All POs filter panel (live: Sort, Supplier, Status, Item, Colour, From, To, Clear, Export) — every list shows its counts */
function filtersHtml(d, f, q, today) {
  const ls = srcLines(d, state.arcx || [], viewBase()), on = ['sup', 'status', 'item', 'colour', 'from', 'to'].filter((k) => f[k]).length;
  const sel = (k, opts) => { const n = allCounts(ls, f, q, today, k);
    const list = opts || Object.keys(n).sort((a, b) => a.localeCompare(b));
    return `<span class="label">${A(k)}</span><select data-fl="${k}"><option value="">${A('all')}</option>${list.filter((x) => n[x] || f[k] === x)
      .map((x) => `<option value="${esc(x)}" ${f[k] === x ? 'selected' : ''}>${esc(k === 'status' ? stName(x) : fmtName(x))} (${n[x] || 0})</option>`).join('')}</select>`; };
  const head = `<div class="bar"><button class="chip ${on ? 'on' : ''}" id="ofl">${A('filters')}${on ? ' (' + on + ')' : ''} ${state.fOpen ? '▴' : '▾'}</button>
    <select data-fl="sort">${SORTS.map((s, i) => `<option value="${s}" ${f.sort === s ? 'selected' : ''}>${A('sorts')[i]}</option>`).join('')}</select>
    <button class="chip" id="ocsv">${A('csv')}</button></div>`;
  if (!state.fOpen) return head;
  return head + `<div class="frow"><label>${sel('sup')}</label><label>${sel('status', STATUSES)}</label><label>${sel('item')}</label><label>${sel('colour')}</label>
    <label><span class="label">${A('from')}</span><input type="date" data-fl="from" value="${esc(f.from)}"></label>
    <label><span class="label">${A('to')}</span><input type="date" data-fl="to" value="${esc(f.to)}"></label>
    <button class="clr" id="ofc">${A('clear')}</button></div>`;
}
/** a PO line's ⋯ menu: Cancel item (it opens the cancel screen, which asks to confirm) or "waiting for approval" */
function lineMenu(d, c, l) {
  if (!d.can || !d.can.cancel || c.closed || !(l.pend > 0)) return '';
  return menu('ln:' + l.id, [(d.waitCancel || []).includes(l.id) ? { html: `<span>${L('waitAp')}</span>` } : { label: L('cancelIt'), attr: `data-cancel="${esc(l.id)}"`, bad: true }]);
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
async function arcLoad() {
  const q = state.q.trim();
  const del = state.arcView === 'del';
  try { const r = del ? await rpc('ruh_po_deleted', { p_q: q, p_test: showTest(PO_MODE) }) : await rpc('ruh_po_archive', { p_q: q, p_limit: 40, p_test: showTest(PO_MODE) }); if (state.q.trim() !== q || state.tab !== 'arc' || del !== (state.arcView === 'del')) return;
    state.arc = r && r.ok ? r : { pos: [], total: 0 }; if (r && !r.ok) state.msg = r.msg || ''; }
  catch (e) { if (del && String(e && e.message) === 'server') state.arc = { pos: [], total: 0, all: 0 }, state.msg = L('notReady'); else state.msg = L('offline'); }
  draw();
}
/** Tabs: the same on phone and PC; when there are more than 4, the extra ones sit under "More ▾" (common point 28 Nov 14:40) */
export function tabList(d) {
  const t = [['home', L('home')], ['pend', L('buy')], ['all', L('all')]];
  if (d && d.can && d.can.super) t.push(['wait', L('wait') + (waiting(d).n ? ' (' + waiting(d).n + ')' : '')]);
  else if (d && (d.mine || []).length) t.push(['mine', L('mine') + ((d.mine || []).filter((r) => r.status === 'Pending').length ? ' (' + d.mine.filter((r) => r.status === 'Pending').length + ')' : '')]);
  if (d && d.vendors) t.push(['sup', L('sups')]);
  if (d && d.can && d.can.arc) t.push(['arc', L('arc')]);
  if (d && d.can && d.can.super) t.push(['dup', L('dups')]);
  return t;
}
const NAV_IC = { roles: 'users', home: 'home', pend: 'box', all: 'list', wait: 'check', mine: 'file', sup: 'users', arc: 'archive', dup: 'alert' };
/** a number on the Home cards opens the exact list behind it (tab:, st:<status>[|sort], view:<problem tab>, sup:<supplier>, act:) */
function homeGo(v) {
  const [k, rest] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
  if (k === 'act') return root.querySelector(rest === 'new' ? '#on' : '#hgrn') && (rest === 'new'
    ? (stop(), state.ok = '', openNewPO(root, state.d, () => openPO(root, onHome), () => load(true)))
    : (stop(), openGrn(root, state.d, () => openPO(root, onHome), () => load(true))));
  if (k === 'bt') { if (rest === 'all') { state.tab = 'all'; draw(); } else { BUY.only = BUY.only === rest ? '' : rest; draw(); } return; }   // Purchase → Pending numbers
  if (k === 'tab') { state.tab = rest; state.open = ''; draw(); if (rest === 'arc') arcLoad(); if (rest === 'pend') loadBuy(showTest(PO_MODE), false, draw); return; }
  state.tab = 'all'; state.q = ''; state.page = PAGE_STEP; state.open = '';
  if (k === 'view') { setView(rest); draw(); return; }
  state.view = 'open'; state.f = emptyFilter();
  if (k === 'st') { const [st, sort] = rest.split('|'); state.f.status = st; if (sort) state.f.sort = sort; }
  if (k === 'sup') { state.f.sup = rest; state.f.status = 'Overdue'; }
  state.fOpen = true; draw();
}
async function load(quiet) {
  try { const d = await rpc(showTest(PO_MODE) ? 'ruh_po_test_data' : 'ruh_po_data'); state.d = d; state.ver = d.ver; state.msg = ''; state.off = false; LS.set('ruh.po', JSON.stringify(d)); }
  catch (e) { state.off = true; state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline'); }
  if (!quiet) draw();     // quiet = the GRN screen is open: only the data is refreshed
  return state.d;
}
async function poll() {
  if (document.hidden) return;
  try { const v = await rpc('ruh_po_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
  if (state.tab === 'pend' && !state.doc && !state.closing) loadBuy(showTest(PO_MODE), false, draw);
}
function stop() { clearInterval(timer); timer = null; }
export function openPO(el, goHome) {
  rpc('ruh_po_photos').then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) setPhotos(x); }).catch(() => {});
  root = el; onHome = goHome;
  if (state.fOpen === undefined) state.fOpen = false;   // clean-screen rule 7: filters closed until opened
  rpc('ruh_po_mytabs').then((t) => { if (Array.isArray(t)) { state.myTabs = t; if (state.tab === 'all' && !state.doc) draw(); } }).catch(() => {});
  try { state.d = JSON.parse(LS.get('ruh.po') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  draw(); load();
  stop(); timer = setInterval(poll, 20000);
}
