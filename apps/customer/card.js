// Ruh — Customer Card (Ankit, customer structure framework 2 Dec 2026). Staff only; opened from a customer's account screen.
// One card = one customer group: branches, people, deal sheet (dated; old terms kept), and — for the owner only — commission % and payouts.
// The server decides what is sent: commission and payouts never reach any login but the owner's. FAIL CLOSED: on any error only a plain message shows.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtMoney, fmtDate, fmtName, fmtNum } from '../../shared/format.js';
import { toast } from '../../shared/ui.js';
import { openParties } from '../../shared/parties.js';

const W = {
  en: { anniv: 'Anniversary', allBr: 'All branches', editB: 'Edit', trs: 'Transports', trPick: 'Transport', trNew: '+ New transport', trName: 'Transport name', trCity: 'Place', trPhone: 'Phone', trGst: 'GST number', trContact: 'Contact person', trNote: 'Changes here show for every customer who uses this transport.', newName: '+ New name', typeNew: 'Type the new name', rperson: 'Their sales person', pickOne: 'Pick', Owner: 'Owner', Purchaser: 'Purchaser', Accountant: 'Accountant', Manager: 'Manager', Other: 'Other', kinds: 'Type (tick all that apply)', needName: 'Pick a name first.', title: 'Customer card', close: 'Close', none: 'No card yet for this customer.', make: 'Make card', gname: 'Customer (group) name', err: 'Could not open the card. Please try again.', loading: 'Loading…',
    main: 'Main details', sales: 'Our sales person', route: 'Usual route', account: 'Usual agent / arat', grade: 'Grade', limit: 'Credit limit ₹ (alert only)', note: 'Note', save: 'Save', saved: 'Saved', add: '+ Add', cancel: 'Cancel',
    branches: 'Branches', ho: 'Head office', find: 'Search customer name', taken: 'already on a card', label: 'Branch name', gstin: 'GSTIN', ship: 'Ship to', transport: 'Usual transport', alt: 'Other transport', due: 'Due', total: 'Total due', remove: 'Remove',
    people: 'People', role: 'Role', name: 'Name', phone: 'Phone', bday: 'Birthday', at: 'Where', all: 'Head office',
    deals: 'Deal sheet', kind: 'Type', disc: 'Discount %', days: 'Credit days', extra: 'Extra %', yend: 'Year-end %', comm: 'Agent commission % (only you see this)', from: 'From', now: 'Now', old: 'Old terms', end: 'End', setBy: 'Set by',
    pay: 'Payouts (only you see this)', person: 'Person', side: 'Whose staff', pct: '%', timing: 'When paid', method: 'How paid',
    Direct: 'Direct', Agent: 'Agent', Arat: 'Arath', Cash: 'Cash', Credit: 'Credit', Mix: 'Mix lot', Fresh: 'Fresh', view: 'Only an Admin can change the card.',
    who: 'Their person', subs: 'Substitutes (can be picked on an order)', manage: 'Manage list', acctOnly: 'No person, account only', sub: 'Substitute', routes: 'How they buy', def: 'Default', mkdef: 'Make default', godown: 'Arath godown (if goods go there)', rname: 'Agent / Arath name', dealOwn: 'Deal sheet (owners only)' },
  hi: { anniv: 'सालगिरह', allBr: 'सभी ब्रांच', editB: 'बदलें', trs: 'ट्रांसपोर्ट', trPick: 'ट्रांसपोर्ट', trNew: '+ नया ट्रांसपोर्ट', trName: 'ट्रांसपोर्ट का नाम', trCity: 'जगह', trPhone: 'फ़ोन', trGst: 'GST नंबर', trContact: 'संपर्क व्यक्ति', trNote: 'यहाँ का बदलाव इस ट्रांसपोर्ट वाले हर ग्राहक में दिखेगा।', newName: '+ नया नाम', typeNew: 'नया नाम लिखें', rperson: 'उनका सेल्स पर्सन', pickOne: 'चुनें', Owner: 'मालिक', Purchaser: 'परचेज़र', Accountant: 'अकाउंटेंट', Manager: 'मैनेजर', Other: 'अन्य', kinds: 'टाइप (जो लागू हों सब टिक करें)', needName: 'पहले नाम चुनें।', title: 'ग्राहक कार्ड', close: 'बंद करें', none: 'इस ग्राहक का कार्ड अभी नहीं है।', make: 'कार्ड बनाएँ', gname: 'ग्राहक (ग्रुप) का नाम', err: 'कार्ड नहीं खुला। फिर कोशिश करें।', loading: 'खुल रहा है…',
    main: 'मुख्य जानकारी', sales: 'हमारा सेल्स पर्सन', route: 'आम रास्ता', account: 'आम एजेंट / आढ़त', grade: 'ग्रेड', limit: 'उधार सीमा ₹ (सिर्फ़ अलर्ट)', note: 'नोट', save: 'सेव करें', saved: 'सेव हो गया', add: '+ जोड़ें', cancel: 'रद्द करें',
    branches: 'ब्रांच', ho: 'हेड ऑफ़िस', find: 'ग्राहक का नाम खोजें', taken: 'पहले से कार्ड में', label: 'ब्रांच का नाम', gstin: 'GSTIN', ship: 'माल कहाँ भेजें', transport: 'आम ट्रांसपोर्ट', alt: 'दूसरा ट्रांसपोर्ट', due: 'बकाया', total: 'कुल बकाया', remove: 'हटाएँ',
    people: 'लोग', role: 'काम', name: 'नाम', phone: 'फ़ोन', bday: 'जन्मदिन', at: 'कहाँ', all: 'हेड ऑफ़िस',
    deals: 'डील शीट', kind: 'टाइप', disc: 'छूट %', days: 'उधार के दिन', extra: 'एक्स्ट्रा %', yend: 'साल के अंत में %', comm: 'एजेंट कमीशन % (सिर्फ़ आप देखते हैं)', from: 'कब से', now: 'अभी', old: 'पुरानी शर्तें', end: 'बंद करें', setBy: 'किसने रखा',
    pay: 'भुगतान (सिर्फ़ आप देखते हैं)', person: 'व्यक्ति', side: 'किसका स्टाफ़', pct: '%', timing: 'कब देना', method: 'कैसे देना',
    Direct: 'सीधा', Agent: 'एजेंट', Arat: 'आढ़त', Cash: 'नकद', Credit: 'उधार', Mix: 'मिक्स लॉट', Fresh: 'फ़्रेश', view: 'सिर्फ़ एडमिन कार्ड बदल सकते हैं।',
    who: 'उनका व्यक्ति', subs: 'बदले में (ऑर्डर पर चुन सकते हैं)', manage: 'सूची सँभालें', acctOnly: 'कोई व्यक्ति नहीं, सिर्फ़ खाता', sub: 'बदले में', routes: 'कैसे ख़रीदते हैं', def: 'डिफ़ॉल्ट', mkdef: 'डिफ़ॉल्ट बनाएँ', godown: 'आढ़त का गोदाम (अगर माल वहाँ जाए)', rname: 'एजेंट / आढ़त का नाम', dealOwn: 'डील शीट (सिर्फ़ मालिक)' },
  bn: { anniv: 'বিবাহবার্ষিকী', allBr: 'সব ব্রাঞ্চ', editB: 'বদলান', trs: 'ট্রান্সপোর্ট', trPick: 'ট্রান্সপোর্ট', trNew: '+ নতুন ট্রান্সপোর্ট', trName: 'ট্রান্সপোর্টের নাম', trCity: 'জায়গা', trPhone: 'ফোন', trGst: 'GST নম্বর', trContact: 'যোগাযোগের লোক', trNote: 'এখানে বদলালে এই ট্রান্সপোর্টের সব কাস্টমারে দেখাবে।', newName: '+ নতুন নাম', typeNew: 'নতুন নাম লিখুন', rperson: 'তাদের সেলস পার্সন', pickOne: 'বাছুন', Owner: 'মালিক', Purchaser: 'পারচেজার', Accountant: 'অ্যাকাউন্ট্যান্ট', Manager: 'ম্যানেজার', Other: 'অন্য', kinds: 'ধরন (যা প্রযোজ্য সব টিক দিন)', needName: 'আগে নাম বাছুন।', title: 'কাস্টমার কার্ড', close: 'বন্ধ করুন', none: 'এই কাস্টমারের কার্ড এখনো নেই।', make: 'কার্ড বানান', gname: 'কাস্টমার (গ্রুপ) নাম', err: 'কার্ড খোলা গেল না। আবার চেষ্টা করুন।', loading: 'খুলছে…',
    main: 'মূল তথ্য', sales: 'আমাদের সেলস পার্সন', route: 'সাধারণ রুট', account: 'সাধারণ এজেন্ট / আড়ত', grade: 'গ্রেড', limit: 'ধারের সীমা ₹ (শুধু অ্যালার্ট)', note: 'নোট', save: 'সেভ করুন', saved: 'সেভ হয়েছে', add: '+ যোগ করুন', cancel: 'বাতিল',
    branches: 'ব্রাঞ্চ', ho: 'হেড অফিস', find: 'কাস্টমারের নাম খুঁজুন', taken: 'আগে থেকেই কার্ডে', label: 'ব্রাঞ্চের নাম', gstin: 'GSTIN', ship: 'মাল কোথায় যাবে', transport: 'সাধারণ ট্রান্সপোর্ট', alt: 'অন্য ট্রান্সপোর্ট', due: 'বকেয়া', total: 'মোট বকেয়া', remove: 'সরান',
    people: 'লোকজন', role: 'কাজ', name: 'নাম', phone: 'ফোন', bday: 'জন্মদিন', at: 'কোথায়', all: 'হেড অফিস',
    deals: 'ডিল শিট', kind: 'ধরন', disc: 'ছাড় %', days: 'ধারের দিন', extra: 'এক্সট্রা %', yend: 'বছর শেষে %', comm: 'এজেন্ট কমিশন % (শুধু আপনি দেখেন)', from: 'কবে থেকে', now: 'এখন', old: 'পুরনো শর্ত', end: 'শেষ করুন', setBy: 'কে ঠিক করেছে',
    pay: 'পেআউট (শুধু আপনি দেখেন)', person: 'ব্যক্তি', side: 'কার স্টাফ', pct: '%', timing: 'কখন দেওয়া', method: 'কীভাবে দেওয়া',
    Direct: 'সরাসরি', Agent: 'এজেন্ট', Arat: 'আড়ত', Cash: 'নগদ', Credit: 'ধার', Mix: 'মিক্স লট', Fresh: 'ফ্রেশ', view: 'শুধু অ্যাডমিন কার্ড বদলাতে পারেন।',
    who: 'তাদের লোক', subs: 'বদলি (অর্ডারে বাছা যাবে)', manage: 'তালিকা সামলান', acctOnly: 'কোনো লোক নেই, শুধু অ্যাকাউন্ট', sub: 'বদলি', routes: 'কীভাবে কেনেন', def: 'ডিফল্ট', mkdef: 'ডিফল্ট করুন', godown: 'আড়তের গুদাম (মাল সেখানে গেলে)', rname: 'এজেন্ট / আড়তের নাম', dealOwn: 'ডিল শিট (শুধু মালিক)' } };
