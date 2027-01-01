// BALANCE BKC (Ankit approved 9 Dec 2026; spec: project doc production-balance-bkc-2026-12-09).
// Close a karigar's challan when a few pieces are short: fresh pieces are already in by Stitch Copy; the short pieces are either
// "will come back" (one line on the karigar's open Balance BKC) or rejected. Repair pieces in / out are SKC entries on the line.
// Balance pieces that come back good are paid once. Nothing in the live engine changes: closing saves a normal Receive slip for the
// short pieces with a quality hold "BALANCE" (the live slip code), and the server (ruh_prod_bal_save) keeps the BKC lines; the hold
// rows follow the line, so the lot shows nothing with the karigar and finishes by itself when the balance is over.
import { esc, todayIST } from '../../shared/core.js';
import { pick } from '../../shared/words.js';
import { rpc } from '../../shared/auth.js';
import { save, saveDoor } from '../../shared/save.js';
import { fmtName, fmtNum } from '../../shared/format.js';
import { printPaper } from '../../shared/ui.js';

const W = {
  en: { title: 'Balance BKC', close: 'Close challan', none: 'No balance pieces with any karigar.', due: 'Due', pcs: 'Pcs', good: 'Good back', rej: 'Reject', inHouse: 'in house for repair', withHim: 'with him',
    late: 'days old · his next payment waits', days: 'days', first: 'first BKC', fin: 'Line finished', finished: 'Finished lines', total: 'Total due on this BKC', lines: 'lines', back: 'Back',
    heIn: 'He gave me', iOut: 'I gave back', goodB: 'Good · pay', rejB: 'Reject', howMany: 'How many pieces?', part: 'Part (front, pant…)', skc: 'SKC no.', sc: 'Stitch Copy no.', save: 'Save', cancel: 'Cancel',
    askWait: 'reject waiting for the Super Admin', ok: 'OK reject', no: 'No', asked: 'Sent to the Super Admin.', carry: 'Page full · continue on new BKC', newNo: 'New BKC number', from: 'Brought forward from BKC', to: 'Carried forward to BKC',
    pickK: 'Whose challan?', pickD: 'Which design?', noShort: 'No karigar has stitch pieces pending.', given: 'Given', fresh: 'Fresh', short: 'Short', willBack: 'Will come back', rejected: 'Rejected', match: 'count matches',
    firstBkc: 'Old BKC no. (first challan)', balBkc: 'Balance BKC no.', tapChange: 'Filled by itself. Tap to change.', typeNo: 'Type the Balance BKC number', parts: 'Returned parts (not stitched)', addPart: '+ Add part', pickPart: 'Pick part',
    payNow: 'Pay now', toBal: 'Goes to Balance BKC', notPaid: 'Rejected, not paid', notBack: 'Parts not back yet', returned: 'returned', nb: 'not back', closePay: 'Close challan',
    newAsk: 'Start a new Balance BKC with this number?', yes: 'Yes', saved: 'Saved', err: 'Could not save. Please try again.', half: 'Transfer saved. Open this screen again to finish.', search: 'Search karigar',
    paidOnce: 'Balance pieces are paid once, on the day they come back good.', noPay: 'An SKC never changes payment. It only shows where the piece is.', open: 'Open', needOk: 'needs the Super Admin\'s OK', print: 'Print', retB: 'Returned parts', retd: 'Returned', balDue: 'Balance due', sign1: 'Karigar sign', sign2: 'Ruh sign', tooMany: 'Too many pieces are short. First enter the goods in Stitch Copy. Only the Super Admin can close a challan with this many short.' },
  hi: { title: 'बैलेंस BKC', close: 'चालान बंद करें', none: 'किसी कारीगर के पास बैलेंस पीस नहीं।', due: 'बाकी', pcs: 'पीस', good: 'अच्छे वापस', rej: 'रिजेक्ट', inHouse: 'मरम्मत के लिए घर में', withHim: 'उसके पास',
    late: 'दिन पुराना · अगला पेमेंट रुकेगा', days: 'दिन', first: 'पहला BKC', fin: 'लाइन पूरी', finished: 'पूरी लाइनें', total: 'इस BKC पर कुल बाकी', lines: 'लाइन', back: 'वापस',
    heIn: 'उसने मुझे दिया', iOut: 'मैंने वापस दिया', goodB: 'अच्छा · पेमेंट', rejB: 'रिजेक्ट', howMany: 'कितने पीस?', part: 'पार्ट (फ्रंट, पैंट…)', skc: 'SKC नं.', sc: 'स्टिच कॉपी नं.', save: 'सेव', cancel: 'रद्द',
    askWait: 'रिजेक्ट सुपर एडमिन की मंज़ूरी के लिए', ok: 'रिजेक्ट ठीक', no: 'नहीं', asked: 'सुपर एडमिन को भेज दिया।', carry: 'पेज भर गया · नए BKC पर आगे', newNo: 'नया BKC नंबर', from: 'पिछले BKC से आया', to: 'आगे BKC पर गया',
    pickK: 'किसका चालान?', pickD: 'कौन सा डिज़ाइन?', noShort: 'किसी कारीगर के पास स्टिच पीस बाकी नहीं।', given: 'दिया', fresh: 'फ्रेश', short: 'कम', willBack: 'वापस आएँगे', rejected: 'रिजेक्ट', match: 'गिनती सही',
    firstBkc: 'पुराना BKC नं. (पहला चालान)', balBkc: 'बैलेंस BKC नं.', tapChange: 'अपने आप भरा। बदलने के लिए छुएँ।', typeNo: 'बैलेंस BKC नंबर लिखें', parts: 'लौटे पार्ट (बिना सिले)', addPart: '+ पार्ट जोड़ें', pickPart: 'पार्ट चुनें',
    payNow: 'अभी पेमेंट', toBal: 'बैलेंस BKC में जाएगा', notPaid: 'रिजेक्ट, पेमेंट नहीं', notBack: 'पार्ट जो वापस नहीं आए', returned: 'लौटे', nb: 'वापस नहीं', closePay: 'चालान बंद करें',
    newAsk: 'इस नंबर से नया बैलेंस BKC शुरू करें?', yes: 'हाँ', saved: 'सेव हुआ', err: 'सेव नहीं हुआ। फिर कोशिश करें।', half: 'ट्रांसफ़र सेव हुआ। पूरा करने के लिए यह स्क्रीन फिर खोलें।', search: 'कारीगर खोजें',
    paidOnce: 'बैलेंस पीस का पेमेंट एक बार, जिस दिन अच्छे वापस आएँ।', noPay: 'SKC से पेमेंट नहीं बदलता। यह सिर्फ़ बताता है पीस कहाँ है।', open: 'खुला', needOk: 'सुपर एडमिन की मंज़ूरी चाहिए', print: 'प्रिंट', retB: 'लौटे पार्ट', retd: 'लौटे', balDue: 'बैलेंस बाकी', sign1: 'कारीगर के दस्तख़त', sign2: 'रूह के दस्तख़त', tooMany: 'बहुत पीस कम हैं। पहले माल स्टिच कॉपी में चढ़ाएँ। इतने कम पर चालान सिर्फ़ सुपर एडमिन बंद कर सकते हैं।' },
  bn: { title: 'ব্যালেন্স BKC', close: 'চালান বন্ধ করুন', none: 'কোনো কারিগরের কাছে ব্যালেন্স পিস নেই।', due: 'বাকি', pcs: 'পিস', good: 'ভালো ফেরত', rej: 'বাতিল', inHouse: 'মেরামতের জন্য ঘরে', withHim: 'তার কাছে',
    late: 'দিন পুরনো · পরের পেমেন্ট আটকে থাকবে', days: 'দিন', first: 'প্রথম BKC', fin: 'লাইন শেষ', finished: 'শেষ হওয়া লাইন', total: 'এই BKC-তে মোট বাকি', lines: 'লাইন', back: 'ফিরে যান',
    heIn: 'সে আমাকে দিল', iOut: 'আমি ফেরত দিলাম', goodB: 'ভালো · পেমেন্ট', rejB: 'বাতিল', howMany: 'কত পিস?', part: 'পার্ট (ফ্রন্ট, প্যান্ট…)', skc: 'SKC নং', sc: 'স্টিচ কপি নং', save: 'সেভ', cancel: 'বাতিল করুন',
    askWait: 'বাতিল সুপার অ্যাডমিনের অনুমোদনের অপেক্ষায়', ok: 'বাতিল ঠিক', no: 'না', asked: 'সুপার অ্যাডমিনকে পাঠানো হয়েছে।', carry: 'পাতা ভরে গেছে · নতুন BKC-তে চলবে', newNo: 'নতুন BKC নম্বর', from: 'আগের BKC থেকে এসেছে', to: 'পরের BKC-তে গেছে',
    pickK: 'কার চালান?', pickD: 'কোন ডিজাইন?', noShort: 'কোনো কারিগরের কাছে স্টিচ পিস বাকি নেই।', given: 'দেওয়া', fresh: 'ফ্রেশ', short: 'কম', willBack: 'ফেরত আসবে', rejected: 'বাতিল', match: 'গোনা মিলেছে',
    firstBkc: 'পুরনো BKC নং (প্রথম চালান)', balBkc: 'ব্যালেন্স BKC নং', tapChange: 'নিজে থেকে ভরা। বদলাতে ছুঁন।', typeNo: 'ব্যালেন্স BKC নম্বর লিখুন', parts: 'ফেরত পার্ট (সেলাই হয়নি)', addPart: '+ পার্ট যোগ করুন', pickPart: 'পার্ট বাছুন',
    payNow: 'এখন পেমেন্ট', toBal: 'ব্যালেন্স BKC-তে যাবে', notPaid: 'বাতিল, পেমেন্ট নেই', notBack: 'যে পার্ট ফেরেনি', returned: 'ফেরত', nb: 'ফেরেনি', closePay: 'চালান বন্ধ করুন',
    newAsk: 'এই নম্বরে নতুন ব্যালেন্স BKC শুরু করবেন?', yes: 'হ্যাঁ', saved: 'সেভ হয়েছে', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', half: 'ট্রান্সফার সেভ হয়েছে। শেষ করতে এই স্ক্রিন আবার খুলুন।', search: 'কারিগর খুঁজুন',
    paidOnce: 'ব্যালেন্স পিসের পেমেন্ট একবার, যেদিন ভালো ফেরত আসে।', noPay: 'SKC-তে পেমেন্ট বদলায় না। এটা শুধু দেখায় পিস কোথায়।', open: 'খোলা', needOk: 'সুপার অ্যাডমিনের অনুমোদন লাগবে', print: 'প্রিন্ট', retB: 'ফেরত পার্ট', retd: 'ফেরত', balDue: 'ব্যালেন্স বাকি', sign1: 'কারিগরের সই', sign2: 'রুহের সই', tooMany: 'অনেক পিস কম। আগে মাল স্টিচ কপিতে তুলুন। এত কম থাকলে চালান শুধু সুপার অ্যাডমিন বন্ধ করতে পারেন।' },
};
export const BL = pick(W);
const L = BL;
const lk = (v) => String(v || '').replace(/\s+/g, ' ').trim().toLowerCase();
const n0 = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
// always give D safe arrays: a bad/partial server reply must never crash the production nav (balBadge runs on every draw)
const norm = (d) => { d = (d && typeof d === 'object') ? d : {}; return { ...d, can: !!d.can, sa: !!d.sa, days: d.days != null ? d.days : 10, bkcs: Array.isArray(d.bkcs) ? d.bkcs : [], lines: Array.isArray(d.lines) ? d.lines : [], parts: Array.isArray(d.parts) ? d.parts : [], orphans: n0(d.orphans) }; };

