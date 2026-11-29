// Purchase Order app (step 5b) — part 1: read screens. One call (public.ruh_po_data) gives every open PO line with the live app's
// received / cancelled / on hold / pending and status; saved data shows at once, then every 20 s "anything changed?" (ruh_po_ver).
// Tabs: Pending (by supplier, oldest first, late in red) · All POs (one card per PO, search) · Suppliers (list + details).
// Rates only with the "rates" tick and supplier names only with the "vendors" tick — the server leaves them out, not the screen.
// Part 3: New PO, Print PO (with logo), close with dispute (reason picked from a list) / reopen, and the Super Admin's Waiting tab
// (close requests + goods kept on hold: Accept / Return / Cancel). During the pilot every save goes to the server's TEST rows.
// Part 4: Edit PO and Cancel item (staff → request, Super Admin → done; the Waiting tab decides edit / cancel / short-close requests too),
// and the Archive tab (search closed POs on the server, 40 at a time).
// Part 5 (28 Nov 19:00): Super Admin can Delete a PO (reason from a list; kept in "Deleted POs", nothing is erased) and bring an
// archived PO back ("Bring back" in the Archive tab); Reopen also brings an archived PO back first, like the live app.
import { rpc } from '../auth.js';
import { lang } from '../i18n/index.js';
import { PO_MODE } from '../config.js';
import { openGrn } from './grn_screen.js';
import { openNewPO } from './new_screen.js';
import { poDocHtml, PO_DOC_CSS } from './po_doc.js';
import { openEdit, openCancel } from './change_screen.js';
import { setTitle } from '../title.js';
import { setPhotos } from './po_doc.js';

