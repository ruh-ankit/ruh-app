// Ruh Contacts (Ankit 2 Jan 2027; brief claude/RUH-CONTACTS-BRIEF-2027-01-02.md) — step 1.
// One list of every firm the signed-in person may see (customers, agents, araths, transports, vendors, Ruh team), straight from
// the lists Ruh Central keeps (door ruh_contacts_data — no second copy). Search by name, place, person or number. One firm opens
// with its people and numbers; Call and WhatsApp only open the phone's own apps. A typed number is checked against every list
// (door ruh_contacts_number): saved or not, and under whom.
// GENERAL CONTACTS (Ankit 16:56): people who are not a customer, vendor, agent or supplier — every Ruh person sees them and can add
// one with + (general_form.js). A change keeps the old row on the server; Archive never deletes; a lead can bring one back.
// A PERSON UNDER A FIRM: on a customer, agent, arath, transport or vendor card a person can be added, changed and archived (same form,
// door ruh_contacts_person_save) — only when the server says Contacts is live; in practice the buttons are not shown. Firms themselves are read-only.
// A FIRM WITH NO CARD: + asks what is new (customer, vendor, general contact). A new customer or vendor is saved at once in Contacts' own
// list with a "To complete" mark (door ruh_contacts_todo_save) — never into the lists that orders, bills or payments read. A lead opens
// "Cards to complete", picks the real card once it exists (ruh_contacts_todo_done) and the person moves under it.
// A CUSTOMER'S STRIP AND HISTORY (read-only, door ruh_contacts_firm): due, last order, open orders; then bills, payments, orders, calls and
// follow-ups date by date. The figures are the ones Collections shows (the server reads Collections' own functions); a person who may not
// see Collections gets no due, no payment and no amount — the server does not send them.
import { softly, softSet } from '../../shared/soft.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { viewRealOf } from '../../shared/config.js';
import { pick, lang, t as bookWord } from '../../shared/words.js';
import { topBar, wireMenus, dots } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtName, fmtNum, fmtMoney, fmtDate, fmtQty } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';
import { useLook, head, empty, skel } from '../../shared/list_look.js';
import { icon } from '../../shared/dash.js';
import { postName, tenDigits } from '../../shared/person_card.js';
import { chipsOf, peopleMap, filterRows, isNumber, letterOf, initials, shade, numbersOf, telHref, waHref, showNum, keyOf, formOf, formOfPerson, canHoldPeople, newKinds, formOfTodo, todoRows, daysOld, doneChoices, activityOf, hasStrip, padClean, padMatches, padCanCall, isMobile, CALL_RESULTS, resKey, callNeedsDay, dayAfter, callArgs, callTarget, againDue } from './logic.js';
import { openGeneralForm } from './general_form.js';

