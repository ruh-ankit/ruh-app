// Ruh — the customer's OWN details (Ruh Central part 4, Ankit 5 Dec 2026). Opened only in the customer's own app.
// STRICT ISOLATION: this screen sends NO customer id. The server works out who is signed in (ruh_cust_my_details / ruh_cust_my_save)
// and returns only that customer's own card. FAIL CLOSED: on any error nothing is shown but a plain message.
// The customer SEES discount, credit days, agent and people (with Call). FILLS people, dates and a preferred transport at once.
// GST, billing, delivery address, a new branch or a new transport are "Sent to Ruh" and wait for approval.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtName, fmtNum, fmtDate } from '../../shared/format.js';
import { toast } from '../../shared/ui.js';

const W = {
  en: { ruhAcc: 'Ruh Accounts', addT: '+ New transport', tNote: 'Not in the list? Send it. Ruh will add it after checking.', title: 'My details', close: 'Close', loading: 'Loading…', err: 'Could not open. Please try again.', soon: 'Ruh is setting up your details.', terms: 'My terms', disc: 'Discount', credit: 'Credit days', days: 'days',
    contact: 'Who to call', agent: 'Agent', arat: 'Arath', direct: 'Direct with Ruh', ruhP: 'Ruh sales person', call: 'Call', people: 'My people', add: '+ Add', name: 'Name', role: 'Role', phone: 'Phone', bday: 'Birthday', anniv: 'Anniversary',
    save: 'Save', cancel: 'Cancel', remove: 'Remove', edit: 'Edit', transport: 'My transport', pickT: 'Pick transport', pref: 'Preferred', shop: 'Shop details', gst: 'GST number', shipTo: 'Send goods to', ask: 'Ask Ruh to change', sent: 'Sent to Ruh',
    what: 'What to change', gstW: 'GST number', billing: 'Billing name / address', ship_to: 'Delivery address', branch: 'New branch', newT: 'New transport', address: 'Address', city: 'City', note: 'Note', send: 'Send to Ruh',
    asks: 'My requests', Waiting: 'Waiting', Approved: 'Approved', Rejected: 'Not accepted', none: 'Nothing yet.', needName: 'Type the name first.', Owner: 'Owner', Purchaser: 'Purchaser', Accountant: 'Accountant', Manager: 'Manager', Other: 'Other', contactP: 'Contact person' },
  hi: { ruhAcc: 'Ruh अकाउंट्स', addT: '+ नया ट्रांसपोर्ट', tNote: 'सूची में नहीं है? भेज दें। Ruh जाँचकर जोड़ देगा।', title: 'मेरी जानकारी', close: 'बंद करें', loading: 'खुल रहा है…', err: 'खुल नहीं पाया। फिर कोशिश करें।', soon: 'Ruh आपकी जानकारी बना रहा है।', terms: 'मेरी शर्तें', disc: 'छूट', credit: 'उधार के दिन', days: 'दिन',
    contact: 'किसे कॉल करें', agent: 'एजेंट', arat: 'आढ़त', direct: 'सीधे Ruh से', ruhP: 'Ruh सेल्स पर्सन', call: 'कॉल', people: 'मेरे लोग', add: '+ जोड़ें', name: 'नाम', role: 'काम', phone: 'फ़ोन', bday: 'जन्मदिन', anniv: 'सालगिरह',
    save: 'सेव करें', cancel: 'रद्द करें', remove: 'हटाएँ', edit: 'बदलें', transport: 'मेरा ट्रांसपोर्ट', pickT: 'ट्रांसपोर्ट चुनें', pref: 'पसंदीदा', shop: 'दुकान की जानकारी', gst: 'GST नंबर', shipTo: 'माल कहाँ भेजें', ask: 'Ruh से बदलने को कहें', sent: 'Ruh को भेजा गया',
    what: 'क्या बदलना है', gstW: 'GST नंबर', billing: 'बिल का नाम / पता', ship_to: 'डिलीवरी का पता', branch: 'नई शाखा', newT: 'नया ट्रांसपोर्ट', address: 'पता', city: 'शहर', note: 'नोट', send: 'Ruh को भेजें',
    asks: 'मेरी माँगें', Waiting: 'रुका है', Approved: 'मंज़ूर', Rejected: 'नहीं माना गया', none: 'अभी कुछ नहीं।', needName: 'पहले नाम लिखें।', Owner: 'मालिक', Purchaser: 'ख़रीदार', Accountant: 'अकाउंटेंट', Manager: 'मैनेजर', Other: 'अन्य', contactP: 'संपर्क व्यक्ति' },
  bn: { ruhAcc: 'Ruh অ্যাকাউন্টস', addT: '+ নতুন ট্রান্সপোর্ট', tNote: 'তালিকায় নেই? পাঠিয়ে দিন। Ruh দেখে যোগ করবে।', title: 'আমার তথ্য', close: 'বন্ধ করুন', loading: 'খুলছে…', err: 'খোলা গেল না। আবার চেষ্টা করুন।', soon: 'Ruh আপনার তথ্য তৈরি করছে।', terms: 'আমার শর্ত', disc: 'ছাড়', credit: 'ধারের দিন', days: 'দিন',
    contact: 'কাকে কল করবেন', agent: 'এজেন্ট', arat: 'আড়ত', direct: 'সরাসরি Ruh', ruhP: 'Ruh সেলস পার্সন', call: 'কল', people: 'আমার লোক', add: '+ যোগ', name: 'নাম', role: 'কাজ', phone: 'ফোন', bday: 'জন্মদিন', anniv: 'বিবাহবার্ষিকী',
    save: 'সেভ করুন', cancel: 'বাতিল', remove: 'সরান', edit: 'বদলান', transport: 'আমার ট্রান্সপোর্ট', pickT: 'ট্রান্সপোর্ট বাছুন', pref: 'পছন্দের', shop: 'দোকানের তথ্য', gst: 'GST নম্বর', shipTo: 'মাল কোথায় যাবে', ask: 'Ruh-কে বদলাতে বলুন', sent: 'Ruh-কে পাঠানো হল',
    what: 'কী বদলাবেন', gstW: 'GST নম্বর', billing: 'বিলের নাম / ঠিকানা', ship_to: 'ডেলিভারির ঠিকানা', branch: 'নতুন শাখা', newT: 'নতুন ট্রান্সপোর্ট', address: 'ঠিকানা', city: 'শহর', note: 'নোট', send: 'Ruh-কে পাঠান',
    asks: 'আমার অনুরোধ', Waiting: 'অপেক্ষায়', Approved: 'অনুমোদিত', Rejected: 'গ্রহণ হয়নি', none: 'এখনো কিছু নেই।', needName: 'আগে নাম লিখুন।', Owner: 'মালিক', Purchaser: 'ক্রেতা', Accountant: 'অ্যাকাউন্ট্যান্ট', Manager: 'ম্যানেজার', Other: 'অন্য', contactP: 'যোগাযোগের লোক' },
};
const L = pick(W);
const ROLES = ['Owner', 'Purchaser', 'Accountant', 'Manager', 'Other'], WHAT = [['gst', 'gstW'], ['billing', 'billing'], ['ship_to', 'ship_to'], ['branch', 'branch'], ['transport', 'newT']];
const CSS = `.md-wrap{position:fixed;inset:0;z-index:66;background:var(--ivory);overflow:auto;padding:12px}.md-in{max-width:640px;margin:0 auto;display:grid;gap:12px}
.md-bar{display:flex;justify-content:space-between;align-items:center;gap:8px}.md-bar b{font-size:17px;color:var(--ink)}.md-wrap button{min-height:44px}
.md-hero{display:grid;grid-template-columns:1fr 1fr;gap:10px}.md-st{background:var(--maroon);border-radius:16px;padding:12px 16px;color:var(--edge);font-size:12.5px}.md-st b{display:block;font-size:24px;color:var(--edge);font-weight:700}
.md-card{background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:4px 16px 10px;box-shadow:0 2px 10px rgba(70,30,25,.04)}.md-card h3{display:flex;justify-content:space-between;align-items:center;margin:10px 0 2px;font-size:13px;color:var(--gold);font-weight:600}
.md-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--tint)}.md-row:first-of-type{border-top:0}.md-row small{color:var(--mute);font-size:12.5px;display:block}
.md-call{display:inline-flex;align-items:center;min-height:38px;padding:0 16px;border-radius:999px;background:var(--gold-tint);border:1px solid var(--edge);color:var(--maroon);font-weight:600;text-decoration:none;white-space:nowrap}
.md-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;padding:10px 0}.md-f label{display:grid;gap:2px;font-size:12px;color:var(--mute)}.md-f input,.md-f select{min-height:46px;width:100%}
.md-acts{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding-bottom:4px}.md-chip{font-size:11.5px;border-radius:999px;padding:2px 9px;font-weight:600;background:var(--gold-tint);color:var(--gold-ink)}.md-chip.ok{background:var(--green-soft);color:var(--green-2)}.md-chip.no{background:var(--maroon-soft);color:var(--maroon)}`;
const tel = (p) => `tel:${String(p || '').replace(/[^0-9+]/g, '')}`;
const who = (name, sub, phone) => `<div class="md-row"><span><b>${esc(fmtName(name || ''))}</b><small>${esc([sub, phone].filter(Boolean).join(' · '))}</small></span>${callBtn(phone)}</div>`;
const callBtn = (p) => (p ? `<a class="md-call" href="${esc(tel(p))}">${esc(L('call'))}</a>` : '');
const inp = (k, label, v, type) => `<label>${esc(label)}<input data-f="${k}" value="${esc(v ?? '')}"${type === 'tel' ? ' inputmode="tel"' : type === 'date' ? ' type="date"' : ''} autocomplete="off"></label>`;
const msgOf = (r, d) => (r && (r['msg_' + lang()] || r.msg)) || d;

