// Production — cancel an entry (live cancelMovement) and correction requests (live requestFix_ / decideApproval).
// Design tab → open a lot → its entries, each with "Cancel". The Super Admin's cancel is done at once; anyone else's goes to the
// Super Admin as a request (shown in the Quality tab under "Requests"). People type only a number (blank = all); the reason is picked.
// The server (Edge Function production, do=cancel / do=decide) runs the live code again; in the pilot it writes only TEST rows.
import { save as saveOnce, saveDoor } from '../../shared/save.js';
import { fn } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { fmtDay, unitText, fmtName } from '../../shared/format.js';
import { stageName } from './stage_words.js';

const WHY = ['Wrong entry', 'Entered twice', 'Wrong karigar', 'Wrong quantity', 'Other'];
const NO_WHY = ['Not a mistake', 'Ask again with details', 'Other'];
const W = {
  en: { gaveTo: 'gave {q} to {k}', gotFrom: 'got back {q} from {k}', showC: 'Show cancelled ({n})', whichSz: 'Which sizes?', szSum: 'Sizes add up to {s}, not {q}.', hst: { 'On Hold': 'On hold', Rework: 'Rework – back to karigar', Rejected: 'Rejected', Accepted: 'Accepted', Cancelled: 'Cancelled' }, entries: 'Entries', askFix: 'Ask to fix', give: 'Given', back: 'Received', cancel: 'Cancel', howMany: 'How many to cancel? (blank = all)', why: 'Why?', words: 'A few words',
    save: 'Save', saveAsk: 'Send to Super Admin', close: 'Back', pick: 'Pick the reason', write: 'Write a few words', sent: 'Sent to the Super Admin.', done: 'Cancelled.',
    reqs: 'Requests', noReqs: 'No request waiting.', approve: 'Approve', reject: 'Reject', mine: 'My requests', st: { Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected', 'Sent back': 'Sent back — please check and send again' },
    cancelled: 'cancelled', err: 'Could not save. Please try again.',
    cancelCh: 'Cancel challan', chAsk: 'Cancel the whole challan — {n} {n1}', chOne: 'entry', chMany: 'entries', chBusy: 'Cancelling…', chDone: 'Challan cancelled.', chPart: '{ok} cancelled · {bad} could not (already moved on).', chSentN: 'Sent {n} to the Super Admin.',
    why_: { 'Wrong entry': 'Wrong entry', 'Entered twice': 'Entered twice', 'Wrong karigar': 'Wrong karigar', 'Wrong quantity': 'Wrong quantity', Other: 'Other',
      'Not a mistake': 'Not a mistake', 'Ask again with details': 'Ask again with details' } },
  hi: { gaveTo: '{k} को {q} दिया', gotFrom: '{k} से {q} वापस आया', showC: 'रद्द दिखाओ ({n})', whichSz: 'कौन से साइज़?', szSum: 'साइज़ का जोड़ {s} है, {q} नहीं।', hst: { 'On Hold': 'रोका गया', Rework: 'दोबारा काम – कारीगर को वापस', Rejected: 'रिजेक्ट', Accepted: 'मंज़ूर', Cancelled: 'रद्द' }, entries: 'एंट्री', askFix: 'ठीक करवाएँ', give: 'दिया', back: 'प्राप्त हुआ', cancel: 'रद्द करें', howMany: 'कितना रद्द करें? (खाली = सब)', why: 'क्यों?', words: 'थोड़ा लिखें',
    save: 'सेव', saveAsk: 'सुपर एडमिन को भेजें', close: 'वापस', pick: 'कारण चुनें', write: 'थोड़ा लिखें', sent: 'सुपर एडमिन को भेज दिया।', done: 'रद्द हो गया।',
    reqs: 'अनुरोध', noReqs: 'कोई अनुरोध बाकी नहीं।', approve: 'मंज़ूर', reject: 'नामंज़ूर', mine: 'मेरे अनुरोध', st: { Pending: 'बाकी', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर', 'Sent back': 'वापस भेजा — देखकर फिर भेजें' },
    cancelled: 'रद्द', err: 'सेव नहीं हुआ। फिर से कोशिश करें।',
    cancelCh: 'पूरा चालान रद्द करें', chAsk: 'पूरा चालान रद्द करें — {n} {n1}', chOne: 'एंट्री', chMany: 'एंट्री', chBusy: 'रद्द हो रहा है…', chDone: 'चालान रद्द हो गया।', chPart: '{ok} रद्द · {bad} नहीं हो सका (आगे जा चुका)।', chSentN: '{n} सुपर एडमिन को भेजे।',
    why_: { 'Wrong entry': 'गलत एंट्री', 'Entered twice': 'दो बार एंट्री', 'Wrong karigar': 'गलत कारीगर', 'Wrong quantity': 'गलत गिनती', Other: 'और कुछ',
      'Not a mistake': 'गलती नहीं है', 'Ask again with details': 'पूरी बात के साथ फिर पूछें' } },
  bn: { gaveTo: '{k}-কে {q} দেওয়া', gotFrom: '{k}-র থেকে {q} ফেরত', showC: 'বাতিল দেখাও ({n})', whichSz: 'কোন সাইজ?', szSum: 'সাইজের যোগফল {s}, {q} নয়।', hst: { 'On Hold': 'আটকে রাখা', Rework: 'আবার কাজ – কারিগরকে ফেরত', Rejected: 'বাতিল', Accepted: 'গ্রহণযোগ্য', Cancelled: 'বাতিল' }, entries: 'এন্ট্রি', askFix: 'ঠিক করতে বলুন', give: 'দেওয়া', back: 'গ্রহণ হয়েছে', cancel: 'বাতিল করুন', howMany: 'কতটা বাতিল? (খালি = সব)', why: 'কেন?', words: 'একটু লিখুন',
    save: 'সেভ', saveAsk: 'সুপার অ্যাডমিনকে পাঠান', close: 'ফিরে যান', pick: 'কারণ বাছুন', write: 'একটু লিখুন', sent: 'সুপার অ্যাডমিনকে পাঠানো হয়েছে।', done: 'বাতিল হয়েছে।',
    reqs: 'অনুরোধ', noReqs: 'কোনো অনুরোধ বাকি নেই।', approve: 'মঞ্জুর', reject: 'নামঞ্জুর', mine: 'আমার অনুরোধ', st: { Pending: 'বাকি', Approved: 'মঞ্জুর', Rejected: 'নামঞ্জুর', 'Sent back': 'ফেরত পাঠানো — দেখে আবার পাঠান' },
    cancelled: 'বাতিল', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    cancelCh: 'পুরো চালান বাতিল', chAsk: 'পুরো চালান বাতিল করুন — {n} {n1}', chOne: 'এন্ট্রি', chMany: 'এন্ট্রি', chBusy: 'বাতিল হচ্ছে…', chDone: 'চালান বাতিল হয়েছে।', chPart: '{ok} বাতিল · {bad} পারা যায়নি (এগিয়ে গেছে)।', chSentN: '{n} সুপার অ্যাডমিনকে পাঠানো হয়েছে।',
    why_: { 'Wrong entry': 'ভুল এন্ট্রি', 'Entered twice': 'দুবার এন্ট্রি', 'Wrong karigar': 'ভুল কারিগর', 'Wrong quantity': 'ভুল সংখ্যা', Other: 'অন্য কিছু',
      'Not a mistake': 'ভুল নয়', 'Ask again with details': 'বিস্তারিত দিয়ে আবার বলুন' } },
};
const L = pick(W);
export const cancelL = L, CANCEL_WHY = WHY;   // the alter cancel on the Karigar card (alter_cancel.js) uses the same words and reasons
// Edit a saved entry (Ankit 13 Dec 2026 09:58): pieces, sizes, karigar, date, slip type / number / date. Server door do=edit.
const EDIT_WHY = ['Wrong quantity', 'Wrong karigar', 'Wrong date', 'Wrong slip number', 'Wrong size', 'Other'];
const E = pick({
  en: { edit: 'Edit', qty: 'Quantity', kar: 'Karigar', date: 'Date', slipT: 'Slip type', slipNo: 'Slip no.', slipD: 'Slip date', sizes: 'Sizes', none: '—', edited: 'Corrected.', anyway: 'Save anyway', same: 'Nothing is changed.',
    w: { 'Wrong quantity': 'Wrong quantity', 'Wrong karigar': 'Wrong karigar', 'Wrong date': 'Wrong date', 'Wrong slip number': 'Wrong slip number', 'Wrong size': 'Wrong size', Other: 'Other' } },
  hi: { edit: 'सुधारें', qty: 'मात्रा', kar: 'कारीगर', date: 'तारीख', slipT: 'पर्ची का प्रकार', slipNo: 'पर्ची नं.', slipD: 'पर्ची की तारीख', sizes: 'साइज़', none: '—', edited: 'सुधार दिया।', anyway: 'फिर भी सेव करें', same: 'कुछ बदला नहीं।',
    w: { 'Wrong quantity': 'गलत मात्रा', 'Wrong karigar': 'गलत कारीगर', 'Wrong date': 'गलत तारीख', 'Wrong slip number': 'गलत पर्ची नं.', 'Wrong size': 'गलत साइज़', Other: 'अन्य' } },
  bn: { edit: 'ঠিক করুন', qty: 'পরিমাণ', kar: 'কারিগর', date: 'তারিখ', slipT: 'স্লিপের ধরন', slipNo: 'স্লিপ নং', slipD: 'স্লিপের তারিখ', sizes: 'সাইজ', none: '—', edited: 'ঠিক করা হয়েছে।', anyway: 'তবুও সেভ করুন', same: 'কিছু বদলায়নি।',
    w: { 'Wrong quantity': 'ভুল পরিমাণ', 'Wrong karigar': 'ভুল কারিগর', 'Wrong date': 'ভুল তারিখ', 'Wrong slip number': 'ভুল স্লিপ নং', 'Wrong size': 'ভুল সাইজ', Other: 'অন্য' } } });
const MOVES = {}, moveOf = (id) => MOVES[id];   // entries on the screen now, by id (for the Edit form's "what changed")
let namesOf = () => ({});
/** the screen tells this file where the pick lists are (karigars, slip types) */
export const setEditNames = (f) => { namesOf = f; };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const szOf = (v) => String(v || '').split(',').map((x) => x.split(':').map((y) => y.trim())).filter((x) => x[0]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dm = (d) => fmtDay(d);
const r3 = (n) => Math.round(n * 1000) / 1000;

// one form open at a time: { id (move or request), kind: 'cancel'|'reject', qty, why, note, busy, msg }; done = last message per lot
let F = { id: '', kind: '', qty: '', why: '', note: '', busy: false, msg: '' }, done = { id: '', msg: '' };
const reset = () => { F = { id: '', kind: '', qty: '', why: '', note: '', busy: false, msg: '' }; };

/** Entries of one lot (bundle b from data.js), newest first; fully cancelled ones are shown greyed, without a button. */
/** T1 (30 Nov): the history also shows quality holds and what was decided (Rework = back to the karigar, Rejected, Accepted) */
function holdsHtml(b, col, line) {
  const H = L('hst');
  return (b.holds || []).map((h) => { const ln = line[h.lid];
    return `<div style="border-top:1px solid var(--sand);padding:6px 0"><b style="color:var(--red)">⚠ ${esc(H[h.st] || h.st)}</b> · ${esc(stageName(h.stage))} · ${esc(fmtName(h.k))}<br>
      <small>${esc(col[h.cid] || '')}${ln ? ' ' + esc(fmtName(ln.part)) : ''} · <b>${r3(h.qty)} ${esc(unitText(ln ? ln.uom : 'PCS'))}</b> · ${esc(fmtName(h.itype))}</small></div>`; }).join('');
}
/** the cancel / ask-to-fix form of one entry (both entry views) */
function formHtml(m, isSA) {
  const R = L('why_');
  return `<div style="display:grid;gap:8px;margin-top:6px">
          <label>${L('howMany')}<input id="mvq" inputmode="decimal" pattern="[0-9.]*" placeholder="${r3(m.qty)}" value="${esc(F.qty)}"></label>
          ${m.sizes ? `<div><small>${L('whichSz')}</small><div style="display:flex;gap:6px;flex-wrap:wrap">${String(m.sizes).split(',').map((x) => x.split(':').map((y) => y.trim())).filter((x) => x[0]).map(([z, n]) => `
            <span style="text-align:center;width:56px"><small>${esc(z)} (${esc(n)})</small><input inputmode="numeric" data-csz="${esc(z)}" style="width:100%;padding:6px 2px;text-align:center" value="${esc((F.sizes || {})[z] || '')}"></span>`).join('')}</div></div>` : ''}
          <b>${L('why')}</b>
          <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${WHY.map((w) => `<button class="chip mvw ${F.why === w ? 'on' : ''}" data-w="${esc(w)}" style="height:44px">${esc(R[w])}</button>`).join('')}</div>
          ${F.why === 'Other' ? `<input id="mvn" placeholder="${L('words')}" maxlength="200" value="${esc(F.note)}">` : ''}
          ${F.msg ? `<div class="msg">${esc(F.msg)}</div>` : ''}
          <div style="display:flex;gap:8px"><button class="mvb" style="flex:1;height:52px">${L('close')}</button>
            <button class="btn-main mvs" style="flex:2;height:52px" ${F.busy ? 'disabled' : ''}>${isSA ? L('save') + ' – ' + L('cancel') : L('saveAsk')}</button></div></div>`;
}
/** still-live entries of one challan (doc), from the entries currently on screen */
function docLiveMoves(doc) { return Object.values(MOVES).filter((m) => m && m.doc === doc && Number(m.qty) > 0.0005 && m.status !== 'Cancelled'); }
/** "Cancel challan" (Ankit 16 Dec): cancel the WHOLE challan (doc) — reason, then every live entry of that doc. Super Admin at once;
 *  anyone else → one correction request per entry. It reuses the tested per-entry cancel (do=cancel), so the floor engine is untouched
 *  and each cancel is guarded (an entry whose pieces already moved on is left, and reported). */
function docFormHtml(doc, isSA) {
  const R = L('why_'), n = docLiveMoves(doc).length, n1 = n === 1 ? L('chOne') : L('chMany');
  return `<div style="display:grid;gap:8px;margin-top:6px">
    <b>${L('chAsk').replace('{n}', n).replace('{n1}', n1)} · ${esc(doc)}</b>
    <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${WHY.map((w) => `<button class="chip mvw ${F.why === w ? 'on' : ''}" data-w="${esc(w)}" style="height:44px">${esc(R[w])}</button>`).join('')}</div>
    ${F.why === 'Other' ? `<input id="mvn" placeholder="${L('words')}" maxlength="200" value="${esc(F.note)}">` : ''}
    ${F.msg ? `<div class="msg">${esc(F.msg)}</div>` : ''}
    <div style="display:flex;gap:8px"><button class="mvb" style="flex:1;height:52px">${L('close')}</button>
      <button class="btn-main chs" style="flex:2;height:52px;${isSA ? 'background:var(--red);border-color:var(--red)' : ''}" ${F.busy ? 'disabled' : ''}>${F.busy ? L('chBusy') : isSA ? L('cancelCh') : L('saveAsk')}</button></div></div>`;
}
/** the Edit form of one entry: every box starts with the saved value; only what is changed is sent */
function editFormHtml(m, isSA) {
  const N = namesOf() || {}, ks = [...new Set([m.k, ...(N['Karigar / Unit'] || [])].filter(Boolean))], ts = N['Slip Type'] || ['BKC', 'SKC', 'Stitch Copy'], v = F.e || {};
  const val = (k, d) => esc(v[k] !== undefined ? v[k] : d), sel = (k, d, x) => ((v[k] !== undefined ? v[k] : d) === x ? ' selected' : '');
  return `<div class="mv-edit" style="display:grid;gap:8px;margin-top:6px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <label>${E('qty')}<input id="meq" inputmode="decimal" pattern="[0-9.]*" value="${val('qty', r3(m.qty))}"></label>
      <label>${E('date')}<input id="med" type="date" max="${todayIST()}" value="${val('date', m.date)}"></label></div>
    ${m.sizes ? `<div><small>${E('sizes')}</small><div style="display:flex;gap:6px;flex-wrap:wrap">${szOf(m.sizes).map(([z, n]) => `
      <span style="text-align:center;width:56px"><small>${esc(z)}</small><input inputmode="numeric" data-esz="${esc(z)}" style="width:100%;padding:6px 2px;text-align:center" value="${esc((v.sizes || {})[z] !== undefined ? v.sizes[z] : n)}"></span>`).join('')}</div></div>` : ''}
    <label>${E('kar')}<select id="mek" style="width:100%">${ks.map((k) => `<option value="${esc(k)}"${sel('karigar', m.k, k)}>${esc(fmtName(k))}</option>`).join('')}</select></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <label>${E('slipT')}<select id="met" style="width:100%"><option value="">${E('none')}</option>${ts.map((t) => `<option value="${esc(t)}"${sel('slipType', m.stype || '', t)}>${esc(t)}</option>`).join('')}</select></label>
      <label>${E('slipNo')}<input id="mes" maxlength="30" value="${val('slip', m.slip || '')}"></label></div>
    <label>${E('slipD')}<input id="mesd" type="date" max="${todayIST()}" value="${val('slipDate', m.sdate || '')}"></label>
    <b>${L('why')}</b>
    <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${EDIT_WHY.map((w) => `<button class="chip mvw ${F.why === w ? 'on' : ''}" data-w="${esc(w)}" style="height:44px">${esc(E('w')[w])}</button>`).join('')}</div>
    ${F.why === 'Other' ? `<input id="mvn" placeholder="${L('words')}" maxlength="200" value="${esc(F.note)}">` : ''}
    ${(F.warn || []).map((x) => `<div class="msg">${esc(x)}</div>`).join('')}${F.msg ? `<div class="msg">${esc(F.msg)}</div>` : ''}
    <div style="display:flex;gap:8px"><button class="mvb" style="flex:1;height:52px">${L('close')}</button>
      <button class="btn-main mves" style="flex:2;height:52px" ${F.busy ? 'disabled' : ''}>${(F.warn || []).length ? E('anyway') : isSA ? L('save') : L('saveAsk')}</button></div></div>`;
}
/** what the person changed in the Edit form, against the saved entry m (nothing changed -> null) */
export function editChanges(m, v) {
  const ch = {}, t = (x) => String(x ?? '').trim();
  if (v.qty !== undefined && t(v.qty) !== '' && Number(v.qty) !== r3(m.qty)) ch.qty = t(v.qty);
  if (v.sizes) { const now = {}; szOf(m.sizes).forEach(([z, n]) => { now[z] = Number(v.sizes[z] !== undefined ? v.sizes[z] : n) || 0; });
    if (szOf(m.sizes).some(([z, n]) => now[z] !== Number(n))) { ch.sizes = now; if (ch.qty === undefined && v.qty === undefined) ch.qty = String(Object.values(now).reduce((a, x) => a + x, 0)); } }
  if (v.karigar !== undefined && t(v.karigar) && t(v.karigar).toUpperCase() !== t(m.k).toUpperCase()) ch.karigar = t(v.karigar);
  if (v.date !== undefined && t(v.date) && t(v.date) !== t(m.date)) ch.date = t(v.date);
  if (v.slipType !== undefined && t(v.slipType) !== t(m.stype)) ch.slipType = t(v.slipType);
  if (v.slip !== undefined && t(v.slip) !== t(m.slip)) ch.slip = t(v.slip);
  if (v.slipDate !== undefined && t(v.slipDate) !== t(m.sdate)) ch.slipDate = t(v.slipDate);
  return Object.keys(ch).length ? ch : null;
}
/** Ankit 09:28 (lot detail, look only): one plain line per entry ("31 Oct — got back 108 pcs from Musaraf"), "Ask to fix" / Cancel
 *  in a ⋯ menu, cancelled entries folded under "Show cancelled (n)". Same buttons (.mvc in [data-mv]) so bindCancel works unchanged. */
function plainEntries(b, isSA, col, line, list) {
  const one = (m) => { const ln = line[m.lid], u = esc(unitText(ln ? ln.uom : 'PCS')), gone = !(Number(m.qty) > 0.0005) || m.status === 'Cancelled';
    const q = `${r3(gone ? (m.cq || m.q0) : m.qty)} ${u}`, k = esc(fmtName(m.k));
    return `<div data-mv="${esc(m.id)}" class="lv-e${gone ? ' gone' : ''}"><div class="lv-e1"><span><b>${dm(m.date)}</b> — ${(m.type === 'I' ? L('gaveTo') : L('gotFrom')).replace('{q}', `<b>${q}</b>`).replace('{k}', k)}${!gone && m.cq ? ` <small>(${r3(m.cq)} ${L('cancelled')})</small>` : ''}<br>
      <small class="muted">${esc(stageName(m.stage))} · ${esc(fmtName(col[m.cid] || ''))}${ln ? ' ' + esc(fmtName(ln.part)) : ''} · ${esc(m.doc)}</small></span>
      ${gone || F.id === m.id ? '' : `<details class="lv-dots"><summary aria-label="More">⋯</summary><div class="lv-pop" style="display:flex;gap:6px;padding:6px;flex-wrap:wrap"><button class="mve" style="flex:1;height:44px">${E('edit')}</button><button class="mvc" style="flex:1;height:44px${isSA ? ';color:var(--red);border-color:var(--red)' : ''}">${isSA ? L('cancel') : L('askFix')}</button><button class="mvcd" style="flex:1 0 100%;height:44px${isSA ? ';color:var(--red);border-color:var(--red)' : ''}">${L('cancelCh')}</button></div></details>`}</div>
      ${F.id === m.id && F.kind === 'cancel' ? formHtml(m, isSA) : F.id === m.id && F.kind === 'edit' ? editFormHtml(m, isSA) : F.id === m.id && F.kind === 'canceldoc' ? docFormHtml(m.doc, isSA) : ''}</div>`; };
  const live = list.filter((m) => Number(m.qty) > 0.0005 && m.status !== 'Cancelled'), gone = list.filter((m) => !live.includes(m));
  return `${done.msg && b.moves.some((m) => m.id === done.id) ? `<div class="msg">${esc(done.msg)}</div>` : ''}${live.map(one).join('')}
    ${gone.length ? `<details class="lv-gone"><summary>${L('showC').replace('{n}', gone.length)}</summary>${gone.map(one).join('')}</details>` : ''}${holdsHtml(b, col, line)}`;
}
export function entriesHtml(b, isSA, plain) {
  const col = {}, line = {};
  b.cols.forEach((c) => { col[c.id] = c.name; });
  b.lines.forEach((l) => { line[l.id] = l; });
  b.moves.forEach((m) => { MOVES[m.id] = m; });
  const list = b.moves.slice().sort((a, c) => String(c.date).localeCompare(String(a.date)) || String(c.doc).localeCompare(String(a.doc)));
  if (!list.length && !(b.holds || []).length) return '';
  if (plain) return plainEntries(b, isSA, col, line, list);
  const R = L('why_');
  return `<div style="margin-top:6px"><b>${L('entries')}</b>${done.msg && b.moves.some((m) => m.id === done.id) ? `<div class="msg">${esc(done.msg)}</div>` : ''}
    ${list.map((m) => { const ln = line[m.lid], u = ln ? ln.uom : 'PCS', gone = !(Number(m.qty) > 0.0005) || m.status === 'Cancelled';   // T1: a fully cancelled entry never offers Cancel again
      return `<div data-mv="${esc(m.id)}" style="border-top:1px solid var(--sand);padding:6px 0;${gone ? 'opacity:.5' : ''}">
        <div style="display:flex;gap:8px;align-items:center"><div style="flex:1"><b>${m.type === 'I' ? '→ ' + L('give') : '← ' + L('back')}</b> · ${esc(stageName(m.stage))} · ${esc(fmtName(m.k))}<br>
          <small>${esc(m.doc)} · ${dm(m.date)} · ${esc(col[m.cid] || '')}${ln ? ' ' + esc(fmtName(ln.part)) : ''} · ${gone ? `<b>${esc((L('hst') || {}).Cancelled || 'Cancelled')}</b> (${r3(m.cq || m.q0)} ${esc(unitText(u))})` : `<b>${r3(m.qty)} ${esc(unitText(u))}</b>${m.cq ? ` (${r3(m.cq)} ${L('cancelled')})` : ''}`}</small></div>
          ${gone ? `<b style="color:var(--mute)">${esc((L('hst') || {}).Cancelled || 'Cancelled')}</b>` : F.id === m.id ? '' : `<button class="mve" style="height:44px">${E('edit')}</button>` + (isSA ? `<button class="mvc" style="height:44px;color:var(--red);border-color:var(--red)">${L('cancel')}</button>` : `<button class="mvc" style="height:44px">${L('askFix')}</button>`) + `<button class="mvcd" style="height:44px${isSA ? ';color:var(--red);border-color:var(--red)' : ''}">${L('cancelCh')}</button>`}</div>
        ${F.id === m.id && F.kind === 'cancel' ? formHtml(m, isSA) : F.id === m.id && F.kind === 'edit' ? editFormHtml(m, isSA) : F.id === m.id && F.kind === 'canceldoc' ? docFormHtml(m.doc, isSA) : ''}
      </div>`; }).join('')}${holdsHtml(b, col, line)}</div>`;
}

/** 13 Dec 2026 (Ankit: "add edit / delete in all places like design, job challan, jobwork, karigar card"): the SAME entries list
 *  (⋯ → Edit / Cancel, same form, same approvers) for any other Production screen. bs = one lot or several; pick(m, lot) keeps only
 *  the entries that belong to the line on screen; it sits under one closed line "Entries · n" so the screen stays short. The line
 *  stays open while its form is open, after a save (to show the message) and across the 20-second refresh. */
const OPEN = new Set();
export function entriesBox(bs, isSA, keep, key) {
  const lots = (Array.isArray(bs) ? bs : [bs]).filter(Boolean);
  const b = { job: (lots[0] || {}).job, cols: [], lines: [], holds: [], moves: [] };
  lots.forEach((x) => { b.cols.push(...x.cols); b.lines.push(...x.lines); b.moves.push(...x.moves.filter((m) => !keep || keep(m, x))); });
  if (!b.moves.length) return '';
  const mine = b.moves.some((m) => m.id === F.id || (done.msg && m.id === done.id));
  return `<details class="mv-ent" data-ek="${esc(key)}"${mine || OPEN.has(key) ? ' open' : ''}><summary style="min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer"><b>${L('entries')}</b> · ${b.moves.length}</summary>${entriesHtml(b, isSA, true)}</details>`;
}

/** Requests: the Super Admin's waiting list (Approve / Reject with a reason), or a person's own requests with their answer. */
export function requestsHtml(d, isSA) {
  const list = (d && d.reqs) || [];
  if (!isSA) {
    if (!list.length) return '';
    const S = L('st');
    return `<div class="card"><b>${L('mine')}</b>${list.slice().reverse().slice(0, 5).map((r) => `<div style="border-top:1px solid var(--sand);padding:6px 0">
      <small>${dm(r.at)} · ${esc(r.text)}</small><br><b style="color:${r.status === 'Rejected' ? 'var(--red)' : r.status === 'Approved' ? 'var(--green)' : 'inherit'}">${esc(S[r.status] || r.status)}</b>${r.note ? ' · ' + esc(r.note) : ''}</div>`).join('')}</div>`;
  }
  if (!list.length) return `<p>${L('noReqs')}</p>`;
  const R = L('why_');
  return list.map((r) => `<div class="card" data-rq="${esc(r.id)}"><small>${dm(r.at)} · ${esc(fmtName(r.by))}</small><br><b>${esc(r.text)}</b>
    ${F.id === r.id && F.kind === 'reject' ? `<div style="display:grid;gap:8px;margin-top:8px"><b>${L('why')}</b>
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${NO_WHY.map((w) => `<button class="chip mvw ${F.why === w ? 'on' : ''}" data-w="${esc(w)}" style="height:44px">${esc(R[w])}</button>`).join('')}</div>
        ${F.why === 'Other' ? `<input id="mvn" placeholder="${L('words')}" maxlength="200" value="${esc(F.note)}">` : ''}
        ${F.msg ? `<div class="msg">${esc(F.msg)}</div>` : ''}
        <div style="display:flex;gap:8px"><button class="mvb" style="flex:1;height:52px">${L('close')}</button>
          <button class="btn-main rqs" style="flex:2;height:52px" ${F.busy ? 'disabled' : ''}>${L('save')} – ${L('reject')}</button></div></div>`
    : `${F.id === r.id && F.msg ? `<div class="msg">${esc(F.msg)}</div>` : ''}<div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn-main rqa" style="flex:1;height:52px;background:var(--green);border-color:var(--green)" ${F.busy ? 'disabled' : ''}>${L('approve')}</button>
        <button class="rqr" style="flex:1;height:52px;color:var(--red);border-color:var(--red)">${L('reject')}</button></div>`}</div>`).join('');
}

/** Buttons of both lists. redraw() draws the screen again; reload() asks the server for fresh data. */
export function bindCancel(root, redraw, reload) {
  const mv = (b) => b.closest('[data-mv]').dataset.mv, rq = (b) => b.closest('[data-rq]').dataset.rq;
  root.querySelectorAll('details.mv-ent').forEach((d) => d.ontoggle = () => { if (d.open) OPEN.add(d.dataset.ek); else OPEN.delete(d.dataset.ek); });
  root.querySelectorAll('.mvc').forEach((b) => b.onclick = () => { reset(); F.id = mv(b); F.kind = 'cancel'; done = { id: '', msg: '' }; redraw(); });
  root.querySelectorAll('.mvcd').forEach((b) => b.onclick = () => { const m = moveOf(mv(b)); reset(); F.id = mv(b); F.doc = m ? m.doc : ''; F.kind = 'canceldoc'; done = { id: '', msg: '' }; redraw(); });
  root.querySelectorAll('.mve').forEach((b) => b.onclick = () => { reset(); F.id = mv(b); F.kind = 'edit'; F.e = {}; done = { id: '', msg: '' }; redraw(); });
  // Edit form: each box keeps what was typed (F.e) so a redraw (reason chip) never loses it; a changed box clears an old "are you sure"
  const eb = (sel, k, clean) => { const x = root.querySelector(sel); if (x) x.oninput = x.onchange = () => { if (clean) x.value = clean(x.value); F.e = { ...(F.e || {}), [k]: x.value }; F.warn = null; }; };
  eb('#meq', 'qty', (v) => v.replace(/[^0-9.]/g, '')); eb('#med', 'date'); eb('#mek', 'karigar'); eb('#met', 'slipType'); eb('#mes', 'slip'); eb('#mesd', 'slipDate');
  root.querySelectorAll('[data-esz]').forEach((x) => x.oninput = () => { x.value = x.value.replace(/[^0-9]/g, ''); const z = { ...((F.e || {}).sizes || {}), [x.dataset.esz]: x.value };
    root.querySelectorAll('[data-esz]').forEach((y) => { if (z[y.dataset.esz] === undefined) z[y.dataset.esz] = y.value; });
    const sum = Object.values(z).reduce((a, v) => a + (Number(v) || 0), 0); F.e = { ...(F.e || {}), sizes: z, qty: String(sum) }; F.warn = null; const q2 = root.querySelector('#meq'); if (q2) q2.value = String(sum); });
  root.querySelectorAll('.mves').forEach((b) => b.onclick = () => { const mvEl = b.closest('[data-mv]'), m = moveOf(mvEl.dataset.mv); if (!m) return;
    const ch = editChanges(m, F.e || {}); if (!ch) { F.msg = E('same'); redraw(); return; }
    if (!F.why) { F.msg = L('pick'); redraw(); return; } if (F.why === 'Other' && !F.note.trim()) { F.msg = L('write'); redraw(); return; }
    send('edit', { moveId: F.id, changes: ch, why: F.why, note: F.note, ...((F.warn || []).length ? { confirm: true } : {}) }, redraw, reload); });
  root.querySelectorAll('.mvw').forEach((b) => b.onclick = () => { F.why = b.dataset.w; F.msg = ''; redraw(); });
  root.querySelectorAll('.mvb').forEach((b) => b.onclick = () => { reset(); redraw(); });
  const q = root.querySelector('#mvq'); if (q) q.oninput = () => { F.qty = q.value.replace(/[^0-9.]/g, ''); F.qtyTyped = !!F.qty; };
  // T1: part cancel of an entry with sizes — which sizes go; the pieces box follows their sum
  root.querySelectorAll('[data-csz]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); F.sizes = { ...(F.sizes || {}), [e.dataset.csz]: e.value };
    const sum = Object.values(F.sizes).reduce((a, v) => a + (Number(v) || 0), 0); if (F.qtyTyped) return;   // T1 (c): a typed quantity is never changed by the size boxes
    F.qty = sum ? String(sum) : ''; const qq = root.querySelector('#mvq'); if (qq) qq.value = F.qty; });
  const n = root.querySelector('#mvn'); if (n) n.oninput = () => { F.note = n.value; };
  const need = () => { const zs = Object.values(F.sizes || {}).reduce((a, v) => a + (Number(v) || 0), 0);
    if (zs > 0 && F.qty !== '' && Number(F.qty) !== zs) { F.msg = L('szSum').replace('{s}', zs).replace('{q}', F.qty); redraw(); return false; }   // T1 (c)
    if (!F.why) { F.msg = L('pick'); redraw(); return false; } if (F.why === 'Other' && !F.note.trim()) { F.msg = L('write'); redraw(); return false; } return true; };
  root.querySelectorAll('.mvs').forEach((b) => b.onclick = () => { if (need()) send('cancel', { moveId: F.id, qty: F.qty, why: F.why, note: F.note, ...(F.sizes && Object.values(F.sizes).some((v) => Number(v) > 0) ? { sizes: F.sizes } : {}) }, redraw, reload); });
  root.querySelectorAll('.chs').forEach((b) => b.onclick = () => { if (!F.why) { F.msg = L('pick'); redraw(); return; } if (F.why === 'Other' && !F.note.trim()) { F.msg = L('write'); redraw(); return; } docSend(redraw, reload); });
  root.querySelectorAll('.rqa').forEach((b) => b.onclick = () => { reset(); F.id = rq(b); send('decide', { id: F.id, approve: true }, redraw, reload); });
  root.querySelectorAll('.rqr').forEach((b) => b.onclick = () => { reset(); F.id = rq(b); F.kind = 'reject'; redraw(); });
  root.querySelectorAll('.rqs').forEach((b) => b.onclick = () => { if (need()) send('decide', { id: F.id, approve: false, why: F.why, note: F.note }, redraw, reload); });
}

async function send(what, body, redraw, reload) {
  F.busy = true; F.msg = ''; redraw();
  try {
    const r = await saveDoor('production', what, body);
    if (r && r.ok) {
      const id = F.id; reset();
      if (what === 'cancel') done = { id, msg: r.fixRequested ? L('sent') : L('done') };
      if (what === 'edit') done = { id: r.moveId || id, msg: r.fixRequested ? L('sent') : E('edited') };
      await reload(); return;
    }
    F.busy = false; if (r && r.needConfirm) { F.warn = r.warnings || []; F.msg = ''; } else F.msg = (r && r.msg) || L('err');
  } catch { F.busy = false; F.msg = L('err'); }
  redraw();
}

/** Cancel challan: cancel every live entry of the doc via the tested per-entry do=cancel (receives first, then issues). Super Admin
 *  cancels each at once; a non-SA files one request per entry. An entry the engine won't cancel (pieces already moved on) is left and
 *  counted in "could not". */
async function docSend(redraw, reload) {
  F.busy = true; F.msg = ''; redraw();
  const moves = docLiveMoves(F.doc).slice().sort((a, c) => (a.type === 'R' ? 0 : 1) - (c.type === 'R' ? 0 : 1));
  const why = F.why, note = F.note;
  let ok = 0, bad = 0, sent = 0;
  for (const m of moves) {
    try { const r = await saveDoor('production', 'cancel', { moveId: m.id, why, note });
      if (r && r.ok) { if (r.fixRequested) sent++; else ok++; } else bad++; } catch { bad++; }
  }
  const id = F.id; reset();
  done = { id, msg: sent ? L('chSentN').replace('{n}', sent) : bad ? L('chPart').replace('{ok}', ok).replace('{bad}', bad) : L('chDone') };
  try { await reload(); } catch { redraw(); }
}
