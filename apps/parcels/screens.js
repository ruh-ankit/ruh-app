// Parcels — parity with the Google app (docs/PARITY.md §7). Saves go to dispatch.test_* unless real saves are on for Parcels.
import { softly, softSet } from '../../shared/soft.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml, icon } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtName, fmtTime, plural } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { pickPhoto, cropPhoto, lightbox, thumbAndHash } from '../../shared/photo.js';
import { esc, LS, daysBetween } from '../../shared/core.js';
import { putFile, dataUrlBlob, signedUrl, safeName } from '../../shared/storage.js';

const W = {
  en: { title: 'Parcels', Send: 'To send', Receive: 'To receive', reqs: 'My requests', appr: 'Approvals', cour: 'Couriers', arch: 'Archive', add: 'Add parcel',
    way: 'On the way', late: 'Late', done: 'Done', bad: 'Returned / Lost', all: 'All', wayS: 'On way', badS: 'Lost',
    look: 'To check', orderS: 'Order', pin: 'Pin', unpin: 'Unpin', search: 'Search', slip: 'Slip photo', camera: 'Camera', gallery: 'Gallery',
    courier: 'Courier', more: 'More', addc: 'Add courier', no: 'Tracking no.', party: 'Party', Customer: 'Customer', Supplier: 'Supplier', Other: 'Other',
    city: 'City', ref: 'Bill / PO no.', po: 'Open PO', order: 'Order', none: 'None', boxes: 'Boxes', box: 'box', bxs: 'boxes', date: 'Date', today: 'Today', yday: 'Yesterday', note: 'Note',
    save: 'Save', back: 'Back', track: 'Track', copy: 'Copy no.', rnote: 'Note', needWhy: 'Type the reason', copied: 'Number copied', exp: 'Expected', days: 'days', details: 'Details', fix: 'Report mistake', edit: 'Edit',
    reopen: 'On the way again', archive: 'Archive', restore: 'Restore', why: 'Why?', 'Wrong address': 'Wrong address', Refused: 'Refused', 'Not collected': 'Not collected',
    'Courier lost it': 'Courier lost it', Damaged: 'Damaged', 'On the way': 'On the way', Delivered: 'Delivered', Received: 'Received', Returned: 'Returned', Lost: 'Lost',
    same: 'Already saved – save again?', read: 'Read from the slip', noread: 'Type the number', empty: 'Nothing here', test: 'TEST', what: 'What is wrong?',
    value: 'Right value', approve: 'Approve', reject: 'Reject', withdraw: 'Withdraw', Pending: 'Pending', Approved: 'Approved', Rejected: 'Rejected', Withdrawn: 'Withdrawn',
    hist: 'History', packed: 'Ready to send', name: 'Name', link: 'Tracking link', kw: 'Words on slip', pat: 'Number pattern', on: 'On', off: 'Off', use: 'Use',
    Party: 'Party', Courier: 'Courier', TrackingNo: 'Tracking no.', Ref: 'Bill / PO no.', Boxes: 'Boxes', SentDate: 'Date', Status: 'Status', Archive: 'Archive',
    by: 'By', status: 'Status', type: 'Type', newest: 'Newest', oldest: 'Oldest', most: 'Most days first', az: 'A–Z', pinned: 'Pinned', checks: 'Checks',
    run: 'Run check now', act: 'Activity', c_late: 'Late parcels', c_same: 'Same tracking no. twice', c_noslip: 'On the way, no slip photo',
    c_waiting: 'Correction waiting over 7 days', already: 'Already added', filter: 'Filter', sortBy: 'Sort',
    h1: 'Photo the slip. Check courier and number. Pick the party. Save.', h2: 'In the link, {n} is the tracking number.' },
  hi: { title: 'पार्सल', Send: 'भेजना', Receive: 'आना है', reqs: 'मेरे अनुरोध', appr: 'मंज़ूरी', cour: 'कूरियर', arch: 'आर्काइव', add: 'पार्सल जोड़ें',
    way: 'रास्ते में', late: 'देर', done: 'हो गया', bad: 'वापस / खोया', all: 'सभी', wayS: 'रास्ते में', badS: 'खोया',
    look: 'देखना है', orderS: 'ऑर्डर', pin: 'पिन करें', unpin: 'पिन हटाएँ', search: 'खोजें', slip: 'स्लिप फोटो', camera: 'कैमरा', gallery: 'गैलरी',
    courier: 'कूरियर', more: 'और', addc: 'कूरियर जोड़ें', no: 'ट्रैकिंग नं.', party: 'पार्टी', Customer: 'ग्राहक', Supplier: 'सप्लायर', Other: 'और कोई',
    city: 'शहर', ref: 'बिल / PO नं.', po: 'खुला PO', order: 'ऑर्डर', none: 'कोई नहीं', boxes: 'डिब्बे', box: 'डिब्बा', bxs: 'डिब्बे', date: 'तारीख', today: 'आज', yday: 'कल', note: 'नोट',
    save: 'सेव', back: 'वापस', track: 'ट्रैक', copy: 'नंबर कॉपी', rnote: 'नोट', needWhy: 'कारण लिखें', copied: 'नंबर कॉपी हुआ', exp: 'अनुमानित', days: 'दिन', details: 'पूरा देखें', fix: 'गलती बताएँ', edit: 'बदलें',
    reopen: 'फिर रास्ते में', archive: 'आर्काइव', restore: 'वापस लाएँ', why: 'क्यों?', 'Wrong address': 'गलत पता', Refused: 'लेने से मना', 'Not collected': 'किसी ने नहीं लिया',
    'Courier lost it': 'कूरियर ने खोया', Damaged: 'टूटा-फूटा', 'On the way': 'रास्ते में', Delivered: 'पहुँच गया', Received: 'मिल गया', Returned: 'वापस आया', Lost: 'खो गया',
    same: 'पहले से सेव है – फिर सेव करें?', read: 'स्लिप से पढ़ा', noread: 'नंबर लिखें', empty: 'कुछ नहीं', test: 'TEST', what: 'क्या गलत है?',
    value: 'सही जानकारी', approve: 'मंज़ूर', reject: 'नामंज़ूर', withdraw: 'वापस लें', Pending: 'बाकी', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर', Withdrawn: 'वापस लिया',
    hist: 'इतिहास', packed: 'भेजने को तैयार', name: 'नाम', link: 'ट्रैकिंग लिंक', kw: 'स्लिप के शब्द', pat: 'नंबर पैटर्न', on: 'चालू', off: 'बंद', use: 'यही लें',
    Party: 'पार्टी', Courier: 'कूरियर', TrackingNo: 'ट्रैकिंग नं.', Ref: 'बिल / PO नं.', Boxes: 'डिब्बे', SentDate: 'तारीख', Status: 'स्थिति', Archive: 'आर्काइव',
    by: 'किसने', status: 'स्थिति', type: 'प्रकार', newest: 'सबसे नया', oldest: 'सबसे पुराना', most: 'ज़्यादा दिन पहले', az: 'A–Z', pinned: 'पिन किए', checks: 'जाँच',
    run: 'अभी जाँचें', act: 'गतिविधि', c_late: 'देर वाले पार्सल', c_same: 'एक ट्रैकिंग नंबर दो बार', c_noslip: 'रास्ते में, स्लिप फोटो नहीं',
    c_waiting: 'सुधार 7 दिन से बाकी', already: 'पहले से जोड़ा है', filter: 'फ़िल्टर', sortBy: 'क्रम',
    h1: 'स्लिप की फोटो लें। कूरियर और नंबर देखें। पार्टी चुनें। सेव करें।', h2: 'लिंक में {n} की जगह ट्रैकिंग नंबर आता है।' },
  bn: { title: 'পার্সেল', Send: 'পাঠাতে হবে', Receive: 'আসবে', reqs: 'আমার অনুরোধ', appr: 'অনুমোদন', cour: 'কুরিয়ার', arch: 'আর্কাইভ', add: 'পার্সেল যোগ',
    way: 'পথে', late: 'দেরি', done: 'শেষ', bad: 'ফেরত / হারানো', all: 'সব', wayS: 'পথে', badS: 'হারানো',
    look: 'দেখতে হবে', orderS: 'অর্ডার', pin: 'পিন করুন', unpin: 'পিন সরান', search: 'খুঁজুন', slip: 'স্লিপের ছবি', camera: 'ক্যামেরা', gallery: 'গ্যালারি',
    courier: 'কুরিয়ার', more: 'আরও', addc: 'কুরিয়ার যোগ', no: 'ট্র্যাকিং নং', party: 'পার্টি', Customer: 'গ্রাহক', Supplier: 'সাপ্লায়ার', Other: 'অন্য',
    city: 'শহর', ref: 'বিল / PO নং', po: 'খোলা PO', order: 'অর্ডার', none: 'কিছু না', boxes: 'বাক্স', box: 'বাক্স', bxs: 'বাক্স', date: 'তারিখ', today: 'আজ', yday: 'গতকাল', note: 'নোট',
    save: 'সেভ', back: 'ফিরে যান', track: 'ট্র্যাক', copy: 'নম্বর কপি', rnote: 'নোট', needWhy: 'কারণ লিখুন', copied: 'নম্বর কপি হয়েছে', exp: 'আনুমানিক', days: 'দিন', details: 'বিস্তারিত', fix: 'ভুল জানান', edit: 'বদলান',
    reopen: 'আবার পথে', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন', why: 'কেন?', 'Wrong address': 'ভুল ঠিকানা', Refused: 'নিতে অস্বীকার', 'Not collected': 'কেউ নেয়নি',
    'Courier lost it': 'কুরিয়ার হারিয়েছে', Damaged: 'ক্ষতিগ্রস্ত', 'On the way': 'পথে', Delivered: 'পৌঁছেছে', Received: 'পেয়েছি', Returned: 'ফেরত', Lost: 'হারিয়েছে',
    same: 'আগেই সেভ আছে – আবার সেভ?', read: 'স্লিপ থেকে পড়া', noread: 'নম্বর লিখুন', empty: 'কিছু নেই', test: 'TEST', what: 'কী ভুল?',
    value: 'সঠিক তথ্য', approve: 'অনুমোদন', reject: 'বাতিল', withdraw: 'ফিরিয়ে নিন', Pending: 'বাকি', Approved: 'অনুমোদিত', Rejected: 'বাতিল', Withdrawn: 'ফেরানো',
    hist: 'ইতিহাস', packed: 'পাঠানোর জন্য তৈরি', name: 'নাম', link: 'ট্র্যাকিং লিংক', kw: 'স্লিপের শব্দ', pat: 'নম্বর প্যাটার্ন', on: 'চালু', off: 'বন্ধ', use: 'এটাই নিন',
    Party: 'পার্টি', Courier: 'কুরিয়ার', TrackingNo: 'ট্র্যাকিং নং', Ref: 'বিল / PO নং', Boxes: 'বাক্স', SentDate: 'তারিখ', Status: 'অবস্থা', Archive: 'আর্কাইভ',
    by: 'কে', status: 'অবস্থা', type: 'ধরন', newest: 'সবচেয়ে নতুন', oldest: 'সবচেয়ে পুরনো', most: 'বেশি দিন আগে', az: 'A–Z', pinned: 'পিন করা', checks: 'চেক',
    run: 'এখনই চেক', act: 'কার্যকলাপ', c_late: 'দেরির পার্সেল', c_same: 'একই ট্র্যাকিং নম্বর দুবার', c_noslip: 'পথে, স্লিপের ছবি নেই',
    c_waiting: 'সংশোধন ৭ দিনের বেশি বাকি', already: 'আগেই যোগ করা', filter: 'ফিল্টার', sortBy: 'সাজান',
    h1: 'স্লিপের ছবি তুলুন। কুরিয়ার ও নম্বর দেখুন। পার্টি বাছুন। সেভ করুন।', h2: 'লিংকে {n}-এর জায়গায় ট্র্যাকিং নম্বর বসে।' },
};
const L = pick(W);
// Look (Ruh Look Spec 1 Dec 2026, L6; same pieces as the Tasks app): screen only. Page head = title + the one main button (top-right on PC, sticky bottom on phone),
// one compact row of choices, list = name + one grey line + one chip, light skeleton while loading, empty = one short line.
const LOOK = `main.lk{max-width:1100px!important;padding:16px!important}
.lk-h{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}.lk-h>div{min-width:0}
.lk-h h2{font-size:20px;font-weight:600;overflow-wrap:anywhere}.lk-h small{display:block;color:var(--mute);font-size:13px}
.lk-h .btn-main{flex:none;min-height:40px;padding:0 20px}
.lk-seg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 28px 2px 2px}.lk-seg::-webkit-scrollbar{display:none}
.lk-seg .chip{flex:none;min-height:34px;background:var(--card);box-shadow:inset 0 0 0 1px var(--sand)}.lk-seg .chip.on{background:var(--maroon);color:var(--on-brand);box-shadow:none}
.lk-sec{font-size:13px;font-weight:600;color:var(--mute);margin:6px 2px 0}
.lk-empty{text-align:center;padding:28px 16px;color:var(--mute)}
.lk-sk{height:62px;border-radius:var(--r);background:linear-gradient(90deg,var(--card) 0,var(--ivory) 50%,var(--card) 100%);background-size:200% 100%;animation:lk-sk 1.2s linear infinite;box-shadow:var(--shadow)}
@keyframes lk-sk{from{background-position:200% 0}to{background-position:-200% 0}}
.lk-ic{width:36px;height:36px;border-radius:12px;background:var(--maroon-soft);color:var(--maroon);display:grid;place-items:center;flex:none}.lk-ic .ic{color:var(--maroon)!important}
.lk-ic.s{width:28px;height:28px;border-radius:9px}.lk-ic.red{background:var(--red-soft);color:var(--red)}.lk-ic.green{background:var(--green-soft);color:var(--green)}.lk-ic.red .ic{color:var(--red)!important}.lk-ic.green .ic{color:var(--green)!important}
.lk-hd{display:flex;align-items:center;gap:10px}
.lk-back{justify-self:start;min-height:36px;padding:0 8px;color:var(--mute)}
.lk-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);min-width:0}.lk-row:last-child{border-bottom:0}
.lk-row>span:not(.lk-ic){flex:1;min-width:0;overflow-wrap:anywhere}.lk-row small{color:var(--mute);font-size:13px}.lk-row .ic{color:var(--gold);flex:none}
button.lk-row{width:100%;border-radius:0;text-align:left;color:var(--ink);font-weight:400;min-height:44px;padding:10px 0}
.lk .lc-1>b,.lk .lc-1>.lc-t{flex:1;min-width:0;overflow-wrap:anywhere}.lk .lc-2 .ic{vertical-align:-2px}
.lk-foot{display:flex;justify-content:flex-end;gap:8px;padding-top:4px}.lk-foot>button:not(.btn-main){flex:none}
.lk .card{display:grid;gap:10px}.lk .card>h3{font-size:16px}
button.lk-q{background:var(--card);color:var(--maroon);box-shadow:inset 0 0 0 1px var(--sand);min-height:34px;padding:0 14px;white-space:nowrap}
.lk-tools{display:flex;gap:8px;align-items:center}.lk-tools input{flex:1;min-width:0}.lk-tools .rmenu>div{min-width:220px;padding:10px}
.lk-flt{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;background:var(--card);box-shadow:inset 0 0 0 1px var(--sand);color:var(--ink);font-weight:500}
.lk-kv{display:grid;grid-template-columns:minmax(90px,auto) 1fr;gap:8px 16px}.lk-kv span{color:var(--mute)}.lk-kv b{font-weight:500;overflow-wrap:anywhere}
.lc[data-pc] .lc-1>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 0}.lk-l2{display:flex;align-items:center;gap:8px;min-width:0}.lk-l2>.lc-2{flex:1;min-width:0}.lk-l2>button{flex:none}
.lk-thumb{width:40px;height:50px;object-fit:cover;border-radius:8px;flex:none;cursor:zoom-in;box-shadow:0 0 0 1px var(--line)}
.lk-wrap{display:flex;flex-wrap:wrap;gap:6px}.lk-wrap .chip{min-height:38px}
.lk-alert{display:inline-flex;align-items:center;gap:6px;color:var(--amber)!important;background:var(--gold-tint)!important}
@media (max-width:899px){.lk-h .btn-main{position:fixed;left:16px;right:16px;bottom:calc(70px + env(safe-area-inset-bottom));z-index:5;min-height:48px;font-size:15px}
body:has(.lk-h .btn-main) main.lk{padding-bottom:calc(190px + env(safe-area-inset-bottom))!important}body:has(.lk-h .btn-main) .rp-btn.rp-float{bottom:calc(128px + env(safe-area-inset-bottom))}
.lk-foot{position:sticky;bottom:calc(68px + env(safe-area-inset-bottom));background:var(--card);padding:8px 0;z-index:3}.lk-foot .btn-main{flex:1;min-height:48px}}`;
const lookOn = () => { if (typeof document === 'undefined' || document.getElementById('lk-parcels')) return;
  const s = document.createElement('style'); s.id = 'lk-parcels'; s.textContent = LOOK; document.head.appendChild(s); };
