// Purchase Order — New PO (Ankit 29 Nov 2026 23:50). Structure: Design → Colour → Items.
// Supplier, design, colour and item are type-to-search boxes (part of a word or a small spelling mistake still finds it);
// designs show their photo. "+ New design" issues the next design number inside the PO (server ruh_po_design_new).
// Lot pieces are typed once per colour (used by Production as the Expected lot; never printed on the vendor's PO).
// "Repeat for another colour" copies the colour's items to a new colour. The PO is still saved one row per
// design + colour + item (live submitPO payload), so Production, Receive and the Vendor App keep working.
// During the pilot the server writes TEST rows only (TEST-AG/422); the live sheet and the copied tables are never touched.
import { howTo, topBar } from '../../shared/clean.js';
import { save as saveOnce, saveDoor, poTest, practice as practiceOn } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { colourHex } from '../../shared/colour_dot.js';   // 30 Dec: a distinct colour on each entry block's left spine (demarcation)
// 30 Dec: every colour name gets a distinct stable shade for its spine — known names from colourHex, the rest from a name hash (so no two colours look the same)
const hashCol = (name) => { const s = String(name || ''); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return `hsl(${h % 360} 52% 58%)`; };
const spineCol = (name) => name ? (colourHex(name) || hashCol(name)) : '#DCD9CA';
import { lang, pick } from '../../shared/words.js';
import { poDocHtml, PO_DOC_CSS } from './po_doc.js';
import { askKind, shareWhatsApp, swWords } from './po_view.js';
import { find, key } from '../../shared/find.js';
import { codeOf, loadCodes, byCode } from '../../shared/item_codes.js';
import { setTitle } from '../../shared/title.js';
import { pickPhoto, cropPhoto, stampDesign, lightbox } from '../../shared/photo.js';
import { setPhotos } from './po_doc.js';
import { orderByList } from './allpos.js';
import { sure, printFoot } from '../../shared/ui.js';
import { askLeave } from '../../shared/back.js';
import { fmtQty, fmtMoney, unitText, fmtName, fmtDate, plural } from '../../shared/format.js';
import { supStats, lastRates, cheaper, addDays, swt, SX } from './smart.js';
import { voiceHtml, wireVoice, resetVoice } from './voice_po.js';   // PO phase 3: speak a PO
import { index as pxIndex, cheaperItem, lastDesignItem } from './price_lens.js';
import { HCSS, ensureHist, histOf, dropHist, tabsHtml, panelHtml, prevHtml, warnHtml, hw } from './design_hist.js';   // design first: History tab, colours to reuse, new-colour check (19 Dec)
import { lastItemsOf, coloursFromPO, isNewColour } from './design_hist_calc.js';   // price intelligence: cheaper-before (item + design)

const W = {
  en: { title: 'New PO', wasName: 'was', sup: 'Supplier', type: 'Type to search…', newSup: 'New supplier', supName: 'Supplier name', code: 'Code (e.g. AG)', start: 'First PO no.',
    next: 'PO number will be', poDate: 'PO date', exp: 'Expected delivery', orderBy: 'Order by',
    design: 'Design', colour: 'Colour', item: 'Item', qty: 'Qty', uom: 'Unit', rate: 'Rate ₹', remark: 'Note', lotPcs: 'Lot pieces (for Production, not printed)', lotShort: 'Lot pcs', garmentU: 'garment', vendorNo: "Vendor's design no. (optional)", vcode: 'Vendor code', details: 'Details',
    addItem: '+ Add item', repeat: 'Repeat for another colour', addColour: '+ Add colour', addDesign: '+ Add another design', del: 'Remove', delDesign: 'Remove design',
    colours: 'colours', item1: 'item', items: 'items', open: 'Open', fold: 'Fold', poTotal: 'PO total', newDesign: '+ New design', newNo: 'New design number',
    dName: 'Name (optional)', photo: 'Photo (optional)', make: 'Make this design', making: 'Making…', waitOk: 'Waiting for Super Admin OK',
    made: 'Design made', none: 'Nothing found', dupCol: 'Already added to this design', expEarly: 'Delivery date is before the PO date', poFuture: 'PO date is in the future', pickColour: 'Pick the colour first', noRate: 'Rate missing on line', pick: '"{v}" is not in the list. Pick one. New ones: Master Links.',
    camera: '📷 Camera', gallery: '🖼 Gallery', photoSaved: 'Photo saved', photoWait: 'Photo waits for Super Admin OK', extra: '＋ Extra line (this colour only)', extraTag: 'extra',
    lotTotal: 'Lot total', pcs: 'PCS', setMode: 'Set price', itemMode: 'Per item', setRate: 'Set rate ₹ (per garment)', inSet: 'in set', ownRate: 'own rate', review: 'Review & Create PO', create: 'Create PO', edit: 'Change', check: 'Please check the details.', copyNew: 'Copy as new', blank: 'Start blank',
    noPoBar: 'Goods that came with no PO. Fill what came, then save.', save: 'Save PO', saving: 'Saving…', back: 'Back', saved: 'PO saved', print: 'Print / PDF', another: 'Another PO',
    err: 'Could not save. Please try again.', signin: 'Please sign in again.',
    modeLot: 'Lot order (by colour)', modeOne: 'Single items', oneHelp: 'One line for each colour or item. ⧉ repeats a line. Main = the line that counts as the lot.', line: 'Line', main: 'Main', copyLine: '⧉ Copy line', addLine: '+ Add another line', lot: 'Lot', amt: 'Amount', copied: 'Copied from', copiedNote: 'change what you need. A new PO number is made when you save.', noSup: 'supplier not found – please pick one' },
  hi: { title: 'नया PO', wasName: 'पुराना नाम:', sup: 'सप्लायर', type: 'लिखकर खोजें…', newSup: 'नया सप्लायर', supName: 'सप्लायर का नाम', code: 'कोड (जैसे AG)', start: 'पहला PO नंबर',
    next: 'PO नंबर होगा', poDate: 'PO की तारीख', exp: 'माल आने की तारीख', orderBy: 'किसने ऑर्डर दिया',
    design: 'डिज़ाइन', colour: 'रंग', item: 'आइटम', qty: 'मात्रा', uom: 'यूनिट', rate: 'रेट ₹', remark: 'नोट', lotShort: 'लॉट पीस', garmentU: 'पीस', lotPcs: 'लॉट पीस (प्रोडक्शन के लिए, प्रिंट नहीं होगा)', vendorNo: 'वेंडर का डिज़ाइन नंबर (चाहें तो)', vcode: 'वेंडर कोड', details: 'विवरण',
    addItem: '+ आइटम जोड़ें', repeat: 'दूसरे रंग के लिए दोहराएँ', addColour: '+ रंग जोड़ें', addDesign: '+ एक और डिज़ाइन', del: 'हटाएँ', delDesign: 'डिज़ाइन हटाएँ',
    colours: 'रंग', item1: 'आइटम', items: 'आइटम', open: 'खोलें', fold: 'बंद करें', poTotal: 'PO कुल', newDesign: '+ नया डिज़ाइन', newNo: 'नया डिज़ाइन नंबर',
    dName: 'नाम (चाहें तो)', photo: 'फोटो (चाहें तो)', make: 'यह डिज़ाइन बनाएँ', making: 'बन रहा है…', waitOk: 'सुपर एडमिन की मंज़ूरी बाकी',
    made: 'डिज़ाइन बन गया', none: 'कुछ नहीं मिला', dupCol: 'इस डिज़ाइन में पहले से है', expEarly: 'डिलीवरी की तारीख PO की तारीख से पहले है', poFuture: 'PO की तारीख आगे की है', pickColour: 'पहले रंग चुनें', noRate: 'इस लाइन पर रेट नहीं है:', pick: '"{v}" सूची में नहीं है। सूची से चुनें। नया: Master Links में।',
    camera: '📷 कैमरा', gallery: '🖼 गैलरी', photoSaved: 'फोटो सेव हो गई', photoWait: 'फोटो सुपर एडमिन की मंज़ूरी के लिए', extra: '＋ अलग लाइन (सिर्फ़ इस रंग में)', extraTag: 'अलग',
    lotTotal: 'कुल लॉट', pcs: 'पीस', setMode: 'सेट रेट', itemMode: 'हर आइटम', setRate: 'सेट रेट ₹ (प्रति पीस)', inSet: 'सेट में', ownRate: 'अलग रेट', review: 'देखें और PO बनाएँ', create: 'PO बनाएँ', edit: 'बदलें', check: 'एक बार सब जाँच लें।', copyNew: 'नया बनाओ (कॉपी)', blank: 'खाली से शुरू',
    noPoBar: 'बिना PO आया माल। जो आया वह भरें, फिर सेव करें।', save: 'PO सेव करें', saving: 'सेव हो रहा है…', back: 'वापस', saved: 'PO सेव हो गया', print: 'प्रिंट / PDF', another: 'एक और PO',
    err: 'सेव नहीं हुआ। फिर कोशिश करें।', signin: 'फिर से साइन इन करें।',
    modeLot: 'लॉट ऑर्डर (रंग अनुसार)', modeOne: 'अलग आइटम', oneHelp: 'हर रंग या आइटम की एक लाइन। ⧉ लाइन दोहराता है। मेन = जो लाइन लॉट गिनी जाए।', line: 'लाइन', main: 'मेन', copyLine: '⧉ लाइन कॉपी', addLine: '+ एक और लाइन', lot: 'लॉट', amt: 'रकम', copied: 'कॉपी किया', copiedNote: 'जो बदलना है बदलें। सेव करने पर नया PO नंबर बनेगा।', noSup: 'सप्लायर नहीं मिला – चुनें' },
  bn: { title: 'নতুন PO', wasName: 'পুরোনো নাম:', sup: 'সাপ্লায়ার', type: 'লিখে খুঁজুন…', newSup: 'নতুন সাপ্লায়ার', supName: 'সাপ্লায়ারের নাম', code: 'কোড (যেমন AG)', start: 'প্রথম PO নম্বর',
    next: 'PO নম্বর হবে', poDate: 'PO-র তারিখ', exp: 'মাল আসার তারিখ', orderBy: 'কে অর্ডার দিল',
    design: 'ডিজাইন', colour: 'রং', item: 'আইটেম', qty: 'পরিমাণ', uom: 'ইউনিট', rate: 'রেট ₹', remark: 'নোট', lotShort: 'লট পিস', garmentU: 'পিস', lotPcs: 'লট পিস (প্রোডাকশনের জন্য, প্রিন্ট হবে না)', vendorNo: 'ভেন্ডরের ডিজাইন নম্বর (ইচ্ছে হলে)', vcode: 'ভেন্ডর কোড', details: 'বিবরণ',
    addItem: '+ আইটেম যোগ', repeat: 'অন্য রঙের জন্য একই', addColour: '+ রং যোগ', addDesign: '+ আরেকটা ডিজাইন', del: 'বাদ দিন', delDesign: 'ডিজাইন বাদ দিন',
    colours: 'রং', item1: 'আইটেম', items: 'আইটেম', open: 'খুলুন', fold: 'বন্ধ', poTotal: 'PO মোট', newDesign: '+ নতুন ডিজাইন', newNo: 'নতুন ডিজাইন নম্বর',
    dName: 'নাম (ইচ্ছে হলে)', photo: 'ছবি (ইচ্ছে হলে)', make: 'এই ডিজাইন বানান', making: 'হচ্ছে…', waitOk: 'সুপার অ্যাডমিনের অনুমতি বাকি',
    made: 'ডিজাইন তৈরি', none: 'কিছু পাওয়া যায়নি', dupCol: 'এই ডিজাইনে আগেই আছে', expEarly: 'ডেলিভারির তারিখ PO-র তারিখের আগে', poFuture: 'PO-র তারিখ সামনের দিনের', pickColour: 'আগে রং বাছুন', noRate: 'এই লাইনে রেট নেই:', pick: '"{v}" তালিকায় নেই। তালিকা থেকে বাছুন। নতুন: Master Links-এ।',
    camera: '📷 ক্যামেরা', gallery: '🖼 গ্যালারি', photoSaved: 'ছবি সেভ হয়েছে', photoWait: 'ছবি সুপার অ্যাডমিনের অনুমতির জন্য', extra: '＋ আলাদা লাইন (শুধু এই রঙে)', extraTag: 'আলাদা',
    lotTotal: 'মোট লট', pcs: 'পিস', setMode: 'সেট রেট', itemMode: 'প্রতি আইটেম', setRate: 'সেট রেট ₹ (প্রতি পীস)', inSet: 'সেটে', ownRate: 'আলাদা রেট', review: 'দেখে PO বানান', create: 'PO বানান', edit: 'বদলান', check: 'একবার সব দেখে নিন।', copyNew: 'নতুন (কপি)', blank: 'খালি থেকে শুরু',
    noPoBar: 'PO ছাড়া আসা মাল। যা এসেছে তা ভরুন, তারপর সেভ করুন।', save: 'PO সেভ করুন', saving: 'সেভ হচ্ছে…', back: 'ফিরে যান', saved: 'PO সেভ হয়েছে', print: 'প্রিন্ট / PDF', another: 'আরেকটা PO',
    err: 'সেভ হয়নি। আবার চেষ্টা করুন।', signin: 'আবার সাইন ইন করুন।',
    modeLot: 'লট অর্ডার (রং অনুযায়ী)', modeOne: 'আলাদা আইটেম', oneHelp: 'প্রতি রং বা আইটেমের একটা লাইন। ⧉ লাইন আবার করে। মেন = যে লাইন লট গোনা হয়।', line: 'লাইন', main: 'মেন', copyLine: '⧉ লাইন কপি', addLine: '+ আরেকটা লাইন', lot: 'লট', amt: 'টাকা', copied: 'কপি করা', copiedNote: 'যা বদলাবার বদলান। সেভ করলে নতুন PO নম্বর হবে।', noSup: 'সাপ্লায়ার পাওয়া যায়নি – বাছুন' },
};
const L = pick(W);
const numClean = (v) => { const s = String(v ?? '').replace(/[^0-9.]/g, ''), i = s.indexOf('.'); return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, ''); };   // audit #35: digits and one dot only
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

