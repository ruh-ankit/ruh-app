// Master Links → People → Access (Ankit 5 Dec 2026). ONE place for all power:
//   1. Who gets what: people down, apps across, one level in each cell (No access · Viewer · Staff · Admin · Super Admin).
//   2. What each level can do: pick an app (or tap its name in the grid) and tick the powers of Viewer / Staff / Admin.
// Department and position are tags only. Owners of the system (locked) have everything. Only owners open this tab.
import { rpc } from '../../shared/auth.js';
import { softly } from '../../shared/soft.js';
import { pick } from '../../shared/words.js';
import { howTo } from '../../shared/clean.js';
import { skel, empty } from './look.js';
import { save } from '../../shared/save.js';
import { fmtName, fmtDate } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { toast } from '../../shared/ui.js';
import { lang } from '../../shared/words.js';

const W = {
  en: { how: 'Tap a person. Then pick a level for each app.', howPw: 'Pick an app. Tick what each level can do in it.', back: 'Back', log: 'Changes', logNone: 'No changes yet', rates: 'Can see cost rates', ratesHow: 'Given person by person. A level never shows rates.', tag: 'tag only', viewAs: 'View as', every: 'Everything', lvOnly: 'Open and use the app', who: 'People', what: 'Level powers', search: 'Search a person', person: 'Person',
    none: 'No access', owner: 'Owner · everything', choose: 'choose', power: 'Power', all: 'Super Admin always has everything.', noPw: 'This app has no power list yet. The level alone decides.',
    old: 'Old level. Pick Staff or Admin.', app: 'App' },
  hi: { how: 'व्यक्ति पर टैप करें। फिर हर ऐप का लेवल चुनें।', howPw: 'ऐप चुनें। हर लेवल क्या कर सकता है, टिक करें।', back: 'वापस', log: 'बदलाव', logNone: 'अभी कोई बदलाव नहीं', rates: 'लागत रेट देख सकते हैं', ratesHow: 'हर व्यक्ति को अलग से दिया जाता है। लेवल से रेट नहीं दिखते।', tag: 'सिर्फ़ टैग', viewAs: 'इनकी तरह देखें', every: 'सब कुछ', lvOnly: 'ऐप खोलना और चलाना', who: 'लोग', what: 'लेवल की पावर', search: 'व्यक्ति खोजें', person: 'व्यक्ति',
    none: 'ऐक्सेस नहीं', owner: 'मालिक · सब कुछ', choose: 'चुनें', power: 'पावर', all: 'सुपर एडमिन के पास हमेशा सब कुछ है।', noPw: 'इस ऐप की पावर सूची अभी नहीं है। सिर्फ़ लेवल तय करता है।',
    old: 'पुराना लेवल। स्टाफ या एडमिन चुनें।', app: 'ऐप' },
  bn: { how: 'ব্যক্তিতে ট্যাপ করুন। তারপর প্রতিটি অ্যাপের লেভেল বাছুন।', howPw: 'অ্যাপ বাছুন। প্রতিটি লেভেল কী পারে, টিক দিন।', back: 'পিছনে', log: 'বদল', logNone: 'এখনও কোনো বদল নেই', rates: 'খরচের রেট দেখতে পারেন', ratesHow: 'প্রতি জনকে আলাদা করে দেওয়া হয়। লেভেল থেকে রেট দেখা যায় না।', tag: 'শুধু ট্যাগ', viewAs: 'তাঁর মতো দেখুন', every: 'সব কিছু', lvOnly: 'অ্যাপ খোলা ও চালানো', who: 'লোক', what: 'লেভেলের ক্ষমতা', search: 'ব্যক্তি খুঁজুন', person: 'ব্যক্তি',
    none: 'অ্যাক্সেস নেই', owner: 'মালিক · সব কিছু', choose: 'বাছুন', power: 'ক্ষমতা', all: 'সুপার অ্যাডমিনের সবসময় সব আছে।', noPw: 'এই অ্যাপের ক্ষমতার তালিকা এখনও নেই। শুধু লেভেল ঠিক করে।',
    old: 'পুরনো লেভেল। স্টাফ বা অ্যাডমিন বাছুন।', app: 'অ্যাপ' },
};
const L = pick(W);
const A = { d: null, pg: null, app: '', q: '', u: '', part: 'who', va: null };
const LV = ['Viewer', 'Staff', 'Admin', 'Super Admin'], CL = { Viewer: 'vw', Staff: 'st', Admin: 'ad', 'Super Admin': 'sa', 'Department Head': 'old' };
// Ankit 12 Dec 22:46: plain words on the screen — View / Use / Manage. The saved level names do not change.
const LVN = { Viewer: ['View', 'देखना', 'দেখা'], Staff: ['Use', 'काम करना', 'কাজ করা'], Admin: ['Manage', 'सँभालना', 'পরিচালনা'] };
const lvn = (l) => (LVN[l] || [l, l, l])[{ en: 0, hi: 1, bn: 2 }[lang()] || 0];
const CW = { en: { from: 'Copy access from…', go: 'Copy', done: 'apps copied', skip: 'not allowed' }, hi: { from: 'इनसे ऐक्सेस कॉपी करें…', go: 'कॉपी', done: 'ऐप कॉपी हुए', skip: 'अनुमति नहीं' }, bn: { from: 'এঁর থেকে অ্যাক্সেস কপি করুন…', go: 'কপি', done: 'অ্যাপ কপি হয়েছে', skip: 'অনুমতি নেই' } };
const cw = (k) => (CW[lang()] || CW.en)[k];
const PWL = ['Viewer', 'Staff', 'Admin'], PWK = { Viewer: 'Viewer', Staff: 'Staff', Admin: 'General Manager' };   // the grid keeps Admin under its standard name
// Power names in plain words, three languages (Ankit 5 Dec). A power not listed here shows its own name with spaces.
const PN = {
  add: ['Add new entries', 'नई एंट्री जोड़ना', 'নতুন এন্ট্রি যোগ করা'], approve: ['Approve or reject requests', 'रिक्वेस्ट मंज़ूर या नामंज़ूर करना', 'অনুরোধ মঞ্জুর বা বাতিল করা'],
  expense: ['Add expenses', 'खर्च जोड़ना', 'খরচ যোগ করা'], pay: ['Mark payments as paid', 'पेमेंट को "दिया" करना', 'পেমেন্ট "দেওয়া" করা'],
  request_changes: ['Ask for a correction', 'सुधार माँगना', 'সংশোধন চাওয়া'], see_activity: ['See who did what', 'किसने क्या किया, देखना', 'কে কী করেছে দেখা'],
  see_all: ["See everyone's entries", 'सबकी एंट्री देखना', 'সবার এন্ট্রি দেখা'], upload: ['Upload files', 'फ़ाइल अपलोड करना', 'ফাইল আপলোড করা'],
  see_customers: ['See customer reports', 'ग्राहक रिपोर्ट देखना', 'গ্রাহক রিপোর্ট দেখা'], see_designs: ['See design reports', 'डिज़ाइन रिपोर्ट देखना', 'ডিজাইন রিপোর্ট দেখা'],
  see_expenses: ['See expense reports', 'खर्च रिपोर्ट देखना', 'খরচ রিপোর্ট দেখা'], see_home: ['See the main numbers', 'मुख्य आँकड़े देखना', 'মূল সংখ্যা দেখা'],
  see_karigars: ['See karigar reports', 'कारीगर रिपोर्ट देखना', 'কারিগর রিপোর্ট দেখা'], see_uploads: ['See uploaded reports', 'अपलोड की रिपोर्ट देखना', 'আপলোড করা রিপোর্ট দেখা'],
  see_vendors: ['See vendor reports', 'वेंडर रिपोर्ट देखना', 'ভেন্ডর রিপোর্ট দেখা'], upload_reports: ['Upload reports', 'रिपोर्ट अपलोड करना', 'রিপোর্ট আপলোড করা'],
  book_orders: ['Book orders for customers', 'ग्राहक के ऑर्डर बुक करना', 'গ্রাহকের অর্ডার বুক করা'], manage_customers: ['Add and change customers', 'ग्राहक जोड़ना और बदलना', 'গ্রাহক যোগ ও বদল করা'],
  pack_orders: ['Pack and dispatch orders', 'ऑर्डर पैक और डिस्पैच करना', 'অর্ডার প্যাক ও ডিসপ্যাচ করা'], see_ledger: ['See customer ledger', 'ग्राहक का खाता देखना', 'গ্রাহকের খাতা দেখা'],
  see_orders: ['See orders', 'ऑर्डर देखना', 'অর্ডার দেখা'], colours: ['Add colours and codes', 'रंग और कोड जोड़ना', 'রং ও কোড যোগ করা'], designs: ['Add designs', 'डिज़ाइन जोड़ना', 'ডিজাইন যোগ করা'],
  add_parcels: ['Add parcels', 'पार्सल जोड़ना', 'পার্সেল যোগ করা'], edit: ['Change saved entries', 'सेव की हुई एंट्री बदलना', 'সেভ করা এন্ট্রি বদলানো'],
  mark_status: ['Mark parcel status', 'पार्सल की स्थिति लगाना', 'পার্সেলের অবস্থা দেওয়া'], approve_requests: ['Approve or reject requests', 'रिक्वेस्ट मंज़ूर या नामंज़ूर करना', 'অনুরোধ মঞ্জুর বা বাতিল করা'],
  download: ['Download files', 'फ़ाइल डाउनलोड करना', 'ফাইল ডাউনলোড করা'], see_all_photos: ['See all photos', 'सारे फ़ोटो देखना', 'সব ছবি দেখা'],
  see_all_requests: ["See everyone's requests", 'सबकी रिक्वेस्ट देखना', 'সবার অনুরোধ দেখা'], sync_photos: ['Sync photos', 'फ़ोटो सिंक करना', 'ছবি সিঙ্ক করা'],
  upload_fg: ['Upload finished-goods photos', 'तैयार माल के फ़ोटो अपलोड करना', 'তৈরি মালের ছবি আপলোড করা'], upload_production: ['Upload production photos', 'प्रोडक्शन फ़ोटो अपलोड करना', 'প্রোডাকশন ছবি আপলোড করা'],
  add_details: ['Add product details', 'प्रोडक्ट की जानकारी जोड़ना', 'পণ্যের তথ্য যোগ করা'], add_products: ['Add products', 'प्रोडक्ट जोड़ना', 'পণ্য যোগ করা'],
  see_prices: ['See selling prices', 'बिक्री के दाम देखना', 'বিক্রির দাম দেখা'], upload_stock: ['Upload the stock file', 'स्टॉक फ़ाइल अपलोड करना', 'স্টক ফাইল আপলোড করা'], view_stock: ['See stock', 'स्टॉक देखना', 'স্টক দেখা'],
  check: ['Do the quality check', 'क्वालिटी चेक करना', 'কোয়ালিটি চেক করা'], vendors: ['See vendor names', 'वेंडर के नाम देखना', 'ভেন্ডরের নাম দেখা'],
  'ask to cancel items': ['Ask to cancel items', 'आइटम रद्द करने को कहना', 'আইটেম বাতিল করতে বলা'], 'ask to close po': ['Ask to close a PO', 'PO बंद करने को कहना', 'PO বন্ধ করতে বলা'],
  'ask to edit po': ['Ask to edit a PO', 'PO बदलने को कहना', 'PO বদলাতে বলা'], 'create new po': ['Make a new PO', 'नया PO बनाना', 'নতুন PO তৈরি করা'],
  'email po to supplier': ['Email a PO to the supplier', 'सप्लायर को PO ईमेल करना', 'সাপ্লায়ারকে PO ইমেল করা'], 'receive goods': ['Receive goods', 'माल लेना', 'মাল নেওয়া'],
  add_clients: ['Add clients', 'क्लाइंट जोड़ना', 'ক্লায়েন্ট যোগ করা'], assign_clients: ['Give clients to sales people', 'क्लाइंट सेल्स के लोगों को देना', 'ক্লায়েন্ট সেলসের লোককে দেওয়া'],
  listen_recordings: ['Listen to call recordings', 'कॉल रिकॉर्डिंग सुनना', 'কল রেকর্ডিং শোনা'], make_calls: ['Make calls and save notes', 'कॉल करना और नोट सेव करना', 'কল করা ও নোট সেভ করা'],
  see_all_clients: ["See everyone's clients", 'सबके क्लाइंट देखना', 'সবার ক্লায়েন্ট দেখা'], see_team: ["See the team's work", 'टीम का काम देखना', 'টিমের কাজ দেখা'], upload_orders: ['Upload orders', 'ऑर्डर अपलोड करना', 'অর্ডার আপলোড করা'],
};
const HIDE = /^(see_)?(rates?|cost)$|^manage_users$/i;   // cost rates = the person's own switch; people are managed by owners only
const nice = (k) => { const n = PN[String(k || '').trim().toLowerCase()]; if (n) return n[{ en: 0, hi: 1, bn: 2 }[lang()] || 0]; const s = String(k || '').replace(/_/g, ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };

export const ACCESS_CSS = `.ac-wrap{overflow-x:auto;background:var(--card);border-radius:16px;box-shadow:var(--shadow);margin:8px 0 6px}.ac-t{border-collapse:collapse;min-width:100%;font-size:13px}
.ac-t th,.ac-t td{padding:8px 6px;border-bottom:1px solid var(--sand);text-align:center;white-space:nowrap}.ac-t thead th{font-size:12.5px;font-weight:600}
.ac-t .who{position:sticky;left:0;background:var(--card);text-align:left;padding-left:12px;min-width:132px;z-index:1}.ac-t .who b{display:block;font-size:14px}.ac-t .who small{color:var(--muted,var(--mute));font-size:11.5px;white-space:normal}
.ac-ah{background:none;border:0;border-bottom:1px dashed var(--gold);border-radius:0;padding:2px 0;font:inherit;color:var(--maroon);font-weight:600;min-height:0;box-shadow:none}.ac-ah.on{border-bottom:2px solid var(--maroon)}
.ac-s{appearance:none;-webkit-appearance:none;border-radius:99px;padding:7px 12px;font:inherit;font-size:12px;font-weight:600;text-align:center;text-align-last:center;min-width:104px;min-height:34px;border:1px solid transparent;cursor:pointer}
.ac-s.sa{background:var(--maroon);color:var(--on-brand)}.ac-s.ad{background:var(--edge);color:var(--maroon-deep)}.ac-s.st{background:var(--gold-soft);color:var(--maroon)}.ac-s.vw{background:var(--card);color:var(--ink-2);border-color:var(--edge)}.ac-s.no{background:transparent;color:var(--faint);font-weight:400}
.ac-s.old{background:var(--edge);color:var(--gold-ink);border-color:var(--gold-2)}.ac-own{color:var(--maroon);font-weight:600;text-align:left!important;padding-left:14px!important}
.ac-h{font-weight:600;margin:16px 0 4px;display:flex;align-items:center;gap:8px}.ac-n{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--gold);color:var(--on-brand);font-size:13px}
.ac-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ac-bar select,.ac-bar input{flex:1 1 200px;min-width:0}.ac-p td:first-child,.ac-p th:first-child{text-align:left;padding-left:12px;white-space:normal;min-width:150px}
.ac-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 6px}.ac-two button{min-height:52px;border-radius:14px;background:var(--card);color:var(--maroon);font-weight:600;box-shadow:var(--shadow);border:1px solid transparent}.ac-two button.on{background:var(--maroon);color:var(--on-brand)}
.ac-row{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;background:var(--card);border-radius:14px;box-shadow:var(--shadow);padding:12px 14px;margin:8px 0;border:0;color:inherit;min-height:0}
.ac-row span{display:grid;gap:2px;min-width:0}.ac-row b{font-size:15px}.ac-row small{color:var(--mute);font-size:12px}.ac-row em{font-style:normal;font-size:12.5px;color:var(--maroon);white-space:pre-wrap;overflow-wrap:anywhere}.ac-row em.old{color:var(--gold-ink)}.ac-row i{font-style:normal;font-size:22px;color:var(--gold)}
.ac-card{display:grid;gap:0;margin-top:10px}.ac-top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--sand)}.ac-top span{display:grid}.ac-nm{font-size:18px}.ac-top small{color:var(--mute);font-size:12px}
.ac-line{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--tint)}.ac-line span{display:grid;font-weight:500}.ac-line small.old{color:var(--gold-ink);font-weight:400;font-size:12px}.ac-line span{min-width:0}.ac-line .ac-s{flex:0 0 150px;width:150px;max-width:150px;min-width:0}
.ac-va{display:grid;gap:2px;padding:9px 0;border-bottom:1px solid var(--tint)}.ac-va span{color:var(--ink-2);font-size:13px}.ac-card .ac-own{padding:14px 0 4px}
.ac-p thead th{white-space:normal;padding:8px 3px}.ac-p td{padding:8px 3px}
.ac-line small{display:block;color:var(--mute);font-weight:400;font-size:12px}.ac-rt{background:var(--ivory);border-radius:12px;padding:10px 12px;margin:10px 0 4px;border-bottom:0}
.ac-sw{flex:0 0 54px;width:54px;height:32px;min-height:32px;border-radius:99px;background:var(--edge);border:0;padding:3px;box-shadow:none;display:flex}.ac-sw i{width:26px;height:26px;border-radius:50%;background:var(--card);transition:transform .15s}.ac-sw.on{background:var(--maroon)}.ac-sw.on i{transform:translateX(22px)}
.ac-log{background:var(--card);border-radius:14px;box-shadow:var(--shadow);padding:12px 14px;margin-top:14px}.ac-log summary{font-weight:600;color:var(--maroon);cursor:pointer}
.ac-k{width:34px;height:34px;min-height:34px;border-radius:10px;border:1px solid var(--edge);background:var(--card);color:var(--on-brand);padding:0;box-shadow:none}.ac-k.on{background:var(--maroon);border-color:var(--maroon)}.ac-k[disabled]{opacity:.45}`;

// Simple layout (Ankit 5 Dec 10:26): two big choices on top — People | Level powers. People = a list; tap a person = one row per app with one picker.
const sumOf = (p) => p.owner ? L('owner') : (p.rates ? `₹ ${L('rates')}   ` : '') + (Object.entries(p.a || {}).sort().map(([a, l]) => `${a} · ${lvn(l)}`).join('   ') || L('none'));
function listHtml() {
  const d = A.d, k = A.q.trim().toLowerCase(), ppl = d.people.filter((p) => !k || `${p.n} ${p.u} ${p.dep || ''}`.toLowerCase().includes(k));
  return `<div class="ac-bar"><input id="acq" type="search" placeholder="${esc(L('search'))}" value="${esc(A.q)}"></div><div data-aclist>${ppl.map((p) =>
    `<button type="button" class="ac-row keepcase" data-acopen="${esc(p.u)}"><span><b>${esc(fmtName(p.n))}</b><small>${esc([p.dep, p.pos].filter(Boolean).join(' · '))}</small><em${Object.values(p.a || {}).includes('Department Head') ? ' class="old"' : ''}>${esc(sumOf(p))}</em></span><i aria-hidden="true">›</i></button>`).join('') || empty(L('none'))}</div>`;
}
function personHtml(p) {
  const d = A.d;
  return `<button type="button" data-acback>← ${esc(L('back'))}</button><section class="card ac-card"><div class="ac-top"><span><b class="ac-nm">${esc(fmtName(p.n))}</b><small>${esc([p.dep, p.pos].filter(Boolean).join(' · '))} · ${esc(L('tag'))}</small></span>${p.owner ? '' : `<button type="button" data-acview="${esc(p.u)}">${esc(L('viewAs'))}</button>`}</div>
    ${p.owner ? '' : `<div class="ac-line ac-rt"><span>${esc(L('rates'))}<small>${esc(L('ratesHow'))}</small></span><button type="button" class="ac-sw${p.rates ? ' on' : ''}" data-acrates="${esc(p.u)}" role="switch" aria-checked="${!!p.rates}" aria-label="${esc(L('rates'))}"><i></i></button></div>`}
    ${p.owner ? '' : `<div class="ac-line"><select data-accopy class="keepcase" aria-label="${esc(cw('from'))}" style="flex:1;min-width:0"><option value="">${esc(cw('from'))}</option>${d.people.filter((x) => x.u !== p.u && !x.owner).map((x) => `<option value="${esc(x.u)}">${esc(fmtName(x.n))}</option>`).join('')}</select><button type="button" data-accopygo="${esc(p.u)}" style="min-height:44px">${esc(cw('go'))}</button></div>`}
    ${p.owner ? `<div class="ac-own" data-acowner="${esc(p.u)}">${esc(L('owner'))}</div>` : d.apps.map((a) => { const cur = (p.a || {})[a] || 'None', old = cur === 'Department Head';
      return `<div class="ac-line"><span>${esc(a)}${old ? `<small class="old">${esc(L('old'))}</small>` : ''}</span><select class="ac-s keepcase ${cur === 'None' ? 'no' : CL[cur] || 'old'}" data-acu="${esc(p.u)}" data-aca="${esc(a)}" data-was="${esc(cur)}"><option value="None"${cur === 'None' ? ' selected' : ''}>${esc(L('none'))}</option>${
        LV.map((l) => `<option value="${l}"${cur === l ? ' selected' : ''}>${esc(lvn(l))}</option>`).join('')}${LV.includes(cur) || cur === 'None' ? '' : `<option value="${esc(cur)}" selected>${esc(cur)} · ${esc(L('choose'))}</option>`}</select></div>`; }).join('')}</section>
    ${A.va && A.va.u === p.u ? `<section class="card ac-card" data-acva><b>${esc(L('viewAs'))} · ${esc(fmtName(p.n))}</b><div class="ac-va"><b>${esc(L('rates'))}</b><span data-acvarates>${A.va.rates ? '✓' : '✗'}</span></div>${(A.va.apps || []).length ? A.va.apps.map((x) => `<div class="ac-va"><b>${esc(x.app)} · ${esc(lvn(x.level))}</b><span>${x.level === 'Super Admin' ? esc(L('every')) : (x.can || []).filter((k) => !HIDE.test(k)).length ? esc(x.can.filter((k) => !HIDE.test(k)).map(nice).join(' · ')) : esc(L('lvOnly'))}</span></div>`).join('') : empty(L('none'))}</section>` : ''}`;
}
// every change of access: who changed whose level in which app, from what to what (owners only)
function logHtml() {
  return `<details class="ac-log" data-aclog${A.logOpen ? ' open' : ''}><summary>${esc(L('log'))}</summary>${!A.logOpen ? '' : !A.log ? skel() : A.log.length ? A.log.map((x) =>
    `<div class="ac-va"><b>${esc(fmtName(x.u || ''))} · ${esc(x.app === 'rates' ? L('rates') : x.app || '')}</b><span>${esc(x.was || L('none'))} → ${esc(x.now === 'None' ? L('none') : x.now || '')} · ${esc(fmtName(x.by || ''))} · ${esc(fmtDate(String(x.at || '').slice(0, 10)))}</span></div>`).join('') : empty(L('logNone'))}</details>`;
}
function powersHtml() {
  const d = A.d, app = A.app || d.apps[0], rows = ((A.pg || {})[app] || []).filter((r) => !HIDE.test(r.a));
  return `<div class="ac-bar"><select id="acapp" class="keepcase" aria-label="${esc(L('app'))}">${d.apps.map((a) => `<option${a === app ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
    ${!A.pg ? skel() : !rows.length ? empty(L('noPw')) : `<div class="ac-wrap"><table class="ac-t ac-p" data-acpw="${esc(app)}"><thead><tr><th>${esc(L('power'))}</th>${PWL.map((l) => `<th>${esc(lvn(l))}</th>`).join('')}<th>Super Admin</th></tr></thead><tbody>${
      rows.map((r) => `<tr><td>${esc(nice(r.a))}</td>${PWL.map((l) => { const on = !!(r.d || {})[PWK[l]];
        return `<td><button type="button" class="ac-k${on ? ' on' : ''}" data-ack="${esc(r.a)}" data-acl="${l}" aria-pressed="${on}">✓</button></td>`; }).join('')}<td><button type="button" class="ac-k on" disabled>✓</button></td></tr>`).join('')
    }</tbody></table></div><div class="muted" style="font-size:12.5px">${esc(L('all'))}</div>`}`;
}
export function accessView() {
  if (!A.d) return `<style>${ACCESS_CSS}</style>${skel()}`;
  const p = A.u && A.d.people.find((x) => x.u === A.u);
  if (p) return `<style>${ACCESS_CSS}</style>${personHtml(p)}`;
  return `<style>${ACCESS_CSS}</style><div class="ac-two"><button type="button" class="${A.part !== 'pw' ? 'on' : ''}" data-acpart="who">${esc(L('who'))}</button><button type="button" class="${A.part === 'pw' ? 'on' : ''}" data-acpart="pw">${esc(L('what'))}</button></div>
    ${A.part === 'pw' ? howTo(esc(L('howPw'))) + powersHtml() : howTo(esc(L('how'))) + listHtml() + logHtml()}`;
}
export async function loadAccess() { A.d = await rpc('ruh_ml_access'); if (!A.app) A.app = (A.d.apps || [])[0] || ''; return A.d; }
export const accessBusy = () => !!A.u;
export function wireAccess(root, redraw) {
  if (!A.d) { loadAccess().then(redraw).catch(() => { A.d = { apps: [], people: [] }; redraw(); }); return; }
  if (!A.pg && A.part === 'pw') rpc('ruh_ml_powers').then((g) => { A.pg = g || {}; redraw(); }).catch(() => { A.pg = {}; redraw(); });
  const q = root.querySelector('#acq');
  if (q) q.oninput = () => { A.q = q.value; softly('#acq', redraw); const n = root.querySelector('#acq'); if (n && n !== q) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } };
  const lg = root.querySelector('[data-aclog]'); if (lg) lg.ontoggle = () => { if (lg.open === !!A.logOpen) return; A.logOpen = lg.open; if (lg.open) { A.log = null; rpc('ruh_ml_access_log').then((l) => { A.log = l || []; redraw(); }).catch(() => { A.log = []; redraw(); }); } redraw(); };
  root.querySelectorAll('[data-acpart]').forEach((b) => b.onclick = () => { A.part = b.dataset.acpart; redraw(); });
  root.querySelectorAll('[data-acopen]').forEach((b) => b.onclick = () => { A.u = b.dataset.acopen; A.va = null; redraw(); window.scrollTo(0, 0); });
  const bk = root.querySelector('[data-acback]'); if (bk) bk.onclick = () => { A.u = ''; A.va = null; redraw(); };
  const vw = root.querySelector('[data-acview]'); if (vw) vw.onclick = async () => { try { A.va = await rpc('ruh_ml_view_as', { p_u: vw.dataset.acview }); } catch (x) { toast(String(x.message || x), true); } redraw(); const e = root.querySelector('[data-acva]'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'start' }); };
  const rt = root.querySelector('[data-acrates]'); if (rt) rt.onclick = async () => { const u = rt.dataset.acrates, on = !rt.classList.contains('on'), p = A.d.people.find((x) => x.u === u);
    let r = null; try { r = await save('ruh_ml_rates_set', { p_user: u, p_on: on }, rt); } catch (x) { toast(String(x.message || x), true); }
    if (r && r.ok === false) toast(r['msg_' + lang()] || r.msg || 'Error', true); else if (r && p) { p.rates = on; toast('✓'); }
    redraw(); };
  const cg = root.querySelector('[data-accopygo]'); if (cg) { const cs = root.querySelector('[data-accopy]'); ['input', 'change', 'keydown', 'keyup'].forEach((t) => cs.addEventListener(t, (e) => e.stopPropagation()));
    cg.onclick = async () => { const to = A.d.people.find((x) => x.u === cg.dataset.accopygo), from = A.d.people.find((x) => x.u === cs.value); if (!to || !from) return;
      let ok = 0, no = 0;   // one app at a time through the same door as a single change; rates are never copied; the server refuses anything above the limit
      for (const a of A.d.apps) { const want = (from.a || {})[a] || 'None', has = (to.a || {})[a] || 'None'; if (want === has || !LV.includes(want) && want !== 'None') continue;
        let r = null; try { r = await save('ruh_ml_access_set', { p_user: to.u, p_app: a, p_level: want }, cg); } catch { }
        if (r && r.ok !== false) { ok++; to.a = { ...(to.a || {}) }; if (want === 'None') delete to.a[a]; else to.a[a] = want; } else no++; }
      A.va = null; toast(`${ok} ${cw('done')}${no ? ` · ${no} ${cw('skip')}` : ''}`, !ok && !!no); redraw(); }; }
  const ap = root.querySelector('#acapp'); if (ap) ap.onchange = (e) => { e.stopPropagation(); A.app = ap.value; redraw(); };
  root.querySelectorAll('select[data-acu]').forEach((s) => { ['input', 'keydown', 'keyup'].forEach((t) => s.addEventListener(t, (e) => e.stopPropagation()));
    s.onchange = async (e) => { e.stopPropagation(); const u = s.dataset.acu, a = s.dataset.aca, was = s.dataset.was, lv = s.value; if (lv === was) return;
      let r = null; try { r = await save('ruh_ml_access_set', { p_user: u, p_app: a, p_level: lv }, s); } catch (x) { toast(String(x.message || x), true); }
      if (r && r.ok === false) toast(r['msg_' + lang()] || r.msg || 'Error', true); else if (r) toast('✓');
      const p = A.d.people.find((x) => x.u === u);
      if (r && r.ok !== false && p) { p.a = { ...(p.a || {}) }; if (lv === 'None') delete p.a[a]; else p.a[a] = lv; A.va = null; }
      redraw(); }; });
  root.querySelectorAll('[data-ack]').forEach((b) => b.onclick = async () => { const app = A.app || A.d.apps[0], on = !b.classList.contains('on'), row = ((A.pg || {})[app] || []).find((x) => x.a === b.dataset.ack);
    let r = null; try { r = await save('ruh_ml_level_power_save', { p_app: app, p_power: b.dataset.ack, p_level: b.dataset.acl, p_on: on }, b); } catch (x) { toast(String(x.message || x), true); }
    if (r && r.ok === false) toast(r['msg_' + lang()] || r.msg || 'Error', true);
    if (r && r.ok !== false && row) row.d = { ...(row.d || {}), [PWK[b.dataset.acl]]: r.can !== undefined ? !!r.can : on };
    redraw(); });
}
export const accessReset = () => { A.d = null; A.pg = null; };
