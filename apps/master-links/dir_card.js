// Ruh Central — Directory CARD renderer (PO-SMART, 20 Dec 2026). The approved premium card (artifact JnAq69...).
// Pure render from a card object as ruh_dir_card() returns. Three visibility tiers decided by the data the door sends
// (deal present = manager/accountant tier; owner:true + incentive present = owner tier). No writes here.
import { pick } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtName } from '../../shared/format.js';
import { personFields } from '../../shared/person_card.js';

const W = {
  en: { serves: 'Who serves this customer', deal: 'Deal & terms', comm: 'Commission — agent & arath', inc: 'Staff incentive',
    everyone: 'Everyone', mgr: 'Manager & Accountant', owner: 'Owner only', cardNo: 'Card no.', custCode: 'Customer code',
    agent: 'Agent', arath: 'Arath', transport: 'Transport', ruhsales: 'Ruh salesman', custStaff: 'Customer staff',
    staff: 'staff', none: 'none linked', people: 'People', discount: 'Discount', creditDays: 'Credit days', creditLimit: 'Credit limit',
    noLimit: 'no limit', max: 'max', route: 'Route', bill: 'Billed in', cash: 'Cash', credit: 'Credit', yearEnd: 'Year-end credit note',
    scheme: 'Scheme', base: 'on sales − returns, no GST, no freight', ruleQ: 'rule?', back: '‹ Back', add: '+ Add',
    addAgent: '+ Agent', addAStaff: '+ Agent staff', addArath: '+ Arath', addRStaff: '+ Arath staff', addTransport: '+ Transport', addTStaff: '+ Transport staff', addRuh: '+ Ruh salesman', addCStaff: '+ Customer staff', edit: 'Edit', rm: 'Remove', sureRm: 'Remove this tagging?', saved: 'Saved', pickOne: 'Pick one', whose: 'This person belongs to', served: 'Customers served', standard: 'standard', stdRates: 'Standard rates (most clients)',
    cstaff: 'Customer staff', astaff: 'Agent staff', rstaff: 'Arath staff', tstaff: 'Transport staff', addCust: 'Add customer', addPerson: 'Add person',
    addStaffFirst: 'Add the staff first, then set the %.', needCard: 'No card yet — make one to add people and deal.', makeCard: 'Create customer card', worksFor: 'Works for', reassign: 'Reassign to', isDefault: 'Default', makeDefault: 'Make default', branches: 'Branches', headOffice: 'Head office', branchLbl: 'Branch',
    autolink: 'Add a staff and its firm links by itself.' },
  hi: { serves: 'इस ग्राहक को कौन संभालता है', deal: 'डील और शर्तें', comm: 'कमीशन — एजेंट और आढ़त', inc: 'स्टाफ इंसेंटिव',
    everyone: 'सब कोई', mgr: 'मैनेजर और अकाउंटेंट', owner: 'सिर्फ़ मालिक', cardNo: 'कार्ड नं.', custCode: 'ग्राहक कोड',
    agent: 'एजेंट', arath: 'आढ़त', transport: 'ट्रांसपोर्ट', ruhsales: 'रूह सेल्समैन', custStaff: 'ग्राहक स्टाफ',
    staff: 'स्टाफ', none: 'कोई नहीं', people: 'लोग', discount: 'छूट', creditDays: 'उधार के दिन', creditLimit: 'उधार सीमा',
    noLimit: 'कोई सीमा नहीं', max: 'अधिकतम', route: 'रूट', bill: 'बिल किसके नाम', cash: 'कैश', credit: 'उधार', yearEnd: 'साल के अंत का क्रेडिट नोट',
    scheme: 'स्कीम', base: 'बिक्री − रिटर्न पर, बिना GST, बिना फ्रेट', ruleQ: 'नियम?', back: '‹ वापस', add: '+ जोड़ें',
    addAgent: '+ एजेंट', addAStaff: '+ एजेंट स्टाफ', addArath: '+ आढ़त', addRStaff: '+ आढ़त स्टाफ', addTransport: '+ ट्रांसपोर्ट', addTStaff: '+ ट्रांसपोर्ट स्टाफ', addRuh: '+ रूह सेल्समैन', addCStaff: '+ ग्राहक स्टाफ', edit: 'बदलें', rm: 'हटाएँ', sureRm: 'यह टैगिंग हटाएँ?', saved: 'सेव हुआ', pickOne: 'एक चुनें', whose: 'यह व्यक्ति किसका है', served: 'इसके ग्राहक', standard: 'स्टैंडर्ड', stdRates: 'स्टैंडर्ड रेट (ज़्यादातर ग्राहक)',
    cstaff: 'ग्राहक स्टाफ', astaff: 'एजेंट स्टाफ', rstaff: 'आढ़त स्टाफ', tstaff: 'ट्रांसपोर्ट स्टाफ', addCust: 'ग्राहक जोड़ें', addPerson: 'व्यक्ति जोड़ें',
    addStaffFirst: 'पहले स्टाफ जोड़ें, फिर % सेट करें।', needCard: 'कार्ड अभी नहीं — लोग और डील के लिए बनाएँ।', makeCard: 'ग्राहक कार्ड बनाएँ', worksFor: 'किसके यहाँ', reassign: 'किसे दें', isDefault: 'डिफ़ॉल्ट', makeDefault: 'डिफ़ॉल्ट करें', branches: 'ब्रांच', headOffice: 'मुख्य दुकान', branchLbl: 'ब्रांच',
    autolink: 'स्टाफ जोड़ें, उसकी फर्म अपने आप जुड़ जाती है।' },
  bn: { serves: 'এই গ্রাহককে কে সামলায়', deal: 'ডিল ও শর্ত', comm: 'কমিশন — এজেন্ট ও আড়ত', inc: 'স্টাফ ইনসেন্টিভ',
    everyone: 'সবাই', mgr: 'ম্যানেজার ও অ্যাকাউন্ট্যান্ট', owner: 'শুধু মালিক', cardNo: 'কার্ড নং', custCode: 'গ্রাহক কোড',
    agent: 'এজেন্ট', arath: 'আড়ত', transport: 'ট্রান্সপোর্ট', ruhsales: 'রুহ সেলসম্যান', custStaff: 'গ্রাহক স্টাফ',
    staff: 'স্টাফ', none: 'কেউ নেই', people: 'লোক', discount: 'ছাড়', creditDays: 'বাকির দিন', creditLimit: 'বাকির সীমা',
    noLimit: 'সীমা নেই', max: 'সর্বোচ্চ', route: 'রুট', bill: 'বিল কার নামে', cash: 'ক্যাশ', credit: 'বাকি', yearEnd: 'বছরশেষের ক্রেডিট নোট',
    scheme: 'স্কিম', base: 'বিক্রি − রিটার্ন-এ, GST ছাড়া, ফ্রেট ছাড়া', ruleQ: 'নিয়ম?', back: '‹ পিছনে', add: '+ যোগ',
    addAgent: '+ এজেন্ট', addAStaff: '+ এজেন্ট স্টাফ', addArath: '+ আড়ত', addRStaff: '+ আড়ত স্টাফ', addTransport: '+ ট্রান্সপোর্ট', addTStaff: '+ ট্রান্সপোর্ট স্টাফ', addRuh: '+ রুহ সেলসম্যান', addCStaff: '+ গ্রাহক স্টাফ', edit: 'বদলান', rm: 'সরান', sureRm: 'এই ট্যাগিং সরাবেন?', saved: 'সেভ হয়েছে', pickOne: 'একটি বেছে নিন', whose: 'এই লোক কার', served: 'এর গ্রাহকরা', standard: 'স্ট্যান্ডার্ড', stdRates: 'স্ট্যান্ডার্ড রেট (বেশির ভাগ গ্রাহক)',
    cstaff: 'গ্রাহক স্টাফ', astaff: 'এজেন্ট স্টাফ', rstaff: 'আড়ত স্টাফ', tstaff: 'ট্রান্সপোর্ট স্টাফ', addCust: 'গ্রাহক যোগ', addPerson: 'লোক যোগ',
    addStaffFirst: 'আগে স্টাফ যোগ করুন, তারপর % সেট করুন।', needCard: 'কার্ড নেই — লোক ও ডিলের জন্য বানান।', makeCard: 'গ্রাহক কার্ড বানান', worksFor: 'কোথায় কাজ করে', reassign: 'কাকে দিন', isDefault: 'ডিফল্ট', makeDefault: 'ডিফল্ট করুন', branches: 'ব্রাঞ্চ', headOffice: 'মূল দোকান', branchLbl: 'ব্রাঞ্চ',
    autolink: 'একজন স্টাফ যোগ করুন, তার ফার্ম নিজে থেকেই যুক্ত হয়।' },
};
const L = pick(W);
const mono = (s) => esc(String(s || '?').trim().slice(0, 1).toUpperCase());
const pc = (v) => (v == null || v === '' ? '—' : (typeof v === 'number' ? v : esc(v)) + '%');