// 30 Dec: print the PO from a clean hidden iframe (not window.print()), so the browser's own
// "Ruh - PO - New PO" header/footer is gone, the Save-as-PDF name is "Ruh PO <no>", and a small
// PO prints on half an A4 sheet (A5 landscape, same width) while a big PO takes a full A4.
let _poPrinting = false;
export function printPoDoc(poNo) {
  const doc = document.querySelector('.slip .po-doc') || document.querySelector('.po-doc');
  if (!doc) { try { window.print(); } catch (_) {} return; }
  if (_poPrinting) return;
  _poPrinting = true;
  const title = 'Ruh PO ' + String(poNo || '').replace(/[\\/:*?"<>|]+/g, '-').trim();
  const topTitle = document.title;   // Chrome names the saved PDF from the TOP page title (not the iframe's), so set it for the print and restore after
  const fr = document.createElement('iframe');
  fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:210mm;height:10mm;border:0;visibility:hidden';
  document.body.appendChild(fr);
  const idoc = fr.contentDocument;
  idoc.open();
  idoc.write('<!doctype html><html><head><meta charset="utf-8"><title>' + title.replace(/[<>&]/g, '') +
    '</title><style>' + PO_DOC_CSS + ' html,body{margin:0;background:#fff}#pw{box-sizing:border-box;width:210mm;padding:10mm}.po-doc{padding:0}</style></head><body><div id="pw">' +
    doc.outerHTML + '</div></body></html>');
  idoc.close();
  let fired = false;
  const go = () => {
    if (fired) return; fired = true;
    let small = false;
    const pf = printFoot();   // the one print footer; on a browser that cannot draw it the PO prints as before (no margin, own padding)
    try { const h = idoc.getElementById('pw').scrollHeight; small = h <= Math.round((pf.ok ? 146 : 150) / 25.4 * 96); } catch (_) {}   // fits half an A4 (≈148mm), measured with the 10mm padding; 4mm less when the footer takes its line
    const st = idoc.createElement('style');
    st.textContent = pf.ok ? printFoot({ size: small ? 'A5 landscape' : 'A4', margin: '9mm 10mm 12mm' }).page + '#pw{padding:0;width:auto}'
      : '@page{size:' + (small ? 'A5 landscape' : 'A4') + ';margin:0}';
    idoc.head.appendChild(st);
    try { document.title = title; } catch (_) {}
    try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (_) {}
    setTimeout(() => { fr.remove(); _poPrinting = false; try { document.title = topTitle; } catch (_) {} }, 1500);
  };
  const imgs = Array.from(idoc.images || []);
  let pend = imgs.length;
  if (!pend) setTimeout(go, 60);
  else { imgs.forEach((im) => { if (im.complete) { if (--pend <= 0) go(); } else { im.onload = im.onerror = () => { if (--pend <= 0) go(); }; } }); setTimeout(go, 1800); }
}
const num = (v) => (/^\s*-/.test(String(v || '')) ? '' : numClean(v || ''));   // 19 Dec: "-40" is not 40 — a value that starts with a minus is emptied
/** Lot pcs while typing: digits and one point; a minus empties it. The point is settled to a whole number when the box is left (10.5 → 11), never glued (105). */
const lotTyping = (v) => (/^\s*-/.test(String(v || '')) ? '' : numClean(v || ''));
const lotWhole = (v) => { const n = Math.round(Number(v) + Number.EPSILON); return String(v || '').trim() === '' || !isFinite(n) ? '' : String(n); };
const clean = (vals) => [...new Set((vals || []).map((x) => String(x ?? '').trim()).filter((x) => /[0-9A-Za-z]/.test(x) && !/^['\-–]/.test(x)))];
const calcTxt = (f, v) => String(f || '').replace(/\s+/g, '').replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − ') + ' = ' + v;   // "120 × 1.5 = 180" (Ankit 19 Dec: keep the record of the calculation)
const withCalc = (remark, calc) => (calc ? `${String(remark || '').trim()} [${calc}]`.trim() : remark);
export const noCalc = (remark) => String(remark || '').replace(/\s*\[[^\]]*=[^\]]*\]\s*$/, '');   // a copied line starts without the old calculation note
const item = (u) => ({ item: '', qty: '', uom: u || 'MTR', rate: '', remark: '', vcode: '', own: false });   // vcode: vendor's code for this part (optional, additive). own: in Set mode, this pcs item carries its OWN rate instead of being part of the garment set (additive)
const colour = (u) => ({ colour: '', lotPcs: '', open: true, items: [item(u)] });
const design = () => ({ design: '', open: true, nd: null, vendorNo: '', colours: [colour()] });   // vendorNo: vendor's design no. (optional)
const line = (x) => ({ design: '', colour: '', item: '', qty: '', uom: 'PCS', rate: '', remark: '', main: false, nd: null, vcode: '', vendorNo: '', ...(x || {}) });   // vcode/vendorNo: vendor's code + design no. (optional, additive)
const LSM = 'ruh.po.mode';
const savedMode = () => { try { return localStorage.getItem(LSM) === 'simple' ? 'simple' : 'lot'; } catch { return 'lot'; } };
const fresh = () => ({ supplier: '', isNew: false, ns: { name: '', code: '', start: '400' }, next: '', poDate: todayIST(), exp: '', orderBy: '',
  designs: [design()], mode: savedMode(), lines: [line()], mainManual: false, copied: null, saving: false, err: '', saved: null, focus: '' });

let S = null, root = null, data = null, onBack = null, onSaved = null, DES = [], PH = {};
const LSK = 'ruh.po.designs', LSP = 'ruh.po.photos';
/** photo of a design (colour photo first), then the design list photo */
export function photoOf(d, c, ph = PH, des = DES) {
  if (!d) return '';
  const k = key(d) && String(d).toUpperCase(), x = des.find((z) => z.d === d) || {};
  return (c && ph[k + '|' + String(c).toUpperCase()]) || ph[k] || x.img || '';
}

/** the body the server expects (live submitPO payload): one line per design + colour + item */
export function poPayload(st) {
  let lines = [];
  if (st.mode === 'simple') lines = st.lines.filter((l) => l.design || l.colour || l.item || l.qty || l.rate || l.remark)
    .map((l) => ({ design: l.design, colour: l.colour, item: l.item, qty: l.qty, uom: l.uom, rate: l.rate, remark: withCalc(l.remark, l.calc), main: !!l.main, lotPcs: '',
      vcode: (l.vcode || '').trim(), vendorNo: (l.vendorNo || '').trim() }));
  else st.designs.forEach((d) => d.colours.forEach((c) => { const setC = curPMode(c) === 'set'; c.items.filter((it) => it.item || it.qty || it.rate || it.remark).forEach((it) => lines.push({   // audit #8: an untouched empty item box is not sent
    design: d.design, colour: c.colour, item: it.item,
    qty: it.qty, uom: it.uom, rate: it.rate, remark: withCalc(it.remark, it.calc), main: false, lotPcs: c.lotPcs || '',
    vcode: (it.vcode || '').trim(), vendorNo: (d.vendorNo || '').trim(),
    inSet: !!(setC && (isPcsU(it.uom) ? !it.own : !!it.inm)) })); }));
  return { poDate: st.poDate, expectedDelivery: st.exp || '', orderBy: st.orderBy || '',
    supplier: st.isNew ? '' : st.supplier, newSupplier: st.isNew ? { name: st.ns.name, code: '', start: '400' } : null, lines };
}
/** "Repeat for another colour": same items (qty, unit, rate, note) and lot pieces, colour left to pick */
export function repeatColour(d, ci) {
  const c = d.colours[ci];
  const items = c.items.filter((x) => !x.extra).map((x) => ({ ...x, calc: undefined, base: Number(x.qty) > 0 ? Number(x.qty) : 0 }));
  d.colours.splice(ci + 1, 0, { colour: '', pmode: c.pmode, lotPcs: c.lotPcs, basePcs: Number(c.lotPcs) > 0 ? Number(c.lotPcs) : 0, open: true, items: items.length ? items : [item()] });
  c.open = false;
  return ci + 1;
}
/** live scaleCard: after "Repeat for another colour", changing the lot pieces scales every copied quantity */
export function scaleColour(c) {
  const t = Number(c.basePcs), n = Number(c.lotPcs);
  if (!(t > 0) || !(n > 0)) return false;
  c.items.forEach((x) => { if (x.base > 0) x.qty = String(Math.round(x.base * n / t * 100) / 100); });
  return true;
}
/** live autoMain: unless someone ticked Main by hand, the first PCS line of each design + colour is the Main (lot) line */
export function autoMain(st) {
  if (st.mainManual) return;
  const seen = {};
  st.lines.forEach((l) => { const k = key(l.design) + '|' + key(l.colour); l.main = String(l.uom).toUpperCase() === 'PCS' && !seen[k] && !!(l.design || l.colour); if (l.main) seen[k] = 1; });
}
/** live copyLine: the same design, item, note, qty, unit and rate on a new line below; colour left to pick */
export function copyLine(st, i) {
  const l = st.lines[i];
  st.lines.splice(i + 1, 0, line({ design: l.design, item: l.item, remark: l.remark, qty: l.qty, uom: l.uom, rate: l.rate }));
  autoMain(st); return i + 1;
}
/** live copyPO: an old PO's lines → a new PO (lot order when it has lot pieces, else single items with its Main ticks) */
export function fromPO(st, po, rows, supNames) {
  const sup = rows[0] && rows[0].sup, found = sup && sup !== '—' && (supNames || []).includes(sup);
  st.supplier = found ? sup : ''; st.copied = { po, found: !!found };
  st.orderBy = (rows[0] && rows[0].orderBy) || ''; st.exp = '';
  if (rows.some((r) => Number(r.lotPcs) > 0)) {
    st.mode = 'lot'; st.designs = [];
    rows.forEach((r) => {
      let d = st.designs.find((x) => x.design === r.design); if (!d) { d = { ...design(), colours: [], open: false }; d.design = r.design; st.designs.push(d); }
      let c = d.colours.find((x) => key(x.colour) === key(r.colour)); if (!c) { c = { colour: r.colour, lotPcs: r.lotPcs ? String(r.lotPcs) : '', open: false, items: [] }; d.colours.push(c); }
      c.items.push({ item: r.item, qty: String(r.qty ?? ''), uom: r.uom || 'PCS', rate: r.rate != null ? String(r.rate) : '', remark: noCalc(r.remark), own: false, _inSet: r.inSet === true });
    });
    // a copied PO whose colour was priced as a set opens in Set mode. If the saved rows carry the in_set flag (mixed set),
    // mark the "own rate" prints from it; otherwise fall back to the old pattern (2+ PCS prints, rate on one).
    st.designs.forEach((d) => d.colours.forEach((c) => { const pcs = c.items.filter((x) => /^pcs$/i.test(String(x.uom || '').trim())); const anyInSet = c.items.some((x) => x._inSet);
      if (anyInSet || (pcs.length >= 2 && pcs.filter((x) => Number(x.rate) > 0).length <= 1)) { c.pmode = 'set'; if (anyInSet) { pcs.forEach((x) => { x.own = !x._inSet; }); c.items.forEach((x) => { if (!/^pcs$/i.test(String(x.uom || '').trim())) x.inm = !!x._inSet; }); } }
      c.items.forEach((x) => { delete x._inSet; }); }));
    if (st.designs[0]) { st.designs[0].open = true; st.designs[0].colours[0].open = true; }
  } else {
    st.mode = 'simple'; st.mainManual = true;
    st.lines = rows.map((r) => line({ design: r.design, colour: r.colour, item: r.item, qty: String(r.qty ?? ''), uom: r.uom || 'PCS',
      rate: r.rate != null ? String(r.rate) : '', remark: noCalc(r.remark), main: r.main === 'Y' || r.main === true }));
    if (!st.lines.length) st.lines = [line()];
  }
  return st;
}
function mainTxt(ls) {
  const q = {}; ls.forEach((l) => { const n = Number(l.qty) || 0; if (l.main && n) q[l.uom] = (q[l.uom] || 0) + n; });
  return Object.keys(q).map((u) => fmtQty(q[u], u)).join(' & ') || '–';
}
const lotSum = (cs) => cs.reduce((s, c) => s + (Number(c.lotPcs) || 0), 0);
/** totals: quantity per unit and amount */
export function sums(items) {
  const q = {}; let a = 0;
  items.forEach((x) => { const n = Number(x.qty) || 0; if (!n) return; q[x.uom] = (q[x.uom] || 0) + n; a += n * (Number(x.rate) || 0); });
  return { q, a };
}
const allItems = (d) => d.colours.flatMap((c) => c.items);
function totTxt(items) {
  const { q, a } = sums(items), qs = Object.keys(q).map((u) => fmtQty(q[u], u)).join(' & ');
  if (!qs && !a) return '';   // Ankit 1 Dec: no "0 · ₹0" under an empty item
  return (qs || '0') + (data.rates ? ' · ' + fmtMoney(a) : '');
}
// Ankit 18 Dec: the print items (Front, Back+Sleeves, Dupatta …) are positions on the SAME garments, so the piece
// total must be the garment LOT, not the sum of the item lines (240+240+240 = 720 was a misrepresentation; the lot is 240).
// Lot pieces of a colour = the typed Lot-pcs if set, else the biggest PCS item (each print position = the garment count).
const colLot = (c) => { const n = Number(c.lotPcs); if (n > 0) return n;
  return Math.max(0, ...c.items.filter((x) => String(x.uom || '').toUpperCase() === 'PCS').map((x) => Number(x.qty) || 0)); };
const dLot = (d) => d.colours.reduce((s, c) => s + colLot(c), 0);
// pieces = the garment lot (not the summed print positions); metres/kg etc. still sum normally; + the ₹ on the full order.
function lotTxt(pcs, items) {
  const { q, a } = sums(items), parts = [];
  if (pcs > 0) parts.push(fmtQty(pcs, 'pcs'));
  Object.keys(q).forEach((u) => { if (!/^pcs$/i.test(u)) parts.push(fmtQty(q[u], u)); });   // non-piece units (MTR, KG…) are real sums
  const qs = parts.join(' & '), money = data.rates ? fmtMoney(a) : '';
  if (!qs && !money) return '';
  return [qs, money].filter(Boolean).join(' · ');
}
const isPcsU = (u) => /^pcs$/i.test(String(u || '').trim());   // a PCS print position (Front / Back+Sleeves / Dupatta …)
const pcsItems = (c) => c.items.filter((x) => isPcsU(x.uom));
// in-set pcs items = PCS print items NOT marked "own rate"; they share the one garment set rate (the rate lives on the first of them).
const insetItems = (c) => pcsItems(c).filter((x) => !x.own);
// A "garment set": colour is in Set mode and has in-set PCS prints sharing one rate per garment. The set rate is the first in-set item's rate.
const colSet = (c) => { if (!(data.rates && curPMode(c) === 'set')) return 0; const ins = insetItems(c); const r = Number((ins[0] || {}).rate) || 0; return r > 0 ? r : 0; };
// which pricing a colour shows: the user's explicit Set / Per-item choice (c.pmode). Fresh entry starts Per item so no rate box
// is ever hidden mid-typing; a copied PO that is already a set is marked set in fromPO (below). Never auto-flip during entry.
// 31 Dec night (Ankit): a set may also hold fabric in metres (front in pcs + digital back in mtr = one rate per garment), so the choice shows
// as soon as a colour has a pcs item and one more item. The set rate still lives on the first in-set PCS item (its qty = garments).
// A colour with only fabric lines can be a set too (Ankit 31 Dec night, choice 1): choosing Set price adds one "Garment Set" pcs line
// (qty = lot pcs, rate = set rate) that carries the money; the fabric lines sit in the set with no rate of their own.
const SET_ITEM = 'Garment Set';
const canSet = (c) => c.items.length >= 2;   // Ankit 31 Dec night: as soon as a colour has two items, in any units, Set price is offered
const curPMode = (c) => (canSet(c) ? (c.pmode === 'set' ? 'set' : 'item') : 'item');
const inSetM = (c, it) => curPMode(c) === 'set' && !isPcsU(it.uom) && !!it.inm;   // a fabric line marked "in set": no rate of its own
function colTxt(c) {   // the colour line: garments · (set rate /garment, when it is a set) · ₹ total
  const { q, a } = sums(c.items), lot = colLot(c), sr = colSet(c), qty = [];
  if (lot > 0) qty.push(fmtQty(lot, 'pcs'));
  Object.keys(q).forEach((u) => { if (!/^pcs$/i.test(u)) qty.push(fmtQty(q[u], u)); });
  const bits = [qty.join(' & ')];
  if (sr) bits.push(fmtMoney(sr) + '/' + L('garmentU'));
  if (data.rates && (a || qty.length)) bits.push(fmtMoney(a));
  return bits.filter(Boolean).join(' · ');
}

// ---- pick lists -------------------------------------------------------------------------------------------
const lists = () => {
  const f = data.form || {};
  return { sup: (data.suppliers || []).map((s) => s.name), colour: clean(f.colours), item: clean(f.items) };
};
/** the name a supplier had before it was renamed ('' if none) */
const oldOf = (name) => { const r = (data.suppliers || []).find((x) => x.name === name); return (r && r.old) || ''; };
function designList() {
  const have = new Set(DES.map((x) => x.d));
  return DES.concat(clean((data.form || {}).designs).filter((d) => !have.has(d)).map((d) => ({ d })));
}
/** where a search box writes: sup | d:di | c:di:ci | i:di:ci:ii */
function slot(k) {
  const [t, a, b, c] = k.split(':').map((x, i) => (i ? Number(x) : x));
  if (t === 'sup') return { get: () => S.supplier, set: (v) => { S.supplier = v; S.isNew = false; S.next = ''; supSmart(); nextNo(); } };
  if (t[0] === 's') { const l = S.lines[a], f = { sd: 'design', sc: 'colour', si: 'item' }[t];
    return { get: () => l[f], set: (v) => { l[f] = v; if (f === 'design') l.nd = null; autoMain(S); } }; }
  const d = S.designs[a];
  if (t === 'd') return { get: () => d.design, set: (v) => { d.design = v; d.nd = null; } };
  if (t === 'c') return { get: () => d.colours[b].colour, set: (v) => { d.colours[b].colour = v; } };
  return { get: () => d.colours[b].items[c].item, set: (v) => { d.colours[b].items[c].item = v; } };
}
function matches(k, q) {
  const t = k.split(':')[0], Ls = lists();
  // Ankit 11 Dec 23:41: no pick list is cut short — an empty box shows the whole list (A–Z; designs newest first, 200), typing narrows it
  const all = (list, get = (x) => x) => (!String(q || '').trim() ? [...list].sort((x, y) => String(get(x)).localeCompare(String(get(y)))) : find(list, q, 60, get));
  if (t === 'd' || t === 'sd') return !String(q || '').trim() ? designList().slice().sort((x, y) => (parseInt(String(y.d).replace(/\D/g, ''), 10) || 0) - (parseInt(String(x.d).replace(/\D/g, ''), 10) || 0)).slice(0, 200) : find(designList(), q, 60, (x) => x.d + ' ' + (x.n || ''));
  if (t === 'sc') return all(Ls.colour);
  if (t === 'c') { const [, a, b] = k.split(':').map(Number), used = S.designs[a].colours.filter((_, i) => i !== b).map((c) => key(c.colour));
    return all(Ls.colour.filter((c) => !used.includes(key(c)))); }
  if (t === 'sup') return all(Ls.sup, (x) => x + ' ' + (oldOf(x) || ''));   // a renamed supplier is found by its old name too
  // Ankit 11 Dec 23:39: the item box shows the WHOLE master list (in code order) until you type; typing narrows it (a code like DY01 works too)
  if (!String(q || '').trim()) return byCode(Ls.item);
  return find(Ls.item, q, 60, (x) => x + ' ' + codeOf(x));
}
const thumb = (x) => x.img ? `<img src="${esc(x.img)}" alt="" style="width:44px;height:54px;object-fit:cover;border-radius:6px">`
  : `<span class="tsn">${esc(String(x.d).slice(0, 6))}</span>`;
function listHtml(k, q) {
  const t = k.split(':')[0], m = matches(k, q);
  const isD = t === 'd' || t === 'sd';
  let h = m.map((x) => isD
    ? `<button type="button" class="tso" data-pick="${esc(k)}" data-v="${esc(x.d)}">${thumb(x)}<b>${esc(x.d)}</b> <small>${esc(x.n || '')}</small></button>`
    : `<button type="button" class="tso" data-pick="${esc(k)}" data-v="${esc(x)}">${codeOf(x) ? `<small class="tsc">${esc(codeOf(x))}</small>` : ''}<b>${esc(fmtName(x))}</b>${k === 'sup' && oldOf(x) ? ` <small>${esc(L('wasName'))} ${esc(fmtName(oldOf(x)))}</small>` : ''}</button>`).join('');
  const typed = String(q || '').trim().toUpperCase();
  // Ankit 11 Dec 20:01: colour and item come ONLY from the master list (Master Links → Lists) — no "Use … (new)" here; a new design is still allowed
  if (t === 'sup') h += `<button type="button" class="tso" data-newsup="1">＋ ${L('newSup')}</button>`;
  if (isD) h += `<button type="button" class="tso nd" data-nd="${t === 'sd' ? 'L' : ''}${k.split(':')[1]}" data-q="${esc(q || '')}">${L('newDesign')}</button>`;
  // 19 Dec: a colour that is already on this design says so (it used to say "Nothing found")
  const dup = t === 'c' && typed && (() => { const [, a, b] = k.split(':').map(Number); return S.designs[a].colours.some((c, i) => i !== b && key(c.colour) && key(c.colour).includes(key(typed))); })();
  return h || `<div class="tso"${dup ? ' data-dupcol' : ''}><small>${L(dup ? 'dupCol' : 'none')}</small></div>`;
}
const shown = (k, v) => (/^s?d(:|$)/.test(k) ? v : fmtName(v));   // designs stay as numbers; names in normal case (saved value unchanged)
const box = (k, ph, big) => `<div class="ts"><input data-ts="${k}" autocomplete="off" placeholder="${esc(ph)} – ${L('type')}"
  value="${esc(shown(k, slot(k).get()))}" style="${big ? 'font-size:16px;font-weight:700' : ''}"><div class="tsl" data-tsl="${k}" hidden></div></div>`;

// ---- drawing -----------------------------------------------------------------------------------------------
const CSS = `<style>.po-act{width:100%;min-height:44px;justify-content:center;text-align:center;white-space:normal;line-height:1.2}.ts{position:relative}.tsl{position:absolute;z-index:20;left:0;right:0;top:100%;background:var(--card);border:1px solid var(--sand);
  border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.15);max-height:340px;overflow:auto}.tso{display:flex;gap:10px;align-items:center;width:100%;
  min-height:48px;padding:6px 10px;border:0;border-bottom:1px solid var(--info-soft);background:var(--card);text-align:left;font-size:15px;border-radius:0}
  .tsc{min-width:38px;color:var(--mute);font-weight:700;font-size:12px}.tso.nd{color:var(--maroon);font-weight:700}.tsn{width:44px;height:54px;border-radius:6px;background:var(--tint);display:flex;align-items:center;
  justify-content:center;font-size:11px;font-weight:700;color:var(--maroon)}.blk{border-left:4px solid var(--maroon)}.cblk{background:var(--ivory);border:1px solid var(--sand);
  border-radius:10px;padding:10px;display:grid;gap:8px}.cblk+.cblk{margin-top:10px}.card.blk .cblk{background:var(--ivory);border:1px solid var(--sand);border-radius:12px;padding:12px;margin-top:12px}.card.blk.po-open{background:transparent;box-shadow:none;border-left:0;padding:0;gap:12px!important}.card.blk.po-open>.po-det,.card.blk.po-open>.cblk{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:14px;margin-top:0;box-shadow:0 3px 12px rgba(60,40,20,.09)}.card.blk.po-open>.po-det{border-left:5px solid var(--maroon)}.po-bt{font-weight:800;color:var(--maroon);font-size:13px}.hd{display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer}
  .tot{color:var(--gold);font-weight:700}.it{display:grid;gap:6px;border-top:1px dashed var(--sand);padding-top:8px}
  .po-cl{display:grid;grid-template-columns:minmax(0,1fr) 92px auto;gap:8px;align-items:end}.po-ca{display:flex;gap:6px;align-items:center;flex:none}.po-ca .chip{white-space:nowrap}.po-rx{color:var(--red);border-color:var(--red-soft)}
  .po-ir{display:grid;grid-template-columns:minmax(0,1.6fr) 72px 64px 84px minmax(70px,auto) 36px 36px;gap:6px;align-items:center}.po-ir.po-long .po-in{grid-column:1/-1}
  .po-nb.on{background:var(--gold-tint);border-color:#F3EADB;color:var(--gold-ink)}.po-nl{display:flex;gap:6px;align-items:center;background:var(--gold-tint);border-radius:10px;padding:4px 6px}.po-nl input{flex:1;min-width:0;border:0;background:transparent}
  .po-full{display:block;color:var(--mute);font-size:12px;line-height:1.35}.po-ask{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--maroon)}.po-ask span{flex:1 1 160px}.po-ask .po-rm{background:var(--red);color:var(--on-brand);border-color:var(--red)}
  .po-dh{align-items:flex-start}.po-dr{flex:1;min-width:0;display:grid;gap:4px}.po-dr small{color:var(--mute);font-size:13px}.po-d2{display:flex;gap:8px;align-items:center;justify-content:space-between}.po-d2 .ph-tabs{display:flex}.po-d2 .ph-tabs button{min-height:34px;padding:4px 12px;font-size:13px}
  .po-ir input,.po-ir select{min-width:0;width:100%}.po-un{padding:0 4px;border-radius:999px;background:var(--gold-soft);color:var(--maroon);font-weight:600}.po-am{text-align:right;font-variant-numeric:tabular-nums}
  .po-bt{display:flex;justify-content:space-between;gap:12px;align-items:flex-end}.po-bt span{display:grid}.po-bt small{color:var(--mute)}.po-btr{text-align:right}.po-big{font-size:20px;color:var(--maroon)}
  .po-x{min-width:36px;padding:0}.po-nt summary{color:var(--mute);font-size:13px;cursor:pointer;min-height:28px}
  .po-pm{display:flex;gap:6px;margin-top:2px;flex-wrap:wrap;align-items:center}.po-setr{display:flex;gap:8px;align-items:center;margin:2px 0}.po-setr input{width:120px}.po-setr label{flex:1}.po-inset{color:var(--mute);font-size:12px;align-self:center}
  .po-setr2{display:flex;align-items:center;gap:6px;background:var(--tint);border:1px solid var(--sand);border-radius:999px;padding:4px 6px 4px 11px;font-size:11.5px;color:var(--ink-2);font-weight:700}.po-setr2 input{width:62px;border:1.4px solid var(--sand);background:var(--card);border-radius:999px;padding:6px;font-size:13px;text-align:center;font-family:inherit}
  .po-row4{display:flex;gap:6px;margin-top:5px;flex-wrap:wrap}.po-row4 .chip{min-height:30px;padding:4px 11px;font-size:11.5px}.po-optb.on{background:var(--maroon);color:var(--on-brand);border-color:var(--maroon)}
  .po-vc{margin-top:2px}.po-vc input{max-width:240px;min-height:36px;padding:7px 10px;font-size:13px}
  .po-ownt{display:flex;gap:6px;margin-top:4px}.po-ownt .chip{min-height:30px;padding:3px 12px;font-size:12px}
  @media(max-width:560px){.po-ir,.po-ir.po-long{grid-template-columns:1fr 64px 1fr 30px 36px 36px}.po-ir .po-in,.po-ir.po-long .po-in{grid-column:1/5;grid-row:1}.po-ir .po-nb{grid-column:5;grid-row:1}.po-ir .po-xd{grid-column:6;grid-row:1}.po-ir .po-am,.po-ir .po-inset+span{grid-column:4/7}}</style>`;

const photoRow = (src, at, small) => `<div style="display:flex;gap:8px;align-items:center">${src ? `<img src="${esc(src)}" alt="" data-lb="${esc(at)}" style="width:${small ? 48 : 72}px;height:${small ? 60 : 90}px;object-fit:cover;border-radius:6px;cursor:zoom-in">` : ''}
  <button class="chip" data-gal="${at}" aria-label="${L('camera')} / ${L('gallery')}" title="${L('camera')} / ${L('gallery')}">📷</button></div>`;
// SKU under each colour (Ankit 5 Dec 16:31, from the approved mock): what will be made on save, or a warning when the colour has no code.
// For now a warning only — the save is not stopped until every colour has its code (Ankit decides when).
let CODES = null;   // { codes: { 'RED': 'RD' }, sizes: ['M', …] } from public.ruh_po_colour_codes
let PX = null;      // price index from ruh_po_prices() — ordered + received rates per item + design, for the cheaper-before hint
const PHW = { en: { cheap: 'cheaper before', was: 'was', last: 'last time' }, hi: { cheap: 'पहले सस्ता मिला', was: 'था', last: 'पिछली बार' }, bn: { cheap: 'আগে সস্তা ছিল', was: 'ছিল', last: 'গতবার' } };
// item-to-item + same-design-same-item hint for one item row (live as the rate is typed); only with the rates tick
function priceHintInner(d, it) {
  if (!PX || data.rates === false || !it || !it.item) return '';
  const w = PHW[lang()] || PHW.en, des = String(d.design || '').trim();
  const ci = cheaperItem(PX, it.item, it.uom, S.supplier, it.rate);
  const di = des ? lastDesignItem(PX, des, it.item, it.uom, it.rate) : null;
  const parts = [];
  if (ci) parts.push(`<span style="color:var(--maroon)">💡 ${w.cheap} — ${esc(fmtName(ci.sup) || '…')} ${fmtMoney(ci.rate)}${ci.date ? ` (${esc(fmtDate(ci.date))})` : ''}</span>`);
  if (di && di.up) parts.push(`<span style="color:var(--red)">↑ ${esc(des)} ${w.was} ${fmtMoney(di.rate)} ${w.last}</span>`);
  else if (di && !ci) parts.push(`<span class="muted">${esc(des)} ${w.was} ${fmtMoney(di.rate)}</span>`);
  return parts.join(' · ');
}
const SKW2 = { en: ['SKU', 'to', 'SKUs will be made on save', 'No colour code', 'SKU will not be made. Add the code in Master Links → Colours.'],
  hi: ['SKU', 'से', 'SKU सेव पर बनेंगे', 'रंग का कोड नहीं है', 'SKU नहीं बनेगा। Master Links → Colours में कोड जोड़ें।'],
  bn: ['SKU', 'থেকে', 'SKU সেভে তৈরি হবে', 'রঙের কোড নেই', 'SKU তৈরি হবে না। Master Links → Colours-এ কোড দিন।'] };
function skuLine(d, c) {
  const des = String(d.design || '').trim().toUpperCase().replace(/\s+/g, ''), col = String(c.colour || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!CODES || !CODES.codes || !des || !col || d.nd || /^TEST/.test(des)) return '';
  const w = SKW2[lang()] || SKW2.en, code = CODES.codes[col], z = CODES.sizes || [];
  return code ? `<div data-skuline="ok" style="background:var(--green-soft);color:var(--green);border-radius:10px;padding:8px 12px;font-size:13px"><b>${w[0]}</b> <span class="num">RUH${esc(des)}${esc(code)}</span>${z.length ? ` · ${esc(z[0])} ${w[1]} ${esc(z[z.length - 1])}<br><small>${z.length} ${w[2]}</small>` : ''}</div>`
    : `<div data-skuline="need" style="background:var(--gold-tint);color:var(--gold-ink);border-radius:10px;padding:8px 12px;font-size:13px"><b>${w[3]}</b><br><small>${w[4]}</small></div>`;
}
// 30 Dec (Ankit, mock approved): remove a colour asks on the row itself first; [question, keep]
const RMW = { en: ['Remove this colour and its items?', 'Keep'], hi: ['यह रंग और इसके आइटम हटाएँ?', 'रखें'], bn: ['এই রং ও এর আইটেম সরাবেন?', 'রাখুন'] };
function colourHtml(d, di, c, ci) {
  const hxc = spineCol(c.colour);   // 30 Dec: a distinct colour per block spine, so colours are told apart at a glance
  const many = d.colours.length > 1, rmw = RMW[lang()] || RMW.en, rx = many ? `<button class="chip po-x po-rx" data-xc="${di}:${ci}" aria-label="${L('del')}">✕</button>` : '';
  if (c.ask && many) return `<div class="cblk" style="border-left:5px solid #A8322A;background:var(--ivory)"><div class="po-ask"><span><b>${esc(fmtName(c.colour) || '—')}</b> · ${plural(c.items.length, L('item1'), L('items'))}<br>${rmw[0]}</span>
    <button class="chip" data-xk="${di}:${ci}">${rmw[1]}</button><button class="chip po-rm" data-xy="${di}:${ci}">${L('del')}</button></div></div>`;
  if (!c.open) return `<div class="cblk" style="border-left:5px solid ${hxc}"><div class="hd" data-fc="${di}:${ci}"><span><b>${esc(fmtName(c.colour) || '—')}</b><br>
    <small style="color:var(--mute)">${colLot(c) ? fmtQty(colLot(c), 'pcs') + ' · ' : ''}${plural(c.items.length, L('item1'), L('items'))} · <span class="tot" data-tot="c:${di}:${ci}">${colTxt(c)}</span></small></span>
    <span class="po-ca"><button class="chip" data-fc="${di}:${ci}">${L('open')} ▸</button>${rx}</span></div></div>`;
  const pm = curPMode(c), set = pm === 'set', pcs0 = pcsItems(c), setR = (insetItems(c)[0] || {}).rate || '';   // set pricing: ONE rate per garment for the in-set prints; items marked "own rate" price on their own
  return `<div class="cblk" style="border-left:5px solid ${hxc}">
    <div class="po-cl"><div><small class="label">${L('colour')}</small>${box(`c:${di}:${ci}`, L('colour'))}</div>
      <div><small class="label">${L('lotShort')}</small><input inputmode="numeric" placeholder="${L('lotShort')}" aria-label="${L('lotPcs')}" data-lot="${di}:${ci}" value="${esc(c.lotPcs)}" style="width:100%"></div>
      <div class="po-ca"><button class="chip" data-fc="${di}:${ci}">${L('fold')} ▾</button>${rx}</div></div>
    ${d.design && !d.nd ? warnHtml(`${di}:${ci}`, d.design, c.colour, c.keep, CODES && CODES.codes) : ''}
    ${canSet(c) ? `<div class="po-pm">${['set', 'item'].map((m) => `<button class="chip ${pm === m ? 'btn-main' : ''}" data-pmode="${m}" data-pc="${di}:${ci}">${L(m === 'set' ? 'setMode' : 'itemMode')}</button>`).join('')}${set && data.rates ? `<span class="po-setr2"><span>₹ / ${L('garmentU')}</span><input inputmode="decimal" placeholder="${L('rate')}" aria-label="${L('setRate')}" data-setrate="${di}:${ci}" value="${esc(setR)}"></span>` : ''}</div>` : ''}
    ${c.items.map((it, ii) => { const pcsU = isPcsU(it.uom), inset = set && (pcsU ? !it.own : !!it.inm);   // in-set print position: no separate rate, counted once in the garment set
      return `<div class="it">${it.extra ? `<small class="label">${L('extraTag')}</small>` : ''}
      <div class="po-ir${String(it.item || '').length > 28 ? ' po-long' : ''}"><div class="po-in">${box(`i:${di}:${ci}:${ii}`, L('item') + ' ' + (ii + 1))}</div>
        <input inputmode="decimal" placeholder="${L('qty')}" aria-label="${L('qty')}" data-n="qty" data-k="${di}:${ci}:${ii}" value="${esc(it.qty)}">
        <select class="po-un" aria-label="${L('uom')}" data-u="${di}:${ci}:${ii}">${uoms(it.uom).map((u) => `<option value="${esc(u)}" ${it.uom === u || String(it.uom || '').toUpperCase() === u ? 'selected' : ''}>${esc(unitText(u))}</option>`).join('')}</select>
        ${inset ? `<small class="po-inset">${L('inSet')}</small><span></span>` : (data.rates ? `<input inputmode="decimal" placeholder="${L('rate')}" aria-label="${L('rate')}" data-n="rate" data-k="${di}:${ci}:${ii}" value="${esc(it.rate)}">
        <b class="po-am" data-amt="${di}:${ci}:${ii}">${fmtMoney((Number(it.qty) || 0) * (Number(it.rate) || 0))}</b>` : '<span></span><span></span>')}
        <span class="po-x po-nb" aria-hidden="true"></span>
        ${c.items.length > 1 ? `<button class="chip po-x po-xd" data-xi="${di}:${ci}:${ii}" aria-label="${L('del')}">✕</button>` : '<span class="po-xd"></span>'}</div>
      ${String(it.item || '').length > 40 ? `<small class="po-full">${esc(fmtName(it.item))}</small>` : ''}
      <div class="po-row4">${set && (pcsU ? pcs0.length >= 2 : true) ? `<button class="chip ${inset ? 'btn-main' : ''}" data-own="${di}:${ci}:${ii}:set">${L('inSet')}</button><button class="chip ${inset ? '' : 'btn-main'}" data-own="${di}:${ci}:${ii}:own">${L('ownRate')}</button>` : ''}<button class="chip po-optb${(it.vcOpen || it.vcode) ? ' on' : ''}" data-vctog="${di}:${ci}:${ii}">${L('vcode')}</button><button class="chip po-optb${(it.noteOpen || it.remark) ? ' on' : ''}" data-nt="${di}:${ci}:${ii}">${L('remark')}</button></div>
      ${(it.vcOpen || it.vcode) ? `<div class="po-vc"><input placeholder="${L('vcode')}" aria-label="${L('vcode')}" data-vc="${di}:${ci}:${ii}" value="${esc(it.vcode)}" autocapitalize="characters"></div>` : ''}
      ${it.remark || it.noteOpen ? `<div class="po-nl"><input placeholder="${L('remark')}" aria-label="${L('remark')}" data-rm="${di}:${ci}:${ii}" value="${esc(it.remark)}"><button class="chip po-x" data-ntx="${di}:${ci}:${ii}" aria-label="${L('del')}">✕</button></div>` : ''}
      <small class="noprint" data-calc="${di}:${ci}:${ii}" style="display:block;color:var(--mute,var(--mute));font-size:12px">${esc(it.calc || '')}</small>
      <small class="po-ph" data-phint="${di}:${ci}:${ii}" style="display:block;font-size:12px;margin-top:3px;line-height:1.4">${inset ? '' : priceHintInner(d, it)}</small></div>`; }).join('')}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="chip po-act" data-ai="${di}:${ci}">${L('addItem')}</button>
      <button class="chip po-act" data-rc="${di}:${ci}">${L('repeat')}</button></div></div>`;
}
function newDesignHtml(d, di) {
  const n = d.nd;
  return `<div class="cblk"><span class="label">${L('newNo')}</span><b style="font-size:18px;color:var(--maroon)" data-ndno="${di}">${esc(n.next || '…')}</b>
    <input placeholder="${L('dName')}" data-ndn="${di}" value="${esc(n.name)}">
    <label class="label">${L('photo')}</label><input type="file" accept="image/*" capture="environment" data-ndp="${di}">
    ${n.photo ? `<img src="${esc(n.photo)}" alt="" style="width:90px;height:110px;object-fit:cover;border-radius:6px">` : ''}
    ${n.err ? `<div class="msg">${esc(n.err)}</div>` : ''}
    <div style="display:grid;grid-template-columns:2fr 1fr;gap:6px"><button class="btn-main big" data-ndm="${di}" ${n.busy || !n.next ? 'disabled' : ''}>${n.busy ? L('making') : L('make')}</button>
      <button class="big" data-ndx="${di}">${L('back')}</button></div></div>`;
}
function designHtml(d, di) {
  const info = DES.find((x) => x.d === d.design) || {};
  const head = `<div class="hd" data-fd="${di}">${d.design ? thumb({ d: d.design, img: photoOf(d.design) || info.img }) : ''}<b style="font-size:16px;flex:1">${esc(d.design || L('design') + ' ' + (di + 1))}</b>
    <span><b data-lsum="${di}">${dLot(d) ? fmtQty(dLot(d), 'pcs') + ' · ' : ''}</b>${nCol(d)} ${L(nCol(d) === 1 ? 'colour' : 'colours').toLowerCase()}<span class="tot" data-tot="d:${di}">${lotTxt(0, allItems(d)) ? ' · ' + lotTxt(0, allItems(d)) : ''}</span> ${d.open ? '▾' : '▸'}</span></div>`;
  if (!d.open) return `<div class="card blk">${head}</div>`;
  // 30 Dec (Ankit, mock approved): open card — the design number is written once, beside the photo; camera and New PO / History share the next line
  const headOpen = `<div class="hd po-dh" data-fd="${di}">${d.design ? thumb({ d: d.design, img: photoOf(d.design) || info.img }) : ''}<div class="po-dr">${box(`d:${di}`, L('design'), true)}<small>${head.slice(head.indexOf('<span><b data-lsum'), head.lastIndexOf('</div>'))}</small></div></div>`;
  const obs = orderByList(data), g2 = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';
  // 31 Dec (Ankit, mock): design 0 is a "Details" block — Design + Supplier side by side, dates, Vendor no. + Order by side by side. Photo / Camera / History stay below.
  // 31 Dec night (Ankit): Design and Supplier are TWO separate blocks, each a white box of its own; every colour below is its own box too.
  const detBlock = `<div class="po-det" style="display:grid;gap:8px">
    <small class="label po-bt">${L('design')}</small>
    <div style="display:flex;gap:10px;align-items:flex-start">${d.design ? thumb({ d: d.design, img: photoOf(d.design) || info.img }) : ''}
      <div style="flex:1;min-width:0;display:grid;gap:8px"><div style="${g2}">
        <div style="min-width:0"><small class="label">${L('design')}</small>${box(`d:${di}`, L('design'), true)}</div>
        <span style="min-width:0"><label class="label">${L('vendorNo')}</label><input data-vno="${di}" value="${esc(d.vendorNo)}" placeholder="${L('vendorNo')}" autocapitalize="characters" style="width:100%"></span></div>
        <small data-fd="${di}" style="cursor:pointer"><b data-lsum="${di}">${dLot(d) ? fmtQty(dLot(d), 'pcs') + ' · ' : ''}</b>${nCol(d)} ${L(nCol(d) === 1 ? 'colour' : 'colours').toLowerCase()}<span class="tot" data-tot="d:${di}">${lotTxt(0, allItems(d)) ? ' · ' + lotTxt(0, allItems(d)) : ''}</span> ${d.open ? '▾' : '▸'}</small></div></div></div>
  <div class="po-det" style="display:grid;gap:8px">
    <small class="label po-bt">${L('sup')}</small>
    <div style="${g2}"><div style="min-width:0"><small class="label">${L('sup')}</small>${S.isNew ? `<div class="muted" style="font-size:13px;padding:11px 2px">＋ ${L('newSup')}</div>` : box('sup', L('sup'))}</div>
      <span style="min-width:0"><label class="label">${L('orderBy')}</label>${obs.length ? `<select id="no" style="width:100%"><option value="">—</option>${obs.map((n) => `<option value="${esc(n)}" ${S.orderBy === n ? 'selected' : ''}>${esc(fmtName(n))}</option>`).join('')}</select>` : `<input disabled value="—" style="width:100%">`}</span></div>
    ${supHintHtml()}
    ${S.isNew ? `<div class="card" style="display:grid;gap:6px"><b>＋ ${L('newSup')}</b><input id="nsn" placeholder="${L('supName')}" autocapitalize="characters" value="${esc(S.ns.name)}"><div class="muted" data-nsprev style="font-size:13px">${nsPrevHtml()}</div><button class="chip" id="nsx">${L('back')}</button></div>` : ''}
    ${S.next ? `<div class="card"><span class="label">${L('next')}</span> <b style="font-size:16px">${esc(S.next)}</b></div>` : ''}
    <div style="${g2}"><span style="min-width:0"><label class="label">${L('poDate')}</label><input id="nd" type="date" style="min-width:0;width:100%" value="${esc(S.poDate)}"></span>
      <span style="min-width:0"><label class="label">${L('exp')}</label><input id="ne" type="date" style="min-width:0;width:100%" value="${esc(S.exp)}"></span></div></div>`;
  return `<div class="card blk po-open" style="display:grid;gap:8px">${di === 0 ? detBlock : headOpen}
    ${di !== 0 && d.design && !d.nd ? `<div class="po-vno"><small class="label">${L('vendorNo')}</small><input data-vno="${di}" value="${esc(d.vendorNo)}" placeholder="${L('vendorNo')}" autocapitalize="characters" style="width:100%"></div>` : ''}
    ${d.made ? `<small style="color:var(--green)">✓ ${L('made')} ${esc(d.design)}${d.made === 'Waiting' ? ' – ' + L('waitOk') : ''}</small>` : ''}
    ${d.nd ? newDesignHtml(d, di) : ''}
    ${d.design && !d.nd ? `<div class="po-d2"><button class="chip" data-gal="${di}" aria-label="${L('camera')} / ${L('gallery')}" title="${L('camera')} / ${L('gallery')}">${L('camera')}</button>${tabsHtml(`${di}`, d.design, d.tab)}</div>` : ''}
    ${d.photoMsg ? `<small style="color:var(--green)">✓ ${esc(d.photoMsg)}</small>` : ''}
    ${d.tab === 'hist' && d.design && !d.nd ? panelHtml(`${di}`, d.design, d.hpo, todayIST()) : `${d.design && !d.nd ? prevHtml(`${di}`, d.design, d.colours.map((c) => c.colour), di === 0 && !S.supplier && !S.isNew) : ''}
    ${d.colours.map((c, ci) => colourHtml(d, di, c, ci)).join('')}
    <button class="chip po-act" data-ac="${di}" style="justify-self:start">${L('addColour')}</button>`}
    ${S.designs.length > 1 ? `<button class="big" data-xd="${di}" style="justify-self:start">${L('delDesign')}</button>` : ''}</div>`;
}
/** Single items (live "simple" mode): one card per line — design, colour, item, qty, unit, Main, rate, note */
function lineHtml(l, i) {
  const src = photoOf(l.design, l.colour);
  return `<div class="cblk"><div class="hd"><b>${L('line')} ${i + 1}</b><span><button class="chip" data-lc="${i}">${L('copyLine')}</button>
      <button class="chip" data-lx="${i}">✕</button></span></div>
    ${box(`sd:${i}`, L('design'))}${l.nd ? newDesignHtml(l, 'L' + i) : ''}
    ${l.design && !l.nd ? photoRow(src, 'L' + i, true) : ''}${l.photoMsg ? `<small style="color:var(--green)">✓ ${esc(l.photoMsg)}</small>` : ''}
    ${l.design && !l.nd ? tabsHtml('L' + i, l.design, l.tab) : ''}
    ${l.tab === 'hist' && l.design && !l.nd ? panelHtml('L' + i, l.design, l.hpo, todayIST()) : ''}
    ${l.design && !l.nd && l.tab !== 'hist' && !l.colour ? prevHtml('L' + i, l.design, [], false) : ''}
    ${box(`sc:${i}`, L('colour'))}${l.design && !l.nd ? warnHtml('L' + i, l.design, l.colour, l.keep, CODES && CODES.codes) : ''}${box(`si:${i}`, L('item'))}
    <div style="display:grid;grid-template-columns:${data.rates ? '1fr 1fr 1fr' : '1fr 1fr'};gap:6px">
      <input inputmode="decimal" placeholder="${L('qty')}" data-ln="qty" data-li="${i}" value="${esc(l.qty)}">
      <select data-lu="${i}">${uoms(l.uom).map((u) => `<option value="${esc(u)}" ${l.uom === u || String(l.uom || '').toUpperCase() === u ? 'selected' : ''}>${esc(unitText(u))}</option>`).join('')}</select>
      ${data.rates ? `<input inputmode="decimal" placeholder="${L('rate')}" data-ln="rate" data-li="${i}" value="${esc(l.rate)}">` : ''}</div>
    <div style="display:flex;gap:8px;align-items:center"><input placeholder="${L('remark')}" data-lr="${i}" value="${esc(l.remark)}" style="flex:1">
      <label style="display:flex;gap:6px;align-items:center;font-weight:700;min-height:44px"><input type="checkbox" data-lm="${i}" ${l.main ? 'checked' : ''} style="width:24px;height:24px"> ${L('main')}</label></div>
    ${l.design || l.item ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><input placeholder="${L('vendorNo')}" aria-label="${L('vendorNo')}" data-lvn="${i}" value="${esc(l.vendorNo || '')}" autocapitalize="characters"><input placeholder="${L('vcode')}" aria-label="${L('vcode')}" data-lvc="${i}" value="${esc(l.vcode || '')}" autocapitalize="characters"></div>` : ''}
    ${data.rates ? `<div class="tot" data-tot="sa:${i}">${L('amt')} ${fmtMoney((Number(l.qty) || 0) * (Number(l.rate) || 0))}</div>` : ''}</div>`;
}
const modeHtml = () => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${['lot', 'simple'].map((m) => `<button class="big ${S.mode === m ? 'btn-main' : ''}" data-mode="${m}" style="padding:6px 8px;line-height:1.2;font-size:13.5px">${L(m === 'lot' ? 'modeLot' : 'modeOne')}</button>`).join('')}</div>`;
function itemsHtml() {
  if (S.mode === 'simple') return `${howTo(esc(L('oneHelp')))}${S.lines.map(lineHtml).join('')}
      <button id="al" class="big" style="width:100%">${L('addLine')}</button>
      <div class="card"><b>${L('lot')}:</b> <b data-tot="slot">${mainTxt(S.lines)}</b><br>
        <b>${L('poTotal')}:</b> <span class="tot" data-tot="sl">${totTxt(S.lines)}</span></div>`;
  return `${S.designs.map((d, di) => designHtml(d, di) + (di === 0 && !d.open ? `<div class="card">${detailsHtml()}</div>` : '')).join('')}
      <button id="ad" class="big" style="width:100%">${L('addDesign')}</button>
      <div class="card po-bt"><span><small>${L('lotTotal')}</small><b data-lsum="po">${fmtQty(S.designs.reduce((s, d) => s + dLot(d), 0), 'pcs')}</b></span>
        <span class="po-btr"><small>${L('poTotal')}</small><b class="po-big" data-tot="po">${lotTxt(0, S.designs.flatMap(allItems)) || (data.rates ? fmtMoney(0) : '')}</b></span></div>`;
}
const uoms = (cur) => { const base = clean((data.form || {}).uoms).map((u) => String(u).toUpperCase()), L0 = base.length ? base : ['PCS', 'MTR', 'KG'];
  return [...new Set([...L0, ...(cur && !L0.includes(String(cur).toUpperCase()) ? [cur] : [])])]; };   // Ankit 11 Dec: units from Master Links → Units (PCS, MTR, KG); an old row keeps its own unit

/** PO details: supplier (+ new supplier), PO number, PO date, delivery date, order by. Design first (19 Dec): in a lot order it sits inside the first design, under its tabs. */
function detailsHtml() {
  const obs = orderByList(data);
  return `<div data-podetails style="display:grid;gap:8px"><label class="label">${L('sup')}</label>${S.isNew ? '' : box('sup', L('sup'))}
      ${supHintHtml()}
      ${S.isNew ? `<div class="card" style="display:grid;gap:6px"><b>＋ ${L('newSup')}</b><input id="nsn" placeholder="${L('supName')}" autocapitalize="characters" value="${esc(S.ns.name)}">
        <div class="muted" data-nsprev style="font-size:13px">${nsPrevHtml()}</div><button class="chip" id="nsx">${L('back')}</button></div>` : ''}
      ${S.next ? `<div class="card"><span class="label">${L('next')}</span> <b style="font-size:16px">${esc(S.next)}</b></div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        <span style="min-width:0"><label class="label">${L('poDate')}</label><input id="nd" type="date" style="min-width:0;width:100%" value="${esc(S.poDate)}"></span>
        <span style="min-width:0"><label class="label">${L('exp')}</label><input id="ne" type="date" style="min-width:0;width:100%" value="${esc(S.exp)}"></span></div>
      ${obs.length ? `<label class="label">${L('orderBy')}</label><select id="no"><option value="">—</option>${obs.map((n) => `<option value="${esc(n)}" ${S.orderBy === n ? 'selected' : ''}>${esc(fmtName(n))}</option>`).join('')}</select>` : ''}</div>`;
}
function draw() {
  setTitle('PO', 'New PO');
  const f = data.form || {};
  let body;
  if (S.saved) {
    const doc = poDocHtml(data, S.saved.poNo) || '';   // audit #9 / #44
    body = `<div class="noprint" style="color:var(--green);font-weight:600;font-size:16px">✓ ${L('saved')}: ${esc(S.saved.poNo)}</div>
      ${doc ? `<style>${PO_DOC_CSS}</style><div class="slip" style="padding:0">${doc}</div>` : `<div class="card">${esc({ hi: 'PO सेव हो गया। नेट धीमा है — छापने या भेजने के लिए इसे All POs से खोलें।', bn: 'PO সেভ হয়েছে। নেট ধীর — ছাপতে বা পাঠাতে All POs থেকে খুলুন।' }[lang()] || 'The PO is saved. The network is slow — open it from All POs to print or share.')}</div>`}
      <button id="nw" class="btn-main big noprint" style="width:100%" ${S.sharing ? 'disabled' : ''}>${S.sharing ? '…' : swWords(lang())[0]}</button><button id="np" class="big noprint" style="width:100%">${L('print')}</button><button id="nst" class="big noprint" style="width:100%">🏷 ${esc({ hi: 'SKU स्टिकर प्रिंट करें', bn: 'SKU স্টিকার প্রিন্ট' }[lang()] || 'Print SKU sticker')}</button><button id="nc" class="big noprint" style="width:100%">${L('copyNew')}</button><button id="nn" class="big noprint" style="width:100%">${L('blank')}</button>`;
  } else {
    body = `${S.copied ? `<div class="card" id="cpn" style="border-left:4px solid var(--gold)">${L('copied')} <b>${esc(S.copied.po)}</b>${S.copied.found ? '' : ' (' + L('noSup') + ')'}${howTo(esc(L('copiedNote')))}</div>` : ''}
      ${modeHtml()}${S.mode === 'simple' ? detailsHtml() : ''}${itemsHtml()}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      ${S.review ? reviewHtml() : `<div data-postick style="position:sticky;bottom:0;z-index:4;background:var(--ivory,var(--ivory));padding:8px 0 calc(8px + env(safe-area-inset-bottom));box-shadow:0 -10px 14px -10px rgba(34,27,24,.18)"><button id="nr" class="btn-main big" style="width:100%">${L('review')}</button></div>`}`;
  }
  root.innerHTML = `${CSS}${HCSS}${S.noPo ? '' : '<i hidden data-route="new"></i>'}${topBar({ titleHtml: L('title'), back: 'id="nb"', backLabel: L('back'), practice: poTest() })}
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:10px">${S.noPo && !S.saved ? `<div class="msg" data-nopo>${esc(L('noPoBar'))}</div>` : ''}${body}</main>`;
  bind();
  if (S.focus) { const e = root.querySelector(`[data-ts="${S.focus}"]`); S.focus = ''; if (e) { e.focus(); showList(e); } }
}
/** live "Review & Create PO": every line once more before it is made */
/** colours of a design that hold something (19 Dec: an empty colour row is not counted; a fresh design still reads 1) */
const nCol = (d) => Math.max(1, d.colours.filter((c) => c.colour || c.items.some((x) => x.item || Number(x.qty) > 0)).length);
function reviewHtml() {
  const rows = poPayload(S).lines.filter((l) => l.design || l.item || l.qty);
  const gaps = rateGaps();
  return `<div class="card" id="rv" style="display:grid;gap:6px;border:2px solid var(--maroon)"><b>${L('check')}</b>
    ${smartNotes()}
    ${newColourNotes().length ? `<div data-newcolflag="${newColourNotes().length}" style="color:var(--gold-ink);background:var(--gold-tint);border-radius:10px;padding:8px 10px;font-size:13px">⚑ ${newColourNotes().map((x) => esc(x) + ' ' + esc(hw('newCol'))).join('<br>')}</div>` : ''}
    ${S.exp && S.poDate && S.exp < S.poDate ? `<div data-dateflag="exp" style="color:var(--red);font-weight:600">⚑ ${L('expEarly')}</div>` : ''}${S.poDate && S.poDate > todayIST() ? `<div data-dateflag="future" style="color:var(--red);font-weight:600">⚑ ${L('poFuture')}</div>` : ''}
    ${gaps.length ? `<div data-rateflag="${gaps.length}" style="color:var(--red);font-weight:600">⚑ ${L('noRate')} ${gaps.join(', ')}</div>` : ''}
    <div data-rvhead>${[fmtName(S.isNew ? S.ns.name : S.supplier), S.next || '', fmtDate(S.poDate) + (S.exp ? ' → ' + fmtDate(S.exp) : '')].filter((x) => String(x || '').trim()).map(esc).join(' · ')}</div>
    ${S.orderBy ? `<small class="muted" data-rvob>${L('orderBy')}: ${esc(fmtName(S.orderBy))}</small>` : ''}
    <table style="width:100%;font-size:14px;border-collapse:collapse">${rows.map((l, i) => { const p0 = rows[i - 1], first = !p0 || p0.design !== l.design || p0.colour !== l.colour, amt = (Number(l.qty) || 0) * (Number(l.rate) || 0), sm = 'style="color:var(--mute);font-size:12px"';
      // 2 Jan 2027 (Nancy's photo, 31 Dec): the check box shows what will print — item code, vendor's design no. and code, lot pieces, line amount
      return `<tr style="border-top:1px solid var(--sand);vertical-align:top"><td>${esc(l.design)}${first && l.vendorNo ? `<br><small ${sm} data-rvvn>${esc(l.vendorNo)}</small>` : ''}</td>
      <td>${esc(fmtName(l.colour))}${first && Number(l.lotPcs) > 0 ? `<br><small ${sm} data-rvlot>${L('lotShort')} ${esc(l.lotPcs)}</small>` : ''}</td>
      <td>${codeOf(l.item) ? `<small class="tsc" data-rvcode>${esc(codeOf(l.item))}</small> ` : ''}${esc(fmtName(l.item))}${l.main ? ` <small class="label">(${L('main')})</small>` : ''}${l.vcode ? `<br><small ${sm} data-rvvc>${esc(l.vcode)}</small>` : ''}</td>
      <td style="text-align:right;white-space:nowrap"><b>${esc(l.qty)}</b> ${esc(unitText(l.uom))}</td>${data.rates ? `<td style="text-align:right;white-space:nowrap">${l.inSet ? `<small ${sm}>${L('inSet')}</small>` : esc(fmtMoney(l.rate))}${amt > 0 ? `<br><small ${sm} data-rvamt>${esc(fmtMoney(amt))}</small>` : ''}</td>` : ''}</tr>`; }).join('')}</table>
    <div class="tot">${S.mode === 'simple' ? L('lot') + ' ' + mainTxt(S.lines) + ' · ' + totTxt(S.lines) : totTxt(S.designs.flatMap(allItems))}</div>
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:6px"><button class="big" id="rb">${L('edit')}</button>
      <button id="nv" class="btn-main big" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('create')}</button></div></div>`;
}
function updTotals() {
  root.querySelectorAll('[data-amt]').forEach((e) => { const [a, b, c] = e.dataset.amt.split(':').map(Number), it = ((S.designs[a] || {}).colours || [])[b] && S.designs[a].colours[b].items[c];
    if (it) e.textContent = fmtMoney((Number(it.qty) || 0) * (Number(it.rate) || 0)); });
  root.querySelectorAll('[data-tot]').forEach((e) => {
    const [t, a, b] = e.dataset.tot.split(':'), d = S.designs[Number(a)];
    if (t === 'sl') { e.textContent = totTxt(S.lines); return; }
    if (t === 'slot') { e.textContent = mainTxt(S.lines); return; }
    if (t === 'sa') { const l = S.lines[Number(a)]; e.textContent = L('amt') + ' ' + fmtMoney((Number(l.qty) || 0) * (Number(l.rate) || 0)); return; }
    if (t === 'po') { const m = lotTxt(0, S.designs.flatMap(allItems)); e.textContent = m || (data.rates ? fmtMoney(0) : ''); return; }
    if (t === 'd') { const m = lotTxt(0, allItems(d)); e.textContent = m ? ' · ' + m : ''; return; }
    e.textContent = colTxt(d.colours[Number(b)]);
  });
  root.querySelectorAll('[data-clot]').forEach((e) => { const [a, b] = e.dataset.clot.split(':').map(Number), c = S.designs[a] && S.designs[a].colours[b]; if (c) e.textContent = colLot(c) ? '· ' + fmtQty(colLot(c), 'pcs') : ''; });
  root.querySelectorAll('[data-lsum]').forEach((e) => { const v = e.dataset.lsum === 'po' ? S.designs.reduce((s, dd) => s + dLot(dd), 0) : dLot(S.designs[Number(e.dataset.lsum)]);
    e.textContent = e.dataset.lsum === 'po' ? fmtQty(v, 'pcs') : v ? fmtQty(v, 'pcs') + ' · ' : ''; });
}
const syncMain = () => root.querySelectorAll('[data-lm]').forEach((e) => { e.checked = !!S.lines[Number(e.dataset.lm)].main; });
function showList(inp) {
  const k = inp.dataset.ts, l = root.querySelector(`[data-tsl="${k}"]`);
  // 19 Dec: a New design form that is open for an earlier typing (say 5148) must not stay while another number is typed (5184)
  { const [t, ix] = k.split(':'), ref = t === 'sd' ? 'L' + ix : t === 'd' ? ix : null, o = ref != null ? tgt(ref) : null;
    if (o && o.nd && !o.nd.busy && String(inp.value) !== String(o.nd.q || '')) { o.nd = null; const f = root.querySelector(`[data-ndno="${ref}"]`); if (f && f.closest('.cblk')) f.closest('.cblk').remove(); } }
  l.innerHTML = listHtml(k, inp.value); l.hidden = false;
  l.querySelectorAll('[data-pick]').forEach((b) => b.onmousedown = (ev) => { ev.preventDefault(); const v = b.dataset.v; slot(k).set(v); afterPick(k); draw();
    // 2 Jan 2027: an item with no code (just added in Masters while this PO is open) — read the codes once more; redraw only if it now has one
    if (/^s?i:/.test(k) && v && !codeOf(v)) loadCodes(true).then(() => { if (codeOf(v) && root && root.isConnected && !S.review) draw(); }); });
  const ns = l.querySelector('[data-newsup]'); if (ns) ns.onmousedown = (ev) => { ev.preventDefault(); S.isNew = true; S.supplier = ''; S.next = ''; draw(); };
  const nd = l.querySelector('[data-nd]'); if (nd) nd.onmousedown = (ev) => { ev.preventDefault(); startNewDesign(nd.dataset.nd, nd.dataset.q); };
}
/** after a pick, go on to the next empty box (design → colour → item), so the hand never hunts for it */
function afterPick(k) {
  const [t, a, b, c] = k.split(':');
  if (t === 'sup') { const d0 = S.mode === 'lot' && S.designs[0]; if (d0 && d0.design && !d0.colours[0].colour) S.focus = 'c:0:0'; return; }
  if (t === 'd' || t === 'sd') { const o = t === 'd' ? S.designs[Number(a)] : S.lines[Number(a)]; o.tab = 'new'; o.hpo = null; }   // a new design number starts on New PO
  if (t[0] === 's') { const l = S.lines[Number(a)]; if (t === 'sd' && !l.colour) S.focus = `sc:${a}`; else if (t === 'sc' && !l.item) S.focus = `si:${a}`; else if (t === 'si') S.focusLQ = a; return; }
  const d = S.designs[Number(a)];
  if (t === 'd' && Number(a) === 0 && !S.supplier && !S.isNew) S.focus = 'sup';   // design first (19 Dec): then the supplier
  else if (t === 'd' && !d.colours[0].colour) S.focus = `c:${a}:0`;
  else if (t === 'c' && !d.colours[Number(b)].items[0].item) S.focus = `i:${a}:${b}:0`;
  else if (t === 'i') { S.focusQty = `${a}:${b}:${c}`; fromLast(d.colours[Number(b)], d.colours[Number(b)].items[Number(c)]); }
}
// SF-1: a design/colour/item/supplier box only commits to state on a pick (or after a 150 ms blur). If the person types
// and taps Review/Create at once, the field could still be sent blank and the server returns a confusing "… required".
// Before building the payload, commit any box whose typed text is exactly a saved entry; if a box has text that matches
// nothing, stop and point at that exact box so they pick it (or tap "Use … as new"). Never silently send blank.
function commitPending() {
  let bad = null;
  root.querySelectorAll('[data-ts]').forEach((e) => {
    if (!e.isConnected) return;
    const k = e.dataset.ts, s = slot(k), txt = String(e.value || '').trim();
    if (!txt || key(txt) === key(s.get())) return;                 // empty, or already what we hold
    const hit = matches(k, txt).find((x) => key(x.d || x) === key(txt));
    if (hit) s.set(hit.d || hit);                                  // typed the exact name of a list entry → take it
    else if (!bad) bad = { k, txt };                               // typed something not in the list → must be picked
  });
  return bad;
}
/** a missing rate never stops the PO (Ankit 13 Dec 20:43): it is saved as 0 and shown as a red flag, here and in Run check */
// Rate-missing flag. In a garment set, only the FIRST pcs line carries the set rate — the other pcs lines are "in set"
// (rate blank on purpose), so they must NOT be flagged (Ankit 31 Dec). Non-pcs items and per-item colours still need their own rate.
const rateGaps = () => {
  if (data.rates === false) return [];
  if (S.mode === 'simple') return poPayload(S).lines.map((l, i) => (Number(l.rate) > 0 ? 0 : i + 1)).filter(Boolean);
  const gaps = []; let i = 0;
  S.designs.forEach((d) => d.colours.forEach((c) => {
    const set = curPMode(c) === 'set'; let firstInset = true;
    c.items.filter((it) => it.item || it.qty || it.rate || it.remark).forEach((it) => {
      i += 1;
      if (set && !isPcsU(it.uom) && it.inm) { /* fabric in set: priced inside the garment set rate */ }
      else if (set && isPcsU(it.uom) && !it.own) { if (firstInset) { firstInset = false; if (!(Number(it.rate) > 0)) gaps.push(i); } }   // only the set-rate line (first in-set print) counts; the rest are in set
      else if (!(Number(it.rate) > 0)) gaps.push(i);   // non-pcs, per-item colours, and "own rate" prints each need their own rate
    });
  }));
  return gaps;
};
function flagBad(bad) {
  const [t, a, b] = bad.k.split(':');
  const d = (t === 'd' || t === 'c' || t === 'i') && S.designs[Number(a)];
  if (d) { d.open = true; if (t === 'i' && d.colours[Number(b)]) d.colours[Number(b)].open = true; }
  S.err = L('pick').replace('{v}', fmtName(bad.txt)); S.review = false; S.focus = bad.k; draw();
}
/** part 2 (Ankit 07:42): unit + rate from the last PO of this item; pcs qty = lot pcs; mtr qty = per-piece × lot pcs. Staff can change every one. */
export function lotQty(c, it) {
  const n = Number(c.lotPcs); if (!(n > 0) || it.qtyHand) return false;
  if (String(it.uom).toUpperCase() === 'PCS') { it.qty = String(n); return true; }
  if (Number(it.perPc) > 0) { it.qty = String(Math.round(it.perPc * n * 100) / 100); return true; }
  return false;
}
async function fromLast(c, it) {
  const name = it.item; if (!name) return;
  try { const r = await rpc('ruh_po_item_last', { p_item: name, p_sup: S.supplier || null });
    if (!r || typeof r !== 'object' || it.item !== name || !root) return;
    const di = S.designs.findIndex((d) => d.colours.includes(c)); if (di < 0) return;
    const k = `${di}:${S.designs[di].colours.indexOf(c)}:${c.items.indexOf(it)}`, el = (q) => root.querySelector(q);
    const qEl = el(`[data-n="qty"][data-k="${k}"]`), rEl = el(`[data-n="rate"][data-k="${k}"]`), uEl = el(`[data-u="${k}"]`);
    if (!qEl || !rEl || !uEl) return;   // the row is not on screen any more: change nothing
    if (['PCS', 'MTR'].includes(r.uom) && !it.qtyHand) { it.uom = r.uom; uEl.value = r.uom; }
    if (r.rate != null && !rEl.value.trim()) { it.rate = String(r.rate); rEl.value = it.rate; }
    if (Number(r.per_pc) > 0) it.perPc = Number(r.per_pc);
    if (!qEl.value.trim() && lotQty(c, it)) qEl.value = it.qty;
    updTotals();
  } catch (_) { /* no last PO: staff type as before */ }
}
function bind() {
  const $ = (s) => root.querySelector(s), on = (s, ev, fn) => { const e = $(s); if (e) e[ev] = fn; }, all = (s, fn) => root.querySelectorAll(s).forEach(fn);
  const ix = (s) => s.split(':').map(Number);
  wireVoice(root, VOICE);   // PO phase 3: speak a PO
  bindHist();
  on('#nb', 'onclick', async () => { if (await askLeave(!S.saved && !!(S.supplier || S.isNew || poPayload(S).lines.some((l) => l.design || l.item || l.qty)), root.querySelector('#nv') || root.querySelector('#nr'))) onBack(); });   // Yes, save = the Review step (or Create PO when already on it)
  on('#nsn', 'oninput', (e) => { S.ns.name = e.target.value.toUpperCase(); nsPreview(); });   // one supplier list (19 Dec): the code is made by itself
  on('#nsx', 'onclick', () => { S.isNew = false; draw(); });
  on('#nd', 'onchange', (e) => { S.poDate = e.target.value; if (S.expAuto && S.supHint && S.supHint.avg != null) { S.exp = addDays(S.poDate, S.supHint.avg); draw(); } });
  on('#ne', 'onchange', async (e) => { const v = e.target.value, prev = S.exp;   // 30 Dec: a backdated delivery (old PO) is allowed, but ask once
    if (v && v < todayIST() && !(await sure({ hi: 'यह डिलीवरी तारीख़ आज से पहले की है — पुराना PO डाल रहे हैं? पक्का?', bn: 'এই ডেলিভারি তারিখ আজকের আগে — পুরনো PO দিচ্ছেন? নিশ্চিত?' }[lang()] || 'This delivery date is before today — entering an old (back-dated) PO? Are you sure?'))) { e.target.value = prev || ''; return; }
    S.exp = v; S.expAuto = false; });
  on('#no', 'onchange', (e) => { S.orderBy = e.target.value; });
  all('[data-ts]', (e) => {
    e.onfocus = () => showList(e); e.oninput = () => showList(e);
    e.onblur = () => setTimeout(() => { if (!e.isConnected) return;   // audit #25: the row was removed or redrawn meanwhile
      const l = root.querySelector(`[data-tsl="${e.dataset.ts}"]`); if (l) l.hidden = true;
      // typed the exact name of a list entry and walked away → take it; anything else stays as it was
      const s = slot(e.dataset.ts), m = matches(e.dataset.ts, e.value)[0], v = m && (m.d || m);
      if (v && key(v) === key(e.value) && s.get() !== v) { s.set(v); draw(); } else if (key(e.value) !== key(s.get())) e.value = shown(e.dataset.ts, s.get()); }, 150);
  });
  all('[data-n]', (e) => e.oninput = () => { e.value = num(e.value); const [a, b, c] = ix(e.dataset.k); const it = S.designs[a].colours[b].items[c]; it[e.dataset.n] = e.value; if (e.dataset.n === 'qty') { it.qtyHand = !!e.value; if (e.dataset.settling && e.dataset.formula) it.calc = calcTxt(e.dataset.formula, e.value); else { delete it.calc; delete e.dataset.formula; } const cr = root.querySelector(`[data-calc="${e.dataset.k}"]`); if (cr) cr.textContent = it.calc || ''; } updTotals();
    if (e.dataset.n === 'rate') { const ph = root.querySelector(`[data-phint="${e.dataset.k}"]`); if (ph) ph.innerHTML = priceHintInner(S.designs[a], it); } });
  all('[data-u]', (e) => e.onchange = () => { const [a, b, c] = ix(e.dataset.u); const col = S.designs[a].colours[b], was = canSet(col); col.items[c].uom = e.value; if (was !== canSet(col) || curPMode(col) === 'set') draw(); else updTotals(); });   // the Set / Per item choice follows the units
  all('[data-rm]', (e) => e.oninput = () => { const [a, b, c] = ix(e.dataset.rm); S.designs[a].colours[b].items[c].remark = e.value; });
  all('[data-vc]', (e) => e.oninput = () => { const [a, b, c] = ix(e.dataset.vc); S.designs[a].colours[b].items[c].vcode = e.value; });   // vendor code per part
  all('[data-vctog]', (b) => b.onclick = () => { const [a, c, i] = ix(b.dataset.vctog), it = S.designs[a].colours[c].items[i]; it.vcOpen = !it.vcOpen; draw(); const f = root.querySelector(`[data-vc="${b.dataset.vctog}"]`); if (f) f.focus(); });   // Vendor code chip: show/hide the code box
  all('[data-vno]', (e) => e.oninput = () => { S.designs[Number(e.dataset.vno)].vendorNo = e.value; });   // vendor's design no. per design
  // Set price / Per item (Ankit 19 Dec): switch a colour between one rate for the garment set and a rate on each print.
  all('[data-pmode]', (b) => b.onclick = () => { const [a, c] = ix(b.dataset.pc), col = S.designs[a].colours[c], m = b.dataset.pmode;
    if (m === 'set' && !pcsItems(col).length) { col.items.unshift({ ...item('PCS'), item: SET_ITEM, qty: String(col.lotPcs || ''), auto: true }); col.items.forEach((x) => { if (!isPcsU(x.uom)) { x.inm = true; x.rate = ''; } }); }   // fabric-only colour: the set line carries the rate
    if (m === 'item' && col.items.some((x) => x.auto)) { col.items = col.items.filter((x) => !x.auto); col.items.forEach((x) => { x.inm = false; }); if (!col.items.length) col.items.push(item()); }
    if (m === 'set') { const ins = col.items.filter((x) => isPcsU(x.uom) && !x.own), r = (ins.find((x) => Number(x.rate) > 0) || {}).rate || ''; ins.forEach((x, i) => { x.rate = i === 0 ? r : ''; }); }   // keep one rate as the garment set rate for the in-set prints, clear the rest
    col.pmode = m; draw(); });
  all('[data-setrate]', (e) => e.oninput = () => { e.value = num(e.value); const [a, c] = ix(e.dataset.setrate), ins = S.designs[a].colours[c].items.filter((x) => isPcsU(x.uom) && !x.own); ins.forEach((x, i) => { x.rate = i === 0 ? e.value : ''; }); updTotals(); });
  // "in set" / "own rate" per pcs item (Ankit 31 Dec): mark a print as its own rate inside a Set-price colour, or put it back in the garment set.
  all('[data-own]', (b) => b.onclick = () => { const p = b.dataset.own.split(':'), a = +p[0], ci = +p[1], ii = +p[2], toOwn = p[3] === 'own', col = S.designs[a].colours[ci], it = col.items[ii];
    if (it && !isPcsU(it.uom)) { if (!!it.inm === !toOwn) return; it.inm = !toOwn; if (it.inm) it.rate = ''; draw(); return; }   // fabric line: in set = no own rate
    if (!it || it.own === toOwn) return;
    const r0 = (col.items.filter((x) => isPcsU(x.uom) && !x.own).find((x) => Number(x.rate) > 0) || {}).rate || '';   // current garment set rate, before the change
    it.own = toOwn; if (toOwn) it.rate = '';   // breaking out: start its own rate blank
    const ins = col.items.filter((x) => isPcsU(x.uom) && !x.own); ins.forEach((x, i) => { x.rate = i === 0 ? r0 : ''; });   // keep the set rate on the first in-set print
    draw(); });
  all('[data-lot]', (e) => { e.onblur = () => { if (!e.dataset.calcing && /\./.test(e.value)) { e.value = lotWhole(e.value); e.oninput(); } };
    e.oninput = () => { e.value = lotTyping(e.value); const [a, b] = ix(e.dataset.lot), c = S.designs[a].colours[b]; c.lotPcs = lotWhole(e.value);
    c.items.forEach((x) => { if (x.auto) x.qty = String(c.lotPcs || ''); });   // the Garment Set line always equals the lot pieces
    let ch = scaleColour(c) || c.items.some((x) => x.auto); c.items.forEach((x) => { if ((!ch || !(x.base > 0)) && lotQty(c, x)) ch = true; });   // audit #29: items added after Repeat follow the lot pieces too
    if (ch) c.items.forEach((x, ii) => { const q = root.querySelector(`[data-n="qty"][data-k="${a}:${b}:${ii}"]`); if (q) q.value = x.qty; });
    updTotals(); }; });
  all('[data-lb]', (e) => e.onclick = () => lightbox(e.src));
  all('[data-cam],[data-gal]', (b) => b.onclick = () => takePhoto(b.dataset.cam || b.dataset.gal, !!b.dataset.cam));
  on('#nr', 'onclick', () => { const bad = commitPending(); if (bad) return flagBad(bad);
    S.review = true; S.err = ''; draw(); const r = root.querySelector('#rv'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'center' }); });
  on('#rb', 'onclick', () => { S.review = false; draw(); });
  on('#nc', 'onclick', () => { const old = S; S = fresh(); Object.assign(S, { supplier: old.supplier, isNew: false, next: '', orderBy: old.orderBy,
    designs: old.designs.map((d) => ({ ...d, open: true, nd: null, made: '', photoMsg: '', tab: 'new', hpo: null, colours: d.colours.map((c) => ({ ...c, items: c.items.map((x) => ({ ...x })) })) })),
    mode: old.mode, mainManual: old.mainManual, lines: old.lines.map((l) => ({ ...l, nd: null, photoMsg: '', tab: 'new', hpo: null })) }); draw(); nextNo(); });
  all('[data-ai]', (b) => b.onclick = () => { const [a, c] = ix(b.dataset.ai), its = S.designs[a].colours[c].items;
    its.push(item(its[its.length - 1].uom)); S.focus = `i:${a}:${c}:${its.length - 1}`; draw(); });
  // Scan colour (Ankit 5 Dec 17:43): the camera shows the nearest colours of our list; the one picked goes into this colour box
  all('[data-rc]', (b) => b.onclick = () => { const [a, c] = ix(b.dataset.rc); const n = repeatColour(S.designs[a], c); S.focus = `c:${a}:${n}`; draw(); });
  all('[data-ac]', (b) => b.onclick = () => { const a = Number(b.dataset.ac), d = S.designs[a]; d.colours.forEach((c) => { c.open = false; });
    d.colours.push(colour()); S.focus = `c:${a}:${d.colours.length - 1}`; draw(); });
  all('[data-xi]', (b) => b.onclick = () => { const [a, c, i] = ix(b.dataset.xi); S.designs[a].colours[c].items.splice(i, 1); draw(); });
  all('[data-xc]', (b) => b.onclick = (ev) => { ev.stopPropagation(); const [a, c] = ix(b.dataset.xc); S.designs[a].colours[c].ask = true; draw(); });   // asks on the row first
  all('[data-xk]', (b) => b.onclick = () => { const [a, c] = ix(b.dataset.xk); S.designs[a].colours[c].ask = false; draw(); });
  all('[data-xy]', (b) => b.onclick = () => { const [a, c] = ix(b.dataset.xy); S.designs[a].colours.splice(c, 1); draw(); });
  all('[data-nt]', (b) => b.onclick = () => { const [a, c, i] = ix(b.dataset.nt), it = S.designs[a].colours[c].items[i]; if (!it.remark) it.noteOpen = !it.noteOpen; draw();
    const f = root.querySelector(`[data-rm="${b.dataset.nt}"]`); if (f) f.focus(); });
  all('[data-ntx]', (b) => b.onclick = () => { const [a, c, i] = ix(b.dataset.ntx), it = S.designs[a].colours[c].items[i]; it.remark = ''; it.noteOpen = false; draw(); });
  all('[data-xd]', (b) => b.onclick = () => { S.designs.splice(Number(b.dataset.xd), 1); draw(); });
  all('[data-fd]', (h) => h.onclick = (ev) => { if (ev.target.closest('input,button:not([data-fd])')) return; const d = S.designs[Number(h.dataset.fd)]; d.open = !d.open; draw(); });
  all('[data-fc]', (h) => h.onclick = () => { const [a, c] = ix(h.dataset.fc), x = S.designs[a].colours[c]; x.open = !x.open; draw(); });
  on('#ad', 'onclick', () => { S.designs.forEach((d) => { d.open = false; }); S.designs.push(design()); S.focus = `d:${S.designs.length - 1}`; draw(); });
  // new design panel
  all('[data-ndn]', (e) => e.oninput = () => { tgt(e.dataset.ndn).nd.name = e.value; });
  all('[data-ndp]', (e) => e.onchange = () => { const o = tgt(e.dataset.ndp); shrink(e.files && e.files[0]).then((u) => { if (u && o.nd) { o.nd.photo = u; draw(); } }); });
  all('[data-ndx]', (b) => b.onclick = () => { tgt(b.dataset.ndx).nd = null; draw(); });
  all('[data-ndm]', (b) => b.onclick = () => makeDesign(b.dataset.ndm));
  // mode switch (remembered on this phone, live ruhpo_mode) and Single items lines
  all('[data-mode]', (b) => b.onclick = () => { S.mode = b.dataset.mode; try { localStorage.setItem(LSM, S.mode); } catch { /* private */ } S.review = false; draw(); });
  all('[data-ln]', (e) => e.oninput = () => { e.value = num(e.value); const l = S.lines[Number(e.dataset.li)]; l[e.dataset.ln] = e.value; if (e.dataset.ln === 'qty') { if (e.dataset.settling && e.dataset.formula) l.calc = calcTxt(e.dataset.formula, e.value); else { delete l.calc; delete e.dataset.formula; } } updTotals(); });
  all('[data-lu]', (e) => e.onchange = () => { S.lines[Number(e.dataset.lu)].uom = e.value; autoMain(S); syncMain(); updTotals(); });
  all('[data-lr]', (e) => e.oninput = () => { S.lines[Number(e.dataset.lr)].remark = e.value; });
  all('[data-lvn]', (e) => e.oninput = () => { S.lines[Number(e.dataset.lvn)].vendorNo = e.value; });   // simple mode: vendor's design no.
  all('[data-lvc]', (e) => e.oninput = () => { S.lines[Number(e.dataset.lvc)].vcode = e.value; });   // simple mode: vendor code
  all('[data-lm]', (e) => e.onchange = () => { S.mainManual = true; S.lines[Number(e.dataset.lm)].main = e.checked; updTotals(); });
  all('[data-lc]', (b) => b.onclick = () => { const n = copyLine(S, Number(b.dataset.lc)); S.focus = `sc:${n}`; draw(); });
  all('[data-lx]', (b) => b.onclick = () => { S.lines.splice(Number(b.dataset.lx), 1); if (!S.lines.length) S.lines.push(line()); autoMain(S); draw(); });
  on('#al', 'onclick', () => { const u = S.lines.length ? S.lines[S.lines.length - 1].uom : 'PCS'; S.lines.push(line({ uom: u })); autoMain(S); S.focus = `sd:${S.lines.length - 1}`; draw(); });
  if (S.focusLQ != null) { const e = root.querySelector(`[data-ln="qty"][data-li="${S.focusLQ}"]`); S.focusLQ = null; if (e) e.focus(); }
  on('#nv', 'onclick', save);
  on('#np', 'onclick', () => printPoDoc(S.saved && S.saved.poNo));
  on('#nst', 'onclick', () => { if (S.saved && S.saved.poNo) import('../../shared/sku_sticker.js').then((m) => m.openPoSticker(S.saved.poNo)); });
  on('#nw', 'onclick', async () => { const k = await askKind(lang()); if (!k || S.sharing) return; S.sharing = true; draw();
    try { await shareWhatsApp(data, S.saved.poNo, k, lang()); } catch (e) { S.err = String((e && e.message) || e); } S.sharing = false; draw(); });
  on('#nn', 'onclick', () => { S = fresh(); draw(); });
  if (S.focusQty) { const e = root.querySelector(`[data-n="qty"][data-k="${S.focusQty}"]`); S.focusQty = ''; if (e) e.focus(); }
}

// ---- design first (19 Dec): History tab, colours ordered before, new-colour check --------------------------------
const hTgt = (ref) => (String(ref)[0] === 'L' ? S.lines[Number(String(ref).slice(1))] : S.designs[Number(ref)]);
const typing = () => { const a = document.activeElement; return !!(a && root && root.contains(a) && a.matches('input,textarea,select')); };
/** the history of every design on screen is read once; when it lands only its own pieces are redrawn (typing is never cut) */
function histLanded() {
  if (!root || !root.isConnected || !S || S.saved) return;
  if (!typing()) return draw();
  root.querySelectorAll('[data-hcount]').forEach((e) => { const o = hTgt(e.dataset.hcount), h = o && histOf(o.design); if (h) e.textContent = h.pos.length; });
  root.querySelectorAll('[data-hprev]').forEach((e) => { const ref = e.dataset.hprev, o = hTgt(ref); if (!o || !o.design) return; const L1 = String(ref)[0] === 'L';
    e.outerHTML = L1 ? (o.colour ? '<div data-hprev="' + ref + '"></div>' : prevHtml(ref, o.design, [], false)) : prevHtml(ref, o.design, o.colours.map((c) => c.colour), Number(ref) === 0 && !S.supplier && !S.isNew); });
  root.querySelectorAll('[data-hwarn]').forEach((e) => { const at = e.dataset.hwarn;
    if (at[0] === 'L') { const l = hTgt(at); if (l && l.design) e.outerHTML = warnHtml(at, l.design, l.colour, l.keep, CODES && CODES.codes); return; }
    const [a, b] = at.split(':').map(Number), d = S.designs[a], c = d && d.colours[b]; if (c && d.design) e.outerHTML = warnHtml(at, d.design, c.colour, c.keep, CODES && CODES.codes); });
  bindHist();
}
function bindHist() {
  const all = (s, fn) => root.querySelectorAll(s).forEach(fn);
  if (S.saved) return;
  (S.mode === 'simple' ? S.lines : S.designs).forEach((o) => { if (o.design && !o.nd) ensureHist(o.design, histLanded); });
  all('[data-htab]', (b) => b.onclick = () => { const o = hTgt(b.dataset.hr); if (!o) return; o.tab = b.dataset.htab; o.hpo = null; S.review = false; draw(); });
  all('[data-hpo]', (b) => b.onclick = () => { const o = hTgt(b.dataset.hr); if (!o) return; o.hpo = b.dataset.hpo; draw(); const t = root.querySelector('[data-hback]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); });
  all('[data-hback]', (b) => b.onclick = () => { const o = hTgt(b.dataset.hback); if (!o) return; o.hpo = null; draw(); });
  all('[data-hcopy]', (b) => b.onclick = () => histCopy(b.dataset.hr, b.dataset.hcopy));
  all('[data-hsup]', (b) => b.onclick = () => { const v = b.dataset.hsup; if (!lists().sup.includes(v)) return; S.supplier = v; S.isNew = false; S.next = ''; supSmart(); nextNo(); draw(); });
  all('[data-hcol]', (b) => b.onclick = () => histReuse(b.dataset.hr, b.dataset.hcol));
  all('[data-hwuse]', (b) => b.onclick = () => { const at = b.dataset.hwuse, v = b.dataset.v;
    if (at[0] === 'L') { const l = hTgt(at); if (l) { l.colour = v; l.keep = ''; autoMain(S); } }
    else { const [a, c] = at.split(':').map(Number), d = S.designs[a]; if (d && d.colours[c]) { if (d.colours.some((x, i) => i !== c && key(x.colour) === key(v))) { S.err = hw('added') + ': ' + fmtName(v); } else { d.colours[c].colour = v; d.colours[c].keep = ''; S.err = ''; } } }
    draw(); });
  all('[data-hwkeep]', (b) => b.onclick = () => { const at = b.dataset.hwkeep;
    if (at[0] === 'L') { const l = hTgt(at); if (l) l.keep = l.colour; } else { const [a, c] = at.split(':').map(Number), col = S.designs[a] && S.designs[a].colours[c]; if (col) col.keep = col.colour; }
    draw(); });
}
/** tap a colour ordered before → it comes in under the SAME name (same SKU), with its last items, unit, rate and note; the quantity is typed fresh */
export function reuseColour(d, hist, colour) {
  if (d.colours.some((c) => key(c.colour) === key(colour))) return -1;
  const last = lastItemsOf(hist, colour), blank = (c) => !c.colour && c.items.every((x) => !x.item && !x.qty && !x.rate && !x.remark);
  let ci = d.colours.findIndex(blank);
  const fill = { colour, lotPcs: '', open: true, pmode: last && last.pmode, items: last && last.items.length ? last.items.map((x) => ({ ...x })) : [item()] };
  d.colours.forEach((c) => { c.open = false; });
  if (ci < 0) { d.colours.push(fill); ci = d.colours.length - 1; } else d.colours[ci] = fill;
  if (!data.rates) fill.items.forEach((x) => { x.rate = ''; });
  return ci;
}
function histReuse(ref, colour) {
  const o = hTgt(ref); if (!o) return; const h = histOf(o.design); if (!h) return;
  if (String(ref)[0] === 'L') { o.colour = colour; o.keep = ''; autoMain(S); if (!o.item) S.focus = `si:${String(ref).slice(1)}`; draw(); return; }
  const ci = reuseColour(o, h, colour); if (ci < 0) return;
  draw(); const e = root.querySelector(`[data-lot="${ref}:${ci}"]`); if (e) e.focus();
}
/** History › an old PO › "Copy as new": this design's colours, items, quantities and rates come in; a new PO number is made on save */
async function histCopy(ref, po) {
  const o = hTgt(ref); if (!o) return; const h = histOf(o.design), p = h && h.pos.find((x) => x.po === po); if (!p) return;
  const isLine = String(ref)[0] === 'L';
  const filled = isLine ? !!(o.colour || o.item || o.qty) : o.colours.some((c) => c.colour || c.items.some((x) => x.item || x.qty));
  if (filled && !(await sure(hw('replaceAsk')))) return;
  if (isLine) { const i = Number(String(ref).slice(1));
    const rows = (p.lines || []).map((l) => line({ design: o.design, colour: String(l.colour || '').toUpperCase(), item: l.item || '', qty: l.qty != null ? String(Number(l.qty)) : '', uom: String(l.uom || 'PCS').toUpperCase(),
      rate: data.rates && Number(l.rate) > 0 ? String(Number(l.rate)) : '', remark: l.remark || '' }));
    if (rows.length) { S.lines.splice(i, 1, ...rows); S.mainManual = false; autoMain(S); } }
  else { const cs = coloursFromPO(p); if (!data.rates) cs.forEach((c) => c.items.forEach((x) => { x.rate = ''; }));
    if (cs.length) o.colours = cs; o.tab = 'new'; o.hpo = null; o.open = true; }
  if (!S.supplier && !S.isNew && p.sup && lists().sup.includes(p.sup)) { S.supplier = p.sup; S.next = ''; supSmart(); nextNo(); }
  if (!S.orderBy && p.orderBy && orderByList(data).includes(p.orderBy)) S.orderBy = p.orderBy;
  S.copied = { po: p.po, found: !!S.supplier }; S.review = false; S.err = '';
  if (isLine) { const l = hTgt(ref); if (l) { l.tab = 'new'; l.hpo = null; } }
  draw(); const top = root.querySelector('#cpn'); if (top && top.scrollIntoView) top.scrollIntoView({ block: 'start' });
}
/** colours on this PO that are new for their design and not yet confirmed (shown once more on the review card) */
function newColourNotes() {
  const out = [];
  if (S.mode === 'simple') S.lines.forEach((l) => { const h = l.design && histOf(l.design); if (h && l.colour && key(l.keep) !== key(l.colour) && isNewColour(h, l.colour)) out.push(`${l.design} · ${fmtName(l.colour)}`); });
  else S.designs.forEach((d) => { const h = d.design && histOf(d.design); if (h) d.colours.forEach((c) => { if (c.colour && key(c.keep) !== key(c.colour) && isNewColour(h, c.colour)) out.push(`${d.design} · ${fmtName(c.colour)}`); }); });
  return [...new Set(out)];
}

// ---- photos: camera / gallery → crop + rotate → logo + design no. stamp → saved (one per design or colour) --------------
async function takePhoto(at, camera) {
  let d, c = null;
  if (at[0] === 'L') { const l = S.lines[Number(at.slice(1))]; d = l; c = l && l.colour ? { colour: l.colour } : null; }
  else { const [di, ci] = at.split(':').map(Number); d = S.designs[di]; c = ci >= 0 && !Number.isNaN(ci) ? d.colours[ci] : null; }
  if (!d || !d.design) return;
  const raw = await pickPhoto(camera); if (!raw) return;
  const cut = await cropPhoto(raw); if (!cut) return;
  const pic = await stampDesign(cut, d.design, c ? c.colour : '');
  try {
    const r = await saveOnce('ruh_po_photo_set', { p: { design: d.design, colour: c ? c.colour : '', photo: pic } });
    if (r && r.ok) { if (r.status === 'Active') { PH[String(r.design).toUpperCase() + (r.colour ? '|' + String(r.colour).toUpperCase() : '')] = pic; try { localStorage.setItem(LSP, JSON.stringify(PH)); } catch { /* full */ } setPhotos(PH); }
      d.photoMsg = r.status === 'Active' ? L('photoSaved') : L('photoWait'); }
    else d.photoMsg = (r && r.msg) || L('err');
  } catch (e) { d.photoMsg = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}

// ---- new design inside the PO ------------------------------------------------------------------------------
/** a design block (ref "0", "1" …) or a single-items line (ref "L0", "L1" …) */
const tgt = (ref) => (String(ref)[0] === 'L' ? S.lines[Number(String(ref).slice(1))] : S.designs[Number(ref)]);
function startNewDesign(ref, q) {
  const prefix = String(q || '').replace(/\D/g, '').slice(0, 3);
  // 19 Dec (Ankit: typed 5184, got another number): a full design number that is typed and is free is made exactly as typed;
  // fewer digits = the next free number of that series, as before. The server checks again that the number is free.
  const typed = String(q || '').trim().toUpperCase().replace(/\s+/g, ''), exact = /^\d{4}[A-Z]?$/.test(typed) && !/^(9999|7000)/.test(typed) && !DES.some((x) => String(x.d).toUpperCase() === typed) ? typed : '';
  tgt(ref).nd = { prefix, exact, q: String(q || ''), next: exact, name: '', photo: '', busy: false, err: '' }; draw();
  if (exact) return;
  rpc('ruh_po_design_next', { p_prefix: prefix }).then((n) => { const o = tgt(ref), nd = o && o.nd; if (nd && nd.prefix === prefix) { nd.next = String(n || ''); const e = root.querySelector(`[data-ndno="${ref}"]`); if (e) e.textContent = nd.next; const mb = root.querySelector(`[data-ndm="${ref}"]`); if (mb && nd.next) mb.disabled = false; } }).catch(() => {});
}
async function makeDesign(ref) {
  const d = tgt(ref), n = d.nd, di = String(ref); if (!n || n.busy || !n.next) return;
  // nothing typed = the series of the newest design (Ankit 29 Nov 23:50); ask once so a stray tap never makes a design
  if (!n.prefix && !(await sure(`${L('newNo')} ${n.next}?`))) return;
  n.busy = true; n.err = ''; draw();
  try {
    const r = await saveOnce('ruh_po_design_new', { p: { prefix: n.prefix, ...(n.exact ? { exact: n.exact } : {}), name: n.name, photo: n.photo, confirm: !n.prefix } });   // empty box: only after the Yes card
    if (r && r.ok) {
      DES = DES.filter((x) => x.d !== r.design).concat([{ d: r.design, n: r.name, img: n.photo || undefined, w: r.status === 'Waiting' }]);
      try { localStorage.setItem(LSK, JSON.stringify(DES)); } catch { /* full */ }
      d.design = r.design; d.made = r.status; d.nd = null;
      if (di[0] === 'L') { autoMain(S); S.focus = d.colour ? '' : `sc:${di.slice(1)}`; } else S.focus = d.colours[0].colour ? '' : `c:${di}:0`;
    } else { n.err = (r && r.msg) || L('err'); n.busy = false; }
  } catch (e) { n.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); n.busy = false; }
  draw();
}
/** phone photo → small JPEG (longest side 480 px), so it saves fast on 4G */
function shrink(file) {
  return new Promise((res) => {
    if (!file) return res('');
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.7)); };
      im.onerror = () => res(''); im.src = fr.result; };
    fr.onerror = () => res(''); fr.readAsDataURL(file);
  });
}

/** smart (18 Dec): the supplier's real record + a due date from its usual days (only when the box is empty; staff can change it) */
// ---- PO phase 3: speak a PO — the spoken draft goes into the form (nothing is saved; staff check it and press Create) ----
const VOICE = {
  lists: () => ({ ...lists(), design: designList().map((x) => x.d) }),
  filled: () => poPayload(S).lines.some((l) => l.design || l.item || l.qty),
  snap: () => JSON.stringify(poPayload(S)) + '|' + S.supplier,
  sure: (m) => sure(m),
  redraw: () => draw(),
  apply: (p) => {
    const keep = { poDate: S.poDate, exp: S.exp, orderBy: S.orderBy, supplier: S.supplier }, rows = p.rows.map((r, i) => ({ ...r, sup: i ? '' : p.sup }));
    if (!rows.length) rows.push({ sup: p.sup, design: '', colour: '', item: '', qty: '', uom: '' });
    fromPO(S, '', rows, lists().sup);
    Object.assign(S, { poDate: keep.poDate, exp: keep.exp, orderBy: keep.orderBy, copied: null, mainManual: false, review: false, err: '', focus: '' });
    if (!p.sup && !p.supSaid) S.supplier = keep.supplier;
    autoMain(S);
    if (S.supplier && S.supplier !== keep.supplier) { S.next = ''; supSmart(); nextNo(); }
  },
};
function supSmart() {
  S.supHint = null; if (!S.supplier || !data) return;
  const st = supStats(data, SX)[S.supplier] || null; S.supHint = st;
  if (st && st.avg != null && !S.exp) { S.exp = addDays(S.poDate, st.avg); S.expAuto = true; }
}
function supHintHtml() {
  const t = swt(lang()), h = S.supHint; if (!S.supplier || S.isNew || data.vendors === false) return '';
  const txt = h && h.grade ? t('usual', { g: h.grade, n: h.avg ?? '—', p: h.pct }) : t('usualNew');
  return `<div class="muted" data-suphint style="font-size:13px;margin-top:-4px">${esc(txt)}${S.expAuto && S.exp ? '<br>' + esc(t('expAuto')) : ''}</div>`;
}
/** smart review notes: the same design + colour + item already on an open PO; a cheaper last rate from another supplier */
function smartNotes() {
  const t = swt(lang()), rows = poPayload(S).lines.filter((l) => l.design && l.item), out = [];
  const open = (data.lines || []).filter((l) => (l.pend > 0 || (l.hold || 0) > 0)), k = (x) => [x.design, x.colour, x.item].map((v) => String(v || '').trim().toUpperCase()).join('|');
  const seen = new Set();
  rows.forEach((l) => { const m = open.find((o) => k(o) === k(l)); if (m && !seen.has(k(l))) { seen.add(k(l)); out.push(`⚠ ${esc(t('dupW'))}: ${esc(m.po)} · ${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(fmtName(l.item))} (${esc(fmtQty(m.pend, m.uom))})`); } });
  if (data.rates && data.vendors !== false && !S.isNew) { const lr = lastRates(data, SX), done = new Set();
    rows.forEach((l) => { const c = cheaper(lr, S.supplier, l.item, l.rate, l.uom); if (c && !done.has(l.item)) { done.add(l.item);
      out.push(`₹ ${esc(fmtName(l.item))}: ${esc(t('cheapW'))} — ${esc(fmtName(c.sup))} ${esc(fmtMoney(c.rate))} (${esc(fmtDate(c.date))})`); } }); }
  return out.length ? `<div data-smartnotes style="display:grid;gap:4px;font-size:13px;color:var(--gold-ink);background:var(--gold-tint);border-radius:10px;padding:8px 10px">${out.join('<br>')}</div>` : '';
}
/** one supplier list (Ankit 19 Dec): a new supplier's code is made by the server — show it before saving */
let nsT = 0;
function nsPrevHtml() { const w = WSN[lang()] || WSN.en, p = S.nsPrev;
  if (!p || !S.ns.name.trim()) return esc(w.auto);
  if (p.exists) return `${esc(w.have)} <b>${esc(fmtName(p.name))}</b>`;
  return `${esc(w.code)} <b class="keepcase">${esc(p.code || '')}</b> · ${esc(L('next'))} <b>${esc(p.next || '')}</b>`; }
function nsPreview() { clearTimeout(nsT); S.nsPrev = null; const want = S.ns.name.trim(); const box = document.querySelector('[data-nsprev]'); if (box) box.innerHTML = nsPrevHtml();
  if (!want) return;
  nsT = setTimeout(async () => { try { const r = await rpc('ruh_po_sup_preview', { p_name: want }); if (S.ns.name.trim() === want && r && r.ok) { S.nsPrev = r; const b = document.querySelector('[data-nsprev]'); if (b) b.innerHTML = nsPrevHtml(); } } catch { /* shown on save */ } }, 350); }
const WSN = { en: { auto: 'The code is made by itself.', have: 'Already in the list — pick it from the box:', code: 'Code' },
  hi: { auto: 'कोड अपने-आप बनेगा।', have: 'पहले से लिस्ट में है — बॉक्स से चुनें:', code: 'कोड' },
  bn: { auto: 'কোড নিজে থেকেই তৈরি হবে।', have: 'আগে থেকেই তালিকায় আছে — বাক্স থেকে বাছুন:', code: 'কোড' } };
async function nextNo() {
  if (!S.supplier) return;
  const want = S.supplier;
  try { let n = null;   // practice on this phone: the number comes from the practice door; otherwise the door used so far
    if (practiceOn()) { try { n = await rpc('ruh_po_next_no_t', { p_supplier: want, p_test: true }); } catch { n = null; } }
    if (typeof n !== 'string' || !n) n = await rpc('ruh_po_next_no', { p_supplier: want });
    if (S.supplier === want && n) { S.next = n; draw(); } } catch { /* shown after save */ }
}
async function save() {
  if (S.saving) return;
  const bad = commitPending(); if (bad) return flagBad(bad);   // SF-1: commit any typed-but-not-picked box first
  if (S.exp && S.poDate && S.exp < S.poDate) { S.err = swt(lang())('badExp'); draw(); return; }   // smart: a due date before the PO date makes the line look late for ever
  S.saving = true; S.err = ''; draw();
  try {
    const body = poPayload(S); body.lines.forEach((l) => { if (!String(l.rate ?? '').trim()) l.rate = '0'; });
    // four-gate flow (Ankit 20 Dec 2026): goods that came with no PO — the order is made now, marked, and Receive goods opens on it straight away
    if (S.noPo) body.lines.forEach((l) => { if (!/came with no po/i.test(String(l.remark || ''))) l.remark = (String(l.remark || '').trim() ? String(l.remark).trim() + ' · ' : '') + NO_PO; });   // blank rate = 0 + red flag, never a stop
    const r = await saveOnce('ruh_po_new', { p: body });
    S.saving = false;
    if (r.ok) { body.lines.forEach((l) => dropHist(l.design)); S.saved = r; S.review = false; if (onSaved) { let d = await onSaved().catch(() => null); if (!d || !(d.lines || []).some((l) => l.po === r.poNo)) d = (await new Promise((ok) => setTimeout(ok, 1500)).then(onSaved).catch(() => null)) || d; if (d) data = d; }
      // vendor codes (additive, best-effort): stamp the vendor design no. + per-part code onto the just-saved lines, matched by design·colour·item. Never blocks the PO.
      try { const used = [], vlines = [];
        (data.lines || []).filter((l) => l.po === r.poNo).forEach((l) => {
          const i = body.lines.findIndex((x, ix) => !used[ix] && key(x.design) === key(l.design) && key(x.colour) === key(l.colour) && key(x.item) === key(l.item));
          if (i >= 0) { used[i] = 1; const x = body.lines[i]; if ((x.vcode || '').trim() || (x.vendorNo || '').trim() || x.inSet) vlines.push({ lineId: l.id, code: (x.vcode || '').trim(), designNo: (x.vendorNo || '').trim(), ...(x.inSet ? { inSet: true } : {}) }); }
        });
        if (vlines.length) rpc('ruh_po_vendor_code_set', { p: { lines: vlines } }).catch(() => { });
      } catch (e) { /* vendor codes are best-effort */ }
      if (S.noPo && S.then && (data.lines || []).some((l) => l.po === r.poNo)) { const go = S.then; S.then = null; go(r.poNo, data); return; }
      draw(); return; }   // audit #9: one more try on a slow network
    S.err = r.msg || L('err');
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}
export const NO_PO = 'Came with no PO';   // saved in the item note of an order made from Receive goods (shown on the owner's list)
export function openNewPO(el, d, goBack, saved, copy) {
  root = el; data = d; onBack = goBack; onSaved = saved || null; S = fresh(); S.focus = S.mode === 'lot' ? 'd:0' : 'sup'; loadCodes();   // design first (19 Dec)
  resetVoice();
  if (copy && copy.noPo) { S.noPo = true; S.then = copy.then || null; S.mode = 'simple'; S.exp = S.poDate; S.focus = 'sup'; }
  if (copy && copy.po) { fromPO(S, copy.po, copy.lines || [], lists().sup); S.focus = ''; if (S.supplier) { supSmart(); nextNo(); } }
  try { DES = JSON.parse(localStorage.getItem(LSK) || '[]'); } catch { DES = []; }
  try { PH = JSON.parse(localStorage.getItem(LSP) || '{}'); } catch { PH = {}; }
  setPhotos(PH);
  rpc('ruh_po_photos', { p_test: poTest() }).then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) { PH = x; setPhotos(PH); try { localStorage.setItem(LSP, JSON.stringify(x)); } catch { /* full */ } } }).catch(() => {});
  if (!PX) rpc('ruh_po_prices').then((p) => { if (p && p.ok && p.rates) { PX = pxIndex(p); draw(); } }).catch(() => {});   // prices for the cheaper-before hint
  rpc('ruh_po_colour_codes').then((x) => { if (x && x.codes) { CODES = x; if (root && root.isConnected && !document.activeElement.matches('input,textarea,select')) draw(); } }).catch(() => {});
  draw();
  // the design list with photos: saved copy shows at once, fresh copy quietly after
  rpc('ruh_po_designs').then((x) => { if (Array.isArray(x)) { DES = x; try { localStorage.setItem(LSK, JSON.stringify(x)); } catch { /* full */ } } }).catch(() => {});
}
