// PEOPLE OF A CUSTOMER ACCOUNT (Ankit 6 Dec 2026, mock approved): Owner · Purchaser · Accounts.
//   openMyPeople()          — the Owner's "My people" screen in the customer's own app: who can use the app, what each may do,
//                             ask Ruh to add a person, switch a person off at once.
//   loadPeopleWait / peopleWaitHtml / bindPeopleWait — the card in Ruh Central → Approvals: an Admin approves (the PIN is made
//                             then, shown once, and handed over by staff) or says no.
// What a role may do is fixed on the server (customer.role_gate); nothing on this page can change it.
import { rpc } from './auth.js';
import { save } from './save.js';
import { pick, lang } from './words.js';
import { esc } from './core.js';
import { fmtName, fmtDate } from './format.js';
import { toast } from './ui.js';

const W = {
  en: { title: 'My people', note: 'People from your shop who can use this app.', Owner: 'Owner', Purchaser: 'Purchaser', Accounts: 'Accounts', Field: 'Field', fCan: 'Can: see clients and their sales, call them.', fNo: 'Cannot: dues, ledger, promise to pay.', gCan: 'Can: dues, ledger, statements, promise to pay.', gNo: 'Sees clients and sales too.', noteA: 'People from your office who can use this app.', giveA: 'Tell this PIN to the person yourself. They open app.ruh.org.in/a', agentW: 'Agent', dvTitle: 'New phone wants to sign in', dvAllow: 'Allow this phone', dvNote: 'Allow only after you call the owner. The old phone stops.', k_customer: 'Customer', k_agent: 'Agent', k_vendor: 'Vendor', Waiting: 'Waiting for Ruh', Off: 'Switched off',
    you: 'You', ownerCan: 'Sees everything. Adds and removes people.', pCan: 'Can: see designs and prices, book orders, track parcels.', pNo: 'Cannot: ledger, payments.', aCan: 'Can: ledger, bills, statement, dues, orders and parcels.', aNo: 'Cannot: book orders.',
    off: 'Switch off', sureOff: 'Switch this person off? They will be signed out now.', yes: 'Yes', no: 'No', add: 'Add a person', addT: 'Add a person', name: 'Name', mobile: 'Mobile number', what: 'What will this person do?',
    send: 'Send to Ruh', sent: 'Sent to Ruh', after: 'Ruh will check and give this person a PIN.', seen: 'Last opened', never: 'Not opened yet', asked: 'Asked', full: '5 people at most', loading: '…', err: 'Please try again',
    wTitle: 'Customers want to add a person', approve: 'Approve', reject: 'No', pinIs: 'PIN (shown once)', give: 'Tell this PIN to the person yourself. They open app.ruh.org.in/c', ok: 'OK', saved: 'Saved',
    phone: 'Phone', shareWa: 'Share on WhatsApp', copyT: 'Copy text', copied: 'Copied', useMsg: 'Open %U and sign in with your phone and PIN.' },
  hi: { title: 'मेरे लोग', note: 'आपकी दुकान के लोग जो यह ऐप चला सकते हैं।', Owner: 'मालिक', Field: 'फ़ील्ड', fCan: 'कर सकते हैं: ग्राहक और उनकी बिक्री देखना, फ़ोन करना।', fNo: 'नहीं: बकाया, खाता, भुगतान का वादा।', gCan: 'कर सकते हैं: बकाया, खाता, स्टेटमेंट, भुगतान का वादा।', gNo: 'ग्राहक और बिक्री भी दिखती है।', noteA: 'आपके दफ़्तर के लोग जो यह ऐप चला सकते हैं।', giveA: 'यह PIN खुद उस व्यक्ति को बताएँ। वे app.ruh.org.in/a खोलें', agentW: 'एजेंट', dvTitle: 'नया फ़ोन साइन इन करना चाहता है', dvAllow: 'यह फ़ोन चालू करें', dvNote: 'मालिक को फ़ोन करके ही चालू करें। पुराना फ़ोन बंद हो जाएगा।', k_customer: 'ग्राहक', k_agent: 'एजेंट', k_vendor: 'वेंडर', Purchaser: 'ख़रीदार', Accounts: 'अकाउंट्स', Waiting: 'Ruh की मंज़ूरी बाकी', Off: 'बंद',
    you: 'आप', ownerCan: 'सब कुछ देखते हैं। लोग जोड़ते और हटाते हैं।', pCan: 'कर सकते हैं: डिज़ाइन और दाम देखना, ऑर्डर बुक करना, पार्सल देखना।', pNo: 'नहीं: खाता, भुगतान।', aCan: 'कर सकते हैं: खाता, बिल, स्टेटमेंट, बकाया, ऑर्डर और पार्सल।', aNo: 'नहीं: ऑर्डर बुक करना।',
    off: 'बंद करें', sureOff: 'इस व्यक्ति को बंद करें? वे अभी साइन आउट हो जाएँगे।', yes: 'हाँ', no: 'नहीं', add: 'व्यक्ति जोड़ें', addT: 'व्यक्ति जोड़ें', name: 'नाम', mobile: 'मोबाइल नंबर', what: 'यह व्यक्ति क्या करेगा?',
    send: 'Ruh को भेजें', sent: 'Ruh को भेजा गया', after: 'Ruh जाँच कर इस व्यक्ति को पिन देगा।', seen: 'आख़िरी बार खोला', never: 'अभी नहीं खोला', asked: 'माँगा', full: 'ज़्यादा से ज़्यादा 5 लोग', loading: '…', err: 'फिर कोशिश करें',
    wTitle: 'ग्राहक व्यक्ति जोड़ना चाहते हैं', approve: 'मंज़ूर', reject: 'नहीं', pinIs: 'पिन (एक बार दिखेगा)', give: 'यह पिन खुद उस व्यक्ति को बताएँ। वे app.ruh.org.in/c खोलें', ok: 'ठीक', saved: 'सेव हुआ',
    phone: 'फ़ोन', shareWa: 'WhatsApp पर भेजें', copyT: 'टेक्स्ट कॉपी करें', copied: 'कॉपी हुआ', useMsg: '%U खोलें और अपने फ़ोन और PIN से साइन इन करें।' },
  bn: { title: 'আমার লোকজন', note: 'আপনার দোকানের যাঁরা এই অ্যাপ চালাতে পারেন।', Owner: 'মালিক', Field: 'ফিল্ড', fCan: 'পারবেন: গ্রাহক ও তাঁদের বিক্রি দেখা, ফোন করা।', fNo: 'পারবেন না: বাকি, খাতা, পেমেন্টের প্রতিশ্রুতি।', gCan: 'পারবেন: বাকি, খাতা, স্টেটমেন্ট, পেমেন্টের প্রতিশ্রুতি।', gNo: 'গ্রাহক ও বিক্রিও দেখা যায়।', noteA: 'আপনার অফিসের যাঁরা এই অ্যাপ চালাতে পারেন।', giveA: 'এই PIN নিজে ওই ব্যক্তিকে বলুন। তাঁরা app.ruh.org.in/a খুলবেন', agentW: 'এজেন্ট', dvTitle: 'নতুন ফোন সাইন ইন করতে চায়', dvAllow: 'এই ফোন চালু করুন', dvNote: 'মালিককে ফোন করে তবেই চালু করুন। পুরনো ফোন বন্ধ হবে।', k_customer: 'গ্রাহক', k_agent: 'এজেন্ট', k_vendor: 'ভেন্ডর', Purchaser: 'ক্রেতা', Accounts: 'অ্যাকাউন্টস', Waiting: 'Ruh-এর অনুমতির অপেক্ষায়', Off: 'বন্ধ',
    you: 'আপনি', ownerCan: 'সব দেখেন। লোক যোগ করেন ও সরান।', pCan: 'পারেন: ডিজাইন ও দাম দেখা, অর্ডার বুক করা, পার্সেল দেখা।', pNo: 'পারেন না: খাতা, পেমেন্ট।', aCan: 'পারেন: খাতা, বিল, স্টেটমেন্ট, বাকি, অর্ডার ও পার্সেল।', aNo: 'পারেন না: অর্ডার বুক করা।',
    off: 'বন্ধ করুন', sureOff: 'এই ব্যক্তিকে বন্ধ করবেন? তিনি এখনই সাইন আউট হবেন।', yes: 'হ্যাঁ', no: 'না', add: 'লোক যোগ করুন', addT: 'লোক যোগ করুন', name: 'নাম', mobile: 'মোবাইল নম্বর', what: 'এই ব্যক্তি কী করবেন?',
    send: 'Ruh-কে পাঠান', sent: 'Ruh-কে পাঠানো হয়েছে', after: 'Ruh দেখে এই ব্যক্তিকে পিন দেবে।', seen: 'শেষ খোলা', never: 'এখনও খোলেননি', asked: 'চাওয়া হয়েছে', full: 'সর্বোচ্চ ৫ জন', loading: '…', err: 'আবার চেষ্টা করুন',
    wTitle: 'গ্রাহক লোক যোগ করতে চান', approve: 'অনুমতি', reject: 'না', pinIs: 'পিন (একবার দেখাবে)', give: 'এই পিন নিজে ওই ব্যক্তিকে বলুন। তিনি app.ruh.org.in/c খুলবেন', ok: 'ঠিক আছে', saved: 'সেভ হয়েছে',
    phone: 'ফোন', shareWa: 'WhatsApp-এ পাঠান', copyT: 'টেক্সট কপি করুন', copied: 'কপি হয়েছে', useMsg: '%U খুলুন এবং আপনার ফোন ও PIN দিয়ে সাইন ইন করুন।' },
};
const L = pick(W);
const msgOf = (r, d) => (r && (r['msg_' + lang()] || r.msg)) || d;
const digits = (p) => String(p || '').replace(/\D/g, '');
const waLink = (p, text) => { const n = digits(p), num = n.length === 10 ? '91' + n : n; return `https://wa.me/${num}?text=${encodeURIComponent(text)}`; };
const copyText = (t) => { try { navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch { } a.remove(); } };
// the message the admin sends to the new person: shop, name, role, phone, PIN and where to sign in
const accessMsg = (row, pin, k) => [`${fmtName(row.shop || row.account || '')} — Ruh`, `${fmtName(row.name || '')} · ${L(row.role) || row.role || ''}`,
  `${L('phone')}: ${row.mobile || ''}`, `PIN: ${pin}`, L('useMsg').replace('%U', k === 'a' ? 'app.ruh.org.in/a' : 'app.ruh.org.in/c')].join('\n');
