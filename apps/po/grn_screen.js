// Purchase Order — Receive goods (GRN): several lines of ONE PO in one go (live receiveGRN). Staff pick the PO and type only numbers.
// The server (public.ruh_po_grn) runs the live checks and writes everything in one go; during the pilot it writes TEST rows only
// (TEST-GRN/26-27/0001), so the live sheet and the copied tables are never touched. Then the GRN slip shows with the Ruh logo.
import { toast, sureLeave } from '../../shared/ui.js';
import { howTo } from '../../shared/clean.js';
import { save as saveOnce, saveDoor } from './po_save.js';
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
    anTitle: 'Receipt analysis', anRecd: 'Received now', anDiff: 'Diff', anLate: 'Late', anExtra: 'Extra ₹', anExcess: 'Excess', anShort: 'Short', anDone: 'Complete', anWhole: 'Whole challan', anPrint: '🖨 Print analysis', anColItem: 'colour · item', anDays: 'd', vcode: 'Vendor code', supChallan: 'Supplier & challan', supPh: 'Supplier – type to search', whichPo: 'Which design / PO?', designNo: 'Design no.', suggested: 'POs for design', addEx: '＋ Add item', exHint: 'came, not on the PO', exItem: 'Item that came' },
  hi: { noPo: 'बिना PO आया', noPoH: 'इस माल का ऑर्डर नहीं बना था? यहाँ दबाएँ।', noPoNote: 'Came with no PO', poDate: 'PO तारीख', challanT: 'चालान', howHelp: 'हर आइटम में कितना आया लिखें। नहीं आया तो खाली छोड़ें।', everything: 'सब आ गया', remark: 'नोट', already: 'पहले आया', waiting: 'बाकी', howMany: 'कितना आया?', all: 'सब', change: 'PO बदलें', needCh: 'चालान नंबर और तारीख लिखें', title: 'माल आया (GRN)', pickPo: 'कौन सा PO?', search: 'डिज़ाइन नं., PO या सप्लायर खोजें', date: 'माल किस दिन आया', challan: 'चालान / बिल नं.',
    challanDate: 'चालान की तारीख', pend: 'बाकी', got: 'अभी आया', problem: 'खराबी?', what: 'क्या खराबी', came: 'क्या आया', rest: 'बाकी माल नहीं आएगा', price: 'भाव ₹ (जिस पर आया)', same: 'वही',
    save: 'GRN सेव करें', saving: 'सेव हो रहा है…', back: 'वापस', dup: 'यह चालान पहले से भरा है:', saveAnyway: 'फिर भी सेव करें', saved: 'सेव हो गया',
    print: 'प्रिंट / PDF', another: 'एक और GRN', err: 'सेव नहीं हुआ। फिर कोशिश करें।',
    signin: 'फिर से साइन इन करें।', grn: 'माल आने की रसीद', po: 'PO', supplier: 'सप्लायर', by: 'किसने लिया', ordered: 'ऑर्डर', qty: 'आया',
    left: 'अभी बाकी', ok: 'ठीक', onHold: 'रोका – मंज़ूरी बाकी', shortClosed: 'बाकी बंद', item: 'आइटम', none: 'किसी PO में माल बाकी नहीं।',
    held: 'मंज़ूरी के लिए रोका', shortReq: 'अनुरोध सुपर एडमिन को गया',
    note: 'नोट (चाहें तो)', photo: 'चालान की फोटो (चाहें तो)', cam: '📷 कैमरा', gal: '🖼 गैलरी', rm: 'हटाएँ', pdf: 'PDF डाउनलोड', making: 'PDF बन रहा है…',
    toProd: 'प्रोडक्शन भेजें', toProdTip: 'भरी हुई देने की स्लिप खुलेगी (डिज़ाइन, रंग, यह कपड़ा, लॉट पीस)। प्रोडक्शन स्टाफ जाँच कर सेव करें — लॉट शुरू।',
    anTitle: 'रसीद एनालिसिस', anRecd: 'अभी आया', anDiff: 'फ़र्क', anLate: 'देरी', anExtra: 'एक्स्ट्रा ₹', anExcess: 'ज़्यादा', anShort: 'कम', anDone: 'पूरा', anWhole: 'पूरा चालान', anPrint: '🖨 एनालिसिस प्रिंट', anColItem: 'रंग · आइटम', anDays: 'दिन', vcode: 'वेंडर कोड', supChallan: 'सप्लायर और चालान', supPh: 'सप्लायर – खोजें', whichPo: 'कौन सा डिज़ाइन / PO?', designNo: 'डिज़ाइन नं.', suggested: 'इस डिज़ाइन के PO', addEx: '＋ आइटम जोड़ें', exHint: 'आया, पर PO में नहीं', exItem: 'जो आइटम आया' },
  bn: { noPo: 'PO ছাড়া এসেছে', noPoH: 'এই মালের অর্ডার করা হয়নি? এখানে চাপুন।', noPoNote: 'Came with no PO', poDate: 'PO তারিখ', challanT: 'চালান', howHelp: 'প্রতিটি আইটেমে কত এল লিখুন। না এলে খালি রাখুন।', everything: 'সব এসেছে', remark: 'নোট', already: 'আগে এসেছে', waiting: 'বাকি', howMany: 'কত এল?', all: 'সব', change: 'PO বদলান', needCh: 'চালান নম্বর ও তারিখ লিখুন', title: 'মাল এসেছে (GRN)', pickPo: 'কোন PO?', search: 'ডিজাইন নং, PO বা সাপ্লায়ার খুঁজুন', date: 'মাল কবে এল', challan: 'চালান / বিল নং',
    challanDate: 'চালানের তারিখ', pend: 'বাকি', got: 'এখন এল', problem: 'সমস্যা?', what: 'কী সমস্যা', came: 'কী এসেছে', rest: 'বাকি মাল আসবে না', price: 'দাম ₹ (যে দামে এল)', same: 'একই',
    save: 'GRN সেভ করুন', saving: 'সেভ হচ্ছে…', back: 'ফিরে যান', dup: 'এই চালান আগেই লেখা আছে:', saveAnyway: 'তবুও সেভ করুন', saved: 'সেভ হয়েছে',
    print: 'প্রিন্ট / PDF', another: 'আরেকটা GRN', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    signin: 'আবার সাইন ইন করুন।', grn: 'মাল পাওয়ার রসিদ', po: 'PO', supplier: 'সাপ্লায়ার', by: 'কে নিল', ordered: 'অর্ডার', qty: 'এসেছে',
    left: 'এখনও বাকি', ok: 'ঠিক', onHold: 'আটকে – অনুমোদন বাকি', shortClosed: 'বাকি বন্ধ', item: 'আইটেম', none: 'কোনো PO-তে মাল বাকি নেই।',
    held: 'অনুমোদনের জন্য আটকে', shortReq: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে',
    note: 'নোট (ইচ্ছে হলে)', photo: 'চালানের ছবি (ইচ্ছে হলে)', cam: '📷 ক্যামেরা', gal: '🖼 গ্যালারি', rm: 'সরান', pdf: 'PDF ডাউনলোড', making: 'PDF তৈরি হচ্ছে…',
    toProd: 'প্রোডাকশনে পাঠান', toProdTip: 'ভরা Give স্লিপ খুলবে (ডিজাইন, রং, এই কাপড়, লট পিস)। প্রোডাকশন স্টাফ দেখে সেভ করলে লট শুরু।',
    anTitle: 'রসিদ বিশ্লেষণ', anRecd: 'এখন এল', anDiff: 'পার্থক্য', anLate: 'দেরি', anExtra: 'অতিরিক্ত ₹', anExcess: 'বেশি', anShort: 'কম', anDone: 'সম্পূর্ণ', anWhole: 'পুরো চালান', anPrint: '🖨 বিশ্লেষণ প্রিন্ট', anColItem: 'রং · আইটেম', anDays: 'দিন', vcode: 'ভেন্ডর কোড', supChallan: 'সাপ্লায়ার ও চালান', supPh: 'সাপ্লায়ার – খুঁজুন', whichPo: 'কোন ডিজাইন / PO?', designNo: 'ডিজাইন নং', suggested: 'এই ডিজাইনের PO', addEx: '＋ আইটেম যোগ করুন', exHint: 'এসেছে, PO-তে নেই', exItem: 'যে আইটেম এল' },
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
  const d = Number(e) - Number(l.rate), c = d > 0 ? 'var(--red)' : d < 0 ? 'var(--green)' : 'var(--muted)';
  return `${L('ordered')} ₹${n2(l.rate)} → ₹${n2(e)} <b style="color:${c}">(${d === 0 ? L('same') : (d > 0 ? '+' : '−') + '₹' + n2(Math.abs(d))})</b>`; };

