// Purchase Order — one PO line (live openRcv / rcvType / saveRcv, written fresh): photo, PO · design, supplier · colour · item,
// Ordered / Received / Cancelled / On Hold / Pending, then receive this line (Full · Partial · Received with Issue with issue type,
// what came and a photo), or "Cancel item" (the cancel screen: Super Admin direct, others a request), and the History table
// (date, type, qty, challan + date, GRN → View GRN / PDF, reason / issue + photo + decision, by). Staff type only numbers.
// Server: public.ruh_po_receive_line (TEST rows only during the pilot). A Viewer sees the numbers and the history only.
import { toast, sureLeave } from '../../shared/ui.js';
import { howTo } from '../../shared/clean.js';
import { save as saveOnce, saveDoor } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { setTitle } from '../../shared/title.js';
import { pickPhoto, cropPhoto, lightbox } from '../../shared/photo.js';
import { grnFromData, grnPdf, fitGrnDoc } from './grn_doc.js';
import { grnSlip } from './grn_screen.js';
import { saveBlob } from './po_view.js';
import { fmtNum, fmtDate, fmtQty, unitText, fmtName, fmtTime } from '../../shared/format.js';

const W = {
  en: { title: 'PO line', back: 'Back', design: 'Design', ordered: 'Ordered', rec: 'Received', can: 'Cancelled', hold: 'On hold', pend: 'Pending',
    full: 'All came', partial: 'Some came', issue: 'Came with problem', cancelIt: 'Cancel item', qty: 'How much came', date: 'Date goods came',
    challan: 'Challan / invoice no.', challanDate: 'Challan date', remark: 'Note (optional)', itype: 'What is wrong', what: 'What came (optional)',
    photo: 'Photo (optional)', cam: '📷 Camera', gal: '🖼 Gallery', rm: 'Remove', willAll: 'Will receive all pending:', save: 'Save', sendAp: 'Send for approval',
    saving: 'Saving…', heldNote: 'This quantity is kept On Hold and sent to the Super Admin for approval.', saNote: 'As Super Admin, this is accepted at once.',
    saved: 'Saved', heldDone: 'Saved – on hold for the Super Admin', hist: 'History', none: 'Nothing pending on this line', waitSA: '⏳ Waiting for Super Admin',
    hDate: 'Date', hType: 'Type', hQty: 'Qty', hCh: 'Challan · GRN', hRem: 'Note', hBy: 'By', dated: 'dated', reason: 'Reason', waitAp: 'Cancel waiting for approval',
    err: 'Could not save. Please try again.', signin: 'Please sign in again.',
    pdf: 'Download PDF', making: 'Making PDF…', print: 'Print', grnT: 'GRN', more: 'Qty can\'t be more than pending', needQty: 'Enter the quantity',
    needType: 'Pick what is wrong', types: { Full: 'Full', Partial: 'Partial', 'Received with Issue': 'Issue', Cancel: 'Cancel', 'Part Cancel': 'Part cancel', 'Short Close': '⚑ Short closed', 'Force Close': '⚑ Closed – dispute', Reopened: 'Reopened' },
    ap: { Pending: 'Under review', Accepted: 'Accepted', Returned: 'Returned', Cancelled: 'Cancelled' } },
  hi: { title: 'PO लाइन', back: 'वापस', design: 'डिज़ाइन', ordered: 'ऑर्डर', rec: 'आया', can: 'कैंसल', hold: 'रोका', pend: 'बाकी',
    full: 'सब आ गया', partial: 'कुछ आया', issue: 'खराबी के साथ आया', cancelIt: 'आइटम कैंसल', qty: 'कितना आया', date: 'माल किस दिन आया',
    challan: 'चालान / बिल नं.', challanDate: 'चालान की तारीख', remark: 'नोट (चाहें तो)', itype: 'क्या खराबी है', what: 'क्या आया (चाहें तो)',
    photo: 'फोटो (चाहें तो)', cam: '📷 कैमरा', gal: '🖼 गैलरी', rm: 'हटाएँ', willAll: 'पूरा बाकी माल लेंगे:', save: 'सेव करें', sendAp: 'मंज़ूरी के लिए भेजें',
    saving: 'सेव हो रहा है…', heldNote: 'यह माल रोका जाएगा और सुपर एडमिन की मंज़ूरी के लिए जाएगा।', saNote: 'आप सुपर एडमिन हैं, यह सीधे मान लिया जाएगा।',
    saved: 'सेव हो गया', heldDone: 'सेव हुआ – सुपर एडमिन की मंज़ूरी तक रोका', hist: 'पूरा हिसाब', none: 'इस लाइन में कुछ बाकी नहीं', waitSA: '⏳ सुपर एडमिन का इंतज़ार',
    hDate: 'तारीख', hType: 'क्या हुआ', hQty: 'मात्रा', hCh: 'चालान · GRN', hRem: 'नोट', hBy: 'किसने', dated: 'तारीख', reason: 'कारण', waitAp: 'कैंसल की मंज़ूरी बाकी',
    err: 'सेव नहीं हुआ। फिर कोशिश करें।', signin: 'फिर से साइन इन करें।',
    pdf: 'PDF डाउनलोड', making: 'PDF बन रहा है…', print: 'प्रिंट', grnT: 'GRN', more: 'बाकी से ज़्यादा नहीं हो सकता', needQty: 'मात्रा लिखें',
    needType: 'खराबी चुनें', types: { Full: 'पूरा', Partial: 'थोड़ा', 'Received with Issue': 'खराबी', Cancel: 'कैंसल', 'Part Cancel': 'थोड़ा कैंसल', 'Short Close': '⚑ बाकी बंद', 'Force Close': '⚑ बंद – विवाद', Reopened: 'फिर खुला' },
    ap: { Pending: 'जाँच बाकी', Accepted: 'मंज़ूर', Returned: 'वापस', Cancelled: 'कैंसल' } },
  bn: { title: 'PO লাইন', back: 'ফিরে যান', design: 'ডিজাইন', ordered: 'অর্ডার', rec: 'এসেছে', can: 'বাতিল', hold: 'আটকে', pend: 'বাকি',
    full: 'সব এসেছে', partial: 'কিছু এসেছে', issue: 'সমস্যা নিয়ে এসেছে', cancelIt: 'আইটেম বাতিল', qty: 'কতটা এল', date: 'মাল কবে এল',
    challan: 'চালান / বিল নং', challanDate: 'চালানের তারিখ', remark: 'নোট (ইচ্ছে হলে)', itype: 'কী সমস্যা', what: 'কী এল (ইচ্ছে হলে)',
    photo: 'ছবি (ইচ্ছে হলে)', cam: '📷 ক্যামেরা', gal: '🖼 গ্যালারি', rm: 'সরান', willAll: 'বাকি সব মাল নেওয়া হবে:', save: 'সেভ করুন', sendAp: 'অনুমোদনের জন্য পাঠান',
    saving: 'সেভ হচ্ছে…', heldNote: 'এই মাল আটকে থাকবে, সুপার অ্যাডমিনের অনুমোদনে যাবে।', saNote: 'আপনি সুপার অ্যাডমিন, এটা সঙ্গে সঙ্গে নেওয়া হবে।',
    saved: 'সেভ হয়েছে', heldDone: 'সেভ হয়েছে – সুপার অ্যাডমিনের অনুমোদন পর্যন্ত আটকে', hist: 'পুরো হিসাব', none: 'এই লাইনে কিছু বাকি নেই', waitSA: '⏳ সুপার অ্যাডমিনের অপেক্ষা',
    hDate: 'তারিখ', hType: 'কী হল', hQty: 'পরিমাণ', hCh: 'চালান · GRN', hRem: 'নোট', hBy: 'কে', dated: 'তারিখ', reason: 'কারণ', waitAp: 'বাতিলের অনুমোদন বাকি',
    err: 'সেভ হয়নি। আবার চেষ্টা করুন।', signin: 'আবার সাইন ইন করুন।',
    pdf: 'PDF ডাউনলোড', making: 'PDF তৈরি হচ্ছে…', print: 'প্রিন্ট', grnT: 'GRN', more: 'বাকির চেয়ে বেশি হতে পারে না', needQty: 'পরিমাণ লিখুন',
    needType: 'সমস্যা বেছে নিন', types: { Full: 'পুরো', Partial: 'কিছু', 'Received with Issue': 'সমস্যা', Cancel: 'বাতিল', 'Part Cancel': 'কিছু বাতিল', 'Short Close': '⚑ বাকি বন্ধ', 'Force Close': '⚑ বন্ধ – বিবাদ', Reopened: 'আবার খোলা' },
    ap: { Pending: 'দেখা বাকি', Accepted: 'নেওয়া হয়েছে', Returned: 'ফেরত', Cancelled: 'বাতিল' } },
};
// live ISSUE_TYPES (saved in English, shown in the person's language)
export const ISSUE_TYPES = ['Wrong Colour', 'Wrong Size', 'Wrong Item', 'Damaged', 'Quality Issue', 'Other'];
/** audit #5: the GRN screen saves the same six problems with slightly different words — both are read as one */
const issueIx = (v) => { const s = String(v || '').trim().toLowerCase(); return s === 'quality not ok' ? 4 : ISSUE_TYPES.findIndex((x) => x.toLowerCase() === s); };
const ISSUE_W = { en: ISSUE_TYPES, hi: ['गलत रंग', 'गलत साइज़', 'गलत आइटम', 'खराब / फटा', 'क्वालिटी ठीक नहीं', 'और कुछ'],
  bn: ['ভুল রং', 'ভুল সাইজ', 'ভুল আইটেম', 'নষ্ট / ছেঁড়া', 'কোয়ালিটি ঠিক নয়', 'অন্য কিছু'] };