const W = {
  en: { delPo: 'Delete PO', whyDel: 'Why delete?', delReasons: ['Made by mistake', 'Same PO twice', 'Supplier refused the order', 'Other'], delRecv: 'Goods already came on this PO. Delete anyway?', restore: 'Bring back', mine: 'My requests', stR: { Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected' }, openPos: 'open POs', lateL: 'late lines', moreT: 'More', editPo: 'Edit PO', cancelIt: 'Cancel item', waitAp: 'Waiting for approval', arc: 'Archive', arcHint: 'Type to search closed POs', archived: 'Archived', more: 'more – type to search', newPo: '+ New PO', printPo: 'Print PO', closePo: 'Close (dispute)', reopen: 'Reopen', wait: 'Waiting', why: 'Why close?', note: 'Note (optional)', saveClose: 'Close PO', back: 'Back', print: 'Print / PDF', approve: 'Approve', reject: 'Reject', accept: 'Accept', ret: 'Return to supplier', cancelE: 'Cancel entry', sent: 'Request sent to the Super Admin', done: 'Done', err: 'Could not save. Please try again.', sure: 'Sure?', reasons: ['Supplier stopped supply', 'Rate dispute', 'Quality dispute', 'Late delivery', 'Other'], grnBtn: 'Receive goods (GRN)', test: 'TEST — practice only. The live app is still the real one.', title: 'Purchase Order', pending: 'Pending', all: 'All POs', sups: 'Suppliers', search: 'Search PO, design, colour, item', home: 'Home',
    loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Purchase Order. Ask Ankit.', none: 'Nothing here.',
    lines: 'lines', late: 'late', days: 'days', ordered: 'Ordered', rec: 'Received', pend: 'Pending', hold: 'On hold', can: 'Cancelled',
    exp: 'Expected', po: 'PO', by: 'By', lateOnly: 'Late only', everything: 'All', closed: 'Closed (dispute)', grn: 'GRN', code: 'Code', start: 'Next from',
    st: { Pending: 'Pending', Partial: 'Part received', 'Under Review': 'On hold', Excess: 'Excess', Received: 'Received', Cancelled: 'Cancelled', Closed: 'Closed' } },
  hi: { delPo: 'PO हटाएँ', whyDel: 'क्यों हटाना?', delReasons: ['गलती से बना', 'एक ही PO दो बार', 'सप्लायर ने ऑर्डर नहीं लिया', 'और कुछ'], delRecv: 'इस PO पर माल आ चुका है। फिर भी हटाएँ?', restore: 'वापस लाएँ', mine: 'मेरे अनुरोध', stR: { Pending: 'इंतज़ार', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर' }, openPos: 'खुले PO', lateL: 'देर वाली लाइन', moreT: 'और', editPo: 'PO बदलें', cancelIt: 'आइटम कैंसल', waitAp: 'मंज़ूरी बाकी', arc: 'पुराने PO', arcHint: 'बंद PO खोजने के लिए लिखें', archived: 'पुराने में गया', more: 'और – खोजने के लिए लिखें', newPo: '+ नया PO', printPo: 'PO प्रिंट', closePo: 'बंद करें (विवाद)', reopen: 'फिर खोलें', wait: 'बाकी फ़ैसले', why: 'क्यों बंद?', note: 'नोट (चाहें तो)', saveClose: 'PO बंद करें', back: 'वापस', print: 'प्रिंट / PDF', approve: 'मंज़ूर', reject: 'नामंज़ूर', accept: 'माल ठीक, ले लिया', ret: 'सप्लायर को वापस', cancelE: 'एंट्री कैंसल', sent: 'अनुरोध सुपर एडमिन को गया', done: 'हो गया', err: 'सेव नहीं हुआ। फिर कोशिश करें।', sure: 'पक्का?', reasons: ['सप्लायर ने माल देना बंद किया', 'रेट का झगड़ा', 'क्वालिटी का झगड़ा', 'बहुत देर', 'और कुछ'], grnBtn: 'माल आया (GRN)', test: 'टेस्ट — सिर्फ़ अभ्यास। असली काम अभी पुराने ऐप में।', title: 'परचेज़ ऑर्डर', pending: 'बाकी', all: 'सभी PO', sups: 'सप्लायर', search: 'PO, डिज़ाइन, रंग, आइटम खोजें', home: 'होम',
    loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास परचेज़ ऑर्डर नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।',
    lines: 'लाइन', late: 'देर', days: 'दिन', ordered: 'ऑर्डर', rec: 'आया', pend: 'बाकी', hold: 'रोका', can: 'कैंसल',
    exp: 'आने की तारीख', po: 'PO', by: 'किसने', lateOnly: 'सिर्फ़ देर वाले', everything: 'सब', closed: 'बंद (विवाद)', grn: 'GRN', code: 'कोड', start: 'अगला नंबर',
    st: { Pending: 'बाकी', Partial: 'कुछ आया', 'Under Review': 'रोका', Excess: 'ज़्यादा आया', Received: 'पूरा आया', Cancelled: 'कैंसल', Closed: 'बंद' } },
  bn: { delPo: 'PO মুছুন', whyDel: 'কেন মুছবেন?', delReasons: ['ভুল করে বানানো', 'একই PO দুবার', 'সাপ্লায়ার অর্ডার নেয়নি', 'অন্য কিছু'], delRecv: 'এই PO-তে মাল এসে গেছে। তবুও মুছবেন?', restore: 'ফিরিয়ে আনুন', mine: 'আমার অনুরোধ', stR: { Pending: 'অপেক্ষায়', Approved: 'অনুমোদিত', Rejected: 'বাতিল' }, openPos: 'খোলা PO', lateL: 'দেরির লাইন', moreT: 'আরও', editPo: 'PO বদলান', cancelIt: 'আইটেম বাতিল', waitAp: 'অনুমোদন বাকি', arc: 'পুরনো PO', arcHint: 'বন্ধ PO খুঁজতে লিখুন', archived: 'পুরনোতে গেছে', more: 'আরও – খুঁজতে লিখুন', newPo: '+ নতুন PO', printPo: 'PO প্রিন্ট', closePo: 'বন্ধ করুন (বিবাদ)', reopen: 'আবার খুলুন', wait: 'বাকি সিদ্ধান্ত', why: 'কেন বন্ধ?', note: 'নোট (ইচ্ছে হলে)', saveClose: 'PO বন্ধ করুন', back: 'ফিরে যান', print: 'প্রিন্ট / PDF', approve: 'অনুমোদন', reject: 'বাতিল', accept: 'মাল ঠিক, নেওয়া হল', ret: 'সাপ্লায়ারকে ফেরত', cancelE: 'এন্ট্রি বাতিল', sent: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে', done: 'হয়ে গেছে', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', sure: 'নিশ্চিত?', reasons: ['সাপ্লায়ার মাল দেওয়া বন্ধ করেছে', 'রেটের বিবাদ', 'কোয়ালিটির বিবাদ', 'অনেক দেরি', 'অন্য কিছু'], grnBtn: 'মাল এসেছে (GRN)', test: 'টেস্ট — শুধু অনুশীলন। আসল কাজ এখনও পুরনো অ্যাপে।', title: 'পারচেজ অর্ডার', pending: 'বাকি', all: 'সব PO', sups: 'সাপ্লায়ার', search: 'PO, ডিজাইন, রং, আইটেম খুঁজুন', home: 'হোম',
    loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার পারচেজ অর্ডার নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।',
    lines: 'লাইন', late: 'দেরি', days: 'দিন', ordered: 'অর্ডার', rec: 'এসেছে', pend: 'বাকি', hold: 'আটকে', can: 'বাতিল',
    exp: 'আসার তারিখ', po: 'PO', by: 'কে', lateOnly: 'শুধু দেরি', everything: 'সব', closed: 'বন্ধ (বিবাদ)', grn: 'GRN', code: 'কোড', start: 'পরের নম্বর',
    st: { Pending: 'বাকি', Partial: 'কিছু এসেছে', 'Under Review': 'আটকে', Excess: 'বেশি এসেছে', Received: 'পুরো এসেছে', Cancelled: 'বাতিল', Closed: 'বন্ধ' } },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dm = (d) => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '');
const n2 = (n) => (Math.round((Number(n) || 0) * 1000) / 1000).toLocaleString('en-IN');
const daysBetween = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0);

let state = { d: null, ver: '', q: '', late: false, tab: 'pend', open: '', msg: '', doc: '', closing: '', del: false, reason: -1, note: '', busy: false, ok: '', arc: null }, timer = null, root = null, onHome = null, arcT = null;

/** Pending by supplier (live Purchase → pending by vendor): oldest PO first, a line is late when its expected date has passed */
export function pendingGroups(d, today, q = '', lateOnly = false) {
  const by = {};
  (d.lines || []).filter((l) => l.pend > 0).forEach((l) => {
    const late = !!(l.exp && l.exp < today);
    if (lateOnly && !late) return;
    if (q && ![l.po, l.design, l.colour, l.item, l.sup].join(' ').toLowerCase().includes(q)) return;
    const k = d.vendors ? l.sup : l.po;
    const g = (by[k] = by[k] || { name: d.vendors ? l.sup : L('po') + ' ' + l.po, lines: [], late: 0, oldest: l.date || '', pend: {} });
    g.lines.push({ ...l, late, days: daysBetween(l.date, today) });
    if (late) g.late++;
    if (l.date && (!g.oldest || l.date < g.oldest)) g.oldest = l.date;
    g.pend[l.uom || ''] = (g.pend[l.uom || ''] || 0) + l.pend;
  });
  return Object.values(by).sort((a, b) => b.late - a.late || (a.oldest < b.oldest ? -1 : 1));
}
/** One card per PO (live All POs): its lines, totals and dispute close */
export function poCards(d, q = '') {
  const by = {}, closed = {};
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  (d.lines || []).forEach((l) => {
    if (q && ![l.po, l.design, l.colour, l.item, l.sup].join(' ').toLowerCase().includes(q)) return;
    const g = (by[l.po] = by[l.po] || { po: l.po, date: l.date, sup: l.sup, exp: l.exp, by: l.by, lines: [], pend: 0, closed: closed[l.po] || null });
    g.lines.push(l); g.pend += l.pend;
  });
  return Object.values(by).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.po < b.po ? 1 : -1));
}