const W = {
  en: { title: 'Contacts', padT: 'Dial pad', padPh: 'Type a number', padSave: 'Save this number', padDel: 'Delete', newT: 'New contact', chgT: 'Change contact', general: 'General', g_general: 'General', fNum: 'Number', fMain: 'main', fAddN: '+ Add another number', fName: 'Name', fFirm: 'Firm (if any)', fWork: 'What they do', fCity: 'Place', fMail: 'Email (if any)', fNote: 'Note', saveB: 'Save', chkFree: 'Not saved under anyone else', anyway: 'Save anyway', eNum: 'Check the number', eNoNum: 'Write at least one number', eName: 'Write the name', eMail: 'Check the email', edit: 'Change', arch: 'Archive', archSure: 'Archive this contact? It can be brought back.', restore: 'Bring back', archList: 'Archived', test: 'Test', mail: 'Email', noteW: 'Note', addC: 'Add a contact', by: 'Saved by', addP: '+ Add a person or number', newP: 'New person', chgP: 'Change person', fRole: 'Designation', pickW: 'Pick', people: 'People', eRole: 'Pick the designation', archPSure: 'Archive this person? He stays in the records.', practiceP: 'People can be added when Contacts is live.', find: 'Search name, place or number', customer: 'Customer', agent: 'Agent', arath: 'Arath', transport: 'Transport', vendor: 'Vendor', vagent: 'Vendor agent', staff: 'Ruh team',
    g_customer: 'Customers', g_agent: 'Agents', g_arath: 'Araths', g_transport: 'Transports', g_vendor: 'Vendors', g_vagent: 'Vendor agents', g_staff: 'Ruh team',
    none: 'No contact found', more: 'Show more', back: 'Contacts', call: 'Call', wa: 'WhatsApp', nums: 'Numbers', noNum: 'No number saved yet', firmNo: 'Firm number', via: 'Agent', withW: 'Salesperson',
    waiting: 'Waiting for approval', dueW: 'Due', noDue: 'No dues', over90: 'over 90 days', lastOrd: 'Last order', openOrd: 'Open orders', lastPay: 'Last payment', asOn: 'Dues as on', actT: 'Recent activity', showAll: 'Show all', noAct: 'Nothing yet', k_bill: 'Bill', k_ret: 'Return', k_pay: 'Payment', k_tds: 'TDS', k_order: 'Order', k_call: 'Call', k_follow: 'Follow-up', pickT: 'New contact', pk_customer: 'New customer', pk_vendor: 'New vendor', pk_general: 'General contact', pickHint: 'Firm already here? Open it, then add the person.', newF_customer: 'New customer', newF_vendor: 'New vendor', chgF: 'Change firm', todo: 'To complete', fComp: 'Company name', fPerson: 'Person\'s name', fAgent: 'Agent', noAgent: 'No agent', fAgp: 'Agent\'s person', ownW: 'Owner\'s', likeT: 'Already here. Open it?', eComp: 'Write the company name', ePerson: 'Write the person\'s name', todoList: 'Cards to complete', todoHint: 'Make the card first: customer in Expand, supplier in Purchase. Then pick.', doneB: 'Complete this card', doneT: 'Complete card', doneHint_customer: 'Pick the customer card this firm has become.', doneHint_vendor: 'Pick the supplier card this firm has become.', doneNone: 'No card found. Make the card first, then pick it here.', doneSure: 'Complete into this card? The person moves there.', findCard: 'Find the card', daysW: 'days old', dayW: 'day old', todayW: 'today', ownN: 'Owner\'s number', archFSure: 'Archive this firm? It stays in the records.', backSure: 'Bring this back into the list?', noCard: 'No vendor card yet', chkT: 'This number', chkYes: 'Already saved under', chkNo: 'Not saved anywhere', chkHid: 'Saved under a contact of another team',
    chkBooks: 'Also in the party list from the books', chkSales: 'Sales list', chkFirm: 'Firm number', chkWait: 'Checking…', fail: 'Could not load. Check the internet and try again.', retry: 'Try again', count: 'contacts', callsT: 'Calls', whatT: 'What happened on the call?', r0: 'Order', r1: 'Payment', r2: 'Enquiry', r3: 'Complaint', r4: 'Asked for WhatsApp', r5: 'Asked to call later',
    r6: 'Did not pick up', r7: 'Wrong number', rT: 'Talked', againW: 'Call again on', notCalled: 'I did not call', callsNone: 'No calls yet', mineW: 'Mine', everyW: 'Everyone' },
  hi: { title: 'कॉन्टैक्ट', padT: 'डायल पैड', padPh: 'नंबर लिखें', padSave: 'यह नंबर सेव करें', padDel: 'मिटाएँ', newT: 'नया कॉन्टैक्ट', chgT: 'कॉन्टैक्ट बदलें', general: 'सामान्य', g_general: 'सामान्य', fNum: 'नंबर', fMain: 'मुख्य', fAddN: '+ एक और नंबर जोड़ें', fName: 'नाम', fFirm: 'फर्म (अगर है)', fWork: 'क्या काम करते हैं', fCity: 'जगह', fMail: 'ईमेल (अगर है)', fNote: 'नोट', saveB: 'सेव', chkFree: 'किसी और के नाम सेव नहीं है', anyway: 'फिर भी सेव करें', eNum: 'नंबर जाँचें', eNoNum: 'कम से कम एक नंबर लिखें', eName: 'नाम लिखें', eMail: 'ईमेल जाँचें', edit: 'बदलें', arch: 'आर्काइव', archSure: 'यह कॉन्टैक्ट आर्काइव करें? इसे वापस लाया जा सकता है।', restore: 'वापस लाएँ', archList: 'आर्काइव', test: 'टेस्ट', mail: 'ईमेल', noteW: 'नोट', addC: 'कॉन्टैक्ट जोड़ें', by: 'सेव किया', addP: '+ व्यक्ति या नंबर जोड़ें', newP: 'नया व्यक्ति', chgP: 'व्यक्ति बदलें', fRole: 'पद', pickW: 'चुनें', people: 'लोग', eRole: 'पद चुनें', archPSure: 'इस व्यक्ति को आर्काइव करें? वह रिकॉर्ड में रहेगा।', practiceP: 'कॉन्टैक्ट लाइव होने पर लोग जोड़े जा सकेंगे।', find: 'नाम, जगह या नंबर खोजें', customer: 'ग्राहक', agent: 'एजेंट', arath: 'आढ़त', transport: 'ट्रांसपोर्ट', vendor: 'वेंडर', vagent: 'वेंडर एजेंट', staff: 'रूह टीम',
    g_customer: 'ग्राहक', g_agent: 'एजेंट', g_arath: 'आढ़त', g_transport: 'ट्रांसपोर्ट', g_vendor: 'वेंडर', g_vagent: 'वेंडर एजेंट', g_staff: 'रूह टीम',
    none: 'कोई कॉन्टैक्ट नहीं मिला', more: 'और दिखाएँ', back: 'कॉन्टैक्ट', call: 'कॉल', wa: 'व्हाट्सऐप', nums: 'नंबर', noNum: 'अभी कोई नंबर सेव नहीं', firmNo: 'फर्म का नंबर', via: 'एजेंट', withW: 'सेल्स',
    waiting: 'मंज़ूरी बाकी', dueW: 'बकाया', noDue: 'कोई बकाया नहीं', over90: '90 दिन से ऊपर', lastOrd: 'आख़िरी ऑर्डर', openOrd: 'खुले ऑर्डर', lastPay: 'आख़िरी भुगतान', asOn: 'बकाया इस दिन तक', actT: 'हाल की गतिविधि', showAll: 'सब दिखाएँ', noAct: 'अभी कुछ नहीं', k_bill: 'बिल', k_ret: 'वापसी', k_pay: 'भुगतान', k_tds: 'TDS', k_order: 'ऑर्डर', k_call: 'कॉल', k_follow: 'फ़ॉलो-अप', pickT: 'नया कॉन्टैक्ट', pk_customer: 'नया ग्राहक', pk_vendor: 'नया वेंडर', pk_general: 'सामान्य कॉन्टैक्ट', pickHint: 'जो फर्म यहाँ पहले से है: उसे खोलें, फिर व्यक्ति जोड़ें।', newF_customer: 'नया ग्राहक', newF_vendor: 'नया वेंडर', chgF: 'फर्म बदलें', todo: 'पूरा करना बाकी', fComp: 'कंपनी का नाम', fPerson: 'व्यक्ति का नाम', fAgent: 'एजेंट', noAgent: 'कोई एजेंट नहीं', fAgp: 'एजेंट का व्यक्ति', ownW: 'मालिक का', likeT: 'पहले से यहाँ है। खोलें?', eComp: 'कंपनी का नाम लिखें', ePerson: 'व्यक्ति का नाम लिखें', todoList: 'पूरे करने वाले कार्ड', todoHint: 'पहले कार्ड बनाएँ: ग्राहक Expand में, सप्लायर Purchase में। फिर यहाँ चुनें।', doneB: 'यह कार्ड पूरा करें', doneT: 'कार्ड पूरा करें', doneHint_customer: 'वह ग्राहक कार्ड चुनें जो यह फर्म बन गई है।', doneHint_vendor: 'वह सप्लायर कार्ड चुनें जो यह फर्म बन गई है।', doneNone: 'कार्ड नहीं मिला। पहले कार्ड बनाएँ, फिर यहाँ चुनें।', doneSure: 'इस कार्ड में पूरा करें? व्यक्ति वहाँ चला जाएगा।', findCard: 'कार्ड खोजें', daysW: 'दिन पुराना', dayW: 'दिन पुराना', todayW: 'आज', ownN: 'मालिक का नंबर', archFSure: 'इस फर्म को आर्काइव करें? यह रिकॉर्ड में रहेगी।', backSure: 'इसे सूची में वापस लाएँ?', noCard: 'वेंडर कार्ड अभी नहीं', chkT: 'यह नंबर', chkYes: 'पहले से सेव है', chkNo: 'कहीं सेव नहीं है', chkHid: 'दूसरी टीम के कॉन्टैक्ट में सेव है',
    chkBooks: 'बही की पार्टी सूची में भी है', chkSales: 'सेल्स सूची', chkFirm: 'फर्म का नंबर', chkWait: 'जाँच हो रही है…', fail: 'लोड नहीं हुआ। इंटरनेट देखकर फिर कोशिश करें।', retry: 'फिर कोशिश करें', count: 'कॉन्टैक्ट', callsT: 'कॉल', whatT: 'कॉल पर क्या हुआ?', r0: 'ऑर्डर', r1: 'पेमेंट', r2: 'पूछताछ', r3: 'शिकायत', r4: 'व्हाट्सऐप माँगा', r5: 'बाद में कॉल को कहा',
    r6: 'फ़ोन नहीं उठाया', r7: 'गलत नंबर', rT: 'बात हुई', againW: 'फिर कॉल कब', notCalled: 'मैंने कॉल नहीं किया', callsNone: 'अभी कोई कॉल नहीं', mineW: 'मेरे', everyW: 'सबके' },
  bn: { title: 'কন্টাক্ট', padT: 'ডায়াল প্যাড', padPh: 'নম্বর লিখুন', padSave: 'এই নম্বর সেভ করুন', padDel: 'মুছুন', newT: 'নতুন কন্টাক্ট', chgT: 'কন্টাক্ট বদলান', general: 'সাধারণ', g_general: 'সাধারণ', fNum: 'নম্বর', fMain: 'প্রধান', fAddN: '+ আরও একটি নম্বর যোগ করুন', fName: 'নাম', fFirm: 'ফার্ম (যদি থাকে)', fWork: 'কী কাজ করেন', fCity: 'জায়গা', fMail: 'ইমেল (যদি থাকে)', fNote: 'নোট', saveB: 'সেভ', chkFree: 'অন্য কারও নামে সেভ নেই', anyway: 'তবুও সেভ করুন', eNum: 'নম্বর দেখুন', eNoNum: 'অন্তত একটি নম্বর লিখুন', eName: 'নাম লিখুন', eMail: 'ইমেল দেখুন', edit: 'বদলান', arch: 'আর্কাইভ', archSure: 'এই কন্টাক্ট আর্কাইভ করবেন? এটি ফিরিয়ে আনা যাবে।', restore: 'ফিরিয়ে আনুন', archList: 'আর্কাইভ', test: 'টেস্ট', mail: 'ইমেল', noteW: 'নোট', addC: 'কন্টাক্ট যোগ করুন', by: 'সেভ করেছেন', addP: '+ লোক বা নম্বর যোগ করুন', newP: 'নতুন লোক', chgP: 'লোক বদলান', fRole: 'পদ', pickW: 'বাছুন', people: 'লোকজন', eRole: 'পদ বাছুন', archPSure: 'এই লোককে আর্কাইভ করবেন? তিনি রেকর্ডে থাকবেন।', practiceP: 'কন্টাক্ট লাইভ হলে লোক যোগ করা যাবে।', find: 'নাম, জায়গা বা নম্বর খুঁজুন', customer: 'গ্রাহক', agent: 'এজেন্ট', arath: 'আড়ত', transport: 'ট্রান্সপোর্ট', vendor: 'ভেন্ডর', vagent: 'ভেন্ডর এজেন্ট', staff: 'রুহ টিম',
    g_customer: 'গ্রাহক', g_agent: 'এজেন্ট', g_arath: 'আড়ত', g_transport: 'ট্রান্সপোর্ট', g_vendor: 'ভেন্ডর', g_vagent: 'ভেন্ডর এজেন্ট', g_staff: 'রুহ টিম',
    none: 'কোনো কন্টাক্ট পাওয়া যায়নি', more: 'আরও দেখান', back: 'কন্টাক্ট', call: 'কল', wa: 'হোয়াটসঅ্যাপ', nums: 'নম্বর', noNum: 'এখনও কোনো নম্বর সেভ নেই', firmNo: 'ফার্মের নম্বর', via: 'এজেন্ট', withW: 'সেলস',
    waiting: 'অনুমোদন বাকি', dueW: 'বাকি', noDue: 'কোনো বাকি নেই', over90: '৯০ দিনের বেশি', lastOrd: 'শেষ অর্ডার', openOrd: 'খোলা অর্ডার', lastPay: 'শেষ পেমেন্ট', asOn: 'বাকি এই দিন পর্যন্ত', actT: 'সাম্প্রতিক কাজ', showAll: 'সব দেখান', noAct: 'এখনও কিছু নেই', k_bill: 'বিল', k_ret: 'ফেরত', k_pay: 'পেমেন্ট', k_tds: 'TDS', k_order: 'অর্ডার', k_call: 'কল', k_follow: 'ফলো-আপ', pickT: 'নতুন কন্টাক্ট', pk_customer: 'নতুন ক্রেতা', pk_vendor: 'নতুন ভেন্ডর', pk_general: 'সাধারণ কন্টাক্ট', pickHint: 'যে ফার্ম এখানে আগে থেকেই আছে: সেটি খুলুন, তারপর লোক যোগ করুন।', newF_customer: 'নতুন ক্রেতা', newF_vendor: 'নতুন ভেন্ডর', chgF: 'ফার্ম বদলান', todo: 'সম্পূর্ণ করা বাকি', fComp: 'কোম্পানির নাম', fPerson: 'ব্যক্তির নাম', fAgent: 'এজেন্ট', noAgent: 'কোনো এজেন্ট নেই', fAgp: 'এজেন্টের লোক', ownW: 'মালিকের', likeT: 'আগে থেকেই এখানে আছে। খুলবেন?', eComp: 'কোম্পানির নাম লিখুন', ePerson: 'ব্যক্তির নাম লিখুন', todoList: 'যে কার্ড সম্পূর্ণ করতে হবে', todoHint: 'আগে কার্ড বানান: ক্রেতা Expand-এ, সাপ্লায়ার Purchase-এ। তারপর এখানে বাছুন।', doneB: 'এই কার্ড সম্পূর্ণ করুন', doneT: 'কার্ড সম্পূর্ণ করুন', doneHint_customer: 'এই ফার্ম যে ক্রেতা কার্ড হয়েছে সেটি বাছুন।', doneHint_vendor: 'এই ফার্ম যে সাপ্লায়ার কার্ড হয়েছে সেটি বাছুন।', doneNone: 'কার্ড পাওয়া যায়নি। আগে কার্ড বানান, তারপর এখানে বাছুন।', doneSure: 'এই কার্ডে সম্পূর্ণ করবেন? লোকটি সেখানে চলে যাবে।', findCard: 'কার্ড খুঁজুন', daysW: 'দিন পুরোনো', dayW: 'দিন পুরোনো', todayW: 'আজ', ownN: 'মালিকের নম্বর', archFSure: 'এই ফার্ম আর্কাইভ করবেন? এটি রেকর্ডে থাকবে।', backSure: 'এটি তালিকায় ফিরিয়ে আনবেন?', noCard: 'ভেন্ডর কার্ড এখনও নেই', chkT: 'এই নম্বর', chkYes: 'আগে থেকেই সেভ আছে', chkNo: 'কোথাও সেভ নেই', chkHid: 'অন্য টিমের কন্টাক্টে সেভ আছে',
    chkBooks: 'খাতার পার্টি তালিকাতেও আছে', chkSales: 'সেলস তালিকা', chkFirm: 'ফার্মের নম্বর', chkWait: 'দেখা হচ্ছে…', fail: 'লোড হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।', retry: 'আবার চেষ্টা করুন', count: 'কন্টাক্ট', callsT: 'কল', whatT: 'কলে কী হল?', r0: 'অর্ডার', r1: 'পেমেন্ট', r2: 'খোঁজখবর', r3: 'অভিযোগ', r4: 'হোয়াটসঅ্যাপ চাইলেন', r5: 'পরে কল করতে বললেন',
    r6: 'ফোন ধরেননি', r7: 'ভুল নম্বর', rT: 'কথা হয়েছে', againW: 'আবার কল কবে', notCalled: 'আমি কল করিনি', callsNone: 'এখনও কোনো কল নেই', mineW: 'আমার', everyW: 'সবার' },
};
const L = pick(W);
const PAGE = 80;   // rows drawn at a time; "Show more" brings the next lot
const IC_CALL = '<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
const IC_WA = '<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z"/></svg>';
const IC_PAD = '<svg class="ic" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="5" r="1.7"/><circle cx="12" cy="5" r="1.7"/><circle cx="18" cy="5" r="1.7"/><circle cx="6" cy="11" r="1.7"/><circle cx="12" cy="11" r="1.7"/><circle cx="18" cy="11" r="1.7"/><circle cx="6" cy="17" r="1.7"/><circle cx="12" cy="17" r="1.7"/><circle cx="18" cy="17" r="1.7"/><circle cx="12" cy="22" r="1.4"/></svg>';
const CSS = `.ct-find{display:flex;align-items:center;gap:10px;min-height:50px;border-radius:25px;background:var(--tint);padding:0 16px;color:var(--mute);margin:4px 0 10px}
.ct-find input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:16px;color:var(--ink);min-height:48px;padding:0}
.ct-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}.ct-chips .chip{min-height:40px;font-weight:600}.ct-chips .chip small{font-weight:500;opacity:.8;margin-left:4px}
.ct-cnt,.ct-mut{color:var(--mute);font-size:12.5px;margin:0 0 6px}.ct-mut{margin:0}
.ct-list{display:flex;flex-direction:column;background:var(--card);border-radius:var(--r);overflow:hidden;border:1px solid var(--edge)}
.ct-row{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 14px 8px 0;border:0;border-top:1px solid var(--edge);background:transparent;text-align:left;color:var(--ink);font:inherit;width:100%;cursor:pointer}
.ct-row:first-child{border-top:0}.ct-let{width:34px;text-align:center;font-weight:700;color:var(--maroon);flex:none;font-size:14px}
.ct-av{width:42px;height:42px;border-radius:21px;display:grid;place-items:center;font-weight:700;font-size:14px;flex:none;background:var(--maroon-soft);color:var(--maroon)}
.ct-av.s1{background:var(--gold-soft);color:var(--ink)}.ct-av.s2{background:var(--info-soft);color:var(--info)}.ct-av.s3{background:var(--violet-soft);color:var(--violet)}
.ct-av.big{width:84px;height:84px;border-radius:42px;font-size:28px}
.ct-tx{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}.ct-tx b{font-weight:600;font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ct-tx small{color:var(--mute);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ct-more{margin:12px auto 0;display:block}
.ct-hero{display:flex;flex-direction:column;align-items:center;gap:8px;padding:6px 0 14px;text-align:center}.ct-hero h2{margin:0;font-size:22px;font-weight:600}
.ct-hero small{color:var(--mute);font-size:13px}.ct-hero .st{margin-top:2px}
.ct-acts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}
.ct-act{min-height:64px;border-radius:16px;border:0;background:var(--maroon-soft);color:var(--maroon);font-weight:600;font-size:13.5px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-decoration:none}
.ct-act[aria-disabled=true]{background:var(--tint);color:var(--faint);pointer-events:none}
.ct-card{background:var(--card);border:1px solid var(--edge);border-radius:var(--r);padding:10px 14px;margin:0 0 12px}.ct-card h3{margin:0 0 2px;font-size:13px;font-weight:700}
.ct-num{display:flex;align-items:center;gap:10px;min-height:56px;border-top:1px solid var(--edge)}.ct-num:first-of-type{border-top:0}
.ct-num span{flex:1;min-width:0;display:flex;flex-direction:column}.ct-num span b{font-weight:500;font-size:16px}.ct-num span small{color:var(--mute);font-size:12.5px}
.ct-num a{width:44px;height:44px;border-radius:22px;display:grid;place-items:center;color:var(--maroon);background:var(--maroon-soft);flex:none}
.ct-chk{background:var(--card);border:1px solid var(--edge);border-radius:var(--r);padding:12px 14px;margin:0 0 10px}.ct-chk h3{margin:0 0 4px;font-size:13px;font-weight:700}
.ct-chk .ok{color:var(--green);font-weight:600}.ct-chk .no{color:var(--amber);font-weight:600}.ct-chk button{display:block;width:100%;text-align:left;border:0;background:transparent;font:inherit;color:var(--ink);min-height:44px;padding:4px 0;cursor:pointer}
.ct-chk button small{display:block;color:var(--mute);font-size:12.5px}
.ct-fab{position:fixed;right:18px;bottom:84px;width:58px;height:58px;border-radius:18px;border:0;background:var(--maroon);color:var(--on-brand);font-size:30px;line-height:1;display:grid;place-items:center;box-shadow:var(--shadow);cursor:pointer;z-index:5}
.ct-fab.pad{bottom:152px;background:var(--card);color:var(--maroon);border:1.5px solid var(--edge)}
.ct-pad{max-width:420px;margin:0 auto}.ct-pad #ctpad{width:100%;border:0;border-bottom:2px solid var(--edge);background:transparent;font:inherit;font-size:30px;font-weight:600;text-align:center;color:var(--ink);min-height:60px;padding:6px 0;margin:0 0 8px}
.ct-pad #ctpad:focus{outline:0;border-bottom-color:var(--maroon)}.ct-padhits{height:150px;overflow:auto}
.ct-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 0 12px}
.ct-keys button{min-height:62px;border-radius:16px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);font:inherit;font-size:24px;font-weight:600;cursor:pointer}.ct-keys button:active{background:var(--maroon-soft)}
.ct-keys button[data-del]{color:var(--mute);font-size:20px}.ct-padsave{width:100%;min-height:48px;border-radius:24px;border:1.5px solid var(--edge);background:var(--card);color:var(--maroon);font:inherit;font-weight:600;cursor:pointer;margin:0 0 12px}
.ct-archl{display:block;margin:14px auto 0;border:0;background:transparent;color:var(--mute);min-height:44px;font:inherit;text-decoration:underline;cursor:pointer}
.ct-form{display:flex;flex-direction:column;gap:10px;padding-bottom:24px}.ct-f{display:flex;flex-direction:column;gap:4px}.ct-f>label{font-size:12.5px;font-weight:600;color:var(--mute)}
.ct-f input:not([type=checkbox]){min-height:48px;border-radius:12px;border:1.5px solid var(--edge);background:var(--card);padding:0 14px;font:inherit;font-size:16px;color:var(--ink);width:100%;box-sizing:border-box}
.ct-in{display:flex;gap:8px;align-items:center}.ct-in input[type=tel]{flex:1;min-width:0}.ct-wa{display:flex;align-items:center;gap:6px;min-height:48px;font-size:13px;font-weight:600;color:var(--maroon);flex:none}.ct-wa input{width:22px;height:22px}
.ct-line{font-size:12.5px}.ct-line .ok,.ct-chk .ok{color:var(--green);font-weight:600}.ct-line .no{color:var(--amber);font-weight:600;display:block}
.ct-hit{display:block;width:100%;text-align:left;border:0;background:transparent;font:inherit;color:var(--ink);min-height:44px;padding:4px 0;cursor:pointer}.ct-hit small{display:block;color:var(--mute);font-size:12.5px}.ct-hit.no{color:var(--amber);min-height:0;padding:6px 0;cursor:default}
.ct-addn{align-self:flex-start;border:0;background:transparent;color:var(--maroon);font:inherit;font-weight:600;min-height:44px;padding:0;cursor:pointer}
.ct-err{color:var(--red);font-weight:600;min-height:18px}.ct-saveb{min-height:52px;border-radius:26px;font-size:16px;font-weight:700;width:100%}
.ct-anyway{margin-top:6px;min-height:44px;border-radius:22px;border:1.5px solid var(--amber);background:var(--amber-soft);color:var(--amber);font:inherit;font-weight:600;padding:0 16px;cursor:pointer;width:auto!important}
.ct-btns{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 12px}.ct-btns button{min-height:44px;border-radius:22px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);font:inherit;font-weight:600;padding:0 18px;cursor:pointer}
.ct-kv{display:flex;flex-direction:column;gap:2px;padding:8px 0;border-top:1px solid var(--edge)}.ct-kv:first-of-type{border-top:0}.ct-kv small{color:var(--mute);font-size:12.5px}.ct-kv a{color:var(--maroon)}
.ct-f select{min-height:48px;border-radius:12px;border:1.5px solid var(--edge);background:var(--card);padding:0 12px;font:inherit;font-size:16px;color:var(--ink);width:100%}
.ct-per{display:flex;align-items:center;gap:8px;min-height:56px;border-top:1px solid var(--edge)}.ct-per:first-of-type{border-top:0}.ct-per span{flex:1;min-width:0;display:flex;flex-direction:column}.ct-per span small{color:var(--mute);font-size:12.5px}
.ct-per button{min-height:40px;border-radius:20px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);font:inherit;font-size:13px;font-weight:600;padding:0 12px;cursor:pointer;flex:none}
.ct-pick{display:grid;gap:12px;margin:8px 0 14px}.ct-pick button{min-height:64px;border-radius:16px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);font:inherit;font-size:17px;font-weight:600;text-align:left;padding:0 18px;cursor:pointer}
.ct-todol{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:52px;margin:0 0 10px;padding:0 14px;border-radius:14px;border:1.5px solid var(--gold);background:var(--gold-soft);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
.ct-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin:0 0 12px}.ct-strip div{background:var(--card);border:1px solid var(--edge);border-radius:var(--r);padding:10px 12px;min-width:0}
.ct-strip small{display:block;color:var(--mute);font-size:12px}.ct-strip b{display:block;font-size:17px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.ct-strip i{display:block;font-style:normal;color:var(--amber);font-size:12px}
.ct-act-row{display:flex;gap:10px;align-items:baseline;min-height:44px;padding:6px 0;border-top:1px solid var(--edge)}.ct-act-row:first-of-type{border-top:0}.ct-act-row time{flex:none;width:86px;color:var(--mute);font-size:12.5px}
.ct-act-row span{flex:1;min-width:0}.ct-act-row span small{display:block;color:var(--mute);font-size:12.5px;overflow-wrap:anywhere}.ct-act-row em{flex:none;font-style:normal;font-variant-numeric:tabular-nums;text-align:right}.ct-act-row em.ct-in{color:var(--green)}
.ct-addp{border:0;background:transparent;color:var(--maroon);font:inherit;font-weight:600;min-height:44px;padding:0;cursor:pointer}
.ct-callsl{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:48px;margin:0 0 10px;padding:0 14px;border-radius:14px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
.ct-callsl span{display:flex;align-items:center;gap:8px}
.ct-sheet{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:color-mix(in srgb,var(--ink) 40%,transparent)}
.ct-sheet-in{width:100%;max-width:520px;max-height:100%;overflow:auto;background:var(--card);border-radius:20px 20px 0 0;padding:16px 16px 20px;box-shadow:var(--shadow)}.ct-sheet-in h3{margin:0 0 2px;font-size:18px}
.ct-res{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.ct-res button{min-height:60px;border-radius:14px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);font:inherit;font-size:15px;font-weight:600;padding:4px 8px;cursor:pointer}
.ct-res button.on{border-color:var(--maroon);background:var(--maroon-soft);color:var(--maroon)}
.ct-again{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px}.ct-again input{min-height:44px;border-radius:12px;border:1.5px solid var(--edge);background:var(--card);padding:0 10px;font:inherit;font-size:16px;color:var(--ink)}
.ct-ressave{height:60px;display:flex;align-items:center}.ct-ressave .btn-main{width:100%}
.ct-call{display:flex;gap:10px;align-items:flex-start;width:100%;min-height:56px;padding:8px 0;border:0;border-top:1px solid var(--edge);background:transparent;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.ct-call:first-child{border-top:0}
.ct-call time{flex:none;width:86px;color:var(--mute);font-size:12.5px}.ct-call>span:not(.st){flex:1;min-width:0}.ct-call small{display:block;color:var(--mute);font-size:12.5px;overflow-wrap:anywhere}.ct-call small.ct-due{color:var(--amber);font-weight:600}`;
const look = () => { useLook(); if (typeof document === 'undefined' || document.getElementById('ct-css')) return; const s = document.createElement('style'); s.id = 'ct-css'; s.textContent = CSS; document.head.appendChild(s); };