/** page head: title (+ one grey line) left, the one main button right */
const tile = (ic, tone = '', s = 18) => `<span class="lk-ic${tone ? ' ' + tone : ''}${s < 18 ? ' s' : ''}">${icon(ic, s)}</span>`;
/** card heading with a small tinted icon */
const hd = (ic, txt) => `<h3 class="lk-hd">${tile(ic, '', 16)}${esc(txt)}</h3>`;
const head = (title, sub, btn) => `<div class="lk-h"><div><h2>${esc(title)}</h2>${sub ? `<small>${sub}</small>` : ''}</div>${btn || ''}</div>`;
const empty = (txt) => `<div class="card lk-empty">${esc(txt)}</div>`;
const skel = () => '<div class="lk-sk"></div><div class="lk-sk"></div><div class="lk-sk"></div>';
const TOP = ['DTDC', 'Delhivery', 'India Post', 'Blue Dart', 'Transport (lorry)', 'By hand'];
const WHY = { Returned: ['Wrong address', 'Refused', 'Not collected', 'Other'], Lost: ['Courier lost it', 'Damaged', 'Other'] };
const FIX = ['Party', 'Courier', 'TrackingNo', 'Ref', 'Boxes', 'SentDate', 'Status', 'Archive', 'Other'];

/** courier and tracking no. from the words on the slip (courier Keywords, then its number pattern, else an AWB / Docket label) */
export function readSlip(text, couriers) {
  const t = String(text || '').toUpperCase();
  const c = couriers.find((x) => x.k && String(x.k).split('|').some((k) => k && t.includes(k.trim())));
  let no = '';
  if (c && c.p) { try { const m = t.replace(/\s+/g, ' ').match(new RegExp('\\b(' + c.p + ')\\b')); if (m) no = m[1]; } catch { } }
  if (!no) { const m = t.match(/(?:AWB|DOCKET|CONSIGNMENT|TRACKING)\s*(?:NO\.?|NUMBER|#)?\s*[:\-]?\s*([A-Z0-9]{6,20})/); if (m) no = m[1]; }
  return { courier: c ? c.c : '', no };
}
/** tracking no. from the slip's barcodes (most courier slips have one): the code that fits a courier's number pattern wins
 *  (and names the courier, like the Google app), else the longest 8–22 letter / number code that is not a phone number */
export function readCodes(codes, couriers, courier) {
  const bad = (v) => /^[6-9]\d{9}$/.test(v) || /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(v) || /^(19|20)\d{6}$/.test(v);   // phone, GSTIN, date
  const vals = (codes || []).map((v) => String(v || '').toUpperCase().replace(/[^A-Z0-9-]/g, '')).filter((v) => v.length >= 6 && v.length <= 30 && !bad(v));
  const fits = (c, v) => { try { return c.p && new RegExp('^(' + c.p + ')$').test(v); } catch { return false; } };
  const mine = couriers.find((c) => c.c === courier);
  for (const v of vals) { if (mine && fits(mine, v)) return { courier: mine.c, no: v }; }
  for (const v of vals) { const c = couriers.find((x) => fits(x, v)); if (c) return { courier: c.c, no: v }; }
  const v = vals.filter((x) => /\d{5,}/.test(x)).sort((a, b) => b.length - a.length)[0];
  return { courier: courier || '', no: v || '' };
}
const trackUrl = (c, p) => (c && c.t && p.no ? c.t.replace('{n}', encodeURIComponent(p.no)).replace('{c}', encodeURIComponent(p.courier || '')) : '');
const squash = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
/** copy a tracking number; a phone that refuses the clipboard just skips it */
const copy = (t) => { try { Promise.resolve(navigator.clipboard.writeText(t)).then(() => toast(L('copied')), () => { }); } catch { } };
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export function openParcels(root, goHome, me) {
  lookOn();
  const S = { x: null, sort: LS.get('ruh.parcels.sort') || 'new', pins: LS.json('ruh.parcels.pins.' + ((me && me.username) || '')) || [], d: LS.json('ruh.parcels'), tab: 'Send', st: 'way', q: '', f: null, v: null, m: null, fx: null, e: null, ce: null, nc: null, adm: null, aq: '' };
  const D = () => S.d || { me: {}, parcels: [], couriers: [], parties: [], pos_by: {}, orders: [], reqs: [] };
  const P = (id) => D().parcels.find((p) => p.id === id);
  const C = (n) => D().couriers.find((x) => x.c === n);
  const open = (p) => p.status === 'On the way';
  const late = (p) => open(p) && p.exp && p.exp < D().today;
  const age = (p) => Math.max(0, daysBetween(p.sent, open(p) ? D().today : p.done || D().today));
  const doneWord = (p) => (p.dir === 'Receive' ? 'Received' : 'Delivered');
  const canAct = (p) => (p.test || !!D().me.live) && D().me.can_add;   // real parcels change only when real saves are on (C1's switch)
  const sa = () => !!D().me.sa;
  const admin = () => ['Super Admin', 'Admin', 'General Manager', 'Owner'].includes(D().me.level);
  const pinned = (p) => S.pins.includes(p.id);
  const pend = () => D().reqs.filter((r) => r.st === 'Pending').length;
  const formOpen = () => !!(S.f || S.v || S.m || S.fx || S.e || S.ce || S.nc);
  const chip = (txt, on, attr) => `<button class="chip${on ? ' on' : ''}" style="flex:0 0 auto;white-space:nowrap" ${attr}>${txt}</button>`;
  const strip = (inner) => `<div class="lk-seg scroll-x">${inner}</div>`;   // one row of pills that scrolls
  const cour = (n) => `<span class="keepcase">${esc(n || '')}</span>`;
  const ordNo = (id) => (id ? '#' + String(id).slice(-4).toUpperCase() : '');
  const back = () => `<button class="lk-back" data-a="back">‹ ${esc(L('back'))}</button>`;
  const field = (lab, inner) => `<label>${esc(lab)}${inner}</label>`;

  // ---------- list ----------
  const listHtml = () => {
    const k = S.q.trim().toLowerCase(), all = D().parcels.filter((p) => p.dir === S.tab);
    const cnt = { way: all.filter(open).length, late: all.filter(late).length, bad: all.filter((p) => p.status === 'Returned' || p.status === 'Lost').length };
    const list = all.filter((p) => (S.st === 'all' || (S.st === 'pin' ? pinned(p) : S.st === 'way' ? open(p) : S.st === 'late' ? late(p) : S.st === 'bad' ? !open(p) && p.status !== doneWord(p) : p.status === doneWord(p)))
      && (!k || `${p.party} ${p.city || ''} ${p.no || ''} ${p.courier || ''} ${p.ref || ''} ${p.notes || ''}`.toLowerCase().includes(k)))
      .sort((a, b) => (pinned(b) - pinned(a)) || (late(b) - late(a)) || (S.sort === 'old' ? String(a.sent || '').localeCompare(String(b.sent || ''))
        : S.sort === 'days' ? (open(b) - open(a)) || age(b) - age(a) : S.sort === 'az' ? String(a.party).localeCompare(String(b.party)) : String(b.sent || '').localeCompare(String(a.sent || ''))));
    const orders = S.tab === 'Send' && D().me.can_add ? D().orders : [];
    // head (title + Add parcel) · search + Filter (sort) · one row of status pills · ready orders · list
    return `${head(L(S.tab), cnt.late ? `<span class="bad">${fmtNum(cnt.late)} ${esc(L('late'))}</span>` : `${fmtNum(cnt.way)} ${esc(L('way'))}`, D().me.can_add ? `<button class="btn-main" data-a="new">${esc(L('add'))}</button>` : '')}
      <div class="lk-tools"><input id="pq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
        ${menu('psort', [{ html: `<label class="label" style="display:grid;gap:4px;width:100%">${esc(L('sortBy'))}<select id="ps" aria-label="${esc(L('sortBy'))}">${[['new', 'newest'], ['old', 'oldest'], ['days', 'most'], ['az', 'az']].map(([v, w]) => `<option value="${v}"${S.sort === v ? ' selected' : ''}>${esc(L(w))}</option>`).join('')}</select></label>` }],
          `<span class="lk-flt">${icon('list', 16)} ${esc(L('filter'))}</span>`)}</div>
      ${strip(`${chip(`${esc(L('wayS'))} ${cnt.way || ''}`, S.st === 'way', 'data-st="way"')}
        ${cnt.late ? chip(`${esc(L('late'))} ${cnt.late}`, S.st === 'late', 'data-st="late"') : ''}${chip(esc(L('done')), S.st === 'done', 'data-st="done"')}
        ${cnt.bad ? chip(`${esc(L('badS'))} ${cnt.bad}`, S.st === 'bad', 'data-st="bad"') : ''}${chip(esc(L('all')), S.st === 'all', 'data-st="all"')}
        ${all.some(pinned) ? chip('★ ' + esc(L('pinned')), S.st === 'pin', 'data-st="pin"') : ''}
        ${S.x && S.x.checks.length ? `<button class="chip lk-alert" data-a="checks">${icon('alert', 14)} ${esc(L('look'))} ${S.x.checks.reduce((a, c) => a + Number(c.n || 0), 0)}</button>` : ''}`)}
      ${orders.length ? `<section class="card">${hd('box', `${L('packed')} · ${fmtNum(orders.length)}`)}${strip(orders.slice(0, 12).map((o) => chip(`+ ${esc(fmtName(o.shop || ''))}${o.city ? ' · ' + esc(fmtName(o.city)) : ''}`, false,
        `data-a="new" data-order="${esc(o.id)}"`)).join(''))}</section>` : ''}
      ${list.map(card).join('') || empty(L('empty'))}
      ${howTo(esc(L('h1')))}`;
  };
  const card = (p) => { const url = trackUrl(C(p.courier), p), on = open(p) && canAct(p);
    const items = [url && on ? { label: L('track'), attr: `data-a="track" data-id="${esc(p.id)}"` } : null, !url && p.no ? { label: L('copy'), attr: `data-a="copyno" data-id="${esc(p.id)}"` } : null,
      { label: L('details'), attr: `data-a="view" data-id="${esc(p.id)}"` },
      { label: (pinned(p) ? '☆ ' + L('unpin') : '★ ' + L('pin')), attr: `data-a="pin" data-id="${esc(p.id)}"` },
      ...(on ? [...(p.dir === 'Send' ? ['Returned'] : []), 'Lost'].map((s) => ({ label: L(s), attr: `data-a="markwhy" data-id="${esc(p.id)}" data-s="${s}"` })) : []),
      ...(p.test || D().me.live ? adminItems(p) : [])];
    // slip photo (or a tinted icon) + name + one grey line + one chip; the quick action stays one tap, the rest is in ⋯
    // row 1: slip / tile + party (one line) + chip + ⋯ · row 2: grey line + the one-tap action, so the name never wraps
    const sub = dots(`${cour(p.courier)} ${esc(p.no || '')}`, open(p) ? `${fmtNum(age(p))} ${esc(L('days'))}` : p.done ? esc(fmtDate(p.done)) : '');
    return listCard({ attr: ' data-pc',
      title: `${p.thumb ? `<img class="lk-thumb" src="${esc(p.thumb)}" alt="" data-a="slip" data-id="${esc(p.id)}">` : tile(p.dir === 'Receive' ? 'receive' : 'give', late(p) ? 'red' : !open(p) && p.status === doneWord(p) ? 'green' : '')}<b data-a="view" data-id="${esc(p.id)}" style="cursor:pointer">${pinned(p) ? '★ ' : ''}${esc(fmtName(p.party))}</b>`,
      status: late(p) || !open(p) ? statusChip(late(p) ? L('late') : L(p.status) || p.status, late(p) ? 'red' : p.status === doneWord(p) ? 'green' : 'amber') : '',
      menu: menu('p' + p.id, items),
      extra: `<div class="lk-l2"><span class="lc-2">${sub}</span>${on ? `<button class="lk-q" data-a="mark" data-id="${esc(p.id)}" data-s="${doneWord(p)}">${icon('check', 16)} ${esc(L(doneWord(p)))}</button>`
        : url ? `<button class="lk-q" data-a="track" data-id="${esc(p.id)}">${esc(L('track'))}</button>` : ''}</div>` }); };
  const adminItems = (p) => D().me.can_add ? (sa() ? [{ label: L('edit'), attr: `data-a="edit" data-id="${esc(p.id)}"` },
    !open(p) ? { label: L('reopen'), attr: `data-a="reopen" data-id="${esc(p.id)}"` } : null, { label: L('archive'), attr: `data-a="archive" data-id="${esc(p.id)}"`, bad: 1 }]
    : [{ label: L('fix'), attr: `data-a="fix" data-id="${esc(p.id)}"` }]) : [];

  // ---------- one parcel ----------
  const viewHtml = () => { const p = P(S.v); if (!p) return back();
    const kv = (k, v) => (v ? `<span>${esc(k)}</span><b>${v}</b>` : '');
    const log = Array.isArray(p.log) ? p.log.slice().reverse().map((x) => `<div class="lk-row"><span>${esc(x.t)}<br><small>${esc(dots(`${fmtDate(x.at)} ${fmtTime(x.at)}`, x.by || ''))}</small></span></div>`).join('')
      : p.hist ? String(p.hist).split('\n').reverse().map((l) => `<div class="lk-row"><span><small>${esc(l)}</small></span></div>`).join('') : '';
    const url = trackUrl(C(p.courier), p), on = open(p) && canAct(p);
    const vmenu = menu('v' + p.id, [...(on ? [...(p.dir === 'Send' ? ['Returned'] : []), 'Lost'].map((s) => ({ label: L(s), attr: `data-a="markwhy" data-id="${esc(p.id)}" data-s="${s}"` })) : []),
      ...(p.test || D().me.live ? adminItems(p) : [])]);
    return `${back()}<div class="lk-h"><div class="lk-hd">${tile(p.dir === 'Receive' ? 'receive' : 'give', late(p) ? 'red' : '')}<div><h2>${esc(fmtName(p.party))}</h2><small>${esc(dots(L(p.dir), p.test ? L('test') : ''))}</small></div></div>
      <span style="display:flex;align-items:center;gap:6px;flex:none">${statusChip(late(p) ? L('late') : L(p.status), late(p) ? 'red' : open(p) ? '' : p.status === doneWord(p) ? 'green' : 'amber')}${vmenu}</span></div>
      <section class="card">${p.slip ? `<button data-a="slip" data-id="${esc(p.id)}" style="justify-self:start;padding:0;min-height:0;border-radius:8px">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" style="max-width:140px;max-height:180px;border-radius:8px;display:block">` : esc(L('slip'))}</button>` : ''}
      <div class="lk-kv">${kv(L('type'), esc(L(p.pt || 'Other')))}${kv(L('city'), esc(fmtName(p.city || '')))}${kv(L('courier'), cour(p.courier))}${kv(L('no'), esc(p.no || ''))}
      ${kv(L('order'), esc(ordNo(p.order)))}${kv(L('ref'), esc(p.ref || p.po || ''))}${kv(L('boxes'), p.boxes ? plural(p.boxes, L('box'), L('bxs')) : '')}${kv(L('date'), esc(fmtDate(p.sent)))}
      ${open(p) ? kv(L('exp'), esc(fmtDate(p.exp)) + ` · ${fmtNum(age(p))} ${esc(L('days'))}`) : kv(L(p.status), esc(fmtDate(p.done)) + (p.why ? ' · ' + esc(L(p.why)) : ''))}
      ${kv(L('note'), esc(p.notes || ''))}</div>
      ${on || url ? `<div class="lk-foot">${url ? `<button class="lk-q" data-a="track" data-id="${esc(p.id)}">${esc(L('track'))}</button>` : ''}
        ${on ? `<button class="btn-main big" data-a="mark" data-id="${esc(p.id)}" data-s="${doneWord(p)}">${esc(L(doneWord(p)))}</button>` : ''}</div>` : ''}</section>
      ${log ? `<section class="card">${hd('clock', L('hist'))}<div>${log}</div></section>` : ''}`; };
  const markHtml = () => { const p = P(S.m.id);
    return `${back()}<section class="card">${hd('alert', `${fmtName(p ? p.party : '')} · ${L(S.m.s)}`)}<div class="label">${esc(L('why'))}</div>
      <div class="lk-wrap">${WHY[S.m.s].map((r) => `<button class="chip big${S.m.why === r ? ' on' : ''}" data-a="why" data-r="${esc(r)}">${esc(L(r))}</button>`).join('')}</div>
      <div class="lk-foot"><button class="btn-main big" data-a="markwhysave"${S.m.why ? '' : ' disabled'}>${esc(L('save'))}</button></div></section>`; };

  // ---------- add parcel ----------
  const formHtml = () => { const f = S.f, d = D(), all = f.allc || d.couriers.length <= 7;
    const cs = all ? d.couriers : d.couriers.filter((c) => TOP.includes(c.c) || c.c === f.courier);
    const parties = d.parties.filter((p) => p.t === f.ptype);
    const pos = f.ptype === 'Supplier' ? ((d.pos_by || {})[String(f.party || '').trim().toLowerCase()] || []).slice(0, 12) : [];
    const ords = f.dir === 'Send' ? d.orders.filter((o) => (f.key && o.key === f.key) || (f.party && String(o.shop || '').toLowerCase() === String(f.party).trim().toLowerCase()) || o.id === f.order) : [];
    // steps on one card: 1 slip photo · 2 courier + number · 3 party · more details (closed) · Save
    const more = !!(f.ref || (f.boxes && String(f.boxes) !== '1') || (f.sent && f.sent !== d.today) || f.note);
    return `${back()}${head(L('add'), '', '')}<section class="card">
      <div class="lk-seg">${['Send', 'Receive'].map((v) => `<button class="chip${f.dir === v ? ' on' : ''}" data-a="fdir" data-v="${v}">${icon(v === 'Send' ? 'give' : 'receive', 14)} ${esc(L(v))}</button>`).join('')}</div>
      ${hd('camera', L('slip'))}<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${f.thumb ? `<img src="${esc(f.thumb)}" alt="" style="width:64px;height:80px;object-fit:cover;border-radius:8px">` : ''}
        <button class="lk-q" data-a="cam" data-c="1">${icon('camera', 16)} ${esc(L('camera'))}</button><button class="lk-q" data-a="cam" data-c="0">${icon('file', 16)} ${esc(L('gallery'))}</button></div>
      ${hd('truck', L('courier'))}<div class="lk-wrap">${cs.map((c) => chip(cour(c.c), f.courier === c.c, `data-a="fc" data-v="${esc(c.c)}"`)).join('')}
        ${all ? '' : chip(esc(L('more')) + ' ▾', false, 'data-a="allc"')}${chip('+ ' + esc(L('addc')), false, 'data-a="newc"')}</div>
      ${field(L('no'), `<input id="fn" maxlength="30" value="${esc(f.no || '')}" autocapitalize="characters" autocomplete="off">`)}
      ${f.slip ? `<div class="muted">${f.read ? '✓ ' + esc(L('read')) : esc(L('noread'))}</div>` : ''}
      ${hd('user', L('party'))}<div class="lk-seg">${['Customer', 'Supplier', 'Other'].map((t) => chip(esc(L(t)), f.ptype === t, `data-a="pt" data-v="${t}"`)).join('')}</div>
      <input id="fp" list="pl" maxlength="80" value="${esc(f.party || '')}" autocomplete="off"><datalist id="pl">${parties.map((p) => `<option value="${esc(p.n)}">${p.city ? esc(fmtName(p.city)) : ''}</option>`).join('')}</datalist>
      ${ords.length ? `<div class="label">${esc(L('order'))}</div><div class="lk-wrap">${chip(esc(L('none')), !f.order, 'data-a="ord" data-v=""')}${ords.map((o) => chip(`${esc(L('orderS'))} ${esc(ordNo(o.id))}`, f.order === o.id, `data-a="ord" data-v="${esc(o.id)}"`)).join('')}</div>` : ''}
      ${pos.length ? `<div class="label">${esc(L('po'))}</div><div class="lk-wrap">${chip(esc(L('none')), !f.po, 'data-a="po" data-v=""')}${pos.map((n) => chip(esc(n), f.po === n, `data-a="po" data-v="${esc(n)}"`)).join('')}</div>` : ''}
      ${field(L('city'), `<input id="fci" maxlength="40" value="${esc(f.city || '')}">`)}
      <details data-k="fmore"${more ? ' open' : ''}><summary class="label" style="min-height:36px;display:flex;align-items:center;cursor:pointer">${esc(dots(L('boxes'), L('date'), L('ref'), L('note')))} ▾</summary><div style="display:grid;gap:10px;padding-top:6px">
      ${field(L('ref'), `<input id="fr" maxlength="40" value="${esc(f.ref || '')}">`)}
      <div class="frow">${field(L('boxes'), `<input id="fb" type="number" inputmode="numeric" min="1" max="999" value="${esc(f.boxes || '1')}">`)}
        ${field(L('date'), `<input id="fd" type="date" value="${esc(f.sent || d.today)}" max="${esc(d.today)}">`)}</div>
      <div class="lk-seg">${chip(esc(L('today')), (f.sent || d.today) === d.today, `data-a="day" data-v="${esc(d.today)}"`)}${chip(esc(L('yday')), f.sent === addDays(d.today, -1), `data-a="day" data-v="${esc(addDays(d.today, -1))}"`)}</div>
      ${field(L('note'), `<input id="fo" maxlength="300" value="${esc(f.note || '')}">`)}</div></details>
      ${f.same ? `<div class="bad">${esc(L('same'))}</div>` : ''}
      <div class="lk-foot"><button class="btn-main big" data-a="fsave">${esc(L('save'))}</button></div></section>`; };
  const newCourierHtml = () => `${back()}<section class="card">${hd('truck', L('addc'))}${field(L('name'), `<input id="ncn" maxlength="40" value="${esc(S.nc.name || '')}">`)}
    ${S.nc.similar ? `<div class="bad">${esc(S.nc.similar)}</div><div class="row2"><button class="big" data-a="ncuse">${esc(L('use'))}: ${esc(S.nc.similar)}</button>
      <button class="big" data-a="ncforce">${esc(L('save'))}</button></div>` : `<div class="lk-foot"><button class="btn-main big" data-a="ncsave">${esc(L('save'))}</button></div>`}</section>`;

  // ---------- report mistake / edit (Super Admin) ----------
  const valueBox = (fld, p, cur) => fld === 'Courier' ? `<select id="xv">${D().couriers.map((c) => `<option${c.c === cur ? ' selected' : ''}>${esc(c.c)}</option>`).join('')}</select>`
    : fld === 'Status' ? `<select id="xv">${['On the way', doneWord(p), 'Returned', 'Lost'].map((s) => `<option value="${s}"${s === cur ? ' selected' : ''}>${esc(L(s))}</option>`).join('')}</select>`
    : fld === 'SentDate' ? `<input id="xv" type="date" value="${esc(cur || '')}" max="${esc(D().today)}">`
    : fld === 'Boxes' ? `<input id="xv" type="number" inputmode="numeric" min="1" max="999" value="${esc(cur || '')}">`
    : fld === 'Archive' ? '' : `<input id="xv" maxlength="${fld === 'Other' ? 300 : 80}" value="${esc(cur || '')}">`;
  const fixHtml = () => { const p = P(S.fx.id), f = S.fx.field;
    const cur = p && f ? { Party: p.party, Courier: p.courier, TrackingNo: p.no, Ref: p.ref, Boxes: p.boxes, SentDate: p.sent, Status: p.status }[f] : '';
    return `${back()}<section class="card">${hd('edit', `${L('fix')} · ${fmtName(p ? p.party : '')}`)}<div class="label">${esc(L('what'))}</div>
      <div class="lk-wrap">${FIX.map((x) => chip(esc(L(x)), f === x, `data-a="fxf" data-v="${x}"`)).join('')}</div>
      ${f && f !== 'Archive' ? field(L('value'), valueBox(f, p, cur)) : ''}${f ? field(L('why'), '<input id="xw" maxlength="200">') + `<div class="lk-foot"><button class="btn-main big" data-a="fxsave">${esc(L('save'))}</button></div>` : ''}</section>`; };
  const editHtml = () => { const p = P(S.e);
    if (!p) return back();
    return `${back()}<section class="card">${hd('edit', L('edit'))}
      ${field(L('party'), `<input id="ep" maxlength="80" value="${esc(p.party)}">`)}
      ${field(L('type'), `<select id="et">${['Customer', 'Supplier', 'Other'].map((t) => `<option value="${t}"${(p.pt || 'Other') === t ? ' selected' : ''}>${esc(L(t))}</option>`).join('')}</select>`)}
      ${field(L('courier'), valueBox('Courier', p, p.courier).replace('id="xv"', 'id="ec"'))}
      ${field(L('no'), `<input id="en" maxlength="30" value="${esc(p.no || '')}">`)}${field(L('ref'), `<input id="er" maxlength="40" value="${esc(p.ref || '')}">`)}
      <div class="frow">${field(L('boxes'), `<input id="eb" type="number" inputmode="numeric" min="1" max="999" value="${esc(p.boxes || 1)}">`)}
        ${field(L('date'), `<input id="ed" type="date" value="${esc(p.sent || '')}">`)}</div>
      ${field(L('note'), `<input id="eo" maxlength="300" value="${esc(p.notes || '')}">`)}
      <div class="lk-foot"><button class="btn-main big" data-a="esave">${esc(L('save'))}</button></div></section>`; };

  // ---------- requests / approvals ----------
  const rv = (f, v) => (!v ? '–' : f === 'Status' ? L(v) || v : f === 'SentDate' ? fmtDate(v) : v);
  const reqsHtml = () => head(sa() ? L('appr') : L('reqs'), pend() ? `${fmtNum(pend())} ${esc(L('Pending'))}` : '', '') + (D().reqs.map((r) => listCard({ attr: ' data-pc', title: `${tile('edit', r.st === 'Approved' ? 'green' : r.st === 'Rejected' ? 'red' : '')}<b>${esc(fmtName(r.info || ''))}</b>`, status: statusChip(L(r.st) || r.st, r.st === 'Pending' ? 'amber' : r.st === 'Approved' ? 'green' : 'red'),

      menu: r.st === 'Pending' && sa() ? menu('r' + r.id, [{ label: L('reject'), attr: `data-a="rq" data-v="reject" data-id="${esc(r.id)}"`, bad: 1 }, { label: L('withdraw'), attr: `data-a="rq" data-v="withdraw" data-id="${esc(r.id)}"` }]) : '',
      // the action sits on the grey line so the name keeps the whole first row
      extra: `<div class="lk-l2"><span class="lc-2">${dots(esc(L(r.f) || r.f) + (r.f === 'Archive' ? '' : `: ${esc(rv(r.f, r.old))} → ${esc(rv(r.f, r.new))}`),
        r.why ? esc(r.why) : '', esc(r.by || ''), esc(fmtDate(r.at)), r.rby ? `${esc(r.rby)}${r.note ? ' · ' + esc(r.note) : ''}` : '')}</span>${r.st === 'Pending' && sa() ? `</div><div class="lk-l2"><input id="rn_${esc(r.id)}" maxlength="200" placeholder="${esc(L('rnote'))}" style="flex:1;min-width:0;min-height:38px">` : ''}${r.st === 'Pending' ? (sa() ? `<button class="lk-q" data-a="rq" data-v="approve" data-id="${esc(r.id)}">${esc(L('approve'))}</button>`
        : `<button class="lk-q" data-a="rq" data-v="withdraw" data-id="${esc(r.id)}">${esc(L('withdraw'))}</button>`) : ''}</div>` })).join('') || empty(L('empty')));

  // ---------- Super Admin: couriers, archive ----------
  const courHtml = () => !S.adm ? skel() : '<section class="card"><div>' +
    S.adm.couriers.map((c, i) => `<button class="lk-row" data-a="ce" data-v="${i}">${tile('truck', c.on ? '' : 'red')}<span><b style="font-weight:500">${cour(c.c)}</b><br><small>${esc(dots(`${fmtNum(c.d)} ${L('days')}`, c.on ? '' : L('off')))}</small></span>›</button>`).join('') + '</div></section>';
  const courEditHtml = () => { const c = S.ce;
    return `${back()}<section class="card">${hd('truck', c.c || L('addc'))}${field(L('name'), `<input id="cn" maxlength="40" value="${esc(c.c || '')}">`)}
      ${field(L('days').replace(/^./, (x) => x.toUpperCase()), `<input id="cd" type="number" inputmode="numeric" min="1" max="60" value="${esc(c.d || 4)}">`)}
      ${field(L('link'), `<input id="cl" maxlength="300" value="${esc(c.t || 'https://www.ship24.com/tracking?p={n}')}">`)}
      ${field(L('kw'), `<input id="ck" maxlength="200" value="${esc(c.k || '')}">`)}${field(L('pat'), `<input id="cp" maxlength="200" value="${esc(c.p || '')}">`)}
      <label style="display:flex;align-items:center;gap:8px"><input id="ca" type="checkbox"${c.on === false ? '' : ' checked'} style="width:auto;min-height:0"> ${esc(L('on'))}</label>${howTo(esc(L('h2')))}
      <div class="lk-foot"><button class="btn-main big" data-a="cesave">${esc(L('save'))}</button></div></section>`; };
  const archHtml = () => `<input id="aq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.aq)}">` + (!S.adm ? skel()
    : S.adm.archive.map((p) => listCard({ attr: ' data-pc', title: `${tile('archive')}<b>${esc(fmtName(p.party))}</b>`, status: statusChip(L(p.status) || p.status),
      main: `<button class="lk-q" data-a="restore" data-id="${esc(p.id)}">${esc(L('restore'))}</button>`,
      sub: dots(esc(L(p.dir)), `${cour(p.courier)} ${esc(p.no || '')}`, esc(fmtDate(p.sent))) })).join('') || empty(L('empty')));

  const checksHtml = () => `${back()}${head(L('checks'), '', sa() ? `<button class="btn-main" data-a="tidy">${esc(L('run'))}</button>` : '')}<section class="card"><div>${(S.x ? S.x.checks : []).map((c) =>
      `<div class="lk-row">${tile('alert', 'red')}<span>${esc(L('c_' + c.k))} · ${fmtNum(c.n)}<br><small>${esc(c.d || '')}</small></span></div>`).join('') || `<p class="muted" style="margin:0">${esc(L('empty'))}</p>`}</div></section>`;
  const actHtml = () => !S.x ? skel() : `<section class="card"><div>${S.x.activity.map((a) => `<button class="lk-row" data-a="view" data-id="${esc(a.id)}">${tile('list')}<span>${esc(fmtName(a.party || ''))}<br><small>${esc(dots(a.t, a.by || '', `${fmtDate(a.at)} ${fmtTime(a.at)}`))}</small></span></button>`).join('')
    || `<p class="muted" style="margin:0">${esc(L('empty'))}</p>`}</div></section>`;
  // "More" (Super Admin): one title, one row of three choices, then the list
  // More (Super Admin): Approvals, Couriers, Activity, Archive as chips on top. Approvals moved here from the bar on 20 Dec (Ankit: fewer tabs); the bar's More carries its count.
  const moreHtml = () => { const k = sa() ? S.sub || 'Act' : 'Act';
    const chips = sa() ? strip([['Req', 'appr', 'check'], ['Cour', 'cour', 'truck'], ['Act', 'act', 'list'], ['Arch', 'arch', 'archive']].map(([x, w, ic]) => chip(`${icon(ic, 14)} ${esc(L(w))}${x === 'Req' && pend() ? ' · ' + fmtNum(pend()) : ''}`, k === x, `data-a="sub" data-v="${x}"`)).join('')) : '';
    if (k === 'Req') return chips + reqsHtml();
    return chips + head(L({ Act: 'act', Cour: 'cour', Arch: 'arch' }[k]), '', k === 'Cour' ? `<button class="btn-main" data-a="ce" data-v="">${esc(L('addc'))}</button>` : '')
      + ({ Cour: courHtml, Arch: archHtml }[k] || actHtml)(); };
  const screen = () => !S.d ? skel() : S.nc ? newCourierHtml() : S.f ? formHtml() : S.m ? markHtml() : S.fx ? fixHtml() : S.e ? editHtml()
    : S.ce ? courEditHtml() : S.v ? viewHtml() : S.ck ? checksHtml() : S.tab === 'Act' ? moreHtml() : S.tab === 'Req' ? reqsHtml() : listHtml();
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): one parcel, Checks, and the parts of More. A form being filled keeps the address of its list.
  const routeNow = () => (S.f || S.m || S.fx || S.e || S.ce || S.nc ? '' : S.v ? 'p/' + encodeURIComponent(S.v) : S.ck ? 'checks' : S.tab === 'Act' && sa() && S.sub && S.sub !== 'Act' ? 'sub/' + S.sub : '');
  const draw = () => {
    const lateN = (dir) => D().parcels.filter((p) => p.dir === dir && late(p)).length;
    const tabs = [{ key: 'Send', name: L('Send'), ic: 'give', n: lateN('Send') }, { key: 'Receive', name: L('Receive'), ic: 'receive', n: lateN('Receive') },
      D().me.can_add && !sa() ? { key: 'Req', name: L('reqs'), ic: 'check', n: pend() } : null,
      admin() ? { key: 'Act', name: sa() ? L('more') : L('act'), ic: sa() ? 'more' : 'list', n: sa() ? pend() : 0 } : null].filter(Boolean);   // Couriers + Archive sit under "More" (Super Admin)
    softSet(root).innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'pch', bell: lateN('Send') + lateN('Receive') ? 'data-a="bell"' : '', n: lateN('Send') + lateN('Receive') }) +
      navHtml(tabs, S.tab) + `<main class="rh-enter ag lk" style="margin:0 auto;display:grid;gap:var(--gap)">${routeNow() ? `<i hidden data-route="${esc(routeNow())}"></i>` : ''}${screen()}</main>`;
    setTitle('Parcels', S.f ? 'Add' : S.v ? 'Parcel' : S.ck ? 'Checks' : { Req: 'Requests', Act: { Cour: 'Couriers', Arch: 'Archive' }[S.sub] || 'Activity' }[S.tab] || S.tab);
    const ps = root.querySelector('#ps'); if (ps) ps.onchange = () => { S.sort = ps.value; LS.set('ruh.parcels.sort', S.sort); draw(); };
    wireMenus(root, draw);
    const pq = root.querySelector('#pq'); if (pq) pq.oninput = () => { S.q = pq.value; softly('#pq', draw); if (root.querySelector('#pq') !== pq) refocus('#pq'); };
    const aq = root.querySelector('#aq'); if (aq) aq.oninput = () => { S.aq = aq.value; clearTimeout(S.at); S.at = setTimeout(loadAdm, 300); };
    const fp = root.querySelector('#fp'); if (fp) fp.onchange = () => { keep(); const p = D().parties.find((x) => x.n === fp.value); if (p) { S.f.ptype = p.t; S.f.key = p.key || ''; if (p.city && !S.f.city) S.f.city = p.city; }
      if (S.down) S.later = true; else draw(); };   // a tap in progress (e.g. Save) must not be lost to a redraw
  };
  const refocus = (sel) => { const n = root.querySelector(sel); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } };
  const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
  const keep = () => { if (S.f) Object.assign(S.f, { no: val('fn'), party: val('fp'), city: val('fci'), ref: val('fr'), boxes: val('fb'), sent: val('fd'), note: val('fo') });
    if (S.nc) S.nc.name = val('ncn'); };
  const done = async (r, after) => { if (r && r.ok) { toast(r.msg); if (after) after(); await load(); } else toast((r && r.msg) || 'Error', true); return r; };
  /** the slip photo goes to the private store "parcel-slips" when it is there; otherwise it stays in the row (as before) */
  const keepSlip = async (f) => { try { const r = await putFile('parcel-slips', `${D().today.slice(0, 7)}/${safeName(`${f.no || 'slip'}-${Date.now()}.jpg`)}`, dataUrlBlob(f.slip));
    if (r && r.ok) return 'sb:parcel-slips/' + r.path; } catch { } return f.slip; };
  const close = () => { S.f = S.v = S.m = S.fx = S.e = S.ce = S.nc = S.ck = null; };

  const act = {
    back: () => { if (S.nc) S.nc = null; else if (S.m || S.fx || S.e || S.ce) S.m = S.fx = S.e = S.ce = null; else if (S.v) S.v = null; else if (S.ck) S.ck = null; else S.f = null; draw(); },
    st: (b) => { S.st = b.dataset.st; draw(); },
    bell: () => { close(); S.tab = D().parcels.some((p) => p.dir === 'Send' && late(p)) ? 'Send' : 'Receive'; S.st = 'late'; draw(); },
    new: (b) => { const o = D().orders.find((x) => x.id === b.dataset.order);
      S.f = o ? { dir: 'Send', ptype: 'Customer', party: o.shop, city: o.city, key: o.key, order: o.id } : { dir: S.tab === 'Receive' ? 'Receive' : 'Send', ptype: S.tab === 'Receive' ? 'Supplier' : 'Customer' }; draw(); },
    view: (b) => { close(); S.v = b.dataset.id; draw(); },
    pin: (b) => { const i = S.pins.indexOf(b.dataset.id); if (i > -1) S.pins.splice(i, 1); else S.pins.unshift(b.dataset.id); S.pins = S.pins.slice(0, 200); LS.put('ruh.parcels.pins.' + ((me && me.username) || ''), S.pins); draw(); },
    checks: () => { S.ck = 1; draw(); },
    sub: (b) => { S.sub = b.dataset.v; if (S.sub !== 'Act' && S.sub !== 'Req') loadAdm(); draw(); },
    tidy: async (b) => { await done(await save('ruh_parcel_tidy', {}, b)); loadX(); },
    slip: async (b) => { try { const v = await rpc('ruh_parcel_slip', { p_id: b.dataset.id });
      const m = /^sb:([^/]+)\/(.+)$/.exec(v || ''); const u = m ? await signedUrl(m[1], m[2]) : v; if (u) lightbox(u); } catch { } },
    copyno: (b) => { const p = P(b.dataset.id); if (p && p.no) copy(p.no); },
    track: (b) => { const p = P(b.dataset.id), u = p && trackUrl(C(p.courier), p); if (!u) return; copy(p.no); window.open(u, '_blank', 'noopener'); },
    mark: async (b) => { const p = P(b.dataset.id); if (!(await sure(`${L(b.dataset.s)}? ${p ? fmtName(p.party) : ''}`))) return; await done(await save('ruh_parcel_save', { p: { do: 'mark', id: b.dataset.id, status: b.dataset.s } }, b)); },
    markwhy: (b) => { S.m = { id: b.dataset.id, s: b.dataset.s }; draw(); },
    why: (b) => { S.m.why = b.dataset.r; draw(); },
    markwhysave: async (b) => { const m = S.m; await done(await save('ruh_parcel_save', { p: { do: 'mark', id: m.id, status: m.s, why: m.why } }, b), () => { S.m = null; }); },
    reopen: async (b) => { await done(await save('ruh_parcel_save', { p: { do: 'reopen', id: b.dataset.id } }, b)); },
    archive: async (b) => { const p = P(b.dataset.id); if (!(await sure(`${L('archive')}? ${p ? fmtName(p.party) : ''}`))) return; await done(await save('ruh_parcel_save', { p: { do: 'archive', id: b.dataset.id } }, b), () => { S.v = null; }); },
    restore: async (b) => { await done(await save('ruh_parcel_save', { p: { do: 'restore', id: b.dataset.id } }, b), loadAdm); },
    edit: (b) => { S.e = b.dataset.id; draw(); },
    esave: async (b) => { const id = S.e; await done(await save('ruh_parcel_save', { p: { do: 'edit', id, party: val('ep'), ptype: val('et'), courier: val('ec'), no: val('en'), ref: val('er'),
      boxes: val('eb'), sent: val('ed'), note: val('eo') } }, b), () => { S.e = null; }); },
    fix: (b) => { S.fx = { id: b.dataset.id }; draw(); },
    fxf: (b) => { S.fx.field = b.dataset.v; draw(); },
    fxsave: async (b) => { const x = S.fx; await done(await save('ruh_parcel_fix', { p: { id: x.id, field: x.field, value: val('xv'), why: val('xw') } }, b), () => { S.fx = null; }); },
    rq: async (b) => { const note = (val('rn_' + b.dataset.id) || '').trim();
      if (b.dataset.v === 'reject' && note.length < 2) { toast(L('needWhy'), true); const n = root.querySelector('#rn_' + CSS.escape(b.dataset.id)); if (n) n.focus(); return; }
      if (b.dataset.v === 'reject' && !(await sure(`${L('reject')}?`))) return; await done(await save('ruh_parcel_fix', { p: { do: b.dataset.v, id: b.dataset.id, note } }, b)); },
    fdir: (b) => { keep(); S.f.dir = b.dataset.v; S.f.ptype = b.dataset.v === 'Receive' ? 'Supplier' : 'Customer'; S.f.order = S.f.po = ''; draw(); },
    fc: (b) => { keep(); S.f.courier = b.dataset.v; draw(); },
    allc: () => { keep(); S.f.allc = true; draw(); },
    pt: (b) => { keep(); S.f.ptype = b.dataset.v; S.f.order = S.f.po = ''; draw(); },
    ord: (b) => { keep(); S.f.order = b.dataset.v; draw(); },
    po: (b) => { keep(); S.f.po = b.dataset.v; if (b.dataset.v && !S.f.ref) S.f.ref = b.dataset.v; draw(); },
    day: (b) => { keep(); S.f.sent = b.dataset.v; draw(); },
    cam: async (b) => { keep(); const raw = await pickPhoto(b.dataset.c === '1'); if (!raw) return; const cut = await cropPhoto(raw); if (!cut) return;
      const th = await thumbAndHash(cut); S.f.slip = cut; S.f.thumb = th.thumb; S.f.read = false;
      try { if ('TextDetector' in window) { const img = new Image(); img.src = cut; await img.decode(); const words = (await new window.TextDetector().detect(img)).map((x) => x.rawValue).join(' ');
        const r = readSlip(words, D().couriers); if (r.courier) S.f.courier = r.courier; if (r.no) S.f.no = r.no; S.f.read = !!(r.courier || r.no); } } catch { /* the person types it */ }
      try { if (!S.f.no && 'BarcodeDetector' in window) { const img = new Image(); img.src = cut; await img.decode();
        const r = readCodes((await new window.BarcodeDetector().detect(img)).map((x) => x.rawValue), D().couriers, S.f.courier);
        if (r.courier) S.f.courier = r.courier; if (r.no) { S.f.no = r.no; S.f.read = true; } } } catch { /* the person types it */ }
      const dup = S.f.no && D().parcels.find((x) => x.no === S.f.no); if (dup) toast(`${L('already')}: ${fmtName(dup.party)} · ${L(dup.status)}`, true);
      draw(); },
    fsave: async (b) => { keep(); const f = S.f; if (f.slip && /^data:/.test(f.slip)) f.slip = await keepSlip(f);
      const typed = String(f.party || '').trim(), tl = typed.toLowerCase();
      if (typed && !f.likeOk && !D().parties.some((x) => x.n.toLowerCase() === tl)) {
        const like = D().parties.find((x) => squash(x.n) === squash(typed) || lev(x.n.toLowerCase(), tl) <= (typed.length >= 8 ? 2 : 1));
        if (like) { if (await sure(`“${typed}” = “${like.n}”?`)) { f.party = like.n; f.ptype = like.t; f.key = like.key || ''; } f.likeOk = true; } }
      const r = await save('ruh_parcel_save', { p: { dir: f.dir, party: f.party, ptype: f.ptype, key: f.key || '', city: f.city, courier: f.courier, no: f.no, ref: f.ref, boxes: f.boxes,
        sent: f.sent, note: f.note, order: f.order || '', po: f.po || '', slip: f.slip || '', thumb: f.thumb || '', force: !!f.same, like_ok: !!f.likeOk } }, b);
      if (r && r.like && !f.likeOk) { f.likeOk = true; if (await sure(`“${typed}” = “${r.like}”?`)) { const m = D().parties.find((x) => x.n === r.like); f.party = r.like; const el = document.getElementById('fp'); if (el) el.value = r.like; if (m) { f.ptype = m.t; f.key = m.key || ''; } } return act.fsave(b); }
      if (r && r.same && !f.same) { f.same = true; draw(); return; }
      await done(r, () => { S.f = null; S.tab = f.dir; S.st = 'way'; }); },
    newc: () => { keep(); S.nc = {}; draw(); },
    ncsave: async (b, force) => { keep(); const r = await save('ruh_parcel_courier', { p: { name: S.nc.name, force: !!force } }, b);
      if (r && r.similar) { if (r.off) return toast(r.msg, true); S.nc.similar = r.similar; return draw(); }
      if (r && r.ok) { S.f.courier = r.name; S.f.allc = true; S.nc = null; toast(r.msg); await load(); } else toast((r && r.msg) || 'Error', true); },
    ncforce: (b) => act.ncsave(b, true),
    ncuse: () => { S.f.courier = S.nc.similar; S.f.allc = true; S.nc = null; draw(); },
    ce: (b) => { const c = b.dataset.v === '' ? {} : S.adm.couriers[+b.dataset.v]; S.ce = { ...c, old: c.c || '' }; draw(); },
    cesave: async (b) => { const c = S.ce; await done(await save('ruh_parcel_courier', { p: { old: c.old, name: val('cn'), days: val('cd'), link: val('cl'), keywords: val('ck'), pattern: val('cp'),
      active: !!(root.querySelector('#ca') || {}).checked } }, b), () => { S.ce = null; loadAdm(); }); },
  };
  root.onpointerdown = () => { S.down = true; };
  root.onpointerup = () => setTimeout(() => { if (!S.down) return; S.down = false; if (S.later) { S.later = false; draw(); } }, 400);
  root.onclick = (e) => { S.down = false; const later = S.later; S.later = false;
    const t = e.target.closest && e.target.closest('[data-a],[data-st],[data-tab],#pch');   /* data-st: the list filter chips (On way / Done / All) carried no data-a, so a tap on them did nothing (found 28 Dec) */ if (!t || !root.contains(t)) { if (later) draw(); return; }
    if (t.id === 'pch') return goHome();
    if (t.dataset.tab) { close(); S.tab = t.dataset.tab; if (S.tab === 'Act') { loadX(); if (sa() && S.sub && S.sub !== 'Act' && S.sub !== 'Req') loadAdm(); } draw(); return; }
    const f = act[t.dataset.a || (t.dataset.st ? 'st' : '')]; if (f) { e.preventDefault(); f(t); }
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  let daily = false;   // first open of the day runs the archive (once a day)
  const load = async () => { if (!daily) { daily = true; rpc('ruh_parcel_daily', {}).catch(() => { }); } try { S.d = await rpc('ruh_parcels_home', { p_real: viewReal() }); LS.put('ruh.parcels', S.d); } catch { } if (!typing() || !formOpen()) draw(); loadX(); };
  const loadX = async () => { if (!admin()) return; try { S.x = await rpc('ruh_parcel_extra', {}); } catch { } if (!formOpen()) draw(); };
  const loadAdm = async () => { if (!sa()) return; try { S.adm = await rpc('ruh_parcel_admin', { p_q: S.aq }); } catch { } if (!formOpen()) { draw(); if (S.sub === 'Arch') refocus('#aq'); } };
  const openP = (id, n = 0) => { if (!root.isConnected) return; if (!S.d) { if (n < 30) setTimeout(() => openP(id, n + 1), 300); return; } if (P(id) && S.v !== id) { close(); S.v = id; draw(); } };   // waits for the list, so a parcel that is not there is simply not opened
  const onRoute = (e) => { const q = e.detail || {}, it = q.item || []; if (q.app !== 'parcels' || !root.isConnected || S.f || S.m || S.fx || S.e || S.ce || S.nc) return;
    if (it[0] === 'p' && it[1]) return openP(it[1]);
    if (it[0] === 'checks') { if (!S.ck || S.v) { close(); S.ck = 1; draw(); } return; }
    if (it[0] === 'sub' && ['Req', 'Cour', 'Arch'].includes(it[1]) && q.tab === 'Act') { if (S.sub !== it[1] || S.v || S.ck) { close(); S.sub = it[1]; if (S.sub !== 'Req') loadAdm(); draw(); } return; }
    if (it[0] === 's') return;   // the list's own filter: the shell taps it
    if (S.v || S.ck) { close(); draw(); } else if (q.tab === 'Act' && S.sub && S.sub !== 'Act') { S.sub = 'Act'; draw(); } };
  try { if (window.__ruhPcRoute) removeEventListener('ruh:route', window.__ruhPcRoute); window.__ruhPcRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#pch')) return clearInterval(timer); if (!formOpen() && !typing()) load(); }, 20000);
}
