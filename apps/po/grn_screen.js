// Purchase Order — Receive goods (GRN): several lines of one PO (or of several POs on one challan — one GRN each) in one go. Staff pick the PO and type only numbers.
// The server (public.ruh_po_grn) runs the live checks and writes everything in one go; during the pilot it writes TEST rows only
// (TEST-GRN/26-27/0001), so the live sheet and the copied tables are never touched. Then the GRN slip shows with the Ruh logo.
import { toast, printFoot, printPage } from '../../shared/ui.js';
import { askLeave } from '../../shared/back.js';
import { howTo, topBar } from '../../shared/clean.js';
import { save as saveOnce, saveDoor, poTest } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { setTitle } from '../../shared/title.js';
import { grnDocHtml, GRN_DOC_CSS, grnPdf, fitGrnDoc } from './grn_doc.js';
import { saveBlob } from './po_view.js';
import { pickPhoto, cropPhoto, lightbox } from '../../shared/photo.js';
import { card } from '../../shared/dash.js';
import { photoFor } from './po_doc.js';
import { fmtNum, fmtDate, fmtQty, unitText, fmtName } from '../../shared/format.js';
import { setB1 } from '../../shared/b1handoff.js';
import { readChallan, photoMarks } from './challan_read.js';   // PO phase 3: the challan photo reads itself

const W = {
  en: { noPo: 'Came with no PO', noPoH: 'No order was made for these goods? Tap here.', noPoNote: 'Came with no PO', poDate: 'PO date', challanT: 'Challan', howHelp: 'Enter how many came for each item. Leave blank if it did not come.', everything: 'Everything came', remark: 'Remark', already: 'Already came', waiting: 'Waiting', howMany: 'How many came?', all: 'All', change: 'Change PO', needCh: 'Type challan no. and date', title: 'Receive goods (GRN)', pickPo: 'Which PO?', search: 'Type design no., PO, or supplier', date: 'Goods came on', challan: 'Challan / bill no.',
    challanDate: 'Challan date', pend: 'pending', got: 'Came now', problem: 'Problem?', what: 'What problem', came: 'What came', rest: 'Rest will not come', price: 'Price ₹ (came at)', same: 'same',
    save: 'Save GRN', saving: 'Saving…', back: 'Back', dup: 'This challan is already entered:', saveAnyway: 'Save anyway', saved: 'Saved',
    print: 'Print / PDF', another: 'Another GRN', err: 'Could not save. Please try again.',
    signin: 'Please sign in again.', grn: 'Goods Receipt Note', po: 'PO', supplier: 'Supplier', by: 'Received by', ordered: 'Ordered', qty: 'Received',
    left: 'Still pending', ok: 'OK', onHold: 'On hold – waiting for approval', shortClosed: 'Short closed', item: 'Item', none: 'No PO with pending goods.',
    held: 'kept on hold for approval', shortReq: 'request(s) sent to the Super Admin',
    note: 'Note (optional)', photo: 'Photo of challan (optional)', cam: '📷 Camera', gal: '🖼 Gallery', rm: 'Remove', pdf: 'Download PDF', making: 'Making PDF…',
    toProd: 'Send to Production', toProdTip: 'Opens a pre-filled Give slip for staff to check and save.',
    anTitle: 'Receipt analysis', anRecd: 'Received now', anDiff: 'Diff', anLate: 'Late', anExtra: 'Extra ₹', anExcess: 'Excess', anShort: 'Short', anDone: 'Complete', anWhole: 'Whole challan', anPrint: '🖨 Print analysis', anColItem: 'colour · item', anDays: 'd', vcode: 'Vendor code', supChallan: 'Supplier & challan', supPh: 'Supplier – type to search', whichPo: 'Which design / PO?', designNo: 'Design no.', suggested: 'POs for design', addEx: '＋ Add item', exHint: 'came, not on the PO', exItem: 'Item that came', qtyL: 'Qty', rateL: 'Rate ₹', pickHint: 'Type a design, PO or supplier. Its POs show here.', openN: 'Receive together', notePhoto: 'Note & photo', exTitle: 'Extra item', savedSome: 'Saved so far:', bef: 'Before', nowS: 'Now' },
  hi: { noPo: 'बिना PO आया', noPoH: 'इस माल का ऑर्डर नहीं बना था? यहाँ दबाएँ।', noPoNote: 'Came with no PO', poDate: 'PO तारीख', challanT: 'चालान', howHelp: 'हर आइटम में कितना आया लिखें। नहीं आया तो खाली छोड़ें।', everything: 'सब आ गया', remark: 'नोट', already: 'पहले आया', waiting: 'बाकी', howMany: 'कितना आया?', all: 'सब', change: 'PO बदलें', needCh: 'चालान नंबर और तारीख लिखें', title: 'माल आया (GRN)', pickPo: 'कौन सा PO?', search: 'डिज़ाइन नं., PO या सप्लायर खोजें', date: 'माल किस दिन आया', challan: 'चालान / बिल नं.',
    challanDate: 'चालान की तारीख', pend: 'बाकी', got: 'अभी आया', problem: 'खराबी?', what: 'क्या खराबी', came: 'क्या आया', rest: 'बाकी माल नहीं आएगा', price: 'भाव ₹ (जिस पर आया)', same: 'वही',
    save: 'GRN सेव करें', saving: 'सेव हो रहा है…', back: 'वापस', dup: 'यह चालान पहले से भरा है:', saveAnyway: 'फिर भी सेव करें', saved: 'सेव हो गया',
    print: 'प्रिंट / PDF', another: 'एक और GRN', err: 'सेव नहीं हुआ। फिर कोशिश करें।',
    signin: 'फिर से साइन इन करें।', grn: 'माल आने की रसीद', po: 'PO', supplier: 'सप्लायर', by: 'किसने लिया', ordered: 'ऑर्डर', qty: 'आया',
    left: 'अभी बाकी', ok: 'ठीक', onHold: 'रोका – मंज़ूरी बाकी', shortClosed: 'बाकी बंद', item: 'आइटम', none: 'किसी PO में माल बाकी नहीं।',
    held: 'मंज़ूरी के लिए रोका', shortReq: 'अनुरोध सुपर एडमिन को गया',
    note: 'नोट (चाहें तो)', photo: 'चालान की फोटो (चाहें तो)', cam: '📷 कैमरा', gal: '🖼 गैलरी', rm: 'हटाएँ', pdf: 'PDF डाउनलोड', making: 'PDF बन रहा है…',
    toProd: 'प्रोडक्शन भेजें', toProdTip: 'भरी हुई देने की स्लिप खुलेगी (डिज़ाइन, रंग, यह कपड़ा, लॉट पीस)। प्रोडक्शन स्टाफ जाँच कर सेव करें — लॉट शुरू।',
    anTitle: 'रसीद एनालिसिस', anRecd: 'अभी आया', anDiff: 'फ़र्क', anLate: 'देरी', anExtra: 'एक्स्ट्रा ₹', anExcess: 'ज़्यादा', anShort: 'कम', anDone: 'पूरा', anWhole: 'पूरा चालान', anPrint: '🖨 एनालिसिस प्रिंट', anColItem: 'रंग · आइटम', anDays: 'दिन', vcode: 'वेंडर कोड', supChallan: 'सप्लायर और चालान', supPh: 'सप्लायर – खोजें', whichPo: 'कौन सा डिज़ाइन / PO?', designNo: 'डिज़ाइन नं.', suggested: 'इस डिज़ाइन के PO', addEx: '＋ आइटम जोड़ें', exHint: 'आया, पर PO में नहीं', exItem: 'जो आइटम आया', qtyL: 'मात्रा', rateL: 'भाव ₹', pickHint: 'डिज़ाइन, PO या सप्लायर लिखें। उसके PO यहाँ दिखेंगे।', openN: 'साथ में लें', notePhoto: 'नोट और फोटो', exTitle: 'एक्स्ट्रा आइटम', savedSome: 'अब तक सेव:', bef: 'पहले', nowS: 'अभी' },
  bn: { noPo: 'PO ছাড়া এসেছে', noPoH: 'এই মালের অর্ডার করা হয়নি? এখানে চাপুন।', noPoNote: 'Came with no PO', poDate: 'PO তারিখ', challanT: 'চালান', howHelp: 'প্রতিটি আইটেমে কত এল লিখুন। না এলে খালি রাখুন।', everything: 'সব এসেছে', remark: 'নোট', already: 'আগে এসেছে', waiting: 'বাকি', howMany: 'কত এল?', all: 'সব', change: 'PO বদলান', needCh: 'চালান নম্বর ও তারিখ লিখুন', title: 'মাল এসেছে (GRN)', pickPo: 'কোন PO?', search: 'ডিজাইন নং, PO বা সাপ্লায়ার খুঁজুন', date: 'মাল কবে এল', challan: 'চালান / বিল নং',
    challanDate: 'চালানের তারিখ', pend: 'বাকি', got: 'এখন এল', problem: 'সমস্যা?', what: 'কী সমস্যা', came: 'কী এসেছে', rest: 'বাকি মাল আসবে না', price: 'দাম ₹ (যে দামে এল)', same: 'একই',
    save: 'GRN সেভ করুন', saving: 'সেভ হচ্ছে…', back: 'ফিরে যান', dup: 'এই চালান আগেই লেখা আছে:', saveAnyway: 'তবুও সেভ করুন', saved: 'সেভ হয়েছে',
    print: 'প্রিন্ট / PDF', another: 'আরেকটা GRN', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    signin: 'আবার সাইন ইন করুন।', grn: 'মাল পাওয়ার রসিদ', po: 'PO', supplier: 'সাপ্লায়ার', by: 'কে নিল', ordered: 'অর্ডার', qty: 'এসেছে',
    left: 'এখনও বাকি', ok: 'ঠিক', onHold: 'আটকে – অনুমোদন বাকি', shortClosed: 'বাকি বন্ধ', item: 'আইটেম', none: 'কোনো PO-তে মাল বাকি নেই।',
    held: 'অনুমোদনের জন্য আটকে', shortReq: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে',
    note: 'নোট (ইচ্ছে হলে)', photo: 'চালানের ছবি (ইচ্ছে হলে)', cam: '📷 ক্যামেরা', gal: '🖼 গ্যালারি', rm: 'সরান', pdf: 'PDF ডাউনলোড', making: 'PDF তৈরি হচ্ছে…',
    toProd: 'প্রোডাকশনে পাঠান', toProdTip: 'ভরা Give স্লিপ খুলবে (ডিজাইন, রং, এই কাপড়, লট পিস)। প্রোডাকশন স্টাফ দেখে সেভ করলে লট শুরু।',
    anTitle: 'রসিদ বিশ্লেষণ', anRecd: 'এখন এল', anDiff: 'পার্থক্য', anLate: 'দেরি', anExtra: 'অতিরিক্ত ₹', anExcess: 'বেশি', anShort: 'কম', anDone: 'সম্পূর্ণ', anWhole: 'পুরো চালান', anPrint: '🖨 বিশ্লেষণ প্রিন্ট', anColItem: 'রং · আইটেম', anDays: 'দিন', vcode: 'ভেন্ডর কোড', supChallan: 'সাপ্লায়ার ও চালান', supPh: 'সাপ্লায়ার – খুঁজুন', whichPo: 'কোন ডিজাইন / PO?', designNo: 'ডিজাইন নং', suggested: 'এই ডিজাইনের PO', addEx: '＋ আইটেম যোগ করুন', exHint: 'এসেছে, PO-তে নেই', exItem: 'যে আইটেম এল', qtyL: 'পরিমাণ', rateL: 'দাম ₹', pickHint: 'ডিজাইন, PO বা সাপ্লায়ার লিখুন। তার PO এখানে দেখাবে।', openN: 'একসাথে নিন', notePhoto: 'নোট ও ছবি', exTitle: 'অতিরিক্ত আইটেম', savedSome: 'এ পর্যন্ত সেভ:', bef: 'আগে', nowS: 'এখন' },
};
// issue types for "Received with Issue" (value in English, shown in the person's language)
// 10 Dec: saved with the same six words as the line screen (ISSUE_TYPES); shown in the person's language
const ISSUE_SAVE = ['Wrong Colour', 'Wrong Size', 'Wrong Item', 'Damaged', 'Quality Issue', 'Other'];
const ISSUES = { en: ['Wrong colour', 'Wrong size', 'Wrong item', 'Damaged', 'Quality not OK', 'Other'],
  hi: ['गलत रंग', 'गलत साइज़', 'गलत आइटम', 'खराब / फटा', 'क्वालिटी ठीक नहीं', 'और कुछ'],
  bn: ['ভুল রং', 'ভুল সাইজ', 'ভুল আইটেম', 'নষ্ট / ছেঁড়া', 'কোয়ালিটি ঠিক নয়', 'অন্য কিছু'] };
