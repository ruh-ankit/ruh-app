// Ruh Central — Directory (Ankit 19 Dec 2026): Ruh staff, customers, agents, araths and transports in one place, each with its code.
// The app proposes a code from the name and place (dir_codes.js); only an owner fixes it; a fixed code is kept on the server.
// Read door: ruh_dir_data. Save door: ruh_dir_code_fix (owner only). Nothing here changes a customer, agent or staff row.
import { rpc } from '../../shared/auth.js';
import { lang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtName } from '../../shared/format.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { openParties } from '../../shared/parties.js';
import { skel, empty, seg } from './look.js';
import { companyCode, staffCode, personCode, clashes, nameCode, placeCode } from './dir_codes.js';
import { personFields, readPerson, tidyPerson, personMsg, postName, bestCall, bestWa } from '../../shared/person_card.js';
import { dirCardHtml, DIR_CARD_CSS } from './dir_card.js';

const W = {
  en: { title: 'Directory', addP: 'Add person', firm: 'Firm', pickFirm: 'Pick the firm.', remove: 'Remove', sureRem: 'Remove this person from the list?', pSaved: 'Person saved', noCard: 'First make the customer card for this customer.', addr: 'Address', pin: 'Pincode', area: 'Area', place: 'City, town or village', dist: 'District', state: 'State', stn: 'Station', noPin: 'This pincode is not on the list.', pickPlace: 'Pick the place.', aSaved: 'Address saved', other: 'New name', onlyOwner: 'Only an owner can add a new name.', admin: 'Only an admin can change this.', twice: 'The same number is written twice.', wa: 'WhatsApp', none6: 'Type the 6 digits.', staff: 'Ruh staff', customer: 'Customers', agent: 'Agents', arath: 'Araths', transport: 'Transports', cstaff: 'Customer staff', astaff: 'Agent staff', rstaff: 'Arath staff', tstaff: 'Transport staff', brOf: 'Branch of', brHead: 'Head office', brN: 'branches', brMake: 'Make this shop a branch of', brFind: 'Search the main shop', brSure: 'Make this shop a branch of', brRemove: 'Remove from branches', brSureRem: 'Take this shop out of the branches?', brTaken: 'This shop is already on another card.', brIsHead: 'This is the head office. Take out its branches first.', brSaved: 'Branch saved', brList: 'Its branches', full: 'Full details', people: 'All people', tcstaff: 'Customer', tastaff: 'Agent', trstaff: 'Arath', ttstaff: 'Transport', ptype: 'This person belongs to', pickType: 'First pick whose person this is.', find: 'Search name, place or code',
    prop: 'Proposed', fixed: 'Fixed', same: 'Same code as another', noPlace: 'No place yet', none: 'Nothing here yet.', noHit: 'Nothing matches.', fix: 'Fix this code',
    change: 'Change code', code: 'Code', save: 'Save', cancel: 'Cancel', saved: 'Code saved', taken: 'This code is already used.', bad: 'Use capital letters and numbers, like MSM-BGP.',
    owner: 'Only an owner can fix a code.', more: 'Show more', off: 'Not active', clashOnly: 'Only clashes', all: 'All', err: 'Could not load. Try again.', back: 'Back', card: 'Card', rmTag: 'Remove this tagging?' },
  hi: { title: 'डायरेक्टरी', addP: 'व्यक्ति जोड़ें', firm: 'फ़र्म', pickFirm: 'फ़र्म चुनें।', remove: 'हटाएँ', sureRem: 'इस व्यक्ति को सूची से हटाएँ?', pSaved: 'व्यक्ति सेव हुआ', noCard: 'पहले इस ग्राहक का कार्ड बनाएँ।', addr: 'पता', pin: 'पिनकोड', area: 'इलाक़ा', place: 'शहर, क़स्बा या गाँव', dist: 'ज़िला', state: 'राज्य', stn: 'स्टेशन', noPin: 'यह पिनकोड सूची में नहीं है।', pickPlace: 'जगह चुनें।', aSaved: 'पता सेव हुआ', other: 'नया नाम', onlyOwner: 'नया नाम सिर्फ़ मालिक जोड़ते हैं।', admin: 'यह सिर्फ़ एडमिन बदल सकते हैं।', twice: 'एक ही नंबर दो बार लिखा है।', wa: 'व्हाट्सऐप', none6: '6 अंक लिखें।', staff: 'रूह स्टाफ़', customer: 'ग्राहक', agent: 'एजेंट', arath: 'आढ़त', transport: 'ट्रांसपोर्ट', cstaff: 'ग्राहक के लोग', astaff: 'एजेंट के लोग', rstaff: 'आढ़त के लोग', tstaff: 'ट्रांसपोर्ट के लोग', brOf: 'इसकी ब्रांच', brHead: 'मुख्य दुकान', brN: 'ब्रांच', brMake: 'इस दुकान को इसकी ब्रांच बनाएँ', brFind: 'मुख्य दुकान खोजें', brSure: 'इस दुकान को इसकी ब्रांच बनाएँ', brRemove: 'ब्रांच से हटाएँ', brSureRem: 'इस दुकान को ब्रांच से हटाएँ?', brTaken: 'यह दुकान पहले से दूसरे कार्ड पर है।', brIsHead: 'यह मुख्य दुकान है। पहले इसकी ब्रांच हटाएँ।', brSaved: 'ब्रांच सेव हुई', brList: 'इसकी ब्रांच', full: 'पूरी जानकारी', people: 'सब लोग', tcstaff: 'ग्राहक', tastaff: 'एजेंट', trstaff: 'आढ़त', ttstaff: 'ट्रांसपोर्ट', ptype: 'यह व्यक्ति किसका है', pickType: 'पहले चुनें यह किसका व्यक्ति है।', find: 'नाम, जगह या कोड खोजें',
    prop: 'सुझाया', fixed: 'पक्का', same: 'यही कोड किसी और का भी', noPlace: 'जगह नहीं लिखी', none: 'अभी कुछ नहीं है।', noHit: 'कुछ नहीं मिला।', fix: 'यह कोड पक्का करें',
    change: 'कोड बदलें', code: 'कोड', save: 'सेव करें', cancel: 'रद्द करें', saved: 'कोड सेव हुआ', taken: 'यह कोड पहले से है।', bad: 'बड़े अक्षर और अंक लिखें, जैसे MSM-BGP।',
    owner: 'कोड सिर्फ़ मालिक पक्का करते हैं।', more: 'और दिखाएँ', off: 'चालू नहीं', clashOnly: 'सिर्फ़ टकराते कोड', all: 'सब', err: 'खुल नहीं पाया। फिर कोशिश करें।', back: 'वापस', card: 'कार्ड', rmTag: 'यह टैगिंग हटाएँ?' },
  bn: { title: 'ডিরেক্টরি', addP: 'লোক যোগ করুন', firm: 'ফার্ম', pickFirm: 'ফার্ম বেছে নিন।', remove: 'সরান', sureRem: 'এই লোককে তালিকা থেকে সরাবেন?', pSaved: 'লোক সেভ হয়েছে', noCard: 'আগে এই কাস্টমারের কার্ড বানান।', addr: 'ঠিকানা', pin: 'পিনকোড', area: 'এলাকা', place: 'শহর, টাউন বা গ্রাম', dist: 'জেলা', state: 'রাজ্য', stn: 'স্টেশন', noPin: 'এই পিনকোড তালিকায় নেই।', pickPlace: 'জায়গা বেছে নিন।', aSaved: 'ঠিকানা সেভ হয়েছে', other: 'নতুন নাম', onlyOwner: 'নতুন নাম শুধু মালিক যোগ করেন।', admin: 'এটা শুধু অ্যাডমিন বদলাতে পারেন।', twice: 'একই নম্বর দুবার লেখা আছে।', wa: 'হোয়াটসঅ্যাপ', none6: '৬টি সংখ্যা লিখুন।', staff: 'রুহ স্টাফ', customer: 'কাস্টমার', agent: 'এজেন্ট', arath: 'আড়ত', transport: 'ট্রান্সপোর্ট', cstaff: 'কাস্টমারের লোক', astaff: 'এজেন্টের লোক', rstaff: 'আড়তের লোক', tstaff: 'ট্রান্সপোর্টের লোক', brOf: 'এর ব্রাঞ্চ', brHead: 'মূল দোকান', brN: 'ব্রাঞ্চ', brMake: 'এই দোকানকে এর ব্রাঞ্চ করুন', brFind: 'মূল দোকান খুঁজুন', brSure: 'এই দোকানকে এর ব্রাঞ্চ করুন', brRemove: 'ব্রাঞ্চ থেকে সরান', brSureRem: 'এই দোকানকে ব্রাঞ্চ থেকে সরাবেন?', brTaken: 'এই দোকান আগে থেকেই অন্য কার্ডে আছে।', brIsHead: 'এটা মূল দোকান। আগে এর ব্রাঞ্চ সরান।', brSaved: 'ব্রাঞ্চ সেভ হয়েছে', brList: 'এর ব্রাঞ্চ', full: 'পুরো তথ্য', people: 'সব লোক', tcstaff: 'কাস্টমার', tastaff: 'এজেন্ট', trstaff: 'আড়ত', ttstaff: 'ট্রান্সপোর্ট', ptype: 'এই লোক কার', pickType: 'আগে বেছে নিন এই লোক কার।', find: 'নাম, জায়গা বা কোড খুঁজুন',
    prop: 'প্রস্তাবিত', fixed: 'পাকা', same: 'একই কোড আরেকজনেরও', noPlace: 'জায়গা লেখা নেই', none: 'এখনও কিছু নেই।', noHit: 'কিছু মেলেনি।', fix: 'এই কোড পাকা করুন',
    change: 'কোড বদলান', code: 'কোড', save: 'সেভ করুন', cancel: 'বাতিল', saved: 'কোড সেভ হয়েছে', taken: 'এই কোড আগে থেকেই আছে।', bad: 'বড় হাতের অক্ষর ও সংখ্যা লিখুন, যেমন MSM-BGP।',
    owner: 'কোড শুধু মালিক পাকা করেন।', more: 'আরও দেখান', off: 'চালু নেই', clashOnly: 'শুধু একই কোড', all: 'সব', err: 'খোলা গেল না। আবার চেষ্টা করুন।', back: 'পিছনে', card: 'কার্ড', rmTag: 'এই ট্যাগিং সরাবেন?' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
export const DIR_TITLE = () => L('title');
const KINDS = ['customer', 'cstaff', 'agent', 'astaff', 'arath', 'rstaff', 'transport', 'tstaff', 'people'];   // Ruh staff ('staff') removed 22 Dec — they live in Ruh Team, not the Directory
const PKINDS = ['cstaff', 'astaff', 'rstaff', 'tstaff'];
const PEOPLE = new Set(['cstaff', 'astaff', 'rstaff', 'tstaff']);
const D = { data: null, err: false, kind: 'customer', q: '', n: 60, edit: null, clash: false, loading: false, pedit: null, aedit: null, geo: null, ptype: '', bq: '', card: null, cardKind: 'customer', cardData: null, cardErr: false, cardLoad: false, cEdit: null, std: null, stdLoad: false };
const CARD_KINDS = new Set(['customer', 'agent', 'arath', 'transport', 'staff', 'cstaff', 'astaff', 'rstaff', 'tstaff']); // rows that open a card
const CARD_KIND_OF = (k) => (k === 'staff' ? 'ruhstaff' : k); // the read door's name for this row kind
const FIRM_OF = { cstaff: 'cards', astaff: 'agent', rstaff: 'arath', tstaff: 'transport' };
const HAS_ADDR = new Set(['customer', 'agent', 'arath', 'transport']);
const tel = (n) => (n ? `<a href="tel:+91${esc(n)}" data-drtel>${esc(n.slice(0, 5) + ' ' + n.slice(5))}</a>` : '');
const waA = (n) => (n ? ` <a class="dr-wa" href="https://wa.me/91${esc(n)}" target="_blank" rel="noopener">${esc(L('wa'))}</a>` : '');
const addrLine = (a) => (a ? [a.area, a.place, a.district, a.state, a.pincode].filter(Boolean).map((x) => (/^[0-9]+$/.test(x) ? x : fmtName(x))).join(', ') + (a.station ? ' · ' + a.station : '') : '');
const CSS = `<style>.dr-find{width:100%;min-height:46px;margin:10px 0}.dr-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,var(--info-soft))}
.dr-row>span{flex:1 1 auto;min-width:0}.dr-row b{display:block;overflow-wrap:anywhere}.dr-row small{color:var(--muted,var(--mute))}
.dr-code{flex:0 0 auto;text-align:right;border:1px solid var(--line,var(--sand));border-radius:10px;padding:6px 10px;background:var(--card);min-height:44px;font:inherit}
.dr-code b{font-weight:700;letter-spacing:.3px}.dr-code small{display:block}.dr-code.fx{border-color:var(--green)}.dr-code.cl{border-color:var(--amber);background:var(--ivory)}
.dr-edit{display:grid;gap:10px;margin:10px 0;padding:12px;border:1px solid var(--line,var(--sand));border-radius:12px;background:var(--card)}.dr-edit input{min-height:48px;font-size:18px}
.dr-edit div.dr-b{display:flex;gap:8px}.dr-edit .dr-b button{flex:1;min-height:46px}.dr-edit select,.dr-edit input{min-height:48px;width:100%;font-size:16px}.dr-edit label{display:grid;gap:4px;font-size:12.5px;color:var(--muted,var(--mute))}
.dr-name{background:none;border:0;padding:0;text-align:left;font:inherit;color:inherit;width:100%;min-height:44px}.dr-wa{font-size:11px;font-weight:600;border-radius:999px;padding:1px 8px;background:var(--green-soft);color:var(--green-2)}
.dr-tag{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;margin-right:6px;color:var(--on-brand);background:var(--maroon)}.dr-tag.t-astaff{background:var(--info)}.dr-tag.t-rstaff{background:var(--gold-ink)}.dr-tag.t-tstaff{background:var(--ink-2)}
.dr-br{display:grid;gap:8px;border-top:1px solid var(--line,var(--info-soft));padding-top:10px}.dr-br button{min-height:46px;text-align:left}.dr-bh small{color:var(--muted,var(--mute))}
.dr-go{flex:0 0 auto;min-width:44px;min-height:44px;border:1px solid var(--line,var(--sand));border-radius:10px;background:var(--card);font-size:20px;line-height:1}
.dr-add{width:100%;min-height:48px;margin:0 0 8px}.dr-ro{font-size:14px;padding:4px 0}</style>`;

/** every row of one list with its code: the fixed one from the server, else the proposed one from the rules */
function rowsOf(kind) {
  if (kind === 'people') return PKINDS.flatMap(rowsOf).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const d = D.data, codes = d.codes || {};
  const rows = (d[kind] || []).map((r) => {
    const fixed = codes[kind + '|' + r.ref];
    const code = fixed || (kind === 'staff' ? staffCode(r.name) : PEOPLE.has(kind) ? personCode(companyCode(r.firm, r.place), r.name) : companyCode(r.name, r.sub));
    return { ...r, kind, code, fixed: !!fixed };
  });
  if (kind === 'customer') branchCodes(rows, d);
  const bad = new Set(clashes(rows.filter((r) => r.code)).map((c) => c[0]));
  rows.forEach((r) => { r.clash = !r.fixed && bad.has(r.code); });
  return rows;
}
/** customers that sit on one card are one owner's shops: another city = name + that city; the same city = city then area
 *  (when every shop there has its own area), else the head office keeps the code and the others end in B2, B3 … */
function branchCodes(rows, d) {
  const cbr = d.cbr || {}, addr = d.addr || {}, by = new Map();
  for (const r of rows) { const c = cbr[r.ref]; r.br = c || null; if (c && c.n > 1) (by.get(c.card) || by.set(c.card, []).get(c.card)).push(r); }
  for (const g of by.values()) {
    const head = g.find((r) => r.br.ho) || g[0], nm = nameCode(head.name, head.sub); if (!nm) continue;
    const city = new Map(); for (const r of g) { const pc = placeCode(r.sub) || ''; (city.get(pc) || city.set(pc, []).get(pc)).push(r); }
    for (const [pc, list] of city) {
      const base = pc ? `${nm}-${pc}` : nm;
      const ar = list.map((r) => placeCode((addr['customer|' + r.ref] || {}).area || ''));
      const byArea = list.length > 1 && ar.every(Boolean) && new Set(ar).size === ar.length;
      let n = 1; const ordered = [...list].sort((a, b) => (b.br.ho ? 1 : 0) - (a.br.ho ? 1 : 0));
      for (const r of ordered) { if (r.fixed) { if (!byArea) n += 1; continue; }
        r.code = byArea ? `${base}-${ar[list.indexOf(r)]}` : n === 1 ? base : `${base}-B${n}`; n += 1; }
    }
  }
}
const keyOf = (r) => (D.kind === 'people' ? r.kind + '|' + r.ref : r.ref);
const tag = (k) => `<span class="dr-tag t-${esc(k)}" data-drtag="${esc(k)}">${esc(L('t' + k))}</span>`;
const hit = (r, q) => !q || [r.name, r.sub, r.code, r.firm, r.place].some((x) => String(x || '').toLowerCase().includes(q));

export function directoryLoad(redraw) {
  if (D.loading) return; D.loading = true;
  rpc('ruh_dir_data').then((d) => { D.data = d || {}; D.err = false; }).catch(() => { D.err = true; }).finally(() => { D.loading = false; redraw && redraw(); });
}

export function directoryView() {
  if (D.err && !D.data) return CSS + empty(L('err'), `<button class="btn-main" data-drretry>↻</button>`);
  if (!D.data) return CSS + skel(6);
  if (D.card) return CSS + DIR_CARD_CSS + `<button class="drc-bk" data-drcback>‹ ${esc(L('back'))}</button>`
    + (D.cardErr ? empty(L('err'), `<button class="btn-main" data-drcretry>↻</button>`) : !D.cardData ? skel(5) : dirCardHtml(D.cardData, { lists: D.data, edit: D.cEdit, std: D.std }));
  const all = rowsOf(D.kind), q = D.q.trim().toLowerCase(), nClash = all.filter((r) => r.clash).length;
  const list = all.filter((r) => hit(r, q) && (!D.clash || r.clash));
  const tabs = seg('drk', KINDS.map((k) => [k, L(k), String(k === 'people' ? PKINDS.reduce((n, x) => n + (D.data[x] || []).length, 0) : (D.data[k] || []).length)]), D.kind);
  const editBox = (r) => `<div class="dr-edit" data-dredit="${esc(r.ref)}" data-drek="${esc(r.kind)}"><b>${esc(fmtName(r.name))}</b><label>${esc(L('code'))}
    <input data-drin data-nocalc class="keepcase" autocapitalize="characters" autocomplete="off" maxlength="34" value="${esc(r.code)}"></label>
    <div class="dr-b"><button data-drcancel>${esc(L('cancel'))}</button><button class="btn-main" data-drsave>${esc(L('save'))}</button></div></div>`;
  const isAll = D.kind === 'people', isP = isAll || PEOPLE.has(D.kind), pk = isAll ? D.ptype : D.kind, firms = isP && pk ? (D.data[FIRM_OF[pk]] || []) : [];
  const personBox = (r) => `<div class="dr-edit" data-drpedit="${esc(r ? r.ref : 'new')}" data-drpk="${esc(r ? r.kind : pk)}">${r ? `<b data-drphead>${tag(r.kind)}${esc([r.firm, r.place].filter(Boolean).map(fmtName).join(', '))}</b>`
    : `${isAll ? `<label>${esc(L('ptype'))}<select data-drtype><option value="">${esc(L('pickType'))}</option>${PKINDS.map((k) => `<option value="${k}"${k === pk ? ' selected' : ''}>${esc(L('t' + k))}</option>`).join('')}</select></label>` : `<div data-drphead>${tag(pk)}</div>`}${!pk ? '' : `<label>${esc(L('firm'))}<select data-drfirm><option value="">${esc(L('pickFirm'))}</option>${firms.map((f) => `<option value="${esc(f.ref)}">${esc(fmtName(f.name) + (f.sub ? ', ' + fmtName(f.sub) : ''))}</option>`).join('')}</select></label>`}`}
    ${!r && !pk ? '' : personFields(r ? { ...r, role: r.sub } : {}, [...new Set((D.data[r ? r.kind : pk] || []).map((x) => x.sub).filter(Boolean))])}
    <div class="dr-b">${r ? `<button data-drprem>${esc(L('remove'))}</button>` : ''}<button data-drpcancel>${esc(L('cancel'))}</button>${!r && !pk ? '' : `<button class="btn-main" data-drpsave>${esc(L('save'))}</button>`}</div></div>`;
  const g = D.geo, opt = (l, v) => l.map((x) => `<option value="${esc(x)}"${String(v || '').toLowerCase() === String(x).toLowerCase() ? ' selected' : ''}>${esc(fmtName(x))}</option>`).join('');
  const addrBox = (r) => { const a = (D.data.addr || {})[r.kind + '|' + r.ref] || {};
    const areas = g && g.ok ? [...new Set([...(g.own_areas || []), ...(g.areas || [])])] : [], places = g && g.ok ? [...new Set([...(g.own_places || []), g.district, ...(g.towns || []), ...(g.villages || [])].filter(Boolean))] : [];
    return `<div class="dr-edit" data-draedit="${esc(r.ref)}"><b>${esc(fmtName(r.name))}</b>
    <label>${esc(L('pin'))}<input data-drpin data-nocalc inputmode="numeric" maxlength="6" autocomplete="off" value="${esc(g && g.pin ? g.pin : a.pincode || '')}"></label>
    ${g && g.ok === false ? `<div class="msg">${esc(L('noPin'))}</div>` : ''}
    ${g && g.ok ? `<label>${esc(L('area'))}<select data-drarea><option value=""></option>${opt(areas, a.area)}${D.data.can_fix ? `<option value="+">+ ${esc(L('other'))}</option>` : ''}</select></label><input data-drarean data-nocalc autocomplete="off" placeholder="${esc(L('other'))}" hidden>
    <label>${esc(L('place'))}<select data-drplace><option value=""></option>${opt(places, a.place)}${D.data.can_fix ? `<option value="+">+ ${esc(L('other'))}</option>` : ''}</select></label><input data-drplacen data-nocalc autocomplete="off" placeholder="${esc(L('other'))}" hidden>
    <div class="dr-ro">${esc(L('dist'))}: <b>${esc(fmtName(g.district || '—'))}</b> · ${esc(L('state'))}: <b>${esc(fmtName(g.state || '—'))}</b></div>` : ''}
    <div class="dr-b"><button data-dracancel>${esc(L('cancel'))}</button>${g && g.ok ? `<button class="btn-main" data-drasave>${esc(L('save'))}</button>` : ''}</div>${r.kind === 'customer' ? branchBox(r) : ''}</div>`; };
  const branchBox = (r) => { const br = r.br, multi = br && br.n > 1;
    if (multi && !br.ho) return `<div class="dr-br" data-drbr><div class="dr-ro">${esc(L('brOf'))} <b>${esc(fmtName(br.cname))}</b></div><button type="button" data-drbrem="${esc(r.ref)}">${esc(L('brRemove'))}</button></div>`;
    if (multi) return `<div class="dr-br" data-drbr><div class="dr-ro">${esc(L('brList'))}: <b>${esc(all.filter((x) => x.br && x.br.card === br.card && x.ref !== r.ref).map((x) => fmtName(x.name) + (x.sub ? ', ' + fmtName(x.sub) : '')).join(' · '))}</b></div></div>`;
    const q = D.bq.trim().toLowerCase(), found = q.length < 2 ? [] : all.filter((x) => x.ref !== r.ref && (!x.br || x.br.ho) && [x.name, x.sub, x.code].some((v) => String(v || '').toLowerCase().includes(q))).slice(0, 8);
    return `<div class="dr-br" data-drbr><label>${esc(L('brMake'))}<input data-drbq data-nocalc type="search" autocomplete="off" placeholder="${esc(L('brFind'))}" value="${esc(D.bq)}"></label>
      ${found.map((x) => `<button type="button" class="dr-bh" data-drbh="${esc(x.ref)}" data-drbfor="${esc(r.ref)}"><b>${esc(fmtName(x.name))}</b> <small>${esc(x.sub ? fmtName(x.sub) : '')}</small></button>`).join('')}</div>`; };
  const extra = (r) => (isP ? [tel(bestCall(r)) + waA(bestWa(r))].filter(Boolean).join('') : HAS_ADDR.has(r.kind) ? esc(addrLine((D.data.addr || {})[r.kind + '|' + r.ref])) : '');
  const row = (r) => (D.edit === keyOf(r) ? editBox(r) : D.pedit === keyOf(r) ? personBox(r) : D.aedit === r.ref ? addrBox(r) : `<div class="dr-row" data-drrow="${esc(keyOf(r))}"><span><button type="button" class="dr-name" ${isP ? `data-drp="${esc(keyOf(r))}"` : HAS_ADDR.has(r.kind) ? `data-dra="${esc(r.ref)}"` : 'disabled'}><b>${esc(fmtName(r.name))}</b>
    <small>${PEOPLE.has(r.kind) ? tag(r.kind) : ''}${esc(PEOPLE.has(r.kind) ? [[r.firm, r.place].filter(Boolean).map(fmtName).join(', '), r.sub ? postName(r.sub) : ''].filter(Boolean).join(' · ') : r.sub ? fmtName(r.sub) : (r.kind === 'staff' ? '' : L('noPlace')))}${r.br && r.br.n > 1 ? ' · ' + esc(r.br.ho ? `${L('brHead')} · ${r.br.n} ${L('brN')}` : `${L('brOf')} ${fmtName(r.br.cname)}`) : ''}${r.on === false ? ' · ' + esc(L('off')) : ''}</small></button>${extra(r) ? `<small data-drx>${extra(r)}</small>` : ''}</span>
    ${HAS_ADDR.has(r.kind) ? `<button type="button" class="dr-go" data-drfull="${esc(r.ref)}" aria-label="${esc(L('full'))}" title="${esc(L('full'))}">›</button>` : ''}${CARD_KINDS.has(r.kind) ? `<button type="button" class="dr-go" data-drcard="${esc(r.ref)}" data-drck="${esc(CARD_KIND_OF(r.kind))}" aria-label="${esc(L('card'))}" title="${esc(L('card'))}">▦</button>` : ''}<button type="button" class="dr-code${r.fixed ? ' fx' : r.clash ? ' cl' : ''}" data-drfix="${esc(keyOf(r))}"><b class="keepcase">${esc(r.code || '—')}</b>
    <small>${esc(r.fixed ? L('fixed') : r.clash ? L('same') : L('prop'))}</small></button></div>`);
  return `${CSS}${tabs}<input class="dr-find" data-drq type="search" data-nocalc placeholder="${esc(L('find'))}" value="${esc(D.q)}">
    ${nClash ? `<div class="ml-seg" style="margin-bottom:6px"><button type="button" class="${D.clash ? '' : 'on'}" data-drclash="0">${esc(L('all'))}</button><button type="button" class="${D.clash ? 'on' : ''}" data-drclash="1">${esc(L('clashOnly'))}<b>${nClash}</b></button></div>` : ''}
    ${isP && D.data.can_edit ? (D.pedit === 'new' ? personBox(null) : `<button class="dr-add btn-main" data-drpnew>+ ${esc(L('addP'))}</button>`) : ''}
    <div data-drlist>${!all.length ? empty(L('none')) : !list.length ? empty(L('noHit')) : list.slice(0, D.n).map(row).join('')}</div>
    ${list.length > D.n ? `<button data-drmore style="width:100%;min-height:46px;margin-top:10px">${esc(L('more'))} · ${list.length - D.n}</button>` : ''}`;
}

export function wireDirectory(root, redraw) {
  if (!D.data && !D.loading) directoryLoad(redraw);
  const one = (s) => root.querySelector(s), all = (s) => root.querySelectorAll(s);
  if (D.card) {
    const bk = one('[data-drcback]'); if (bk) bk.onclick = () => { if (D.cEdit) { D.cEdit = null; return redraw(); } D.card = null; D.cardData = null; D.cardErr = false; D.cardLoad = false; redraw(); };
    const cr = one('[data-drcretry]'); if (cr) cr.onclick = () => { D.cardData = null; D.cardErr = false; D.cardLoad = false; redraw(); };
    if (D.std === null && !D.stdLoad) { D.stdLoad = true;
      rpc('ruh_dir_std').then((r) => { D.std = r && r.ok ? r : {}; }).catch(() => { D.std = {}; }).finally(() => { D.stdLoad = false; redraw(); });
    }
    if (!D.cardData && !D.cardErr && !D.cardLoad) { D.cardLoad = true;
      rpc('ruh_dir_card', { p: { kind: D.cardKind, ref: D.card } })
        .then((r) => { if (r && r.ok !== false) { D.cardData = r; D.cardErr = false; } else { D.cardErr = true; } })
        .catch(() => { D.cardErr = true; }).finally(() => { D.cardLoad = false; redraw(); });
      return;
    }
    all('[data-dcadd]').forEach((b) => b.onclick = () => { D.cEdit = { t: 'serve', sk: b.dataset.dcadd, staff: b.dataset.dcstaff === '1' }; redraw(); });
    all('[data-dced]').forEach((b) => b.onclick = () => { const w = b.dataset.dced, cd = D.cardData || {};
      D.cEdit = w === 'deal' ? { t: 'deal' } : w === 'rate' ? { t: 'rate', kind: cd.kind, ref: cd.name, val: cd.rate } : w === 'std' ? { t: 'std' } : { t: 'inc' }; redraw(); });
    all('[data-dcincrow]').forEach((b) => b.onclick = () => { D.cEdit = { t: 'inc', kind: b.dataset.k, ref: b.dataset.r, val: b.dataset.v }; redraw(); });
    all('[data-dcrsg]').forEach((b) => b.onclick = () => { D.cEdit = { t: 'reassign', sk: b.dataset.dcrsg, firm: b.dataset.dcrsgt, from: b.dataset.dcrsgp }; redraw(); });
    all('[data-dcdef]').forEach((b) => b.onclick = async () => {
      try { const r = await save('ruh_dir_serve_default', { p: { cust_key: D.card, serve_kind: b.dataset.dcdef, target_ref: b.dataset.dcdeft } }, b);
        if (!r || r.ok === false) return toast((r && r.msg) || L('bad'), true);
        D.cardData = null; toast(L('saved')); redraw(); } catch (x) { toast(String(x.message || x), true); } });
    all('[data-dccadd]').forEach((b) => b.onclick = () => { D.cEdit = { t: 'cserve' }; redraw(); });
    all('[data-dcpadd]').forEach((b) => b.onclick = () => { D.cEdit = { t: 'cperson' }; redraw(); });
    all('[data-dccrm]').forEach((b) => b.onclick = async () => { if (!(await sure(L('rmTag')))) return;
      try { const cd = D.cardData || {}, sk = cd.kind === 'agent' ? 'agent' : cd.kind === 'arath' ? 'arath' : cd.kind === 'transport' ? 'transport' : 'ruhsales';
        const r = await save('ruh_dir_serve_set', { p: { cust_key: b.dataset.dccrm, serve_kind: sk, target_ref: cd.name, remove: '1', whole: '1' } }, b);
        if (!r || r.ok === false) return toast((r && r.msg) || L('bad'), true);
        D.cardData = null; toast(L('saved')); redraw(); } catch (x) { toast(String(x.message || x), true); } });
    all('[data-dcsrm]').forEach((b) => b.onclick = async () => { if (!(await sure(L('sureRem')))) return;
      try { const cd = D.cardData || {}, stk = cd.kind === 'customer' ? 'cstaff' : cd.kind === 'agent' ? 'astaff' : cd.kind === 'arath' ? 'rstaff' : cd.kind === 'transport' ? 'tstaff' : '';
        if (!stk) return;
        const r = await save('ruh_dir_person_save', { p: { kind: stk, person_id: b.dataset.dcsrm, do: 'archive' } }, b);
        if (!r || r.ok === false) return toast(r && r.msg === 'NO_ACCESS' ? L('admin') : (r && r.msg) || L('bad'), true);
        D.cardData = null; toast(L('saved')); redraw(); } catch (x) { toast(String(x.message || x), true); } });
    const mk = one('[data-dcmake]'); if (mk) mk.onclick = async (e) => {
      try { const r = await save('ruh_dir_card_make', { p: { ref: D.card } }, e.currentTarget);
        if (!r || r.ok === false) return toast(r && r.msg === 'NO_ACCESS' ? L('admin') : (r && r.msg) || L('bad'), true);
        D.cardData = null; D.cardErr = false; D.cardLoad = false; toast(L('saved')); redraw();
      } catch (x) { toast(String(x.message || x), true); } };
    all('[data-dcrm]').forEach((b) => b.onclick = async () => { if (!(await sure(L('rmTag')))) return;
      try { const r = await save('ruh_dir_serve_set', { p: { cust_key: D.card, serve_kind: b.dataset.dcrm, person_ref: b.dataset.dcrmp || '', remove: '1' } }, b);
        if (!r || r.ok === false) return toast((r && r.msg) || L('bad'), true);
        D.cardData = null; toast(L('saved')); redraw(); } catch (x) { toast(String(x.message || x), true); } });
    const fc = one('[data-dcform]');
    if (fc) {
      const cx = fc.querySelector('[data-dcf-cancel]'); if (cx) cx.onclick = () => { D.cEdit = null; redraw(); };
      const kn = fc.querySelector('[data-dcf-kind]'); if (kn) kn.onchange = () => { D.cEdit = { t: 'inc', kind: kn.value }; redraw(); };
      const sv = fc.querySelector('[data-dcf-save]'); if (sv) sv.onclick = (ev) => cardSave(ev.currentTarget, fc, redraw);
    }
    return;
  }
  const rt = one('[data-drretry]'); if (rt) rt.onclick = () => { D.err = false; directoryLoad(redraw); redraw(); };
  all('[data-drk]').forEach((b) => b.onclick = () => { D.kind = b.dataset.drk; D.n = 60; D.edit = null; D.pedit = null; D.aedit = null; D.geo = null; D.clash = false; D.ptype = ''; redraw(); });
  all('[data-drclash]').forEach((b) => b.onclick = () => { D.clash = b.dataset.drclash === '1'; D.n = 60; redraw(); });
  const q = one('[data-drq]');
  if (q) q.oninput = () => { D.q = q.value; D.n = 60; D.edit = null; redraw(); const n = root.querySelector('[data-drq]'); if (n && n !== document.activeElement) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  const more = one('[data-drmore]'); if (more) more.onclick = () => { D.n += 120; redraw(); };
  all('[data-drfix]').forEach((b) => b.onclick = () => { if (!D.data.can_fix) return toast(L('owner'), true); D.edit = b.dataset.drfix; redraw(); });
  // the full account screen (GST, branches, app access) for an agent, arath or transport; the Sales client list for a customer
  all('[data-drfull]').forEach((b) => b.onclick = () => { if (D.kind === 'customer') { history.pushState(null, '', '/sales/clients'); return void dispatchEvent(new PopStateEvent('popstate')); }
    openParties({ kind: { agent: 'Agent', arath: 'Arat', transport: 'Transport' }[D.kind], open: b.dataset.drfull, onChange: () => { D.data = null; directoryLoad(redraw); } }); });
  all('[data-drcard]').forEach((b) => b.onclick = () => { D.card = b.dataset.drcard; D.cardKind = b.dataset.drck || 'customer'; D.cardData = null; D.cardErr = false; D.cardLoad = false; D.cEdit = null; D.edit = null; D.pedit = null; D.aedit = null; redraw(); });
  wirePeopleAddr(root, redraw);
  const box = one('[data-dredit]'); if (!box) return;
  const inp = box.querySelector('[data-drin]'); inp.focus();
  inp.oninput = () => { const at = inp.selectionStart, v = inp.value.toUpperCase(); if (v !== inp.value) { inp.value = v; inp.setSelectionRange(at, at); } };
  box.querySelector('[data-drcancel]').onclick = () => { D.edit = null; redraw(); };
  box.querySelector('[data-drsave]').onclick = async (e) => {
    const code = inp.value.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,8}(-[A-Z0-9]{2,12}){0,2}$/.test(code)) return toast(L('bad'), true);
    try {
      const r = await save('ruh_dir_code_fix', { p: { kind: box.dataset.drek, ref: box.dataset.dredit, code } }, e.currentTarget);
      if (!r || r.ok === false) return toast(r && r.msg === 'TAKEN' ? L('taken') : r && r.msg === 'OWNER_ONLY' ? L('owner') : L('bad'), true);
      D.data.codes = { ...(D.data.codes || {}), [box.dataset.drek + '|' + box.dataset.dredit]: r.code }; D.edit = null; toast(L('saved')); redraw();
    } catch (x) { toast(String(x.message || x), true); }
  };
}
export const directoryReset = () => { D.data = null; D.err = false; D.edit = null; D.q = ''; D.n = 60; D.clash = false; D.card = null; D.cardData = null; D.cardErr = false; D.cardLoad = false; D.cEdit = null; };

// save one card edit through the matching door; deal keeps the untouched fields so nothing is wiped
async function cardSave(btn, fc, redraw) {
  const e = D.cEdit, cid = D.card; if (!e) return;
  const num = (k) => { const el = fc.querySelector(`[data-dcf="${k}"]`); return el ? el.value.trim() : ''; };
  try {
    let fn, p;
    if (e.t === 'serve') {
      const pick = fc.querySelector('[data-dcf-pick]'), v = pick ? pick.value : '';
      if (!v) return toast(L('bad'), true);
      const firm = pick.selectedOptions[0] ? pick.selectedOptions[0].dataset.firm : '';
      p = e.staff ? { cust_key: cid, serve_kind: e.sk, target_ref: firm || '', person_ref: v } : { cust_key: cid, serve_kind: e.sk, target_ref: v };
      fn = 'ruh_dir_serve_set';
    } else if (e.t === 'deal') {
      const d = (D.cardData && D.cardData.deal) || {};
      p = { card_id: cid, route: d.route || '', account: d.account || '', kind: d.kind || '', extra_pct: d.extra_pct == null ? '' : d.extra_pct,
        discount_pct: num('discount'), credit_days: num('creditDays'), credit_limit: num('creditLimit'), agent_comm_pct: num('comm'), year_end_pct: num('yearEnd') };
      fn = 'ruh_dir_deal_set';
    } else if (e.t === 'inc') {
      let kind = e.kind, ref = e.ref;
      if (!ref) { const cd = D.cardData || {}, ck = cd.kind;
        kind = ck === 'customer' ? 'cstaff' : ck === 'agent' ? 'astaff' : ck === 'arath' ? 'rstaff' : ck === 'transport' ? 'tstaff' : 'ruhstaff';
        if (ck === 'ruhstaff') ref = cd.name;
        else { const pick = fc.querySelector('[data-dcf-pick]'); ref = pick ? pick.value : ''; }
        if (!ref) return toast(L('bad'), true); }
      p = { kind, ref, pct: num('inc') }; fn = 'ruh_dir_incentive_set';
    } else if (e.t === 'rate') {
      p = { kind: e.kind, ref: e.ref, comm_pct: num('comm') }; fn = 'ruh_dir_rate_set';
    } else if (e.t === 'std') {
      p = { discount: num('discount'), comm: num('comm') }; fn = 'ruh_dir_std_set';
    } else if (e.t === 'reassign') {
      const pick = fc.querySelector('[data-dcf-pick]'), v = pick ? pick.value : '';
      if (!v) return toast(L('pickFirm'), true);
      p = { cust_key: cid, serve_kind: e.sk, target_ref: e.firm, from_person: e.from, to_person: v }; fn = 'ruh_dir_serve_reassign';
    } else if (e.t === 'cserve') {
      const pick = fc.querySelector('[data-dcf-cust]'), v = pick ? pick.value : '';
      if (!v) return toast(L('pickFirm'), true);
      const cd = D.cardData || {}, sk = cd.kind === 'agent' ? 'agent' : cd.kind === 'arath' ? 'arath' : cd.kind === 'transport' ? 'transport' : 'ruhsales';
      p = { cust_key: v, serve_kind: sk, target_ref: cd.name }; fn = 'ruh_dir_serve_set';
    } else if (e.t === 'cperson') {
      const cd = D.cardData || {}, stk = cd.kind === 'customer' ? 'cstaff' : cd.kind === 'agent' ? 'astaff' : cd.kind === 'arath' ? 'rstaff' : cd.kind === 'transport' ? 'tstaff' : '';
      if (!stk) return toast(L('bad'), true);
      const t = tidyPerson(readPerson(fc)); if (!t.ok) return toast(personMsg(t), true);
      p = { kind: stk, owner: cid, ...t.p }; fn = 'ruh_dir_person_save';
    } else return;
    const r = await save(fn, { p }, btn);
    if (!r || r.ok === false) { const m = r && r.msg;
      return toast(m === 'TWICE' ? L('twice') : m === 'NO_ACCESS' ? L('admin') : m === 'NO_FIRM' ? L('pickFirm') : m === 'BAD_NUM' ? L('none6') : (m || L('bad')), true); }
    D.cEdit = null; D.cardData = null; if (e.t === 'std') D.std = null; toast(L('saved')); redraw();
  } catch (x) { toast(String(x.message || x), true); }
}

/** person card (add / change / remove) and the address from the pincode pool */
function wirePeopleAddr(root, redraw) {
  const one = (s) => root.querySelector(s), all = (s) => root.querySelectorAll(s);
  const adminOnly = () => { if (D.data.can_edit) return false; toast(L('admin'), true); return true; };
  const nw = one('[data-drpnew]'); if (nw) nw.onclick = () => { if (PEOPLE.has(D.kind) && !(D.data[FIRM_OF[D.kind]] || []).length) return toast(L(D.kind === 'cstaff' ? 'noCard' : 'pickFirm'), true); D.ptype = ''; D.pedit = 'new'; D.edit = null; D.aedit = null; redraw(); };
  all('[data-drp]').forEach((b) => b.onclick = () => { if (adminOnly()) return; D.pedit = b.dataset.drp; D.edit = null; D.aedit = null; redraw(); });
  all('[data-dra]').forEach((b) => b.onclick = () => { if (adminOnly()) return; D.aedit = b.dataset.dra; D.edit = null; D.pedit = null; D.geo = null; D.bq = '';
    const a = (D.data.addr || {})[D.kind + '|' + D.aedit]; redraw(); if (a && a.pincode) loadPin(a.pincode, redraw); });
  const pb = one('[data-drpedit]');
  if (pb) {
    const ref = pb.dataset.drpedit, isNew = ref === 'new', pkind = pb.dataset.drpk;
    const ty = pb.querySelector('[data-drtype]'); if (ty) ty.onchange = () => { D.ptype = ty.value; if (D.ptype && !(D.data[FIRM_OF[D.ptype]] || []).length) toast(L(D.ptype === 'cstaff' ? 'noCard' : 'pickFirm'), true); redraw(); };
    const svb = pb.querySelector('[data-drpsave]');
    pb.querySelector('[data-drpcancel]').onclick = () => { D.pedit = null; redraw(); };
    const send = async (body, btn) => { try { const r = await save('ruh_dir_person_save', { p: body }, btn);
      if (!r || r.ok === false) { toast(r && r.msg === 'TWICE' ? L('twice') : r && r.msg === 'NO_ACCESS' ? L('admin') : r && r.msg === 'NO_FIRM' ? L('pickFirm') : L('bad'), true); return null; } return r; } catch (x) { toast(String(x.message || x), true); return null; } };
    if (svb) svb.onclick = async (e) => {
      if (!pkind) return toast(L('pickType'), true);
      const t = tidyPerson(readPerson(pb)); if (!t.ok) return toast(personMsg(t), true);
      const own = isNew ? (pb.querySelector('[data-drfirm]') || {}).value : ''; if (isNew && !own) return toast(L('pickFirm'), true);
      const r = await send({ kind: pkind, ...(isNew ? { owner: own } : { person_id: ref }), ...t.p }, e.currentTarget); if (!r) return;
      D.pedit = null; toast(L('pSaved')); D.data = null; directoryLoad(redraw); redraw();
    };
    const rm = pb.querySelector('[data-drprem]');
    if (rm) rm.onclick = async (e) => { if (!(await sure(L('sureRem')))) return; const r = await send({ kind: pkind, person_id: ref, do: 'archive' }, e.currentTarget); if (!r) return; D.pedit = null; D.data = null; directoryLoad(redraw); redraw(); };
  }
  const ab = one('[data-draedit]'); if (!ab) return;
  const bq = ab.querySelector('[data-drbq]');
  if (bq) bq.oninput = () => { D.bq = bq.value; redraw(); const n = root.querySelector('[data-drbq]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  const brSend = async (body, btn) => { try { const r = await save('ruh_dir_branch_set', { p: body }, btn);
    if (!r || r.ok === false) { toast(L(r && r.msg === 'TAKEN' ? 'brTaken' : r && r.msg === 'IS_HEAD' ? 'brIsHead' : r && r.msg === 'NO_ACCESS' ? 'admin' : 'bad'), true); return false; }
    D.aedit = null; D.geo = null; D.bq = ''; toast(L('brSaved')); D.data = null; directoryLoad(redraw); redraw(); return true; } catch (x) { toast(String(x.message || x), true); return false; } };
  ab.querySelectorAll('[data-drbh]').forEach((b) => b.onclick = async (e) => { const btn = e.currentTarget; if (!(await sure(`${L('brSure')} ${btn.querySelector('b').textContent}?`))) return; brSend({ ref: btn.dataset.drbfor, head: btn.dataset.drbh }, btn); });
  const brm = ab.querySelector('[data-drbrem]'); if (brm) brm.onclick = async (e) => { const btn = e.currentTarget; if (!(await sure(L('brSureRem')))) return; brSend({ ref: btn.dataset.drbrem, do: 'remove' }, btn); };
  const pin = ab.querySelector('[data-drpin]');
  pin.oninput = () => { const v = pin.value.replace(/[^0-9]/g, '').slice(0, 6); if (v !== pin.value) pin.value = v; if (v.length === 6 && (!D.geo || D.geo.pin !== v)) loadPin(v, redraw); };
  ab.querySelector('[data-dracancel]').onclick = () => { D.aedit = null; D.geo = null; redraw(); };
  for (const k of ['area', 'place']) { const sel = ab.querySelector(`[data-dr${k}]`), box = ab.querySelector(`[data-dr${k}n]`); if (sel && box) sel.onchange = () => { box.hidden = sel.value !== '+'; if (!box.hidden) box.focus(); }; }
  const sv = ab.querySelector('[data-drasave]');
  if (sv) sv.onclick = async (e) => {
    const val = (k) => { const sel = ab.querySelector(`[data-dr${k}]`); return sel.value === '+' ? ab.querySelector(`[data-dr${k}n]`).value.trim() : sel.value; };
    const place = val('place'); if (!place) return toast(L('pickPlace'), true);
    try { const r = await save('ruh_dir_addr_save', { p: { kind: D.kind, ref: ab.dataset.draedit, pincode: D.geo.pin, area: val('area'), place } }, e.currentTarget);
      if (!r || r.ok === false) return toast(r && /^NEW_/.test(r.msg || '') ? L('onlyOwner') : r && r.msg === 'BAD_PIN' ? L('noPin') : r && r.msg === 'NO_ACCESS' ? L('admin') : L('pickPlace'), true);
      D.data.addr = { ...(D.data.addr || {}), [D.kind + '|' + ab.dataset.draedit]: r.addr }; D.aedit = null; D.geo = null; toast(L('aSaved')); redraw();
    } catch (x) { toast(String(x.message || x), true); }
  };
}
function loadPin(pin, redraw) {
  const want = D.aedit;
  rpc('ruh_geo_pin', { p_pin: pin }).then((g) => { if (D.aedit !== want) return; D.geo = g && g.ok ? g : { ok: false, pin }; redraw(); const n = document.querySelector('[data-drpin]'); if (n && D.geo.ok === false) n.focus(); })
    .catch(() => { if (D.aedit === want) { D.geo = { ok: false, pin }; redraw(); } });
}