const CSS = `.cp-wrap{position:fixed;inset:0;z-index:60;background:var(--ivory,#F6F2E8);overflow:auto;padding:14px 14px 40px}.cp-in{max-width:520px;margin:0 auto;display:grid;gap:12px}
.cp-h{display:flex;align-items:center;gap:10px}.cp-h b{font-size:20px}.cp-back{min-width:44px;min-height:44px;font-size:22px;background:none}
.cp-note{padding:12px 14px;border-radius:14px;background:#FBF6EC;font-size:13.5px;color:#6F655D;line-height:1.5}
.cp-card{background:#fff;border:1px solid #F0E7DA;border-radius:18px;padding:14px;display:grid;gap:8px}.cp-p{display:flex;align-items:center;gap:12px;min-width:0}.cp-a{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;font-weight:700;font-size:18px;flex:none;background:#F3E6EA;color:var(--maroon)}
.cp-t{flex:1;min-width:0;display:grid}.cp-t b{font-size:16px;overflow-wrap:anywhere}.cp-t small{color:var(--mute);font-size:13px}.cp-r{padding:4px 10px;border-radius:99px;font-size:12.5px;font-weight:700;flex:none}
.cp-r.Owner{background:var(--maroon);color:#fff}.cp-r.Purchaser,.cp-r.Field{background:#E8EEF9;color:#2C56A0}.cp-r.Accounts{background:#E6F3EA;color:#1F6B3A}.cp-r.Waiting{background:#F7EDD6;color:#7A5A12}.cp-r.Off{background:#EEEAE4;color:#6F655D}
.cp-can{font-size:13px;color:var(--mute);line-height:1.5}.cp-can b{color:var(--ink);font-weight:600}.cp-off{justify-self:end;min-height:40px;padding:0 14px;border-radius:12px;border:1px solid #EADFCF;font-weight:600;font-size:13.5px;color:var(--red);background:#fff}
.cp-add{min-height:52px;border-radius:14px;font-size:16px;font-weight:700}.cp-f{display:grid;gap:10px}.cp-f label{font-size:13px;color:var(--mute)}.cp-f input{min-height:52px;border-radius:14px;font-size:17px}
.cp-o{text-align:left;border:1.5px solid #EADFCF;background:#fff;border-radius:16px;padding:14px;display:grid;gap:4px}.cp-o.on{border-color:var(--maroon);background:#FBF3F5}.cp-o b{font-size:16px}.cp-o span{font-size:13px;color:var(--mute);line-height:1.45}
.cp-pin{font-size:34px;font-weight:800;text-align:center;padding:6px 0}.cp-sh{display:grid;gap:8px;margin-bottom:8px}.cp-sh a.btn-main{display:flex;align-items:center;justify-content:center;text-decoration:none}`;
const css = () => { if (document.getElementById('cp-css')) return; const st = document.createElement('style'); st.id = 'cp-css'; st.textContent = CSS; document.head.appendChild(st); };