const L = pick(W);
const numClean = (v) => { const s = String(v ?? '').replace(/[^0-9.]/g, ''), i = s.indexOf('.'); return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, ''); };   // audit #35: digits and one dot only
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dmy = (d) => fmtDate(d);
const n2 = fmtNum;
// ordered vs received price on a GRN line: blank box = "Ordered ₹X" (no change); a typed price shows the gap, red if higher, green if lower
const priceCmp = (l, entered) => { if (!l || l.rate == null) return ''; const e = String(entered == null ? '' : entered).trim();
  if (!e) return `<span class="muted">${L('ordered')} ₹${n2(l.rate)}</span>`;
  const d = Number(e) - Number(l.rate), c = d > 0 ? 'var(--red)' : d < 0 ? 'var(--green)' : 'var(--mute)';
  return `${L('ordered')} ₹${n2(l.rate)} → ₹${n2(e)} <b style="color:${c}">(${d === 0 ? L('same') : (d > 0 ? '+' : '−') + '₹' + n2(Math.abs(d))})</b>`; };

let S = null, root = null, data = null, onBack = null, onSaved = null, OPT = {};
const fresh = () => ({ po: '', pos: [], sel: [], done: [], supOpen: false, q: '', sup: '', date: todayIST(), challan: '', challanDate: todayIST(), lines: {}, extras: [], note: '', photo: '', dup: null, saving: false, saved: null, err: '', pdfBusy: false });

/** POs that still have pending goods, newest first (one button each) */
export function openPos(d, q = '', sup = '') {
  const by = {};
  (d.lines || []).filter((l) => l.pend > 0).forEach((l) => {
    if (sup && !String(l.sup || '').toLowerCase().includes(sup)) return;
    if (q && ![l.po, l.sup, l.design, l.item].join(' ').toLowerCase().includes(q)) return;
    const g = (by[l.po] = by[l.po] || { po: l.po, sup: l.sup, date: l.date, n: 0 }); g.n++;
  });
  return Object.values(by).sort((a, b) => (a.date < b.date ? 1 : -1));
}
/** the body the server expects (live receiveGRN p) */
export function grnPayload(st, ids) {
  const keep = ids ? (id) => ids.has(id) : () => true;   // several POs in one go: only this PO's lines travel in its own save
  return { po: st.po, date: st.date, challan: st.challan, challanDate: st.challanDate, confirmDup: !!st.confirmDup, remark: st.note || '', photo: st.photo || '',
    lines: Object.keys(st.lines).filter(keep).map((id) => { const x = st.lines[id];
      return { lineId: id, qty: x.qty || '0', rate: (String(x.rate == null ? '' : x.rate).trim() || null), issue: !!x.issue, issueType: x.issue ? x.itype || '' : '', what: x.issue ? (x.what || '').trim() : '', closeShort: !!x.rest }; })
      .filter((x) => Number(x.qty) > 0 || x.closeShort),
    extras: (st.extras || []).filter((e) => (!e.po || !st.po || e.po === st.po) && String(e.item || '').trim() && Number(e.qty) > 0).map((e) => ({ design: (e.design || '').trim(), colour: (e.colour || '').trim(), item: (e.item || '').trim(), uom: e.uom || 'PCS', qty: String(e.qty), rate: (String(e.rate == null ? '' : e.rate).trim() || null) })) };
}
/** the GRN page (live buildGRNHtml_) with its own look; shown on the screen, printed, or made into a PDF */
export function grnSlip(r) { return `<div class="slip" style="padding:0;overflow-x:auto"><style>${GRN_DOC_CSS}</style>${grnDocHtml(r)}</div>`; }
// B1: from a just-saved GRN, gather the lot-order fabric to hand to Production (design → colours → received metres + PO lot pieces).
// Only colours the PO carries lot pieces for, and only fabric lines (not the PCS "main" count), cross over. Returns null if nothing applies.
const b1Key = (s) => String(s ?? '').trim().toLowerCase();
export function b1From(r, lines) {
  if (!r || !r.po) return null;
  const lotPcsByColour = {};
  (lines || []).filter((l) => l.po === r.po && Number(l.lotPcs) > 0).forEach((l) => {
    const k = b1Key(l.colour); lotPcsByColour[k] = Math.max(lotPcsByColour[k] || 0, Number(l.lotPcs) || 0);
  });
  const byDesign = {};
  (r.entries || []).forEach((e) => {
    if (!(Number(e.qty) > 0)) return;
    if (String(e.uom || '').toUpperCase() === 'PCS') return;   // the PCS "main" line is the lot count, not fabric to give
    const ck = b1Key(e.colour), lp = lotPcsByColour[ck];
    if (!(lp > 0) || !e.design) return;                        // only lot-order colours of a design
    const d = (byDesign[e.design] = byDesign[e.design] || { design: e.design, colours: {} });
    const c = (d.colours[ck] = d.colours[ck] || { colour: e.colour, lotPcs: lp, fabrics: [] });
    c.fabrics.push({ item: e.item, metres: String(e.qty), uom: e.uom || 'MTR' });
  });
  const designs = Object.values(byDesign).map((d) => ({ design: d.design, colours: Object.values(d.colours) })).filter((d) => d.colours.length);
  return designs.length ? { src: 'b1', po: r.po, designs } : null;
}