let D = null;                                  // server: { can, sa, days, bkcs, lines, parts, orphans } — always normalised via norm() so the arrays are safe
let B = { v: 'list', k: '', q: '', act: null, carry: null, c: null, msg: '', busy: false, healed: false };
export const balBusy = () => !!(B.act || B.carry || B.c);
/** red dot on the tab: late lines, and for the Super Admin the rejects waiting for his OK */
export const balBadge = () => { const ls = (D && D.lines) || []; return ls.filter((l) => l.late).length + (D && D.sa ? ls.filter((l) => n0(l.ask) > 0).length : 0); };
export async function loadBal(redraw) {
  try {
    D = norm(await rpc('ruh_prod_bal_data'));
    if (n0(D.orphans) > 0 && D.can && !B.healed) { B.healed = true; try { await save('ruh_prod_bal_save', { p: { do: 'heal' } }); D = norm(await rpc('ruh_prod_bal_data')); } catch { /* next open */ } }
  } catch { D = D || norm(null); }
  if (redraw) redraw();
}
let softAt = 0;
/** Karigars tab: the balance numbers, asked at most every 20 s */
export function loadBalSoft(redraw) { if (Date.now() - softAt < 20e3) return; softAt = Date.now(); const was = JSON.stringify(D && D.lines); loadBal().then(() => { if (redraw && JSON.stringify(D && D.lines) !== was) redraw(); }); }
/** on the karigar's card: "Balance due 4 · BKC 431" (red when a line is older than the day limit) */
export function balDueHtml(name) {
  if (!D) return ''; const ls = D.lines.filter((l) => l.due > 0 && lk(l.karigar) === lk(name)); if (!ls.length) return '';
  const nos = [...new Set(ls.map((l) => (D.bkcs.find((b) => b.id === l.bkc) || {}).no).filter(Boolean))], late = ls.some((l) => l.late);
  return `<div class="kg-bal" data-balk="${esc(name)}" style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin:0 0 8px;padding:8px 10px;border-radius:10px;cursor:pointer;background:${late ? 'var(--red-soft)' : 'var(--amber-soft)'};color:${late ? 'var(--red)' : 'var(--amber)'};font-weight:600;font-size:14px"><span>${esc(L('balDue'))} · BKC ${esc(nos.join(', '))}</span><b>${fmtNum(ls.reduce((t, l) => t + n0(l.due), 0))}</b></div>`;
}
/** open the Balance BKC screen on one karigar (from his card) */
export function balOpenFor(name) { B.v = 'k'; B.k = name; B.act = null; B.carry = null; B.c = null; B.msg = ''; }
const partsOfLine = (l) => ((D && D.parts) || []).filter((p) => p.line === l.id);
function printBkc(b) {
  const ls = D.lines.filter((l) => l.bkc === b.id), td = (v, c = '') => `<td${c ? ' class="n"' : ''}>${v}</td>`;
  const rows = ls.map((l) => `<tr>${td(esc(l.design || ''))}${td(esc(l.first || ''))}${td(fmtNum(l.pcs), 1)}${td(fmtNum(l.good), 1)}${td(fmtNum(l.reject), 1)}${td(`<b>${fmtNum(l.due)}</b>`, 1)}${td(n0(l.in) ? fmtNum(l.in) : '', 1)}${td(fmtNum(l.age), 1)}</tr>`).join('');
  const rp = ls.flatMap((l) => partsOfLine(l).map((p) => `${esc(l.design || '')}: ${esc(p.part)} ${fmtNum(p.qty)}`));
  printPaper(`BALANCE BKC ${b.no} · ${fmtName(b.karigar)}`, `<p style="margin:6px 0"><b style="border:2px solid #000;padding:2px 10px;letter-spacing:0.02em">BALANCE</b>${b.from ? ` &nbsp; ${esc(L('from'))} ${esc(b.from)}` : ''}${b.to ? ` &nbsp; ${esc(L('to'))} ${esc(b.to)}` : ''}</p>
    <table class="ptab"><tr><th>Design</th><th>${esc(L('first'))}</th><th class="n">${esc(L('pcs'))}</th><th class="n">${esc(L('good'))}</th><th class="n">${esc(L('rej'))}</th><th class="n">${esc(L('due'))}</th><th class="n">${esc(L('inHouse'))}</th><th class="n">${esc(L('days'))}</th></tr>${rows}
    <tr><td colspan="5"><b>${esc(L('total'))}</b></td><td class="n"><b>${fmtNum(ls.reduce((t, l) => t + n0(l.due), 0))}</b></td><td></td><td></td></tr></table>
    ${rp.length ? `<p><small>${esc(L('retB'))}: ${rp.join(' · ')}</small></p>` : ''}<p><small>${esc(L('paidOnce'))}</small></p>
    <p style="display:flex;justify-content:space-between;margin-top:36px"><span>${esc(L('sign1'))} ____________</span><span>${esc(L('sign2'))} ____________</span></p>`, `Ruh Balance BKC ${b.no} ${b.karigar}`);
}
const msgOf = (r) => (r && (r['msg_' + (document.documentElement.lang || 'en')] || r.msg)) || L('err');