/** the Owner's "My people" screen (customer's own app). me = { name, mobile } of the Owner, for the first card. */
export async function openMyPeople(me, kind = 'cust') {
  const FN = kind === 'agent' ? 'ruh_agent_people' : 'ruh_cust_people', R1 = kind === 'agent' ? 'Field' : 'Purchaser';   // the same sheet for a shop and for an agent's office
  css(); const el = document.createElement('div'); el.className = 'cp-wrap'; el.setAttribute('data-cpwrap', '');
  let d = null, form = null;
  const load = async () => { try { d = await rpc(FN); } catch { d = { rows: [], max: 5, err: true }; } draw(); };
  const can = (role) => (role === 'Purchaser' ? `<b>${esc(L('pCan'))}</b><br>${esc(L('pNo'))}` : role === 'Field' ? `<b>${esc(L('fCan'))}</b><br>${esc(L('fNo'))}` : kind === 'agent' ? `<b>${esc(L('gCan'))}</b><br>${esc(L('gNo'))}` : `<b>${esc(L('aCan'))}</b><br>${esc(L('aNo'))}`);
  function draw() {
    const rows = (d && d.rows) || [], live = rows.filter((r) => r.status !== 'Off').length;
    el.innerHTML = `<div class="cp-in">${form ? `<div class="cp-h"><button class="cp-back" data-cpfback aria-label="Back">←</button><b>${esc(L('addT'))}</b></div>
      <div class="cp-f" data-cpform><label>${esc(L('name'))}</label><input data-cpn value="${esc(form.name)}" autocomplete="off"><label>${esc(L('mobile'))}</label><input data-cpm data-nocalc inputmode="numeric" maxlength="13" value="${esc(form.mobile)}" autocomplete="off">
        <label>${esc(L('what'))}</label>${[R1, 'Accounts'].map((r) => `<button class="cp-o${form.role === r ? ' on' : ''}" data-cprole="${r}"><b>${esc(L(r))}</b><span>${can(r)}</span></button>`).join('')}</div>
      <button class="btn-main cp-add" data-cpsend>${esc(L('send'))}</button><div class="cp-note">${esc(L('after'))}</div>`
      : `<div class="cp-h"><button class="cp-back" data-cpback aria-label="Back">←</button><b>${esc(L('title'))}</b></div><div class="cp-note">${esc(L(kind === 'agent' ? 'noteA' : 'note'))}</div>
      <section class="cp-card"><div class="cp-p"><span class="cp-a">${esc(String((me && me.name) || L('you')).trim().charAt(0).toUpperCase())}</span><span class="cp-t"><b>${esc(fmtName((me && me.name) || L('you')))}</b><small>${esc((me && me.mobile) || '')}</small></span><span class="cp-r Owner">${esc(L('Owner'))}</span></div><div class="cp-can">${esc(L('ownerCan'))}</div></section>
      ${!d ? `<div class="cp-note">${esc(L('loading'))}</div>` : rows.map((r) => `<section class="cp-card" data-cprow="${esc(r.id)}"><div class="cp-p"><span class="cp-a">${esc(String(r.name || '?').charAt(0).toUpperCase())}</span><span class="cp-t"><b>${esc(fmtName(r.name))}</b><small>${esc(r.mobile)}</small></span>
        <span class="cp-r ${r.status === 'Active' ? r.role : r.status}">${esc(r.status === 'Active' ? L(r.role) : L(r.status))}</span></div>
        <div class="cp-can">${r.status === 'Waiting' ? `${esc(L('asked'))} ${esc(fmtDate(r.asked))} · <b>${esc(L(r.role))}</b>` : can(r.role)}${r.status === 'Active' ? `<br>${esc(L('seen'))}: ${r.seen ? esc(fmtDate(r.seen)) : esc(L('never'))}` : ''}</div>
        ${r.status !== 'Off' ? `<button class="cp-off" data-cpoff="${esc(r.id)}">${esc(L('off'))}</button>` : ''}</section>`).join('')}
      ${d && live < (d.max || 5) ? `<button class="btn-main cp-add" data-cpadd>+ ${esc(L('add'))}</button>` : d ? `<div class="cp-note">${esc(L('full'))}</div>` : ''}`}</div>`;
  }
  el.addEventListener('input', (e) => { if (!form) return; if (e.target.matches('[data-cpn]')) form.name = e.target.value; if (e.target.matches('[data-cpm]')) form.mobile = e.target.value; });
  el.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-cpback')) return el.remove();
    if (b.hasAttribute('data-cpfback')) { form = null; return draw(); }
    if (b.hasAttribute('data-cpadd')) { form = { name: '', mobile: '', role: R1 }; return draw(); }
    if (b.dataset.cprole) { form.role = b.dataset.cprole; return draw(); }
    if (b.hasAttribute('data-cpsend')) { let r; try { r = await save(FN + '_ask', { p: { do: 'add', name: form.name, mobile: form.mobile, role: form.role } }, b); } catch { r = null; }
      if (!r || r.ok === false) return toast(msgOf(r, L('err')), true); toast(L('sent')); form = null; return load(); }
    if (b.dataset.cpoff) { const id = b.dataset.cpoff, sh = document.createElement('div'); sh.className = 'rh-sheet';
      sh.innerHTML = `<div class="card"><p>${esc(L('sureOff'))}</p><div class="row2"><button class="big" data-n>${esc(L('no'))}</button><button class="big btn-main" data-y>${esc(L('yes'))}</button></div></div>`; sh.style.zIndex = '90'; document.body.appendChild(sh);
      sh.onclick = async (ev) => { const t = ev.target.closest('button'); if (!t && ev.target !== sh) return; if (!t || !t.hasAttribute('data-y')) return sh.remove();
        let r; try { r = await save(FN + '_ask', { p: { do: 'off', id } }, t); } catch { r = null; } sh.remove(); if (!r || r.ok === false) return toast(msgOf(r, L('err')), true); toast(L('saved')); load(); }; }
  });
  draw(); document.body.appendChild(el); await load(); return el;
}
export const myPeopleWord = () => L('title');