/** opens the customer's own details. No id is passed: the server knows who is signed in. */
export async function openMyDetails() {
  if (document.querySelector('.md-wrap')) return;
  if (!document.getElementById('md-css')) { const st = document.createElement('style'); st.id = 'md-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'md-wrap'; let d = null, msg = L('loading'), form = '', what = 'gst';
  const load = async () => { try { const r = await rpc('ruh_cust_my_details'); d = r && typeof r === 'object' && 'shop' in r ? r : null; msg = d ? '' : L('err'); } catch (_) { d = null; msg = L('err'); } draw(); };
  const send = async (p) => { try { const r = await save('ruh_cust_my_save', { p }); if (!r || r.ok === false) { toast(msgOf(r, L('err')), true); return false; } toast(msgOf(r, L('save'))); form = ''; await load(); return true; } catch (_) { toast(L('err'), true); return false; } };
  const read = (box) => { const p = {}; el.querySelectorAll(`[data-box="${box}"] [data-f]`).forEach((i) => { p[i.dataset.f] = i.value.trim(); }); return p; };
  const pform = (q) => `<div class="md-f" data-box="${q ? 'p:' + esc(q.id) : 'p:new'}">${inp('name', L('name'), q ? q.name : '')}<label>${esc(L('role'))}<select data-f="role">${ROLES.map((r) => `<option value="${r}"${(q ? q.role : 'Purchaser') === r ? ' selected' : ''}>${esc(L(r))}</option>`).join('')}</select></label>
    ${inp('phone', L('phone'), q ? q.phone : '', 'tel')}${inp('birthday', L('bday'), q ? q.birthday : '', 'date')}${inp('anniversary', L('anniv'), q ? q.anniversary : '', 'date')}</div>
    <div class="md-acts">${q ? `<button data-prem="${esc(q.id)}">${esc(L('remove'))}</button>` : ''}<button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-psave="${q ? esc(q.id) : ''}">${esc(L('save'))}</button></div>`;
  function draw() {
    const bar = `<div class="md-bar"><button data-close>← ${esc(L('close'))}</button><b>${esc(L('title'))}</b></div>`;
    if (!d) { el.innerHTML = `<div class="md-in">${bar}<div class="md-card"><div class="md-row"><small>${esc(msg)}</small></div></div></div>`; return; }
    const r = d.route, dl = d.deal, br = d.branch || {}, pe = d.people || [], tr = d.transports || [], asks = d.asks || [];
    el.innerHTML = `<div class="md-in">${bar}<b style="font-size:20px">${esc(fmtName(d.shop || ''))}</b>
      ${!d.card ? `<div class="md-card"><div class="md-row"><small>${esc(L('soon'))}</small></div></div>` : ''}
      ${dl && (dl.discount_pct != null || dl.credit_days != null) ? `<div class="md-hero" data-mdterms>${dl.discount_pct != null ? `<div class="md-st"><b>${fmtNum(dl.discount_pct)}%</b>${esc(L('disc'))}</div>` : ''}${dl.credit_days != null ? `<div class="md-st"><b>${fmtNum(dl.credit_days)}</b>${esc(L('credit'))}</div>` : ''}</div>` : ''}
      ${d.card ? `<div class="md-card" data-mdcontact><h3>${esc(L('contact'))}</h3>
        ${(Array.isArray(d.routes) && d.routes.length ? d.routes : r ? [r] : [{ kind: 'Direct' }]).map((x) => (x.kind === 'Direct' ? `<div class="md-row" data-mddirect><span><b>${esc(L('direct'))}</b></span></div>`
          : who(x.account, x.kind === 'Arat' ? L('arat') : L('agent'), x.phone) + (x.person ? who(x.person, `${L('contactP')} · ${fmtName(x.account || '')}`, x.person_phone) : '')
            + (x.subs || []).map((q) => who(q.name, fmtName(x.account || ''), q.phone)).join(''))).join('')}
        ${d.sales_person ? who(d.sales_person, L('ruhP'), d.sales_phone) : ''}${d.accounts_phone ? `<div data-mdacc>${who(L('ruhAcc'), '', d.accounts_phone)}</div>` : ''}</div>
      <div class="md-card" data-mdpeople><h3><span>${esc(L('people'))}</span><button class="chip" data-form="p:new">${esc(L('add'))}</button></h3>
        ${pe.map((q) => (form === 'p:' + q.id ? pform(q) : `<div class="md-row"><span><b>${esc(fmtName(q.name))}</b><small>${esc([L(q.role) || q.role, q.phone, q.birthday ? `${L('bday')} ${fmtDate(q.birthday)}` : '', q.anniversary ? `${L('anniv')} ${fmtDate(q.anniversary)}` : ''].filter(Boolean).join(' · '))}</small></span>${q.mine ? `<button class="chip" data-form="p:${esc(q.id)}">${esc(L('edit'))}</button>` : ''}</div>`)).join('') || (form === 'p:new' ? '' : `<div class="md-row"><small>${esc(L('none'))}</small></div>`)}
        ${form === 'p:new' ? pform(null) : ''}</div>
      <div class="md-card" data-mdtr><h3>${esc(L('transport'))}</h3>${tr.map((t) => `<div class="md-row"><span><b>${esc(fmtName(t.name))}</b><small>${esc(t.city || '')}</small></span>${t.is_default ? `<span class="md-chip ok">${esc(L('pref'))}</span>` : ''}</div>`).join('')}
        <div class="md-f"><label>${esc(L('pickT'))}<select data-trpick><option value=""></option>${(d.transport_list || []).map((t) => `<option value="${esc(t.id)}">${esc(fmtName(t.name))}${t.city ? ' · ' + esc(t.city) : ''}</option>`).join('')}</select></label></div>
        ${form === 'tnew' ? `<div class="md-f" data-box="tnew">${inp('name', L('name'), '') + inp('phone', L('phone'), '', 'tel') + inp('city', L('city'), '')}</div><small style="color:var(--mute);font-size:12.5px">${esc(L('tNote'))}</small>
          <div class="md-acts"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-tsend>${esc(L('send'))}</button></div>` : `<div class="md-acts"><button data-form="tnew">${esc(L('addT'))}</button></div>`}</div>
      <div class="md-card" data-mdshop><h3><span>${esc(L('shop'))}</span></h3>
        <div class="md-row"><span><small>${esc(L('gst'))}</small><b>${esc(br.gstin || '—')}</b></span></div><div class="md-row"><span><small>${esc(L('shipTo'))}</small><b>${esc(br.ship_to || '—')}</b></span></div>
        ${form === 'ask' ? `<div class="md-f" data-box="ask"><label>${esc(L('what'))}<select data-what>${WHAT.map(([k, w]) => `<option value="${k}"${what === k ? ' selected' : ''}>${esc(L(w))}</option>`).join('')}</select></label>
          ${what === 'gst' ? inp('gstin', L('gst'), '') : inp('name', L('name'), '') + (what === 'transport' ? inp('phone', L('phone'), '', 'tel') : inp('address', L('address'), '')) + inp('city', L('city'), '')}${inp('note', L('note'), '')}</div>
          <div class="md-acts"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-asksend>${esc(L('send'))}</button></div>` : `<div class="md-acts" style="padding-top:8px"><button data-form="ask">${esc(L('ask'))}</button></div>`}</div>` : ''}
      ${asks.length ? `<div class="md-card" data-mdasks><h3>${esc(L('asks'))}</h3>${asks.map((a) => `<div class="md-row"><span><b>${esc(L((WHAT.find((x) => x[0] === a.kind) || [])[1] || 'ask'))}</b><small>${esc([Object.values(a.v || {}).join(', '), fmtDate(a.at), a.note || ''].filter(Boolean).join(' · '))}</small></span><span class="md-chip${a.status === 'Approved' ? ' ok' : a.status === 'Rejected' ? ' no' : ''}">${esc(L(a.status) || a.status)}</span></div>`).join('')}</div>` : ''}</div>`;
    const ws = el.querySelector('[data-what]'); if (ws) ws.onchange = () => { what = ws.value; draw(); };
    const tp = el.querySelector('[data-trpick]'); if (tp) tp.onchange = () => { if (tp.value) send({ kind: 'transport_pick', transport_id: tp.value }); };
  }
  el.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return el.remove();
    if (b.hasAttribute('data-cancel')) { form = ''; return draw(); }
    if (b.dataset.form) { form = b.dataset.form; return draw(); }
    if (b.dataset.prem) return void send({ kind: 'person', id: b.dataset.prem, remove: true });
    if (b.hasAttribute('data-psave')) { const id = b.dataset.psave, p = read(id ? 'p:' + id : 'p:new'); if (!p.name) return toast(L('needName'), true); return void send({ kind: 'person', id: id || undefined, ...p }); }
    if (b.hasAttribute('data-tsend')) { const v = read('tnew'); if (!v.name) return toast(L('needName'), true); return void send({ kind: 'ask', what: 'transport', v }); }
    if (b.hasAttribute('data-asksend')) { const v = read('ask'); return void send({ kind: 'ask', what, v }); } };
  draw(); document.body.appendChild(el); await load(); return el;
}