export function openContacts(root, goHome, me) {
  const R = () => viewRealOf('contacts');   // "Real only" view: TEST rows are left out
  const S = { d: LS.json('ruh.contacts.list'), g: '', q: '', open: '', n: PAGE, err: false, chk: null, chkFor: '', form: null, arch: false, pick: false, todoL: false, done: '', dq: '', fx: {}, fxAt: {}, hall: false, ax: null, pad: null, padNum: '', call: LS.json('ruh.contacts.calling'), res: '', again: '', callsOpen: false, callsAll: false, calls: null, cx: {}, cxAt: {} };   // pad: the number on the dial pad (null = pad closed); padNum: a number carried from the pad into New contact
  let pm = peopleMap(S.d), chkT = 0;
  const staffName = (u) => { const r = ((S.d && S.d.rows) || []).find((x) => x.k === 'staff' && String(x.ref).toLowerCase() === String(u || '').toLowerCase()); return r ? r.n : u; };
  const av = (r, big) => `<span class="ct-av s${shade(r.n)}${big ? ' big' : ''}" aria-hidden="true">${esc(initials(r.n))}</span>`;
  const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const ageOf = (r) => { const n = daysOld(r.at, today()); return n ? fmtNum(n) + ' ' + L(n === 1 ? 'dayW' : 'daysW') : L('todayW'); };
  const subOf = (r) => (r.k === 'general' ? dots(esc(L('general')), esc(r.wk || ''), esc(fmtName(r.fm || '')), esc(fmtName(r.c || '')))
    : dots(esc(L(r.k)), esc(fmtName(r.c || '')), r.wait ? esc(L('waiting')) : '', r.todo ? esc(L('todo')) : ''));
  const testChip = (r) => (r.t ? `<span class="st amber" data-test>${esc(L('test'))}</span>` : '');
  const rowHtml = (r, lt) => `<button class="ct-row" data-open="${esc(keyOf(r))}"><span class="ct-let">${esc(lt)}</span>${av(r)}<span class="ct-tx"><b>${esc(fmtName(r.n))}</b><small>${subOf(r)}</small></span>${testChip(r)}</button>`;

  // the number typed in the search box, checked on the server against every list (people, firm numbers, Sales list)
  const chkHtml = (from = S.q) => {
    const ten = isNumber(from) ? tenDigits(from) : '';
    if (ten.length !== 10) return '';
    const c = S.chkFor === ten ? S.chk : null;
    if (!c) return `<div class="ct-chk" data-chk="wait"><h3>${esc(L('chkT'))} ${esc(showNum(ten))}</h3><span class="ct-mut">${esc(L('chkWait'))}</span></div>`;
    const f = c.found || [], src = (x) => (x.src === 'todo' ? L('todo') : x.src === 'sales' ? L('chkSales') : x.src === 'firm' ? L('chkFirm') : '');
    const who = (x) => dots(esc(L(x.k)), esc(fmtName(x.c || '')), x.person ? esc(fmtName(x.person)) + (x.post ? ' (' + esc(postName(x.post, lang()) || x.post) + ')' : '') : '', esc(src(x)));
    return `<div class="ct-chk" data-chk="${f.length ? 'yes' : c.hidden ? 'hidden' : 'no'}"><h3>${esc(L('chkT'))} ${esc(showNum(ten))}</h3>
      ${f.length ? `<span class="no">${esc(L('chkYes'))}</span>${f.map((x) => `<button data-open="${esc(keyOf(x))}"><b>${esc(fmtName(x.n))}</b><small>${who(x)}</small></button>`).join('')}` : ''}
      ${!f.length && !c.hidden ? `<span class="ok">${esc(L('chkNo'))}</span>` : ''}${c.hidden ? `<div class="no">${esc(L('chkHid'))}</div>` : ''}${c.books ? `<div class="ct-mut">${esc(L('chkBooks'))}</div>` : ''}</div>`;
  };
  const check = (get = () => S.q, after = () => softly('#ctq', draw)) => {
    const ten = isNumber(get()) ? tenDigits(get()) : '';
    if (ten.length !== 10 || S.chkFor === ten) return;
    clearTimeout(chkT);
    chkT = setTimeout(async () => { try { const r = await rpc('ruh_contacts_number', { p: { phone: ten, real: R() } }); if (isNumber(get()) && tenDigits(get()) === ten) { S.chk = r; S.chkFor = ten; after(); } } catch { } }, 350);
  };

  // A CALL AND ITS RESULT: a tap on Call remembers who was called and opens the phone; when the person is back, eight big buttons are waiting.
  // One tap saves ("Asked to call later" asks the day first). The call is kept in the browser, so closing the app does not lose the question.
  const endCall = () => { S.call = null; S.res = ''; S.again = ''; LS.put('ruh.contacts.calling', null); };
  if (S.call && !(Date.now() - (S.call.at || 0) < 12 * 3600e3)) endCall();   // a question left open for over half a day is dropped
  const startCall = (t) => { if (!t || !t.num) return; S.call = { ...t, at: Date.now() }; S.res = ''; S.again = ''; LS.put('ruh.contacts.calling', S.call); };
  const sheetHtml = () => { const c = S.call; if (!c || S.form || S.done) return '';
    return `<div class="ct-sheet" data-sheet role="dialog" aria-label="${esc(L('whatT'))}"><div class="ct-sheet-in"><h3>${esc(L('whatT'))}</h3>
      <div class="ct-mut" data-sheetwho>${dots(c.n ? esc(fmtName(c.n)) : '', c.person ? esc(fmtName(c.person)) : '', esc(showNum(c.num)))}</div>
      <div class="ct-res">${CALL_RESULTS.map((r, i) => `<button type="button" data-res="${i}"${S.res === r ? ' class="on"' : ''}>${esc(L(resKey(r)))}</button>`).join('')}</div>
      <label class="ct-again"><span>${esc(L('againW'))}</span><input id="ctagain" type="date" data-nocalc min="${esc(dayAfter(today()))}" value="${esc(S.again)}" aria-label="${esc(L('againW'))}"></label>
      <div class="ct-ressave">${S.res ? `<button type="button" class="btn-main" data-ressave>${esc(bookWord('save'))}</button>` : ''}</div>
      <button type="button" class="ct-addp" data-nocall>${esc(L('notCalled'))}</button></div></div>`; };
  // THE CALLS LIST: mine, newest first; a lead may switch to everyone's. No amount of any kind is shown here.
  const callsHtml = () => { const d = S.calls && S.calls.ok ? S.calls : null, rows = d ? d.rows || [] : [], t0 = today();
    const line = (c) => { const key = c.k && c.ref ? c.k + '|' + c.ref : '', has = key && ((S.d && S.d.rows) || []).some((x) => keyOf(x) === key), rk = resKey(c.res);
      return `<button type="button" class="ct-call" ${has ? `data-open="${esc(key)}"` : ''} data-callrow="${esc(c.id || '')}"><time>${esc(fmtDate(String(c.at || '').slice(0, 10)))}<br>${esc(String(c.at || '').slice(11, 16))}</time>
        <span><b>${esc(c.n ? fmtName(c.n) : c.ph ? showNum(c.ph) : '–')}</b><small>${dots(esc(rk ? L(rk) : c.res || ''), c.person ? esc(fmtName(c.person)) : '', c.n && c.ph ? esc(showNum(c.ph)) : '', S.callsAll ? esc(fmtName(staffName(c.by))) : '')}</small>
        ${c.again ? `<small${againDue(c.again, t0) ? ' class="ct-due"' : ''} data-again>${esc(L('againW'))}: ${esc(fmtDate(c.again))}</small>` : ''}</span>${c.t ? `<span class="st amber" data-test>${esc(L('test'))}</span>` : ''}</button>`; };
    return head({ back: 'data-callsback', backText: L('back'), title: esc(L('callsT')) })
      + (S.d && S.d.lead ? `<div class="ct-chips" data-callswho><button class="chip${S.callsAll ? '' : ' on'}" data-callsall="0">${esc(L('mineW'))}</button><button class="chip${S.callsAll ? ' on' : ''}" data-callsall="1">${esc(L('everyW'))}</button></div>` : '')
      + (!d ? (S.calls === 'err' ? empty(L('fail'), `<button class="btn-main" data-callsretry>${esc(L('retry'))}</button>`) : skel(4)) : rows.length ? `<div class="ct-card" data-calls>${rows.map(line).join('')}</div>` : empty(L('callsNone'))); };

  // the dial pad: the number in large figures, names from Ruh as it is typed, then Call, WhatsApp, and Save for a number that is new
  const canAddNow = () => !!S.d && ((S.d.groups || []).includes('general') || newKinds(S.d).length > 0);
  const padHitsHtml = () => { const v = S.pad || '';
    if (isNumber(v) && tenDigits(v).length === 10) { const c = S.chkFor === tenDigits(v) ? S.chk : null, fresh = c && !(c.found || []).length && !c.hidden;
      return chkHtml(v) + (fresh && canAddNow() ? `<button type="button" class="ct-padsave" data-padsave>${esc(L('padSave'))}</button>` : ''); }
    const m = padMatches(S.d, pm, v);
    return m.length ? `<div class="ct-chk" data-padm>${m.map((x) => `<button data-open="${esc(x.key)}"><b>${esc(fmtName(x.n))}</b><small>${dots(esc(L(x.k === 'general' ? 'general' : x.k)), x.person ? esc(fmtName(x.person)) : '', esc(showNum(x.num)))}</small></button>`).join('')}</div>` : ''; };
  const padActHtml = () => { const v = S.pad || '', can = padCanCall(v), wa = isMobile(v) ? waHref(v) : '';
    const a = (href, ic, label, attr, out) => `<a class="ct-act" ${attr} ${href ? `href="${esc(href)}"${out ? ' target="_blank" rel="noopener"' : ''}` : 'aria-disabled="true"'}>${ic}${esc(label)}</a>`;
    return `<div class="ct-acts" data-padact>${a(can && telHref(v), IC_CALL, L('call'), 'data-padcall', false)}${a(wa, IC_WA, L('wa'), 'data-padwa', true)}</div>`; };
  const padHtml = () => head({ back: 'data-padback', backText: L('back'), title: esc(L('padT')) }) + `<div class="ct-pad" data-pad>
      <input id="ctpad" type="tel" inputmode="none" autocomplete="off" maxlength="16" data-nocalc value="${esc(S.pad || '')}" placeholder="${esc(L('padPh'))}" aria-label="${esc(L('padT'))}">
      <div class="ct-padhits" data-padhits>${padHitsHtml()}</div>
      <div class="ct-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '0'].map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')}<button type="button" data-del aria-label="${esc(L('padDel'))}" title="${esc(L('padDel'))}">⌫</button></div>
      <div data-padbox>${padActHtml()}</div></div>`;

  const listHtml = () => {
    if (!S.d) return head({ title: esc(L('title')) }) + (S.err ? empty(L('fail'), `<button class="btn-main" data-retry>${esc(L('retry'))}</button>`) : skel(6));
    if (S.arch) { const ar = S.d.archived || [], ax = S.ax && S.ax.ok ? S.ax : null, ap = ax ? ax.people : [], af = ax ? ax.firms : [];   // leads only: general contacts (open one to bring it back), people and to-complete firms (one button each)
      const line = (id, name, sub, attr) => `<div class="ct-per" ${id}><span><b>${esc(fmtName(name))}</b><small>${sub}</small></span><button ${attr}>${esc(L('restore'))}</button></div>`;
      return head({ back: 'data-archback', backText: L('back'), title: esc(L('archList')) }) + (ar.length ? `<div class="ct-list">${ar.map((r) => rowHtml(r, '')).join('')}</div>` : '')
        + (ap.length ? `<div class="ct-card" data-axp><h3>${esc(L('people'))}</h3>${ap.map((q) => line(`data-gonep="${esc(q.id)}"`, q.n, dots(esc(fmtName(q.fn || '')), q.r ? esc(postName(q.r, lang()) || q.r) : '', esc(fmtDate(q.at))), `data-backp="${esc(q.k + '|' + q.ref + '|' + q.id)}"`)).join('')}</div>` : '')
        + (af.length ? `<div class="ct-card" data-axf><h3>${esc(L('todoList'))}</h3>${af.map((r) => line(`data-gonef="${esc(String(r.ref).slice(2))}"`, r.n, dots(esc(L(r.k)), esc(fmtName(r.c || '')), esc(fmtName(r.pn || '')), esc(fmtDate(r.gone))), `data-backf="${esc(r.k + '|' + String(r.ref).slice(2))}"`)).join('')}</div>` : '')
        + (!ax && S.ax !== 'err' ? skel(2) : !ar.length && !ap.length && !af.length ? empty(L('none')) : ''); }
    if (S.pick) return head({ back: 'data-pickback', backText: L('back'), title: esc(L('pickT')) }) + `<div class="ct-pick" data-pick>${newKinds(S.d).map((k) => `<button data-new="${k}">${esc(L('pk_' + k))}</button>`).join('')}
        ${(S.d.groups || []).includes('general') ? `<button data-new="general">${esc(L('pk_general'))}</button>` : ''}</div><div class="ct-mut">${esc(L('pickHint'))}</div>`;
    const todos = todoRows(S.d);
    if (S.todoL) return head({ back: 'data-todoback', backText: L('back'), title: esc(L('todoList')) }) + `<div class="ct-mut" data-todohint>${esc(L('todoHint'))}</div>` + (todos.length ? `<div class="ct-list" data-todolist>${todos.map((r) =>
        `<button class="ct-row" data-open="${esc(keyOf(r))}"><span class="ct-let"></span>${av(r)}<span class="ct-tx"><b>${esc(fmtName(r.n))}</b><small>${dots(esc(L(r.k)), esc(fmtName(r.c || '')), esc(fmtName(staffName(r.by))), esc(ageOf(r)))}</small></span>${testChip(r)}</button>`).join('')}</div>` : empty(L('none')));
    const chips = chipsOf(S.d), rows = filterRows(S.d, pm, S.g, S.q), show = rows.slice(0, S.n); let last = '';
    const canAdd = (S.d.groups || []).includes('general') || newKinds(S.d).length > 0;
    return `<label class="ct-find">${icon('search', 20)}<input id="ctq" type="search" inputmode="search" autocomplete="off" placeholder="${esc(L('find'))}" value="${esc(S.q)}" aria-label="${esc(L('find'))}"></label>
      ${chips.length > 1 ? `<div class="ct-chips">${chips.map((c) => `<button class="chip${S.g === c.g ? ' on' : ''}" data-g="${esc(c.g)}">${esc(c.g ? L('g_' + c.g) : bookWord('all'))}<small>${fmtNum(c.n)}</small></button>`).join('')}</div>` : ''}
      ${chkHtml()}
      <button class="ct-callsl" data-callsl><span>${IC_CALL}${esc(L('callsT'))}</span><span aria-hidden="true">›</span></button>
      ${S.d.lead && todos.length ? `<button class="ct-todol" data-todol><span>${esc(L('todoList'))}</span><b>${fmtNum(todos.length)}</b></button>` : ''}
      ${rows.length ? `<div class="ct-cnt" data-cnt>${fmtNum(rows.length)} ${esc(L('count'))}</div><div class="ct-list">${show.map((r) => { const l = letterOf(r.n), h = rowHtml(r, l === last ? '' : l); last = l; return h; }).join('')}</div>
        ${rows.length > show.length ? `<button class="ct-more" data-more>${esc(L('more'))}</button>` : ''}` : empty(L('none'))}
      ${S.d.lead ? `<button class="ct-archl" data-archl>${esc(L('archList'))}${(S.d.archived || []).length ? ` (${fmtNum(S.d.archived.length)})` : ''}</button>` : ''}
      <button class="ct-fab pad" data-padopen aria-label="${esc(L('padT'))}" title="${esc(L('padT'))}">${IC_PAD}</button>
      ${canAdd ? `<button class="ct-fab" data-add aria-label="${esc(L('addC'))}" title="${esc(L('addC'))}">+</button>` : ''}`;
  };

  const oneHtml = () => {
    const r = ((S.d && S.d.rows) || []).concat((S.d && S.d.archived) || []).find((x) => keyOf(x) === S.open);
    if (!r) return head({ back: 'data-back', backText: L('back'), title: '' }) + empty(L('none'));
    const nums = r.k === 'staff' ? [] : numbersOf(r, pm.get(keyOf(r)) || []), best = nums.find((x) => x.first) || nums[0], bestWa = nums.find((x) => x.wa && waHref(x.num)) || nums.find((x) => waHref(x.num));
    const gen = r.k === 'general', mine = gen && String(r.by || '').toLowerCase() === String((S.d && S.d.me) || '').toLowerCase();
    const sub = gen ? subOf(r) : dots(esc(L(r.k)), esc(fmtName(r.c || '')), r.ag ? esc(L('via')) + ': ' + esc(fmtName(r.ag)) : '', r.sp ? esc(L('withW')) + ': ' + esc(fmtName(staffName(r.sp))) : '');
    const ppl = pm.get(keyOf(r)) || [], live = !!(S.d && S.d.live), me0 = String((S.d && S.d.me) || '').toLowerCase();
    const peopleHtml = !canHoldPeople(r) ? '' : `<div class="ct-card" data-people><h3>${esc(L('people'))}</h3>${ppl.map((q) => `<div class="ct-per" data-per="${esc(q.id)}"><span><b>${esc(fmtName(q.n))}</b>
        <small>${dots(q.r ? esc(postName(q.r, lang()) || q.r) : '', q.em ? esc(q.em) : '')}</small></span>${live ? `<button data-editp="${esc(q.id)}">${esc(L('edit'))}</button>${
        S.d.lead || String(q.by || '').toLowerCase() === me0 ? `<button data-archp="${esc(q.id)}">${esc(L('arch'))}</button>` : ''}` : ''}</div>`).join('')}
      ${live ? `<button class="ct-addp" data-addp>${esc(L('addP'))}</button>` : `<div class="ct-mut" data-practicep>${esc(L('practiceP'))}</div>`}</div>`;
    const kv = (k, v) => (v ? `<div class="ct-kv"><small>${esc(k)}</small>${v}</div>` : '');
    // the strip and the history of a customer: asked for when the customer is opened; the list above shows at once, these fill in
    const fx = hasStrip(r) ? S.fx[keyOf(r)] : null, fxOk = fx && fx.ok, due = fxOk && fx.money ? fx.due || {} : null;
    const stripHtml = !hasStrip(r) ? '' : !fxOk ? (fx === 'err' ? '' : `<div class="ct-strip" data-strip="wait">${skel(1)}</div>`) : `<div class="ct-strip" data-strip>${due ? `<div data-due><small>${esc(L('dueW'))}</small><b>${esc(Number(due.total) > 0 ? fmtMoney(due.total) : L('noDue'))}</b>${
        Number(due.over90) > 0 ? `<i>${esc(fmtMoney(due.over90))} ${esc(L('over90'))}</i>` : ''}</div>` : ''}<div data-lastord><small>${esc(L('lastOrd'))}</small><b>${esc(fx.last_order ? fmtDate(fx.last_order) : '–')}</b></div>
        <div data-openord><small>${esc(L('openOrd'))}</small><b>${fmtNum(fx.open_orders || 0)}</b></div></div>${due && (due.last_paid || due.as_on) ? `<div class="ct-mut" data-dueline>${dots(due.last_paid ? esc(L('lastPay')) + ': ' + esc(fmtDate(due.last_paid)) + (due.last_paid_amt ? ' · ' + esc(fmtMoney(due.last_paid_amt)) : '') : '', due.as_on ? esc(L('asOn')) + ' ' + esc(fmtDate(due.as_on)) : '')}</div>` : ''}`;
    const acts = fxOk ? activityOf(fx) : [], actShow = S.hall ? acts : acts.slice(0, 8);
    const actLine = (a) => dots(a.no ? esc(a.no) : '', a.pcs ? esc(fmtQty(a.pcs, 'pcs')) : '', a.st ? esc(a.kind === 'call' && resKey(a.st) ? L(resKey(a.st)) : a.st) : '', a.by ? esc(fmtName(staffName(a.by))) : '', a.pd ? esc(fmtDate(a.pd)) : '');
    const histHtml = !fxOk ? '' : `<div class="ct-card" data-acts><h3>${esc(L('actT'))}</h3>${acts.length ? actShow.map((a) => `<div class="ct-act-row" data-act="${a.kind}"><time>${esc(fmtDate(a.d))}</time><span><b>${esc(L('k_' + a.kind))}</b>
        <small>${actLine(a)}${a.note ? (actLine(a) ? ' · ' : '') + esc(a.note) : ''}</small></span>${a.amt != null && a.amt !== 0 ? `<em${a.cr ? ' class="ct-in"' : ''}>${esc(fmtMoney(a.amt))}</em>` : ''}</div>`).join('')
        + (acts.length > actShow.length ? `<button class="ct-addp" data-hall>${esc(L('showAll'))} (${fmtNum(acts.length)})</button>` : '') : `<div class="ct-mut" data-noact>${esc(L('noAct'))}</div>`}</div>`;
    // the calls made to a firm that has no strip (a vendor, agent, arath, transport, general contact, a firm with no card yet)
    const cx = !hasStrip(r) && r.k !== 'staff' ? S.cx[keyOf(r)] : null, cxRows = cx && cx.ok ? cx.rows || [] : [];
    const fcallsHtml = !cxRows.length ? '' : `<div class="ct-card" data-fcalls><h3>${esc(L('callsT'))}</h3>${cxRows.slice(0, 20).map((c) => `<div class="ct-act-row" data-fcall><time>${esc(fmtDate(String(c.at || '').slice(0, 10)))}</time>
        <span><b>${esc(resKey(c.res) ? L(resKey(c.res)) : c.res || '')}</b><small>${dots(esc(fmtName(staffName(c.by))), c.person ? esc(fmtName(c.person)) : '', c.again ? esc(L('againW')) + ': ' + esc(fmtDate(c.again)) : '')}</small></span></div>`).join('')}</div>`;
    const mineT = r.todo && String(r.by || '').toLowerCase() === me0;
    const todoHtml = !r.todo ? '' : `<div class="ct-card" data-todo-info>${kv(L('fAgent'), r.ag ? `<span>${esc(fmtName(r.ag))}${r.agp ? ' · ' + esc(fmtName(r.agp)) : ''}</span>` : '')}${kv(L('by'), `<span>${esc(fmtName(staffName(r.by)))} · ${esc(ageOf(r))}</span>`)}</div>
      <div class="ct-btns">${S.d.lead && live && !r.t ? `<button class="btn-main" data-donego>${esc(L('doneB'))}</button>` : ''}${S.d.lead || mineT ? `<button data-editf>${esc(L('edit'))}</button><button data-archf>${esc(L('arch'))}</button>` : ''}</div>`;
    const genHtml = !gen ? '' : `${r.em || r.nt || r.by ? `<div class="ct-card" data-more-info>${kv(L('mail'), r.em ? `<a href="mailto:${esc(r.em)}">${esc(r.em)}</a>` : '')}${kv(L('noteW'), r.nt ? `<span>${esc(r.nt)}</span>` : '')}${kv(L('by'), r.by ? `<span>${esc(fmtName(staffName(r.by)))}</span>` : '')}</div>` : ''}
      <div class="ct-btns">${r.arch ? (S.d.lead ? `<button data-restore>${esc(L('restore'))}</button>` : '') : `<button data-edit>${esc(L('edit'))}</button>${S.d.lead || mine ? `<button data-arch>${esc(L('arch'))}</button>` : ''}`}</div>`;
    const act = (href, ic, label, attr) => `<a class="ct-act" ${attr} ${href ? `href="${esc(href)}"${attr === 'data-wa' ? ' target="_blank" rel="noopener"' : ''}` : 'aria-disabled="true"'}>${ic}${esc(label)}</a>`;
    return head({ back: 'data-back', backText: L('back'), title: '' }) +
      `<div class="ct-hero">${av(r, true)}<h2>${esc(fmtName(r.n))}</h2><small>${sub}</small>${testChip(r)}${r.arch ? `<span class="st">${esc(L('archList'))}</span>` : ''}${r.wait ? `<span class="st amber">${esc(L('waiting'))}</span>` : ''}${r.todo ? `<span class="st amber" data-todo>${esc(L('todo'))}</span>` : ''}${String(r.ref).startsWith('L:') ? `<span class="st">${esc(L('noCard'))}</span>` : ''}</div>
      ${stripHtml}${r.k === 'staff' ? '' : `<div class="ct-acts">${act(best && telHref(best.num), IC_CALL, L('call'), `data-call data-callnum="${esc(best ? best.ten : '')}"`)}${act(bestWa && waHref(bestWa.num), IC_WA, L('wa'), 'data-wa')}</div>
      <div class="ct-card" data-nums><h3>${esc(L('nums'))}</h3>${nums.length ? nums.map((x) => `<div class="ct-num" data-num="${esc(x.ten)}"><span><b>${esc(showNum(x.num))}</b>
          <small>${dots(x.firm ? esc(L('firmNo')) : esc(fmtName(x.person)), x.post ? esc(postName(x.post, lang()) || x.post) : '', x.own ? esc(L('ownN')) : '', x.wa ? esc(L('wa')) : '')}</small></span>
          <a href="${esc(telHref(x.num))}" data-callnum="${esc(x.ten)}" aria-label="${esc(L('call'))} ${esc(showNum(x.num))}">${IC_CALL}</a>${waHref(x.num) ? `<a href="${esc(waHref(x.num))}" target="_blank" rel="noopener" aria-label="${esc(L('wa'))} ${esc(showNum(x.num))}">${IC_WA}</a>` : ''}</div>`).join('')
        : `<div class="ct-mut" data-nonum>${esc(L('noNum'))}</div>`}</div>`}${genHtml}${todoHtml}${peopleHtml}${histHtml}${fcallsHtml}`;
  };

  // COMPLETE A CARD: a lead picks the real card this firm has become
  const doneHtml = () => { const r = ((S.d && S.d.rows) || []).find((x) => keyOf(x) === S.done);
    if (!r) return head({ back: 'data-doneback', backText: L('back'), title: esc(L('doneT')) }) + empty(L('none'));
    const list = doneChoices(S.d, r, S.dq);
    return head({ back: 'data-doneback', backText: L('back'), title: esc(L('doneT')), note: esc(fmtName(r.n)) }) + `<div class="ct-mut" data-donehint>${esc(L('doneHint_' + r.k))} ${esc(L('todoHint'))}</div>
      <label class="ct-find">${icon('search', 20)}<input id="ctdq" type="search" inputmode="search" autocomplete="off" placeholder="${esc(L('findCard'))}" value="${esc(S.dq)}" aria-label="${esc(L('findCard'))}"></label>
      ${list.length ? `<div class="ct-list" data-donelist>${list.map((x) => `<button class="ct-row" data-doneref="${esc(x.ref)}"><span class="ct-let"></span>${av(x)}<span class="ct-tx"><b>${esc(fmtName(x.n))}</b><small>${subOf(x)}</small></span></button>`).join('')}</div>` : empty(L('doneNone'))}`; };

  const draw = () => {
    look();
    softSet(root).innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'cth' }) +
      `<main class="rh-enter ct sl"><i hidden data-route-bare data-route="${S.form ? 'new' : S.done ? 'done' : S.open ? 'f/' + esc(encodeURIComponent(S.open)) : S.pad !== null ? 'pad' : S.callsOpen ? 'calls' : S.arch ? 'archived' : S.pick ? 'pick' : S.todoL ? 'todo' : ''}"></i>${S.form ? '<div data-formbox></div>' : S.done ? doneHtml() : S.open ? oneHtml() : S.pad !== null && S.d ? padHtml() : S.callsOpen && S.d ? callsHtml() : listHtml()}</main>${sheetHtml()}`;
    setTitle('Contacts', S.form ? 'New' : S.open ? 'Contact' : 'List');
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = f; });
    on('#cth', () => goHome());
    on('[data-g]', (e) => { S.g = e.currentTarget.dataset.g; S.n = PAGE; draw(); });
    on('[data-more]', () => { S.n += PAGE * 2; draw(); });
    on('[data-open]', (e) => { S.open = e.currentTarget.dataset.open; S.hall = false; draw(); try { scrollTo(0, 0); } catch { } });
    on('[data-hall]', () => { S.hall = true; draw(); });
    // a customer's strip and history: read once when it is opened, again if that was over a minute ago; the old figures stay on screen meanwhile
    { const r0 = S.open && !S.form && !S.done ? ((S.d && S.d.rows) || []).find((x) => keyOf(x) === S.open) : null, key = r0 && keyOf(r0);
      if (r0 && hasStrip(r0) && S.fx[key] !== 'wait' && (!S.fx[key] || Date.now() - (S.fxAt[key] || 0) > 60000)) { const had = S.fx[key]; if (!had || had === 'err') S.fx[key] = 'wait'; S.fxAt[key] = Date.now();
        rpc('ruh_contacts_firm', { p: { k: r0.k, ref: r0.ref } }).then((d) => { S.fx[key] = d && d.ok ? d : had && had.ok ? had : 'err'; }, () => { S.fx[key] = had && had.ok ? had : 'err'; })
          .then(() => { if (root.isConnected && S.open === key && !S.form && !S.done) draw(); }); } }
    // the calls of a firm with no strip: read when it is opened, again if that was over a minute ago or a call was just saved
    { const r1 = S.open && !S.form && !S.done ? ((S.d && S.d.rows) || []).find((x) => keyOf(x) === S.open) : null, key = r1 && keyOf(r1);
      if (r1 && !hasStrip(r1) && r1.k !== 'staff' && S.cx[key] !== 'wait' && (!S.cx[key] || Date.now() - (S.cxAt[key] || 0) > 60000)) { const had = S.cx[key]; if (!had) S.cx[key] = 'wait'; S.cxAt[key] = Date.now();
        rpc('ruh_contacts_calls', { p: { k: r1.k, ref: r1.ref, real: R() } }).then((d) => { S.cx[key] = d && d.ok ? d : had && had.ok ? had : 'err'; }, () => { S.cx[key] = had && had.ok ? had : 'err'; })
          .then(() => { if (root.isConnected && S.open === key && !S.form && !S.done) draw(); }); } }
    on('[data-back]', () => { S.open = ''; draw(); });
    // Call: the phone's own calling app opens from the link itself; the app only remembers who was called
    on('[data-callnum]', (e) => { const r = cur(), ten = e.currentTarget.dataset.callnum, x = r && numbersOf(r, pm.get(keyOf(r)) || []).find((q) => q.ten === ten); if (r && x) { startCall(callTarget(r, x, null)); setTimeout(() => { if (root.isConnected) draw(); }, 400); } });
    on('[data-callsl]', () => { S.callsOpen = true; S.calls = null; draw(); top(); });
    on('[data-callsback]', () => { S.callsOpen = false; draw(); });
    on('[data-callsall]', (e) => { S.callsAll = e.currentTarget.dataset.callsall === '1'; S.calls = null; draw(); });
    on('[data-callsretry]', () => { S.calls = null; draw(); });
    if (S.callsOpen && !S.open && !S.form && S.pad === null && S.calls === null) { S.calls = 'wait';
      rpc('ruh_contacts_calls', { p: { real: R(), ...(S.callsAll ? { all: true } : {}) } }).then((d) => { S.calls = d && d.ok ? d : 'err'; }, () => { S.calls = 'err'; }).then(() => { if (root.isConnected && S.callsOpen && !S.open && !S.form) draw(); }); }
    const saveCall = async (btn) => { const c = S.call; if (!c || !S.res) return;
      let a; try { a = await save('ruh_contacts_call_save', { p: callArgs(c, S.res, S.again, Date.now()) }, btn); } catch { a = { ok: false, msg: L('fail') }; }
      toast((a && a.msg) || L('fail'), !(a && a.ok));
      if (a && a.ok) { const key = c.k && c.ref ? c.k + '|' + c.ref : ''; endCall(); if (key) { S.fxAt[key] = 0; S.cxAt[key] = 0; } S.calls = null; if (root.isConnected) draw(); } };
    // the question sits outside the page body and is redrawn by itself, so its buttons never move
    const wireSheet = () => { const agBox = root.querySelector('#ctagain'), day = () => { if (agBox) S.again = agBox.value || ''; }; if (agBox) agBox.onchange = day;
      on('[data-res]', (e) => { day(); S.res = CALL_RESULTS[+e.currentTarget.dataset.res];
        if (callNeedsDay(S.res) && !S.again) { S.again = dayAfter(today()); const el = root.querySelector('[data-sheet]'); if (el) { el.outerHTML = sheetHtml(); wireSheet(); } return; }   // the day is asked first: tomorrow is offered, Save keeps it
        saveCall(e.currentTarget); });
      on('[data-ressave]', (e) => { day(); saveCall(e.currentTarget); });
      on('[data-nocall]', () => { endCall(); draw(); }); };
    wireSheet();
    if (S.form) openGeneralForm(root.querySelector('[data-formbox]'), { L, d: S.d, f: S.form.f, firm: S.form.firm, todo: S.form.todo, num: S.form.num || '', real: R(),
      onBack: () => { S.form = null; draw(); }, onOpen: (k) => { S.form = null; S.arch = false; S.pick = false; S.open = k; draw(); },
      onDone: async (id) => { const firm = S.form.firm, td = S.form.todo; S.form = null; S.pick = false; S.open = td ? td.k + '|T:' + id : firm ? keyOf(firm) : 'general|' + id; await load(true); draw(); } });
    const top = () => { try { scrollTo(0, 0); } catch { } };
    on('[data-add]', () => { S.padNum = ''; if (newKinds(S.d).length) S.pick = true; else S.form = { f: null }; draw(); top(); });
    on('[data-pickback]', () => { S.pick = false; S.padNum = ''; draw(); });
    on('[data-new]', (e) => { const k = e.currentTarget.dataset.new, num = S.padNum; S.padNum = ''; S.form = k === 'general' ? { f: null, num } : { f: null, todo: { k }, num }; draw(); top(); });
    // the dial pad: only the number box, the names under it and the two buttons change on a key; the keys themselves stay put
    on('[data-padopen]', () => { S.pad = ''; draw(); top(); });
    on('[data-padback]', () => { S.pad = null; draw(); });
    const padBox = root.querySelector('#ctpad');
    if (padBox) {
      const openHit = () => root.querySelectorAll('[data-padhits] [data-open]').forEach((b) => { b.onclick = (e) => { S.open = e.currentTarget.dataset.open; S.hall = false; draw(); top(); }; });
      const saveHit = () => root.querySelectorAll('[data-padsave]').forEach((b) => { b.onclick = () => { const num = S.pad || ''; S.pad = null; if (newKinds(S.d).length) { S.padNum = num; S.pick = true; } else S.form = { f: null, num }; draw(); top(); }; });
      const callHit = () => root.querySelectorAll('[data-padcall][href]').forEach((b) => { b.onclick = () => { const v = S.pad || '';
        startCall(callTarget(null, { num: v }, isNumber(v) && S.chkFor === tenDigits(v) ? S.chk : null)); setTimeout(() => { if (root.isConnected) draw(); }, 400); }; });
      const fresh = () => { const h = root.querySelector('[data-padhits]'), a = root.querySelector('[data-padbox]'); if (!h || !a || S.pad === null) return;
        h.innerHTML = padHitsHtml(); a.innerHTML = padActHtml(); openHit(); saveHit(); callHit(); check(() => S.pad || '', fresh); };
      const put = (v) => { S.pad = padClean(v); if (padBox.value !== S.pad) padBox.value = S.pad; fresh(); };
      root.querySelectorAll('[data-key]').forEach((b) => { b.onclick = () => put((S.pad || '') + b.dataset.key); });
      on('[data-del]', () => put((S.pad || '').slice(0, -1)));
      padBox.oninput = () => put(padBox.value);
      saveHit(); callHit(); check(() => S.pad || '', fresh);
    }
    on('[data-todol]', () => { S.todoL = true; draw(); top(); });
    on('[data-todoback]', () => { S.todoL = false; draw(); });
    on('[data-donego]', () => { S.done = S.open; S.dq = ''; draw(); top(); });
    on('[data-doneback]', () => { S.done = ''; draw(); });
    on('[data-doneref]', async (e) => { const r = ((S.d && S.d.rows) || []).find((x) => keyOf(x) === S.done), btn = e.currentTarget; if (!r || !(await sure(L('doneSure')))) return;
      let a; try { a = await save('ruh_contacts_todo_done', { p: { id: String(r.ref).slice(2), ref: btn.dataset.doneref } }, btn); } catch { a = { ok: false, msg: L('fail') }; }
      toast((a && a.msg) || L('fail'), !(a && a.ok)); if (a && a.ok) { S.done = ''; S.todoL = false; S.open = r.k + '|' + btn.dataset.doneref; await load(true); draw(); top(); } });
    const dq = root.querySelector('#ctdq');
    if (dq) dq.oninput = () => { S.dq = dq.value; softly('#ctdq', draw); const n = root.querySelector('#ctdq'); if (n && n !== dq) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } };
    on('[data-archl]', () => { S.arch = true; S.ax = null; draw(); });
    // the archived people and to-complete firms are read when a lead opens the Archived list
    if (S.arch && !S.open && !S.form && S.ax === null) { S.ax = 'wait';
      rpc('ruh_contacts_archived', { p: { real: R() } }).then((d) => { S.ax = d && d.ok ? d : 'err'; }, () => { S.ax = 'err'; }).then(() => { if (root.isConnected && S.arch && !S.open && !S.form) draw(); }); }
    const bringBack = async (btn, fn, args, openKey) => { if (!(await sure(L('backSure')))) return;
      let a; try { a = await save(fn, { p: args }, btn); } catch { a = { ok: false, msg: L('fail') }; }
      toast((a && a.msg) || L('fail'), !(a && a.ok)); if (a && a.ok) { S.ax = null; S.arch = false; S.open = openKey; await load(true); draw(); try { scrollTo(0, 0); } catch { } } };
    on('[data-backp]', (e) => { const [k, ref, id] = e.currentTarget.dataset.backp.split('|'); bringBack(e.currentTarget, 'ruh_contacts_person_restore', { k, ref, id }, k + '|' + ref); });
    on('[data-backf]', (e) => { const [k, id] = e.currentTarget.dataset.backf.split('|'); bringBack(e.currentTarget, 'ruh_contacts_todo_restore', { id }, k + '|T:' + id); });
    on('[data-archback]', () => { S.arch = false; draw(); });
    const cur = () => ((S.d && S.d.rows) || []).concat((S.d && S.d.archived) || []).find((x) => keyOf(x) === S.open);
    on('[data-edit]', () => { const r = cur(); if (r) { S.form = { f: formOf(r) }; draw(); } });
    on('[data-editf]', () => { const r = cur(); if (r) { S.form = { f: formOfTodo(r), todo: { k: r.k } }; draw(); top(); } });
    on('[data-archf]', async (e) => { const r = cur(), btn = e.currentTarget; if (!r || !(await sure(L('archFSure')))) return;
      let a; try { a = await save('ruh_contacts_todo_archive', { p: { id: String(r.ref).slice(2) } }, btn); } catch { a = { ok: false, msg: L('fail') }; }
      toast((a && a.msg) || L('fail'), !(a && a.ok)); if (a && a.ok) { S.open = ''; await load(true); draw(); } });
    const arch = async (btn, back) => { const r = cur(); if (!r) return; if (!back && !(await sure(L('archSure')))) return;
      let a; try { a = await save('ruh_contacts_general_archive', { p: { id: r.ref, ...(back ? { restore: true } : {}) } }, btn); } catch { a = { ok: false, msg: L('fail') }; }
      toast((a && a.msg) || L('fail'), !(a && a.ok)); if (a && a.ok) { if (!back) { S.open = ''; } S.arch = false; await load(true); draw(); } };
    on('[data-addp]', () => { const r = cur(); if (r) { S.form = { f: null, firm: r }; draw(); try { scrollTo(0, 0); } catch { } } });
    on('[data-editp]', (e) => { const r = cur(), q = r && (pm.get(keyOf(r)) || []).find((x) => x.id === e.currentTarget.dataset.editp); if (q) { S.form = { f: formOfPerson(q), firm: r }; draw(); try { scrollTo(0, 0); } catch { } } });
    on('[data-archp]', async (e) => { const r = cur(), btn = e.currentTarget; if (!r || !(await sure(L('archPSure')))) return;
      let a; try { a = await save('ruh_contacts_person_archive', { p: { k: r.k, ref: r.ref, id: btn.dataset.archp } }, btn); } catch { a = { ok: false, msg: L('fail') }; }
      toast((a && a.msg) || L('fail'), !(a && a.ok)); if (a && a.ok) { await load(true); draw(); } });
    on('[data-arch]', (e) => arch(e.currentTarget, false));
    on('[data-restore]', (e) => arch(e.currentTarget, true));
    on('[data-retry]', () => { S.err = false; draw(); load(); });
    const q = root.querySelector('#ctq');
    if (q) q.oninput = () => { S.q = q.value; S.n = PAGE; softly('#ctq', draw); const n = root.querySelector('#ctq'); if (n && n !== q) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } check(); };
  };
  const load = async (quiet) => {
    try { const d = await rpc('ruh_contacts_data', { p: { real: R() } }); if (d && d.ok) { const same = JSON.stringify(d) === JSON.stringify(S.d); S.d = d; pm = peopleMap(d); S.err = false; LS.put('ruh.contacts.list', d); if (same || quiet) return; } else S.err = !S.d; }
    catch { S.err = !S.d; }
    if (root.isConnected && !quiet && !S.form && !S.done) softly('#ctq', draw);   // never redraw under a form that is being filled, or under the card picker
  };
  // every screen has its own link: /contacts/-/f/<group|ref> opens that firm; the plain address is the list
  const onRoute = (e) => { const r = e.detail || {}, it = r.item || [], st = it[0] || ''; if (r.app !== 'contacts' || !root.isConnected) return;
    if ((S.form && st === 'new') || (S.done && st === 'done')) return;
    const want = st === 'f' && it[1] ? it[1] : '', arch = st === 'archived', pick = st === 'pick', todoL = st === 'todo', pad = st === 'pad', calls = st === 'calls';
    if (!S.form && !S.done && want === S.open && (want || (arch === S.arch && pick === S.pick && todoL === S.todoL && pad === (S.pad !== null) && calls === S.callsOpen))) return;
    S.form = null; S.done = ''; S.arch = arch; S.pick = pick; S.todoL = todoL; S.open = want; if (!want) { S.pad = pad ? (S.pad || '') : null; if (calls && !S.callsOpen) S.calls = null; S.callsOpen = calls; } draw(); };
  try { if (window.__ruhCtRoute) removeEventListener('ruh:route', window.__ruhCtRoute); window.__ruhCtRoute = onRoute; if (window.__ruhCtTick) clearInterval(window.__ruhCtTick); } catch { }
  addEventListener('ruh:route', onRoute);
  // back from the phone's calling app: the moment is kept (the talk time is counted up to it) and the result buttons show
  const onVis = () => { if (document.hidden || !root.isConnected || !S.call || S.call.back) return; S.call.back = Date.now(); LS.put('ruh.contacts.calling', S.call); if (!S.form && !S.done) draw(); };
  try { if (window.__ruhCtVis) document.removeEventListener('visibilitychange', window.__ruhCtVis); window.__ruhCtVis = onVis; document.addEventListener('visibilitychange', onVis); } catch { }
  // smart refresh: the saved list shows at once; a fresh copy is read on open and every 30 seconds while the screen is in view
  try { window.__ruhCtTick = setInterval(() => { if (!root.isConnected || !root.querySelector('.ct')) return clearInterval(window.__ruhCtTick); if (!document.hidden) load(); }, 30000); } catch { }
  draw(); load();
}