export const DIR_CARD_CSS = `<style>
.drc{--mr:var(--maroon-deep);--gd:var(--gold);--gs:var(--edge-soft);--ln:var(--edge-soft);--mu:var(--mute);--grn:#1B6E45;--amb:var(--amber);--sf:'Fraunces',Georgia,serif}
.drc{background:linear-gradient(180deg,var(--card),var(--ivory));border:1px solid var(--ln);border-radius:18px;overflow:hidden;margin-top:8px}
.drc-bk{background:none;border:0;color:var(--mr);font-weight:600;min-height:40px;padding:4px 2px;font-size:13.5px;cursor:pointer}
.drc-hero{position:relative;padding:16px 18px;background:radial-gradient(130% 150% at 94% -40%,rgba(216,184,119,.28),transparent 52%),linear-gradient(145deg,var(--card),var(--edge-soft));border-bottom:1px solid var(--ln)}
.drc-k{font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--gd);font-weight:600}
.drc-nm{font-family:var(--sf);font-size:22px;font-weight:500;color:var(--mr);line-height:1.05;margin-top:3px}
.drc-meta{font-size:12px;color:var(--mu);margin-top:5px}
.drc-codes{position:absolute;right:16px;top:14px;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
.drc-cc{text-align:right;background:rgba(255,253,248,.9);border:1px solid var(--gs);border-radius:8px;padding:3px 9px;line-height:1.05}
.drc-cc small{font-size:7.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mu);display:block}
.drc-cc b{font-family:var(--sf);font-size:12px;color:var(--mr)}
.drc-sec{position:relative;padding:13px 18px 14px 24px;border-top:1px solid var(--gold-soft)}
.drc-sec::before{content:'';position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:0 3px 3px 0}
.drc-sec.all::before{background:var(--grn)}.drc-sec.mgr::before{background:var(--amb)}.drc-sec.own::before{background:var(--mr)}
.drc-sh{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.drc-sh h3{font-family:var(--sf);font-size:15px;font-weight:500;color:var(--mr)}
.drc-tier{margin-left:auto;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--mu);font-weight:600;display:inline-flex;align-items:center;gap:5px}
.drc-tdot{width:8px;height:8px;border-radius:50%}.drc-tier.all .drc-tdot{background:var(--grn)}.drc-tier.mgr .drc-tdot{background:var(--amb)}.drc-tier.own .drc-tdot{background:var(--mr)}
.drc-gw{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:9px;align-items:start}
.drc-gt{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:9px}
.drc-gp{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:9px}
.drc-bl{border:1px solid var(--ln);border-radius:13px;background:var(--card);padding:3px 12px 8px}
.drc-bl.empty{display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px;border-style:dashed;padding:14px}
.drc-sub{margin:1px 0 1px 17px;padding-left:14px;border-left:1.5px solid var(--gs)}
.drc-rw{display:flex;align-items:center;gap:11px;padding:8px 0;border-top:1px solid var(--gold-soft)}.drc-rw:first-child{border-top:0}
.drc-sub .drc-rw{padding:6px 0}
.drc-av{width:34px;height:34px;border-radius:10px;background:linear-gradient(150deg,var(--maroon),var(--ink));color:var(--edge);display:flex;align-items:center;justify-content:center;font-family:var(--sf);font-size:14px;flex:none}
.drc-av.sm{width:27px;height:27px;border-radius:8px;font-size:11px;background:linear-gradient(150deg,var(--gold-tint),var(--edge-soft));color:var(--mr)}
.drc-av.na{background:var(--gold-soft);color:var(--faint)}
.drc-m{flex:1;min-width:0}.drc-n{font-size:13.5px}.drc-n b{font-weight:500}.drc-p{font-size:10.5px;color:var(--mu)}
.drc-code{font-family:var(--sf);font-size:9.5px;color:var(--mr);background:var(--gs);border-radius:5px;padding:1px 6px;margin-left:5px}
.drc-type{font-size:8.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--gd);font-weight:600;margin-left:auto}
.drc-tile{border:1px solid var(--ln);border-radius:12px;background:var(--card);padding:11px 13px}
.drc-tl{font-size:10px;letter-spacing:.03em;color:var(--mu);text-transform:uppercase}
.drc-tv{font-family:var(--sf);font-size:21px;color:var(--mr);font-weight:500;margin-top:3px;line-height:1}
.drc-tm{font-size:9.5px;color:var(--mu);background:var(--gold-soft);border-radius:5px;padding:1px 7px;margin-top:6px;display:inline-block}
.drc-pt{border:1px solid var(--ln);border-radius:12px;background:var(--card);padding:9px 12px;display:flex;align-items:center;gap:10px}
.drc-pt .drc-pp{font-family:var(--sf);font-size:18px;color:var(--mr);font-weight:500;margin-left:auto}
.drc-pt .drc-pp small{font-family:inherit;font-size:9px;color:var(--mu);display:block;text-align:right}
.drc-add{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}
.drc-ab{font-size:11.5px;color:var(--mr);font-weight:500;background:rgba(255,253,248,.7);border:1px dashed var(--gd);border-radius:999px;padding:6px 12px;cursor:pointer}
.drc-auto{font-size:11px;color:var(--grn);background:var(--info-soft);border:1px solid var(--sand);border-radius:9px;padding:8px 11px;margin-top:9px}
.drc-note{font-size:11px;color:var(--mu);margin-top:8px}
.drc-x{flex:none;width:30px;height:30px;border:1px solid var(--ln);border-radius:8px;background:var(--card);color:var(--mu);font-size:13px;cursor:pointer;line-height:1}
.drc-ed{margin-left:auto;font-size:11px;color:var(--mr);font-weight:600;background:rgba(255,253,248,.7);border:1px solid var(--gs);border-radius:999px;padding:5px 12px;min-height:32px;cursor:pointer}
.drc-sh .drc-ed + .drc-tier{margin-left:10px}
.drc-edit{border:1px solid var(--gs);border-radius:13px;background:var(--card);padding:12px 13px;display:grid;gap:10px}
.drc-et{font-size:12px;color:var(--gd);font-weight:600;letter-spacing:.02em}
.drc-nl{display:grid;gap:4px;font-size:11px;color:var(--mu)}
.drc-edit input,.drc-sel{width:100%;min-height:46px;font-size:16px;border:1px solid var(--ln);border-radius:10px;padding:8px 11px;background:var(--card);font-family:inherit}
.drc-eb{display:flex;gap:9px}.drc-eb button{flex:1;min-height:46px;border-radius:10px;border:1px solid var(--ln);background:var(--card);font:inherit;cursor:pointer}
.drc-eb .btn-main{background:var(--mr);color:var(--on-brand);border-color:var(--mr);font-weight:600}
.drc-defb{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:#1B6E45;background:var(--info-soft);border:1px solid var(--sand);border-radius:999px;padding:2px 8px;font-weight:600;flex:none}
</style>`;

