// Sales (rulebook "Rulebook – Sales" + PRE-ORDER + COLLECTIONS; server build 30 Nov 2026 night, parallel run = TEST).
// Today (callbacks → retries / Try WhatsApp → due, mine first, A first; done today below) · Call opens the phone dialer and the app
// remembers the call; when the person comes back: one of 6 outcomes (+ chips / call-back day), talk time = time away − 15 s.
// Clients (add, look-alike + phone checks, card, report mistake, Super Admin edit / archive, give many to one person) · Follow-ups ·
// Corrections · Back in stock · Team (targets, numbers). Nothing is sent by the app: Call and WhatsApp only open the phone's own apps.
import { softly, softSet } from '../../shared/soft.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, dots, howTo, menu } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtTime } from '../../shared/format.js';
import { toast, sure } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';
import { viewRealOf } from '../../shared/config.js';
import { pmHero, pmAv, pmGrade, pmGradeBig, PW } from '../../shared/premium.js';
const viewReal = () => viewRealOf('sales');   // this side's own PRACTICE / LIVE switch (5 Dec)
import { useLook, head, row, empty, skel, filter, nums } from '../../shared/list_look.js';
import { navHtml } from '../../shared/dash.js';

const OUT = ['Talked', 'No answer', 'Busy', 'Switched off', 'Call later', 'Wrong number'];
const CHIPS = ['Wants photos', 'Wants rates', 'Check stock', 'Will order', 'Complaint', 'Visit planned', 'Not now'];
const DAYS = [['Tomorrow', 1], ['2 days', 2], ['1 week', 7], ['2 weeks', 14], ['1 month', 30]];
const FIX = ['Name', 'City', 'Phone 1', 'Phone 2', 'Phone 3', 'Contact Person', 'Agent', 'Other'];
const W = {
  en: { otherC: '+ Other call', sort: 'Sort', az: 'A–Z', za: 'Z–A', dueF: 'Due first', talkF: 'Last talk', gradeS: 'Grade', pinned: 'Pinned', showMore: 'Show more', lateD: 'days late', never: 'Never talked', ago: 'days ago', outC: 'Outgoing call', next: 'Next call', feed: 'Latest calls', hot: 'Hot leads', compl: 'Complaints', digest: 'Daily digest', needs: 'Needs', promised: 'Promised', coaching: 'Coaching', score: 'Score', convd: 'Order came', checks: 'Checks', act: 'Activity', rules: 'Call rules', ruleNote: 'Changed in the Google app for now', coming: 'Coming', todayG: 'Today', note2: 'Note', catalogue: 'Ruh – new designs: ', Hot: 'Hot', Warm: 'Warm', Cold: 'Cold', title: 'Sales', today: 'Today', clients: 'Clients', tasks: 'Follow-ups', team: 'Team', req: 'Corrections', call: 'Call', wa: 'WhatsApp', myMonth: 'My month', myTgt: 'My target', doneW: 'Done', onPace: 'On pace', pushTgt: 'Push on target', behindW: 'behind', r_slow: 'Behind', r_noorder: 'No order', r_dead: 'Quiet', r_returns: 'Returns', r_new: 'New',
    callback: 'Call back', retry: 'Try again', waTry: 'Try WhatsApp', due: 'Due', done: 'Done today', what: 'What happened?', said: 'What did they say?', when: 'Call back when?',
    Talked: 'Talked', 'No answer': 'No answer', Busy: 'Busy', 'Switched off': 'Switched off', 'Call later': 'Call later', 'Wrong number': 'Wrong number',
    'Wants photos': 'Wants photos', 'Wants rates': 'Wants rates', 'Check stock': 'Check stock', 'Will order': 'Will order', Complaint: 'Complaint', 'Visit planned': 'Visit planned', 'Not now': 'Not now',
    Tomorrow: 'Tomorrow', '2 days': '2 days', '1 week': '1 week', '2 weeks': '2 weeks', '1 month': '1 month',
    save: 'Save', cancel: 'Cancel', back: 'Back', search: 'Search', none: 'Nothing here', noPhone: 'No phone', test: 'TEST', more: 'more due', met: 'Target met', called: 'Clients called today', calls: 'Calls today', inc: 'Incoming call', min: 'min',
    contact: 'Contact', agent: 'Agent', type: 'Type', to: 'Given to', free: 'Free', every: 'Call every', days: 'days', callsH: 'Calls', bills: 'Bills', app: 'App orders',
    addFu: 'Add follow-up', fix: 'Report mistake', edit: 'Edit', archive: 'Archive', restore: 'Bring back', add: 'Add client', name: 'Name', city: 'City', phone1: 'Phone', phone2: 'Phone 2', phone3: 'Phone 3',
    accounts: 'Accounts name', grade: 'Grade', note: 'Note', auto: 'Auto', anyway: 'Save anyway', looks: 'Looks like', right: 'Right value', reason: 'Reason',
    inDays: 'In days', owner: 'For', mine: 'Mine', all: 'All', late: 'Late', ok: 'Done', give: 'Give to', select: 'Select', approve: 'Approve', reject: 'Reject', withdraw: 'Withdraw',
    Pending: 'Pending', Approved: 'Approved', Rejected: 'Rejected', Withdrawn: 'Withdrawn', 'Phone 1': 'Phone', 'Phone 2': 'Phone 2', 'Phone 3': 'Phone 3', 'Contact Person': 'Contact', Other: 'Other', Name: 'Name', City: 'City', Agent: 'Agent', Phone: 'Phone',
    'Send photos': 'Send photos', 'Send rates': 'Send rates', 'Follow up order': 'Follow up order', 'Solve complaint': 'Solve complaint', Visit: 'Visit', Payment: 'Payment', 'Call back': 'Call back',
    Retailer: 'Retailer', Wholesaler: 'Wholesaler', Boutique: 'Boutique', Online: 'Online', archived: 'Archived', sure: 'Archive this client?',
    o90: 'Over 90 days', s12: '12 months', hold: 'On hold', lastOrder: 'Last order', bought: 'bought before', share: 'Share on WhatsApp', sent: 'Sent', ordered: 'Ordered', rate: 'Rate', bis: 'Back in stock',
    book: 'Book pre-order', dsg: 'Design', col: 'Colour', siz: 'Size', pcs: 'Pcs', noOpen: 'No design open for pre-order', tg: 'Targets', perDay: 'Calls a day', month: 'Month target', sold: 'Sold this month', set: 'Set', tried: 'Tried', talked: 'Talked', real: 'Real talks', connect: 'Connect',
    p_today: 'Today', p_week: '7 days', p_month: 'This month', avg: 'Avg talk', conv: 'Orders after talk', lateA: 'A clients late', given: 'Clients', h1: 'Tap Call. After the call, tap what happened.', moreT: 'More', flt: 'Filter',
    cat: 'Designs', catIn: 'In stock', catProd: 'In production', catOut: 'Out of stock', byPlace: 'By place', states: 'States', cities: 'Cities', noCat: 'No design found', catSearch: 'Search design number' },
  hi: { otherC: '+ दूसरी कॉल', sort: 'क्रम', az: 'A–Z', za: 'Z–A', dueF: 'पहले बाकी', talkF: 'आख़िरी बात', gradeS: 'ग्रेड', pinned: 'पिन किए', showMore: 'और दिखाएँ', lateD: 'दिन देर', never: 'कभी बात नहीं', ago: 'दिन पहले', outC: 'की हुई कॉल', next: 'अगली कॉल', feed: 'हाल की कॉल', hot: 'पक्के ग्राहक', compl: 'शिकायतें', digest: 'रोज़ की रिपोर्ट', needs: 'ज़रूरत', promised: 'वादा', coaching: 'सुधार', score: 'स्कोर', convd: 'ऑर्डर आया', checks: 'जाँच', act: 'गतिविधि', rules: 'कॉल नियम', ruleNote: 'अभी Google ऐप में बदलें', coming: 'आगे', todayG: 'आज', note2: 'नोट', catalogue: 'Ruh – नए डिज़ाइन: ', Hot: 'पक्का', Warm: 'शायद', Cold: 'ठंडा', title: 'सेल्स', today: 'आज', clients: 'क्लाइंट', tasks: 'फ़ॉलो-अप', team: 'टीम', req: 'सुधार', call: 'कॉल', wa: 'व्हाट्सऐप', myMonth: 'मेरा महीना', myTgt: 'मेरा टारगेट', doneW: 'हुआ', onPace: 'इस रफ़्तार से', pushTgt: 'टारगेट पर ज़ोर दें', behindW: 'पीछे', r_slow: 'पीछे', r_noorder: 'ऑर्डर नहीं', r_dead: 'चुप', r_returns: 'वापसी', r_new: 'नया',
    callback: 'वापस कॉल', retry: 'फिर कोशिश', waTry: 'व्हाट्सऐप करें', due: 'बाकी', done: 'आज हो गए', what: 'क्या हुआ?', said: 'उन्होंने क्या कहा?', when: 'कब कॉल करें?',
    Talked: 'बात हुई', 'No answer': 'नहीं उठाया', Busy: 'बिज़ी', 'Switched off': 'बंद', 'Call later': 'बाद में', 'Wrong number': 'गलत नंबर',
    'Wants photos': 'फोटो चाहिए', 'Wants rates': 'रेट चाहिए', 'Check stock': 'स्टॉक देखें', 'Will order': 'ऑर्डर देगा', Complaint: 'शिकायत', 'Visit planned': 'मिलने जाना', 'Not now': 'अभी नहीं',
    Tomorrow: 'कल', '2 days': '2 दिन', '1 week': '1 हफ़्ता', '2 weeks': '2 हफ़्ते', '1 month': '1 महीना',
    save: 'सेव', cancel: 'रद्द', back: 'वापस', search: 'खोजें', none: 'कुछ नहीं', noPhone: 'फ़ोन नहीं', test: 'TEST', more: 'और बाकी', met: 'लक्ष्य पूरा', called: 'आज कॉल किए क्लाइंट', calls: 'आज की कॉल', inc: 'आई कॉल', min: 'मिनट',
    contact: 'संपर्क', agent: 'एजेंट', type: 'किस्म', to: 'किसको दिया', free: 'खाली', every: 'हर', days: 'दिन', callsH: 'कॉल', bills: 'बिल', app: 'ऐप ऑर्डर',
    addFu: 'फ़ॉलो-अप जोड़ें', fix: 'गलती बताएँ', edit: 'बदलें', archive: 'आर्काइव', restore: 'वापस लाएँ', add: 'क्लाइंट जोड़ें', name: 'नाम', city: 'शहर', phone1: 'फ़ोन', phone2: 'फ़ोन 2', phone3: 'फ़ोन 3',
    accounts: 'खाते का नाम', grade: 'ग्रेड', note: 'नोट', auto: 'अपने आप', anyway: 'फिर भी सेव', looks: 'जैसा है', right: 'सही जानकारी', reason: 'कारण',
    inDays: 'कितने दिन में', owner: 'किसके लिए', mine: 'मेरे', all: 'सब', late: 'देर', ok: 'हो गया', give: 'दें', select: 'चुनें', approve: 'हाँ', reject: 'ना', withdraw: 'वापस लें',
    Pending: 'बाकी', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर', Withdrawn: 'वापस लिया', 'Phone 1': 'फ़ोन', 'Phone 2': 'फ़ोन 2', 'Phone 3': 'फ़ोन 3', 'Contact Person': 'संपर्क', Other: 'और', Name: 'नाम', City: 'शहर', Agent: 'एजेंट', Phone: 'फ़ोन',
    'Send photos': 'फोटो भेजें', 'Send rates': 'रेट भेजें', 'Follow up order': 'ऑर्डर पूछें', 'Solve complaint': 'शिकायत सुलझाएँ', Visit: 'मिलने जाएँ', Payment: 'पेमेंट', 'Call back': 'वापस कॉल',
    Retailer: 'रिटेलर', Wholesaler: 'होलसेलर', Boutique: 'बुटीक', Online: 'ऑनलाइन', archived: 'आर्काइव', sure: 'क्लाइंट आर्काइव करें?',
    o90: '90 दिन से ऊपर', s12: '12 महीने', hold: 'रुका है', lastOrder: 'आख़िरी ऑर्डर', bought: 'पहले खरीदा', share: 'व्हाट्सऐप पर भेजें', sent: 'भेजा', ordered: 'ऑर्डर आया', rate: 'रेट', bis: 'फिर स्टॉक में',
    book: 'प्री-ऑर्डर बुक करें', dsg: 'डिज़ाइन', col: 'रंग', siz: 'साइज़', pcs: 'पीस', noOpen: 'अभी कोई डिज़ाइन प्री-ऑर्डर के लिए नहीं', tg: 'लक्ष्य', perDay: 'रोज़ कॉल', month: 'महीने का लक्ष्य', sold: 'इस महीने बिका', set: 'बदलें', tried: 'कोशिश', talked: 'बात', real: 'असली बात', connect: 'जुड़े',
    p_today: 'आज', p_week: '7 दिन', p_month: 'इस महीने', avg: 'औसत बात', conv: 'बात के बाद ऑर्डर', lateA: 'A क्लाइंट देर से', given: 'क्लाइंट', h1: 'कॉल दबाएँ। कॉल के बाद बताएँ क्या हुआ।', moreT: 'और', flt: 'फ़िल्टर',
    cat: 'डिज़ाइन', catIn: 'स्टॉक में', catProd: 'बन रहा है', catOut: 'स्टॉक नहीं', byPlace: 'जगह से', states: 'राज्य', cities: 'शहर', noCat: 'डिज़ाइन नहीं मिला', catSearch: 'डिज़ाइन नंबर खोजें' },
  bn: { otherC: '+ অন্য কল', sort: 'ক্রম', az: 'A–Z', za: 'Z–A', dueF: 'আগে বাকি', talkF: 'শেষ কথা', gradeS: 'গ্রেড', pinned: 'পিন করা', showMore: 'আরও দেখান', lateD: 'দিন দেরি', never: 'কখনও কথা হয়নি', ago: 'দিন আগে', outC: 'করা কল', next: 'পরের কল', feed: 'সাম্প্রতিক কল', hot: 'গরম খদ্দের', compl: 'অভিযোগ', digest: 'রোজকার রিপোর্ট', needs: 'প্রয়োজন', promised: 'কথা দেওয়া', coaching: 'উন্নতি', score: 'স্কোর', convd: 'অর্ডার এসেছে', checks: 'চেক', act: 'কার্যকলাপ', rules: 'কলের নিয়ম', ruleNote: 'এখন Google অ্যাপে বদলান', coming: 'আসছে', todayG: 'আজ', note2: 'নোট', catalogue: 'Ruh – নতুন ডিজাইন: ', Hot: 'গরম', Warm: 'হয়তো', Cold: 'ঠান্ডা', title: 'সেলস', today: 'আজ', clients: 'ক্লায়েন্ট', tasks: 'ফলো-আপ', team: 'টিম', req: 'সংশোধন', call: 'কল', wa: 'হোয়াটসঅ্যাপ', myMonth: 'আমার মাস', myTgt: 'আমার টার্গেট', doneW: 'হয়েছে', onPace: 'এই গতিতে', pushTgt: 'টার্গেটে জোর দিন', behindW: 'পিছিয়ে', r_slow: 'পিছিয়ে', r_noorder: 'অর্ডার নেই', r_dead: 'চুপ', r_returns: 'ফেরত', r_new: 'নতুন',
    callback: 'আবার কল', retry: 'আবার চেষ্টা', waTry: 'হোয়াটসঅ্যাপ করুন', due: 'বাকি', done: 'আজ হয়ে গেছে', what: 'কী হল?', said: 'ওঁরা কী বললেন?', when: 'কবে কল করবেন?',
    Talked: 'কথা হয়েছে', 'No answer': 'ধরেনি', Busy: 'ব্যস্ত', 'Switched off': 'বন্ধ', 'Call later': 'পরে', 'Wrong number': 'ভুল নম্বর',
    'Wants photos': 'ছবি চায়', 'Wants rates': 'রেট চায়', 'Check stock': 'স্টক দেখুন', 'Will order': 'অর্ডার দেবে', Complaint: 'অভিযোগ', 'Visit planned': 'দেখা করতে যাবে', 'Not now': 'এখন নয়',
    Tomorrow: 'কাল', '2 days': '২ দিন', '1 week': '১ সপ্তাহ', '2 weeks': '২ সপ্তাহ', '1 month': '১ মাস',
    save: 'সেভ', cancel: 'বাতিল', back: 'ফিরে যান', search: 'খুঁজুন', none: 'কিছু নেই', noPhone: 'ফোন নেই', test: 'TEST', more: 'আরও বাকি', met: 'লক্ষ্য পূরণ', called: 'আজ কল করা ক্লায়েন্ট', calls: 'আজকের কল', inc: 'আসা কল', min: 'মিনিট',
    contact: 'যোগাযোগ', agent: 'এজেন্ট', type: 'ধরন', to: 'কাকে দেওয়া', free: 'খালি', every: 'প্রতি', days: 'দিন', callsH: 'কল', bills: 'বিল', app: 'অ্যাপ অর্ডার',
    addFu: 'ফলো-আপ যোগ', fix: 'ভুল জানান', edit: 'বদলান', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন', add: 'ক্লায়েন্ট যোগ', name: 'নাম', city: 'শহর', phone1: 'ফোন', phone2: 'ফোন ২', phone3: 'ফোন ৩',
    accounts: 'হিসাবের নাম', grade: 'গ্রেড', note: 'নোট', auto: 'নিজে থেকে', anyway: 'তবুও সেভ', looks: 'এর মতো', right: 'সঠিক তথ্য', reason: 'কারণ',
    inDays: 'কত দিনে', owner: 'কার জন্য', mine: 'আমার', all: 'সব', late: 'দেরি', ok: 'হয়ে গেছে', give: 'দিন', select: 'বাছুন', approve: 'হ্যাঁ', reject: 'না', withdraw: 'ফেরত নিন',
    Pending: 'বাকি', Approved: 'মঞ্জুর', Rejected: 'নামঞ্জুর', Withdrawn: 'ফেরত', 'Phone 1': 'ফোন', 'Phone 2': 'ফোন ২', 'Phone 3': 'ফোন ৩', 'Contact Person': 'যোগাযোগ', Other: 'অন্য', Name: 'নাম', City: 'শহর', Agent: 'এজেন্ট', Phone: 'ফোন',
    'Send photos': 'ছবি পাঠান', 'Send rates': 'রেট পাঠান', 'Follow up order': 'অর্ডারের খোঁজ', 'Solve complaint': 'অভিযোগ মেটান', Visit: 'দেখা করুন', Payment: 'পেমেন্ট', 'Call back': 'আবার কল',
    Retailer: 'রিটেলার', Wholesaler: 'হোলসেলার', Boutique: 'বুটিক', Online: 'অনলাইন', archived: 'আর্কাইভ', sure: 'ক্লায়েন্ট আর্কাইভ করবেন?',
    o90: '৯০ দিনের বেশি', s12: '১২ মাস', hold: 'আটকে', lastOrder: 'শেষ অর্ডার', bought: 'আগে কিনেছে', share: 'হোয়াটসঅ্যাপে পাঠান', sent: 'পাঠানো', ordered: 'অর্ডার এসেছে', rate: 'রেট', bis: 'আবার স্টকে',
    book: 'প্রি-অর্ডার বুক করুন', dsg: 'ডিজাইন', col: 'রং', siz: 'সাইজ', pcs: 'পিস', noOpen: 'এখন কোনো ডিজাইন প্রি-অর্ডারের জন্য নেই', tg: 'লক্ষ্য', perDay: 'দিনে কল', month: 'মাসের লক্ষ্য', sold: 'এই মাসে বিক্রি', set: 'বদলান', tried: 'চেষ্টা', talked: 'কথা', real: 'আসল কথা', connect: 'সংযোগ',
    p_today: 'আজ', p_week: '৭ দিন', p_month: 'এই মাসে', avg: 'গড় কথা', conv: 'কথার পরে অর্ডার', lateA: 'A ক্লায়েন্ট দেরি', given: 'ক্লায়েন্ট', h1: 'কল চাপুন। কলের পরে কী হল চাপুন।', moreT: 'আরও', flt: 'ফিল্টার',
    cat: 'ডিজাইন', catIn: 'স্টকে আছে', catProd: 'তৈরি হচ্ছে', catOut: 'স্টকে নেই', byPlace: 'জায়গা অনুযায়ী', states: 'রাজ্য', cities: 'শহর', noCat: 'ডিজাইন পাওয়া যায়নি', catSearch: 'ডিজাইন নম্বর খুঁজুন' },
};
const L = pick(W);
const M = (v) => fmtMoney(v, { short: true });
const tel = (p) => (p ? `tel:+91${p}` : '');
const waLink = (p, text) => `https://wa.me/91${p}?text=${encodeURIComponent(text)}`;
const hello = (n) => `Namaste ${fmtName(n || '')}, Ruh (Shree Balaji) here.`;
const msgOf = (r) => (r && (r['msg_' + lang()] || r.msg)) || 'Error';
const opt = (v, label, cur) => `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(label)}</option>`;
const box = (id, label, v = '', type = 'text', extra = '') => `<label>${esc(label)}<input id="${id}" type="${type}" value="${esc(v ?? '')}"${extra}></label>`;
const LB = 'text-decoration:none;display:inline-flex;align-items:center;justify-content:center';   // link buttons: label in the middle
const G = { A: 0, B: 1, New: 2, C: 3, Dormant: 4 };
const STATES = { '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra & Nagar Haveli', '27': 'Maharashtra', '28': 'Andhra Pradesh', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman & Nicobar', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh' };
const stN = (c) => STATES[c] || (c ? c : '—');
const ago = (iso) => (iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 864e5)) : null);
const istDay = (v) => { const t = new Date(v); return isNaN(t) ? String(v || '').slice(0, 10) : new Date(t.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10); };   // dates in India time
const plusDays = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);