/* ---------- what the live engine says: stitch pieces still with each karigar ---------- */
function shortLots(bundles) {
  const out = {};
  (bundles || []).forEach((b) => {
    if (!b || !b.job || !b.res || /^TEST-/i.test(b.job.no) || /^TEST-/i.test(b.job.design) || !['Open', 'In Progress'].includes(b.res.status)) return;
    const st = b.res.assemble || 'STITCH';
    (b.cols || []).forEach((c) => { const o = b.res.units[st + '|S|' + c.id]; if (!o || o.closed) return;
      Object.keys(o.K).forEach((k) => { const x = o.K[k]; if (!(x.I > 0) || !(x.P > 0)) return;
        const K = out[lk(k)] || (out[lk(k)] = { name: k, lots: {} }), lot = K.lots[b.job.no] || (K.lots[b.job.no] = { job: b.job.no, design: b.job.design, stage: st, b, cols: [] });
        lot.cols.push({ cid: c.id, colour: c.name, lot: n0(c.lot), given: x.I, fresh: Math.max(0, n0(x.G)), short: x.P }); }); });
  });
  return Object.values(out).map((K) => ({ name: K.name, lots: Object.values(K.lots), short: Object.values(K.lots).reduce((t, l) => t + l.cols.reduce((a, c) => a + c.short, 0), 0) })).sort((a, b) => a.name.localeCompare(b.name));
}
/** the BKC number on the karigar's give slips of this lot (the latest one typed) */
function firstBkcOf(d, job, stage, karigar) {
  let best = null;
  ((d && d.moves) || []).forEach((m) => { if (m.job_no !== job || m.stage !== stage || lk(m.karigar_unit) !== lk(karigar) || !/^(issue|i)$/i.test(String(m.type || '')) || !String(m.slip_no || '').trim()) return;
    if (!best || String(m.date || '') >= String(best.date || '')) best = m; });
  return best ? String(best.slip_no).trim() : '';
}
/** parts given to this karigar for the lot (PCS parts only): given, used in the fresh pieces, so "not back" can be worked out */
function partsOf(lot, karigar) {
  const b = lot.b, by = {};
  (b.lines || []).forEach((l) => { const col = lot.cols.find((c) => c.cid === l.cid); if (!col) return;
    const o = b.res.units[lot.stage + '|L|' + l.id], x = o && Object.keys(o.K).map((k) => [k, o.K[k]]).find(([k]) => lk(k) === lk(karigar)); if (!x) return;
    const uom = String(l.uom || 'PCS').toUpperCase(), key = lk(l.part), P = by[key] || (by[key] = { part: l.part, given: 0, used: 0, pcs: true });
    if (uom !== 'PCS' && uom !== 'SETS') { P.pcs = false; return; }
    const per = col.lot > 0 ? Math.max(1, Math.round(n0(l.qty) / col.lot)) : 1;
    P.given += n0(x[1].I); P.used += col.fresh * per; });
  return Object.values(by);
}
const openBkc = (karigar) => (D ? D.bkcs.filter((b) => b.status === 'Open' && lk(b.karigar) === lk(karigar)) : []);