// serve_kind -> the directory list that holds its firms / its staff (keys of ruh_dir_data)
const FIRM_LIST = { agent: 'agent', arath: 'arath', transport: 'transport', ruhsales: 'staff' };
const STAFF_LIST = { agent: 'astaff', arath: 'rstaff', transport: 'tstaff' };
const INC_LIST = { cstaff: 'cstaff', astaff: 'astaff', rstaff: 'rstaff', tstaff: 'tstaff', ruhstaff: 'staff' };
const rmx = (sk, person) => `<button type="button" class="drc-x" data-dcrm="${esc(sk)}" data-dcrmp="${esc(person || '')}" title="${esc(L('rm'))}" aria-label="${esc(L('rm'))}">✕</button>`;
const rsgx = (sk, target, person) => `<button type="button" class="drc-x" data-dcrsg="${esc(sk)}" data-dcrsgt="${esc(target || '')}" data-dcrsgp="${esc(person || '')}" title="${esc(L('reassign'))}" aria-label="${esc(L('reassign'))}">↷</button>`;

// serve[] rows from the door -> grouped blocks (firm + its staff nested); ed = editing allowed (card_staff)
function serveBlocks(serve, ed) {
  const firms = {}; // key kind|target
  for (const s of serve) {
    const key = s.kind + '|' + (s.target || '');
    (firms[key] = firms[key] || { kind: s.kind, target: s.target, staff: [], is_default: false });
    if (s.person) firms[key].staff.push(s.person);
    else if (s['default']) firms[key].is_default = true;
  }
  const names = Object.values(firms);
  if (!names.length) return `<div class="drc-bl empty">${esc(L('none'))}</div>`;
  return names.map((f) => `<div class="drc-bl">
    <div class="drc-rw"><span class="drc-av">${mono(f.target)}</span><div class="drc-m"><div class="drc-n"><b>${esc(fmtName(f.target || '—'))}</b></div></div><span class="drc-type">${esc(L(f.kind) || f.kind)}</span>${ed && STAFF_LIST[f.kind] ? (f.is_default ? `<span class="drc-defb">${esc(L('isDefault'))}</span>` : `<button type="button" class="drc-x" data-dcdef="${esc(f.kind)}" data-dcdeft="${esc(f.target || '')}" title="${esc(L('makeDefault'))}" aria-label="${esc(L('makeDefault'))}">★</button>`) : ''}${ed ? rmx(f.kind, '') : ''}</div>
    ${f.staff.length ? `<div class="drc-sub">${f.staff.map((p) => `<div class="drc-rw"><span class="drc-av sm">${mono(p)}</span><div class="drc-m"><div class="drc-n">${esc(fmtName(p))}</div></div><span class="drc-type">${esc(L('staff'))}</span>${ed && STAFF_LIST[f.kind] ? rsgx(f.kind, f.target, p) : ''}${ed ? rmx(f.kind, p) : ''}</div>`).join('')}</div>` : ''}
  </div>`).join('');
}

