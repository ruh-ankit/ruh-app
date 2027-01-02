// Ruh Central — Logins (Ankit 22 Dec 2026): one place for every app login — Ruh staff, Agents and Vendors; a customer's login
// stays on the customer card (there are hundreds). Reuses the proven login doors, no change to how anyone signs in:
//   staff  ruh_ml_pw_set       agents ruh_agent_logins / ruh_agent_login       vendors ruh_vendor_logins / ruh_vendor_login
// Super Admin only. A made PIN shows once here; nothing is sent — the Super Admin hands it over in person.
import { rpc } from '../../shared/auth.js';
import { lang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtName, fmtDate } from '../../shared/format.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { skel, empty, seg } from './look.js';

const W = {
  en: { title: 'Logins', staff: 'Ruh staff', agents: 'Agents', vendors: 'Vendors', customers: 'Customers', find: 'Search name',
    noLogin: 'No login yet', makeLogin: 'Make login', resetPin: 'Reset PIN', offBtn: 'Switch off', onBtn: 'Switch on',
    onTag: 'On', offTag: 'Off', lockedTag: 'Locked', last: 'Last sign-in', never: 'Never signed in', mobile: 'Mobile number',
    mob10: 'Type the 10-digit mobile', save: 'Save', cancel: 'Cancel', pinMade: 'PIN made', pinOnce: 'Shown once — hand it over in person',
    done: 'Done', signinOff: 'Sign-in for this app is not switched on yet.', notPilot: 'Not in the pilot yet',
    custNote: "A customer's login is set on that customer's card (there are hundreds, so they are not listed here).", openCust: 'Open customers', cLive: 'Who is signed in now', cSign: 'New sign-ups to approve', cShop: 'New test shop', cChk: 'Login checks', cWork: 'Customer login work',
    sells: 'Sells', buys: 'Buys', none: 'Nothing here yet.', err: 'Could not load. Try again.', retry: '↻',
    sureOff: 'Switch this login off?', sureOn: 'Switch this login on?', sureReset: 'Make a new PIN for this login?' },
  hi: { title: 'लॉगिन', staff: 'रूह स्टाफ़', agents: 'एजेंट', vendors: 'वेंडर', customers: 'ग्राहक', find: 'नाम खोजें',
    noLogin: 'अभी लॉगिन नहीं', makeLogin: 'लॉगिन बनाएँ', resetPin: 'पिन रीसेट', offBtn: 'बंद करें', onBtn: 'चालू करें',
    onTag: 'चालू', offTag: 'बंद', lockedTag: 'लॉक', last: 'आख़िरी लॉगिन', never: 'कभी लॉगिन नहीं', mobile: 'मोबाइल नंबर',
    mob10: '10 अंक का मोबाइल लिखें', save: 'सेव', cancel: 'रद्द करें', pinMade: 'पिन बना', pinOnce: 'एक बार दिखेगा — खुद जाकर दें',
    done: 'हो गया', signinOff: 'इस ऐप का साइन-इन अभी चालू नहीं है।', notPilot: 'अभी पायलट में नहीं',
    custNote: 'ग्राहक का लॉगिन उसके कार्ड पर बनता है (सैकड़ों हैं, इसलिए यहाँ सूची नहीं)।', openCust: 'ग्राहक खोलें', cLive: 'अभी कौन लॉगिन है', cSign: 'नए खाते मंज़ूर करें', cShop: 'नई टेस्ट दुकान', cChk: 'लॉगिन जाँच', cWork: 'ग्राहक लॉगिन का काम',
    sells: 'बेचता है', buys: 'ख़रीदता है', none: 'अभी कुछ नहीं है।', err: 'खुल नहीं पाया। फिर कोशिश करें।', retry: '↻',
    sureOff: 'यह लॉगिन बंद करें?', sureOn: 'यह लॉगिन चालू करें?', sureReset: 'इस लॉगिन का नया पिन बनाएँ?' },
  bn: { title: 'লগইন', staff: 'রুহ স্টাফ', agents: 'এজেন্ট', vendors: 'ভেন্ডর', customers: 'কাস্টমার', find: 'নাম খুঁজুন',
    noLogin: 'এখনও লগইন নেই', makeLogin: 'লগইন বানান', resetPin: 'পিন রিসেট', offBtn: 'বন্ধ করুন', onBtn: 'চালু করুন',
    onTag: 'চালু', offTag: 'বন্ধ', lockedTag: 'লক', last: 'শেষ লগইন', never: 'কখনও লগইন হয়নি', mobile: 'মোবাইল নম্বর',
    mob10: '১০ সংখ্যার মোবাইল লিখুন', save: 'সেভ', cancel: 'বাতিল', pinMade: 'পিন তৈরি', pinOnce: 'একবার দেখাবে — নিজে হাতে দিন',
    done: 'হয়ে গেছে', signinOff: 'এই অ্যাপের সাইন-ইন এখনও চালু হয়নি।', notPilot: 'এখনও পাইলটে নেই',
    custNote: 'কাস্টমারের লগইন তার কার্ডে তৈরি হয় (শত শত আছে, তাই এখানে তালিকা নেই)।', openCust: 'কাস্টমার খুলুন', cLive: 'এখন কে লগইন আছে', cSign: 'নতুন খাতা মঞ্জুর করুন', cShop: 'নতুন টেস্ট দোকান', cChk: 'লগইন চেক', cWork: 'কাস্টমার লগইনের কাজ',
    sells: 'বিক্রি করে', buys: 'কেনে', none: 'এখনও কিছু নেই।', err: 'খোলা গেল না। আবার চেষ্টা করুন।', retry: '↻',
    sureOff: 'এই লগইন বন্ধ করবেন?', sureOn: 'এই লগইন চালু করবেন?', sureReset: 'এই লগইনের নতুন পিন বানাবেন?' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
export const LOGINS_TITLE = () => L('title');

const SUBS = ['staff', 'agents', 'vendors', 'customers'];
// edit = { kind, ref, name } opens a mobile box (make / vendor-reset); show = { pin, who } reveals a new PIN once
const G = { sub: 'staff', q: '', staff: null, ag: null, vn: null, err: {}, loading: {}, edit: null, show: null };
export const loginsBusy = () => !!G.edit || !!G.show;

const CSS = `<style>.lg-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,var(--info-soft))}
.lg-row>span{flex:1 1 auto;min-width:0}.lg-row b{display:block;overflow-wrap:anywhere}.lg-row small{color:var(--mute)}
.lg-act{flex:0 0 auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.lg-act button{min-height:40px}
.lg-tag{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;margin-left:6px}
.lg-on{background:var(--green-soft);color:var(--green-2)}.lg-off{background:var(--red-soft);color:var(--red)}.lg-lock{background:var(--tint);color:var(--amber)}
.lg-side{background:var(--info-soft);color:var(--ink-2);font-weight:600}.lg-edit{display:grid;gap:10px;margin:8px 0;padding:12px;border:1px solid var(--line,var(--sand));border-radius:12px;background:var(--card)}
.lg-edit input{min-height:48px;font-size:18px;width:100%}.lg-b{display:flex;gap:8px}.lg-b button{flex:1;min-height:46px}
.lg-find{width:100%;min-height:46px;margin:10px 0}.lg-note{padding:12px;border:1px solid var(--line,var(--info-soft));border-radius:12px;background:var(--ivory)}</style>`;

const sideTag = (s) => (s === 'buy' ? `<span class="lg-tag lg-side">${esc(L('buys'))}</span>` : s === 'sell' ? `<span class="lg-tag lg-side">${esc(L('sells'))}</span>` : '');
const statusTag = (r) => (r.locked ? `<span class="lg-tag lg-lock">${esc(L('lockedTag'))}</span>` : r.active ? `<span class="lg-tag lg-on">${esc(L('onTag'))}</span>` : (r.mobile || r.m) ? `<span class="lg-tag lg-off">${esc(L('offTag'))}</span>` : '');
const lastLine = (r) => (r.last ? `${L('last')}: ${fmtDate(r.last)}` : (r.mobile || r.m) ? L('never') : L('noLogin'));

/** one Agent / Vendor row: name, side (agents), masked mobile + status, and the make / reset / off-on actions */
function loginRow(kind, r) {
  const ref = kind === 'agent' ? r.id : r.k, name = kind === 'agent' ? r.name : r.k, has = !!(r.mobile || r.m);
  const key = kind + ':' + ref;
  if (G.edit && G.edit.key === key) {
    return `<div class="lg-edit" data-lgedit="${esc(key)}"><b class="keepcase">${esc(fmtName(name))}</b>
      <label>${esc(L('mobile'))}<input data-lgmob data-nocalc inputmode="numeric" maxlength="10" autocomplete="off" placeholder="${esc(L('mob10'))}"></label>
      <div class="lg-b"><button data-lgcancel>${esc(L('cancel'))}</button><button class="btn-main" data-lgmake>${esc(L('save'))}</button></div></div>`;
  }
  const act = !has
    ? `<button class="btn-main" data-lgnew="${esc(key)}">${esc(L('makeLogin'))}</button>`
    : `<button data-lgreset="${esc(key)}">${esc(L('resetPin'))}</button>`
      + `<button data-lgtoggle="${esc(key)}" data-on="${r.active ? '0' : '1'}">${esc(r.active ? L('offBtn') : L('onBtn'))}</button>`;
  return `<div class="lg-row"><span><b class="keepcase">${esc(fmtName(name))}${kind === 'agent' ? sideTag(r.side) : ''}${statusTag(r)}</b>
    <small>${has ? esc((r.m || ('•••••••' + String(r.mobile || '').slice(-3))) + ' · ') : ''}${esc(lastLine(r))}</small></span>
    <span class="lg-act">${act}</span></div>`;
}

function listView(kind) {
  const data = kind === 'agent' ? G.ag : G.vn;
  if (G.err[kind]) return empty(L('err'), `<button class="btn-main" data-lgretry="${kind}">${esc(L('retry'))}</button>`);
  if (!data) return skel(5);
  const rows = (data.list || []);
  const q = G.q.trim().toLowerCase();
  const show = rows.filter((r) => { const n = String(kind === 'agent' ? r.name : r.k || '').toLowerCase(); return !q || n.includes(q); });
  const off = data.on === false ? `<div class="lg-note" style="margin-bottom:10px">${esc(L('signinOff'))}</div>` : '';
  return off + `<input class="lg-find" data-lgq type="search" data-nocalc placeholder="${esc(L('find'))}" value="${esc(G.q)}">`
    + (show.length ? `<div data-lglist>${show.map((r) => loginRow(kind, r)).join('')}</div>` : empty(rows.length ? L('none') : L('none')));
}

function staffView() {
  if (G.err.staff) return empty(L('err'), `<button class="btn-main" data-lgretry="staff">${esc(L('retry'))}</button>`);
  if (!G.staff) return skel(6);
  const q = G.q.trim().toLowerCase();
  const list = (G.staff.people || []).map((p) => (p.test && p.test.name ? { ...p, n: p.test.name } : p))
    .filter((p) => !p.archived && (!q || `${p.n || ''} ${p.u}`.toLowerCase().includes(q)));
  return `<input class="lg-find" data-lgq type="search" data-nocalc placeholder="${esc(L('find'))}" value="${esc(G.q)}">`
    + (list.length ? `<div data-lglist>${list.map((p) => `<div class="lg-row"><span><b>${esc(fmtName(p.n || p.u))}</b>
      <small>${esc(p.u)}${p.active === false ? ` · ${esc(L('offTag'))}` : ''} · ${esc(p.last ? `${L('last')}: ${fmtDate(p.last)}` : L('never'))}</small></span>
      <span class="lg-act"><button data-lgstaffpin="${esc(p.u)}">${esc(L('resetPin'))}</button></span></div>`).join('')}</div>` : empty(L('none')));
}

function custView() {
  const b = (to, k, main) => `<button${main ? ' class="btn-main"' : ''} data-lgcust="${to}" style="width:100%;min-height:48px;margin-top:8px;text-align:left;padding:0 14px">${esc(L(k))} ›</button>`;
  return `<b>${esc(L('cWork'))}</b>${b('/sales/logins/s/sup.signups', 'cSign', 1)}${b('/sales/logins', 'cLive')}${b('/sales/logins/s/sup.checks', 'cChk')}${b('/sales/logins/s/sup.newShop', 'cShop')}
    <div class="lg-note" style="margin-top:14px">${esc(L('custNote'))}</div>${b('/sales/clients', 'openCust')}`;
}

export function loginsView() {
  const tabs = seg('lgsub', SUBS.map((k) => [k, L(k)]), G.sub);
  const body = G.sub === 'staff' ? staffView() : G.sub === 'agents' ? listView('agent') : G.sub === 'vendors' ? listView('vendor') : custView();
  const modal = G.show ? `<div class="lg-pin" style="position:fixed;inset:0;z-index:80;background:rgba(31,26,23,.55);display:grid;place-items:center;padding:16px">
    <div class="card" style="max-width:360px;width:100%;display:grid;gap:10px;text-align:center"><b>${esc(L('pinMade'))}${G.show.who ? ' · ' + esc(fmtName(G.show.who)) : ''}</b>
    <b class="keepcase" style="font-size:34px">${esc(G.show.pin)}</b><small>${esc(L('pinOnce'))}</small>
    <button class="btn-main big" data-lgpinx>${esc(L('done'))}</button></div></div>` : '';
  return CSS + tabs + `<div data-lgbody>${body}</div>` + modal;
}

function load(kind, redraw, force) {
  if (G.loading[kind]) return; G.loading[kind] = true; G.err[kind] = false;
  const fn = kind === 'staff' ? 'ruh_ml_people' : kind === 'agent' ? 'ruh_agent_logins' : 'ruh_vendor_logins';
  rpc(fn).then((d) => { if (kind === 'staff') G.staff = d || {}; else if (kind === 'agent') G.ag = d || {}; else G.vn = d || {}; })
    .catch(() => { G.err[kind] = true; }).finally(() => { G.loading[kind] = false; redraw && redraw(); });
}

async function act(kind, ref, body, btn, redraw) {
  const fn = kind === 'agent' ? 'ruh_agent_login' : 'ruh_vendor_login';
  try {
    const r = await save(fn, { p: body }, btn);
    if (!r || r.ok === false) return toast((r && (r['msg_' + lang()] || r.msg)) || 'Error', true);
    if (r.pin) G.show = { pin: r.pin, who: null };
    G.edit = null; G.ag = null; G.vn = null; load(kind, redraw, true); redraw();
  } catch (e) { toast(String(e.message || e), true); }
}

export function wireLogins(root, redraw) {
  // load the current sub's data on first open
  if (G.sub === 'staff' && !G.staff && !G.loading.staff && !G.err.staff) load('staff', redraw);
  if (G.sub === 'agents' && !G.ag && !G.loading.agent && !G.err.agent) load('agent', redraw);
  if (G.sub === 'vendors' && !G.vn && !G.loading.vendor && !G.err.vendor) load('vendor', redraw);
  const one = (s) => root.querySelector(s), all = (s) => root.querySelectorAll(s);
  all('[data-lgsub]').forEach((b) => b.onclick = () => { G.sub = b.dataset.lgsub; G.q = ''; G.edit = null; redraw(); });
  all('[data-lgretry]').forEach((b) => b.onclick = () => { const k = b.dataset.lgretry; G.err[k] = false; load(k === 'staff' ? 'staff' : k === 'agents' ? 'agent' : 'vendor', redraw, true); redraw(); });
  const q = one('[data-lgq]');
  if (q) q.oninput = () => { G.q = q.value; redraw(); const n = root.querySelector('[data-lgq]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  const px = one('[data-lgpinx]'); if (px) px.onclick = () => { G.show = null; redraw(); };
  all('[data-lgcust]').forEach((b) => b.onclick = () => { location.assign(b.dataset.lgcust || '/sales/clients');   /* a whole address is opened afresh: the shared Back reads a made-up address step as a Back press */ });
  // agents / vendors: make (asks mobile), reset, off / on
  all('[data-lgnew]').forEach((b) => b.onclick = () => { const [k, ref] = b.dataset.lgnew.split(':'); G.edit = { key: b.dataset.lgnew, kind: k, ref }; redraw(); });
  all('[data-lgcancel]').forEach((b) => b.onclick = () => { G.edit = null; redraw(); });
  const eb = one('[data-lgedit]');
  if (eb) {
    const mob = eb.querySelector('[data-lgmob]'); if (mob) { mob.focus(); mob.oninput = () => { const v = mob.value.replace(/[^0-9]/g, '').slice(0, 10); if (v !== mob.value) mob.value = v; }; }
    const mk = eb.querySelector('[data-lgmake]');
    if (mk) mk.onclick = () => { const m = (mob.value || '').replace(/[^0-9]/g, ''); if (m.length !== 10) return toast(L('mob10'), true);
      const kind = G.edit.kind, ref = G.edit.ref; act(kind, ref, kind === 'agent' ? { do: 'make', id: ref, mobile: m } : { do: 'make', key: ref, mobile: m }, mk, redraw); };
  }
  all('[data-lgreset]').forEach((b) => b.onclick = async () => { if (!(await sure(L('sureReset')))) return; const [k, ref] = b.dataset.lgreset.split(':');
    if (k === 'agent') act('agent', ref, { do: 'reset', id: ref }, b, redraw);   // agent keeps its mobile
    else { G.edit = { key: b.dataset.lgreset, kind: 'vendor', ref }; redraw(); } });   // vendor: re-enter the mobile
  all('[data-lgtoggle]').forEach((b) => b.onclick = async () => { const on = b.dataset.on === '1'; if (!(await sure(L(on ? 'sureOn' : 'sureOff')))) return;
    const [k, ref] = b.dataset.lgtoggle.split(':'); act(k, ref, k === 'agent' ? { do: on ? 'on' : 'off', id: ref } : { do: on ? 'on' : 'off', key: ref }, b, redraw); });
  all('[data-lgstaffpin]').forEach((b) => b.onclick = () => staffPin(b.dataset.lgstaffpin, redraw));
}

/** staff PIN reset through ruh_ml_pw_set — a made PIN shows once (same door People › Edit uses) */
async function staffPin(u, redraw) {
  try {
    const r = await rpc('ruh_ml_pw_set', { p_u: u, p_new: null });
    if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
    if (r.pin) { G.show = { pin: r.pin, who: u }; redraw(); } else toast(LOGINS_TITLE());
  } catch (e) { toast(String(e.message || e), true); }
}

export const loginsReset = () => { G.sub = 'staff'; G.q = ''; G.staff = null; G.ag = null; G.vn = null; G.err = {}; G.edit = null; G.show = null; };
