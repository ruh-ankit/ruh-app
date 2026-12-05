// Ruh Central — Parties (Ankit 5 Dec 2026): agents, Araths and transports are ACCOUNTS saved once, each with its details and its own
// staff (names + phone numbers). Every app picks from these lists; nobody types a name twice.
// Three levels, decided by the server: Pick (all card staff see the lists) · Ask (staff add = "Waiting", not usable until approved) ·
// Change (Admin and above add, edit, approve, archive). FAIL CLOSED: on any error only a plain message shows.
import { rpc } from './auth.js';
import { pick, lang } from './words.js';
import { esc } from './core.js';
import { fmtName, fmtNum, fmtStamp } from './format.js';
import { toast } from './ui.js';

const W = {
  en: { title: 'Agents, Araths, Transports', Agent: 'Agents', Arat: 'Araths', Transport: 'Transports', close: 'Close', back: 'Back', search: 'Search name, place, GST', add: '+ Add', ask: 'Ask to add',
    name: 'Name', city: 'Place', gstin: 'GST number', phone: 'Office phone', godown: 'Godown', note: 'Note', save: 'Save', cancel: 'Cancel', edit: 'Edit', people: 'People', addP: '+ Add person', pname: 'Name', role: 'Role', pphone: 'Phone',
    used: 'Used by', custs: 'customers', none: 'Nothing here yet.', waiting: 'Waiting', askedBy: 'asked by', approve: 'Approve', reject: 'Reject', archive: 'Archive', remove: 'Remove', call: 'Call', saved: 'Saved', sent: 'Sent for approval',
    err: 'Could not open. Please try again.', loading: 'Loading…', askNote: 'It can be used after an Admin approves.', sure: 'Sure?', noPeople: 'No people added yet.', pn: 'people', needName: 'Type the name first.',
    Owner: 'Owner', 'Sales staff': 'Sales staff', Accountant: 'Accountant', Manager: 'Manager', Other: 'Other' },
  hi: { title: 'एजेंट, आढ़त, ट्रांसपोर्ट', Agent: 'एजेंट', Arat: 'आढ़त', Transport: 'ट्रांसपोर्ट', close: 'बंद करें', back: 'वापस', search: 'नाम, जगह, GST खोजें', add: '+ जोड़ें', ask: 'जोड़ने को कहें',
    name: 'नाम', city: 'जगह', gstin: 'GST नंबर', phone: 'ऑफ़िस फ़ोन', godown: 'गोदाम', note: 'नोट', save: 'सेव करें', cancel: 'रद्द करें', edit: 'बदलें', people: 'लोग', addP: '+ व्यक्ति जोड़ें', pname: 'नाम', role: 'काम', pphone: 'फ़ोन',
    used: 'कहाँ लगा है', custs: 'ग्राहक', none: 'अभी कुछ नहीं है।', waiting: 'रुका है', askedBy: 'किसने कहा', approve: 'मंज़ूर करें', reject: 'नामंज़ूर', archive: 'आर्काइव', remove: 'हटाएँ', call: 'कॉल', saved: 'सेव हो गया', sent: 'मंज़ूरी के लिए भेजा',
    err: 'खुल नहीं पाया। फिर कोशिश करें।', loading: 'खुल रहा है…', askNote: 'एडमिन की मंज़ूरी के बाद इस्तेमाल होगा।', sure: 'पक्का?', noPeople: 'अभी कोई व्यक्ति नहीं जोड़ा।', pn: 'लोग', needName: 'पहले नाम लिखें।',
    Owner: 'मालिक', 'Sales staff': 'सेल्स स्टाफ़', Accountant: 'अकाउंटेंट', Manager: 'मैनेजर', Other: 'अन्य' },
  bn: { title: 'এজেন্ট, আড়ত, ট্রান্সপোর্ট', Agent: 'এজেন্ট', Arat: 'আড়ত', Transport: 'ট্রান্সপোর্ট', close: 'বন্ধ করুন', back: 'ফিরুন', search: 'নাম, জায়গা, GST খুঁজুন', add: '+ যোগ', ask: 'যোগ করতে বলুন',
    name: 'নাম', city: 'জায়গা', gstin: 'GST নম্বর', phone: 'অফিস ফোন', godown: 'গোডাউন', note: 'নোট', save: 'সেভ করুন', cancel: 'বাতিল', edit: 'বদলান', people: 'লোক', addP: '+ লোক যোগ', pname: 'নাম', role: 'কাজ', pphone: 'ফোন',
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
.pt-acts{display:flex;gap:8px;justify-content:flex-end;padding:0 0 10px;flex-wrap:wrap}.pt-wrap a[href^="tel"],.cc-wrap a[href^="tel"]{color:var(--maroon);text-decoration:none;font-weight:600}.pt-note{background:#FFF7E6;border:1px solid #E8C97A;border-radius:10px;padding:8px 10px;font-size:12.5px;color:#7A5A1E}`;
const inp = (k, label, v, tel) => `<label>${esc(label)}<input data-f="${k}" value="${esc(v ?? '')}"${tel ? ' inputmode="tel"' : ''} autocomplete="off"></label>`;
const msgOf = (r, d) => (r && (r['msg_' + lang()] || r.msg)) || d;

/** opens the lists; opt.kind = which list first; opt.onChange() runs after anything is saved (so the caller can reload its picks) */
export async function openParties(opt = {}) {
  if (document.querySelector('.pt-wrap')) return;
  if (!document.getElementById('pt-css')) { const st = document.createElement('style'); st.id = 'pt-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'pt-wrap';
  const S = { kind: KINDS.includes(opt.kind) ? opt.kind : 'Agent', q: '', list: null, can: false, one: null, form: '', msg: L('loading') };
  const changed = () => { try { if (opt.onChange) opt.onChange(); } catch (_) { /* the caller's own business */ } };
  const loadList = async () => { S.list = null; S.msg = L('loading'); draw(); try { const r = await rpc('ruh_central_parties', { p_kind: S.kind }); S.list = (r && r.rows) || []; S.can = !!(r && r.can_edit); S.msg = ''; } catch (_) { S.list = null; S.msg = L('err'); } draw(); };
  const loadOne = async (id) => { try { const r = await rpc('ruh_central_party', { p_id: id }); S.one = r && r.ok ? r : null; if (!S.one) toast(L('err'), true); } catch (_) { S.one = null; toast(L('err'), true); } S.form = ''; draw(); };
  const send = async (p, okMsg) => { try { const r = await rpc('ruh_central_party_save', { p }); if (!r || r.ok === false) { toast(msgOf(r, L('err')), true); return null; } toast(r.waiting ? L('sent') : okMsg || L('saved')); changed(); return r; } catch (_) { toast(L('err'), true); return null; } };
  const fields = (x, kind) => inp('name', L('name'), x.name) + inp('city', L('city'), x.city) + inp('phone', L('phone'), x.phone, true) + inp('gstin', L('gstin'), x.gstin) + (kind === 'Arat' ? inp('godown', L('godown'), x.godown) : '') + inp('note', L('note'), x.note);
  const read = (box) => { const p = {}; el.querySelectorAll(`[data-box="${box}"] [data-f]`).forEach((i) => { p[i.dataset.f] = i.value.trim(); }); return p; };
  function draw() {
    const bar = (t, backAttr) => `<div class="pt-bar"><button ${backAttr}>← ${esc(backAttr === 'data-close' ? L('close') : L('back'))}</button><b>${esc(t)}</b></div>`;
    if (S.one) { const x = S.one.party, k = S.one.kind, can = S.one.can_edit, pe = S.one.people || [], ub = S.one.used_by || [];
      el.innerHTML = `<div class="pt-in">${bar(`${fmtName(x.name)} · ${x.id}`, 'data-up')}
        ${x.status === 'Waiting' ? `<div class="pt-note">${esc(L('waiting'))} · ${esc(L('askedBy'))} ${esc(fmtName(x.asked_by || ''))}${can ? `<div class="pt-acts" style="padding:8px 0 0"><button data-do="reject">${esc(L('reject'))}</button><button class="btn-main" data-do="approve">${esc(L('approve'))}</button></div>` : ` · ${esc(L('askNote'))}`}</div>` : ''}
        <div class="pt-card">${S.form === 'edit' ? `<div class="pt-f" data-box="edit">${fields(x, k)}</div><div class="pt-acts"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="edit">${esc(L('save'))}</button></div>`
          : `${[[L('city'), x.city], [L('gstin'), x.gstin], [L('phone'), x.phone], k === 'Arat' ? [L('godown'), x.godown] : null, [L('note'), x.note]].filter((r) => r && r[1]).map(([a, b]) => `<div class="pt-row"><b>${esc(a)}</b><span class="r">${esc(b)}</span></div>`).join('') || `<div class="pt-row"><small>${esc(L('none'))}</small></div>`}
            ${can ? `<div class="pt-acts" style="padding-top:8px"><button data-do="archive">${esc(L('archive'))}</button><button data-form="edit">${esc(L('edit'))}</button></div>` : ''}`}</div>
        <div class="pt-card" data-ppl><h3>${esc(L('people'))}${pe.length ? ' · ' + fmtNum(pe.length) : ''}</h3>
          ${pe.map((q) => S.form === 'p:' + q.id ? `<div class="pt-f" data-box="p:${esc(q.id)}">${inp('name', L('pname'), q.name)}<label>${esc(L('role'))}<select data-f="role">${ROLES.map((r) => `<option value="${esc(r)}"${q.role === r ? ' selected' : ''}>${esc(L(r))}</option>`).join('')}</select></label>${inp('phone', L('pphone'), q.phone, true)}</div><div class="pt-acts"><button data-prem="${esc(q.id)}">${esc(L('remove'))}</button><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="p:${esc(q.id)}">${esc(L('save'))}</button></div>`
            : `<div class="pt-row"><span><b>${esc(fmtName(q.name))}</b> <small>${esc(L(q.role) || q.role || '')}</small></span><span class="r">${q.phone ? `<a href="tel:${esc(String(q.phone).replace(/[^0-9+]/g, ''))}">${esc(q.phone)}</a>` : ''}${can ? ` <button data-form="p:${esc(q.id)}" style="min-height:36px;padding:0 10px">${esc(L('edit'))}</button>` : ''}</span></div>`).join('') || `<div class="pt-row"><small>${esc(L('noPeople'))}</small></div>`}
          ${S.form === 'p:new' ? `<div class="pt-f" data-box="p:new">${inp('name', L('pname'), '')}<label>${esc(L('role'))}<select data-f="role">${ROLES.map((r) => `<option value="${esc(r)}"${r === 'Sales staff' ? ' selected' : ''}>${esc(L(r))}</option>`).join('')}</select></label>${inp('phone', L('pphone'), '', true)}</div><div class="pt-acts"><button data-cancel>${esc(L('cancel'))}</button><button class="btn-main" data-save="p:new">${esc(L('save'))}</button></div>`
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
    if (b.hasAttribute('data-cancel')) { S.form = ''; return draw(); }
    if (b.dataset.kind) { S.kind = b.dataset.kind; S.q = ''; S.form = ''; return loadList(); }
    if (b.dataset.form) { S.form = b.dataset.form; return draw(); }
    if (b.dataset.open) return loadOne(b.dataset.open);
    if (b.dataset.prem) { if (await send({ id: S.one.party.id, do: 'person_archive', person_id: b.dataset.prem })) loadOne(S.one.party.id); return; }
    if (b.dataset.do) { const r = await send({ id: S.one.party.id, do: b.dataset.do }); if (r) { if (b.dataset.do === 'approve') loadOne(S.one.party.id); else { S.one = null; loadList(); } } return; }
    if (b.dataset.save) { const k = b.dataset.save, p = read(k); if (!p.name) return toast(L('needName'), true);
      if (k === 'new') { const r = await send({ ...p, kind: S.kind }); if (r) { S.form = ''; if (r.waiting) loadList(); else loadOne(r.id); } return; }
      if (k === 'edit') { if (await send({ ...p, id: S.one.party.id })) loadOne(S.one.party.id); return; }
      if (await send({ ...p, id: S.one.party.id, do: 'person', person_id: k === 'p:new' ? '' : k.slice(2) })) loadOne(S.one.party.id); } };
  draw(); document.body.appendChild(el); await loadList(); return el;
}