let S = null, root = null, data = null, onBack = null, onSaved = null;
const fresh = () => ({ po: '', q: '', sup: '', date: todayIST(), challan: '', challanDate: todayIST(), lines: {}, extras: [], note: '', photo: '', dup: null, saving: false, saved: null, err: '', pdfBusy: false });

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
export function grnPayload(st) {
  return { po: st.po, date: st.date, challan: st.challan, challanDate: st.challanDate, confirmDup: !!st.confirmDup, remark: st.note || '', photo: st.photo || '',
    lines: Object.keys(st.lines).map((id) => { const x = st.lines[id];
      return { lineId: id, qty: x.qty || '0', rate: (String(x.rate == null ? '' : x.rate).trim() || null), issue: !!x.issue, issueType: x.issue ? x.itype || '' : '', what: x.issue ? (x.what || '').trim() : '', closeShort: !!x.rest }; })
      .filter((x) => Number(x.qty) > 0 || x.closeShort),
    extras: (st.extras || []).filter((e) => String(e.item || '').trim() && Number(e.qty) > 0).map((e) => ({ design: (e.design || '').trim(), colour: (e.colour || '').trim(), item: (e.item || '').trim(), uom: e.uom || 'PCS', qty: String(e.qty) })) };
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
const GAN_CSS = `.gan{font-family:var(--sans,sans-serif);color:#241c1a;background:#fff;border:1px solid #ece2d4;border-radius:12px;overflow:hidden;margin-top:10px}
.gan-top{display:flex;align-items:center;gap:9px;padding:11px 13px;border-bottom:1px solid #ece2d4}
.gan-logo{height:26px}.gan-ttl{font-weight:800;font-size:14px;color:#8d2f3f}
.gan-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:7px;padding:11px 13px}
.gan-tiles>div{border:1px solid #ece2d4;border-radius:10px;padding:8px 6px;text-align:center}
.gan-tiles b{font-size:16px;font-weight:800;color:#8d2f3f;display:block}.gan-tiles small{font-size:9px;color:#9a8f82}
.gan-up{color:#c0533b;font-weight:700}.gan-dn{color:#2f7d4f;font-weight:700}
.gan-d{border:1px solid #ece2d4;border-radius:10px;margin:0 13px 10px}
.gan-dh{display:flex;align-items:center;gap:8px;background:#faf4ee;border-bottom:1px solid #ece2d4;padding:7px 11px;font-size:13px}
.gan-late{margin-left:auto;font-size:9.5px;font-weight:800;color:#c0533b;background:#fdeee9;border-radius:999px;padding:2px 8px}
.gan-c{padding:7px 11px;border-bottom:1px dashed #efe6da}.gan-c:last-child{border-bottom:0}
.gan-ch{display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:4px}
.gan-dot{width:11px;height:11px;border-radius:50%}
.gan-t{width:100%;border-collapse:collapse;font-size:11px}
.gan-t th{font-size:9px;color:#9a8f82;text-align:right;padding:4px 5px;border-bottom:1px solid #ece2d4;font-weight:800}
.gan-t th:first-child{text-align:left}
.gan-t td{text-align:right;padding:6px 5px;border-bottom:1px solid #f4efe7}.gan-t td:first-child{text-align:left;font-weight:600}
.gan-ex{font-size:10px;font-weight:800;color:#c0533b;background:#fdeee9;border-radius:999px;padding:1px 7px}
.gan-sh{font-size:10px;font-weight:800;color:#3a63a8;background:#eaf0fb;border-radius:999px;padding:1px 7px}
.gan-ok{font-size:10px;font-weight:800;color:#2f7d4f;background:#eaf4ef;border-radius:999px;padding:1px 7px}
.gan-whole{margin:0 13px 12px;padding:10px 12px;background:#8d2f3f;color:#fff;border-radius:10px;font-size:12px}`;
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
  const html = analysisHtml(a); if (!html) return;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f); const d = f.contentDocument;
  d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><base href="${location.origin}/"><style>@page{size:A4;margin:12mm}body{margin:0;font-family:sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.gan{border:0;margin:0}</style></head><body>${html}</body></html>`); d.close();
  const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } setTimeout(() => f.remove(), 1200); };
  f.onload = go; setTimeout(go, 400);
}
// Receive entry (Ankit 31 Dec, mock match): colour-wise, each item showing Ordered · Already came · Now (qty + rate) as three tiles.
const GRN_ORD_CSS = `.rcol{border-left:4px solid var(--line,#ece1d2);padding:3px 0 7px 11px;margin-top:12px}
.rcolh{display:flex;align-items:center;gap:7px;margin-bottom:5px}
.rcol .cdot{width:13px;height:13px;border-radius:50%;flex:none;border:1px solid rgba(0,0,0,.12)}
.rcol .cname{font-weight:800;font-size:13px}
.ritem{display:flex;gap:9px;align-items:flex-start;margin-top:9px}
.ritem .rthumb{width:38px;height:48px;border-radius:7px;flex:none;object-fit:cover}
.ritem b{font-size:12.5px}.ritem .gsub{color:var(--mut,#a89c8c);display:block;font-size:11px}
.ritem .gvc{max-width:200px;width:100%;border:1.4px solid var(--line,#ece1d2);background:#fff;border-radius:9px;padding:6px 9px;font-size:12px;margin-top:5px;font-family:inherit}
.r3{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:7px;margin-top:9px;align-items:stretch}
.rc{background:#faf6ef;border:1px solid var(--line,#ece1d2);border-radius:10px;padding:8px 6px;text-align:center}
.rc.now{background:#fff;border-color:#efd9c6}
.rcl{display:block;font-size:9px;color:var(--mut,#a89c8c);text-transform:none;font-weight:800;letter-spacing:.2px;margin-bottom:4px}
.rc b{font-size:15px;display:block;line-height:1.1}.rc small{font-size:10.5px;color:var(--mut,#a89c8c)}
.rc.now .nowin{width:100%;border:1.6px solid var(--maroon,#5c1f2a);background:#fffdf7;border-radius:8px;padding:7px;font-size:15px;text-align:center;font-weight:700;margin-bottom:4px;font-family:inherit}
.rc.now .ratein{width:100%;border:1.4px solid var(--line,#ece1d2);border-radius:7px;padding:5px;font-size:12px;text-align:center;font-family:inherit}
.rbtns2{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.rbtns2 .chip{padding:5px 11px;font-size:11px}
.r-iss{display:grid;gap:6px;margin-top:6px}.r-iss select,.r-iss input{font-size:12px;padding:6px}
.additem{margin-top:9px;font-size:12.5px;color:var(--maroon,#5c1f2a);font-weight:700;border:1px dashed var(--maroon,#5c1f2a);border-radius:10px;padding:8px 10px;text-align:center;background:#fdf7f3;width:100%;font-family:inherit;cursor:pointer}
.exrow{display:grid;grid-template-columns:1fr 70px 30px;gap:6px;align-items:center;margin-top:7px}
.exrow .exin,.exrow .exq{border:1.4px solid var(--line,#ece1d2);background:#fff;border-radius:9px;padding:8px;font-size:13px;font-family:inherit}
.exrow .exq{text-align:center}
.exrow .exx{width:28px;height:28px;border-radius:50%;border:none;background:var(--beige,#ece0cb);color:#6b5e4a;font-size:12px;cursor:pointer}`;
// Block 2 pick list (Ankit 31 Dec, mock): Design no. → the POs for that design as tap rows, plus a dashed "No PO" row.
const PICK_CSS = `.polist{margin-top:4px}
.porow{display:flex;align-items:center;gap:10px;border:1.4px solid var(--line,#ece1d2);border-radius:12px;padding:11px;margin:7px 0;cursor:pointer;background:#fff;width:100%;text-align:left;font-family:inherit}
.porow .pradio{width:18px;height:18px;border-radius:50%;border:2px solid #c9bcb2;flex:none}
.porow.nopo{border-style:dashed}.porow.nopo .pradio{border-style:dashed}
.porow .pometa{flex:1;min-width:0}.porow .pometa b{font-size:14px}.porow .pometa small{color:var(--mut,#a89c8c)}`;
// Challan card (challan no. + date first, goods-came below). Ankit 31 Dec: filled FIRST, before the PO is chosen.
const challanCard = () => card('g-ch', 'inbox', L('challanT'), `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">
    <span><label class="label">${L('challan')} <span style="color:var(--red)">*</span></label><input id="gc" maxlength="40" autocapitalize="characters" placeholder="SB/245" value="${esc(S.challan)}"></span>
    <span><label class="label">${L('challanDate')} <span style="color:var(--red)">*</span></label><input id="gcd" type="date" max="${todayIST()}" value="${esc(S.challanDate)}"></span>
    <span><label class="label">${L('date')} <span style="color:var(--red)">*</span></label><input id="gd" type="date" max="${todayIST()}" value="${esc(S.date)}"></span></div>`).html;
function draw() {
  setTitle('PO', 'Receive goods');
  let body;
  if (S.saved) {
    const r = S.saved;
    const b1 = b1From(r, data.lines);
    body = `<div class="noprint" style="color:var(--green);font-weight:600">✓ ${L('saved')}${r.held ? ` · ${r.held} ${L('held')}` : ''}${r.shortRequests ? ` · ${r.shortRequests} ${L('shortReq')}` : ''}</div>${grnSlip(r)}
      ${r.analysis && r.analysis.designs.length ? analysisHtml(r.analysis) + `<button id="gan" class="big noprint" style="width:100%">${L('anPrint')}</button>` : ''}
      ${S.photo ? `<img class="noprint" id="gph" src="${S.photo}" alt="" style="max-width:120px;max-height:120px;border-radius:8px;cursor:zoom-in">` : ''}
      ${b1 ? `<button id="gprod" class="btn-main big noprint" style="width:100%">${L('toProd')}</button><p class="muted noprint" style="margin:-4px 0 6px;font-size:12px">${esc(L('toProdTip'))}</p>` : ''}
      <button id="gpdf" class="${b1 ? '' : 'btn-main '}big noprint" style="width:100%" ${S.pdfBusy ? 'disabled' : ''}>${S.pdfBusy ? L('making') : L('pdf')}</button>
      <button id="gp" class="big noprint" style="width:100%">${L('print')}</button><button id="gn" class="big noprint" style="width:100%">${L('another')}</button>`;
  } else if (!S.po) {
    const supF = (S.sup || '').trim().toLowerCase(), qF = (S.q || '').trim().toLowerCase();
    const list = openPos(data, qF, supF).slice(0, 80);
    body = `<style>${PICK_CSS}</style>
      ${card('g-s1', 'inbox', L('supChallan'), `<span><label class="label">${L('supplier')}</label><input id="gsup" autocapitalize="characters" placeholder="${L('supPh')}" value="${esc(S.sup)}"></span>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:8px">
          <span><label class="label">${L('challan')} <span style="color:var(--red)">*</span></label><input id="gc" maxlength="40" autocapitalize="characters" placeholder="SB/245" value="${esc(S.challan)}"></span>
          <span><label class="label">${L('challanDate')} <span style="color:var(--red)">*</span></label><input id="gcd" type="date" max="${todayIST()}" value="${esc(S.challanDate)}"></span>
          <span><label class="label">${L('date')} <span style="color:var(--red)">*</span></label><input id="gd" type="date" max="${todayIST()}" value="${esc(S.date)}"></span></div>`).html}
      ${card('g-s2', 'file', L('whichPo'), `<span><label class="label">${L('designNo')}</label><input id="gq" placeholder="${L('search')}" value="${esc(S.q)}"></span>
        <div class="label" style="margin-top:9px">${qF ? L('suggested') + ' ' + esc(S.q.trim()) : L('pickPo')}</div>
        <div class="polist">${list.length ? list.map((p) => `<button class="porow" data-po="${esc(p.po)}"><span class="pradio"></span><span class="pometa"><b>${esc(p.po)}</b> · ${esc(fmtName(p.sup))} · ${dmy(p.date)}<br><small>${p.n} ${L('pend')}</small></span></button>`).join('') : `<p class="muted">${L('none')}</p>`}
        <button class="porow nopo" id="gnopo"><span class="pradio"></span><span class="pometa"><b>${L('noPo')}</b><br><small class="muted">${L('noPoH')}</small></span></button></div>`).html}`;
  } else {
    const lines = (data.lines || []).filter((l) => l.po === S.po && l.pend > 0), iss = ISSUES[lang()] || ISSUES.en;
    const h = lines[0] || {}, rq = ' <span style="color:var(--red)">*</span>';
    const showPrice = data.rates !== false;   // the received-price box + compare only show to people with the rates tick
    const priceCmp = (l, entered) => { if (l.rate == null) return ''; const e = String(entered == null ? '' : entered).trim();
      if (!e) return `<span class="muted">${L('ordered')} ₹${n2(l.rate)}</span>`;
      const d = Number(e) - Number(l.rate), c = d > 0 ? 'var(--red)' : d < 0 ? 'var(--green)' : 'var(--muted)';
      return `${L('ordered')} ₹${n2(l.rate)} → ₹${n2(e)} <b style="color:${c}">(${d === 0 ? L('same') : (d > 0 ? '+' : '−') + '₹' + n2(Math.abs(d))})</b>`; };
    // live Receive goods window, in cards: the PO, the challan, one card per item, then note + photo (Ankit 30 Nov: cards everywhere)
    body = `${card('g-po', 'file', L('supplier'), `<div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="kpi"><span class="label">${L('supplier')}</span><b style="font-size:15px;font-family:var(--sans)">${esc(h.sup || '')}</b></div>
        <div class="kpi"><span class="label">${L('po')}</span><b style="font-size:16px">${esc(S.po)}</b></div><div class="kpi"><span class="label">${L('poDate')}</span><b style="font-size:15px;font-family:var(--sans)">${dmy(h.date)}</b></div></div>`).html}
      ${card('g-ch', 'inbox', L('challanT'), `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:14px"><b>${esc(S.challan || '—')}</b> · ${S.challanDate ? dmy(S.challanDate) : '—'} · <span class="muted">${L('date')}:</span> ${S.date ? dmy(S.date) : '—'} <button class="chip" id="gchg2" style="margin-left:auto">${L('change')}</button></div>`).html}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">${howTo(esc(L('howHelp')))}<button class="chip" id="gall">${L('everything')}</button></div>
      <style>${GRN_ORD_CSS}</style>
      ${(() => { const byCol = {}; lines.forEach((l) => { const ck = String(l.colour || '').toUpperCase(); (byCol[ck] = byCol[ck] || { colour: l.colour, rows: [], lot: 0 }); byCol[ck].rows.push(l); byCol[ck].lot = Math.max(byCol[ck].lot, Number(l.lotPcs) || 0); });
        return Object.values(byCol).map((g) => `<div class="rcol" style="border-left-color:${dotColour(g.colour)}">
          <div class="rcolh"><span class="cdot" style="background:${dotColour(g.colour)}"></span><span class="cname">${esc(fmtName(g.colour) || '—')}${g.lot > 0 ? ' · ' + n2(g.lot) + ' pcs' : ''}</span></div>
          ${g.rows.map((l) => { const x = S.lines[l.id] || {}, ph = photoFor(l);
            return `<div class="ritem">${ph ? `<img class="rthumb" src="${esc(ph)}" alt="" loading="lazy" data-lb="1">` : ''}<div style="min-width:0"><b>${esc(l.design)} · ${esc(fmtName(l.item))}</b>
                <input class="gvc" data-gvc="${esc(l.id)}" maxlength="40" autocapitalize="characters" placeholder="${esc(l.vendorCode ? l.vendorCode : L('vcode'))}" value="${esc(x.vcode != null ? x.vcode : (l.vendorCode || ''))}">
                ${l.remark ? `<div class="gsub" style="margin-top:3px">${L('remark')}: ${esc(l.remark)}</div>` : ''}</div></div>
            <div class="r3">
              <div class="rc"><span class="rcl">${L('ordered')}</span><b>${n2(l.qty)}</b><small>${showPrice && l.rate != null ? '₹' + n2(l.rate) : esc(unitText(l.uom))}</small></div>
              <div class="rc"><span class="rcl">${L('already')}</span><b>${l.rec ? n2(l.rec) : '—'}</b><small>${L('waiting')} ${n2(l.pend)}</small></div>
              <div class="rc now"><span class="rcl">${L('got')}</span><input class="nowin" inputmode="decimal" placeholder="0" data-gq="${esc(l.id)}" value="${esc(x.qty || '')}">${showPrice ? `<input class="ratein" inputmode="decimal" placeholder="${l.rate != null ? n2(l.rate) : '₹'}" data-gp="${esc(l.id)}" value="${esc(x.rate || '')}">` : ''}</div>
            </div>
            <div class="rbtns2"><button class="chip ${x.issue ? 'on' : ''}" data-gi="${esc(l.id)}">${L('problem')}</button><button class="chip ${x.rest ? 'on' : ''}" data-gr="${esc(l.id)}">${L('rest')}</button></div>
            ${x.issue ? `<div class="r-iss"><select data-gt="${esc(l.id)}"><option value="">${esc(L('what'))}…</option>${ISSUE_SAVE.map((v, j) => `<option value="${esc(v)}" ${x.itype === v ? 'selected' : ''}>${esc(iss[j])}</option>`).join('')}</select><input maxlength="120" data-gw="${esc(l.id)}" placeholder="${esc(L('came'))}" value="${esc(x.what || '')}"></div>` : ''}`; }).join('')}
          ${(S.extras || []).filter((e) => String(e.colour || '').toUpperCase() === String(g.colour || '').toUpperCase()).map((e) => `<div class="exrow"><input class="exin" data-exi="${esc(e.id)}" placeholder="${L('exItem')}" value="${esc(e.item || '')}"><input class="exq" inputmode="decimal" data-exq="${esc(e.id)}" placeholder="0" value="${esc(e.qty || '')}"><button class="exx" data-exx="${esc(e.id)}" aria-label="${L('rm')}">✕</button></div>`).join('')}
          <button class="additem" data-exadd="${esc(g.colour)}">${L('addEx')} <small style="font-weight:400;opacity:.75">${L('exHint')}</small></button>
        </div>`).join('');
      })()}
      <div id="ganlive" style="margin-top:2px">${(() => { const anyQ = Object.values(S.lines).some((x) => String(x.qty == null ? '' : x.qty).trim() !== ''); if (!anyQ) return ''; try { const a = grnAnalysis(lines, S.lines, S.date, S.po, showPrice); return a.designs.length ? analysisHtml(a) + `<button type="button" id="ganp" class="big noprint" style="width:100%;margin-top:6px">${L('anPrint')}</button>` : ''; } catch (e) { return ''; } })()}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px"><span><label class="label">${L('note')}</label><input id="gnote" maxlength="200" value="${esc(S.note)}"></span>
      <span><label class="label">${L('photo')}</label>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${S.photo ? `<img id="gph" src="${S.photo}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:zoom-in">` : ''}
        <button class="chip" id="gcam">${L('cam')}</button><button class="chip" id="ggal">${L('gal')}</button>${S.photo ? `<button class="chip" id="grm">${L('rm')}</button>` : ''}</div></span></div>
      ${S.dup ? `<div class="card"><b>${L('dup')}</b><ul>${S.dup.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><button id="ga" class="btn-main big" style="width:100%">${L('saveAnyway')}</button></div>` : ''}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <div data-postick style="display:grid;grid-template-columns:1fr 2fr;gap:8px;position:sticky;bottom:0;z-index:4;background:var(--ivory,#FAF6F0);padding:8px 0 calc(8px + env(safe-area-inset-bottom));box-shadow:0 -10px 14px -10px rgba(34,27,24,.18)"><button id="gchg" class="big">${L('change')}</button>
        <button id="gs" class="btn-main big" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button></div>`;
  }
  root.innerHTML = `<i hidden data-route="receive${S.po && !S.saved ? '/' + esc(encodeURIComponent(S.po)) : ''}"></i><header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="ttl">${L('title')}</span><button id="gb">${L('back')}</button></header>
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${body}</main>`;
  fitGrnDoc(root);
  const $ = (s) => root.querySelector(s), on = (s, ev, f) => { const e = $(s); if (e) e[ev] = f; };
  on('#gb', 'onclick', async () => { if (S.po && !S.saved) { const dirty = !!(S.challan || S.note || S.photo || Object.values(S.lines).some((x) => x.qty || x.issue || x.rest)); if (!(await sureLeave(dirty))) return; S = fresh(); draw(); } else onBack(); });
  root.querySelectorAll('[data-gsup]').forEach((b) => b.onclick = () => { const v = b.dataset.gsup; S.q = S.q.trim().toLowerCase() === v.toLowerCase() ? '' : v; draw(); });
  const gq = $('#gq'); if (gq) { gq.oninput = () => { const c = gq.selectionStart; S.q = gq.value; draw(); const n = $('#gq'); n.focus(); n.setSelectionRange(c, c); }; }
  const gsup = $('#gsup'); if (gsup) { gsup.oninput = () => { const c = gsup.selectionStart; S.sup = gsup.value; draw(); const n = $('#gsup'); if (n) { n.focus(); n.setSelectionRange(c, c); } }; }
  root.querySelectorAll('[data-po]').forEach((b) => b.onclick = () => { S.po = b.dataset.po; draw(); });
  // challan date starts as the "goods came on" date and follows it until it is changed by hand (Chrome test 23:55)
  on('#gd', 'onchange', (e) => { const follow = !S.challanDate || S.challanDate === S.date; S.date = e.target.value;
    if (follow) { S.challanDate = S.date; const c = root.querySelector('#gcd'); if (c) c.value = S.date; } });
  on('#gcd', 'onchange', (e) => { S.challanDate = e.target.value; });
  on('#gc', 'oninput', (e) => { S.challan = e.target.value.toUpperCase(); S.dup = null; });
  const L1 = (id) => (S.lines[id] = S.lines[id] || {});
  // live receipt analysis — recompute from the pending lines + what's been typed so far (Ankit 31 Dec: show it while entering, not only after Save)
  const liveAna = () => grnAnalysis((data.lines || []).filter((l) => l.po === S.po && l.pend > 0), S.lines, S.date, S.po, data.rates !== false);
  const refreshAna = () => { const box = root.querySelector('#ganlive'); if (!box) return;
    const anyQ = Object.values(S.lines).some((x) => String(x.qty == null ? '' : x.qty).trim() !== '');
    if (!anyQ) { box.innerHTML = ''; return; }
    try { const a = liveAna(); box.innerHTML = a.designs.length ? analysisHtml(a) + `<button type="button" id="ganp" class="big noprint" style="width:100%;margin-top:6px">${L('anPrint')}</button>` : '';
      const p = box.querySelector('#ganp'); if (p) p.onclick = () => { try { printAnalysis(liveAna()); } catch (e) {} }; } catch (e) {} };
  on('#ganp', 'onclick', () => { try { printAnalysis(liveAna()); } catch (e) {} });
  root.querySelectorAll('[data-gq]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); L1(e.dataset.gq).qty = e.value; refreshAna(); });
  root.querySelectorAll('[data-gp]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); const id = e.dataset.gp; L1(id).rate = e.value;
    const box = e.parentElement.querySelector('[data-gpd]'), l = (data.lines || []).find((x) => x.id === id); if (box && l) box.innerHTML = priceCmp(l, e.value); refreshAna(); });
  root.querySelectorAll('[data-gvc]').forEach((e) => e.oninput = () => { L1(e.dataset.gvc).vcode = e.value; });   // vendor code at receive (fill if unknown at PO)
  root.querySelectorAll('[data-gi]').forEach((b) => b.onclick = () => { const x = L1(b.dataset.gi); x.issue = !x.issue; draw(); });
  root.querySelectorAll('[data-gr]').forEach((b) => b.onclick = () => { const x = L1(b.dataset.gr); x.rest = !x.rest; draw(); });
  root.querySelectorAll('[data-gt]').forEach((e) => e.onchange = () => { L1(e.dataset.gt).itype = e.value; });
  root.querySelectorAll('[data-gw]').forEach((e) => e.oninput = () => { L1(e.dataset.gw).what = e.value; });
  // extras (Ankit 31 Dec): an item that came but was not on the PO — added per colour, saved via ruh_po_grn's extras path
  const EX = (id) => (S.extras || []).find((e) => e.id === id);
  root.querySelectorAll('[data-exadd]').forEach((b) => b.onclick = () => { const col = b.dataset.exadd; const dl = (data.lines || []).find((l) => l.po === S.po && String(l.colour || '').toUpperCase() === String(col || '').toUpperCase()); S.extras.push({ id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), colour: col, design: dl ? dl.design : '', item: '', qty: '', uom: 'PCS' }); draw(); });
  root.querySelectorAll('[data-exi]').forEach((e) => e.oninput = () => { const x = EX(e.dataset.exi); if (x) x.item = e.value; });
  root.querySelectorAll('[data-exq]').forEach((e) => e.oninput = () => { e.value = numClean(e.value); const x = EX(e.dataset.exq); if (x) x.qty = e.value; });
  root.querySelectorAll('[data-exx]').forEach((b) => b.onclick = () => { S.extras = (S.extras || []).filter((e) => e.id !== b.dataset.exx); draw(); });
  on('#gs', 'onclick', () => save(false));
  on('#gnopo', 'onclick', noPo);
  on('#gchg', 'onclick', () => { S = { ...fresh(), q: '' }; draw(); });
  on('#gchg2', 'onclick', () => { S.po = ''; draw(); });   // edit challan: back to step 1, keep challan + entered qty
  on('#gall', 'onclick', () => { (data.lines || []).filter((l) => l.po === S.po && l.pend > 0).forEach((l) => { S.lines[l.id] = { ...(S.lines[l.id] || {}), qty: String(l.pend) }; }); draw(); });
  root.querySelectorAll('[data-lb]').forEach((i) => i.onclick = () => lightbox(i.src));
  on('#ga', 'onclick', () => save(true));
  on('#gp', 'onclick', () => window.print());
  on('#gan', 'onclick', () => printAnalysis(S.saved && S.saved.analysis));
  on('#gn', 'onclick', () => { S = fresh(); draw(); });
  on('#gprod', 'onclick', () => { const b1 = b1From(S.saved, data.lines); if (!b1 || !setB1(b1)) return toast(L('err'), true); location.href = '/production'; });
  on('#gnote', 'oninput', (e) => { S.note = e.target.value; });
  on('#gph', 'onclick', () => lightbox(S.photo));
  on('#grm', 'onclick', () => { S.photo = ''; draw(); });
  on('#gcam', 'onclick', () => addPhoto(true));
  on('#ggal', 'onclick', () => addPhoto(false));
  on('#gpdf', 'onclick', async () => { if (S.pdfBusy) return; S.pdfBusy = true; draw();
    try { const f = await grnPdf(S.saved); saveBlob(f.blob, f.name); } catch { toast(L('err'), true); } S.pdfBusy = false; draw(); });
  if (S.po && !S.saved) photoMarks(root, S);   // PO phase 3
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
  S.saving = true; S.err = ''; draw();
  try {
    const r = await saveOnce('ruh_po_grn', { p: grnPayload({ ...S, confirmDup }) });
    S.saving = false;
    if (r.ok) {
      // stamp the received price per line on the side table — best-effort, AFTER the receipt saved, so it can never block a GRN
      try { const rl = Object.entries(S.lines).filter(([, x]) => String(x.rate == null ? '' : x.rate).trim() !== '').map(([id, x]) => ({ lineId: id, rate: x.rate }));
        if (rl.length) rpc('ruh_po_recv_rate_set', { p: { challan: S.challan, lines: rl } }).catch(() => { }); } catch (e) { }
      // vendor code typed at receive (fill if unknown at PO time): stamp into po_lines.extra, best-effort
      try { const vl = Object.entries(S.lines).filter(([, x]) => x.vcode != null && String(x.vcode).trim() !== '').map(([id, x]) => ({ lineId: id, code: String(x.vcode).trim() }));
        if (vl.length) rpc('ruh_po_vendor_code_set', { p: { lines: vl } }).catch(() => { }); } catch (e) { }
      try { r.analysis = grnAnalysis(data.lines, S.lines, S.date, r.po, data.rates !== false); } catch (e) { r.analysis = null; }   // built now: data.lines rec = received BEFORE this challan
      S.saved = r; S.dup = null; draw(); if (onSaved) onSaved().then((d) => { if (d) data = d; }).catch(() => { }); return;
    }
    if (r.dupChallan) S.dup = r.refs || []; else S.err = r.msg || L('err');
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}
export function openGrn(el, d, goBack, saved, po) { root = el; data = d; onBack = goBack; onSaved = saved || null; S = fresh(); if (po) S.po = po; draw(); }   // po: Home → Overdue → Receive opens that PO