// the add-tagging chips: [serve_kind, isStaff, word]
const CHIPS = [['agent', 0, 'addAgent'], ['agent', 1, 'addAStaff'], ['arath', 0, 'addArath'], ['arath', 1, 'addRStaff'], ['transport', 0, 'addTransport'], ['transport', 1, 'addTStaff'], ['ruhsales', 0, 'addRuh']];
const numL = (key, val) => `<label class="drc-nl">${esc(L(key))}<input data-dcf="${esc(key)}" inputmode="decimal" autocomplete="off" value="${val == null || val === '' ? '' : esc(val)}"></label>`;
const optRows = (rows, staff) => (rows || []).slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
  .map((r) => `<option value="${esc(r.name)}"${staff && r.firm ? ` data-firm="${esc(r.firm)}"` : ''}>${esc(fmtName(r.name))}${staff && r.firm ? ' — ' + esc(fmtName(r.firm)) : ''}</option>`).join('');

// the inline edit panel, by edit type; lists = ruh_dir_data, c = the card
function cardEditForm(e, lists, c, std) {
  if (!e) return '';
  const d = (c && c.deal) || {}, s = std || {};
  const frame = (title, body) => `<div class="drc-edit" data-dcform><div class="drc-et">${esc(title)}</div>${body}<div class="drc-eb"><button type="button" data-dcf-cancel>${esc(L('back'))}</button><button type="button" class="btn-main" data-dcf-save>${esc(L('save'))}</button></div></div>`;
  if (e.t === 'serve') {
    const list = (lists || {})[e.staff ? STAFF_LIST[e.sk] : FIRM_LIST[e.sk]] || [];
    return frame(L(e.sk) + (e.staff ? ' · ' + L('staff') : ''), `<select data-dcf-pick class="drc-sel"><option value="">${esc(L('pickOne'))}</option>${optRows(list, e.staff)}</select>`);
  }
  if (e.t === 'cserve') {
    const list = ((lists || {}).customer || []).slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    return frame(L('addCust'), `<select data-dcf-cust class="drc-sel"><option value="">${esc(L('pickOne'))}</option>${list.map((r) => `<option value="${esc(r.ref)}">${esc(fmtName(r.name))}${r.sub ? ' — ' + esc(fmtName(r.sub)) : ''}</option>`).join('')}</select>`);
  }
  if (e.t === 'cperson') return frame(L('addPerson'), personFields({}, []));
  if (e.t === 'reassign') {
    const stl = STAFF_LIST[e.sk], list = ((lists || {})[stl] || []).filter((rr) => !e.firm || rr.firm === e.firm);
    return frame(L('reassign') + (e.firm ? ' — ' + fmtName(e.firm) : ''), `<select data-dcf-pick class="drc-sel"><option value="">${esc(L('pickOne'))}</option>${optRows(list, false)}</select>`);
  }
  if (e.t === 'deal') return frame(L('deal'), numL('discount', d.discount_pct == null ? s.discount : d.discount_pct) + numL('creditDays', d.credit_days) + numL('creditLimit', d.credit_limit) + numL('comm', d.agent_comm_pct == null ? s.comm : d.agent_comm_pct) + numL('yearEnd', d.year_end_pct));
  if (e.t === 'rate') return frame(fmtName(e.ref || '') + ' · ' + L(e.kind), numL('comm', e.val == null ? s.comm : e.val));
  if (e.t === 'std') return frame(L('stdRates'), numL('discount', s.discount) + numL('comm', s.comm));
  if (e.t === 'inc') {
    if (e.ref) return frame(fmtName(e.ref) + ' · ' + L(e.kind), numL('inc', e.val));
    const ck = (c && c.kind) || 'customer';
    if (ck === 'ruhstaff') return frame(fmtName((c && c.name) || '') + ' · ' + L('ruhsales'), numL('inc', ''));
    const own = (c && c.people) || [];
    if (!own.length) return `<div class="drc-edit" data-dcform><div class="drc-et">${esc(L('inc'))}</div><div class="drc-note">${esc(L('addStaffFirst'))}</div><div class="drc-eb"><button type="button" data-dcf-cancel>${esc(L('back'))}</button></div></div>`;
    return frame(L('inc'), `<label class="drc-nl">${esc(L('pickOne'))}<select data-dcf-pick class="drc-sel"><option value="">${esc(L('pickOne'))}</option>${own.slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))).map((pp) => `<option value="${esc(pp.name)}">${esc(fmtName(pp.name))}${pp.role ? ' — ' + esc(pp.role) : ''}</option>`).join('')}</select></label>${numL('inc', '')}`);
  }
  return '';
}