/* ---------- screens ---------- */
const num4 = (l) => `<div class="bl-n4"><div><small>${L('pcs')}</small><b>${fmtNum(l.pcs)}</b></div><div><small class="g">${L('good')}</small><b>${fmtNum(l.good)}</b></div><div><small class="r">${L('rej')}</small><b>${fmtNum(l.reject)}</b></div><div><small class="a">${L('due')}</small><b class="${l.late ? 'r' : 'a'}">${fmtNum(l.due)}</b></div></div>`;
function lineCard(l) {
  const A = B.act && B.act.line === l.id ? B.act : null, done = !(l.due > 0), asks = (l.ev || []).filter((e) => e.k === 'reject_ask' && e.st === 'Waiting');
  const inH = n0(l.in), rps = partsOfLine(l), form = A ? `<div class="bl-form"><b>${esc(L({ in: 'heIn', out: 'iOut', good: 'goodB', reject: 'rejB', parts: 'retB' }[A.do]))}</b>
      <input data-bq inputmode="numeric" placeholder="${esc(L('howMany'))}" value="${esc(A.qty)}">
      ${A.do === 'parts' ? `<input data-bp placeholder="${esc(L('part'))}" value="${esc(A.part)}" maxlength="40">` : A.do === 'in' || A.do === 'out' ? `<input data-bp placeholder="${esc(L('part'))}" value="${esc(A.part)}" maxlength="40"><input data-bs placeholder="${esc(L('skc'))}" value="${esc(A.slip)}" maxlength="20">` : A.do === 'good' ? `<input data-bs placeholder="${esc(L('sc'))}" value="${esc(A.slip)}" maxlength="20">` : ''}
      ${A.do === 'reject' && !D.sa ? `<small>${esc(L('needOk'))}</small>` : ''}${A.do === 'in' || A.do === 'out' ? `<small>${esc(L('noPay'))}</small>` : ''}
      ${B.msg ? `<div class="msg">${esc(B.msg)}</div>` : ''}
      <div class="bl-row"><button data-bcancel>${esc(L('cancel'))}</button><button class="btn-main" data-bsave ${B.busy ? 'disabled' : ''}>${esc(L('save'))}</button></div></div>` : '';
  return `<section class="bl-card${l.late ? ' late' : ''}${done ? ' done' : ''}" data-line="${esc(l.id)}">
    <div class="bl-h"><b>${esc(l.design || '')}</b><span>${done ? `<i class="g">${esc(L('fin'))}</i>` : l.first ? `${esc(L('first'))} ${esc(l.first)}` : ''}</span></div>
    ${num4(l)}
    ${!done && inH > 0 ? `<div class="bl-tag">${fmtNum(inH)} ${esc(L('inHouse'))} · ${fmtNum(l.due - inH)} ${esc(L('withHim'))}</div>` : ''}
    ${rps.length ? `<div class="bl-rp">${esc(L('retd'))}: ${rps.map((p) => `${esc(p.part)} ${fmtNum(p.qty)}`).join(' · ')}</div>` : ''}
    ${l.late ? `<div class="bl-late">${fmtNum(l.age)} ${esc(L('late'))}</div>` : ''}
    ${asks.map((e) => `<div class="bl-ask"><span>${fmtNum(e.q)} ${esc(L('askWait'))}</span>${D.sa ? `<span><button data-askno="${esc(e.id)}">${esc(L('no'))}</button><button class="btn-main" data-askok="${esc(e.id)}">${esc(L('ok'))}</button></span>` : ''}</div>`).join('')}
    ${form || (!done && D.can ? `<div class="bl-acts"><button data-bdo="in">${esc(L('heIn'))}</button><button data-bdo="out"${inH > 0 ? '' : ' disabled'}>${esc(L('iOut'))}</button><button class="g" data-bdo="good">${esc(L('goodB'))}</button><button class="r" data-bdo="reject">${esc(L('rejB'))}</button><button class="w" data-bdo="parts">+ ${esc(L('retB'))}</button></div>` : '')}
  </section>`;
}
function listHtml(ctx) {
  const by = {}; D.lines.forEach((l) => { const b = D.bkcs.find((x) => x.id === l.bkc); if (!b) return; const K = by[lk(b.karigar)] || (by[lk(b.karigar)] = { name: b.karigar, due: 0, lines: 0, late: 0, ask: 0, nos: new Set() });
    if (l.due > 0) { K.due += n0(l.due); K.lines++; K.nos.add(b.no); if (l.late) K.late++; if (n0(l.ask) > 0) K.ask++; } });
  let ks = Object.values(by).filter((k) => k.lines > 0).sort((a, b) => b.late - a.late || b.due - a.due);
  const many = ks.length > 8, q = lk(B.q); if (q) ks = ks.filter((k) => lk(k.name).includes(q));
  return `${D.can ? `<button class="btn-main bl-big" data-bclose>${esc(L('close'))}</button>` : ''}
    ${many ? `<input class="bl-q" data-bq0 type="search" placeholder="${esc(L('search'))}" value="${esc(B.q)}">` : ''}
    ${ks.length ? ks.map((k) => `<button class="bl-k${k.late ? ' late' : ''}" data-bk="${esc(k.name)}"><span><b>${esc(fmtName(k.name))}</b><small>BKC ${esc([...k.nos].join(', '))} · ${k.lines} ${esc(L('lines'))}${k.ask ? ` · ${k.ask} ${esc(L('rejB'))}?` : ''}</small></span><i class="${k.late ? 'r' : 'a'}">${fmtNum(k.due)}</i></button>`).join('')
      : `<p class="bl-none">${esc(L('none'))}</p>`}<p class="bl-hint">${esc(L('paidOnce'))}</p>`;
}
function karHtml() {
  const mine = D.bkcs.filter((b) => lk(b.karigar) === lk(B.k)), open = mine.filter((b) => b.status === 'Open');
  const sec = (b) => { const ls = D.lines.filter((l) => l.bkc === b.id), live = ls.filter((l) => l.due > 0), fin = ls.filter((l) => !(l.due > 0)), C = B.carry && B.carry.bkc === b.id ? B.carry : null;
    return `<div class="bl-bh"><div><small>${esc(fmtName(b.karigar))}</small><b>BKC ${esc(b.no)}</b>${b.from ? `<small>${esc(L('from'))} ${esc(b.from)}</small>` : ''}</div><span class="bl-stamp">BALANCE</span></div>
      ${live.map(lineCard).join('')}
      <div class="bl-tot"><span>${esc(L('total'))}</span><b>${fmtNum(live.reduce((t, l) => t + n0(l.due), 0))}</b></div>
      ${C ? `<div class="bl-form"><b>${esc(L('carry'))}</b><input data-cn placeholder="${esc(L('newNo'))}" value="${esc(C.no)}" maxlength="20" inputmode="numeric">${B.msg ? `<div class="msg">${esc(B.msg)}</div>` : ''}
          <div class="bl-row"><button data-bcancel>${esc(L('cancel'))}</button><button class="btn-main" data-csave ${B.busy ? 'disabled' : ''}>${esc(L('save'))}</button></div></div>`
        : `${D.can && live.length ? `<button class="bl-soft" data-carry="${esc(b.id)}">${esc(L('carry'))}</button>` : ''}<button class="bl-soft" data-print="${esc(b.id)}">${esc(L('print'))}</button>`}
      ${fin.length ? `<details class="bl-fin"><summary>${esc(L('finished'))} · ${fin.length}</summary>${fin.map(lineCard).join('')}</details>` : ''}`; };
  const old = mine.filter((b) => b.status !== 'Open' && D.lines.some((l) => l.bkc === b.id));
  return `<button class="bl-back" data-bback>← ${esc(L('back'))}</button>${open.map(sec).join('<hr class="bl-hr">') || `<p class="bl-none">${esc(L('none'))}</p>`}
    ${old.map((b) => `<details class="bl-fin"><summary>BKC ${esc(b.no)} · ${esc(L('to'))} ${esc(b.to || '')}</summary>${D.lines.filter((l) => l.bkc === b.id).map(lineCard).join('')}</details>`).join('')}`;
}
function closeHtml(ctx) {
  const C = B.c, ks = shortLots(ctx.bundles);
  if (!C.k) { const q = lk(C.q), l = q ? ks.filter((k) => lk(k.name).includes(q)) : ks;
    return `<button class="bl-back" data-bback>← ${esc(L('back'))}</button><h3 class="bl-t">${esc(L('pickK'))}</h3>${ks.length > 8 ? `<input class="bl-q" data-cq type="search" placeholder="${esc(L('search'))}" value="${esc(C.q || '')}">` : ''}
      ${l.map((k) => `<button class="bl-k" data-ck="${esc(k.name)}"><span><b>${esc(fmtName(k.name))}</b><small>${k.lots.length} ${esc(L('lines'))}</small></span><i class="a">${fmtNum(k.short)}</i></button>`).join('') || `<p class="bl-none">${esc(L('noShort'))}</p>`}`; }
  const K = ks.find((k) => lk(k.name) === lk(C.k));
  if (!K) return `<button class="bl-back" data-bback>← ${esc(L('back'))}</button><p class="bl-none">${esc(L('noShort'))}</p>`;
  if (!C.job) return `<button class="bl-back" data-bback>← ${esc(L('back'))}</button><h3 class="bl-t">${esc(fmtName(K.name))} · ${esc(L('pickD'))}</h3>
      ${K.lots.map((l) => `<button class="bl-k" data-cj="${esc(l.job)}"><span><b>${esc(l.design)}</b><small>${esc(l.cols.map((c) => c.colour).join(', '))}</small></span><i class="a">${fmtNum(l.cols.reduce((t, c) => t + c.short, 0))}</i></button>`).join('')}`;
  const lot = K.lots.find((l) => l.job === C.job); if (!lot) return `<button class="bl-back" data-bback>← ${esc(L('back'))}</button><p class="bl-none">${esc(L('noShort'))}</p>`;
  const T = closeTotals(lot), plist = [...new Set((lot.b.lines || []).filter((l) => lot.cols.some((c) => c.cid === l.cid)).map((l) => l.part).filter(Boolean))];
  const ret = {}; (C.parts || []).forEach((p) => { if (p.part) ret[lk(p.part)] = (ret[lk(p.part)] || 0) + n0(p.qty); });
  ((D && D.parts) || []).forEach((p) => { if (p.job === lot.job && lk(p.karigar) === lk(K.name)) ret[lk(p.part)] = (ret[lk(p.part)] || 0) + n0(p.qty); });
  const nb = partsOf(lot, K.name).filter((p) => p.pcs).map((p) => ({ ...p, ret: ret[lk(p.part)] || 0, nb: Math.max(0, p.given - p.used - (ret[lk(p.part)] || 0)) })).filter((p) => p.nb > 0 || p.ret > 0);
  return `<button class="bl-back" data-bback>← ${esc(L('back'))}</button>
    <div class="bl-bh"><div><small>${esc(fmtName(K.name))}</small><b>${esc(lot.design)}</b></div><span class="bl-stamp">${esc(L('close'))}</span></div>
    <div class="bl-n3"><div><small>${L('given')}</small><b>${fmtNum(T.given)}</b></div><div><small class="g">${L('fresh')}</small><b class="g">${fmtNum(T.fresh)}</b></div><div><small class="a">${L('short')}</small><b class="a">${fmtNum(T.short)}</b></div></div>
    ${lot.cols.map((c) => `<div class="bl-col"><span><b>${esc(c.colour)}</b><small>${L('short')} ${fmtNum(c.short)}</small></span>
        <label><small class="a">${esc(L('willBack'))}</small><input data-cb="${esc(c.cid)}" inputmode="numeric" value="${esc(C.back[c.cid] ?? String(c.short))}"></label>
        <label><small class="r">${esc(L('rejected'))}</small><input value="${fmtNum(Math.max(0, c.short - n0(C.back[c.cid] ?? c.short)))}" disabled></label></div>`).join('')}
    <div class="bl-two"><label><small>${esc(L('firstBkc'))}</small><input data-cf value="${esc(C.first)}" maxlength="20" inputmode="numeric"></label>
      <label><small>${esc(L('balBkc'))}</small><input data-cn2 class="bl-bno" value="${esc(C.bno)}" maxlength="20" inputmode="numeric" placeholder="${esc(L('typeNo'))}"><small>${esc(C.auto ? L('tapChange') : '')}</small></label></div>
    <div class="bl-box"><b class="a">${esc(L('parts'))}</b>
      ${(C.parts || []).map((p, i) => `<div class="bl-pr"><select data-pp="${i}"><option value="">${esc(L('pickPart'))}</option>${plist.map((x) => `<option${lk(x) === lk(p.part) ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><input data-pq="${i}" inputmode="numeric" value="${esc(p.qty)}" placeholder="0"><button data-pd="${i}" aria-label="x">✕</button></div>`).join('')}
      <button class="bl-add" data-padd>${esc(L('addPart'))}</button></div>
    <div class="bl-box"><div class="bl-sum"><span>${esc(L('payNow'))}</span><b class="g">${fmtNum(T.fresh)}</b></div><div class="bl-sum"><span>${esc(L('toBal'))} ${esc(C.bno || '')}</span><b class="a">${fmtNum(T.back)}</b></div><div class="bl-sum"><span>${esc(L('notPaid'))}</span><b class="r">${fmtNum(T.rej)}</b></div></div>
    ${nb.length ? `<div class="bl-box"><b>${esc(L('notBack'))}</b>${nb.map((p) => `<div class="bl-sum"><span>${esc(p.part)} · ${esc(L('returned'))} ${fmtNum(p.ret)}</span><b>${fmtNum(p.nb)} ${esc(L('nb'))}</b></div>`).join('')}</div>` : ''}
    ${C.askNew ? `<div class="bl-ask"><span>${esc(L('newAsk'))} <b>${esc(C.bno)}</b></span><span><button data-cno>${esc(L('no'))}</button><button class="btn-main" data-cyes>${esc(L('yes'))}</button></span></div>` : ''}
    ${B.msg ? `<div class="msg">${esc(B.msg)}</div>` : ''}
    <button class="btn-main bl-big" data-csave2 ${B.busy || !(T.short > 0) ? 'disabled' : ''}>${esc(L('closePay'))} · ${esc(L('payNow'))} ${fmtNum(T.fresh)}</button>
    <p class="bl-hint">${esc(L('paidOnce'))}</p>`;
}
function closeTotals(lot) {
  const C = B.c; let given = 0, fresh = 0, short = 0, back = 0;
  lot.cols.forEach((c) => { given += c.given; fresh += c.fresh; short += c.short; back += Math.min(c.short, Math.max(0, Math.floor(n0(C.back[c.cid] ?? c.short)))); });
  return { given, fresh, short, back, rej: short - back };
}
export function balHtml(ctx) {
  if (!D) return '<div class="pr-sk"></div><div class="pr-sk"></div>';
  return `<div class="bl">${B.v === 'close' && B.c ? closeHtml(ctx) : B.v === 'k' ? karHtml() : listHtml(ctx)}</div>`;
}

/* ---------- buttons ---------- */
export function bindBal(root, redraw, ctx) {
  const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => { b.onclick = () => fn(b); });
  const inp = (sel, fn) => root.querySelectorAll(sel).forEach((e) => { e.oninput = () => fn(e); });
  const again = async () => { await loadBal(); if (ctx.reload) { try { await ctx.reload(); } catch { /* shown data stays */ } } };
  on('[data-bback]', () => { B.msg = ''; B.act = null; B.carry = null;
    if (B.v === 'close' && B.c && B.c.job) B.c = { ...B.c, job: '', askNew: false }; else if (B.v === 'close' && B.c && B.c.k) B.c = { k: '', q: '' }; else { B.v = 'list'; B.c = null; } redraw(); });
  on('[data-bk]', (b) => { B.v = 'k'; B.k = b.dataset.bk; B.msg = ''; redraw(); window.scrollTo(0, 0); });
  inp('[data-bq0]', (e) => { B.q = e.value; redraw(); const x = root.querySelector('[data-bq0]'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } });
  on('[data-bclose]', () => { B.v = 'close'; B.c = { k: '', q: '' }; B.msg = ''; redraw(); window.scrollTo(0, 0); });
  // one line: he gave me / I gave back / good / reject
  on('[data-bdo]', (b) => { B.act = { line: b.closest('[data-line]').dataset.line, do: b.dataset.bdo, qty: '', part: '', slip: '' }; B.carry = null; B.msg = ''; redraw(); const q = root.querySelector('[data-bq]'); if (q) q.focus(); });
  inp('[data-bq]', (e) => { if (B.act) B.act.qty = e.value.replace(/[^\d]/g, ''); }); inp('[data-bp]', (e) => { if (B.act) B.act.part = e.value; }); inp('[data-bs]', (e) => { if (B.act) B.act.slip = e.value; });
  on('[data-bcancel]', () => { B.act = null; B.carry = null; B.msg = ''; redraw(); });
  on('[data-bsave]', async () => { const A = B.act; if (!A || B.busy) return; if (!(n0(A.qty) > 0)) { B.msg = L('howMany'); redraw(); return; }
    B.busy = true; B.msg = ''; redraw(); let r = null;
    try { r = await save('ruh_prod_bal_save', { p: A.do === 'parts' ? { do: 'parts', line: A.line, parts: [{ part: A.part, qty: String(A.qty) }] } : { do: A.do, line: A.line, qty: String(A.qty), part: A.part, slip: A.slip } }); } catch { r = null; }
    B.busy = false; if (r && r.ok) { B.act = null; B.msg = ''; await again(); } else B.msg = msgOf(r); redraw(); });
  const ask = async (id, what) => { if (B.busy) return; B.busy = true; redraw(); let r = null; try { r = await save('ruh_prod_bal_save', { p: { do: what, id } }); } catch { r = null; } B.busy = false; if (r && r.ok) await again(); else B.msg = msgOf(r); redraw(); };
  on('[data-askok]', (b) => ask(b.dataset.askok, 'ask_ok')); on('[data-askno]', (b) => ask(b.dataset.askno, 'ask_no'));
  on('[data-print]', (b) => { const x = D.bkcs.find((k) => k.id === b.dataset.print); if (x) printBkc(x); });
  // page full: continue on a new BKC number
  on('[data-carry]', (b) => { B.carry = { bkc: b.dataset.carry, no: '' }; B.act = null; B.msg = ''; redraw(); const x = root.querySelector('[data-cn]'); if (x) x.focus(); });
  inp('[data-cn]', (e) => { if (B.carry) B.carry.no = e.value.trim(); });
  on('[data-csave]', async () => { const C = B.carry; if (!C || B.busy) return; if (!C.no) { B.msg = L('newNo'); redraw(); return; }
    B.busy = true; redraw(); let r = null; try { r = await save('ruh_prod_bal_save', { p: { do: 'carry', bkc: C.bkc, new_no: C.no } }); } catch { r = null; }
    B.busy = false; if (r && r.ok) { B.carry = null; B.msg = ''; await loadBal(); } else B.msg = msgOf(r); redraw(); });
  // close challan
  inp('[data-cq]', (e) => { B.c.q = e.value; redraw(); const x = root.querySelector('[data-cq]'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } });
  on('[data-ck]', (b) => { B.c = { k: b.dataset.ck, job: '' }; redraw(); window.scrollTo(0, 0); });
  on('[data-cj]', (b) => { const K = shortLots(ctx.bundles).find((k) => lk(k.name) === lk(B.c.k)), lot = K && K.lots.find((l) => l.job === b.dataset.cj); if (!lot) return;
    const ob = openBkc(K.name); B.c = { k: K.name, job: lot.job, back: {}, parts: [], first: firstBkcOf(ctx.d, lot.job, lot.stage, K.name), bno: ob.length ? ob[ob.length - 1].no : '', auto: ob.length > 0, askNew: false, newOk: false };
    B.msg = ''; redraw(); window.scrollTo(0, 0); });
  inp('[data-cb]', (e) => { e.value = e.value.replace(/[^\d]/g, ''); B.c.back[e.dataset.cb] = e.value; });
  root.querySelectorAll('[data-cb]').forEach((e) => { e.onchange = () => redraw(); });
  inp('[data-cf]', (e) => { B.c.first = e.value.trim(); });
  inp('[data-cn2]', (e) => { B.c.bno = e.value.trim(); B.c.auto = false; B.c.askNew = false; B.c.newOk = false; });
  root.querySelectorAll('[data-cn2]').forEach((e) => { e.onchange = () => redraw(); });
  on('[data-padd]', () => { B.c.parts.push({ part: '', qty: '' }); redraw(); });
  on('[data-pd]', (b) => { B.c.parts.splice(Number(b.dataset.pd), 1); redraw(); });
  root.querySelectorAll('[data-pp]').forEach((e) => { e.onchange = () => { B.c.parts[Number(e.dataset.pp)].part = e.value; redraw(); }; });
  root.querySelectorAll('[data-pq]').forEach((e) => { e.oninput = () => { e.value = e.value.replace(/[^\d]/g, ''); B.c.parts[Number(e.dataset.pq)].qty = e.value; }; e.onchange = () => redraw(); });
  on('[data-cno]', () => { B.c.askNew = false; redraw(); });
  on('[data-cyes]', () => { B.c.askNew = false; B.c.newOk = true; closeSave(redraw, ctx, again); });
  on('[data-csave2]', () => closeSave(redraw, ctx, again));
}
async function closeSave(redraw, ctx, again) {
  const C = B.c; if (!C || B.busy) return;
  const K = shortLots(ctx.bundles).find((k) => lk(k.name) === lk(C.k)), lot = K && K.lots.find((l) => l.job === C.job); if (!lot) return;
  const T = closeTotals(lot); if (!(T.short > 0)) return;
  if (!C.bno) { B.msg = L('typeNo'); redraw(); return; }
  if (T.short > Math.max(5, T.given * 0.2) && !(D && D.sa)) { B.msg = L('tooMany'); redraw(); return; }   // a challan is closed when nearly all is in, not to park a whole lot
  if (lot.cols.some((c) => n0(C.back[c.cid] ?? c.short) > c.short)) { B.msg = `${L('willBack')} > ${L('short')}`; redraw(); return; }
  B.busy = true; B.msg = ''; redraw();
  const fail = (m) => { B.busy = false; B.msg = m; redraw(); };
  let r = null;
  try { r = await rpc('ruh_prod_bal_save', { p: { do: 'check_bkc', karigar: K.name, bkc_no: C.bno } }); } catch { r = null; }
  if (!r || !r.ok) return fail(msgOf(r));
  if (r.new && !C.newOk) { B.busy = false; C.askNew = true; redraw(); return; }
  // 1. the live slip code: a Receive for the short pieces, all on hold as BALANCE (the lot no longer shows them with the karigar)
  const today = todayIST(), body = { type: 'R', stage: lot.stage, karigar: K.name, date: today, slipDate: today, dueBack: '', slip: C.bno, slipType: 'BKC',
    remark: `BALANCE TRANSFER${C.first ? ' FROM BKC ' + C.first : ''}`, confirm: true,
    designs: [{ design: lot.design, lot: lot.job, rows: lot.cols.filter((c) => c.short > 0).map((c) => ({ colour: c.colour, part: '', qty: String(c.short), hold: { qty: String(c.short), itype: 'Balance', what: 'Balance BKC ' + C.bno, photo: '' } })) }] };
  let s = null; try { s = await saveDoor('production', 'slip', body); } catch { s = null; }
  if (!s || !s.ok) return fail((s && s.msg) || L('err'));
  if (s.test) return fail(L('err'));
  // 2. the Balance BKC line
  let z = null; try { z = await save('ruh_prod_bal_save', { p: { do: 'close', doc: s.doc, bkc_no: C.bno, first_bkc: C.first, rej: T.rej, parts: (C.parts || []).filter((p) => p.part && n0(p.qty) > 0) } }); } catch { z = null; }
  B.busy = false;
  if (!z || !z.ok) { B.healed = false; B.msg = L('half'); B.c = null; B.v = 'list'; await again(); redraw(); return; }
  B.c = null; B.v = 'k'; B.k = K.name; B.msg = ''; await again(); redraw(); window.scrollTo(0, 0);
}

export const BAL_CSS = `
.bl{display:grid;gap:10px;max-width:560px}.bl .g{color:var(--green)}.bl .r{color:var(--red-2)}.bl .a{color:var(--gold-ink)}.bl i{font-style:normal}
.bl-big{min-height:56px;font-size:17px;font-weight:700;border-radius:14px;width:100%}.bl-q,.bl input,.bl select{min-height:48px;border:1px solid var(--edge);border-radius:12px;padding:0 12px;font-size:16px;background:var(--card);width:100%;box-sizing:border-box}
.bl-k{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px 14px;min-height:60px}
.bl-k.late{border:2px solid var(--red-2)}.bl-k span{display:grid;gap:2px;min-width:0}.bl-k small{color:var(--ink-2);font-size:13px}.bl-k i{font-size:20px;font-weight:700}
.bl-none{color:var(--ink-2);text-align:center;padding:18px 0}.bl-hint{color:var(--ink-2);font-size:13px;margin:0}.bl-t{margin:0;font-size:17px}
.bl-back{justify-self:start;min-height:44px;background:none;border:none;color:var(--maroon,var(--maroon));font-weight:700;font-size:15px;padding:0 4px}
.bl-bh{display:flex;justify-content:space-between;align-items:center;gap:10px}.bl-bh div{display:grid;gap:1px}.bl-bh b{font-size:20px}.bl-bh small{color:var(--ink-2);font-size:13px}
.bl-stamp{font-size:12px;font-weight:700;letter-spacing:0.02em;background:var(--gold-tint);color:var(--gold-ink);padding:5px 10px;border-radius:6px;border:2px solid #9A4D08;white-space:nowrap}
.bl-card{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px 14px;display:grid;gap:8px}.bl-card.late{border:2px solid var(--red-2)}.bl-card.done{opacity:.85}
.bl-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.bl-h b{font-size:16px}.bl-h span{font-size:13px;color:var(--ink-2)}
.bl-n4,.bl-n3{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;text-align:center}.bl-n3{grid-template-columns:repeat(3,minmax(0,1fr))}
.bl-n4 div,.bl-n3 div{display:grid}.bl-n4 small,.bl-n3 small{font-size:11px;color:var(--ink-2)}.bl-n4 b,.bl-n3 b{font-size:18px}.bl-n3 div{background:var(--card);border:1px solid var(--edge);border-radius:12px;padding:8px 4px}.bl-n3 b{font-size:22px}
.bl-tag{font-size:13px;color:var(--gold-ink);background:var(--gold-tint);padding:6px 10px;border-radius:8px}.bl-late{font-size:13px;font-weight:600;color:var(--red-2)}
.bl-ask{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:600;color:var(--gold-ink);background:var(--gold-tint);padding:8px 10px;border-radius:8px}.bl-ask span{display:flex;gap:6px;align-items:center}.bl-ask button{min-height:40px;padding:0 12px;border-radius:10px}
.bl-acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bl-acts button{min-height:46px;border-radius:12px;border:1px solid var(--edge);background:var(--card);font-weight:700;font-size:14px}
.bl-acts button.g{background:var(--green-2);border-color:var(--green-2);color:var(--on-brand)}.bl-acts button.r{border:2px solid var(--red-2);color:var(--red-2)}.bl-acts button:disabled{opacity:.45}.bl-acts button.w{grid-column:1/-1;border-style:dashed;color:var(--gold-ink);min-height:42px}.bl-rp{font-size:13px;color:var(--ink-2)}
.bl-form{display:grid;gap:8px;background:var(--ivory);border-radius:12px;padding:10px}.bl-form small{color:var(--ink-2);font-size:12px}.bl-row{display:grid;grid-template-columns:1fr 2fr;gap:8px}.bl-row button{min-height:48px;border-radius:12px}
.bl-tot{display:flex;justify-content:space-between;align-items:baseline;padding:0 2px}.bl-tot span{color:var(--ink-2);font-size:14px}.bl-tot b{font-size:20px}
.bl-soft{min-height:48px;border:2px solid var(--maroon,var(--maroon));border-radius:12px;background:var(--card);color:var(--maroon,var(--maroon));font-weight:700;font-size:15px}
.bl-fin summary{min-height:44px;display:flex;align-items:center;color:var(--ink-2);font-weight:600;cursor:pointer}.bl-fin{display:grid;gap:8px}.bl-fin .bl-card{margin-top:8px}.bl-hr{border:none;border-top:1px solid var(--edge);margin:6px 0}
.bl-col{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:8px;align-items:end;background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:10px 12px}.bl-col span{display:grid}.bl-col small{font-size:12px;color:var(--ink-2)}
.bl-col label,.bl-two label{display:grid;gap:4px}.bl-col input{text-align:center;font-weight:700;font-size:20px;padding:0 4px}.bl-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bl-two small{font-size:12px;color:var(--ink-2)}
.bl-bno{border:2px solid #9A4D08 !important;font-weight:700;text-align:center;font-size:20px !important}
.bl-box{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px 14px;display:grid;gap:8px}.bl-sum{display:flex;justify-content:space-between;align-items:baseline;font-size:14px}.bl-sum b{font-size:17px}
.bl-pr{display:grid;grid-template-columns:1fr 76px 44px;gap:8px}.bl-pr input{text-align:center;font-weight:700}.bl-pr button{border:1px solid var(--edge);border-radius:10px;background:var(--card)}
.bl-add{min-height:44px;border:1px dashed var(--gold-ink);border-radius:10px;background:var(--card);color:var(--gold-ink);font-weight:700}`;
