// Sales (rulebook "Rulebook – Sales" + PRE-ORDER + COLLECTIONS; server build 30 Nov 2026 night, parallel run = TEST).
// Today (callbacks → retries / Try WhatsApp → due, mine first, A first; done today below) · Call opens the phone dialer and the app
// remembers the call; when the person comes back: one of 6 outcomes (+ chips / call-back day), talk time = time away − 15 s.
// Clients (add, look-alike + phone checks, card, report mistake, Super Admin edit / archive, give many to one person) · Follow-ups ·
// Corrections · Back in stock · Team (targets, numbers). Nothing is sent by the app: Call and WhatsApp only open the phone's own apps.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtTime } from '../../shared/format.js';
import { toast, sure } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';
import { viewReal } from '../../shared/config.js';

const OUT = ['Talked', 'No answer', 'Busy', 'Switched off', 'Call later', 'Wrong number'];
const CHIPS = ['Wants photos', 'Wants rates', 'Check stock', 'Will order', 'Complaint', 'Visit planned', 'Not now'];
const DAYS = [['Tomorrow', 1], ['2 days', 2], ['1 week', 7], ['2 weeks', 14], ['1 month', 30]];
const FIX = ['Name', 'City', 'Phone 1', 'Phone 2', 'Phone 3', 'Contact Person', 'Agent', 'Other'];
const W = {
  en: { title: 'Sales', today: 'Today', clients: 'Clients', tasks: 'Follow-ups', team: 'Team', req: 'Corrections', call: 'Call', wa: 'WhatsApp',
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
    tg: 'Targets', perDay: 'Calls a day', month: 'Month target', sold: 'Sold this month', set: 'Set', tried: 'Tried', talked: 'Talked', real: 'Real talks', connect: 'Connect',
    p_today: 'Today', p_week: '7 days', p_month: 'This month', avg: 'Avg talk', conv: 'Orders after talk', lateA: 'A clients late', given: 'Clients', h1: 'Tap Call. After the call, tap what happened.' },
  hi: { title: 'सेल्स', today: 'आज', clients: 'क्लाइंट', tasks: 'फ़ॉलो-अप', team: 'टीम', req: 'सुधार', call: 'कॉल', wa: 'व्हाट्सऐप',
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
    tg: 'लक्ष्य', perDay: 'रोज़ कॉल', month: 'महीने का लक्ष्य', sold: 'इस महीने बिका', set: 'बदलें', tried: 'कोशिश', talked: 'बात', real: 'असली बात', connect: 'जुड़े',
    p_today: 'आज', p_week: '7 दिन', p_month: 'इस महीने', avg: 'औसत बात', conv: 'बात के बाद ऑर्डर', lateA: 'A क्लाइंट देर से', given: 'क्लाइंट', h1: 'कॉल दबाएँ। कॉल के बाद बताएँ क्या हुआ।' },
  bn: { title: 'সেলস', today: 'আজ', clients: 'ক্লায়েন্ট', tasks: 'ফলো-আপ', team: 'টিম', req: 'সংশোধন', call: 'কল', wa: 'হোয়াটসঅ্যাপ',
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
    tg: 'লক্ষ্য', perDay: 'দিনে কল', month: 'মাসের লক্ষ্য', sold: 'এই মাসে বিক্রি', set: 'বদলান', tried: 'চেষ্টা', talked: 'কথা', real: 'আসল কথা', connect: 'সংযোগ',
    p_today: 'আজ', p_week: '৭ দিন', p_month: 'এই মাসে', avg: 'গড় কথা', conv: 'কথার পরে অর্ডার', lateA: 'A ক্লায়েন্ট দেরি', given: 'ক্লায়েন্ট', h1: 'কল চাপুন। কলের পরে কী হল চাপুন।' },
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
const istDay = (v) => { const t = new Date(v); return isNaN(t) ? String(v || '').slice(0, 10) : new Date(t.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10); };   // dates in India time
const plusDays = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);