/** Top strip of the Pending tab: open POs, late lines, requests waiting (live Home numbers) */
export function summary(d, today) {
  const open = new Set(), w = d.can && d.can.super ? waiting(d).n : (d.mine || []).filter((r) => r.status === 'Pending').length;
  let late = 0; (d.lines || []).forEach((l) => { if (l.pend > 0) { open.add(l.po); if (l.exp && l.exp < today) late++; } });
  return { pos: open.size, late, wait: w };
}
/** Super Admin's waiting list: close requests + goods kept on hold (live bell: getApprovals) */
export function waiting(d) {
  const byId = {}; (d.lines || []).forEach((l) => { byId[l.id] = l; });
  const held = (d.receipts || []).filter((r) => r.type === 'Received with Issue' && (r.approval || 'Pending') === 'Pending')
    .map((r) => ({ ...r, l: byId[r.line] || {} }));
  return { requests: d.requests || [], held, n: (d.requests || []).length + held.length };
}
function closedOf(d, po) { return (d.closures || []).find((c) => c.po === po) || null; }
function docView() {
  return `<header class="top noprint"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="serif">${L('printPo')}</span><button id="db">${L('back')}</button></header>
    <main style="padding:12px;max-width:900px;margin:0 auto;display:grid;gap:10px">${state.d.test ? `<div class="testband noprint">${L('test')}</div>` : ''}
    <style>${PO_DOC_CSS}</style><div class="slip" style="padding:0">${poDocHtml(state.d, state.doc)}</div>
    <button id="dp" class="btn-main big noprint" style="width:100%">${L('print')}</button></main>`;
}
function closeView() {
  const rs = L(state.del ? 'delReasons' : 'reasons');
  return `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="serif">${L(state.del ? 'delPo' : 'closePo')}</span><button id="cb">${L('back')}</button></header>
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${state.d.test ? `<div class="testband">${L('test')}</div>` : ''}
    <div class="card"><b style="font-size:18px">${esc(state.closing)}</b></div><label class="label">${L(state.del ? 'whyDel' : 'why')}</label>
    ${rs.map((r, i) => `<button class="big ${state.reason === i ? 'btn-main' : ''}" data-r="${i}" style="width:100%;text-align:left">${esc(r)}</button>`).join('')}
    <input id="cn" placeholder="${L('note')}" value="${esc(state.note)}">
    ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
    <button id="cs" class="btn-main big" style="width:100%" ${state.reason < 0 || state.busy ? 'disabled' : ''}>${L(state.del ? 'delPo' : 'saveClose')}</button></main>`;
}
/** Delete PO (Super Admin) = kept in "Deleted POs" with the reason (live deletePO__); asks first when goods already came */
async function delPo(sure) {
  if (state.busy) return; state.busy = true; state.msg = ''; draw();
  try { const r = await rpc('ruh_po_delete', { p_po: state.closing, p_reason: W.en.delReasons[state.reason], p_note: state.note.trim(), p_confirm: sure });
    state.busy = false;
    if (r && r.confirm && !sure) { if (confirm(L('delRecv'))) return delPo(true); draw(); return; }
    if (r && r.ok) { state.ok = L('done'); state.closing = ''; state.del = false; state.open = ''; await load(); return; }
    state.msg = (r && r.msg) || L('err');
  } catch { state.busy = false; state.msg = L('err'); }
  draw();
}
async function act(fn, args) {
  if (state.busy) return; state.busy = true; state.msg = ''; draw();
  try { const r = await rpc(fn, args); state.busy = false;
    if (r && r.ok) { state.ok = r.pending ? L('sent') : L('done'); state.closing = ''; await load(); return r; }
    state.msg = (r && r.msg) || L('err');
  } catch { state.busy = false; state.msg = L('err'); }
  draw();
}
function lineHtml(l, today, extra = '') {
  const late = l.pend > 0 && l.exp && l.exp < today;
  return `<div style="border-top:1px solid var(--sand);padding:8px 0;display:flex;gap:10px;${late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
    ${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy" style="width:44px;height:56px;object-fit:cover;border-radius:6px;flex:none">` : ''}
    <span style="flex:1"><b>${esc(l.design)}</b> · ${esc(l.colour)} · <b>${esc(l.item)}</b><br>
    <b style="font-size:18px">${n2(l.pend)} ${esc(l.uom)}</b> ${L('pend')} <span class="label">(${L('ordered')} ${n2(l.qty)} · ${L('rec')} ${n2(l.rec)}${l.hold ? ' · ' + L('hold') + ' ' + n2(l.hold) : ''}${l.can ? ' · ' + L('can') + ' ' + n2(l.can) : ''})</span><br>
    <small>${L('po')} ${esc(l.po)} · ${dm(l.date)}${l.exp ? ' · ' + L('exp') + ' ' + dm(l.exp) : ''}${late ? ` · <b style="color:var(--red)">${daysBetween(l.exp, today)} ${L('days')} ${L('late')}</b>` : ''} · ${esc((L('st') || {})[l.status] || l.status)}${l.rate != null ? ' · ₹' + n2(l.rate) : ''}</small>${extra}</span></div>`;
}
function draw() {
  if (!root) return;
  setTitle('PO', state.doc ? 'Print PO' : { pend: 'Pending', all: 'All POs', wait: 'Waiting', mine: 'My requests', sup: 'Suppliers', arc: 'Archive' }[state.tab]);
  if (state.doc && state.d) {
    root.innerHTML = docView();
    root.querySelector('#db').onclick = () => { state.doc = ''; draw(); };
    root.querySelector('#dp').onclick = () => window.print();
    return;
  }
  if (state.closing && state.d) {
    root.innerHTML = closeView();
    root.querySelector('#cb').onclick = () => { state.closing = ''; state.del = false; state.msg = ''; draw(); };
    root.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { state.reason = Number(b.dataset.r); draw(); });
    root.querySelector('#cn').oninput = (e) => { state.note = e.target.value; };
    root.querySelector('#cs').onclick = () => {
      if (state.del) return delPo(false);
      const why = W.en.reasons[state.reason] + (state.note.trim() ? ' – ' + state.note.trim() : '');
      act('ruh_po_close', { p_po: state.closing, p_reason: why });
    };
    return;
  }
  const f = document.activeElement && document.activeElement.id === 'oq' ? document.activeElement.selectionStart : null;   // refresh never disturbs typing
  const today = todayIST(), q = state.q.trim().toLowerCase(), d = state.d;
  let body = '';
  if (!d) body = `<p>${state.msg ? '' : L('loading')}</p>`;
  else if (state.tab === 'pend') {
    const gs = pendingGroups(d, today, q, state.late), sm = summary(d, today);
    body = `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><span class="chip" style="height:auto">${sm.pos} ${L('openPos')}</span>
      <span class="chip" style="height:auto;${sm.late ? 'background:#FDECEC;color:var(--red)' : ''}">${sm.late} ${L('lateL')}</span>${sm.wait ? `<span class="chip" style="height:auto">${sm.wait} ${L('waitAp')}</span>` : ''}</div>` + (gs.length ? gs.map((g) => `<div class="card"><button class="og" data-k="${esc(g.name)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left">
        <b style="flex:1;font-size:17px">${esc(g.name)}</b>
        ${g.late ? `<span class="chip" style="height:auto;background:#FDECEC;color:var(--red)">${g.late} ${L('late')}</span>` : ''}
        <span class="label">${g.lines.length} ${L('lines')} · ${Object.keys(g.pend).map((u) => n2(g.pend[u]) + ' ' + esc(u)).join(' · ')}</span></button>
        ${state.open === g.name ? g.lines.map((l) => lineHtml(l, today)).join('') : ''}</div>`).join('') : `<p>${L('none')}</p>`);
  } else if (state.tab === 'all') {
    const cs = poCards(d, q).slice(0, 60);
    body = cs.length ? cs.map((c) => `<div class="card"><button class="oc" data-k="${esc(c.po)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left;flex-wrap:wrap">
        <b style="flex:1;font-size:17px">${esc(c.po)}</b><span class="label">${dm(c.date)} · ${esc(c.sup)}</span>
        <span class="label" style="width:100%">${c.lines.length} ${L('lines')}${c.pend ? ' · ' + n2(c.pend) + ' ' + L('pend') : ''}${c.closed ? ' · ' + L('closed') : ''}</span></button>
        ${state.open === c.po ? c.lines.map((l) => lineHtml(l, today, cancelBtn(d, c, l))).join('') + `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap;margin-top:8px">
          <button class="chip" data-doc="${esc(c.po)}">${L('printPo')}</button>
          ${d.can && d.can.edit && !c.closed ? ((d.waitEdit || []).includes(c.po) ? `<span class="chip" style="height:auto">${L('waitAp')}</span>` : `<button class="chip" data-edit="${esc(c.po)}">${L('editPo')}</button>`) : ''}
          ${d.can && d.can.close && c.pend > 0 && !c.closed ? `<button class="chip" data-close="${esc(c.po)}">${L('closePo')}</button>` : ''}
          ${d.can && d.can.super && c.closed ? `<button class="chip" data-reopen="${esc(c.po)}">${L('reopen')}</button>` : ''}
          ${d.can && d.can.super ? `<button class="chip" data-del="${esc(c.po)}" style="color:var(--red)">${L('delPo')}</button>` : ''}</div>` : ''}</div>`).join('') : `<p>${L('none')}</p>`;
  } else if (state.tab === 'mine') {
    const col = { Pending: '#9a5b00', Approved: 'var(--green)', Rejected: 'var(--red)' };
    body = (d.mine || []).map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}<br>
        <b style="color:${col[r.status] || 'inherit'}">${esc((L('stR') || {})[r.status] || r.status)}</b>${r.by ? ' · ' + esc(r.by) : ''}${r.note ? ' · ' + esc(r.note) : ''} <small class="label">${dm(String(r.at || '').slice(0, 10))}</small></div>`).join('') || `<p>${L('none')}</p>`;
  } else if (state.tab === 'arc') {
    const a = state.arc;
    body = !a ? `<p>${L('loading')}</p>` : a.pos.length ? a.pos.map((p) => `<div class="card"><button class="oc" data-k="${esc(p.po)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left;flex-wrap:wrap">
        <b style="flex:1;font-size:17px">${esc(p.po)}</b><span class="label">${dm(p.date)} · ${esc(p.supplier)}</span>
        <span class="label" style="width:100%">${p.lines.length} ${L('lines')} · ${L('archived')} ${dm(String(p.archivedAt || '').slice(0, 10))}${p.dispute ? ' · ' + L('closed') : ''}${(p.flags || []).length ? ' · ⚑ ' + esc(p.flags.join(', ')) : ''}${p.value != null ? ' · ₹' + n2(p.value) : ''}</span></button>
        ${state.open === p.po ? p.lines.map((l) => `<div style="border-top:1px solid var(--sand);padding:8px 0"><b>${esc(l.design)}</b> · ${esc(l.colour)} · <b>${esc(l.item)}</b><br>
          <span class="label">${L('ordered')} ${n2(l.qty)} ${esc(l.uom)} · ${L('rec')} ${n2(l.rec)}${l.can ? ' · ' + L('can') + ' ' + n2(l.can) : ''}${l.rate != null ? ' · ₹' + n2(l.rate) : ''}</span></div>`).join('')
          + ((p.grns || []).length ? `<small class="label">${L('grn')}: ${esc(p.grns.join(', '))}</small>` : '') + (p.dispute ? `<br><small style="color:var(--red)">${esc(p.dispute)}</small>` : '')
          + (d.can && d.can.super ? `<div class="langs" style="justify-content:flex-start;margin-top:8px"><button class="chip" data-restore="${esc(p.po)}">${L('restore')}</button></div>` : '') : ''}</div>`).join('')
      + (a.total > a.pos.length ? `<p class="label">+${a.total - a.pos.length} ${L('more')}</p>` : '') : `<p>${L('none')}</p>`;
  } else if (state.tab === 'wait') {
    const w = waiting(d);
    body = (w.requests.map((r) => `<div class="card"><b>${esc(r.po)}</b> · ${esc(r.summary)}<br><small>${esc(r.by)}</small>
        <div class="langs" style="justify-content:flex-start;margin-top:6px"><button class="chip on" data-ap="${esc(r.id)}">${L('approve')}</button><button class="chip" data-rj="${esc(r.id)}">${L('reject')}</button></div></div>`).join('')
      + w.held.map((h) => `<div class="card"><b>${esc(h.l.po || '')}</b> · ${esc(h.l.design || '')} · ${esc(h.l.colour || '')} · <b>${esc(h.l.item || '')}</b><br>
        <b>${n2(h.qty)} ${esc(h.l.uom || '')}</b> · <span style="color:#9a5b00">${esc(h.issue || '')}</span>${h.what ? ' · ' + esc(h.what) : ''}<br><small>${esc(h.by)} · ${dm(h.date)}${h.grn ? ' · ' + esc(h.grn) : ''}</small>
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap;margin-top:6px"><button class="chip on" data-is="${esc(h.id)}" data-a="Accepted">${L('accept')}</button>
          <button class="chip" data-is="${esc(h.id)}" data-a="Returned">${L('ret')}</button><button class="chip" data-is="${esc(h.id)}" data-a="Cancelled">${L('cancelE')}</button></div></div>`).join(''))
      || `<p>${L('none')}</p>`;
  } else {
    const info = {}; (d.supplierInfo || []).forEach((s) => { info[String(s.name).toUpperCase()] = s; });
    const list = (d.suppliers || []).filter((s) => !q || s.name.toLowerCase().includes(q));
    body = list.length ? list.map((s) => { const i = info[String(s.name).toUpperCase()] || {};
      return `<div class="card"><b style="font-size:17px">${esc(s.name)}</b> <span class="label">${s.code ? L('code') + ' ' + esc(s.code) : ''}${s.start ? ' · ' + L('start') + ' ' + esc(s.start) : ''}</span>
        ${i.contact || i.phone ? `<br><small>${esc([i.contact, i.phone].filter(Boolean).join(' · '))}</small>` : ''}${i.gstin ? `<br><small>GSTIN ${esc(i.gstin)}</small>` : ''}</div>`; }).join('') : `<p>${L('none')}</p>`;
  }
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="serif">${L('title')}</span><button id="oh">${L('home')}</button></header>
    <main style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:10px">
      ${d && d.test ? `<div class="testband">${L('test')}</div>` : ''}
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(state.ok)}</div>` : ''}
      ${d && d.level !== 'Viewer' ? `<button id="og" class="btn-main big" style="width:100%">${L('grnBtn')}</button>` : ''}
      ${d && d.can && d.can.create ? `<button id="on" class="big" style="width:100%">${L('newPo')}</button>` : ''}
      ${tabsHtml(d)}
      <input id="oq" placeholder="${state.tab === 'arc' ? L('arcHint') : L('search')}" value="${esc(state.q)}">
      ${state.tab === 'pend' ? `<div class="langs" style="justify-content:flex-start"><button class="chip ${state.late ? '' : 'on'}" data-l="0">${L('everything')}</button>
        <button class="chip ${state.late ? 'on' : ''}" data-l="1">${L('lateOnly')}</button></div>` : ''}
      ${body}</main>`;
  const qi = root.querySelector('#oq');
  if (f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  qi.oninput = () => { state.q = qi.value; if (state.tab === 'arc') { clearTimeout(arcT); arcT = setTimeout(arcLoad, 400); } else draw(); };
  const om = root.querySelector('#omore'); if (om) om.onclick = () => { state.more = !state.more; draw(); };
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.open = ''; draw(); if (state.tab === 'arc') arcLoad(); });
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openEdit(root, state.d, b.dataset.edit, back, saved); });
  root.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = () => { stop(); state.ok = ''; openCancel(root, state.d, b.dataset.cancel, back, saved); });
  root.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { state.late = b.dataset.l === '1'; draw(); });
  root.querySelectorAll('.og,.oc').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  root.querySelector('#oh').onclick = () => { stop(); onHome && onHome(); };
  root.querySelectorAll('[data-doc]').forEach((b) => b.onclick = () => { state.doc = b.dataset.doc; draw(); });
  root.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => { state.closing = b.dataset.close; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-reopen]').forEach((b) => b.onclick = () => { if (confirm(L('sure'))) act('ruh_po_reopen', { p_po: b.dataset.reopen }); });
  root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { state.closing = b.dataset.del; state.del = true; state.reason = -1; state.note = ''; state.msg = ''; state.ok = ''; draw(); });
  root.querySelectorAll('[data-restore]').forEach((b) => b.onclick = async () => { if (!confirm(L('sure'))) return;
    const r = await act('ruh_po_restore', { p_po: b.dataset.restore }); if (r) { state.open = ''; arcLoad(); } });
  root.querySelectorAll('[data-ap],[data-rj]').forEach((b) => b.onclick = () => act('ruh_po_decide', { p_id: b.dataset.ap || b.dataset.rj, p_approve: !!b.dataset.ap, p_note: '' }));
  root.querySelectorAll('[data-is]').forEach((b) => b.onclick = () => act('ruh_po_issue', { p_id: b.dataset.is, p_action: b.dataset.a, p_remark: '' }));
  const on_ = root.querySelector('#on');
  if (on_) on_.onclick = () => { stop(); state.ok = ''; openNewPO(root, state.d, () => openPO(root, onHome), () => load(true)); };
  const og = root.querySelector('#og');
  if (og) og.onclick = () => { stop(); openGrn(root, state.d, () => openPO(root, onHome), () => load(true)); };
}
/** "Cancel item" button on a PO line (or "waiting for approval" when a cancel request is already sent) */
function cancelBtn(d, c, l) {
  if (!d.can || !d.can.cancel || c.closed || !(l.pend > 0)) return '';
  return (d.waitCancel || []).includes(l.id) ? `<br><span class="chip" style="height:auto">${L('waitAp')}</span>`
    : `<br><button class="chip" data-cancel="${esc(l.id)}" style="margin-top:4px">${L('cancelIt')}</button>`;
}
const back = () => openPO(root, onHome);
const saved = (r) => { state.ok = r.requested || r.pending ? L('sent') : L('done'); openPO(root, onHome); };
async function arcLoad() {
  const q = state.q.trim();
  try { const r = await rpc('ruh_po_archive', { p_q: q, p_limit: 40 }); if (state.q.trim() !== q || state.tab !== 'arc') return;
    state.arc = r && r.ok ? r : { pos: [], total: 0 }; if (r && !r.ok) state.msg = r.msg || ''; }
  catch { state.msg = L('offline'); }
  draw();
}
/** Tabs: the same on phone and PC; when there are more than 4, the extra ones sit under "More ▾" (common point 28 Nov 14:40) */
export function tabList(d) {
  const t = [['pend', L('pending')], ['all', L('all')]];
  if (d && d.can && d.can.super) t.push(['wait', L('wait') + (waiting(d).n ? ' (' + waiting(d).n + ')' : '')]);
  else if (d && (d.mine || []).length) t.push(['mine', L('mine') + ((d.mine || []).filter((r) => r.status === 'Pending').length ? ' (' + d.mine.filter((r) => r.status === 'Pending').length + ')' : '')]);
  if (d && d.vendors) t.push(['sup', L('sups')]);
  if (d && d.can && d.can.arc) t.push(['arc', L('arc')]);
  return t.length > 4 ? { main: t.slice(0, 3), more: t.slice(3) } : { main: t, more: [] };
}
function tabsHtml(d) {
  const { main, more } = tabList(d), inMore = more.some((x) => x[0] === state.tab), b = (x) => `<button class="chip ${state.tab === x[0] ? 'on' : ''}" data-tab="${x[0]}">${esc(x[1])}</button>`;
  return `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${main.map(b).join('')}
    ${more.length ? `<button class="chip ${inMore ? 'on' : ''}" id="omore">${L('moreT')} ▾</button>` : ''}</div>
    ${more.length && (state.more || inMore) ? `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${more.map(b).join('')}</div>` : ''}`;
}
async function load(quiet) {
  try { const d = await rpc(PO_MODE === 'test' ? 'ruh_po_test_data' : 'ruh_po_data'); state.d = d; state.ver = d.ver; state.msg = ''; LS.set('ruh.po', JSON.stringify(d)); }
  catch (e) { state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline'); }
  if (!quiet) draw();     // quiet = the GRN screen is open: only the data is refreshed
  return state.d;
}
async function poll() {
  if (document.hidden) return;
  try { const v = await rpc('ruh_po_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }
export function openPO(el, goHome) {
  rpc('ruh_po_photos').then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) setPhotos(x); }).catch(() => {});
  root = el; onHome = goHome;
  try { state.d = JSON.parse(LS.get('ruh.po') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  draw(); load();
  stop(); timer = setInterval(poll, 20000);
}