export function dirCardHtml(c, o = {}) {
  if (!c || c.ok === false) return `<div class="drc"><div class="drc-sec all"><div class="drc-bl empty">${esc(L('none'))}</div></div></div>`;
  const d = c.deal || {}, own = c.owner === true, e = o.edit || null, lists = o.lists || {}, std = o.std || {};
  const tier = (t) => `<span class="drc-tier ${t}"><span class="drc-tdot"></span>${esc(L(t === 'all' ? 'everyone' : t === 'mgr' ? 'mgr' : 'owner'))}</span>`;
  const editBtn = (type, extra) => `<button type="button" class="drc-ed" data-dced="${esc(type)}"${extra || ''}>${esc(L('edit'))}</button>`;
  // a rate tile: the card's own value, else the standard shown tagged "standard", else —
  const effTile = (label, own_val, std_val, hint) => { const useStd = own_val == null && std_val != null;
    return `<div class="drc-tile"><div class="drc-tl">${esc(label)}</div><div class="drc-tv">${pc(own_val == null ? std_val : own_val)}</div><span class="drc-tm">${useStd ? esc(L('standard')) : esc(hint)}</span></div>`; };
  // form shows in place of the section bodies when open
  const form = e ? cardEditForm(e, lists, c, std) : '';
  // staff-person card (astaff / rstaff / tstaff / cstaff): who they work for + the customers they serve
  if (['astaff', 'rstaff', 'tstaff', 'cstaff'].includes(c.kind)) {
    const firm = c.firm || {}, served = c.served || [];
    return `<div class="drc">
      <div class="drc-hero">
        <div class="drc-codes"><span class="drc-cc"><small>${esc(L('cardNo'))}</small><b class="keepcase">${esc(c.card_no || '—')}</b></span></div>
        <div class="drc-k">${esc(L(c.kind) || c.kind)}</div>
        <div class="drc-nm">${esc(fmtName(c.name || '—'))}</div>
        <div class="drc-meta">${[c.role ? esc(c.role) : '', c.phone ? esc(c.phone) : ''].filter(Boolean).join(' · ')}</div>
      </div>
      <div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('worksFor'))}</h3>${tier('all')}</div>
        <div class="drc-gw"><div class="drc-bl"><div class="drc-rw"><span class="drc-av">${mono(firm.name)}</span><div class="drc-m"><div class="drc-n"><b>${esc(fmtName(firm.name || '—'))}</b>${firm.code ? `<span class="drc-code keepcase">${esc(firm.code)}</span>` : ''}</div><div class="drc-p">${esc(L(firm.kind) || firm.kind || '')}</div></div></div></div></div></div>
      ${c.kind === 'cstaff' ? '' : `<div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('served'))}</h3>${tier('all')}</div>
        ${served.length ? `<div class="drc-gw">${served.map((s) => `<div class="drc-bl"><div class="drc-rw"><span class="drc-av">${mono(s.name)}</span><div class="drc-m"><div class="drc-n"><b>${esc(fmtName(s.name))}</b></div><div class="drc-p">${esc(s.card)}</div></div></div></div>`).join('')}</div>` : `<div class="drc-bl empty">${esc(L('none'))}</div>`}</div>`}
    </div>`;
  }
  // agent / arath / transport / Ruh-staff card: customers served + staff + (agent/arath) commission + owner incentive
  if (c.kind && c.kind !== 'customer') {
    const served = c.served || [], staff = c.people || [], rate = c.rate, isComm = c.kind === 'agent' || c.kind === 'arath', incRows = c.incentive || [];
    const servedSec = `<div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('served'))}</h3>${tier('all')}</div>
      ${e && e.t === 'cserve' ? form : `${served.length ? `<div class="drc-gw">${served.map((s) => `<div class="drc-bl"><div class="drc-rw"><span class="drc-av">${mono(s.name)}</span><div class="drc-m"><div class="drc-n"><b>${esc(fmtName(s.name))}</b></div><div class="drc-p">${esc(s.card)}</div></div><button type="button" class="drc-x" data-dccrm="${esc(s.card)}" title="${esc(L('rm'))}" aria-label="${esc(L('rm'))}">✕</button></div></div>`).join('')}</div>` : `<div class="drc-bl empty">${esc(L('none'))}</div>`}
      <div class="drc-add"><button type="button" class="drc-ab" data-dccadd>+ ${esc(L('addCust'))}</button></div>`}</div>`;
    const staffSec = c.kind === 'ruhstaff' ? '' : `<div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('people'))}</h3>${tier('all')}</div>
      ${e && e.t === 'cperson' ? form : `${staff.length ? staff.map((p) => `<div class="drc-rw"><span class="drc-av sm">${mono(p.name)}</span><div class="drc-m"><div class="drc-n">${esc(fmtName(p.name))}${p.role ? `<span class="drc-code">${esc(p.role)}</span>` : ''}</div><div class="drc-p">${esc(p.phone || '')}</div></div>${p.id ? `<button type="button" class="drc-x" data-dcsrm="${esc(p.id)}" title="${esc(L('rm'))}" aria-label="${esc(L('rm'))}">✕</button>` : ''}</div>`).join('') : `<div class="drc-bl empty">${esc(L('none'))}</div>`}
      <div class="drc-add"><button type="button" class="drc-ab" data-dcpadd>+ ${esc(L('addPerson'))}</button></div>`}</div>`;
    const commSec = !isComm ? '' : `<div class="drc-sec mgr"><div class="drc-sh"><h3>${esc(L('comm'))}</h3>${own ? editBtn('rate') : ''}${tier('mgr')}</div>
      ${e && e.t === 'rate' ? form : `<div class="drc-gt">${effTile(L(c.kind), rate, std.comm, '')}</div><div class="drc-note">${esc(L('base'))}</div>`}</div>`;
    const ownSecP = !own ? '' : `<div class="drc-sec own"><div class="drc-sh"><h3>${esc(L('inc'))}</h3>${e && e.t === 'inc' && !e.ref ? '' : editBtn('inc')}${tier('own')}</div>
      ${e && e.t === 'inc' ? form : `<div class="drc-gp">${incRows.length ? incRows.map((i) => `<div class="drc-pt" data-dcincrow data-k="${esc(i.kind)}" data-r="${esc(i.ref)}" data-v="${esc(i.pct == null ? '' : i.pct)}"><span class="drc-av sm">${mono(i.ref)}</span><div class="drc-m"><div class="drc-n">${esc(fmtName(i.ref))}</div><div class="drc-p">${esc(L(i.kind === 'ruhstaff' ? 'ruhsales' : i.kind) || i.kind)}</div></div><span class="drc-pp">${pc(i.pct)}</span></div>`).join('') : `<div class="drc-bl empty">${esc(L('none'))}</div>`}</div><div class="drc-note">${esc(L('base'))}</div>`}</div>`;
    return `<div class="drc">
      <div class="drc-hero">
        <div class="drc-codes"><span class="drc-cc"><small>${esc(L('cardNo'))}</small><b class="keepcase">${esc(c.card_no || '—')}</b></span></div>
        <div class="drc-k">${esc(L(c.kind === 'ruhstaff' ? 'ruhsales' : c.kind) || c.kind)}</div>
        <div class="drc-nm">${esc(fmtName(c.name || '—'))}</div>
      </div>
      ${servedSec}${staffSec}${commSec}${ownSecP}
    </div>`;
  }
  const serve = `<div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('serves'))}</h3>${tier('all')}</div>
    ${e && (e.t === 'serve' || e.t === 'reassign') ? form : `<div class="drc-gw">${serveBlocks(c.serve || [], true)}</div>
    <div class="drc-add">${CHIPS.map(([sk, st, w]) => `<button type="button" class="drc-ab" data-dcadd="${sk}" data-dcstaff="${st}">${esc(L(w))}</button>`).join('')}</div>
    <div class="drc-auto">${esc(L('autolink'))}</div>`}</div>`;
  const dealSec = `<div class="drc-sec mgr"><div class="drc-sh"><h3>${esc(L('deal'))}</h3>${editBtn('deal')}${tier('mgr')}</div>
    ${e && e.t === 'deal' ? form : `<div class="drc-gt">
      ${effTile(L('discount'), d.discount_pct, std.discount, L('max') + ' 5%')}
      <div class="drc-tile"><div class="drc-tl">${esc(L('creditDays'))}</div><div class="drc-tv">${d.credit_days == null ? '—' : esc(d.credit_days)}</div><span class="drc-tm">${esc(L('max'))} 60</span></div>
      <div class="drc-tile"><div class="drc-tl">${esc(L('creditLimit'))}</div><div class="drc-tv">${d.credit_limit == null ? '—' : esc(d.credit_limit)}</div><span class="drc-tm">${d.credit_limit == null ? esc(L('noLimit')) : esc(L('credit'))}</span></div>
    </div>`}</div>`;
  const arath = (c.serve || []).find((s) => s.kind === 'arath' && !s.person);
  const commSec = `<div class="drc-sec mgr"><div class="drc-sh"><h3>${esc(L('comm'))}</h3>${tier('mgr')}</div>
    <div class="drc-gp">
      <div class="drc-pt"><span class="drc-av sm">${mono(c.account || 'A')}</span><div class="drc-m"><div class="drc-n">${esc(fmtName(c.account || L('agent')))}</div><div class="drc-p">${esc(L('agent'))}${d.agent_comm_pct == null && std.comm != null ? ' · ' + esc(L('standard')) : ''}</div></div><span class="drc-pp">${pc(d.agent_comm_pct == null ? std.comm : d.agent_comm_pct)}</span></div>
      <div class="drc-pt"><span class="drc-av sm${arath ? '' : ' na'}">${arath ? mono(arath.target) : '—'}</span><div class="drc-m"><div class="drc-n">${arath ? esc(fmtName(arath.target)) : esc(L('arath'))}</div><div class="drc-p">${arath ? esc(L('arath')) : esc(L('none'))}</div></div><span class="drc-pp">—</span></div>
    </div><div class="drc-note">${esc(L('base'))}</div></div>`;
  const incRows = (c.incentive || []);
  const ownSec = !own ? '' : `<div class="drc-sec own"><div class="drc-sh"><h3>${esc(L('inc'))}</h3>${e && e.t === 'inc' && !e.ref ? '' : editBtn('inc')}${tier('own')}</div>
    ${e && e.t === 'inc' ? form : `<div class="drc-gp">${incRows.length ? incRows.map((i) => `<div class="drc-pt" data-dcincrow data-k="${esc(i.kind)}" data-r="${esc(i.ref)}" data-v="${esc(i.pct == null ? '' : i.pct)}"><span class="drc-av sm">${mono(i.ref)}</span><div class="drc-m"><div class="drc-n">${esc(fmtName(i.ref))}</div><div class="drc-p">${esc(L(i.kind === 'ruhstaff' ? 'ruhsales' : i.kind) || i.kind)}</div></div><span class="drc-pp">${pc(i.pct)}</span></div>`).join('')
      : `<div class="drc-bl empty">${esc(L('none'))}</div>`}</div><div class="drc-note">${esc(L('base'))}</div>`}</div>`;
  const br = c.branch, brOthers = (br && br.others) || [];
  const brSec = !(br && (!br.is_ho || brOthers.length)) ? '' : `<div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('branches'))}</h3>${tier('all')}</div>
    ${brOthers.length ? `<div class="drc-gw">${brOthers.map((o) => `<div class="drc-bl"><div class="drc-rw"><span class="drc-av">${mono(o.name)}</span><div class="drc-m"><div class="drc-n"><b>${esc(fmtName(o.name))}</b></div><div class="drc-p">${o.is_ho ? esc(L('headOffice')) : esc(L('branchLbl'))}</div></div></div></div>`).join('')}</div>` : `<div class="drc-bl empty">${esc(L('none'))}</div>`}</div>`;
  const ppl = (c.people || []);
  const pplSec = `<div class="drc-sec all"><div class="drc-sh"><h3>${esc(L('people'))}</h3>${tier('all')}</div>
    ${e && e.t === 'cperson' ? form : `${ppl.length ? ppl.map((p) => `<div class="drc-rw"><span class="drc-av sm">${mono(p.name)}</span><div class="drc-m"><div class="drc-n">${esc(fmtName(p.name))}${p.role ? `<span class="drc-code">${esc(p.role)}</span>` : ''}</div><div class="drc-p">${esc(p.phone || '')}</div></div>${p.id ? `<button type="button" class="drc-x" data-dcsrm="${esc(p.id)}" title="${esc(L('rm'))}" aria-label="${esc(L('rm'))}">✕</button>` : ''}</div>`).join('')
      : `<div class="drc-bl empty">${esc(L('none'))}</div>`}
    ${c.no_card ? '' : `<div class="drc-add"><button type="button" class="drc-ab" data-dcpadd>+ ${esc(L('addPerson'))}</button></div>`}`}</div>`;
  // owner-only: set the standard discount & commission that fill in for every client without its own value
  const stdSec = !own ? '' : `<div class="drc-sec own"><div class="drc-sh"><h3>${esc(L('stdRates'))}</h3>${e && e.t === 'std' ? '' : editBtn('std')}${tier('own')}</div>
    ${e && e.t === 'std' ? form : `<div class="drc-gt">
      <div class="drc-tile"><div class="drc-tl">${esc(L('discount'))}</div><div class="drc-tv">${pc(std.discount)}</div></div>
      <div class="drc-tile"><div class="drc-tl">${esc(L('comm'))}</div><div class="drc-tv">${pc(std.comm)}</div></div>
    </div>`}</div>`;
  return `<div class="drc">
    <div class="drc-hero">
      <div class="drc-codes"><span class="drc-cc"><small>${esc(L('cardNo'))}</small><b>${esc(c.card_no || '—')}</b></span>${c.code ? `<span class="drc-cc"><small>${esc(L('custCode'))}</small><b class="keepcase">${esc(c.code)}</b></span>` : ''}</div>
      <div class="drc-k">${esc(L(c.kind) || 'Customer')}</div>
      <div class="drc-nm">${esc(fmtName(c.name || '—'))}</div>
      <div class="drc-meta">${[c.grade ? 'Grade ' + esc(c.grade) : '', c.route ? esc(L('route')) + ': ' + esc(c.route) : '', c.salesman ? esc(L('ruhsales')) + ': ' + esc(fmtName(c.salesman)) : ''].filter(Boolean).join(' · ')}</div>
    </div>
    ${c.no_card ? `<div class="drc-sec all"><div class="drc-note" style="margin-bottom:9px">${esc(L('needCard'))}</div><div class="drc-add"><button type="button" class="drc-ab" data-dcmake>+ ${esc(L('makeCard'))}</button></div></div>` : ''}
    ${serve}${pplSec}${brSec}${dealSec}${commSec}${ownSec}${stdSec}
  </div>`;
}