export function openSales(root, goHome, me) {
  const R = () => viewReal(), K = (k) => k + (R() ? '.real' : '');   // Real only view: no TEST rows anywhere; own saved copy per view
  const S = { d: LS.json(K('ruh.sales')), clients: LS.json(K('ruh.sales.clients')), tab: 'today', q: '', open: '', card: null, team: null, tg: null, setU: '',
    call: LS.json('ruh.sales.calling'), out: '', chips: [], cb: '', showDone: false, inc: false, form: null, sel: null, who: '', tasks: null, reqs: null, nudges: null, range: 'today' };
  if (S.call && Date.now() - S.call.at > 3 * 3600e3) { S.call = null; LS.put('ruh.sales.calling', null); }
  const D = () => S.d || { me: {}, list: [], tasks: [], done: [], people: [], types: [], task_types: [] };
  const allC = () => [...(D().list || []), ...(D().done || []), ...(S.clients || [])];
  const nameOf = (id) => (allC().find((c) => c.id === id) || {}).n || id;
  const startCall = (id, phone, wa) => { S.call = { id, phone, at: Date.now(), dir: S.inc ? 'In' : 'Out', wa: !!wa }; S.out = ''; S.chips = []; S.cb = ''; S.inc = false; LS.put('ruh.sales.calling', S.call); };
  const why = (x) => (x.why === 'callback' ? statusChip(L('callback'), 'amber') : x.why === 'retry' ? statusChip(`${L('retry')} ${x.tries}/${D().max_tries || 3}`, 'amber')
    : x.why === 'wa' ? statusChip(L('waTry'), 'red') : '');
  const callBtn = (id, p, main = true) => (p ? `<a class="btn${main ? ' btn-main' : ''}" style="${LB}" href="${esc(tel(p))}" data-dial="${esc(id)}|${esc(p)}">${esc(main ? L('call') : p)}</a>` : statusChip(L('noPhone'), 'red'));
  const waBtn = (id, p, n, main) => (p ? `<a class="btn${main ? ' btn-main' : ''}" style="${LB}" target="_blank" rel="noopener" href="${esc(waLink(p, hello(n)))}" data-wa="${esc(id)}|${esc(p)}">${esc(L('wa'))}</a>` : '');

  // ---------- call outcome (after the dialer) ----------
  const callHtml = () => {
    const c = S.call, mins = Math.floor((Date.now() - c.at) / 60000);
    return `<section class="card"><h3>${esc(fmtName(nameOf(c.id)))}</h3><div class="muted">${esc(dots(c.phone, fmtTime(new Date(c.at)), `${mins} ${L('min')}`, c.dir === 'In' ? L('inc') : ''))}</div>
      ${S.out === 'Talked' ? `<b>${esc(L('said'))}</b><div class="rp-row">${CHIPS.map((x) => `<button class="chip${S.chips.includes(x) ? ' on' : ''}" data-chip="${esc(x)}">${esc(L(x))}</button>`).join('')}</div>`
      : S.out === 'Call later' ? `<b>${esc(L('when'))}</b><div class="rp-row">${DAYS.map(([k, n]) => `<button class="chip${S.cb === plusDays(n) ? ' on' : ''}" data-cbd="${esc(plusDays(n))}">${esc(L(k))}</button>`).join('')}</div>
        <input id="cb" type="date" min="${esc(plusDays(1))}" value="${esc(S.cb)}">`
      : `<b>${esc(L('what'))}</b><div class="row2">${OUT.map((o) => `<button class="chip big" style="min-height:56px;font-size:15px" data-out="${esc(o)}">${esc(L(o))}</button>`).join('')}</div>`}
      <div class="row2">${S.out ? `<button data-oback>← ${esc(L('back'))}</button><button class="btn-main big" data-lsave${S.out === 'Call later' && !S.cb ? ' disabled' : ''}>${esc(L('save'))}</button>`
        : `<button data-ccancel>${esc(L('cancel'))}</button>`}</div></section>`;
  };
  // ---------- Clients (rows are also the pick list for an incoming call) ----------
  const clientRows = (main) => { const q = S.q.trim().toLowerCase();
    return (S.clients || []).filter((c) => !q || `${c.n} ${c.city || ''} ${c.phone || ''} ${c.agent || ''}`.toLowerCase().includes(q)).slice(0, 60).map((c) => listCard({
      title: S.sel ? `<label class="lc-t"><input type="checkbox" data-pick="${esc(c.id)}"${S.sel.has(c.id) ? ' checked' : ''}> ${esc(fmtName(c.n))}</label>` : `<button class="lc-t" data-open="${esc(c.id)}">${esc(fmtName(c.n))}</button>`,
      status: statusChip(c.grade) + (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.test ? statusChip(L('test'), 'amber') : ''), main: main ? main(c) : '',
      sub: dots(esc(fmtName(c.city || '')), c.agent ? `${esc(L('agent'))} ${esc(fmtName(c.agent))}` : '', c.to ? esc(fmtName(c.to)) : '', c.s12 ? M(c.s12) : '',
        c.o90 ? `<span class="bad">${esc(L('o90'))} ${M(c.o90)}</span>` : '', c.due ? `${esc(L('due'))} ${esc(fmtDate(c.due))}` : '') })).join('') || `<div class="card muted">${esc(L('none'))}</div>`; };
  // ---------- Today ----------
  const todayHtml = () => {
    if (S.inc) return `<button data-back>← ${esc(L('back'))}</button><input id="sq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">${clientRows((c) => `<button class="btn" data-incpick="${esc(c.id)}">${esc(L('call'))}</button>`)}`;
    const d = D(), done = d.done || [];
    return `<div class="stats"><div class="stat"><span>${esc(L('calls'))}</span><b>${fmtNum(d.calls_today || 0)} / ${fmtNum(d.target || 10)}</b>${(d.calls_today || 0) >= (d.target || 10) ? statusChip(L('met'), 'green') : ''}</div>
        <div class="stat"><span>${esc(L('due'))}</span><b>${fmtNum((d.list || []).length)}</b></div></div>
      ${(d.list || []).map((x) => listCard({ title: `<b>${esc(fmtName(x.n))}</b>`, status: why(x) + statusChip(x.grade),
        main: x.why === 'wa' ? (waBtn(x.id, x.phone, x.n, true) || callBtn(x.id, x.phone)) : callBtn(x.id, x.phone),
        menu: menu('t' + x.id, [x.why === 'wa' && x.phone ? { html: callBtn(x.id, x.phone, false) } : null, x.phone2 ? { html: callBtn(x.id, x.phone2, false) } : null,
          x.phone3 ? { html: callBtn(x.id, x.phone3, false) } : null, x.why !== 'wa' && x.phone ? { html: waBtn(x.id, x.phone, x.n) } : null]),
        sub: dots(esc(fmtName(x.city || '')), x.agent ? `${esc(L('agent'))} ${esc(fmtName(x.agent))}` : '', x.s12 ? M(x.s12) : '', x.last_order ? `${esc(L('lastOrder'))} ${esc(fmtDate(x.last_order))}` : '') })).join('')
        || `<div class="card muted">${esc(L('none'))}</div>`}
      ${d.me.calls ? `<button data-inc>${esc(L('inc'))}</button>` : ''}
      ${done.length ? `<button data-showdone>${esc(L('done'))} · ${fmtNum(done.length)} ${S.showDone ? '▴' : '▾'}</button>${S.showDone ? done.map((x) => listCard({ title: esc(fmtName(x.n)), status: statusChip(x.grade), main: callBtn(x.id, x.phone, false), sub: esc(fmtName(x.city || '')) })).join('') : ''}` : ''}
      ${howTo(esc(L('h1')))}`;
  };
  const cardHtml = () => {
    const row = (S.clients || []).find((x) => x.id === S.open) || {}, k = S.card && S.card.ok !== false ? S.card : null, A = (x) => x || [];
    const c = { ...row, ...((k && k.client) || {}) }, ph = c.phones || [row.phone].filter(Boolean);
    const sec = (h, rows) => `<section class="card"><h3>${esc(h)}</h3>${rows || `<p class="muted">${esc(L('none'))}</p>`}</section>`;
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(fmtName(c.n || ''))} ${row.grade ? statusChip(row.grade) : ''}${row.hold ? statusChip(L('hold'), 'amber') : ''}${c.test ? statusChip(L('test'), 'amber') : ''}${c.status === 'Archived' ? statusChip(L('archived'), 'red') : ''}
        ${menu('card', [D().me.calls ? { label: L('addFu'), attr: 'data-fform' } : null, D().me.calls ? { label: L('fix'), attr: 'data-xform' } : null,
          k && k.can_edit ? { label: L('edit'), attr: 'data-cedit' } : null, k && k.can_edit ? { label: c.status === 'Archived' ? L('restore') : L('archive'), attr: 'data-carch', bad: c.status !== 'Archived' } : null])}</h3>
      <div class="muted">${esc(dots(fmtName(c.city || ''), c.type ? L(c.type) : '', c.contact ? `${L('contact')} ${fmtName(c.contact)}` : '', c.agent ? `${L('agent')} ${fmtName(c.agent)}` : '',
        `${L('to')} ${c.to ? fmtName(c.to) : L('free')}`, c.every ? `${L('every')} ${c.every} ${L('days')}` : ''))}</div>${c.note ? `<div class="muted">${esc(c.note)}</div>` : ''}
      <div class="stats"><div class="stat"><span>${esc(L('s12'))}</span><b>${M(row.s12 || 0)}</b></div>${row.o90 ? `<div class="stat"><span>${esc(L('o90'))}</span><b class="bad">${M(row.o90)}</b></div>` : ''}</div>
      <div class="rp-row">${ph.map((p, i) => callBtn(c.id, p, i === 0)).join('')}${ph[0] ? waBtn(c.id, ph[0], c.n) : ''}</div></section>
      ${k ? sec(L('tasks'), A(k.tasks).map((t) => `<div class="ag-todo">${esc(dots(L(t.title) || t.title, fmtName(t.owner || ''), fmtDate(t.due)))} ${t.test ? `<button data-tdone="${esc(t.id)}">${esc(L('ok'))}</button>` : ''}</div>`).join(''))
        + sec(L('callsH'), A(k.calls).map((x) => `<div class="ag-todo">${esc(dots(fmtDate(istDay(x.at)), x.by, L(x.outcome) || x.outcome, x.sec ? `${Math.round(x.sec / 60)} ${L('min')}` : '', (x.chips || []).map((h) => L(h)).join(', '), x.summary || ''))}${x.test ? ' ' + statusChip(L('test'), 'amber') : ''}</div>`).join(''))
        + sec(L('bills'), A(k.bills).map((b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill))} · ${M(b.amount)} · ${fmtNum(b.qty)} pcs</div>`).join(''))
        + (A(k.app_orders).length ? sec(L('app'), A(k.app_orders).map((o) => `<div class="ag-todo">${esc(dots(fmtDate(istDay(o.date)), o.no, o.pcs ? fmtNum(o.pcs) + ' pcs' : '', o.status))}</div>`).join('')) : '') : ''}`;
  };
  const clientsHtml = () => { const d = D();
    return `<div class="rp-row"><input id="sq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">${d.me.calls ? `<button class="btn-main" data-cform>${esc(L('add'))}</button>` : ''}
      ${d.me.assign ? `<button data-selmode>${esc(S.sel ? L('cancel') : L('select'))}</button>` : ''}</div>
      ${S.sel ? `<div class="card rp-row"><b>${fmtNum(S.sel.size)}</b><select id="giveto">${opt('', L('free'))}${(d.people || []).map((p) => opt(p.u, fmtName(p.n))).join('')}</select>
        <button class="btn-main" data-give${S.sel.size ? '' : ' disabled'}>${esc(L('give'))}</button></div>` : ''}${clientRows()}`; };
  // ---------- forms ----------
  const formHtml = () => {
    const f = S.form, v = f.v || {}, d = D();
    if (f.kind === 'client') return `<button data-fback>← ${esc(L('back'))}</button><section class="card"><h3>${esc(v.id ? L('edit') : L('add'))}</h3>
      ${box('f_name', L('name'), v.n)}${box('f_p1', L('phone1'), (v.phones || [])[0], 'tel', ' inputmode="numeric"')}${box('f_city', L('city'), v.city)}
      <label>${esc(L('type'))}<select id="f_type">${opt('', '–', v.type)}${(d.types || []).map((t) => opt(t, L(t) || t, v.type)).join('')}</select></label>
      ${box('f_contact', L('contact'), v.contact)}${box('f_p2', L('phone2'), (v.phones || [])[1], 'tel', ' inputmode="numeric"')}${box('f_p3', L('phone3'), (v.phones || [])[2], 'tel', ' inputmode="numeric"')}
      ${box('f_agent', L('agent'), v.agent)}
      ${d.me.assign ? `<label>${esc(L('to'))}<select id="f_to">${opt('', L('free'), v.to)}${(d.people || []).map((p) => opt(p.u, fmtName(p.n), v.to)).join('')}</select></label>` : ''}
      ${d.me.super ? `${box('f_acc', L('accounts'), v.accounts)}<label>${esc(L('grade'))}<select id="f_grade">${opt('', L('auto'), v.grade_override)}${['A', 'B', 'C', 'New', 'Dormant'].map((g) => opt(g, g, v.grade_override)).join('')}</select></label>
        ${box('f_every', `${L('every')} (${L('days')})`, v.every, 'text', ' inputmode="numeric"')}${box('f_note', L('note'), v.note)}` : ''}
      ${f.similar ? `<p class="bad">${esc(L('looks'))}: ${esc(fmtName(f.similar))}</p><div class="row2"><button data-open="${esc(f.similar_id)}">${esc(fmtName(f.similar))}</button><button class="btn-main" data-csave="1">${esc(L('anyway'))}</button></div>`
        : `<button class="btn-main big" data-csave="">${esc(L('save'))}</button>`}</section>`;
    if (f.kind === 'fu') return `<button data-fback>← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('addFu'))} · ${esc(fmtName(nameOf(f.client)))}</h3>
      <div class="rp-row">${(d.task_types || []).map((t) => `<button class="chip${f.type === t ? ' on' : ''}" data-ftype="${esc(t)}">${esc(L(t) || t)}</button>`).join('')}</div>
      <label>${esc(L('inDays'))}<select id="f_days">${[0, 1, 2, 3, 7, 14, 30].map((n) => opt(n, String(n), f.days || 0)).join('')}</select></label>
      ${d.me.assign ? `<label>${esc(L('owner'))}<select id="f_owner">${opt('', L('mine'))}${(d.people || []).map((p) => opt(p.u, fmtName(p.n))).join('')}</select></label>` : ''}
      <button class="btn-main big" data-fsave${f.type ? '' : ' disabled'}>${esc(L('save'))}</button></section>`;
    return `<button data-fback>← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('fix'))} · ${esc(fmtName(nameOf(f.client)))}</h3>
      <div class="rp-row">${FIX.map((x) => `<button class="chip${f.field === x ? ' on' : ''}" data-xfield="${esc(x)}">${esc(L(x))}</button>`).join('')}</div>
      ${box('x_val', L('right'), '')}${box('x_why', L('reason'), '')}<button class="btn-main big" data-xsave${f.field ? '' : ' disabled'}>${esc(L('save'))}</button></section>`;
  };
  // ---------- Follow-ups, Corrections, Team, Back in stock ----------
  const tasksHtml = () => { const d = D(), rows = Array.isArray(S.tasks) ? S.tasks : d.tasks || [];
    return `${d.me.all ? `<select id="who">${opt('', L('mine'), S.who)}${opt('ALL', L('all'), S.who)}${(d.people || []).map((p) => opt(p.u, fmtName(p.n), S.who)).join('')}</select>` : ''}
      ${rows.map((t) => listCard({ title: `<b>${esc(L(t.title) || t.title)}</b>`, status: (t.late ? statusChip(L('late'), 'red') : '') + (String(t.id).startsWith('TEST-') ? statusChip(L('test'), 'amber') : ''),
        main: String(t.id).startsWith('TEST-') ? `<button class="btn btn-main" data-tdone="${esc(t.id)}">${esc(L('ok'))}</button>` : '', menu: t.phone ? menu('k' + t.id, [{ html: callBtn(t.client_id, t.phone, false) }]) : '',
        sub: dots(`<button class="lc-t" data-open="${esc(t.client_id || '')}">${esc(fmtName(t.client || ''))}</button>`, t.owner && S.who ? esc(fmtName(t.owner)) : '', esc(fmtDate(t.due))) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`; };
  const reqHtml = () => (Array.isArray(S.reqs) ? S.reqs : []).map((r) => listCard({ title: `<b>${esc(fmtName(r.client))}</b>`, status: statusChip(L(r.status) || r.status, r.status === 'Pending' ? 'amber' : r.status === 'Approved' ? 'green' : ''),
    main: r.can_act ? `<button class="btn btn-main" data-rv="${esc(r.id)}|approve">${esc(L('approve'))}</button>` : '',
    menu: menu('r' + r.id, [r.can_act ? { label: L('reject'), attr: `data-rv="${esc(r.id)}|reject"`, bad: true } : null, r.can_withdraw ? { label: L('withdraw'), attr: `data-rv="${esc(r.id)}|withdraw"` } : null]),
    sub: esc(dots(L(r.field) || r.field, `${r.old || '–'} → ${r.new || '–'}`, r.reason, fmtName(r.by), fmtDate(istDay(r.at)))) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`;
  const tgHtml = () => `<section class="card"><h3>${esc(L('tg'))}</h3>${(S.tg || []).map((r) => S.setU === r.u
      ? `<div class="ag-todo"><b>${esc(fmtName(r.name))}</b><div class="row2"><label>${esc(L('perDay'))}<input id="tgd" type="number" inputmode="numeric" min="1" max="200" value="${esc(String(r.day || ''))}"></label>
         <label>${esc(L('month'))}<input id="tgm" type="number" inputmode="numeric" min="0" value="${esc(r.month == null ? '' : String(r.month))}"></label></div>
         <button class="btn-main" data-tgsave="${esc(r.u)}">${esc(L('save'))}</button> <button data-tgx>${esc(L('back'))}</button></div>`
      : `<div class="ag-todo"><b>${esc(fmtName(r.name))}</b> · ${esc(L('perDay'))} ${fmtNum(r.calls)} / ${fmtNum(r.day)} · ${esc(L('sold'))} ${M(r.sold)}${r.month ? ` / ${M(r.month)}` : ''}${D().me.super ? ` <button data-tgset="${esc(r.u)}">${esc(L('set'))}</button>` : ''}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`;
  const teamHtml = () => { const T = S.team && !Array.isArray(S.team) ? S.team : null, g = (T && T.totals.grades) || {};
    const mmss = (v) => `${Math.floor((v || 0) / 60)}:${String((v || 0) % 60).padStart(2, '0')}`;
    return tgHtml() + `<div class="rp-row">${['today', 'week', 'month'].map((r) => `<button class="chip${S.range === r ? ' on' : ''}" data-range="${r}">${esc(L('p_' + r))}</button>`).join('')}</div>`
      + (!T ? '<div class="card muted">…</div>' : `<div class="stats"><div class="stat"><span>${esc(L('clients'))}</span><b>${fmtNum(T.totals.clients)}</b><i>${esc(dots(...['A', 'B', 'C', 'New', 'Dormant'].filter((k) => g[k]).map((k) => `${k} ${fmtNum(g[k])}`)))}</i></div>
        <div class="stat"><span>${esc(L('free'))}</span><b>${fmtNum(T.totals.free)}</b></div></div>
      ${T.people.map((r) => `<section class="card"><h3>${esc(fmtName(r.name))}</h3>
        <div class="ag-todo">${esc(dots(`${L('due')} ${fmtNum(r.due)}`, `${L('called')} ${fmtNum(r.done_today)}`, `${L('given')} ${fmtNum(r.clients)}`))}</div>
        <div class="ag-todo">${esc(dots(`${L('tried')} ${fmtNum(r.tried)}`, `${L('talked')} ${fmtNum(r.talked)}`, `${L('real')} ${fmtNum(r.real)}`, `${L('connect')} ${fmtNum(r.connect)}%`, r.real ? `${L('avg')} ${mmss(r.avg_sec)}` : ''))}</div>
        <div class="ag-todo">${esc(dots(`${L('conv')} ${fmtNum(r.converted)} (${fmtNum(r.ratio)}%)`, r.value ? M(r.value) : ''))}</div>
        <div class="ag-todo">${esc(L('tasks'))} ${fmtNum(r.tasks_open)}${r.tasks_late ? ` · <span class="bad">${esc(L('late'))} ${fmtNum(r.tasks_late)}</span>` : ''}</div></section>`).join('') || `<div class="card muted">${esc(L('none'))}</div>`}
      ${T.late_a.length ? `<section class="card"><h3>${esc(L('lateA'))}</h3>${T.late_a.map((x) => `<div class="ag-todo"><button class="lc-t" data-open="${esc(x.id)}">${esc(fmtName(x.n))}</button> · ${fmtNum(x.days)} ${esc(L('days'))} · ${esc(x.to ? fmtName(x.to) : L('free'))}</div>`).join('')}</section>` : ''}`); };
  const loadTeam = async () => { try { [S.team, S.tg] = await Promise.all([rpc('ruh_sales_team_range', { p_range: S.range, p_real: R() }), rpc('ruh_sales_targets', { p_real: R() })]); } catch { } if (S.tab === 'team') draw(); };
  const bisHtml = () => (S.nudges || []).map((x) => `<section class="card"><h3>${esc(L('bis'))} · ${esc(x.d)}</h3><div class="muted">${esc(dots(fmtNum(x.qty) + ' pcs', x.rate ? L('rate') + ' ' + M(x.rate) : '', fmtDate(x.since)))}</div>
    ${(x.clients || []).map((c) => { const text = `Namaste ${fmtName(c.n)}, Ruh D.No ${x.d} is back in stock${x.rate ? ` at ${fmtMoney(x.rate)}` : ''}. Photo: ${x.photo ? 'https://lh3.googleusercontent.com/d/' + x.photo + '=w1200' : ''} – Ruh (Shree Balaji)`;
      return listCard({ title: `<b>${esc(fmtName(c.n))}</b>`, status: (c.ordered ? statusChip(L('ordered'), 'green') : c.sent ? statusChip(L('sent'), 'amber') : ''),
        sub: dots(`${fmtNum(c.pcs)} pcs ${esc(L('bought'))}`, M(c.amt)),
        main: c.phone ? `<a class="btn btn-main" style="${LB}" target="_blank" rel="noopener" data-nsent="${esc(x.d)}|${esc(c.id)}" href="${esc(waLink(c.phone, text))}">${esc(L('share'))}</a>` : statusChip(L('noPhone'), 'red') }); }).join('')}</section>`).join('')
    || `<div class="card muted">${esc(L('none'))}</div>`;

  const draw = () => {
    const d = D();
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'slh' }) +
      navHtml([{ key: 'today', name: L('today'), ic: 'clock', n: (d.list || []).length }, { key: 'clients', name: L('clients'), ic: 'users' }, { key: 'tasks', name: L('tasks'), ic: 'check', n: (Array.isArray(S.tasks) && !S.who ? S.tasks : d.tasks || []).length },
        { key: 'bis', name: L('bis'), ic: 'box', n: (S.nudges || []).length }, !d.real && (d.me.super || d.requests) ? { key: 'req', name: L('req'), ic: 'flag', n: d.requests } : null,
        d.me.all ? { key: 'team', name: L('team'), ic: 'chart' } : null].filter(Boolean), S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>'
        : S.call ? callHtml() : S.form ? formHtml() : S.open ? cardHtml() : S.tab === 'clients' ? clientsHtml() : S.tab === 'tasks' ? tasksHtml() : S.tab === 'team' ? teamHtml()
        : S.tab === 'bis' ? bisHtml() : S.tab === 'req' ? reqHtml() : todayHtml()}</main>`;
    setTitle('Sales', S.call ? 'Call' : S.form ? S.form.kind : S.open ? 'Client' : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r, ok) => { if (r && r.ok) { toast(msgOf(r)); await ok(); } else toast(msgOf(r), true); };
    on('#slh', () => goHome());
    on('[data-tab]', async (b) => { S.tab = b.dataset.tab; S.open = ''; S.form = null; S.inc = false; S.sel = null; draw();
      if (S.tab === 'team') loadTeam();
      if (S.tab === 'tasks') { loadTasks(); load(true); }
      if (S.tab === 'req') loadReqs(); });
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
    on('[data-open]', async (b) => { if (!b.dataset.open) return; S.open = b.dataset.open; S.form = null; S.card = null; draw(); try { S.card = await rpc('ruh_sales_client', { p_id: S.open, p_real: R() }); } catch { } draw(); });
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
      await after(r, async () => { S.form = null; S.open = r.id; S.card = null; await loadClients(); try { S.card = await rpc('ruh_sales_client', { p_id: r.id, p_real: R() }); } catch { } draw(); }); });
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
    on('[data-xform]', () => { S.form = { kind: 'fix', client: S.open }; draw(); });
    on('[data-xfield]', (b) => { S.form.field = b.dataset.xfield; draw(); });
    on('[data-xsave]', async (b) => { const r = await save('ruh_sales_fix', { p: { client: S.form.client, field: S.form.field, value: val('x_val'), reason: val('x_why') } }, b).catch(() => null);
      await after(r, async () => { S.form = null; await load(true); }); });
    on('[data-fback]', () => { S.form = null; draw(); });
    on('[data-rv]', async (b) => { const [id, decision] = b.dataset.rv.split('|'); const r = await save('ruh_sales_review', { p: { id, decision } }, b).catch(() => null);
      await after(r, async () => { await Promise.all([loadReqs(), load(true), loadClients()]); }); });
    // targets
    on('[data-range]', (b) => { S.range = b.dataset.range; S.team = null; draw(); loadTeam(); });
    on('[data-tgset]', (b) => { S.setU = b.dataset.tgset; draw(); });
    on('[data-tgx]', () => { S.setU = ''; draw(); });
    on('[data-tgsave]', async (b) => { const r = await save('ruh_sales_target_set', { p: { u: b.dataset.tgsave, day: val('tgd'), month: val('tgm') } }, b).catch(() => null);
      await after(r, async () => { S.setU = ''; try { S.tg = await rpc('ruh_sales_targets', { p_real: R() }); } catch { } draw(); }); });
    const who = root.querySelector('#who'); if (who) who.onchange = () => { S.who = who.value; loadTasks(); };
    const sq = root.querySelector('#sq');
    if (sq) sq.oninput = () => { S.q = sq.value; draw(); const n = root.querySelector('#sq'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  const saveCall = async (b) => {
    const c = S.call, secs = S.out === 'Talked' ? Math.max(0, Math.round((Date.now() - c.at) / 1000) - 15) : 0;
    const r = await save('ruh_sales_call', { p: { client: c.id, outcome: S.out, cb: S.cb, chips: S.out === 'Talked' ? S.chips : [], sec: secs, phone: c.phone, dir: c.dir } }, b).catch(() => null);
    if (r && r.ok) { toast(msgOf(r)); S.call = null; S.out = ''; LS.put('ruh.sales.calling', null); await Promise.all([load(true), loadClients()]); } else { toast(msgOf(r), true); draw(); }
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const quiet = () => !typing() && !S.call && !S.setU && !S.form && !S.sel;
  const load = async (force) => { try { S.d = await rpc('ruh_sales_home', { p_real: R() }); LS.put(K('ruh.sales'), S.d); } catch { } if (force || quiet()) draw(); };
  const loadClients = async () => { try { S.clients = await rpc('ruh_sales_clients', { p_real: R() }); LS.put(K('ruh.sales.clients'), S.clients); } catch { } };
  const loadTasks = async () => { try { S.tasks = await rpc('ruh_sales_tasks', { p_who: S.who, p_real: R() }); } catch { } if (S.tab === 'tasks' && !S.form) draw(); };
  const loadReqs = async () => { try { S.reqs = await rpc('ruh_sales_requests'); } catch { } if (S.tab === 'req') draw(); };
  const reloadCard = async () => { if (S.open) { try { S.card = await rpc('ruh_sales_client', { p_id: S.open, p_real: R() }); } catch { } } draw(); };
  draw(); load();
  rpc('ruh_sales_nudges').then((n) => { S.nudges = n; if (quiet()) draw(); }).catch(() => {});
  loadClients().then(() => { if ((S.tab === 'clients' || S.call) && quiet()) draw(); });
  const timer = setInterval(() => { if (!root.querySelector('#slh')) return clearInterval(timer); if (quiet()) load(); }, 30000);
}
