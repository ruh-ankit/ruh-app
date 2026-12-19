// Ruh Central — Parties (Ankit 5 Dec 2026): agents, Araths and transports are ACCOUNTS saved once, each with its details and its own
// staff (names + phone numbers). Every app picks from these lists; nobody types a name twice.
// Three levels, decided by the server: Pick (all card staff see the lists) · Ask (staff add = "Waiting", not usable until approved) ·
// Change (Admin and above add, edit, approve, archive). FAIL CLOSED: on any error only a plain message shows.
import { rpc } from './auth.js';
import { save } from './save.js';
import { numberFields, readPerson, tidyPerson, personMsg, POSTS, postName } from './person_card.js';
import { pick, lang } from './words.js';
import { esc } from './core.js';
import { fmtName, fmtNum, fmtStamp } from './format.js';
import { toast } from './ui.js';
import { pmCss, pmGradeBig } from './premium.js';

const W = {
  en: { title: 'Agents, Araths, Transports', Agent: 'Agents', Arat: 'Araths', Transport: 'Transports', close: 'Close', back: 'Back', search: 'Search name, place, GST', add: '+ Add', ask: 'Ask to add',
    name: 'Name', city: 'Place', gstin: 'GST number', phone: 'Office phone', godown: 'Godown', address: 'Office address', branches: 'Branches', addB: '+ Add branch', bname: 'Branch place', bphone: 'Branch phone', baddr: 'Branch address', atB: 'Branch', mainO: 'Main office', noB: 'No branches added yet.', note: 'Note', save: 'Save', cancel: 'Cancel', edit: 'Edit', people: 'People', addP: '+ Add person', pname: 'Name', role: 'Role', pphone: 'Main phone', pphone2: 'Other phone', wa: 'WhatsApp', main: 'main', other: 'other', appT: 'Agent app access', appNo: 'No app access yet.', appGive: 'Give app access', appMob: 'Mobile for sign-in', appOn: 'Access is on', appOff: 'Access is off', appTurnOff: 'Switch off', appTurnOn: 'Switch on', appNew: 'New PIN', appLink: 'Agent opens', appPin: 'PIN — tell the agent yourself', appPilot: 'This agent is not in the pilot list yet.', appUnl: 'This account is not linked to the agent app yet.', morePh: 'More phones', pt: 'Phone is', Office: 'Office', Personal: 'Personal', Accounts: 'Accounts', cOrder: 'Order contact', cPay: 'Payment contact', missT: 'Missing details', mphone: 'phone', mgst: 'GST', maddress: 'address', mpeople: 'people', mroute: 'agent / direct', mtransport: 'transport', Customer: 'Customers', allGood: 'Nothing is missing.', pphone3: 'Third phone', another: '+ Another person', saveAll: 'Save all', person: 'Person',
    used: 'Used by', custs: 'customers', none: 'Nothing here yet.', waiting: 'Waiting', askedBy: 'asked by', approve: 'Approve', reject: 'Reject', archive: 'Archive', remove: 'Remove', call: 'Call', saved: 'Saved', sent: 'Sent for approval',
    err: 'Could not open. Please try again.', loading: 'Loading…', askNote: 'It can be used after an Admin approves.', sure: 'Sure?', noPeople: 'No people added yet.', pn: 'people', needName: 'Type the name first.',
    Owner: 'Owner', 'Sales staff': 'Sales staff', Accountant: 'Accountant', Manager: 'Manager', Other: 'Other' },
  hi: { title: 'एजेंट, आढ़त, ट्रांसपोर्ट', Agent: 'एजेंट', Arat: 'आढ़त', Transport: 'ट्रांसपोर्ट', close: 'बंद करें', back: 'वापस', search: 'नाम, जगह, GST खोजें', add: '+ जोड़ें', ask: 'जोड़ने को कहें',
    name: 'नाम', city: 'जगह', gstin: 'GST नंबर', phone: 'ऑफ़िस फ़ोन', godown: 'गोदाम', address: 'ऑफ़िस का पता', branches: 'शाखाएँ', addB: '+ शाखा जोड़ें', bname: 'शाखा की जगह', bphone: 'शाखा का फ़ोन', baddr: 'शाखा का पता', atB: 'शाखा', mainO: 'मुख्य ऑफ़िस', noB: 'अभी कोई शाखा नहीं जोड़ी।', note: 'नोट', save: 'सेव करें', cancel: 'रद्द करें', edit: 'बदलें', people: 'लोग', addP: '+ व्यक्ति जोड़ें', pname: 'नाम', role: 'काम', pphone: 'मुख्य फ़ोन', pphone2: 'दूसरा फ़ोन', wa: 'WhatsApp', main: 'मुख्य', other: 'दूसरा', appT: 'एजेंट ऐप की पहुँच', appNo: 'अभी ऐप की पहुँच नहीं है।', appGive: 'ऐप की पहुँच दें', appMob: 'साइन-इन का मोबाइल', appOn: 'पहुँच चालू है', appOff: 'पहुँच बंद है', appTurnOff: 'बंद करें', appTurnOn: 'चालू करें', appNew: 'नया पिन', appLink: 'एजेंट यह खोले', appPin: 'पिन — एजेंट को ख़ुद बताएँ', appPilot: 'यह एजेंट अभी पायलट सूची में नहीं है।', appUnl: 'यह खाता अभी एजेंट ऐप से जुड़ा नहीं है।', morePh: 'और फ़ोन', pt: 'यह फ़ोन', Office: 'ऑफ़िस', Personal: 'निजी', Accounts: 'अकाउंट्स', cOrder: 'ऑर्डर के लिए', cPay: 'पेमेंट के लिए', missT: 'अधूरी जानकारी', mphone: 'फ़ोन', mgst: 'GST', maddress: 'पता', mpeople: 'लोग', mroute: 'एजेंट / सीधा', mtransport: 'ट्रांसपोर्ट', Customer: 'ग्राहक', allGood: 'कुछ अधूरा नहीं है।', pphone3: 'तीसरा फ़ोन', another: '+ एक और व्यक्ति', saveAll: 'सब सेव करें', person: 'व्यक्ति',
    used: 'कहाँ लगा है', custs: 'ग्राहक', none: 'अभी कुछ नहीं है।', waiting: 'रुका है', askedBy: 'किसने कहा', approve: 'मंज़ूर करें', reject: 'नामंज़ूर', archive: 'आर्काइव', remove: 'हटाएँ', call: 'कॉल', saved: 'सेव हो गया', sent: 'मंज़ूरी के लिए भेजा',
    err: 'खुल नहीं पाया। फिर कोशिश करें।', loading: 'खुल रहा है…', askNote: 'एडमिन की मंज़ूरी के बाद इस्तेमाल होगा।', sure: 'पक्का?', noPeople: 'अभी कोई व्यक्ति नहीं जोड़ा।', pn: 'लोग', needName: 'पहले नाम लिखें।',
    Owner: 'मालिक', 'Sales staff': 'सेल्स स्टाफ़', Accountant: 'अकाउंटेंट', Manager: 'मैनेजर', Other: 'अन्य' },
  bn: { title: 'এজেন্ট, আড়ত, ট্রান্সপোর্ট', Agent: 'এজেন্ট', Arat: 'আড়ত', Transport: 'ট্রান্সপোর্ট', close: 'বন্ধ করুন', back: 'ফিরুন', search: 'নাম, জায়গা, GST খুঁজুন', add: '+ যোগ', ask: 'যোগ করতে বলুন',
    name: 'নাম', city: 'জায়গা', gstin: 'GST নম্বর', phone: 'অফিস ফোন', godown: 'গোডাউন', address: 'অফিসের ঠিকানা', branches: 'শাখা', addB: '+ শাখা যোগ', bname: 'শাখার জায়গা', bphone: 'শাখার ফোন', baddr: 'শাখার ঠিকানা', atB: 'শাখা', mainO: 'মূল অফিস', noB: 'এখনো কোনো শাখা যোগ হয়নি।', note: 'নোট', save: 'সেভ করুন', cancel: 'বাতিল', edit: 'বদলান', people: 'লোক', addP: '+ লোক যোগ', pname: 'নাম', role: 'কাজ', pphone: 'মূল ফোন', pphone2: 'অন্য ফোন', wa: 'WhatsApp', main: 'মূল', other: 'অন্য', appT: 'এজেন্ট অ্যাপের অ্যাক্সেস', appNo: 'এখনো অ্যাপের অ্যাক্সেস নেই।', appGive: 'অ্যাপের অ্যাক্সেস দিন', appMob: 'সাইন-ইনের মোবাইল', appOn: 'অ্যাক্সেস চালু', appOff: 'অ্যাক্সেস বন্ধ', appTurnOff: 'বন্ধ করুন', appTurnOn: 'চালু করুন', appNew: 'নতুন পিন', appLink: 'এজেন্ট এটি খুলবেন', appPin: 'পিন — এজেন্টকে নিজে বলুন', appPilot: 'এই এজেন্ট এখনো পাইলট তালিকায় নেই।', appUnl: 'এই অ্যাকাউন্ট এখনো এজেন্ট অ্যাপের সঙ্গে যুক্ত নয়।', morePh: 'আরও ফোন', pt: 'এই ফোন', Office: 'অফিস', Personal: 'ব্যক্তিগত', Accounts: 'অ্যাকাউন্টস', cOrder: 'অর্ডারের জন্য', cPay: 'পেমেন্টের জন্য', missT: 'অসম্পূর্ণ তথ্য', mphone: 'ফোন', mgst: 'GST', maddress: 'ঠিকানা', mpeople: 'লোক', mroute: 'এজেন্ট / সরাসরি', mtransport: 'ট্রান্সপোর্ট', Customer: 'কাস্টমার', allGood: 'কিছু অসম্পূর্ণ নেই।', pphone3: 'তৃতীয় ফোন', another: '+ আরেকজন', saveAll: 'সব সেভ করুন', person: 'লোক',
    used: 'কোথায় ব্যবহার', custs: 'কাস্টমার', none: 'এখনো কিছু নেই।', waiting: 'অপেক্ষায়', askedBy: 'কে বলেছে', approve: 'অনুমোদন', reject: 'বাতিল করুন', archive: 'আর্কাইভ', remove: 'সরান', call: 'কল', saved: 'সেভ হয়েছে', sent: 'অনুমোদনের জন্য পাঠানো হল',
    err: 'খোলা গেল না। আবার চেষ্টা করুন।', loading: 'খুলছে…', askNote: 'অ্যাডমিন অনুমোদন করলে ব্যবহার হবে।', sure: 'নিশ্চিত?', noPeople: 'এখনো কোনো লোক যোগ হয়নি।', pn: 'জন', needName: 'আগে নাম লিখুন।',
    Owner: 'মালিক', 'Sales staff': 'সেলস স্টাফ', Accountant: 'অ্যাকাউন্ট্যান্ট', Manager: 'ম্যানেজার', Other: 'অন্য' },
};
const L = pick(W);
const KINDS = ['Agent', 'Arat', 'Transport'], ROLES = ['Owner', 'Sales staff', 'Accountant', 'Manager', 'Other'];
const CSS = `.pt-wrap{position:fixed;inset:0;z-index:64;background:#f6f1ea;overflow:auto;padding:12px}.pt-in{max-width:760px;margin:0 auto;display:grid;gap:10px}
.pt-bar{display:flex;justify-content:space-between;align-items:center;gap:8px}.pt-bar b{font-size:16px}.pt-wrap button{min-height:44px}
.pt-seg{display:flex;background:var(--gold-soft,#F3ECE0);border-radius:999px;padding:3px}.pt-seg button{flex:1;min-height:38px;padding:0 8px;font-size:13.5px;color:var(--ink)}.pt-seg button.on{background:#fff;color:var(--maroon);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.pt-tools{display:flex;gap:8px}.pt-tools input{flex:1;min-width:0;min-height:44px}.pt-tools button{white-space:nowrap}
.pt-card{background:#fff;border-radius:14px;padding:4px 14px;display:grid}.pt-card h3{margin:10px 0 2px;font-size:13px;color:var(--maroon)}
.pt-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eee4d8;width:100%;background:none;border-radius:0;text-align:left;color:var(--ink);font:inherit;min-height:0}
.pt-row:first-child{border-top:0}.pt-row small{color:var(--mute);font-size:12.5px}.pt-row .r{color:var(--mute);font-size:12.5px;text-align:right;white-space:nowrap}
.pt-chip{display:inline-block;font-size:11px;border-radius:999px;padding:1px 8px;background:#FFF1D6;color:#7A5A1E;font-weight:600;margin-left:6px}
.pt-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:10px 0}.pt-f label{display:grid;gap:2px;font-size:12px;color:var(--mute)}.pt-f input,.pt-f select{min-height:44px;width:100%}
.pt-acts{display:flex;gap:8px;justify-content:flex-end;padding:0 0 10px;flex-wrap:wrap}.pt-wrap a[href^="tel"],.cc-wrap a[href^="tel"]{color:var(--maroon);text-decoration:none;font-weight:600}.pt-wa{display:inline-block;font-size:11px;font-weight:600;border-radius:999px;padding:1px 8px;background:#E7F3EC;color:#1F7A45!important}.pt-note{background:#FFF7E6;border:1px solid #E8C97A;border-radius:10px;padding:8px 10px;font-size:12.5px;color:#7A5A1E}`;
const inp = (k, label, v, tel) => `<label>${esc(label)}<input data-f="${k}" value="${esc(v ?? '')}"${tel ? ' inputmode="tel"' : ''} autocomplete="off"></label>`;
// a person has a MAIN phone and may have an OTHER one; each can be marked as on WhatsApp (Ankit 6 Dec)
const digits = (p) => String(p || '').replace(/[^0-9]/g, '');
const waLink = (p) => { const n = digits(p); return n.length >= 10 ? `https://wa.me/${n.length === 10 ? '91' + n : n}` : ''; };
const phoneHtml = (p, wa, tag) => (p ? `<span style="white-space:nowrap"><a href="tel:${esc(String(p).replace(/[^0-9+]/g, ''))}">${esc(p)}</a>${tag ? ` <small>${esc(tag)}</small>` : ''}${wa && waLink(p) ? ` <a class="pt-wa" href="${esc(waLink(p))}" target="_blank" rel="noopener">${esc(L('wa'))}</a>` : ''}</span>` : '');
const PT = ['Office', 'Personal', 'Accounts'];
const ptSel = (k, v) => `<label>${esc(L('pt'))}<select data-f="${k}"><option value=""></option>${PT.map((t) => `<option value="${t}"${v === t ? ' selected' : ''}>${esc(L(t))}</option>`).join('')}</select></label>`;
const tick = (k, label, on) => `<label style="display:flex;align-items:center;gap:8px;min-height:46px;color:var(--ink);font-size:14px"><input type="checkbox" data-f="${k}"${on ? ' checked' : ''} style="width:22px;height:22px;min-height:0;flex:none">${esc(label)}</label>`;
const roleName = (r) => (ROLES.includes(r) ? L(r) : postName(r));
const pFields = (q, brs = [], grp = '') => { const roles = [...ROLES, ...POSTS.filter((x) => !ROLES.includes(x))]; if (q.role && !roles.includes(q.role)) roles.push(q.role);
  return inp('name', L('pname'), q.name) + (brs.length ? `<label>${esc(L('atB'))}<select data-f="branch_id"><option value="">${esc(L('mainO'))}</option>${brs.map((b) => `<option value="${esc(b.id)}"${q.branch_id === b.id ? ' selected' : ''}>${esc(fmtName(b.name))}</option>`).join('')}</select></label>` : '') + `<label>${esc(L('role'))}<select data-f="role">${roles.map((r) => `<option value="${esc(r)}"${(q.role || 'Sales staff') === r ? ' selected' : ''}>${esc(roleName(r))}</option>`).join('')}</select></label>`
  + `<div style="grid-column:1/-1">${numberFields(q, grp)}</div>` + tick('for_order', L('cOrder'), q.for_order) + tick('for_pay', L('cPay'), q.for_pay)
  + `<details style="grid-column:1/-1"${q.t1 || q.t2 || q.t3 ? ' open' : ''}><summary style="min-height:40px;display:flex;align-items:center;color:var(--maroon);font-weight:600;font-size:13.5px;cursor:pointer">${esc(L('pt'))}</summary><div class="pt-f" style="padding:4px 0 0">${ptSel('t1', q.t1) + ptSel('t2', q.t2) + ptSel('t3', q.t3)}</div></details>`; };