const L = pick(W);
const numClean = (v) => { const s = String(v ?? '').replace(/[^0-9.]/g, ''), i = s.indexOf('.'); return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, ''); };   // audit #35: digits and one dot only
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dmy = (d) => fmtDate(d);
const n2 = fmtNum;
const CANCEL = ['Cancel', 'Part Cancel', 'Short Close', 'Force Close'];

let S = null, root = null, data = null, onBack = null, onSaved = null, onCancel = null;

/** the receipt rows of one line, oldest first (live RCV[line]) */
export function lineHistory(d, lineId) { return (d.receipts || []).filter((x) => x.line === lineId); }
/** what the server expects (live saveRcv s) */
export function receivePayload(line, f) {
  const issue = f.type === 'Received with Issue';
  return { lineId: line.id, type: f.type, qty: f.type === 'Full' ? '' : String(f.qty || ''), date: f.date, challan: f.challan || '', challanDate: f.challanDate || '',
    remark: f.remark || '', issueType: issue ? f.itype || '' : '', what: issue ? f.what || '' : '', photo: issue ? f.photo || '' : '' };
}
/** the check before saving (live saveRcv): '' = fine, else the word key of the problem */
export function receiveProblem(line, f) {
  if (f.type === 'Received with Issue' && !f.itype) return 'needType';
  if (f.type !== 'Full') { const q = Number(f.qty); if (!(q > 0)) return 'needQty'; if (q > Number(line.pend) + 1e-9) return 'more'; }
  return '';
}
function typeBadge(x) {
  const t = (L('types') || {})[x.type] || x.type, cls = CANCEL.includes(x.type) ? 'var(--red)' : x.type === 'Full' ? 'var(--green)' : '#9a5b00';
  let s = `<b style="color:${cls}">${esc(t)}</b>`;
  if (x.type === 'Received with Issue') s += `<br><small>${esc((L('ap') || {})[x.approval || 'Pending'] || x.approval)}</small>`;
  if (/^EXCESS/.test(x.flag || '')) s += `<br><small style="color:var(--red)">⚑ ${esc(x.flag)}</small>`;
  return s;
}
function histHtml(d, line) {
  const h = lineHistory(d, line.id);
  if (!h.length) return '';
  const iw = ISSUE_W[lang()] || ISSUE_W.en;
  return `<h3 class="ttl" style="margin:6px 0 0">${L('hist')}</h3><style>@media (max-width:640px){table.hist{min-width:0!important;display:block}table.hist tbody{display:block}table.hist tr{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;align-items:baseline;padding:9px 0;border-top:1px solid var(--line,#EDE6DC)}table.hist tr:first-child{display:none}table.hist td{border:0!important;padding:0!important}table.hist td:nth-child(1){grid-row:2;grid-column:1/-1;font-size:12.5px;color:var(--muted,#6E625A)}table.hist td:nth-child(1) br{display:none}table.hist td:nth-child(1) small{margin-left:6px}table.hist td:nth-child(2){grid-row:1;grid-column:1}table.hist td:nth-child(3){grid-row:1;grid-column:3;font-weight:600}table.hist td:nth-child(4),table.hist td:nth-child(5),table.hist td:nth-child(6){grid-column:1/-1;font-size:12.5px;color:var(--muted,#6E625A)}table.hist td:empty{display:none}}</style><div style="overflow-x:auto"><table class="hist" style="width:100%;min-width:540px;border-collapse:collapse">
    <tr><th>${L('hDate')}</th><th>${L('hType')}</th><th class="n">${L('hQty')}</th><th>${L('hCh')}</th><th>${L('hRem')}</th><th>${L('hBy')}</th></tr>
    ${h.map((x) => `<tr><td style="white-space:nowrap">${dmy(x.date)}${x.at ? `<br><small data-stamp>${esc(fmtTime(x.at))}</small>` : ''}</td><td>${typeBadge(x)}</td><td class="n">${n2(x.qty)}</td>
      <td>${esc(x.challan || '')}${x.chd ? `<br><small>${L('dated')} ${dmy(x.chd)}</small>` : ''}${x.grn ? `<br><button class="chip" data-grnv="${esc(x.grn)}">${esc(x.grn)}</button>` : ''}</td>
      <td>${x.reason ? `<b>${L('reason')}:</b> ${esc(x.reason)}<br>` : ''}${x.type === 'Received with Issue' ? `<b>${esc(iw[issueIx(x.issue)] || x.issue || '')}</b>${x.what ? ': ' + esc(x.what) : ''}
        ${x.ph ? ` <button class="chip" data-ph="${esc(x.id)}" aria-label="photo">📷</button>` : ''}${x.apNote ? `<br><small>${esc((L('ap') || {})[x.approval] || x.approval)} · ${esc(x.apBy || '')}: ${esc(x.apNote)}</small>` : ''}<br>` : ''}${esc(x.remark || '')}</td>
      <td>${esc(CANCEL.includes(x.type) ? x.cancelBy || x.by : x.by)}</td></tr>`).join('')}</table></div>`;
}
function grnView() {
  const r = grnFromData(data, S.grn);
  setTitle('PO', 'GRN');
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="ttl">${esc(S.grn)}</span><button id="xb">${L('back')}</button></header>
    <main style="padding:12px;max-width:900px;margin:0 auto;display:grid;gap:10px">${r ? grnSlip(r) : `<p>${L('err')}</p>`}
    ${r ? `<div class="langs noprint" style="justify-content:flex-start;gap:8px"><button id="vpdf" class="btn-main big" ${S.pdfBusy ? 'disabled' : ''}>${S.pdfBusy ? L('making') : L('pdf')}</button>
      <button id="vpr" class="big">${L('print')}</button>${r.photoId ? `<button id="vph" class="big">📷</button>` : ''}</div>` : ''}</main>`;
  fitGrnDoc(root);
  root.querySelector('#xb').onclick = () => { S.grn = ''; draw(); };
  const pdf = root.querySelector('#vpdf');
  if (pdf) pdf.onclick = async () => { if (S.pdfBusy) return; S.pdfBusy = true; grnView();
    try { const f = await grnPdf(r); saveBlob(f.blob, f.name); } catch { toast(L('err'), true); } S.pdfBusy = false; grnView(); };
  const pr = root.querySelector('#vpr'); if (pr) pr.onclick = () => window.print();
  const vph = root.querySelector('#vph'); if (vph) vph.onclick = () => showPhoto(r.photoId);
}
async function showPhoto(id) {
  const x = (data.receipts || []).find((r) => r.id === id);
  if (x && /^https:\/\//.test(x.ph || '')) return lightbox(x.ph);
  try { const p = await rpc('ruh_po_receipt_photo', { p_id: id }); if (p) lightbox(p); } catch { /* nothing to show */ }
}
function draw() {
  if (S.grn) return grnView();
  const line = (data.lines || []).find((l) => l.id === S.id) || {};
  setTitle('PO', 'Line');
  const can = data.can || {}, sa = !!can.super, f = S.f, open = Number(line.pend) > 0 && !S.closed;
  const iw = ISSUE_W[lang()] || ISSUE_W.en, isIssue = f.type === 'Received with Issue';
  const waitCancel = (data.waitCancel || []).includes(line.id);
  const nums = `<div style="display:flex;gap:6px 14px;flex-wrap:wrap;margin-top:4px"><span>${L('ordered')} <b>${n2(line.qty)}</b> ${esc(unitText(line.uom || ''))}</span>
    <span style="color:var(--green)">${L('rec')} <b>${n2(line.rec)}</b></span>${line.can ? `<span>${L('can')} <b>${n2(line.can)}</b></span>` : ''}
    ${line.hold ? `<span style="color:#8a5300">${L('hold')} <b>${n2(line.hold)}</b></span>` : ''}<span style="color:var(--red)">${L('pend')} <b>${n2(line.pend)}</b></span></div>`;
  let form = '';
  if (open && can.receive) {
    form = `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap;gap:6px">
        ${['Full', 'Partial', 'Received with Issue'].map((t) => `<button class="big ${f.type === t ? 'btn-main' : 'chip'}" data-ty="${t}">${L(t === 'Full' ? 'full' : t === 'Partial' ? 'partial' : 'issue')}</button>`).join('')}
        ${can.cancel ? (waitCancel ? `<span class="chip" style="height:auto">${L('waitAp')}</span>` : `<button class="big" id="lcan" style="color:var(--red)">${L('cancelIt')}</button>`) : ''}</div>
      ${f.type === 'Full' ? `<div style="color:var(--green);font-weight:600">${L('willAll')} ${n2(line.pend)} ${esc(unitText(line.uom || ''))}</div>`
        : `<label class="label">${L('qty')}</label><input id="lq" inputmode="decimal" value="${esc(f.qty)}" style="font-size:18px">`}
      ${isIssue ? `<label class="label">${L('itype')}</label><div class="langs" style="justify-content:flex-start;flex-wrap:wrap;gap:6px">
          ${ISSUE_TYPES.map((v, j) => `<button class="chip ${f.itype === v ? 'on' : ''}" data-it="${esc(v)}">${esc(iw[j])}</button>`).join('')}</div>
        <label class="label">${L('what')}</label><input id="lw" maxlength="120" value="${esc(f.what)}">
        <label class="label">${L('photo')}</label><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${f.photo ? `<img id="lph" src="${f.photo}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:zoom-in">` : ''}
          <button class="chip" id="lcam">${L('cam')}</button><button class="chip" id="lgal">${L('gal')}</button>${f.photo ? `<button class="chip" id="lrm">${L('rm')}</button>` : ''}</div>
        ${howTo(esc(sa ? L('saNote') : L('heldNote')))}` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <span><label class="label">${L('date')}</label><input id="ld" type="date" max="${todayIST()}" value="${esc(f.date)}"></span>
        <span><label class="label">${L('challanDate')}</label><input id="lcd" type="date" max="${todayIST()}" value="${esc(f.challanDate)}"></span></div>
      <label class="label">${L('challan')}</label><input id="lc" maxlength="40" autocapitalize="characters" value="${esc(f.challan)}">
      <label class="label">${L('remark')}</label><input id="lr" maxlength="200" value="${esc(f.remark)}">
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <button id="ls" class="btn-main big" style="width:100%" ${S.busy ? 'disabled' : ''}>${S.busy ? L('saving') : isIssue && !sa ? L('sendAp') : L('save')}</button>`;
  } else if (!(Number(line.pend) > 0)) {
    form = `<div class="card" style="font-weight:600">${line.hold ? L('waitSA') : '✔ ' + L('none') + (line.status ? ' (' + esc(line.status) + ')' : '')}</div>`;
  }
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="ttl">${L('title')}</span><button id="xb">${L('back')}</button></header>
    <main style="padding:12px;max-width:760px;margin:0 auto;display:grid;gap:10px">
    ${S.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(S.ok)}</div>` : ''}
    <div class="card" style="display:flex;gap:10px">${line.img ? `<img src="${esc(line.img)}" alt="" style="width:56px;height:70px;object-fit:cover;border-radius:6px;flex:none">` : ''}
      <span style="flex:1"><b style="font-size:15px">${esc(line.po)} · ${L('design')} ${esc(line.design)}</b><br><small>${esc(fmtName(line.sup))} · ${esc(fmtName(line.colour))} · <b>${esc(fmtName(line.item))}</b></small>${nums}</span></div>
    ${form}${histHtml(data, line)}</main>`;
  const $ = (s) => root.querySelector(s), on = (s, ev, fn) => { const e = $(s); if (e) e[ev] = fn; };
  on('#xb', 'onclick', async () => { const f = S.f || {}; if (await sureLeave(!!(f.qty || f.challan || f.remark || f.what || f.photo))) onBack(); });
  root.querySelectorAll('[data-ty]').forEach((b) => b.onclick = () => { S.f.type = b.dataset.ty; S.err = ''; draw(); const q = $('#lq'); if (q) q.focus(); });
  root.querySelectorAll('[data-it]').forEach((b) => b.onclick = () => { S.f.itype = b.dataset.it; S.err = ''; draw(); });
  const lq = $('#lq'); if (lq) lq.oninput = () => { lq.value = numClean(lq.value); S.f.qty = lq.value; };
  on('#lw', 'oninput', (e) => { S.f.what = e.target.value; });
  on('#ld', 'onchange', (e) => { S.f.date = e.target.value; });
  on('#lcd', 'onchange', (e) => { S.f.challanDate = e.target.value; });
  on('#lc', 'oninput', (e) => { S.f.challan = e.target.value.toUpperCase(); });
  on('#lr', 'oninput', (e) => { S.f.remark = e.target.value; });
  on('#lph', 'onclick', () => lightbox(S.f.photo));
  on('#lrm', 'onclick', () => { S.f.photo = ''; draw(); });
  on('#lcam', 'onclick', () => addPhoto(true));
  on('#lgal', 'onclick', () => addPhoto(false));
  on('#lcan', 'onclick', () => onCancel && onCancel(line.id));
  on('#ls', 'onclick', save);
  root.querySelectorAll('[data-grnv]').forEach((b) => b.onclick = () => { S.grn = b.dataset.grnv; draw(); window.scrollTo(0, 0); });
  root.querySelectorAll('[data-ph]').forEach((b) => b.onclick = () => showPhoto(b.dataset.ph));
}
async function addPhoto(camera) {
  const raw = await pickPhoto(camera); if (!raw) return;
  const cut = await cropPhoto(raw); if (!cut) return;
  S.f.photo = cut; draw();
}
async function save() {
  if (S.busy) return;
  const line = (data.lines || []).find((l) => l.id === S.id) || {};
  const pr = receiveProblem(line, S.f); if (pr) { S.err = L(pr) + (pr === 'more' ? ` (${n2(line.pend)})` : ''); draw(); return; }
  S.busy = true; S.err = ''; draw();
  try {
    const r = await saveOnce('ruh_po_receive_line', { p: receivePayload(line, S.f) });
    S.busy = false;
    if (r && r.ok) {
      S.ok = r.held ? L('heldDone') : L('saved'); S.f = freshForm();
      if (onSaved) { const d = await onSaved().catch(() => null); if (d) data = d; }
      draw(); return;
    }
    S.err = (r && r.msg) || L('err');
  } catch (e) { S.busy = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}
const freshForm = () => ({ type: 'Full', qty: '', date: todayIST(), challan: '', challanDate: '', remark: '', itype: '', what: '', photo: '' });
/** open one line. reload() must resolve with fresh PO data; cancel(lineId) opens the cancel screen; closed = the PO is closed */
export function openLine(el, d, lineId, goBack, reload, cancel, closed = false) {
  root = el; data = d; onBack = goBack; onSaved = reload || null; onCancel = cancel || null;
  S = { id: lineId, f: freshForm(), busy: false, err: '', ok: '', grn: '', pdfBusy: false, closed };
  draw();
}