export function openSales(root, goHome, me, how = {}) {
  const host = how.host || null;   // set when Sales and the Customer App run as one app (one.js)
  const R = () => viewReal(), K = (k) => k + (R() ? '.real' : '');   // Real only view: no TEST rows anywhere; own saved copy per view
  const S = { d: LS.json(K('ruh.sales')), clients: LS.json(K('ruh.sales.clients')), tab: 'today', q: '', open: '', card: null, team: null, tg: null, setU: '',
    call: LS.json('ruh.sales.calling'), x: LS.json(K('ruh.sales.x')), cf: 'ALL', sort: LS.get('ruh.sales.sort') || 'az', lim: 60, feed: null, cfeed: null, acts: null, rq: 'Pending', showMore: false, incDir: 'In', out: '', chips: [], cb: '', showDone: false, inc: false, form: null, sel: null, who: '', tasks: null, reqs: null, nudges: null, range: 'today',
    cat: null, catq: '', pst: null, pcity: null };
  if (S.call && Date.now() - S.call.at > 3 * 3600e3) { S.call = null; LS.put('ruh.sales.calling', null); }
  const D = () => S.d || { me: {}, list: [], tasks: [], done: [], people: [], types: [], task_types: [] };
  const allC = () => [...(D().list || []), ...(D().done || []), ...(S.clients || [])];
  const nameOf = (id) => (allC().find((c) => c.id === id) || {}).n || id;
  const startCall = (id, phone, wa) => { S.call = { id, phone, at: Date.now(), dir: S.inc ? S.incDir : 'Out', wa: !!wa }; S.out = ''; S.chips = []; S.cb = ''; S.inc = false; LS.put('ruh.sales.calling', S.call); };
  const why = (x) => (x.why === 'callback' ? statusChip(L('callback'), 'amber') : x.why === 'retry' ? statusChip(`${L('retry')} ${x.tries}/${D().max_tries || 3}`, 'amber')
    : x.why === 'wa' ? statusChip(L('waTry'), 'red') : '');
  // look (Ruh Look Spec 1 Dec, L7): row calls are soft buttons; only one maroon main button per screen
  const callBtn = (id, p, main = true) => (p ? `<a class="${main === 'main' ? 'btn btn-main' : main ? 'sl-soft' : 'btn'}" style="${LB}" href="${esc(tel(p))}" data-dial="${esc(id)}|${esc(p)}">${esc(main ? L('call') : p)}</a>` : statusChip(L('noPhone'), 'red'));
  const waBtn = (id, p, n, main) => (p ? `<a class="${main ? 'sl-soft' : 'btn'}" style="${LB}" target="_blank" rel="noopener" href="${esc(waLink(p, hello(n)))}" data-wa="${esc(id)}|${esc(p)}">${esc(L('wa'))}</a>` : '');
  const none = (btn) => empty(L('none'), btn);
  const back = (attr = 'data-back') => ({ back: attr, backText: L('back') });

  // ---------- call outcome (after the dialer) ----------
  const callHtml = () => {
    const c = S.call, mins = Math.floor((Date.now() - c.at) / 60000);
    const body = S.out === 'Talked' ? `<b>${esc(L('said'))}</b><div class="sl-chips">${CHIPS.map((x) => `<button class="chip${S.chips.includes(x) ? ' on' : ''}" data-chip="${esc(x)}">${esc(L(x))}</button>`).join('')}</div>`
      : S.out === 'Call later' ? `<b>${esc(L('when'))}</b><div class="sl-chips">${DAYS.map(([k, n]) => `<button class="chip${S.cb === plusDays(n) ? ' on' : ''}" data-cbd="${esc(plusDays(n))}">${esc(L(k))}</button>`).join('')}</div>
        <input id="cb" type="date" min="${esc(plusDays(1))}" value="${esc(S.cb)}" style="max-width:240px">`
      : `<b>${esc(L('what'))}</b><div class="sl-pick">${OUT.map((o) => `<button data-out="${esc(o)}">${esc(L(o))}</button>`).join('')}</div>`;
    return head({ ...(S.out ? back('data-oback') : { back: 'data-ccancel', backText: L('cancel') }), title: esc(fmtName(nameOf(c.id))),
      main: S.out ? `<button class="btn-main sl-main" data-lsave${S.out === 'Call later' && !S.cb ? ' disabled' : ''}>${esc(L('save'))}</button>` : '' })
      + `<section class="sl-card"><div class="sl-sub">${esc(dots(c.phone, fmtTime(new Date(c.at)), `${mins} ${L('min')}`, c.dir === 'In' ? L('inc') : ''))}${S.out ? ' · ' + esc(L(S.out)) : ''}</div>${body}</section>`;
  };
  // ---------- Clients (rows are also the pick list for an incoming call) ----------
  const pins = () => (S.x && S.x.pins) || [];
  const talkTxt = (iso) => { const n = ago(iso); return n == null ? L('never') : n < 1 ? L('today') : `${n} ${L('ago')}`; };
  const clientRows = (main) => { const q = S.q.trim().toLowerCase(), me0 = String(D().me.u || '').toLowerCase();
    if (!S.clients) return skel(4);
    let list = main ? S.clients : S.cf === 'ARCH' ? (S.x && S.x.archived) || [] : S.clients.filter((c) => S.cf === 'ALL' || (S.cf === 'MINE' ? String(c.to || '').toLowerCase() === me0
      : S.cf === 'FREE' ? !c.to : S.cf === 'PIN' ? pins().includes(c.id) : c.grade === S.cf));
    list = list.filter((c) => !q || `${c.n} ${c.city || ''} ${c.phone || ''} ${c.agent || ''} ${c.id} ${c.to || ''}`.toLowerCase().includes(q));
    if (!main) { const by = { za: (a, b) => String(b.n).localeCompare(a.n), due: (a, b) => String(a.due || '9').localeCompare(String(b.due || '9')),
        talk: (a, b) => String(b.last_talk || '').localeCompare(String(a.last_talk || '')), grade: (a, b) => (G[a.grade] ?? 5) - (G[b.grade] ?? 5) || String(a.n).localeCompare(b.n) }[S.sort] || ((a, b) => String(a.n).localeCompare(b.n));
      list = [...list].sort((a, b) => (pins().includes(b.id) - pins().includes(a.id)) || by(a, b)); }
    const shown = list.slice(0, main ? 60 : S.lim), on = (id) => pins().includes(id);
    const rows = shown.map((c) => row({
      lead: (S.sel ? `<input type="checkbox" class="sl-ck" data-pick="${esc(c.id)}"${S.sel.has(c.id) ? ' checked' : ''}>` : '') + (host ? pmAv(fmtName(c.n), c.grade) : ''),
      amt: host && !main && (c.o90 || c.s12) ? (c.o90 ? `<span class="bad">${M(c.o90)}<small class="bad">${esc(L('o90'))}</small></span>` : `${M(c.s12)}<small>${esc(PW('y12'))}</small>`) : '',
      open: S.sel || main ? '' : `data-open="${esc(c.id)}"`, name: esc(fmtName(c.n)),
      chip: (host && !main ? pmGrade(c.grade) : '') + (c.hold ? statusChip(L('hold'), 'amber') : c.test ? statusChip(L('test'), 'amber') : '') + (main || S.sel ? '' : `<span class="st"><button class="sl-pin${on(c.id) ? ' on' : ''}" data-pin="${esc(c.id)}" aria-label="${esc(L('pinned'))}" style="flex:none;border:0;background:none;font-size:20px;line-height:1;padding:6px;color:${on(c.id) ? '#B08D57' : '#B8AFA6'}">${on(c.id) ? '★' : '☆'}</button></span>`), act: main ? main(c) : !S.sel && D().me.calls && c.phone && S.cf !== 'ARCH' ? callBtn(c.id, c.phone) : '',
      sub: dots(c.grade && !(host && !main) ? esc(c.grade) : '', esc(fmtName(c.city || '')), c.agent ? `${esc(L('agent'))} ${esc(fmtName(c.agent))}` : '', c.to ? esc(fmtName(c.to)) : '', c.s12 && !(host && !main) ? M(c.s12) : '',
        c.o90 && !(host && !main) ? `<span class="bad">${esc(L('o90'))} ${M(c.o90)}</span>` : '', main || S.cf === 'ARCH' ? '' : esc(talkTxt(c.last_talk))) }));
    return rows.length ? `${main ? '' : `<div class="sl-sub" style="margin:4px 2px">${fmtNum(list.length)} / ${fmtNum((S.clients || []).length)}</div>`}<div class="sl-list">${rows.join('')}</div>`
      + (!main && list.length > shown.length ? `<div class="sl-acts" style="justify-content:center"><button class="sl-soft" data-lim>${esc(L('showMore'))} · ${fmtNum(list.length - shown.length)}</button></div>` : '') : none(); };
  const search = () => `<input id="sq" class="sl-search" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">`;
  // ---------- Today ----------
  // target brain on the salesman's home (from ruh_sell_today): my target, done, pace, who to push on target
  const SELLR = { slow: 'amber', noorder: 'amber', dead: 'grey', returns: 'red', new: 'blue' };
  const dotFor = (t) => `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:middle;background:${t === 'g' ? '#2E7D32' : t === 'a' ? '#C8921E' : '#A3302B'}"></span>`;
  const sellCard = () => {
    const s = S.sell; if (!s || !s.ok || !s.n) return '';
    const my = s.my || 0, done = s.done || 0, proj = s.proj || 0;
    const pp = my > 0 ? Math.round(proj / my * 100) : null, tone = pp == null ? '' : pp >= 100 ? 'g' : pp >= 80 ? 'a' : 'r';
    const push = (s.to_call || []).slice(0, 6);
    return `<section class="sl-card"><h3><span>${esc(L('myMonth'))} · ${esc(s.month_name || '')}</span></h3>
      <div class="stats"><div class="stat"><span>${esc(L('myTgt'))}</span><b>${M(my)}</b></div>
        <div class="stat"><span>${esc(L('doneW'))}</span><b>${M(done)}</b></div>
        <div class="stat"><span>${esc(L('onPace'))}</span><b>${dotFor(tone)}${M(proj)}${pp != null ? ` <small>${fmtNum(pp)}%</small>` : ''}</b></div></div>
      ${push.length ? `<div class="sl-sec" style="margin-top:6px"><b style="color:var(--ink)">${esc(L('pushTgt'))}</b></div>`
        + push.map((c) => { const gap = (c.done || 0) - (c.mtgt != null ? c.mtgt : c.sys);
          return `<div class="sl-li"><span>${esc(fmtName(c.p || ''))}<br><small>${esc(dots(fmtName(c.city || ''), c.agent ? fmtName(c.agent) : '', `${M(Math.abs(gap))} ${L('behindW')}`))}</small></span>${c.reason && SELLR[c.reason] ? statusChip(L('r_' + c.reason), SELLR[c.reason]) : ''}</div>`; }).join('') : ''}
    </section>`;
  };
  const todayHtml = () => {
    if (S.inc) return head({ ...back(), title: esc(L(S.incDir === 'In' ? 'inc' : 'outC')), extra: `<span class="sl-seg">${['In', 'Out'].map((k) => `<button class="${S.incDir === k ? 'on' : ''}" data-idir="${k}">${esc(L(k === 'In' ? 'inc' : 'outC'))}</button>`).join('')}</span>` })
      + search() + clientRows((c) => `<button class="sl-soft" data-incpick="${esc(c.id)}">${esc(L('call'))}</button>`)
      + (D().me.calls ? `<div class="sl-acts" style="justify-content:center"><button class="sl-soft" data-cform>${esc(L('add'))}</button></div>` : '');
    const d = D(), done = d.done || [], list = d.list || [], today = d.today || plusDays(0), me0 = String(d.me.u || '').toLowerCase();
    const byId = new Map((S.clients || []).map((c) => [c.id, c])), seen = new Set([...list, ...done].map((x) => x.id));
    const lateC = (x) => (x.why === 'due' && x.due && x.due < today ? statusChip(`${fmtNum(Math.round((Date.parse(today) - Date.parse(x.due)) / 864e5))} ${L('lateD')}`, 'red') : '');
    const more = d.me.calls ? (S.clients || []).filter((c) => c.due && c.due <= today && !seen.has(c.id) && (!c.to || String(c.to).toLowerCase() === me0))
      .sort((a, b) => (String(b.to || '').toLowerCase() === me0) - (String(a.to || '').toLowerCase() === me0) || (G[a.grade] ?? 5) - (G[b.grade] ?? 5) || String(a.due).localeCompare(String(b.due))) : [];
    const ck = (S.x && S.x.checks) || [];
    const oc = host ? host.counts() : {}, fu = (d.tasks || []).filter((t) => t.late).length;
    const wl = host ? [[oc.approve, 'toApprove', 'orders'], [oc.choose, 'toChoose', 'orders'], [oc.pre, 'preCome', 'orders'], [fu, 'fuDue', 'tasks']].filter((x) => x[0] > 0) : [];
    return head({ title: esc(L('today')), note: esc(fmtDate(d.today || plusDays(0))), extra: d.me.calls ? `<button class="sl-soft" data-inc>${esc(L('otherC'))}</button>` : '' })
      + sellCard()
      + (wl.length ? `<section class="sl-card" data-onewait><h3><span>${esc(host.w('waiting'))}</span></h3>${wl.map(([n, k, to]) => `<div class="sl-li"><span><button class="sl-link" data-onego="${to}">${esc(host.w(k))}</button></span><span class="n">${fmtNum(n)}</span></div>`).join('')}</section>` : '')
      + (ck.length ? `<details class="card sl-card"><summary class="sl-sec" style="margin:0;cursor:pointer"><span><b style="color:var(--ink)">${esc(L('checks'))}</b></span>${statusChip(fmtNum(ck.length), 'red')}</summary>${ck.map((c) => `<div class="sl-li"><span>${esc(c.check)}<br><small>${esc(c.details || '')}</small></span><span class="n">${fmtNum(c.count)}</span></div>`).join('')}</details>` : '')
      + `<div class="stats"><div class="stat"><span>${esc(L('calls'))}</span><b>${fmtNum(d.calls_today || 0)} <small>/ ${fmtNum(d.target || 10)}</small></b>${(d.calls_today || 0) >= (d.target || 10) ? `<i>${statusChip(L('met'), 'green')}</i>` : ''}</div>
        <div class="stat"><span>${esc(L('due'))}</span><b>${fmtNum(list.length)}</b></div></div>`
      + (list.length ? `<div class="sl-list">${list.map((x) => row({ name: esc(fmtName(x.n)), chip: why(x) || lateC(x),
        act: x.why === 'wa' ? (waBtn(x.id, x.phone, x.n, true) || callBtn(x.id, x.phone)) : callBtn(x.id, x.phone),
        menu: menu('t' + x.id, [x.why === 'wa' && x.phone ? { html: callBtn(x.id, x.phone, false) } : null, x.phone2 ? { html: callBtn(x.id, x.phone2, false) } : null,
          x.phone3 ? { html: callBtn(x.id, x.phone3, false) } : null, x.why !== 'wa' && x.phone ? { html: waBtn(x.id, x.phone, x.n) } : null]),
        sub: dots(x.grade ? esc(x.grade) : '', esc(fmtName(x.city || '')), x.agent ? `${esc(L('agent'))} ${esc(fmtName(x.agent))}` : '', x.s12 ? M(x.s12) : '', x.last_order ? `${esc(L('lastOrder'))} ${esc(fmtDate(x.last_order))}` : '', esc(talkTxt((byId.get(x.id) || {}).last_talk))) })).join('')}</div>` : none())
      + (more.length ? (S.showMore ? `<div class="sl-list">${more.slice(0, 300).map((c) => row({ name: esc(fmtName(c.n)), chip: lateC({ why: 'due', due: c.due }), act: callBtn(c.id, c.phone),
          sub: dots(c.grade ? esc(c.grade) : '', esc(fmtName(c.city || '')), esc(talkTxt(c.last_talk))) })).join('')}</div>`
        : `<div class="sl-acts" style="justify-content:center"><button class="sl-soft" data-smore>${esc(L('showMore'))} · ${fmtNum(more.length)}</button></div>`) : '')
      + (done.length ? `<div class="sl-sec"><span>${esc(L('done'))} · ${fmtNum(done.length)}</span><button data-showdone>${S.showDone ? '▴' : '▾'}</button></div>
        ${S.showDone ? `<div class="sl-list">${done.map((x) => row({ name: esc(fmtName(x.n)), sub: dots(x.grade ? esc(x.grade) : '', esc(fmtName(x.city || ''))), menu: menu('d' + x.id, [x.phone ? { html: callBtn(x.id, x.phone, false) } : null]) })).join('')}</div>` : ''}` : '')
      + howTo(esc(L('h1')));
  };
  // one call with the AI notes Google writes (needs, promises, complaint, order chance, score); also used on Team → Latest calls
  const callLi = (x, who) => `<div class="sl-li"><span>${who ? `<button class="sl-link" data-open="${esc(x.client_id || '')}">${esc(fmtName(x.client || ''))}</button> · ` : ''}${esc(L(x.outcome) || x.outcome)}${(x.chips || []).length ? ` · ${esc((x.chips || []).map((h) => L(h)).join(', '))}` : ''}
      ${x.chance && x.chance !== 'None' ? statusChip(L(x.chance) || x.chance, x.chance === 'Hot' ? 'red' : 'amber') : ''}${x.converted === 'Yes' ? statusChip(L('convd'), 'green') : ''}${x.summary ? `<br><small>${esc(x.summary)}</small>` : ''}
      ${x.needs ? `<br><small><b>${esc(L('needs'))}:</b> ${esc(x.needs)}</small>` : ''}${x.promises ? `<br><small><b>${esc(L('promised'))}:</b> ${esc(x.promises)}</small>` : ''}${x.complaint ? `<br><small class="bad"><b>${esc(L('compl'))}:</b> ${esc(x.complaint)}</small>` : ''}
      <br><small>${esc(dots(x.by, x.sec ? `${Math.round(x.sec / 60)} ${L('min')}` : '', x.score ? `${L('score')} ${x.score}/10` : ''))}</small></span>${x.test ? statusChip(L('test'), 'amber') : ''}<span class="n">${esc(fmtDate(istDay(x.at)))}</span></div>`;
  const cardHtml = () => {
    const r0 = (S.clients || []).find((x) => x.id === S.open) || {}, k = S.card && S.card.ok !== false ? S.card : null, A = (x) => x || [];
    const c = { ...r0, ...((k && k.client) || {}) }, ph = c.phones || [r0.phone].filter(Boolean);
    const sec = (h, rows, n) => (host && !rows ? `<section class="pm-none"><b>${esc(h)}</b><span>${esc(L('none'))}</span></section>` : '') || `<section class="sl-card"><h3><span>${esc(h)}</span>${n ? `<small>${fmtNum(n)}</small>` : ''}</h3>${rows || `<span class="muted">${esc(L('none'))}</span>`}</section>`;
    const chip = c.status === 'Archived' ? statusChip(L('archived'), 'red') : r0.hold ? statusChip(L('hold'), 'amber') : c.test ? statusChip(L('test'), 'amber') : '';
    return head({ ...back(), title: esc(fmtName(c.n || '')), extra: chip + menu('card', [D().me.calls ? { label: L('addFu'), attr: 'data-fform' } : null, D().me.calls ? { label: L('fix'), attr: 'data-xform' } : null, D().me.calls ? { label: L('book'), attr: 'data-poform' } : null,
        ...ph.slice(1).map((p) => ({ html: `<a class="btn" style="${LB}" target="_blank" rel="noopener" href="${esc(waLink(p, hello(c.n)))}">${esc(L('wa'))} ${esc(p)}</a>` })),
        k && k.can_edit ? { label: L('edit'), attr: 'data-cedit' } : null, k && k.can_edit ? { label: c.status === 'Archived' ? L('restore') : L('archive'), attr: 'data-carch', bad: c.status !== 'Archived' } : null]) })
      + `<section class="sl-card${host ? ' pm-cu' : ''}" data-pmcu>${host ? `<div class="pm-cu1">${pmAv(c.n, r0.grade)}<div class="pm-cu-t"><b>${esc(dots(fmtName(c.city || ''), c.type ? L(c.type) : '') || fmtName(c.n || ''))}</b>
          <small>${esc(dots(c.contact ? `${L('contact')} ${fmtName(c.contact)}` : '', c.agent ? `${L('agent')} ${fmtName(c.agent)}` : '', `${L('to')} ${c.to ? fmtName(c.to) : L('free')}`, c.every ? `${L('every')} ${c.every} ${L('days')}` : ''))}</small></div>${pmGradeBig(r0.grade, L('grade'))}</div>`
        : `<div class="sl-sub">${esc(dots(r0.grade || '', fmtName(c.city || ''), c.type ? L(c.type) : '', c.contact ? `${L('contact')} ${fmtName(c.contact)}` : '', c.agent ? `${L('agent')} ${fmtName(c.agent)}` : '',
        `${L('to')} ${c.to ? fmtName(c.to) : L('free')}`, c.every ? `${L('every')} ${c.every} ${L('days')}` : ''))}</div>`}${c.note ? `<div class="sl-sub">${esc(c.note)}</div>` : ''}
        ${host ? `<div class="pm-cu-st">${[{ label: L('s12'), v: M(r0.s12 || 0) }, r0.o90 ? { label: L('o90'), v: M(r0.o90), bad: true } : null, r0.last_order ? { label: L('lastOrder'), v: esc(fmtDate(r0.last_order)) } : null, r0.due ? { label: L('next'), v: esc(fmtDate(r0.due)) } : null]
          .filter(Boolean).map((x) => `<div class="pm-st${x.bad ? ' bad' : ''}"><span>${esc(x.label)}</span><b>${x.v}</b></div>`).join('')}</div>` : nums([{ label: L('s12'), v: M(r0.s12 || 0) }, r0.o90 ? { label: L('o90'), v: M(r0.o90), bad: true } : null, r0.last_order ? { label: L('lastOrder'), v: esc(fmtDate(r0.last_order)) } : null, r0.due ? { label: L('next'), v: esc(fmtDate(r0.due)) } : null])}
        ${ph.length ? `<div class="sl-acts">${ph.map((p, i) => (i === 0 ? callBtn(c.id, p, 'main') : `<a class="sl-soft" style="${LB}" href="${esc(tel(p))}" data-dial="${esc(c.id)}|${esc(p)}">${esc(p)}</a>`)).join('')}${ph[0] ? waBtn(c.id, ph[0], c.n, true) : ''}${host && r0.key ? `<button class="sl-soft" data-one="book">${esc(host.w('bookOrder'))}</button>` : ''}</div>` : statusChip(L('noPhone'), 'red') + (host && r0.key ? `<div class="sl-acts"><button class="sl-soft" data-one="book">${esc(host.w('bookOrder'))}</button></div>` : '')}</section>
      ${host && r0.key && (D().me.super || D().me.admin) ? `<button class="pm-view" data-one="as"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>${esc(host.w('viewAs'))}</span><i>›</i></button>` : ''}
      ${host && r0.key ? `<div class="sl-seg" data-oneseg style="display:flex;overflow-x:auto;min-width:0;max-width:100%">${[['', 'calls'], ['orders', 'orders'], ['acct', 'acct'], ['card', 'card'], ['parcels', 'parcels']].map(([k, n]) => `<button class="${k ? '' : 'on'}" ${k ? `data-one="${k}"` : ''} style="flex:1 0 auto;white-space:nowrap;padding:0 10px;min-height:44px">${esc(host.w(n))}</button>`).join('')}</div>` : ''}
      ${!S.card ? skel(2) : k ? sec(L('tasks'), A(k.tasks).map((t) => `<div class="sl-li"><span>${esc(L(t.title) || t.title)} <small>${esc(fmtName(t.owner || ''))}</small></span><span class="n">${esc(fmtDate(t.due))}</span>${t.test || D().real_saves ? `<button class="sl-soft" data-tdone="${esc(t.id)}">${esc(L('ok'))}</button>` : ''}</div>`).join(''), A(k.tasks).length)
        + sec(L('callsH'), (Array.isArray(S.cfeed) ? S.cfeed : A(k.calls)).map(callLi).join(''), (Array.isArray(S.cfeed) ? S.cfeed : A(k.calls)).length)
        + sec(L('bills'), host && A(k.bills).length ? A(k.bills).map((b) => `<div class="sl-li pm-bill"><span><b>${esc(b.bill)}</b><small>${esc(fmtDate(b.date))}</small></span><span class="n"><b>${M(b.amount)}</b><small>${fmtNum(b.qty)} pcs</small></span></div>`).join('') : A(k.bills).length ? `<table class="sl-tbl"><tbody>${A(k.bills).map((b) => `<tr><td class="m">${esc(fmtDate(b.date))}</td><td>${esc(b.bill)}</td><td class="n m">${fmtNum(b.qty)} pcs</td><td class="n">${M(b.amount)}</td></tr>`).join('')}</tbody></table>` : '', A(k.bills).length)
        + (A(k.app_orders).length ? sec(L('app'), A(k.app_orders).map((o) => `<div class="sl-li"><span>${esc(o.no)} <small>${esc(dots(o.pcs ? fmtNum(o.pcs) + ' pcs' : '', o.status))}</small></span><span class="n">${esc(fmtDate(istDay(o.date)))}</span></div>`).join(''), A(k.app_orders).length) : '') : ''}`;
  };
  const clientsHtml = () => { const d = D();
    const all0 = S.clients || [], hd = (o) => (host ? pmHero({ small: fmtDate(new Date().toISOString()), title: PW('custs'), right: (o.extra || '') + (o.main || ''), stats: [{ v: fmtNum(all0.length), l: PW('custs'), attr: 'data-cf="ALL"' },
      { v: fmtNum(all0.filter((c) => c.grade === 'A').length), l: PW('aGrade'), gold: true, attr: 'data-cf="A"' }, { v: M(all0.reduce((a, c) => a + (Number(c.o90) || 0), 0)), l: PW('o90') },
      d.me.calls ? { v: fmtNum((d.list || []).length), l: PW('toCall'), gold: true, attr: 'data-onego="today"' } : null] }) : head(o));
    return (host ? host.pair('clients') : '') + hd({ title: esc(L('clients')), note: S.clients ? fmtNum(S.clients.length) : '',
      extra: d.me.assign ? (S.sel ? `<button class="sl-soft" data-selmode>${esc(L('cancel'))}</button>` : menu('cl', [{ label: L('select'), attr: 'data-selmode' }])) : '',
      main: d.me.calls && !S.sel ? `<button class="btn-main sl-main" data-cform>${esc(L('add'))}</button>` : '' })
      + (S.cf === 'PLACE' ? '' : search())
      + (() => { const all = S.clients || [], me0 = String(d.me.u || '').toLowerCase(), cnt = (f) => all.filter(f).length;
        const ch = (k, label, n) => `<button class="chip${S.cf === k ? ' on' : ''}" data-cf="${k}">${esc(label)}${n != null ? ` <small>${fmtNum(n)}</small>` : ''}</button>`;
        return `<div class="sl-chips">${ch('ALL', L('all'), all.length)}${['A', 'B', 'C', 'New', 'Dormant'].map((g) => ch(g, g, cnt((c) => c.grade === g))).join('')}
          ${d.me.calls ? ch('MINE', L('mine'), cnt((c) => String(c.to || '').toLowerCase() === me0)) : ''}${d.me.assign ? ch('FREE', L('free'), cnt((c) => !c.to)) : ''}
          ${ch('PIN', '★ ' + L('pinned'), pins().length)}${ch('PLACE', '📍 ' + L('byPlace'))}${S.x && S.x.archived ? ch('ARCH', L('archived'), S.x.archived.length) : ''}
          ${S.cf === 'PLACE' ? '' : `<select id="csort" aria-label="${esc(L('sort'))}" style="max-width:150px">${[['az', 'az'], ['za', 'za'], ['due', 'dueF'], ['talk', 'talkF'], ['grade', 'gradeS']].map(([v, k]) => opt(v, L(k), S.sort)).join('')}</select>`}</div>`; })()
      + (S.cf === 'PLACE' ? placeHtml()
        : (S.sel ? `<section class="sl-card"><div class="sl-acts" style="align-items:center"><b style="font-size:18px">${fmtNum(S.sel.size)}</b><select id="giveto" style="flex:1;min-width:160px">${opt('', L('free'))}${(d.people || []).map((p) => opt(p.u, fmtName(p.n))).join('')}</select>
        <button class="btn-main" data-give${S.sel.size ? '' : ' disabled'}>${esc(L('give'))}</button></div></section>` : '') + clientRows()); };
  // ---------- forms ----------
  const formHtml = () => {
    const f = S.form, v = f.v || {}, d = D();
    if (f.kind === 'client') return head({ back: 'data-fback', backText: L('back'), title: esc(v.id ? L('edit') : L('add')),
        main: f.similar ? '' : `<button class="btn-main sl-main" data-csave="">${esc(L('save'))}</button>` })
      + `<section class="sl-card"><div class="sl-form">
      ${box('f_name', L('name'), v.n)}${box('f_p1', L('phone1'), (v.phones || [])[0], 'tel', ' inputmode="numeric"')}${box('f_city', L('city'), v.city, 'text', ' list="slcity"')}<datalist id="slcity">${((S.x && S.x.cities) || []).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <label>${esc(L('type'))}<select id="f_type">${opt('', '–', v.type)}${(d.types || []).map((t) => opt(t, L(t) || t, v.type)).join('')}</select></label>
      ${box('f_contact', L('contact'), v.contact)}${box('f_p2', L('phone2'), (v.phones || [])[1], 'tel', ' inputmode="numeric"')}${box('f_p3', L('phone3'), (v.phones || [])[2], 'tel', ' inputmode="numeric"')}
      ${box('f_agent', L('agent'), v.agent)}
      ${d.me.assign ? `<label>${esc(L('to'))}<select id="f_to">${opt('', L('free'), v.to)}${(d.people || []).map((p) => opt(p.u, fmtName(p.n), v.to)).join('')}</select></label>` : ''}
      ${d.me.super ? `${box('f_acc', L('accounts'), v.accounts)}<label>${esc(L('grade'))}<select id="f_grade">${opt('', L('auto'), v.grade_override)}${['A', 'B', 'C', 'New', 'Dormant'].map((g) => opt(g, g, v.grade_override)).join('')}</select></label>
        ${box('f_every', `${L('every')} (${L('days')})`, v.every, 'text', ' inputmode="numeric"')}${box('f_note', L('note'), v.note)}` : ''}</div>
      ${f.similar ? `<div class="sl-warn"><b>${esc(L('looks'))}: ${esc(fmtName(f.similar))}</b><div class="sl-acts"><button class="sl-soft" data-open="${esc(f.similar_id)}">${esc(fmtName(f.similar))}</button><button class="btn-main" data-csave="1">${esc(L('anyway'))}</button></div></div>` : ''}</section>`;
    if (f.kind === 'po') { const ds = (S.pre && S.pre.designs) || [], cur = ds.find((x) => x.design === f.design) || {};
      return head({ back: 'data-fback', backText: L('back'), title: esc(L('book')), note: esc(fmtName(nameOf(f.client))),
        main: `<button class="btn-main sl-main" data-posave${f.design && f.colour && f.size ? '' : ' disabled'}>${esc(L('save'))}</button>` })
      + `<section class="sl-card">${!S.pre ? skel(2) : !ds.length ? `<div class="sl-sub">${esc(L('noOpen'))}</div>` : `<div class="sl-form">
        <label>${esc(L('dsg'))}<select id="po_d">${opt('', '–', f.design)}${ds.map((x) => opt(x.design, `${x.design}${x.due ? ' · ' + fmtDate(x.due) : ''}`, f.design)).join('')}</select></label></div>
        ${f.design ? `<div class="sl-sub">${esc(L('col'))}</div><div class="sl-chips">${(cur.colours || []).map((c) => `<button class="chip${f.colour === c ? ' on' : ''}" data-pocol="${esc(c)}">${esc(fmtName(c))}</button>`).join('')}</div>` : ''}
        <div class="sl-sub">${esc(L('siz'))}</div><div class="sl-chips">${['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'].map((z) => `<button class="chip${f.size === z ? ' on' : ''}" data-posize="${z}">${z}</button>`).join('')}</div>
        <div class="sl-form">${box('po_pcs', L('pcs'), f.pcs || '', 'number', ' inputmode="numeric" min="1" max="9999"')}</div>`}</section>`; }
    if (f.kind === 'fu') return head({ back: 'data-fback', backText: L('back'), title: esc(L('addFu')), note: esc(fmtName(nameOf(f.client))),
        main: `<button class="btn-main sl-main" data-fsave${f.type ? '' : ' disabled'}>${esc(L('save'))}</button>` })
      + `<section class="sl-card"><div class="sl-chips">${(d.task_types || []).map((t) => `<button class="chip${f.type === t ? ' on' : ''}" data-ftype="${esc(t)}">${esc(L(t) || t)}</button>`).join('')}</div>
      <div class="sl-form"><label>${esc(L('inDays'))}<select id="f_days">${[0, 1, 2, 3, 7, 14, 30].map((n) => opt(n, String(n), f.days || 0)).join('')}</select></label>
      ${d.me.assign ? `<label>${esc(L('owner'))}<select id="f_owner">${opt('', L('mine'))}${(d.people || []).map((p) => opt(p.u, fmtName(p.n))).join('')}</select></label>` : ''}</div></section>`;
    return head({ back: 'data-fback', backText: L('back'), title: esc(L('fix')), note: esc(fmtName(nameOf(f.client))),
        main: `<button class="btn-main sl-main" data-xsave${f.field ? '' : ' disabled'}>${esc(L('save'))}</button>` })
      + `<section class="sl-card"><div class="sl-chips">${FIX.map((x) => `<button class="chip${f.field === x ? ' on' : ''}" data-xfield="${esc(x)}">${esc(L(x))}</button>`).join('')}</div>
      <div class="sl-form">${box('x_val', L('right'), '')}${box('x_why', L('reason'), '')}</div></section>`;
  };
  // ---------- Follow-ups, Corrections, Team, Back in stock ----------
  const tasksHtml = () => { const d = D(), rows = Array.isArray(S.tasks) ? S.tasks : d.tasks || [], today = plusDays(0);
    const one = (t) => { const test = String(t.id).startsWith('TEST-'), cat = t.title === 'Send photos' && S.x && S.x.catalogue ? L('catalogue') + S.x.catalogue : hello(t.client);
      return row({ name: esc(L(t.title) || t.title), chip: test ? statusChip(L('test'), 'amber') : '',
        act: test || d.real_saves ? `<button class="sl-soft" data-tdone="${esc(t.id)}">${esc(L('ok'))}</button>` : '',
        menu: t.phone ? menu('k' + t.id, [{ html: callBtn(t.client_id, t.phone, false) }, { html: `<a class="btn" style="${LB}" target="_blank" rel="noopener" href="${esc(waLink(t.phone, cat))}">${esc(L('wa'))}</a>` }]) : '',
        sub: dots(`<button class="sl-link" data-open="${esc(t.client_id || '')}">${esc(fmtName(t.client || ''))}</button>`, t.owner && S.who ? esc(fmtName(t.owner)) : '', esc(fmtDate(t.due))) }); };
    const grp = [['late', rows.filter((t) => t.late || (t.due && t.due < today))], ['todayG', rows.filter((t) => !t.late && t.due === today)], ['coming', rows.filter((t) => !t.late && (!t.due || t.due > today))]];
    return head({ title: esc(L('tasks')), note: rows.length ? fmtNum(rows.length) : '',
        extra: d.me.all ? filter(L('flt'), `<select id="who">${opt('', L('mine'), S.who)}${opt('ALL', L('all'), S.who)}${(d.people || []).map((p) => opt(p.u, fmtName(p.n), S.who)).join('')}</select>`) : '' })
      + (rows.length ? grp.filter(([, l]) => l.length).map(([k, l]) => `<div class="sl-sec"><span>${esc(L(k))} · ${fmtNum(l.length)}</span></div><div class="sl-list">${l.map(one).join('')}</div>`).join('') : none()); };
  const reqHtml = () => { const all = Array.isArray(S.reqs) ? S.reqs : null, rs = all && all.filter((r) => S.rq === 'All' || r.status === S.rq);
    return head({ title: esc(L('req')) }) + `<div class="sl-chips">${['Pending', 'Approved', 'Rejected', 'All'].map((k) => `<button class="chip${S.rq === k ? ' on' : ''}" data-rq="${k}">${esc(L(k === 'All' ? 'all' : k))}</button>`).join('')}</div>`
      + (!rs ? skel(2) : rs.length ? `<div class="sl-list">${rs.map((r) => row({ name: esc(fmtName(r.client)),
      chip: statusChip(L(r.status) || r.status, r.status === 'Pending' ? 'amber' : r.status === 'Approved' ? 'green' : ''),
      act: r.can_act ? `<input id="n_${esc(r.id)}" placeholder="${esc(L('note2'))}" maxlength="300" style="max-width:160px"><button class="sl-soft" data-rv="${esc(r.id)}|approve">${esc(L('approve'))}</button>` : '',
      menu: menu('r' + r.id, [r.can_act ? { label: L('reject'), attr: `data-rv="${esc(r.id)}|reject"`, bad: true } : null, r.can_withdraw ? { label: L('withdraw'), attr: `data-rv="${esc(r.id)}|withdraw"` } : null]),
      sub: esc(dots(L(r.field) || r.field, `${r.old || '–'} → ${r.new || '–'}`, r.reason, fmtName(r.by), fmtDate(istDay(r.at)), r.note ? `“${r.note}”` : '')) })).join('')}</div>` : none()); };
  const actHtml = () => head({ title: esc(L('act')) }) + (!Array.isArray(S.acts) ? skel(3) : S.acts.length ? `<div class="sl-list">${S.acts.map((a) => row({ name: esc(dots(fmtName(a.who || ''), a.what)),
      chip: a.test ? statusChip(L('test'), 'amber') : '', sub: esc(dots(fmtName(a.details || ''), `${fmtDate(istDay(a.at))} ${fmtTime(new Date(a.at))}`)) })).join('')}</div>` : none());
  const tgHtml = () => `<section class="sl-card"><h3><span>${esc(L('tg'))}</span></h3>${!S.tg ? skel(1) : S.tg.map((r) => S.setU === r.u
      ? `<div class="sl-li" style="display:grid;gap:10px"><b>${esc(fmtName(r.name))}</b><div class="sl-form"><label>${esc(L('perDay'))}<input id="tgd" type="number" inputmode="numeric" min="1" max="200" value="${esc(String(r.day || ''))}"></label>
         <label>${esc(L('month'))}<input id="tgm" type="number" inputmode="numeric" min="0" value="${esc(r.month == null ? '' : String(r.month))}"></label></div>
         <div class="sl-acts"><button data-goback data-tgx>${esc(L('back'))}</button><button class="btn-main" data-tgsave="${esc(r.u)}">${esc(L('save'))}</button></div></div>`
      : `<div class="sl-li"><span>${esc(fmtName(r.name))}<br><small>${esc(L('perDay'))} ${fmtNum(r.calls)} / ${fmtNum(r.day)} · ${esc(L('sold'))} ${M(r.sold)}${r.month ? ` / ${M(r.month)}` : ''}</small></span>${D().me.super ? `<button class="sl-soft" data-tgset="${esc(r.u)}">${esc(L('set'))}</button>` : ''}</div>`).join('') || `<span class="muted">${esc(L('none'))}</span>`}</section>`;
  const teamHtml = () => { const T = S.team && !Array.isArray(S.team) ? S.team : null, g = (T && T.totals.grades) || {};
    const mmss = (v) => `${Math.floor((v || 0) / 60)}:${String((v || 0) % 60).padStart(2, '0')}`;
    return head({ title: esc(L('team')), extra: `<span class="sl-seg">${['today', 'week', 'month'].map((r) => `<button class="${S.range === r ? 'on' : ''}" data-range="${r}">${esc(L('p_' + r))}</button>`).join('')}</span>` })
      + (!T ? skel(3) : `<div class="stats"><div class="stat"><span>${esc(L('clients'))}</span><b>${fmtNum(T.totals.clients)}</b><i>${esc(dots(...['A', 'B', 'C', 'New', 'Dormant'].filter((k) => g[k]).map((k) => `${k} ${fmtNum(g[k])}`)))}</i></div>
        <div class="stat"><span>${esc(L('free'))}</span><b>${fmtNum(T.totals.free)}</b></div></div>
      ${T.people.map((r) => `<section class="sl-card"><h3><span>${esc(fmtName(r.name))}</span>${r.tasks_late ? statusChip(`${L('late')} ${fmtNum(r.tasks_late)}`, 'red') : ''}</h3>
        ${nums([{ label: L('due'), v: fmtNum(r.due) }, { label: L('called'), v: fmtNum(r.done_today) }, { label: L('given'), v: fmtNum(r.clients) }, { label: L('tried'), v: fmtNum(r.tried) },
          { label: L('talked'), v: fmtNum(r.talked) }, { label: L('real'), v: fmtNum(r.real) }, { label: L('connect'), v: `${fmtNum(r.connect)}<small>%</small>` }, r.real ? { label: L('avg'), v: `${mmss(r.avg_sec)}<small>${esc(L('min'))}</small>` } : null,
          { label: L('conv'), v: `${fmtNum(r.converted)}<small>${fmtNum(r.ratio)}%</small>` }, r.value ? { label: L('sold'), v: M(r.value) } : null, { label: L('tasks'), v: fmtNum(r.tasks_open) }])}</section>`).join('') || none()}
      ${T.late_a.length ? `<section class="sl-card"><h3><span>${esc(L('lateA'))}</span><small>${fmtNum(T.late_a.length)}</small></h3>${T.late_a.map((x) => `<div class="sl-li"><span><button class="sl-link" data-open="${esc(x.id)}">${esc(fmtName(x.n))}</button> <small>${esc(x.to ? fmtName(x.to) : L('free'))}</small></span><span class="n">${fmtNum(x.days)} ${esc(L('days'))}</span></div>`).join('')}</section>` : ''}`)
      + (() => { const f = Array.isArray(S.feed) ? S.feed : [], x = S.x || {}, hot = f.filter((k) => k.chance === 'Hot'), cp = f.filter((k) => k.complaint);
        const secC = (t, l) => (l.length ? `<section class="sl-card"><h3><span>${esc(t)}</span><small>${fmtNum(l.length)}</small></h3>${l.slice(0, 30).map((k) => callLi(k, true)).join('')}</section>` : '');
        return secC(L('hot'), hot) + secC(L('compl'), cp) + secC(L('feed'), f)
          + ((x.digest || []).length ? `<details class="card sl-card"><summary class="sl-sec" style="margin:0;cursor:pointer"><span><b style="color:var(--ink)">${esc(L('digest'))}</b></span><small>${esc(fmtDate(x.digest[0].date))}</small></summary><div class="sl-sub" style="white-space:pre-wrap">${esc(x.digest[0].text)}</div></details>` : '')
          + ((x.rules || []).length ? `<details class="card sl-card"><summary class="sl-sec" style="margin:0;cursor:pointer"><span><b style="color:var(--ink)">${esc(L('rules'))}</b></span></summary>${x.rules.map((r) => `<div class="sl-li"><span>${esc(r.k)}</span><span class="n">${esc(r.v || '–')}</span></div>`).join('')}<div class="sl-sub">${esc(L('ruleNote'))}</div></details>` : ''); })()
      + tgHtml(); };
  const loadTeam = async () => { try { [S.team, S.tg] = await Promise.all([rpc('ruh_sales_team_range', { p_range: S.range, p_real: R() }), rpc('ruh_sales_targets', { p_real: R() })]); } catch { }
    try { S.feed = await rpc('ruh_sales_feed', { p: { range: S.range, real: R() } }); } catch { } if (S.tab === 'team') draw(); };
  // ---------- Designs: full catalogue / stock search (ruh_sales_catalogue, 7 Dec) ----------
  const catThumb = (p) => (p ? `<img class="sl-thumb" loading="lazy" alt="" src="https://lh3.googleusercontent.com/d/${esc(p)}=w200" onerror="this.remove()">` : '');
  const CATST = { in_stock: ['catIn', 'green'], production: ['catProd', 'amber'], out: ['catOut', 'red'] };
  const catHtml = () => head({ title: esc(L('cat')) })
    + `<input id="cq" class="sl-search" type="search" inputmode="search" placeholder="${esc(L('catSearch'))}" value="${esc(S.catq || '')}">`
    + (S.cat == null ? skel(3) : !S.cat.length ? none() : `<div class="sl-list">${S.cat.map((x) => { const w = CATST[x.state] || CATST.out;
        return `<section class="sl-card"><div style="display:flex;gap:12px;align-items:center">${catThumb(x.photo)}
          <div style="display:grid;gap:3px;min-width:0;flex:1"><span class="sl-big">D.No ${esc(x.d)}</span>
            <span class="sl-sub">${dots(x.state === 'in_stock' ? `${fmtNum(x.pcs)} ${esc(L('pcs'))}` : '', x.rate ? `${esc(L('rate'))} ${M(x.rate)}` : '', (x.sizes || []).join(', '))}</span>
            ${(x.cols || []).length ? `<span class="sl-sub">${(x.cols || []).map((c) => esc(fmtName(c))).join(' · ')}</span>` : ''}</div>
          ${statusChip(L(w[0]), w[1])}</div></section>`; }).join('')}</div>`);
  const loadCat = async () => { try { S.cat = await rpc('ruh_sales_catalogue', { p_q: S.catq || '', p_real: R() }); } catch { S.cat = []; }
    if (S.tab === 'cat') { draw(); const n = root.querySelector('#cq'); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } } };
  // ---------- By place: states → cities → clients (uses the client list already loaded) ----------
  const cRow = (c) => row({ open: S.sel ? '' : `data-open="${esc(c.id)}"`, name: esc(fmtName(c.n)),
    chip: c.grade ? statusChip(c.grade, '') : '', act: D().me.calls && c.phone ? callBtn(c.id, c.phone) : '',
    sub: dots(esc(fmtName(c.city || '')), c.agent ? `${esc(L('agent'))} ${esc(fmtName(c.agent))}` : '', c.s12 ? M(c.s12) : '') });
  const placeHtml = () => { const all = (S.clients || []).filter((c) => !c.test);
    if (S.pcity != null) { const list = all.filter((c) => (c.st || '') === (S.pst || '') && (c.city || '—') === S.pcity);
      return `<div class="sl-sub" style="margin:6px 2px"><button class="sl-link" data-pst="">${esc(L('states'))}</button> › <button class="sl-link" data-pst="${esc(S.pst || '')}">${esc(stN(S.pst))}</button> › ${esc(fmtName(S.pcity))} · ${fmtNum(list.length)}</div><div class="sl-list">${list.map(cRow).join('') || none()}</div>`; }
    if (S.pst != null) { const inSt = all.filter((c) => (c.st || '') === S.pst), by = {}; inSt.forEach((c) => { const k = c.city || '—'; (by[k] = by[k] || []).push(c); });
      const cities = Object.keys(by).sort((a, b) => by[b].length - by[a].length || a.localeCompare(b));
      return `<div class="sl-sub" style="margin:6px 2px"><button class="sl-link" data-pst="">${esc(L('states'))}</button> › ${esc(stN(S.pst))} · ${fmtNum(inSt.length)}</div><div class="sl-list">${cities.map((ct) => row({ name: esc(fmtName(ct)), act: `<button class="sl-soft" data-pcity="${esc(ct)}">${fmtNum(by[ct].length)} ›</button>` })).join('')}</div>`; }
    const bs = {}; all.forEach((c) => { const k = c.st || '—'; (bs[k] = bs[k] || []).push(c); });
    const states = Object.keys(bs).sort((a, b) => bs[b].length - bs[a].length || stN(a).localeCompare(stN(b)));
    return `<div class="sl-list">${states.map((s) => row({ name: esc(stN(s)), act: `<button class="sl-soft" data-pst="${esc(s)}">${fmtNum(bs[s].length)} ›</button>` })).join('')}</div>`; };
  // Back in stock (20 Dec, Ankit: fewer buttons): find a design, 20 designs at a time; a design with more than three customers keeps them folded until tapped.
  // Every customer row and its Share link is the same as before.
  const bisHtml = () => { if (!S.nudges) return head({ title: esc(L('bis')) }) + skel(2);
    const q = String(S.bq || '').trim().toLowerCase(), all = S.nudges.filter((x) => !q || String(x.d).toLowerCase().includes(q)), lim = S.bn || 20, open = S.bo || (S.bo = new Set());
    return head({ title: esc(L('bis')), note: fmtNum(all.length) }) + `<input id="bisq" type="search" inputmode="numeric" data-nocalc placeholder="${esc(L('search'))} D.No" value="${esc(S.bq || '')}" autocomplete="off" style="width:100%;min-height:44px">`
    + (all.slice(0, lim).map((x) => { const cl = x.clients || [], rows = cl.map((c) => { const text = `Namaste ${fmtName(c.n)}, Ruh D.No ${x.d} is back in stock${x.rate ? ` at ${fmtMoney(x.rate)}` : ''}. Photo: ${x.photo ? 'https://lh3.googleusercontent.com/d/' + x.photo + '=w1200' : ''} – Ruh (Shree Balaji)`;
      return `<div class="sl-li"><span>${esc(fmtName(c.n))}<br><small>${dots(`${fmtNum(c.pcs)} pcs ${esc(L('bought'))}`, M(c.amt))}</small></span>${c.ordered ? statusChip(L('ordered'), 'green') : c.sent ? statusChip(L('sent'), 'amber') : ''}
        ${c.phone ? `<a class="sl-soft" style="${LB}" target="_blank" rel="noopener" data-nsent="${esc(x.d)}|${esc(c.id)}" href="${esc(waLink(c.phone, text))}">${esc(L('share'))}</a>` : statusChip(L('noPhone'), 'red')}</div>`; }).join('');
      return `<section class="sl-card"><div style="display:flex;gap:12px;align-items:center">
      ${x.photo ? `<img class="sl-thumb" loading="lazy" alt="" src="https://lh3.googleusercontent.com/d/${esc(x.photo)}=w200" onerror="this.remove()">` : ''}
      <div style="display:grid;gap:2px;min-width:0"><span class="sl-big">D.No ${esc(x.d)}</span><span class="sl-sub">${esc(dots(fmtNum(x.qty) + ' pcs', x.rate ? L('rate') + ' ' + M(x.rate) : '', fmtDate(x.since)))}</span></div></div>
    ${cl.length > 3 ? `<details data-bisd="${esc(x.d)}"${open.has(String(x.d)) ? ' open' : ''}><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;justify-content:space-between;color:var(--mute)"><span>${fmtNum(cl.length)} ${esc(L('clients'))}</span><span aria-hidden="true">▾</span></summary>${rows}</details>` : rows}</section>`; }).join('')
    + (all.length > lim ? `<button class="sl-soft" data-bismore style="min-height:44px;width:100%">${esc(L('showMore'))} · ${fmtNum(all.length - lim)}</button>` : '')
    || none()); };

  const navItems = () => { const d = D(); return [{ key: 'today', name: L('today'), ic: 'clock', n: (d.list || []).length }, { key: 'clients', name: L('clients'), ic: 'users' }, { key: 'cat', name: L('cat'), ic: 'box' }, { key: 'tasks', name: L('tasks'), ic: 'check', n: (Array.isArray(S.tasks) && !S.who ? S.tasks : d.tasks || []).length },
    { key: 'bis', name: L('bis'), ic: 'box', n: (S.nudges || []).length }, (d.me.super || d.requests) ? { key: 'req', name: L('req'), ic: 'flag', n: d.requests } : null,
    d.me.all ? { key: 'team', name: L('team'), ic: 'chart' } : null, d.me.all && d.me.level !== 'Viewer' ? { key: 'act', name: L('act'), ic: 'list' } : null]; };
  const openClient = async (id) => { S.open = id; S.form = null; S.card = null; S.cfeed = null; S.inc = false; draw();
    try { [S.card, S.cfeed] = await Promise.all([rpc('ruh_sales_client', { p_id: S.open, p_real: R() }), rpc('ruh_sales_feed', { p: { client: S.open, real: R() } }).catch(() => null)]); } catch { } draw(); };
  const goTab = async (key) => { S.tab = key; S.more = false; S.open = ''; S.form = null; S.inc = false; S.sel = null; draw();
    if (S.tab === 'team') loadTeam();
    if (S.tab === 'cat' && S.cat == null) loadCat();
    if (S.tab === 'tasks') { loadTasks(); load(true); }
    if (S.tab === 'req') loadReqs();
    if (S.tab === 'act') { try { S.acts = await rpc('ruh_sales_activity', { p_real: R() }); } catch { S.acts = []; } draw(); } };
  const draw = () => {
    const d = D(), late = (d.tasks || []).filter((t) => t.late).length + (Number(d.requests) || 0);
    useLook();
    softSet(root).innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'slh', bell: `data-tab="${d.requests && d.me.super ? 'req' : 'tasks'}"`, n: late }) +
      (host ? host.nav('sl', S.open && !S.call && !S.form ? 'clients' : S.tab) : navHtml(navItems(), S.tab, L('moreT'), S.more)) +
      `<main class="rh-enter ag sl">${(!host || host.cur() === 'sl') && S.open && !S.call && !S.form ? `<i hidden data-route="client/${esc(encodeURIComponent(S.open))}"></i>` : ''}${!S.d ? head({ title: esc(L('today')) }) + skel(4)
        : S.call ? callHtml() : S.form ? formHtml() : S.open ? cardHtml() : S.tab === 'clients' ? clientsHtml() : S.tab === 'cat' ? catHtml() : S.tab === 'tasks' ? tasksHtml() : S.tab === 'team' ? teamHtml()
        : S.tab === 'bis' ? bisHtml() : S.tab === 'req' ? reqHtml() : S.tab === 'act' ? actHtml() : todayHtml()}</main>`;
    if (!host || host.cur() === 'sl') setTitle('Sales', S.call ? 'Call' : S.form ? S.form.kind : S.open ? 'Client' : S.tab);
    if (S.d && S.tab === 'today' && !S.call && !S.form && !S.open && S.sell === undefined) loadSell();
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r, ok) => { if (r && r.ok) { toast(msgOf(r)); await ok(); } else toast(msgOf(r), true); };
    on('#slh', () => goHome());
    on('[data-slmore]', () => { if (host) return host.more(); S.more = !S.more; draw(); });
    on('[data-tab]', (b) => { if (host) return host.go(b.dataset.tab); goTab(b.dataset.tab); });
    // one app: from a customer's page straight to their orders, account, parcels, card and a new order
    on('[data-one]', (b) => { const r0 = (S.clients || []).find((x) => x.id === S.open) || {}; if (!host || !r0.key) return;
      if (b.dataset.one === 'card') return host.openCard({ key: r0.key, name: r0.n || '' });
      if (b.dataset.one === 'book') return host.go('book', { key: r0.key });
      if (b.dataset.one === 'as') return host.go('see', { key: r0.key, as: true });
      host.go('see', { key: r0.key, sub: b.dataset.one }); });
    on('[data-onego]', (b) => host && host.go(b.dataset.onego));
    on('[data-dial]', (b) => { const [id, p] = b.dataset.dial.split('|'); startCall(id, p); setTimeout(draw, 300); });   // the dialer opens; when the person comes back the outcome buttons are waiting
    on('[data-wa]', (b) => { const [id, p] = b.dataset.wa.split('|'); startCall(id, p, true); setTimeout(draw, 600); });
    on('[data-out]', (b) => { S.out = b.dataset.out; if (S.out === 'Talked' || S.out === 'Call later') draw(); else saveCall(b); });
    on('[data-oback]', () => { S.out = ''; S.chips = []; S.cb = ''; draw(); });
    on('[data-ccancel]', () => { S.call = null; LS.put('ruh.sales.calling', null); draw(); });
    on('[data-chip]', (b) => { const c = b.dataset.chip; S.chips = c === 'Not now' ? (S.chips.includes(c) ? [] : [c]) : S.chips.includes(c) ? S.chips.filter((x) => x !== c) : [...S.chips.filter((x) => x !== 'Not now'), c]; draw(); });
    on('[data-cbd]', (b) => { S.cb = b.dataset.cbd; draw(); });
    const cb = root.querySelector('#cb'); if (cb) cb.onchange = () => { S.cb = cb.value; draw(); };
    on('[data-lsave]', (b) => saveCall(b));
    on('[data-showdone]', () => { S.showDone = !S.showDone; draw(); });
    on('[data-inc]', () => { S.inc = true; S.q = ''; draw(); });
    on('[data-incpick]', (b) => { const c = (S.clients || []).find((x) => x.id === b.dataset.incpick) || {}; S.inc = true; startCall(c.id, c.phone || ''); draw(); });
    on('[data-back]', () => { if (S.inc) S.inc = false; else { S.open = ''; S.card = null; } draw(); });
    on('[data-open]', (b) => { if (b.dataset.open) openClient(b.dataset.open); });
    on('[data-cf]', (b) => { S.cf = b.dataset.cf; S.lim = 60; S.pst = null; S.pcity = null; draw(); });
    on('[data-pst]', (b) => { S.pst = b.dataset.pst || null; S.pcity = null; draw(); scrollTo(0, 0); });
    on('[data-pcity]', (b) => { S.pcity = b.dataset.pcity; draw(); scrollTo(0, 0); });
    on('[data-lim]', () => { S.lim += 150; draw(); });
    on('[data-smore]', () => { S.showMore = true; draw(); });
    on('[data-idir]', (b) => { S.incDir = b.dataset.idir; draw(); });
    on('[data-rq]', (b) => { S.rq = b.dataset.rq; draw(); });
    on('[data-pin]', (b) => { const id = b.dataset.pin, x = S.x || (S.x = { pins: [] }), was = (x.pins || []).includes(id);
      x.pins = was ? x.pins.filter((v) => v !== id) : [id, ...(x.pins || [])]; draw();
      save('ruh_sales_pin', { p: { id, on: !was } }).then((r) => { if (!r || !r.ok) { toast(msgOf(r), true); loadX(); } }).catch(() => loadX()); });
    const cs = root.querySelector('#csort'); if (cs) cs.onchange = () => { S.sort = cs.value; LS.set('ruh.sales.sort', S.sort); draw(); };
    on('[data-bismore]', () => { S.bn = (S.bn || 20) + 20; draw(); });
    root.querySelectorAll('details[data-bisd]').forEach((d) => d.ontoggle = () => { const o = S.bo || (S.bo = new Set()); if (d.open) o.add(d.dataset.bisd); else o.delete(d.dataset.bisd); });
    const bq = root.querySelector('#bisq'); if (bq) bq.oninput = () => { S.bq = bq.value; S.bn = 20; softly('#bisq', draw); const n = root.querySelector('#bisq'); if (n === bq) return; n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
    on('[data-nsent]', (b) => { const [d2, client] = b.dataset.nsent.split('|'); save('ruh_sales_nudge_sent', { p: { d: d2, client } }).then(() => rpc('ruh_sales_nudges')).then((n) => { S.nudges = n; draw(); }).catch(() => {}); });
    // clients: add / edit / archive / give to
    on('[data-cform]', () => { S.form = { kind: 'client', v: {} }; draw(); });
    on('[data-cedit]', () => { S.form = { kind: 'client', v: { ...S.card.client } }; draw(); });
    on('[data-csave]', async (b) => { const f = S.form, v = f.v;
      const p = { id: v.id || '', name: val('f_name'), phone1: val('f_p1'), phone2: val('f_p2'), phone3: val('f_p3'), city: val('f_city'), type: val('f_type'), contact: val('f_contact'), agent: val('f_agent'),
        assigned: root.querySelector('#f_to') ? val('f_to') : (v.id ? v.to || '' : ''), accounts: val('f_acc'), grade: val('f_grade'), every: val('f_every'), note: val('f_note') };
      Object.assign(v, { n: p.name, phones: [p.phone1, p.phone2, p.phone3], city: p.city, type: p.type, contact: p.contact, agent: p.agent, to: p.assigned, accounts: p.accounts, grade_override: p.grade, every: p.every, note: p.note });
      const r = await save('ruh_sales_client_save', { p, force: !!b.dataset.csave }, b).catch(() => null);
      if (r && r.similar) { f.similar = r.similar; f.similar_id = r.similar_id; draw(); return; }
      await after(r, async () => { S.form = null; S.inc = false; S.open = r.id; S.card = null; await loadClients(); try { S.card = await rpc('ruh_sales_client', { p_id: r.id, p_real: R() }); } catch { } draw(); }); });
    on('[data-carch]', async (b) => { const c = S.card.client, back = c.status === 'Archived'; if (!back && !(await sure(L('sure')))) return;
      const r = await save('ruh_sales_archive', { p: { id: c.id, restore: back } }, b).catch(() => null);
      await after(r, async () => { S.open = ''; S.card = null; await loadClients(); draw(); }); });
    on('[data-selmode]', () => { S.sel = S.sel ? null : new Set(); draw(); });
    root.querySelectorAll('[data-pick]').forEach((x) => x.onchange = () => { if (x.checked) S.sel.add(x.dataset.pick); else S.sel.delete(x.dataset.pick); draw(); });
    on('[data-give]', async (b) => { const r = await save('ruh_sales_assign', { p: { ids: [...S.sel], to: val('giveto') } }, b).catch(() => null);
      await after(r, async () => { S.sel = null; await loadClients(); draw(); }); });
    // follow-ups and corrections
    on('[data-fform]', () => { S.form = { kind: 'fu', client: S.open }; draw(); });
    on('[data-ftype]', (b) => { S.form.type = b.dataset.ftype; S.form.days = val('f_days'); draw(); });
    on('[data-fsave]', async (b) => { const f = S.form;
      const r = await save('ruh_sales_task_add', { p: { client: f.client, type: f.type, days: val('f_days'), owner: val('f_owner') } }, b).catch(() => null);
      await after(r, async () => { S.form = null; await Promise.all([load(true), reloadCard()]); }); });
    on('[data-tdone]', async (b) => { const r = await save('ruh_sales_task_done', { p: { id: b.dataset.tdone } }, b).catch(() => null);
      await after(r, async () => { await Promise.all([load(true), reloadCard(), S.tab === 'tasks' ? loadTasks() : null]); }); });
    on('[data-poform]', async () => { const r0 = (S.clients || []).find((x) => x.id === S.open) || {}; S.form = { kind: 'po', client: S.open, key: r0.key || '' }; draw();
      if (!S.pre) { try { S.pre = await rpc('ruh_preorder_open'); } catch { S.pre = { designs: [] }; } draw(); } });
    const pd = root.querySelector('#po_d'); if (pd) pd.onchange = () => { S.form.design = pd.value; S.form.colour = ''; S.form.pcs = val('po_pcs'); draw(); };
    on('[data-pocol]', (b) => { S.form.colour = b.dataset.pocol; S.form.pcs = val('po_pcs'); draw(); });
    on('[data-posize]', (b) => { S.form.size = b.dataset.posize; S.form.pcs = val('po_pcs'); draw(); });
    on('[data-posave]', async (b) => { const f = S.form;
      const r = await save('ruh_preorder_add', { p: { party: f.key, design: f.design, colour: f.colour, size: f.size, pcs: val('po_pcs') } }, b).catch(() => null);
      await after(r, async () => { S.form = null; draw(); }); });
    on('[data-xform]', () => { S.form = { kind: 'fix', client: S.open }; draw(); });
    on('[data-xfield]', (b) => { S.form.field = b.dataset.xfield; draw(); });
    on('[data-xsave]', async (b) => { const r = await save('ruh_sales_fix', { p: { client: S.form.client, field: S.form.field, value: val('x_val'), reason: val('x_why') } }, b).catch(() => null);
      await after(r, async () => { S.form = null; await load(true); }); });
    on('[data-fback]', () => { S.form = null; draw(); });
    on('[data-rv]', async (b) => { const [id, decision] = b.dataset.rv.split('|'), nb = root.querySelector(`[id="n_${id}"]`); const r = await save('ruh_sales_review', { p: { id, decision, note: nb ? nb.value : '' } }, b).catch(() => null);
      await after(r, async () => { await Promise.all([loadReqs(), load(true), loadClients()]); }); });
    // targets
    on('[data-range]', (b) => { S.range = b.dataset.range; S.team = null; draw(); loadTeam(); });
    on('[data-tgset]', (b) => { S.setU = b.dataset.tgset; draw(); });
    on('[data-tgx]', () => { S.setU = ''; draw(); });
    on('[data-tgsave]', async (b) => { const r = await save('ruh_sales_target_set', { p: { u: b.dataset.tgsave, day: val('tgd'), month: val('tgm') } }, b).catch(() => null);
      await after(r, async () => { S.setU = ''; try { S.tg = await rpc('ruh_sales_targets', { p_real: R() }); } catch { } draw(); }); });
    const who = root.querySelector('#who'); if (who) who.onchange = () => { S.who = who.value; loadTasks(); };
    const sq = root.querySelector('#sq');
    if (sq) sq.oninput = () => { S.q = sq.value; softly('#sq', draw); const n = root.querySelector('#sq'); if (n === sq) return; n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
    const cq = root.querySelector('#cq'); if (cq) cq.oninput = () => { S.catq = cq.value; clearTimeout(S._ct); S._ct = setTimeout(() => loadCat(), 350); };
  };
  const saveCall = async (b) => {
    const c = S.call, secs = S.out === 'Talked' ? Math.max(0, Math.round((Date.now() - c.at) / 1000) - 15) : 0;
    const r = await save('ruh_sales_call', { p: { client: c.id, outcome: S.out, cb: S.cb, chips: S.out === 'Talked' ? S.chips : [], sec: secs, phone: c.phone, dir: c.dir } }, b).catch(() => null);
    const will = host && S.out === 'Talked' && S.chips.includes('Will order');
    if (r && r.ok) { toast(msgOf(r)); S.call = null; S.out = ''; LS.put('ruh.sales.calling', null); await Promise.all([load(true), loadClients()]); if (will) openClient(c.id); } else { toast(msgOf(r), true); draw(); }
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const quiet = () => !typing() && !S.call && !S.setU && !S.form && !S.sel;
  const load = async (force) => { if (force) S.sell = undefined; try { S.d = await rpc('ruh_sales_home', { p_real: R() }); LS.put(K('ruh.sales'), S.d); } catch { } if (force || quiet()) draw(); };
  const loadSell = async () => { if (S.sellBusy) return; S.sellBusy = true; try { S.sell = await rpc('ruh_sell_today'); } catch { S.sell = null; } S.sellBusy = false; if (S.tab === 'today' && !S.open && !S.call && !S.form) draw(); };
  const loadClients = async () => { try { S.clients = await rpc('ruh_sales_clients', { p_real: R() }); LS.put(K('ruh.sales.clients'), S.clients); } catch { } };
  const loadTasks = async () => { try { S.tasks = await rpc('ruh_sales_tasks', { p_who: S.who, p_real: R() }); } catch { } if (S.tab === 'tasks' && !S.form) draw(); };
  const loadReqs = async () => { try { S.reqs = await rpc('ruh_sales_requests'); } catch { } if (S.tab === 'req') draw(); };
  const reloadCard = async () => { if (S.open) { try { S.card = await rpc('ruh_sales_client', { p_id: S.open, p_real: R() }); } catch { } } draw(); };
  const loadX = async () => { try { S.x = await rpc('ruh_sales_extra', { p_real: R() }); LS.put(K('ruh.sales.x'), S.x); } catch { } if (quiet()) draw(); };
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): /sales/clients/client/<id> opens that client; the plain address closes it (Back)
  const onRoute = (e) => { const r = e.detail || {}, it = r.item || []; if (r.app !== 'sales' || !root.isConnected) return;
    if (it[0] === 'p' || it[0] === 'see' || (host && host.owner(r.tab) !== 'sl')) return;   // the other side's screens
    if (it[0] === 'client' && it[1]) { if (S.call || S.form || (S.open === it[1] && (!host || host.cur() === 'sl'))) return; S.tab = 'clients'; S.more = false; if (host) host.show('sl'); return void openClient(it[1]); }
    if (host && host.cur() !== 'sl') { host.show('sl'); S.open = ''; S.card = null; return S.tab !== r.tab && navItems().find((x) => x && x.key === r.tab) ? void goTab(r.tab) : draw(); }   // Back from the order side to this side's list
    if (S.open && !S.call && !S.form) { S.open = ''; S.card = null; draw(); } };
  try { if (window.__ruhSlRoute) removeEventListener('ruh:route', window.__ruhSlRoute); window.__ruhSlRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  if (host) host.reg('sl', { items: navItems, draw: () => draw(),
    tab: (key, arg) => { if (arg.open) { const c = (S.clients || []).find((x) => x.key && x.key === arg.open); S.tab = 'clients'; S.more = false; S.form = null; if (c) openClient(c.id); else { S.open = ''; draw(); } return true; } goTab(key); return true; } });
  draw(); load(); loadX();
  rpc('ruh_sales_nudges').then((n) => { S.nudges = n; if (quiet()) draw(); }).catch(() => {});
  loadClients().then(() => { if ((S.tab === 'clients' || S.tab === 'today' || S.call) && quiet()) draw(); });
  const timer = setInterval(() => { if (!root.querySelector('#slh') || !root.isConnected) return clearInterval(timer); if (quiet()) load(); }, 30000);
}