const L = pick(W);
const CSS = `.cc-wrap{position:fixed;inset:0;z-index:60;background:#f6f1ea;overflow:auto;padding:12px}.cc-in{max-width:760px;margin:0 auto;display:grid;gap:10px}
.cc-card{background:#fff;border-radius:12px;padding:14px;display:grid;gap:8px}.cc-card h3{margin:0;display:flex;justify-content:space-between;align-items:center;font-size:16px;color:var(--maroon)}
.cc-row{display:flex;justify-content:space-between;gap:8px;align-items:center;border-top:1px solid #eee4d8;padding-top:8px}.cc-row small{color:var(--mute)}
.cc-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.cc-f label{display:grid;gap:2px;font-size:12px;color:var(--mute)}.cc-f input,.cc-f select{min-height:44px;width:100%}
.cc-wrap button{min-height:44px}.cc-own{border:2px solid var(--maroon)}.cc-old{opacity:.6}.cc-hit{display:block;width:100%;text-align:left;margin-top:4px}`;
const ROUTES = ['Direct', 'Agent', 'Arat'], KINDS = ['Cash', 'Credit', 'Fresh', 'Mix'], ROLES = ['Owner', 'Purchaser', 'Accountant', 'Manager', 'Other'];
const opt = (list, cur) => `<option value=""></option>` + list.map((v) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(L(v) || v)}</option>`).join('');
const inp = (k, label, v, type) => `<label>${esc(label)}<input data-f="${k}" value="${esc(v ?? '')}"${type === 'num' ? ' inputmode="decimal"' : type === 'date' ? ' type="date"' : type === 'tel' ? ' inputmode="tel"' : ''}></label>`;
const sel = (k, label, list, v) => `<label>${esc(label)}<select data-f="${k}">${opt(list, v)}</select></label>`;
const pc = (v) => (v == null || v === '' ? '' : fmtNum(v) + '%');

export async function openCard({ key, name }) {
  if (!document.getElementById('cc-css')) { const st = document.createElement('style'); st.id = 'cc-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'cc-wrap'; let d = null, form = null, hits = [], msg = L('loading'), NM = {}, fv = {}, PK = null;   // PK = Ruh Central picks (agent / Arath accounts with their staff)
    // NM = pick lists (agents, Araths, their people, our staff); fv = what is picked in the open form
  const load = async () => { try { const r = await rpc('ruh_cust_card', { p_key: key }); d = r && typeof r === 'object' ? r : null; msg = d ? '' : L('err'); } catch (_) { d = null; msg = L('err'); } draw(); };
  const loadNames = async () => { try { const r = await rpc('ruh_cust_route_names'); NM = r && typeof r === 'object' ? r : {}; } catch (_) { NM = NM || {}; }
    try { const t = await rpc('ruh_cust_transports'); NM.transports = Array.isArray(t) ? t : []; } catch (_) { NM.transports = NM.transports || []; }
    try { const k = await rpc('ruh_central_picks'); PK = k && Array.isArray(k.partners) ? k : PK; } catch (_) { /* the typed-name form stays */ } };
  // pick the agent's / Arath's STAFF MEMBER: the account tags itself (Ankit 5 Dec). Substitutes = other staff of the same account.
  const whoPick = (kind) => { const ps = PK.partners.filter((x) => x.kind === kind), cur = fv.who || '', mine = cur.startsWith('p:') ? ps.find((x) => (x.people || []).some((q) => 'p:' + q.id === cur)) : null;
    return `<label>${esc(L('who'))}<select data-f="who" data-dep="who"><option value="">${esc(L('pickOne'))}</option>${ps.map((x) => `<optgroup label="${esc(fmtName(x.name) + (x.city ? ' · ' + x.city : ''))}">${(x.people || []).map((q) => `<option value="p:${esc(q.id)}"${cur === 'p:' + q.id ? ' selected' : ''}>${esc(fmtName(q.name) + ' · ' + fmtName(x.name))}</option>`).join('')}<option value="a:${esc(x.id)}"${cur === 'a:' + x.id ? ' selected' : ''}>${esc(fmtName(x.name) + ' · ' + L('acctOnly'))}</option></optgroup>`).join('')}</select></label>`
      + (mine && mine.people.length > 1 ? `<div style="grid-column:1/-1" data-subs><small>${esc(L('subs'))}</small><br>${mine.people.filter((q) => 'p:' + q.id !== cur).map((q) => `<label style="display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-right:14px"><input type="checkbox" data-sub="${esc(q.id)}" style="width:22px;height:22px;min-height:0">${esc(fmtName(q.name))}</label>`).join('')}</div>` : '')
      + `<div style="grid-column:1/-1"><button type="button" class="chip" data-manage="${kind}">${esc(L('manage'))}</button></div>`; };
  const send = async (p) => { try { const r = await rpc('ruh_cust_card_save', { p }); if (!r || r.ok === false) return toast((r && r.msg) || L('err'), true); toast(L('saved')); form = null; hits = []; fv = {}; loadNames(); await load(); } catch (_) { toast(L('err'), true); } };
  const addBtn = (k) => (d.can_edit ? `<button class="chip" data-form="${k}">${esc(L('add'))}</button>` : '');
  const formBox = (k, body) => (form === k ? `<div class="cc-f" data-box="${k}">${body}</div><div class="cc-row"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="${k}">${esc(L('save'))}</button></div>` : '');
  const pickNew = (k, label, list, cur) => { const l = [...new Set([...(list || []), cur && cur !== '__new' ? cur : ''].filter(Boolean))];
    return fv[k + 'New'] ? `<label>${esc(label)}<input data-f="${k}" data-newname="${k}" placeholder="${esc(L('typeNew'))}" value="${esc(fv[k + 'Text'] || '')}"></label>`
      : `<label>${esc(label)}<select data-f="${k}" data-dep="${k}"><option value="">${esc(L('pickOne'))}</option>${l.map((v) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}<option value="__new">${esc(L('newName'))}</option></select></label>`; };
  const kindsText = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => L(x) || x).join(' + ');
  function draw() {
    const bar = `<div class="cc-row" style="border:0"><button data-close>← ${esc(L('close'))}</button><b>${esc(L('title'))}</b></div>`;
    if (!d) { el.innerHTML = `<div class="cc-in">${bar}<div class="cc-card"><p>${esc(msg)}</p></div></div>`; return; }
    if (!d.card) { el.innerHTML = `<div class="cc-in">${bar}<div class="cc-card"><p>${esc(L('none'))}</p>${d.can_edit ? `<div class="cc-f"><label>${esc(L('gname'))}<input data-new value="${esc(fmtName(name || ''))}"></label></div><button class="btn-main" data-make>${esc(L('make'))}</button>` : `<small>${esc(L('view'))}</small>`}</div></div>`; return; }
    const c = d.card, br = d.branches || [], total = br.reduce((a, b) => a + Number(b.due || 0), 0), bn = (id) => { const b = br.find((x) => x.id === id); return b ? (b.label || b.name || '') : L('allBr'); };
    const main = `<div class="cc-card"><h3><span>${esc(fmtName(c.name))} · ${esc(c.id)}</span>${d.can_edit ? `<button class="chip" data-form="card">✎</button>` : ''}</h3>
      ${form === 'card' ? '' : `<div class="cc-row"><small>${esc(L('sales'))}</small><b>${esc(c.sales_person || '—')}</b></div>
        <div class="cc-row"><small>${esc(L('grade'))}</small><b>${esc(c.grade || '—')}</b></div><div class="cc-row"><small>${esc(L('limit'))}</small><b>${c.credit_limit != null ? fmtMoney(c.credit_limit) : '—'}</b></div>
        <div class="cc-row"><small>${esc(L('total'))}</small><b>${fmtMoney(total)}</b></div>${c.note ? `<small>${esc(c.note)}</small>` : ''}`}
      ${formBox('card', inp('name', L('gname'), c.name) + pickNew('sales_person', L('sales'), NM.staff, fv.sales_person ?? c.sales_person) + inp('grade', L('grade'), c.grade) + inp('credit_limit', L('limit'), c.credit_limit, 'num') + inp('note', L('note'), c.note))}</div>`;
    const branches = `<div class="cc-card"><h3><span>${esc(L('branches'))} · ${fmtNum(br.length)}</span>${addBtn('branch')}</h3>
      ${br.map((b) => `<div class="cc-row"><span><b>${esc(b.label || fmtName(b.name || ''))}</b> <small class="num" data-bcode>${esc(b.code || '')}</small>${b.is_ho && String(b.label || '').toLowerCase() !== 'head office' ? ` <small>${esc(L('ho'))}</small>` : ''}<br><small>${esc(fmtName(b.name || ''))}${b.transport ? ' · ' + esc(b.transport) : ''}${b.ship_to ? ' · ' + esc(L('ship')) + ' ' + esc(b.ship_to) : ''}${b.gstin ? ' · ' + esc(b.gstin) : ''}</small></span>
        <span><b>${fmtMoney(b.due || 0)}</b>${d.can_edit ? ` <button class="chip" data-form="bedit:${esc(b.id)}" data-bedit>${esc(L('editB'))}</button>` : ''}${d.can_edit && !b.is_ho ? ` <button class="chip" data-arch="branch" data-id="${esc(b.id)}">${esc(L('remove'))}</button>` : ''}</span></div>`).join('')}
      ${form === 'branch' ? `<input data-find placeholder="${esc(L('find'))}" autocomplete="off" style="min-height:44px">${hits.map((h) => `<button class="cc-hit${h.party_key === (form && el.dataset.pick) ? ' btn-main' : ''}" data-pick="${esc(h.party_key)}"${h.taken ? ' disabled' : ''}>${esc(fmtName(h.name))} · ${esc(h.city || '')}${h.taken ? ' — ' + esc(L('taken')) : ''}</button>`).join('')}` : ''}
      ${br.map((b) => formBox('bedit:' + b.id, inp('label', L('label'), b.label) + inp('gstin', L('gstin'), b.gstin) + inp('ship_to', L('ship'), b.ship_to) + inp('transport', L('transport'), b.transport) + inp('alt_transport', L('alt'), b.alt_transport))).join('')}
      ${formBox('branch', inp('label', L('label'), '') + inp('gstin', L('gstin'), '') + inp('ship_to', L('ship'), '') + inp('transport', L('transport'), '') + inp('alt_transport', L('alt'), ''))}</div>`;
    // how the customer buys (Ankit 5 Dec): Direct, agents, Araths — one is the default; sales staff may switch per order among these only
    const rt = d.routes || [], routes = `<div class="cc-card" data-routes><h3><span>${esc(L('routes'))}</span>${addBtn('route')}</h3>
      ${rt.map((r) => `<div class="cc-row"><span><b>${esc(r.kind === 'Direct' ? L('Direct') : r.account || '')}</b>${r.kind === 'Direct' ? '' : ` <small>${esc([L(r.kind) || r.kind, r.person, r.godown].filter(Boolean).join(' · '))}${r.person_phone || r.phone ? ` · <a style="color:var(--maroon);text-decoration:none;font-weight:600" href="tel:${esc(String(r.person_phone || r.phone).replace(/[^0-9+]/g, ''))}">${esc(r.person_phone || r.phone)}</a>` : ''}</small>${(r.subs || []).length ? `<br><small data-rsubs>${esc(L('sub'))}: ${esc(r.subs.map((q) => fmtName(q.name)).join(', '))}</small>` : ''}`}</span>
        <span>${r.is_default ? `<span class="chip" style="background:var(--maroon);color:#fff" data-rdef>${esc(L('def'))}</span>` : d.can_edit ? `<button class="chip" data-mkdef="${esc(r.id)}">${esc(L('mkdef'))}</button> <button class="chip" data-arch="route" data-id="${esc(r.id)}">${esc(L('remove'))}</button>` : ''}</span></div>`).join('')}
      ${formBox('route', `<label>${esc(L('kind'))}<select data-f="route" data-dep="route">${['Agent', 'Arat', 'Direct'].map((v) => `<option value="${v}"${(fv.route || 'Agent') === v ? ' selected' : ''}>${esc(L(v))}</option>`).join('')}</select></label>`
        + ((fv.route || 'Agent') === 'Direct' ? '' : PK ? whoPick(fv.route || 'Agent') : pickNew('account', L('rname'), (fv.route || 'Agent') === 'Arat' ? NM.araths : NM.agents, fv.account)
          + pickNew('person', L('rperson'), (NM.people || {})[String(fv.accountNew ? '' : fv.account || '').toLowerCase()], fv.person)
          + ((fv.route || 'Agent') === 'Arat' ? inp('godown', L('godown'), fv.godown || '') : '')))}</div>`;
    const people = `<div class="cc-card"><h3><span>${esc(L('people'))}</span>${addBtn('person')}</h3>
      ${(d.people || []).map((p) => `<div class="cc-row"><span><b>${esc(fmtName(p.name))}</b> <small>${esc(L(p.role) || p.role || '')} · ${esc(bn(p.branch_id))}</small><br><small>${esc(p.phone || '')}${p.birthday ? ' · ' + esc(L('bday')) + ' ' + esc(fmtDate(p.birthday)) : ''}${p.anniversary ? ' · ' + esc(L('anniv')) + ' ' + esc(fmtDate(p.anniversary)) : ''}${p.note ? ' · ' + esc(p.note) : ''}</small></span>
        ${d.can_edit ? `<button class="chip" data-arch="person" data-id="${esc(p.id)}">${esc(L('remove'))}</button>` : ''}</div>`).join('')}
      ${formBox('person', inp('name', L('name'), '') + sel('role', L('role'), ROLES, 'Purchaser') + inp('phone', L('phone'), '', 'tel') + `<label>${esc(L('at'))}<select data-f="branch_id"><option value="">${esc(L('allBr'))}</option>${br.map((b) => `<option value="${esc(b.id)}">${esc(b.label || b.name || '')}</option>`).join('')}</select></label>` + inp('birthday', L('bday'), '', 'date') + inp('anniversary', L('anniv'), '', 'date') + inp('note', L('note'), ''))}</div>`;
    const trl = d.transports || [], trNew = !!fv.transport_idNew || !(NM.transports || []).length;
    const trFields = (t) => inp('name', L('trName'), t.name || '') + inp('city', L('trCity'), t.city || '') + inp('phone', L('trPhone'), t.phone || '', 'tel') + inp('gstin', L('trGst'), t.gstin || '') + inp('contact', L('trContact'), t.contact || '');
    const transports = `<div class="cc-card" data-trs><h3><span>${esc(L('trs'))}${trl.length ? ' · ' + fmtNum(trl.length) : ''}</span>${addBtn('transport')}</h3>
      ${trl.map((t) => `<div class="cc-row"><span><b>${esc(fmtName(t.name))}</b><br><small>${esc([t.city, t.phone, t.gstin, t.contact].filter(Boolean).join(' · '))}</small></span>
        <span>${t.is_default ? `<span class="chip" style="background:var(--maroon);color:#fff" data-tdef>${esc(L('def'))}</span>` : d.can_edit ? `<button class="chip" data-trdef="${esc(t.id)}">${esc(L('mkdef'))}</button>` : ''}${d.can_edit ? ` <button class="chip" data-form="tedit:${esc(t.id)}">${esc(L('editB'))}</button> <button class="chip" data-arch="transport" data-id="${esc(t.id)}">${esc(L('remove'))}</button>` : ''}</span></div>
        ${formBox('tedit:' + t.id, trFields(t) + `<small style="grid-column:1/-1">${esc(L('trNote'))}</small>`)}`).join('')}
      ${formBox('transport', ((NM.transports || []).length ? `<label>${esc(L('trPick'))}<select data-f="transport_id" data-dep="transport_id"><option value="">${esc(L('pickOne'))}</option>${(NM.transports || []).filter((t) => !trl.some((x) => x.tid === t.id)).map((t) => `<option value="${esc(t.id)}"${fv.transport_id === t.id ? ' selected' : ''}>${esc([fmtName(t.name), t.city].filter(Boolean).join(' · '))}</option>`).join('')}<option value="__new"${fv.transport_idNew ? ' selected' : ''}>${esc(L('trNew'))}</option></select></label>` : '') + (trNew ? trFields({}) : ''))}</div>`;
    const deal = (x) => `<div class="cc-row${x.to ? ' cc-old' : ''}"><span><b>${esc(L(x.route) || x.route)}${x.account ? ' · ' + esc(x.account) : ''}${x.kind ? ' · ' + esc(kindsText(x.kind)) : ''}</b><br>
        <small>${[x.discount_pct != null ? L('disc') + ' ' + pc(x.discount_pct) : '', x.credit_days != null ? L('days') + ' ' + fmtNum(x.credit_days) : '', x.extra_pct != null ? L('extra') + ' ' + pc(x.extra_pct) : '', x.year_end_pct != null ? L('yend') + ' ' + pc(x.year_end_pct) : '',
          d.owner && x.agent_comm_pct != null ? L('comm') + ' ' + pc(x.agent_comm_pct) : ''].filter(Boolean).map(esc).join(' · ')}<br>${esc(L('from'))} ${esc(fmtDate(x.from))}${x.to ? ' – ' + esc(fmtDate(x.to)) : ''} · ${esc(L('setBy'))} ${esc(x.by || '')}${x.note ? ' · ' + esc(x.note) : ''}</small></span>
        ${d.can_edit && d.deal_owner && !x.to ? `<button class="chip" data-end="${esc(x.id)}">${esc(L('end'))}</button>` : ''}</div>`;
    const dl = d.deals || [], deals = !Array.isArray(d.deals) ? '' : `<div class="cc-card cc-own" data-deals><h3><span>${esc(L('dealOwn'))}</span>${d.deal_owner ? addBtn('deal') : ''}</h3>${dl.filter((x) => !x.to).map(deal).join('')}
      ${dl.some((x) => x.to) ? `<details><summary>${esc(L('old'))}</summary>${dl.filter((x) => x.to).map(deal).join('')}</details>` : ''}
      ${formBox('deal', `<label>${esc(L('route'))}<select data-dealroute>${rt.map((r, i) => `<option value="${i}">${esc(r.kind === 'Direct' ? L('Direct') : `${L(r.kind)} · ${r.account || ''}`)}</option>`).join('')}</select></label>`
        + `<div data-dkinds style="grid-column:1/-1"><small>${esc(L('kinds'))}</small><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${KINDS.map((v) => `<label style="display:flex;flex-direction:row;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1.5px solid var(--line);border-radius:12px;background:#fff"><input type="checkbox" data-dk="${v}" style="width:22px;height:22px;min-height:0"><span>${esc(L(v))}</span></label>`).join('')}</div></div>` + inp('discount_pct', L('disc'), '', 'num') + inp('credit_days', L('days'), '', 'num') + inp('extra_pct', L('extra'), '', 'num') + inp('year_end_pct', L('yend'), '', 'num') + (d.owner ? inp('agent_comm_pct', L('comm'), '', 'num') : '') + inp('from', L('from'), '', 'date') + inp('note', L('note'), ''))}</div>`;
    const pay = d.owner && Array.isArray(d.payouts) ? `<div class="cc-card cc-own"><h3><span>${esc(L('pay'))}</span>${addBtn('payout')}</h3>
      ${d.payouts.map((y) => `<div class="cc-row"><span><b>${esc(fmtName(y.person))}</b> <small>${esc(y.side || '')}</small><br><small>${[pc(y.pct), y.timing, y.method, y.note].filter(Boolean).map(esc).join(' · ')}</small></span><button class="chip" data-arch="payout" data-id="${esc(y.id)}">${esc(L('remove'))}</button></div>`).join('')}
      ${formBox('payout', inp('person', L('person'), '') + inp('side', L('side'), '') + inp('pct', L('pct'), '', 'num') + inp('timing', L('timing'), '') + inp('method', L('method'), '') + inp('note', L('note'), ''))}</div>` : '';
    el.innerHTML = `<div class="cc-in">${bar}${main}${routes}${branches}${transports}${people}${deals}${pay}</div>`;
    el.querySelectorAll('[data-dep]').forEach((x) => { x.onchange = () => { const k = x.dataset.dep; el.querySelectorAll(`[data-box="${form}"] [data-f]`).forEach((i) => { if (!i.dataset.newname) fv[i.dataset.f] = i.value; });
      if (x.value === '__new') { fv[k + 'New'] = true; fv[k] = ''; } else fv[k + 'New'] = false; if (k === 'route') { fv.account = ''; fv.accountNew = false; fv.person = ''; fv.personNew = false; fv.who = ''; } if (k === 'account') { fv.person = ''; fv.personNew = false; } draw();
      const n = el.querySelector(`[data-newname="${k}"]`); if (n) n.focus(); }; });
    el.querySelectorAll('[data-newname]').forEach((x) => { x.oninput = () => { fv[x.dataset.newname + 'Text'] = x.value; }; });
    const f = el.querySelector('[data-find]'); if (f) { f.value = el.dataset.q || ''; f.oninput = async () => { el.dataset.q = f.value; try { hits = await rpc('ruh_cust_card_find', { p_q: f.value }) || []; } catch (_) { hits = []; } draw(); const n = el.querySelector('[data-find]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }; }
  }
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return el.remove();
    if (b.hasAttribute('data-cancel')) { form = null; hits = []; fv = {}; return draw(); }
    if (b.dataset.form) { form = b.dataset.form; fv = {}; hits = []; el.dataset.q = ''; el.dataset.pick = ''; return draw(); }
    if (b.hasAttribute('data-make')) return send({ kind: 'card', name: el.querySelector('[data-new]').value, party_key: key });
    if (b.dataset.pick) { el.dataset.pick = b.dataset.pick; el.querySelectorAll('[data-pick]').forEach((x) => x.classList.toggle('btn-main', x === b)); return; }
    if (b.dataset.manage) return openParties({ kind: b.dataset.manage, onChange: async () => { await loadNames(); if (form === 'route') draw(); } });
    if (b.dataset.mkdef) return send({ kind: 'route', id: b.dataset.mkdef, make_default: true });
    if (b.dataset.trdef) return send({ kind: 'transport', id: b.dataset.trdef, make_default: true });
    if (b.dataset.arch) return send({ kind: b.dataset.arch, id: b.dataset.id, archive: true });
    if (b.dataset.end) return send({ kind: 'deal', id: b.dataset.end, end: true });
    if (b.dataset.save) { const k = b.dataset.save, p = { kind: k }; el.querySelectorAll(`[data-box="${k}"] [data-f]`).forEach((i) => { p[i.dataset.f] = i.value.trim(); });
      if (k === 'route' && PK && p.route !== 'Direct') { const who = p.who || ''; if (!who) return toast(L('needName'), true);
        if (who.startsWith('p:')) p.person_id = who.slice(2); else p.partner_id = who.slice(2);
        p.sub_person_ids = [...el.querySelectorAll('[data-sub]')].filter((x) => x.checked).map((x) => x.dataset.sub); delete p.who; delete p.route; }
      else if (k === 'route' && p.route !== 'Direct' && (!p.account || p.account === '__new')) return toast(L('needName'), true);
      if (p.person === '__new') p.person = ''; if (p.sales_person === '__new') p.sales_person = '';
      if (k === 'deal') { const r = (d.routes || [])[Number((el.querySelector('[data-dealroute]') || {}).value) || 0] || { kind: 'Direct' }; p.route = r.kind; p.account = r.account || '';
        p.deal_kind = [...el.querySelectorAll('[data-dk]')].filter((x) => x.checked).map((x) => x.dataset.dk).join(', '); }
      if (k.startsWith('bedit:')) { p.kind = 'branch'; p.id = k.slice(6); return send(p); }
      if (k.startsWith('tedit:')) { p.kind = 'transport'; p.id = k.slice(6); if (!p.name) return toast(L('needName'), true); return send(p); }
      if (k === 'transport') { if (p.transport_id === '__new' || !p.transport_id) { delete p.transport_id; if (!p.name) return toast(L('needName'), true); } }
      if (k === 'card') p.id = d.card.id; else p.card_id = d.card.id; if (k === 'branch') p.party_key = el.dataset.pick || ''; return send(p); } };
  draw(); document.body.appendChild(el); loadNames().then(() => { if (form) draw(); }); await load(); return el;
}