// ── Receipt analysis (Ankit 31 Dec 2026): grouped Design → Colour → item; ordered vs received (qty & rate), difference, late, extra.
// Computed at SAVE time from the PO lines (pre-refresh rec = received before this challan) + what was typed now. Printable to hand the supplier.
const dayDiff = (a, b) => { try { const n = Math.round((new Date(b) - new Date(a)) / 86400000); return isFinite(n) ? n : null; } catch { return null; } };
const dotColour = (name) => { const s = String(name || ''); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return `hsl(${h % 360} 52% 55%)`; };
export function grnAnalysis(lines, entered, cameDate, po, rates) {
  const designs = [], di = {}; let tRec = 0, tExtra = 0, tShort = 0, tExcess = 0, maxLate = 0;
  (lines || []).filter((l) => l.po === po && Number((entered[l.id] || {}).qty) > 0).forEach((l) => {
    const now = Number(entered[l.id].qty) || 0, nowRate = Number(entered[l.id].rate) || Number(l.rate) || 0;
    const ordered = Number(l.qty) || 0, ordRate = Number(l.rate) || 0, prev = Number(l.rec) || 0, total = prev + now;
    const qDiff = total - ordered, rDiff = rates ? nowRate - ordRate : 0, extra = rates ? now * Math.max(0, rDiff) : 0;
    const late = l.exp ? dayDiff(l.exp, cameDate) : null;
    tRec += now; tExtra += extra; if (qDiff > 0) tExcess += qDiff; if (qDiff < 0) tShort += -qDiff; if (late != null && late > maxLate) maxLate = late;
    const dk = String(l.design || '').toUpperCase();
    if (!(dk in di)) { di[dk] = designs.length; designs.push({ design: l.design, late, cols: [], ci: {} }); }
    const g = designs[di[dk]], ck = String(l.colour || '').toUpperCase();
    if (late != null && (g.late == null || late > g.late)) g.late = late;
    if (!(ck in g.ci)) { g.ci[ck] = g.cols.length; g.cols.push({ colour: l.colour, items: [] }); }
    g.cols[g.ci[ck]].items.push({ item: l.item, ordered, ordRate, prev, now, nowRate, qDiff, rDiff, extra });
  });
  return { designs, tRec, tExtra, tShort, tExcess, maxLate, rates: !!rates };
}
const GAN_CSS = `.gan{font-family:var(--sans,sans-serif);color:var(--ink,#14211E);background:#fff;border:1px solid var(--edge,#DCD9CA);border-radius:12px;overflow:hidden;margin-top:10px}
.gan-top{display:flex;align-items:center;gap:9px;padding:11px 13px;border-bottom:1px solid var(--edge,#DCD9CA)}
.gan-logo{height:26px}.gan-ttl{font-weight:800;font-size:14px;color:var(--red,#A8322A)}
.gan-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:7px;padding:11px 13px}
.gan-tiles>div{border:1px solid var(--edge,#DCD9CA);border-radius:10px;padding:8px 6px;text-align:center}
.gan-tiles b{font-size:16px;font-weight:800;color:var(--red,#A8322A);display:block}.gan-tiles small{font-size:9px;color:var(--mute,#56645F)}
.gan-up{color:var(--red,#A8322A);font-weight:700}.gan-dn{color:var(--green,#1B6E45);font-weight:700}
.gan-d{border:1px solid var(--edge,#DCD9CA);border-radius:10px;margin:0 13px 10px}
.gan-dh{display:flex;align-items:center;gap:8px;background:var(--ivory,#F6F2E8);border-bottom:1px solid var(--edge,#DCD9CA);padding:7px 11px;font-size:13px}
.gan-late{margin-left:auto;font-size:9.5px;font-weight:800;color:var(--red,#A8322A);background:var(--red-soft,#F8E6E3);border-radius:999px;padding:2px 8px}
.gan-c{padding:7px 11px;border-bottom:1px dashed var(--tint,#F1EDE2)}.gan-c:last-child{border-bottom:0}
.gan-ch{display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:4px}
.gan-dot{width:11px;height:11px;border-radius:50%}
.gan-t{width:100%;border-collapse:collapse;font-size:11px}
.gan-t th{font-size:9px;color:var(--mute,#56645F);text-align:right;padding:4px 5px;border-bottom:1px solid var(--edge,#DCD9CA);font-weight:800}
.gan-t th:first-child{text-align:left}
.gan-t td{text-align:right;padding:6px 5px;border-bottom:1px solid var(--ivory,#F6F2E8)}.gan-t td:first-child{text-align:left;font-weight:600}
.gan-ex{font-size:10px;font-weight:800;color:var(--red,#A8322A);background:var(--red-soft,#F8E6E3);border-radius:999px;padding:1px 7px}
.gan-sh{font-size:10px;font-weight:800;color:var(--info,#3F5566);background:var(--info-soft,#ECEFF2);border-radius:999px;padding:1px 7px}
.gan-ok{font-size:10px;font-weight:800;color:var(--green,#1B6E45);background:var(--green-soft,#E2F1E8);border-radius:999px;padding:1px 7px}
.gan-whole{margin:0 13px 12px;padding:10px 12px;background:var(--red,#A8322A);color:#fff;border-radius:10px;font-size:12px}`;
export function analysisHtml(a) {
  if (!a || !a.designs || !a.designs.length) return '';
  const money = (v) => '₹' + n2(Math.round(v));
  const qchip = (q) => q > 0 ? `<span class="gan-ex">${L('anExcess')} +${q}</span>` : q < 0 ? `<span class="gan-sh">${L('anShort')} ${-q}</span>` : `<span class="gan-ok">${L('anDone')}</span>`;
  const lateTxt = (v) => v == null ? '' : v > 0 ? `${v} ${L('anDays')} ${L('anLate').toLowerCase()}` : L('anDone');
  const designs = a.designs.map((g) => `<div class="gan-d">
    <div class="gan-dh"><b>${esc(g.design)}</b>${g.late != null && g.late > 0 ? `<span class="gan-late">${lateTxt(g.late)}</span>` : ''}</div>
    ${g.cols.map((c) => `<div class="gan-c"><div class="gan-ch"><i class="gan-dot" style="background:${dotColour(c.colour)}"></i><b>${esc(fmtName(c.colour))}</b></div>
      <table class="gan-t"><tr><th>${L('item')}</th><th>${L('ordered')}</th><th>${L('anRecd')}</th><th>${L('anDiff')}</th>${a.rates ? `<th>${L('anExtra')}</th>` : ''}</tr>
      ${c.items.map((it) => `<tr><td>${esc(fmtName(it.item))}</td>
        <td>${it.ordered}${a.rates && it.ordRate ? ' · ₹' + n2(it.ordRate) : ''}</td>
        <td>${it.now}${a.rates && it.nowRate ? ' · ₹' + n2(it.nowRate) : ''}</td>
        <td>${qchip(it.qDiff)}${a.rates && it.rDiff ? ` <span class="${it.rDiff > 0 ? 'gan-up' : 'gan-dn'}">${it.rDiff > 0 ? '▲₹' + n2(it.rDiff) : '▼₹' + n2(-it.rDiff)}</span>` : ''}</td>
        ${a.rates ? `<td>${it.extra ? '<span class="gan-up">+' + money(it.extra) + '</span>' : '—'}</td>` : ''}</tr>`).join('')}
      </table></div>`).join('')}
  </div>`).join('');
  return `<div class="gan"><style>${GAN_CSS}</style>
    <div class="gan-top"><img src="./ruh-logo.png" alt="Ruh" class="gan-logo"><div class="gan-ttl">${L('anTitle')}</div></div>
    <div class="gan-tiles"><div><b>${a.tRec}</b><small>${L('anRecd')}</small></div>${a.rates ? `<div><b class="gan-up">+${money(a.tExtra)}</b><small>${L('anExtra')}</small></div>` : ''}<div><b>${a.tShort}</b><small>${L('anShort')}</small></div><div><b>${a.tExcess}</b><small>${L('anExcess')}</small></div></div>
    ${designs}
    <div class="gan-whole"><b>${L('anWhole')}:</b> ${L('anRecd')} ${a.tRec} · ${L('anShort')} ${a.tShort} · ${L('anExcess')} ${a.tExcess}${a.rates ? ' · ' + L('anExtra') + ' +' + money(a.tExtra) : ''}${a.maxLate ? ' · ' + a.maxLate + ' ' + L('anDays') + ' ' + L('anLate').toLowerCase() : ''}</div>
  </div>`;
}
function printAnalysis(a) {
  const html = [].concat(a || []).map(analysisHtml).join(''); if (!html) return;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f); const d = f.contentDocument;
  d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><base href="${location.origin}/"><style>${printFoot().page}body{margin:0;font-family:sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.gan{border:0;margin:0}</style></head><body>${html}</body></html>`); d.close();
  const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } setTimeout(() => f.remove(), 1200); };
  f.onload = go; setTimeout(go, 400);
}
// Receive entry (Ankit 31 Dec, mock match): colour-wise, each item showing Ordered · Already came · Now (qty + rate) as three tiles.
const GRN_ORD_CSS = `.rblk{display:grid;gap:0;padding:14px}
.rblkh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rblkh .rttl{font-weight:800;font-size:13px;color:var(--maroon,var(--maroon-deep))}
.rblkh .rpo{font-weight:800;font-size:16px}.rblkh .rmeta{color:var(--faint);font-size:12px}
.rblkh .chip{margin-left:auto}
.rsum{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:10px}
.rsum>div{background:var(--ivory);border:1px solid var(--sand,var(--edge-soft));border-radius:10px;padding:8px 10px;min-width:0}
.rsum small{display:block;font-size:10px;font-weight:700;color:var(--faint);margin-bottom:2px}
.rsum b{font-size:13.5px;font-family:var(--sans);overflow-wrap:anywhere}
.rsum input{width:100%;box-sizing:border-box;min-height:40px;margin-top:2px;font-size:14px}
.rhelp{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.rdone{background:var(--info-soft);color:var(--green-2);border-radius:10px;padding:9px 12px;font-weight:700;font-size:13px}
.rcol{background:var(--ivory);border:1px solid var(--sand,var(--edge-soft));border-left:5px solid var(--cc,var(--edge-soft));border-radius:12px;padding:12px;margin-top:12px}
.rcolh{display:flex;align-items:center;gap:7px}
.rcol .cdot{width:13px;height:13px;border-radius:50%;flex:none;border:1px solid rgba(0,0,0,.12)}
.rcol .cname{font-weight:800;font-size:13.5px}
.ritemb{background:var(--card);border:1px solid var(--line,var(--edge-soft));border-radius:11px;padding:10px;margin-top:9px}
.ritem{display:flex;gap:9px;align-items:flex-start}
.ritem .rthumb{width:38px;height:48px;border-radius:7px;flex:none;object-fit:cover}
.ritem b{font-size:13px}.ritem .gsub{color:var(--faint);display:block;font-size:11px}
.ritem .gvc{max-width:200px;width:100%;border:1.4px solid var(--line,var(--edge-soft));background:var(--card);border-radius:9px;padding:6px 9px;font-size:12px;margin-top:5px;font-family:inherit}
.r3{display:grid;grid-template-columns:1fr 1fr 1.35fr;gap:7px;margin-top:9px;align-items:stretch}
.rc{background:var(--ivory);border:1px solid var(--line,var(--edge-soft));border-radius:10px;padding:8px 6px;text-align:center;min-width:0}
.rc.now{background:var(--card);border-color:var(--maroon,var(--maroon-deep));text-align:left;padding:8px}
.rcl{display:block;font-size:9.5px;color:var(--faint);font-weight:800;letter-spacing:.2px;margin-bottom:4px}
.rc.now .rcl{color:var(--maroon,var(--maroon-deep));text-align:center}
.rc b{font-size:15px;display:block;line-height:1.1}.rc small{font-size:10.5px;color:var(--faint)}
.nf{display:block;margin-top:5px}.nf>span{display:block;font-size:10px;font-weight:700;color:var(--ink-2);margin-bottom:2px}
.rc.now .nowin{width:100%;border:1.6px solid var(--maroon,var(--maroon-deep));background:var(--card);border-radius:8px;padding:7px 4px;font-size:15px;text-align:center;font-weight:700;font-family:inherit}
.rc.now .ratein{width:100%;border:1.4px solid var(--line,var(--edge-soft));background:var(--card);border-radius:8px;padding:6px 4px;font-size:13px;text-align:center;font-family:inherit}
.rbtns2{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}.rbtns2 .chip{padding:5px 11px;font-size:11px}
.r-iss{display:grid;gap:6px;margin-top:6px}.r-iss select,.r-iss input{font-size:12px;padding:6px}
.additem{margin-top:10px;font-size:12.5px;color:var(--maroon,var(--maroon-deep));font-weight:700;border:1px dashed var(--maroon,var(--maroon-deep));border-radius:10px;padding:9px 10px;text-align:center;background:var(--card);width:100%;font-family:inherit;cursor:pointer}
.exbox{background:var(--card);border:1px dashed var(--maroon,var(--maroon-deep));border-radius:11px;padding:10px;margin-top:9px}
.exh{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;color:var(--maroon,var(--maroon-deep))}
.exf{display:block;margin-top:6px;min-width:0}.exf>span{display:block;font-size:10px;font-weight:700;color:var(--ink-2);margin-bottom:2px}
.exf input{width:100%;border:1.4px solid var(--line,var(--edge-soft));background:var(--card);border-radius:9px;padding:8px;font-size:13px;font-family:inherit}
.ex2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ex2 input{text-align:center}
.exx{width:28px;height:28px;border-radius:50%;border:none;background:var(--edge);color:var(--ink-2);font-size:12px;cursor:pointer}
.ctab{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.ctab th{font-size:10.5px;font-weight:700;color:var(--faint);text-align:right;padding:5px 6px;background:var(--ivory)}.ctab th:first-child{text-align:left}
.ctab td{padding:6px;border-top:1px solid var(--line);text-align:right;vertical-align:middle}.ctab td:first-child{text-align:left;overflow-wrap:anywhere}
.ctab td small{display:block;font-size:10.5px;color:var(--faint)}
.ctab .cq{width:56px;border:1.6px solid var(--maroon);background:var(--card);border-radius:8px;padding:6px 3px;font-size:14px;text-align:center;font-weight:700;font-family:inherit;min-height:34px}
.ctab .cq.cr{border-color:var(--line);font-weight:400}.ctab .cmore{border:0;background:none;color:var(--faint);min-height:28px;padding:0 6px;cursor:pointer}
.ctab tr.cx td{text-align:left;background:var(--ivory)}`;
// Block 2 pick list (Ankit 31 Dec night): nothing listed until a design / PO / supplier is typed; then its POs drop down, tick one or more.
const PICK_CSS = `.pickhint{color:var(--faint);font-size:12.5px;margin:8px 0 0}
.polist{margin-top:6px;border:1.4px solid var(--line,var(--edge-soft));border-radius:12px;background:var(--card);max-height:330px;overflow:auto;box-shadow:0 8px 18px -12px rgba(34,27,24,.35)}
.porow{display:flex;align-items:center;gap:10px;border:0;border-bottom:1px solid var(--line,var(--edge-soft));padding:11px;cursor:pointer;background:var(--card);width:100%;text-align:left;font-family:inherit}
.polist .porow:last-child{border-bottom:0}
.porow.on{background:var(--ivory)}
.porow .pbox{width:22px;height:22px;border-radius:6px;border:2px solid var(--faint);flex:none;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:var(--on-brand)}
.porow.on .pbox{background:var(--maroon,var(--maroon-deep));border-color:var(--maroon,var(--maroon-deep))}
.porow.nopo{border:1.4px dashed var(--maroon,var(--maroon-deep));border-radius:12px;margin-top:10px;background:var(--ivory)}
.porow .pometa{flex:1;min-width:0}.porow .pometa b{font-size:14px}.porow .pometa small{color:var(--faint)}
.poor{display:flex;align-items:center;gap:8px;color:var(--faint);font-size:11px;margin-top:12px}.poor:before,.poor:after{content:"";flex:1;border-top:1px solid var(--line,var(--edge-soft))}`;
// Challan card (challan no. + date first, goods-came below). Ankit 31 Dec: filled FIRST, before the PO is chosen.
const challanCard = () => card('g-ch', 'inbox', L('challanT'), `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">
    <span><label class="label">${L('challan')} <span style="color:var(--red)">*</span></label><input id="gc" maxlength="40" autocapitalize="characters" placeholder="SB/245" value="${esc(S.challan)}"></span>
    <span><label class="label">${L('challanDate')} <span style="color:var(--red)">*</span></label><input id="gcd" type="date" max="${todayIST()}" value="${esc(S.challanDate)}"></span>
    <span><label class="label">${L('date')} <span style="color:var(--red)">*</span></label><input id="gd" type="date" max="${todayIST()}" value="${esc(S.date)}"></span></div>`).html;
// live receipt analysis for every chosen PO (only the ones with a quantity typed)
const anaList = (pos, lines, rates) => pos.map((po) => { try { return grnAnalysis(lines, S.lines, S.date, po, rates); } catch (e) { return null; } }).filter((a) => a && a.designs.length);
const anaLive = (pos, lines, rates) => { const anyQ = Object.values(S.lines).some((x) => String(x.qty == null ? '' : x.qty).trim() !== ''); if (!anyQ) return '';
  const l = anaList(pos, lines, rates); return l.length ? l.map(analysisHtml).join('') + `<button type="button" id="ganp" class="big noprint" style="width:100%;margin-top:6px">${L('anPrint')}</button>` : ''; };
function draw() {
  setTitle('PO', 'Receive goods');
  let body;
  if (S.saved) {
    const all = S.done && S.done.length ? S.done : [S.saved];   // several POs on one challan: one GRN each, shown one after the other
    body = all.map((r, i) => { const b1 = b1From(r, data.lines), x = i ? String(i) : '';
      return `<div class="noprint" style="color:var(--green);font-weight:600">✓ ${L('saved')}${r.held ? ` · ${r.held} ${L('held')}` : ''}${r.shortRequests ? ` · ${r.shortRequests} ${L('shortReq')}` : ''}</div>${grnSlip(r)}
      ${r.analysis && r.analysis.designs.length ? analysisHtml(r.analysis) + `<button id="gan${x}" class="big noprint" style="width:100%">${L('anPrint')}</button>` : ''}
      ${!i && S.photo ? `<img class="noprint" id="gph" src="${S.photo}" alt="" style="max-width:120px;max-height:120px;border-radius:8px;cursor:zoom-in">` : ''}
      ${b1 ? `<button id="gprod${x}" class="btn-main big noprint" style="width:100%">${L('toProd')}</button><p class="muted noprint" style="margin:-4px 0 6px;font-size:12px">${esc(L('toProdTip'))}</p>` : ''}
      <button id="gpdf${x}" class="${b1 ? '' : 'btn-main '}big noprint" style="width:100%" ${S.pdfBusy ? 'disabled' : ''}>${S.pdfBusy ? L('making') : L('pdf')}</button>`; }).join('') + `
      ${OPT.billBtn ? `<button id="gbill" class="btn-main big noprint" style="width:100%">${esc(OPT.billBtn.label)}</button>` : ''}<button id="gp" class="big noprint" style="width:100%">${L('print')}</button><button id="gn" class="big noprint" style="width:100%">${L('another')}</button>`;
  } else if (!S.po) {
    const supF = (S.sup || '').trim().toLowerCase(), qF = (S.q || '').trim().toLowerCase(), sel = S.sel || [];
    const every = openPos(data, '', ''), showList = !!(supF || qF) || every.length <= 8;   // a long list never opens by itself: type first
    const match = showList ? openPos(data, qF, supF).slice(0, 40) : [];
    const rows = [...every.filter((p) => sel.includes(p.po) && !match.some((m) => m.po === p.po)), ...match];
    // supplier drop list (Ankit 31 Dec night): suppliers that have goods pending, with how many POs; tap one to choose it
    const supCnt = {}; every.forEach((p) => { if (p.sup) supCnt[p.sup] = (supCnt[p.sup] || 0) + 1; });
    const supAll = Object.keys(supCnt).sort((a, b) => a.localeCompare(b)), supExact = supAll.some((n) => n.toLowerCase() === supF);
    const supOpts = supExact ? [] : (supF ? supAll.filter((n) => n.toLowerCase().includes(supF)) : (S.supOpen ? supAll : []));   // ticked POs stay on top while searching for the next one
    body = `<style>${PICK_CSS}</style>
      ${card('g-s1', 'inbox', L('supChallan'), `<span><label class="label">${L('supplier')}</label><input id="gsup" autocapitalize="characters" autocomplete="off" placeholder="${L('supPh')}" value="${esc(S.sup)}"></span>
        ${supOpts.length ? `<div class="polist" style="max-height:250px">${supOpts.map((n) => `<button class="porow" data-supick="${esc(n)}"><span class="pometa"><b>${esc(fmtName(n))}</b><br><small>${supCnt[n]} ${L('po')}</small></span></button>`).join('')}</div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:8px">
          <span><label class="label">${L('challan')} <span style="color:var(--red)">*</span></label><input id="gc" maxlength="40" autocapitalize="characters" placeholder="SB/245" value="${esc(S.challan)}"></span>
          <span><label class="label">${L('challanDate')} <span style="color:var(--red)">*</span></label><input id="gcd" type="date" max="${todayIST()}" value="${esc(S.challanDate)}"></span>
          <span><label class="label">${L('date')} <span style="color:var(--red)">*</span></label><input id="gd" type="date" max="${todayIST()}" value="${esc(S.date)}"></span></div>`).html}
      ${card('g-s2', 'file', L('whichPo'), `<span><label class="label">${L('designNo')}</label><input id="gq" placeholder="${L('search')}" value="${esc(S.q)}"></span>
        ${rows.length ? `<div class="polist">${rows.map((p) => { const on = sel.includes(p.po); return `<button class="porow${on ? ' on' : ''}" data-po="${esc(p.po)}"><span class="pbox" data-pick="${esc(p.po)}">${on ? '✓' : ''}</span><span class="pometa"><b>${esc(p.po)}</b> · ${esc(fmtName(p.sup))} · ${dmy(p.date)}<br><small>${p.n} ${L('pend')}</small></span></button>`; }).join('')}</div>` : ''}
        ${showList ? (rows.length ? '' : `<p class="muted">${L('none')}</p>`) : `<p class="pickhint">${L('pickHint')}</p>`}
        ${sel.length ? `<button id="gnext" class="btn-main big" style="width:100%;margin-top:10px">${L('openN')} · ${sel.length} ${L('po')}</button>` : ''}
        <button class="porow nopo" id="gnopo"><span class="pometa"><b>${L('noPo')}</b><br><small class="muted">${L('noPoH')}</small></span></button>`).html}`;
  } else {
    const pos = S.pos && S.pos.length ? S.pos : [S.po];
    const lines = (data.lines || []).filter((l) => pos.includes(l.po) && l.pend > 0), iss = ISSUES[lang()] || ISSUES.en;
    const sups = [...new Set(lines.map((l) => l.sup).filter(Boolean))];
    const showPrice = data.rates !== false;   // the received-price box + compare only show to people with the rates tick
    const itemHtml = (l) => { const x = S.lines[l.id] || {}, ph = photoFor(l);
      return `<div class="ritemb"><div class="ritem">${ph ? `<img class="rthumb" src="${esc(ph)}" alt="" loading="lazy" data-lb="1">` : ''}<div style="min-width:0"><b>${esc(l.design)} · ${esc(fmtName(l.item))}</b>
          <input class="gvc" data-gvc="${esc(l.id)}" maxlength="40" autocapitalize="characters" placeholder="${esc(l.vendorCode ? l.vendorCode : L('vcode'))}" value="${esc(x.vcode != null ? x.vcode : (l.vendorCode || ''))}">
          ${l.remark ? `<div class="gsub" style="margin-top:3px">${L('remark')}: ${esc(l.remark)}</div>` : ''}</div></div>
        <div class="r3">
          <div class="rc"><span class="rcl">${L('ordered')}</span><b>${n2(l.qty)}</b><small>${showPrice && l.rate != null ? '₹' + n2(l.rate) : esc(unitText(l.uom))}</small></div>
          <div class="rc"><span class="rcl">${L('already')}</span><b>${l.rec ? n2(l.rec) : '—'}</b><small>${L('waiting')} ${n2(l.pend)}</small></div>
          <div class="rc now"><span class="rcl">${L('got')}</span><label class="nf"><span>${L('qtyL')}</span><input class="nowin" inputmode="decimal" placeholder="0" data-gq="${esc(l.id)}" value="${esc(x.qty || '')}"></label>${showPrice ? `<label class="nf"><span>${L('rateL')}</span><input class="ratein" inputmode="decimal" placeholder="${l.rate != null ? n2(l.rate) : '0'}" data-gp="${esc(l.id)}" value="${esc(x.rate || '')}"></label>` : ''}</div>
        </div>
        <div class="rbtns2"><button class="chip ${x.issue ? 'on' : ''}" data-gi="${esc(l.id)}">${L('problem')}</button><button class="chip ${x.rest ? 'on' : ''}" data-gr="${esc(l.id)}">${L('rest')}</button></div>
        ${x.issue ? `<div class="r-iss"><select data-gt="${esc(l.id)}"><option value="">${esc(L('what'))}…</option>${ISSUE_SAVE.map((v, j) => `<option value="${esc(v)}" ${x.itype === v ? 'selected' : ''}>${esc(iss[j])}</option>`).join('')}</select><input maxlength="120" data-gw="${esc(l.id)}" placeholder="${esc(L('came'))}" value="${esc(x.what || '')}"></div>` : ''}</div>`; };
    // compact rows (New entry, 1 Jan 2027, Ankit's approved compact layout): one row per item — Ordered · Before · Now · Rate.
    // "⋯" on a row opens the same vendor code, Problem? and Rest will not come as the full layout. Only when opened from New entry.
    const cRow = (l) => { const x = S.lines[l.id] || {}, more = (S.more && S.more[l.id]) || x.issue || x.rest;
      return `<tr><td><b>${esc(fmtName(l.item))}</b><button class="cmore" data-gm="${esc(l.id)}" aria-label="more">⋯</button></td>
        <td>${n2(l.qty)}<small>${showPrice && l.rate != null ? '₹' + n2(l.rate) : esc(unitText(l.uom))}</small></td><td>${l.rec ? n2(l.rec) : '—'}</td>
        <td><input class="cq" inputmode="decimal" placeholder="0" data-gq="${esc(l.id)}" value="${esc(x.qty || '')}"></td>
        ${showPrice ? `<td><input class="cq cr" inputmode="decimal" placeholder="${l.rate != null ? n2(l.rate) : '—'}" data-gp="${esc(l.id)}" value="${esc(x.rate || '')}"></td>` : ''}</tr>
        ${more ? `<tr class="cx"><td colspan="${showPrice ? 5 : 4}"><input class="gvc" data-gvc="${esc(l.id)}" maxlength="40" autocapitalize="characters" placeholder="${esc(l.vendorCode ? l.vendorCode : L('vcode'))}" value="${esc(x.vcode != null ? x.vcode : (l.vendorCode || ''))}">
          <div class="rbtns2"><button class="chip ${x.issue ? 'on' : ''}" data-gi="${esc(l.id)}">${L('problem')}</button><button class="chip ${x.rest ? 'on' : ''}" data-gr="${esc(l.id)}">${L('rest')}</button></div>
          ${x.issue ? `<div class="r-iss"><select data-gt="${esc(l.id)}"><option value="">${esc(L('what'))}…</option>${ISSUE_SAVE.map((v, j) => `<option value="${esc(v)}" ${x.itype === v ? 'selected' : ''}>${esc(iss[j])}</option>`).join('')}</select><input maxlength="120" data-gw="${esc(l.id)}" placeholder="${esc(L('came'))}" value="${esc(x.what || '')}"></div>` : ''}</td></tr>` : ''}`; };
    const compactHtml = (rows) => `<table class="ctab"><tr><th>${L('item')}</th><th>${L('ordered')}</th><th>${L('bef')}</th><th>${L('nowS')}</th>${showPrice ? `<th>${L('rateL')}</th>` : ''}</tr>${rows.map(cRow).join('')}</table>`;
    const exHtml = (e) => `<div class="exbox"><div class="exh"><span>${L('exTitle')}</span><button class="exx" data-exx="${esc(e.id)}" aria-label="${L('rm')}">✕</button></div>
        <label class="exf"><span>${L('item')}</span><input data-exi="${esc(e.id)}" list="gexitems" autocomplete="off" placeholder="${L('exItem')}" value="${esc(e.item || '')}"></label>
        <div class="ex2"><label class="exf"><span>${L('qtyL')}</span><input inputmode="decimal" data-exq="${esc(e.id)}" placeholder="0" value="${esc(e.qty || '')}"></label>${showPrice ? `<label class="exf"><span>${L('rateL')}</span><input inputmode="decimal" data-exr="${esc(e.id)}" placeholder="0" value="${esc(e.rate || '')}"></label>` : ''}</div></div>`;
    // one block per PO (like New PO), one box per colour inside it, one white panel per item (Ankit 31 Dec night: nothing may merge)
    const poHtml = (po) => { const pl = lines.filter((l) => l.po === po), h = pl[0] || {}, byCol = {};
      pl.forEach((l) => { const ck = String(l.colour || '').toUpperCase(); (byCol[ck] = byCol[ck] || { colour: l.colour, rows: [], lot: 0 }); byCol[ck].rows.push(l); byCol[ck].lot = Math.max(byCol[ck].lot, Number(l.lotPcs) || 0); });
      return `<div class="card blk rblk" data-rpo="${esc(po)}"><div class="rblkh"><span class="rpo">${L('po')} ${esc(po)}</span><span class="rmeta">${dmy(h.date)}${sups.length > 1 ? ' · ' + esc(fmtName(h.sup)) : ''}</span></div>
        ${Object.values(byCol).map((g) => `<div class="rcol" style="--cc:${dotColour(g.colour)}">
          <div class="rcolh"><span class="cdot" style="background:${dotColour(g.colour)}"></span><span class="cname">${esc(fmtName(g.colour) || '—')}${g.lot > 0 ? ' · ' + n2(g.lot) + ' pcs' : ''}</span></div>
          ${OPT.compact ? compactHtml(g.rows) : g.rows.map(itemHtml).join('')}
          ${(S.extras || []).filter((e) => (e.po || po) === po && String(e.colour || '').toUpperCase() === String(g.colour || '').toUpperCase()).map(exHtml).join('')}
          <button class="additem" data-exadd="${esc(g.colour)}" data-expo="${esc(po)}">${L('addEx')} <small style="font-weight:400;opacity:.75">${L('exHint')}</small></button>
        </div>`).join('')}</div>`; };
    // the item list for an extra item (Ankit 31 Dec night): the same items as New PO, offered as a drop list while typing
    const exItems = (S.extras || []).length ? `<datalist id="gexitems">${[...new Set(((data.form || {}).items || []).map((x) => fmtName(x)).filter(Boolean))].map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>` : '';
    // 2 Jan 2027: no challan number typed on the first step (opened straight on a PO, "Came with no PO") → the boxes sit here, so staff need not tap "Change";
    // once shown they stay for this receipt
    const chHere = (S.chHere = !!S.chHere || !String(S.challan || '').trim());
    body = `<style>${GRN_ORD_CSS}</style>${exItems}
      ${S.done && S.done.length ? `<div class="rdone">✓ ${L('savedSome')} ${S.done.map((r) => esc(r.grn || r.po)).join(', ')}</div>` : ''}
      <div class="card blk rblk"><div class="rblkh"><span class="rttl">${L('supChallan')}</span><button class="chip" id="gchg2">${L('change')}</button></div>
        <div class="rsum"><div><small>${L('supplier')}</small><b>${esc(sups.map((x) => fmtName(x)).join(', ') || '—')}</b></div>${chHere ? `<div><small>${L('challan')} <span style="color:var(--red)">*</span></small><input id="gc" maxlength="40" autocapitalize="characters" placeholder="SB/245" value="${esc(S.challan)}"></div>
          <div><small>${L('challanDate')} <span style="color:var(--red)">*</span></small><input id="gcd" type="date" max="${todayIST()}" value="${esc(S.challanDate)}"></div>`
          : `<div><small>${L('challan')}</small><b data-sumch>${esc(S.challan || '—')}</b></div>
          <div><small>${L('challanDate')}</small><b data-sumcd>${S.challanDate ? dmy(S.challanDate) : '—'}</b></div>`}<div><small>${L('date')}</small><b>${S.date ? dmy(S.date) : '—'}</b></div></div></div>
      <div class="rhelp">${howTo(esc(L('howHelp')))}<button class="chip" id="gall">${L('everything')}</button></div>
      ${pos.map(poHtml).join('')}
      <div id="ganlive">${anaLive(pos, lines, showPrice)}</div>
      <div class="card blk rblk"><div class="rblkh"><span class="rttl">${L('notePhoto')}</span></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:8px"><span><label class="label">${L('note')}</label><input id="gnote" maxlength="200" value="${esc(S.note)}"></span>
      <span><label class="label">${L('photo')}</label>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${S.photo ? `<img id="gph" src="${S.photo}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:zoom-in">` : ''}
        <button class="chip" id="gcam">${L('cam')}</button><button class="chip" id="ggal">${L('gal')}</button>${S.photo ? `<button class="chip" id="grm">${L('rm')}</button>` : ''}</div></span></div></div>
      ${S.dup ? `<div class="card"><b>${L('dup')}</b><ul>${S.dup.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><button id="ga" class="btn-main big" style="width:100%">${L('saveAnyway')}</button></div>` : ''}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <div data-postick style="display:grid;grid-template-columns:1fr 2fr;gap:8px;position:sticky;bottom:0;z-index:4;background:var(--ivory,var(--ivory));padding:8px 0 calc(8px + env(safe-area-inset-bottom));box-shadow:0 -10px 14px -10px rgba(34,27,24,.18)"><button id="gchg" class="big">${L('change')}</button>
        <button id="gs" class="btn-main big" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button></div>`;
  }
  root.innerHTML = `<i hidden data-route="receive${S.po && !S.saved ? '/' + esc(encodeURIComponent(S.po)) : ''}"></i>${topBar({ titleHtml: L('title'), back: 'id="gb"', backLabel: L('back'), practice: poTest() })}
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${body}</main>`;
  fitGrnDoc(root);
  const $ = (s) => root.querySelector(s), on = (s, ev, f) => { const e = $(s); if (e) e[ev] = f; };
  on('#gb', 'onclick', async () => { if (S.po && !S.saved) { const dirty = !!(S.challan || S.note || S.photo || Object.values(S.lines).some((x) => x.qty || x.issue || x.rest)); if (!(await askLeave(dirty, root.querySelector('#gs')))) return; S = fresh(); draw(); } else onBack(); });
  root.querySelectorAll('[data-gsup]').forEach((b) => b.onclick = () => { const v = b.dataset.gsup; S.q = S.q.trim().toLowerCase() === v.toLowerCase() ? '' : v; draw(); });
  const gq = $('#gq'); if (gq) { gq.oninput = () => { const c = gq.selectionStart; S.q = gq.value; draw(); const n = $('#gq'); n.focus(); n.setSelectionRange(c, c); }; }
  root.querySelectorAll('[data-supick]').forEach((b) => b.onclick = () => { S.sup = b.dataset.supick; S.supOpen = false; draw(); });
  const gsup0 = $('#gsup'); if (gsup0) gsup0.onfocus = () => { if (S.supOpen) return; S.supOpen = true; draw(); const n = $('#gsup'); if (n) n.focus(); };
  const gsup = $('#gsup'); if (gsup) { gsup.oninput = () => { const c = gsup.selectionStart; S.sup = gsup.value; draw(); const n = $('#gsup'); if (n) { n.focus(); n.setSelectionRange(c, c); } }; }
  const tick = (po) => { S.sel = S.sel.includes(po) ? S.sel.filter((x) => x !== po) : [...S.sel, po]; draw(); };
  // tap a row = open that PO straight away; tap its box = tick it (then rows tick too) and "Receive together" opens them all
  root.querySelectorAll('[data-po]').forEach((b) => b.onclick = () => { const po = b.dataset.po; if (S.sel.length) return tick(po); S.po = po; S.pos = [po]; draw(); });
  root.querySelectorAll('[data-pick]').forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); tick(b.dataset.pick); });
  on('#gnext', 'onclick', () => { if (!S.sel.length) return; S.pos = S.sel.slice(); S.po = S.pos[0]; draw(); });
  // challan date starts as the "goods came on" date and follows it until it is changed by hand (Chrome test 23:55)
  on('#gd', 'onchange', (e) => { const follow = !S.challanDate || S.challanDate === S.date; S.date = e.target.value;
    if (follow) { S.challanDate = S.date; const c = root.querySelector('#gcd'); if (c) c.value = S.date; } });
  on('#gcd', 'onchange', (e) => { S.challanDate = e.target.value; });
  on('#gc', 'oninput', (e) => { S.challan = e.target.value.toUpperCase(); S.dup = null; });
  const L1 = (id) => (S.lines[id] = S.lines[id] || {});
  // live receipt analysis — recompute from the pending lines + what's been typed so far (Ankit 31 Dec: show it while entering, not only after Save)
  const curPos = () => (S.pos && S.pos.length ? S.pos : [S.po]);
  const curLines = () => (data.lines || []).filter((l) => curPos().includes(l.po) && l.pend > 0);
  const liveAna = () => anaList(curPos(), curLines(), data.rates !== false);
  const wireAna = () => { const p = root.querySelector('#ganp'); if (p) p.onclick = () => { try { printAnalysis(liveAna()); } catch (e) {} }; };
  const refreshAna = () => { const box = root.querySelector('#ganlive'); if (!box) return; box.innerHTML = anaLive(curPos(), curLines(), data.rates !== false); wireAna(); };
  wireAna();
  root.querySelectorAll('[data-gq]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); L1(e.dataset.gq).qty = e.value; refreshAna(); });
  root.querySelectorAll('[data-gp]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); const id = e.dataset.gp; L1(id).rate = e.value;
    const box = e.parentElement.querySelector('[data-gpd]'), l = (data.lines || []).find((x) => x.id === id); if (box && l) box.innerHTML = priceCmp(l, e.value); refreshAna(); });
  root.querySelectorAll('[data-gvc]').forEach((e) => e.oninput = () => { L1(e.dataset.gvc).vcode = e.value; });   // vendor code at receive (fill if unknown at PO)
  root.querySelectorAll('[data-gm]').forEach((b) => b.onclick = () => { S.more = S.more || {}; S.more[b.dataset.gm] = !S.more[b.dataset.gm]; draw(); });
  root.querySelectorAll('[data-gi]').forEach((b) => b.onclick = () => { const x = L1(b.dataset.gi); x.issue = !x.issue; draw(); });
  root.querySelectorAll('[data-gr]').forEach((b) => b.onclick = () => { const x = L1(b.dataset.gr); x.rest = !x.rest; draw(); });
  root.querySelectorAll('[data-gt]').forEach((e) => e.onchange = () => { L1(e.dataset.gt).itype = e.value; });
  root.querySelectorAll('[data-gw]').forEach((e) => e.oninput = () => { L1(e.dataset.gw).what = e.value; });
  // extras (Ankit 31 Dec): an item that came but was not on the PO — added per colour, saved via ruh_po_grn's extras path
  const EX = (id) => (S.extras || []).find((e) => e.id === id);
  root.querySelectorAll('[data-exadd]').forEach((b) => b.onclick = () => { const col = b.dataset.exadd, po = b.dataset.expo || S.po; const dl = (data.lines || []).find((l) => l.po === po && String(l.colour || '').toUpperCase() === String(col || '').toUpperCase()); S.extras.push({ id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), po, colour: col, design: dl ? dl.design : '', item: '', qty: '', rate: '', uom: 'PCS' }); draw(); });
  root.querySelectorAll('[data-exi]').forEach((e) => e.oninput = () => { const x = EX(e.dataset.exi); if (x) x.item = e.value; });
  root.querySelectorAll('[data-exq]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); const x = EX(e.dataset.exq); if (x) x.qty = e.value; });
  root.querySelectorAll('[data-exr]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); const x = EX(e.dataset.exr); if (x) x.rate = e.value; });
  root.querySelectorAll('[data-exx]').forEach((b) => b.onclick = () => { S.extras = (S.extras || []).filter((e) => e.id !== b.dataset.exx); draw(); });
  on('#gs', 'onclick', () => save(false));
  on('#gnopo', 'onclick', noPo);
  on('#gchg', 'onclick', () => { S = { ...fresh(), q: '' }; draw(); });
  on('#gchg2', 'onclick', () => { S.sel = S.pos.length > 1 ? S.pos.slice() : []; S.po = ''; S.pos = []; draw(); });   // edit challan: back to step 1, keep challan + entered qty
  on('#gall', 'onclick', () => { curLines().forEach((l) => { S.lines[l.id] = { ...(S.lines[l.id] || {}), qty: String(l.pend) }; }); draw(); });
  root.querySelectorAll('[data-lb]').forEach((i) => i.onclick = () => lightbox(i.src));
  on('#ga', 'onclick', () => save(true));
  on('#gp', 'onclick', () => printPage());
  on('#gn', 'onclick', () => { S = fresh(); draw(); });
  on('#gbill', 'onclick', () => OPT.billBtn.go(S.done && S.done.length ? S.done : [S.saved]));
  on('#gnote', 'oninput', (e) => { S.note = e.target.value; });
  on('#gph', 'onclick', () => lightbox(S.photo));
  on('#grm', 'onclick', () => { S.photo = ''; draw(); });
  on('#gcam', 'onclick', () => addPhoto(true));
  on('#ggal', 'onclick', () => addPhoto(false));
if (S.saved) (S.done && S.done.length ? S.done : [S.saved]).forEach((r, i) => { const x = i ? String(i) : '';
    on('#gan' + x, 'onclick', () => printAnalysis(r.analysis));
    on('#gprod' + x, 'onclick', () => { const b1 = b1From(r, data.lines); if (!b1 || !setB1(b1)) return toast(L('err'), true); location.href = '/production'; });
    on('#gpdf' + x, 'onclick', async () => { if (S.pdfBusy) return; S.pdfBusy = true; draw();
      try { const f = await grnPdf(r); saveBlob(f.blob, f.name); } catch { toast(L('err'), true); } S.pdfBusy = false; draw(); }); });
  if ((S.po || S.marks) && !S.saved) photoMarks(root, S);   // PO phase 3 (2 Jan 2027: also on the first step, where the challan number and date are)
}
async function addPhoto(camera) {
  const raw = await pickPhoto(camera); if (!raw) return;
  const cut = await cropPhoto(raw); if (!cut) return;
  S.photo = cut; draw();
  readChallan(S, data, root);   // PO phase 3: fills only empty boxes, marked "from photo — check"; never saves
}
/** four-gate flow, gate 1 (Ankit 20 Dec 2026): goods that came with no PO. Staff fill what came on the New PO form (its own pickers);
 *  the order is saved marked "Came with no PO", and Receive goods opens on it with every quantity filled — nobody is stopped. */
function noPo() {
  const el = root, back = onBack, done = onSaved, d0 = data;
  import('./new_screen.js').then((m) => m.openNewPO(el, d0, () => openGrn(el, d0, back, done), done, { noPo: true, then: (po, d) => {
    openGrn(el, d || d0, back, done, po);
    (data.lines || []).filter((l) => l.po === po && l.pend > 0).forEach((l) => { S.lines[l.id] = { qty: String(l.pend) }; });
    S.note = L('noPoNote'); draw();
  } })).catch(() => toast(L('err'), true));
}
async function save(confirmDup) {
  if (S.saving) return;
  if (!S.challan.trim() || !S.challanDate) { S.err = L('needCh'); draw(); return; }   // live: challan no. and date are required on a GRN
  // several POs on one challan: ONE GRN per PO through the same save door, one after the other. A PO that saved leaves the screen at once,
  // so a retry after a problem can never send it twice; from the second PO on the same challan is expected, so it is not asked again.
  const pos = S.pos && S.pos.length ? S.pos.slice() : [S.po];
  const idsOf = (po) => new Set((data.lines || []).filter((l) => l.po === po).map((l) => l.id));
  const packs = pos.map((po) => { const ids = idsOf(po); return { po, ids, p: grnPayload({ ...S, po, confirmDup }, ids) }; });
  let todo = packs.filter((t) => t.p.lines.length || t.p.extras.length);
  if (!todo.length) todo = [packs[0]];   // nothing typed: the server says what is missing
  S.saving = true; S.err = ''; draw();
  const refresh = () => { if (onSaved) onSaved().then((d) => { if (d) data = d; }).catch(() => { }); };
  try {
    for (const t of todo) {
      const r = await saveOnce('ruh_po_grn', { p: { ...t.p, confirmDup: !!confirmDup || S.done.length > 0 } });
      if (!r.ok) { S.saving = false;
        if (r.dupChallan && !S.done.length) S.dup = r.refs || []; else S.err = (pos.length > 1 ? t.po + ': ' : '') + (r.msg || L('err'));
        draw(); if (S.done.length) refresh(); return; }
      const mine = Object.entries(S.lines).filter(([id]) => t.ids.has(id));
      // stamp the received price per line on the side table — best-effort, AFTER the receipt saved, so it can never block a GRN
      try { const rl = mine.filter(([, x]) => String(x.rate == null ? '' : x.rate).trim() !== '').map(([id, x]) => ({ lineId: id, rate: x.rate }));
        if (rl.length) rpc('ruh_po_recv_rate_set', { p: { challan: S.challan, lines: rl } }).catch(() => { }); } catch (e) { }
      // vendor code typed at receive (fill if unknown at PO time): stamp into po_lines.extra, best-effort
      try { const vl = mine.filter(([, x]) => x.vcode != null && String(x.vcode).trim() !== '').map(([id, x]) => ({ lineId: id, code: String(x.vcode).trim() }));
        if (vl.length) rpc('ruh_po_vendor_code_set', { p: { lines: vl } }).catch(() => { }); } catch (e) { }
      try { r.analysis = grnAnalysis(data.lines, S.lines, S.date, r.po || t.po, data.rates !== false); } catch (e) { r.analysis = null; }   // built now: data.lines rec = received BEFORE this challan
      S.done.push(r);
      mine.forEach(([id]) => { delete S.lines[id]; }); S.extras = (S.extras || []).filter((e) => (e.po || t.po) !== t.po);
      if (S.pos.length > 1) { S.pos = S.pos.filter((x) => x !== t.po); S.po = S.pos[0]; }
    }
    S.saving = false; S.saved = S.done[0]; S.dup = null; draw(); refresh(); return;
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}
// opt (New entry, 1 Jan 2027): { sup, challan } fill the first block; { billBtn: { label, go } } adds one button on the saved slip that carries the saved GRNs on to the bill
export function openGrn(el, d, goBack, saved, po, opt) { root = el; data = d; onBack = goBack; onSaved = saved || null; OPT = opt || {}; S = fresh(); if (OPT.sup) S.sup = OPT.sup; if (OPT.challan) S.challan = String(OPT.challan).toUpperCase(); if (po) { S.po = po; S.pos = [po]; } draw(); }   // po: Home → Overdue → Receive opens that PO
