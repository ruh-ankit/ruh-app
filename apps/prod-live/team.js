// Production — My day (Rulebook – Production b Home / Report a problem / My checklist / Close day; live tmHome, tmTick, tmCalled,
// tmProblem, tmSolve, tmSlipCheck, tmCloseDay). TEST mode: everything goes to production.test_team_log. Close day keeps the record only;
// the email to Ankit stays OFF in TEST. Viewers look only. Mandal / Ankit (Manager and up) solve problems, check slips and close the day.
import { pick } from '../../shared/words.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { fmtDay, fmtName, fmtQty } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { dots, listCard, statusChip } from '../../shared/clean.js';

const W = {
  en: { late: 'Late lots', called: 'Called', call: 'Called?', check: 'My checklist', problem: 'Report a problem', open: 'Open problems', solved: 'Solved',
    lot: 'Lot (if any)', note: 'A few words', send: 'Send', close: 'Close the day', closed: 'Day closed ✓', none: 'Nothing here.', notReady: 'My day is not ready on the server yet.',
    days: 'days', saved: 'Saved', pick: 'Pick…', ok: 'OK', wrong: 'Wrong', sentSA: 'sent to the Super Admin', openAp: 'Open approvals', whatWrong: 'What is wrong?', sendWrong: 'Send to Ankit',
    items: { 'Opened due list in the morning': 'Opened due list in the morning', 'Called all late karigars': 'Called all late karigars', 'Every give has a slip photo': 'Every give has a slip photo',
      'Every receive counted good / reject / rework': 'Every receive counted good / reject / rework', 'Faults reported in PROBLEM': 'Faults reported in PROBLEM', 'Leftover fabric noted': 'Leftover fabric noted',
      "Made today's give plan": "Made today's give plan", 'Checked every slip of the day': 'Checked every slip of the day', 'Solved open problems or marked them for Ankit': 'Solved open problems or marked them for Ankit',
      'Closed the day': 'Closed the day', 'Approved corrections and new lots': 'Approved corrections and new lots', 'Reviewed KPIs and late lots': 'Reviewed KPIs and late lots' },
    reasons: { 'Karigar late': 'Karigar late', 'Short pieces': 'Short pieces', 'Bad work': 'Bad work', 'Fabric short': 'Fabric short', Other: 'Other' } },
  hi: { late: 'देर वाले लॉट', called: 'फ़ोन किया', call: 'फ़ोन किया?', check: 'मेरी चेकलिस्ट', problem: 'खराबी बताएँ', open: 'खुली खराबियाँ', solved: 'हल हुआ',
    lot: 'लॉट (अगर हो)', note: 'कुछ शब्द', send: 'भेजें', close: 'दिन बंद करें', closed: 'दिन बंद ✓', none: 'यहाँ कुछ नहीं।', notReady: 'मेरा दिन अभी सर्वर पर तैयार नहीं।',
    days: 'दिन', saved: 'सेव हो गया', pick: 'चुनें…', ok: 'ठीक', wrong: 'गलत', sentSA: 'सुपर एडमिन को भेजा', openAp: 'मंज़ूरी खोलो', whatWrong: 'क्या गलत है?', sendWrong: 'अंकित को भेजें',
    items: { 'Opened due list in the morning': 'सुबह बाकी सूची खोली', 'Called all late karigars': 'सभी देर वाले कारीगरों को फ़ोन किया', 'Every give has a slip photo': 'हर देने की स्लिप फ़ोटो है',
      'Every receive counted good / reject / rework': 'हर प्राप्ति में अच्छा / रिजेक्ट / दोबारा गिना', 'Faults reported in PROBLEM': 'खराबी PROBLEM में बताई', 'Leftover fabric noted': 'बचा कपड़ा लिखा',
      "Made today's give plan": 'आज का देने का प्लान बनाया', 'Checked every slip of the day': 'दिन की हर स्लिप जाँची', 'Solved open problems or marked them for Ankit': 'खुली खराबियाँ हल कीं या अंकित को दीं',
      'Closed the day': 'दिन बंद किया', 'Approved corrections and new lots': 'सुधार और नए लॉट मंज़ूर किए', 'Reviewed KPIs and late lots': 'KPI और देर वाले लॉट देखे' },
    reasons: { 'Karigar late': 'कारीगर देर', 'Short pieces': 'पीस कम', 'Bad work': 'खराब काम', 'Fabric short': 'कपड़ा कम', Other: 'और कुछ' } },
  bn: { late: 'দেরি হওয়া লট', called: 'ফোন করা হয়েছে', call: 'ফোন করেছেন?', check: 'আমার চেকলিস্ট', problem: 'সমস্যা জানান', open: 'খোলা সমস্যা', solved: 'সমাধান হয়েছে',
    lot: 'লট (থাকলে)', note: 'কয়েকটি শব্দ', send: 'পাঠান', close: 'দিন বন্ধ করুন', closed: 'দিন বন্ধ ✓', none: 'এখানে কিছু নেই।', notReady: 'আমার দিন এখনও সার্ভারে তৈরি নয়।',
    days: 'দিন', saved: 'সেভ হয়েছে', pick: 'বাছুন…', ok: 'ঠিক', wrong: 'ভুল', sentSA: 'সুপার অ্যাডমিনকে পাঠানো', openAp: 'অনুমোদন খোলো', whatWrong: 'কী ভুল?', sendWrong: 'অঙ্কিতকে পাঠান',
    items: { 'Opened due list in the morning': 'সকালে বাকি তালিকা খুলেছি', 'Called all late karigars': 'সব দেরি করা কারিগরকে ফোন করেছি', 'Every give has a slip photo': 'প্রতিটি দেওয়ার স্লিপের ছবি আছে',
      'Every receive counted good / reject / rework': 'প্রতিটি গ্রহণে ভালো / বাতিল / আবার কাজ গোনা', 'Faults reported in PROBLEM': 'ভুল PROBLEM-এ জানানো', 'Leftover fabric noted': 'বাকি কাপড় লেখা',
      "Made today's give plan": 'আজকের দেওয়ার পরিকল্পনা করেছি', 'Checked every slip of the day': 'দিনের প্রতিটি স্লিপ দেখেছি', 'Solved open problems or marked them for Ankit': 'খোলা সমস্যা সমাধান বা অঙ্কিতকে দেওয়া',
      'Closed the day': 'দিন বন্ধ করেছি', 'Approved corrections and new lots': 'সংশোধন ও নতুন লট অনুমোদন', 'Reviewed KPIs and late lots': 'KPI ও দেরি লট দেখেছি' },
    reasons: { 'Karigar late': 'কারিগর দেরি', 'Short pieces': 'পিস কম', 'Bad work': 'খারাপ কাজ', 'Fabric short': 'কাপড় কম', Other: 'অন্য কিছু' } },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let T = null, P = null, msg = '', err = '', wrongDoc = '';   // T = server answer; P = problem form; wrongDoc = slip being marked Wrong
export async function loadTeam(redraw) { try { T = await rpc('ruh_prod_team_data'); } catch { T = { err: true }; } redraw(); }
export const teamFormOpen = () => !!(P && (P.item || P.note)) || !!wrongDoc;
export const teamData = () => (T && !T.err ? T : null);

/** late lots (live tmHome due list): every karigar lot over 12 days, longest first, with "Called" for today */
function lateRows(kards) {
  const out = [];
  (kards.list || []).forEach((k) => k.lots.forEach((l) => { if (l.late) out.push({ k: k.n, d: l.d, job: l.job, stage: l.stage, out: l.out, days: l.days, ref: `${l.job}|${l.stage}|${k.n}` }); }));
  return out.sort((a, c) => c.days - a.days);
}

export function teamHtml(kards, openLots, photo) {
  if (!T) return '<p>…</p>';
  if (T.err) return `<p>${L('notReady')}</p>`;
  T.called = T.called || {}; T.ticks = T.ticks || {};   // 20 Dec: an answer with a part missing must not break the screen (My day is now also drawn on the way to Today's slips)
  const can = T.can || {}, items = L('items'), rs = L('reasons'), late = lateRows(kards);
  // T1: pieces are said as pieces (SETS = PCS), like the karigar card
  const u = (o) => { const p = {}; Object.keys(o || {}).forEach((x) => { const k = String(x).toUpperCase() === 'SETS' ? 'PCS' : x; p[k] = (p[k] || 0) + o[x]; });
    return Object.keys(p).map((x) => fmtQty(p[x], x)).join(' · '); };
  return `${msg ? `<div class="msg ok" style="color:var(--green)">✓ ${esc(msg)}</div>` : ''}${err ? `<div class="msg">${esc(err)}</div>` : ''}
    <b>${L('late')} · ${late.length}</b>
    ${late.length ? late.slice(0, 40).map((r) => listCard({ title: `${photo(r.d)}<span class="lc-t"><b>${esc(fmtName(r.k))}</b> · ${esc(r.d)}</span>`,
      status: statusChip(`${r.days} ${L('days')}`, 'red'),
      main: T.called[r.ref] ? statusChip(`${L('called')} · ${fmtName(T.called[r.ref])}`, 'green') : can.write ? `<button data-tc="${esc(r.ref)}">${L('call')}</button>` : '',
      sub: dots(esc(stageName(r.stage)), esc(String(r.job).split('/').pop()), u(r.out)) })).join('') : `<p>${L('none')}</p>`}
    <b>${L('check')}</b><div class="card" style="display:grid;gap:6px">${(T.checks || []).map((x) => `<label style="display:flex;gap:10px;align-items:center;min-height:40px">
      <input type="checkbox" data-tk="${esc(x)}" ${T.ticks[x] ? 'checked' : ''} ${can.write ? '' : 'disabled'} style="width:22px;height:22px">${esc(items[x] || x)}</label>`).join('')}</div>
    ${can.write ? `<b>${L('problem')}</b><div class="card" style="display:grid;gap:8px">
      <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${(T.problems || []).map((x) => `<button class="chip ${P && P.item === x ? 'on' : ''}" data-tp="${esc(x)}">${esc(rs[x] || x)}</button>`).join('')}</div>
      ${P && P.item ? `<select data-tl><option value="">${L('lot')}</option>${openLots.map((j) => `<option value="${esc(j.no)}" ${P.ref === j.no ? 'selected' : ''}>${esc(String(j.no).split('/').pop())} · ${esc(j.design)}</option>`).join('')}</select>
        <input data-tn maxlength="300" placeholder="${L('note')}" value="${esc(P.note || '')}"><button class="btn-main big" id="tps">${L('send')}</button>` : ''}</div>` : ''}
    <b>${L('open')} · ${(T.open || []).length}</b>
    ${(T.open || []).length ? T.open.map((x) => listCard({ title: `<span class="lc-t"><b>${esc(rs[x.item] || x.item)}</b>${x.ref ? ' · ' + esc(String(x.ref).split('/').pop()) : ''}</span>`,
      main: can.mgr ? `<button data-ts="${esc(x.id)}">${L('solved')}</button>` : '', sub: dots(fmtDay(x.date), esc(fmtName(x.who)), esc(x.note || '')) })).join('') : `<p>${L('none')}</p>`}
    ${can.mgr ? (T.closed ? `<p style="color:var(--green)"><b>${L('closed')}</b></p>` : `<button class="big" style="width:100%" id="tcd" data-n="${late.length}">${L('close')}</button>`) : ''}`;
}

/** evening check on Today's slips (Manager+): OK, or Wrong + a few words → a correction request to Ankit */
export function slipCheckHtml(doc, job) {
  if (!T || T.err || !(T.can || {}).mgr) return '';
  const st = (T.checked || {})[doc];
  // T1 13:05: "Wrong" goes to the Super Admin as a correction — say so, and the Super Admin gets one tap to Approvals
  if (st) return st === 'OK' ? statusChip(L('ok'), 'green') : `${statusChip(L('wrong'), 'red')} <small class="muted">${L('sentSA')}</small> <button data-hg="qc">${L('openAp')}</button>`;
  if (wrongDoc === doc) return `<div style="display:grid;gap:6px;margin-top:6px"><input data-tw maxlength="300" placeholder="${L('whatWrong')}"><button class="btn-main" data-twd="${esc(doc)}" data-j="${esc(job)}">${L('sendWrong')}</button></div>`;
  return `<span style="display:inline-flex;gap:6px"><button data-tok="${esc(doc)}">${L('ok')}</button><button data-twr="${esc(doc)}">${L('wrong')}</button></span>`;
}

export function bindTeam(root, redraw, lateList) {
  const run = async (p, btn) => { err = ''; try { const r = await save('ruh_prod_team_save', { p }, btn); if (r && r.ok) { msg = L('saved'); await loadTeam(() => {}); } else err = (r && r.msg) || '…'; }
    catch (e) { err = String(e.message || e); } redraw(); };
  root.querySelectorAll('[data-tc]').forEach((b) => b.onclick = () => run({ do: 'called', ref: b.dataset.tc }, b));
  root.querySelectorAll('[data-tk]').forEach((e) => e.onchange = () => run({ do: 'tick', item: e.dataset.tk, on: e.checked }));
  root.querySelectorAll('[data-tp]').forEach((b) => b.onclick = () => { P = { ...(P || {}), item: b.dataset.tp }; msg = ''; redraw(); });
  const tl = root.querySelector('[data-tl]'); if (tl) tl.onchange = () => { P.ref = tl.value; };
  const tn = root.querySelector('[data-tn]'); if (tn) tn.oninput = () => { P.note = tn.value; };
  const ps = root.querySelector('#tps'); if (ps) ps.onclick = async () => { const p = { do: 'problem', item: P.item, ref: P.ref || '', note: P.note || '' }; await run(p, ps); if (!err) { P = null; redraw(); } };
  root.querySelectorAll('[data-ts]').forEach((b) => b.onclick = () => run({ do: 'solve', id: b.dataset.ts }, b));
  const cd = root.querySelector('#tcd'); if (cd) cd.onclick = () => { const late = lateList(); run({ do: 'closeday', summary: `${late.length} late`, late: late.slice(0, 50).map((r) => r.ref) }, cd); };
  root.querySelectorAll('[data-tok]').forEach((b) => b.onclick = () => run({ do: 'slip', ref: b.dataset.tok, ok: true }, b));
  root.querySelectorAll('[data-twr]').forEach((b) => b.onclick = () => { wrongDoc = b.dataset.twr; redraw(); });
  root.querySelectorAll('[data-twd]').forEach((b) => b.onclick = async () => { const w = root.querySelector('[data-tw]'); await run({ do: 'slip', ref: b.dataset.twd, ok: false, note: w ? w.value : '', job: b.dataset.j }, b); if (!err) { wrongDoc = ''; redraw(); } });
}
export const lateOf = lateRows;