// ---- Ruh side: Approvals card ----
let PWAIT = null, pwAt = 0;
let DWAIT = null;   // new phones waiting (one login, one phone — shared/guard.js)
export function loadPeopleWait(redraw, force) { if (!force && Date.now() - pwAt < 30000) return; pwAt = Date.now();
  const one = (fn, k) => rpc(fn, { p: { do: 'list' } }).then((r) => ((r && r.rows) || []).filter((x) => x.status === 'Waiting').map((x) => ({ ...x, k }))).catch(() => []);
  rpc('ruh_ext_devices', { p: { do: 'list' } }).then((r) => { const rows = (r && r.rows) || [], was = JSON.stringify(DWAIT); DWAIT = rows; if (JSON.stringify(rows) !== was && redraw) redraw(); }).catch(() => { DWAIT = DWAIT || []; });
  Promise.all([one('ruh_cust_people_staff', 'c'), one('ruh_agent_people_staff', 'a')]).then(([c, a]) => { const rows = [...c, ...a], was = JSON.stringify(PWAIT); PWAIT = rows; if (JSON.stringify(rows) !== was && redraw) redraw(); }).catch(() => { PWAIT = PWAIT || []; }); }
export const peopleWaitCount = () => (PWAIT || []).length + (DWAIT || []).length;
const devWaitHtml = () => { const l = DWAIT || []; if (!l.length) return '';
  return `<section class="card" data-dvwait style="display:grid;gap:8px;margin-bottom:10px"><b>${esc(L('dvTitle'))} · ${l.length}</b><small>${esc(L('dvNote'))}</small>${l.map((x) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span><b>${esc(fmtName(x.name || ''))}</b><br><small>${esc(L('k_' + String(x.kind || '').split('-')[0]) || x.kind || '')} · ${esc(x.mobile || '')} · ${esc(x.label || '')}</small></span>
    <span style="display:flex;gap:8px"><button data-dvdec="reject:${esc(x.id)}">${esc(L('reject'))}</button><button class="btn-main" data-dvdec="approve:${esc(x.id)}">${esc(L('dvAllow'))}</button></span></div>`).join('')}</section>`; };
export function peopleWaitHtml() { const l = PWAIT || []; if (!l.length) return devWaitHtml();
  return devWaitHtml() + `<section class="card" data-cpwait style="display:grid;gap:8px;margin-bottom:10px"><b>${esc(L('wTitle'))} · ${l.length}</b>${l.map((x) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span><b>${esc(fmtName(x.name))}</b> · ${esc(L(x.role))}<br><small>${x.k === 'a' ? esc(L('agentW')) + ' · ' : ''}${esc(fmtName(x.shop || x.account))} · ${esc(x.mobile)}</small></span>
    <span style="display:flex;gap:8px"><button data-cpdec="reject:${esc(x.id)}:${x.k || 'c'}">${esc(L('reject'))}</button><button class="btn-main" data-cpdec="approve:${esc(x.id)}:${x.k || 'c'}">${esc(L('approve'))}</button></span></div>`).join('')}</section>`; }
export function bindPeopleWait(root, redraw) {
  root.querySelectorAll('[data-dvdec]').forEach((b) => { b.onclick = async () => { const [d0, id] = b.dataset.dvdec.split(':');
    let r; try { r = await save('ruh_ext_devices', { p: { do: d0, id } }, b); } catch { r = null; }
    if (!r || r.ok === false) return toast(msgOf(r, L('err')), true);
    toast(msgOf(r, L('saved'))); loadPeopleWait(redraw, true); }; });
  root.querySelectorAll('[data-cpdec]').forEach((b) => { b.onclick = async () => { const [d0, id, k] = b.dataset.cpdec.split(':');
    let r; try { r = await save(k === 'a' ? 'ruh_agent_people_staff' : 'ruh_cust_people_staff', { p: { do: d0, id } }, b); } catch { r = null; }
    if (!r || r.ok === false) return toast(msgOf(r, L('err')), true);
    if (r.pin) { css(); const row = { ...((PWAIT || []).find((z) => String(z.id) === String(id) && (z.k || 'c') === k) || {}), name: r.name, mobile: r.mobile }; const msg = accessMsg(row, r.pin, k);
      const sh = document.createElement('div'); sh.className = 'rh-sheet'; sh.setAttribute('data-cppin', '');
      sh.innerHTML = `<div class="card"><b>${esc(fmtName(r.name || ''))} · ${esc(r.mobile || '')}</b><p>${esc(L('pinIs'))}</p><div class="cp-pin">${esc(r.pin)}</div><p>${esc(L(k === 'a' ? 'giveA' : 'give'))}</p>
        <div class="cp-sh"><a class="big btn-main" target="_blank" rel="noopener" href="${esc(waLink(r.mobile, msg))}" data-keep>${esc(L('shareWa'))}</a><button data-cpcopy>${esc(L('copyT'))}</button></div>
        <button class="big btn-main" data-n>${esc(L('ok'))}</button></div>`;
      document.body.appendChild(sh); sh.onclick = (ev) => { const t = ev.target.closest('button,a'); if (!t) return; if (t.hasAttribute('data-cpcopy')) { copyText(msg); toast(L('copied')); return; } if (t.hasAttribute('data-keep')) return; sh.remove(); }; }
    else toast(L('saved'));
    loadPeopleWait(redraw, true); }; });
}