/** the three numbers go through the same check as the Directory person card: 10 digits, no number twice, a tick on each, and the two "first" marks */
const tidyP = (r) => { const t = tidyPerson({ ...r, role: r.role || '-' }); if (!t.ok) { toast(personMsg(t), true); return null; } return { ...r, ...t.p, role: r.role }; };
const msgOf = (r, d) => (r && (r['msg_' + lang()] || r.msg)) || d;

/** opens the lists; opt.kind = which list first; opt.onChange() runs after anything is saved (so the caller can reload its picks) */
export async function openParties(opt = {}) {
  if (document.querySelector('.pt-wrap')) return;
  if (!document.getElementById('pt-css')) { const st = document.createElement('style'); st.id = 'pt-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'pt-wrap';
  const S = { kind: KINDS.includes(opt.kind) ? opt.kind : 'Agent', q: '', list: null, can: false, one: null, form: '', msg: L('loading') };
  const changed = () => { try { if (opt.onChange) opt.onChange(); } catch (_) { /* the caller's own business */ } };
  const loadList = async () => { S.list = null; S.msg = L('loading'); draw(); try { const r = await rpc('ruh_central_parties', { p_kind: S.kind }); S.list = (r && r.rows) || []; S.can = !!(r && r.can_edit); S.msg = ''; } catch (_) { S.list = null; S.msg = L('err'); } draw(); };
  const loadOne = async (id) => { try { const r = await rpc('ruh_central_party', { p_id: id }); S.one = r && r.ok ? r : null; if (!S.one) toast(L('err'), true); } catch (_) { S.one = null; toast(L('err'), true); } S.form = ''; S.acc = null; S.pin = null; draw();
    // agent app access (Ankit 6 Dec): only the Super Admin gets an answer; the PIN is made only when he presses the button
    // the grade of an agent or an Arath, big, for staff only (Ankit 6 Dec) — the same grade Business Analysis works out
    if (S.one && S.one.kind !== 'Transport') { const nm = S.one.party.name; S.grade = null; rpc('ruh_grade_of', { p_kind: 'agent', p_key: nm }).then((g) => { if (S.one && S.one.party.name === nm && g && g.g) { S.grade = g; pmCss(); draw(); } }).catch(() => {}); }
    if (S.one && S.one.kind === 'Agent') { try { const a = await rpc('ruh_central_agent_access', { p_id: id }); if (S.one && S.one.party.id === id && a && a.ok) { S.acc = a; draw(); } } catch (_) { /* no access card */ } } };
  const send = async (p, okMsg) => { try { const r = await save('ruh_central_party_save', { p }); if (!r || r.ok === false) { toast(msgOf(r, L('err')), true); return null; } toast(r.waiting ? L('sent') : okMsg || L('saved')); changed(); return r; } catch (_) { toast(L('err'), true); return null; } };
  const fields = (x, kind) => inp('name', L('name'), x.name) + inp('city', L('city'), x.city) + inp('address', L('address'), x.address) + inp('phone', L('phone'), x.phone, true) + inp('gstin', L('gstin'), x.gstin) + (kind === 'Arat' ? inp('godown', L('godown'), x.godown) : '') + inp('note', L('note'), x.note);
  const read = (box) => { const p = {}; el.querySelectorAll(`[data-box="${box}"] [data-f]`).forEach((i) => { p[i.dataset.f] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
    const bx = el.querySelector(`[data-box="${box}"]`); if (bx && bx.querySelector('[data-pcn]')) Object.assign(p, readPerson(bx)); return p; };
  function draw() {
    const bar = (t, backAttr) => `<div class="pt-bar"><button ${backAttr}>← ${esc(backAttr === 'data-close' ? L('close') : L('back'))}</button><b>${esc(t)}</b></div>`;
    if (S.one) { const x = S.one.party, k = S.one.kind, can = S.one.can_edit, pe = S.one.people || [], ub = S.one.used_by || [], brs = S.one.branches || [];
      const bform = (q) => `<div class="pt-f" data-box="b:${q ? esc(q.id) : 'new'}">${inp('name', L('bname'), q ? q.name : '')}${inp('address', L('baddr'), q ? q.address : '')}${inp('phone', L('bphone'), q ? q.phone : '', true)}</div><div class="pt-acts">${q ? `<button data-brem="${esc(q.id)}">${esc(L('remove'))}</button>` : ''}<button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="b:${q ? esc(q.id) : 'new'}">${esc(L('save'))}</button></div>`;
      el.innerHTML = `<div class="pt-in">${bar(`${fmtName(x.name)} · ${x.id}`, 'data-up')}
        ${S.grade && S.grade.g ? `<div class="pm-grline" data-pgrade style="padding:4px 2px 0">${pmGradeBig(S.grade.g, ({ en: 'Grade', hi: 'ग्रेड', bn: 'গ্রেড' })[lang()] || 'Grade')}<span>${S.grade.score != null ? `${esc(({ en: 'Score', hi: 'अंक', bn: 'নম্বর' })[lang()] || 'Score')} ${fmtNum(S.grade.score)}` : ''}</span></div>` : ''}
        ${x.status === 'Waiting' ? `<div class="pt-note">${esc(L('waiting'))} · ${esc(L('askedBy'))} ${esc(fmtName(x.asked_by || ''))}${can ? `<div class="pt-acts" style="padding:8px 0 0"><button data-do="reject">${esc(L('reject'))}</button><button class="btn-main" data-do="approve">${esc(L('approve'))}</button></div>` : ` · ${esc(L('askNote'))}`}</div>` : ''}
        <div class="pt-card">${S.form === 'edit' ? `<div class="pt-f" data-box="edit">${fields(x, k)}</div><div class="pt-acts"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="edit">${esc(L('save'))}</button></div>`
          : `${[[L('city'), x.city], [L('address'), x.address], [L('gstin'), x.gstin], [L('phone'), x.phone], k === 'Arat' ? [L('godown'), x.godown] : null, [L('note'), x.note]].filter((r) => r && r[1]).map(([a, b]) => `<div class="pt-row"><b>${esc(a)}</b><span class="r">${esc(b)}</span></div>`).join('') || `<div class="pt-row"><small>${esc(L('none'))}</small></div>`}
            ${can ? `<div class="pt-acts" style="padding-top:8px"><button data-do="archive">${esc(L('archive'))}</button><button data-form="edit">${esc(L('edit'))}</button></div>` : ''}`}</div>
        ${S.acc ? `<div class="pt-card" data-appacc><h3>${esc(L('appT'))}</h3>${!S.acc.linked ? `<div class="pt-row"><small>${esc(L('appUnl'))}</small></div>` : !S.acc.pilot ? `<div class="pt-row"><small>${esc(L('appPilot'))}</small></div>`
          : `${S.pin ? `<div class="pt-note" data-apppin style="margin:8px 0"><b>${esc(L('appPin'))}</b><div style="font-size:28px;font-weight:700;color:var(--maroon)">${esc(S.pin.pin)}</div><small>${esc(S.pin.mobile || '')}</small></div>` : ''}
            <div class="pt-row" data-applink><small>${esc(L('appLink'))}: <b>app.ruh.org.in/a</b></small></div>
            ${S.acc.has_login ? `<div class="pt-row"><span><b>${esc(S.acc.active ? L('appOn') : L('appOff'))}</b><br><small>${esc(S.acc.mobile || '')}</small></span><span class="r"><button data-app="${S.acc.active ? 'off' : 'on'}">${esc(S.acc.active ? L('appTurnOff') : L('appTurnOn'))}</button> <button data-app="reset">${esc(L('appNew'))}</button></span></div>`
              : `<div class="pt-row"><small>${esc(L('appNo'))}</small></div><div class="pt-f" data-box="app">${inp('mobile', L('appMob'), ((pe.find((q) => q.phone) || {}).phone) || x.phone || '', true)}</div><div class="pt-acts"><button class="btn-main" data-app="make">${esc(L('appGive'))}</button></div>`}`}</div>` : ''}
        <div class="pt-card" data-brs><h3>${esc(L('branches'))}${brs.length ? ' · ' + fmtNum(brs.length) : ''}</h3>
          ${brs.map((q) => (S.form === 'b:' + q.id ? bform(q) : `<div class="pt-row"><span><b>${esc(fmtName(q.name))}</b><br><small>${esc(q.address || '')}</small></span><span class="r">${phoneHtml(q.phone, false, '')}${can ? ` <button data-form="b:${esc(q.id)}" style="min-height:36px;padding:0 10px">${esc(L('edit'))}</button>` : ''}</span></div>`)).join('') || (S.form === 'b:new' ? '' : `<div class="pt-row"><small>${esc(L('noB'))}</small></div>`)}
          ${S.form === 'b:new' ? bform(null) : can ? `<div class="pt-acts" style="padding-top:8px"><button data-form="b:new">${esc(L('addB'))}</button></div>` : ''}</div>
        <div class="pt-card" data-ppl><h3>${esc(L('people'))}${pe.length ? ' · ' + fmtNum(pe.length) : ''}</h3>
          ${pe.map((q) => S.form === 'p:' + q.id ? `<div class="pt-f" data-box="p:${esc(q.id)}">${pFields(q, brs)}</div><div class="pt-acts"><button data-prem="${esc(q.id)}">${esc(L('remove'))}</button><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="p:${esc(q.id)}">${esc(L('save'))}</button></div>`
            : `<div class="pt-row"><span><b>${esc(fmtName(q.name))}</b> <small>${esc([L(q.role) || q.role || '', (brs.find((b) => b.id === q.branch_id) || {}).name ? fmtName((brs.find((b) => b.id === q.branch_id) || {}).name) : ''].filter(Boolean).join(' · '))}</small></span><span class="r" style="white-space:normal;display:grid;justify-items:end;gap:2px">${phoneHtml(q.phone, q.wa, q.t1 ? L(q.t1) : q.phone2 ? L('main') : '')}${phoneHtml(q.phone2, q.wa2, q.t2 ? L(q.t2) : L('other'))}${phoneHtml(q.phone3, q.wa3, q.t3 ? L(q.t3) : L('other'))}${q.for_order || q.for_pay ? `<span>${q.for_order ? `<span class="pt-chip" style="background:#E8EEF9;color:#2C56A0">${esc(L('cOrder'))}</span>` : ''}${q.for_pay ? `<span class="pt-chip" style="background:#E7F3EC;color:#1F7A45">${esc(L('cPay'))}</span>` : ''}</span>` : ''}${can ? ` <button data-form="p:${esc(q.id)}" style="min-height:36px;padding:0 10px">${esc(L('edit'))}</button>` : ''}</span></div>`).join('') || `<div class="pt-row"><small>${esc(L('noPeople'))}</small></div>`}
          ${S.form === 'p:new' ? `${Array.from({ length: S.np || 1 }, (_, i) => `${(S.np || 1) > 1 ? `<h3 style="margin-top:12px">${esc(L('person'))} ${fmtNum(i + 1)}</h3>` : ''}<div class="pt-f" data-box="pn:${i}" data-pnew>${pFields((S.drafts || [])[i] || {}, brs, 'n' + i)}</div>`).join('')}
            <div class="pt-acts"><button data-pmore>${esc(L('another'))}</button><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-saveall>${esc((S.np || 1) > 1 ? L('saveAll') : L('save'))}</button></div>`
            : can ? `<div class="pt-acts" style="padding-top:8px"><button data-form="p:new">${esc(L('addP'))}</button></div>` : ''}</div>
        <div class="pt-card"><h3>${esc(L('used'))} · ${fmtNum(ub.length)} ${esc(L('custs'))}</h3>${ub.slice(0, 40).map((c) => `<div class="pt-row"><span>${esc(fmtName(c.name))}</span><span class="r">${esc(c.id)}</span></div>`).join('') || `<div class="pt-row"><small>${esc(L('none'))}</small></div>`}</div>
        ${x.updated_by ? `<small style="color:var(--mute)">${esc(fmtStamp(x.updated_at, x.updated_by))}</small>` : ''}</div>`;
      return; }
    const q = S.q.trim().toLowerCase(), rows = (S.list || []).filter((r) => !q || `${r.name} ${r.city || ''} ${r.gstin || ''} ${r.phone || ''} ${r.id}`.toLowerCase().includes(q));
    el.innerHTML = `<div class="pt-in">${bar(L('title'), 'data-close')}
      <div class="pt-seg">${KINDS.map((k) => `<button class="${S.kind === k ? 'on' : ''}" data-kind="${k}">${esc(L(k))}</button>`).join('')}</div>
      <div class="pt-tools"><input data-q type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}"><button class="btn-main" data-form="new">${esc(S.can ? L('add') : L('ask'))}</button></div>
      ${S.form === 'new' ? `<div class="pt-card"><div class="pt-f" data-box="new">${fields({}, S.kind)}</div>${S.can ? '' : `<div class="pt-note" style="margin-bottom:10px">${esc(L('askNote'))}</div>`}<div class="pt-acts"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="new">${esc(L('save'))}</button></div></div>` : ''}
      ${S.list ? `<div class="pt-card" data-ptlist>${rows.slice(0, 200).map((r) => `<button class="pt-row" data-open="${esc(r.id)}"><span><b>${esc(fmtName(r.name))}</b> <small>${esc(r.id)}</small>${r.status === 'Waiting' ? `<span class="pt-chip">${esc(L('waiting'))}</span>` : ''}<br><small>${esc([r.city, r.people ? `${fmtNum(r.people)} ${L('pn')}` : '', r.used ? `${fmtNum(r.used)} ${L('custs')}` : '', r.status === 'Waiting' && r.asked_by ? `${L('askedBy')} ${fmtName(r.asked_by)}` : ''].filter(Boolean).join(' · '))}</small></span><span class="r">›</span></button>`).join('') || `<div class="pt-row"><small>${esc(L('none'))}</small></div>`}</div>`
        : `<div class="pt-card"><div class="pt-row"><small>${esc(S.msg)}</small></div></div>`}</div>`;
    const qi = el.querySelector('[data-q]'); if (qi) qi.oninput = () => { S.q = qi.value; draw(); const n = el.querySelector('[data-q]'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (_) { /* some inputs cannot */ } };
  }
  el.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return el.remove();
    if (b.hasAttribute('data-up')) { S.one = null; S.form = ''; return loadList(); }
    if (b.hasAttribute('data-cancel')) { S.form = ''; S.np = 1; S.drafts = []; return draw(); }
    if (b.dataset.kind) { S.kind = b.dataset.kind; S.q = ''; S.form = ''; return loadList(); }
    if (b.dataset.form) { S.form = b.dataset.form; return draw(); }
    if (b.dataset.open) return loadOne(b.dataset.open);
    if (b.hasAttribute('data-pmore') || b.hasAttribute('data-saveall')) { const n = S.np || 1, rows = Array.from({ length: n }, (_, i) => read('pn:' + i));
      if (b.hasAttribute('data-pmore')) { S.drafts = rows; S.np = Math.min(12, n + 1); draw(); const f = el.querySelector(`[data-box="pn:${S.np - 1}"] [data-f="name"]`); if (f) f.focus(); return; }
      const good = rows.filter((r) => r.name).map(tidyP); if (!good.length) return toast(L('needName'), true); if (good.includes(null)) return;
      b.disabled = true; let done = 0; for (const r of good) { if (await send({ ...r, id: S.one.party.id, do: 'person', person_id: '' })) done++; else break; }   // many people, one Save
      if (done === good.length) { S.np = 1; S.drafts = []; loadOne(S.one.party.id); } else { S.drafts = good.slice(done); S.np = S.drafts.length; b.disabled = false; draw(); } return; }
    if (b.dataset.app && S.acc && S.acc.agent) { const d0 = b.dataset.app, mob = d0 === 'make' ? read('app').mobile : undefined; b.disabled = true;
      try { const r = await rpc('ruh_agent_login', { p: { id: S.acc.agent, do: d0, mobile: mob } }); if (!r || r.ok === false) toast(msgOf(r, L('err')), true); else { toast(msgOf(r, L('saved'))); const pin = r.pin ? { pin: r.pin, mobile: r.mobile } : null; const a = await rpc('ruh_central_agent_access', { p_id: S.one.party.id }); if (a && a.ok) S.acc = a; S.pin = pin; } } catch (_) { toast(L('err'), true); }
      return draw(); }
    if (b.dataset.brem) { if (await send({ id: S.one.party.id, do: 'branch_archive', branch_id: b.dataset.brem })) loadOne(S.one.party.id); return; }
    if (b.dataset.prem) { if (await send({ id: S.one.party.id, do: 'person_archive', person_id: b.dataset.prem })) loadOne(S.one.party.id); return; }
    if (b.dataset.do) { const r = await send({ id: S.one.party.id, do: b.dataset.do }); if (r) { if (b.dataset.do === 'approve') loadOne(S.one.party.id); else { S.one = null; loadList(); } } return; }
    if (b.dataset.save) { const k = b.dataset.save, p = read(k); if (!p.name) return toast(L('needName'), true);
      if (k === 'new') { const r = await send({ ...p, kind: S.kind }); if (r) { S.form = ''; if (r.waiting) loadList(); else loadOne(r.id); } return; }
      if (k.startsWith('b:')) { if (await send({ ...p, id: S.one.party.id, do: 'branch', branch_id: k === 'b:new' ? '' : k.slice(2) })) loadOne(S.one.party.id); return; }
      if (k === 'edit') { if (await send({ ...p, id: S.one.party.id })) loadOne(S.one.party.id); return; }
      const pp = tidyP(p); if (!pp) return;
      if (await send({ ...pp, id: S.one.party.id, do: 'person', person_id: k === 'p:new' ? '' : k.slice(2) })) loadOne(S.one.party.id); } };
  draw(); document.body.appendChild(el); if (opt.open) await loadOne(opt.open); else await loadList(); return el;
}

/** ONE list of what is missing on accounts and customer cards (Ankit 6 Dec): the team fills the gaps in one go */
export async function openMissing() {
  if (document.querySelector('.pt-wrap')) return;
  if (!document.getElementById('pt-css')) { const st = document.createElement('style'); st.id = 'pt-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'pt-wrap pt-miss'; let rows = null, msg = L('loading');
  const load = async () => { try { const r = await rpc('ruh_central_missing'); rows = Array.isArray(r) ? r : null; msg = rows ? '' : L('err'); } catch (_) { rows = null; msg = L('err'); } draw(); };
  const grp = (k) => (k === 'Customer' ? L('Customer') : L(k));
  function draw() { const ks = ['Agent', 'Arat', 'Transport', 'Customer'];
    el.innerHTML = `<div class="pt-in"><div class="pt-bar"><button data-close>← ${esc(L('close'))}</button><b>${esc(L('missT'))}${rows ? ' · ' + fmtNum(rows.length) : ''}</b></div>
      ${!rows ? `<div class="pt-card"><div class="pt-row"><small>${esc(msg)}</small></div></div>` : !rows.length ? `<div class="pt-card"><div class="pt-row"><small>${esc(L('allGood'))}</small></div></div>`
        : ks.map((k) => { const l = rows.filter((r) => r.kind === k); return l.length ? `<div class="pt-card" data-missk="${k}"><h3>${esc(grp(k))} · ${fmtNum(l.length)}</h3>${l.slice(0, 150).map((r) => `<button class="pt-row" ${k === 'Customer' ? 'disabled style="opacity:1"' : `data-mopen="${esc(r.id)}" data-mk="${k}"`}><span><b>${esc(fmtName(r.name))}</b> <small>${esc(r.id)}${r.city ? ' · ' + esc(r.city) : ''}</small><br><small style="color:#B3261E">${esc((r.missing || []).map((m) => L('m' + m)).join(', '))}</small></span>${k === 'Customer' ? '' : '<span class="r">›</span>'}</button>`).join('')}</div>` : ''; }).join('')}</div>`; }
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-close')) return el.remove();
    if (b.dataset.mopen) { el.remove(); openParties({ kind: b.dataset.mk, open: b.dataset.mopen, onChange: () => {} }); } };
  draw(); document.body.appendChild(el); await load(); return el;
}
