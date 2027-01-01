// Production — the job card PAGE of one lot, from the PO to the sold goods (Ankit 27 Dec 2026, "Layout A").
// Read only. Every number comes from the same engine and the same slips as the rest of the app; nobody types a job card and nobody picks a route:
// the page builds the flow by itself from the slips, by date. Order of the page:
//   name (design/lot big, full number small) · where it is now · 1 PO and fabric · one box per job with Given / Back / Still out ·
//   Finished · Sold · How the goods moved (by date) · What is stopping this lot · Cost (owner only)
import { pick } from '../../shared/words.js';
import { fmtDay, fmtNum, fmtQty, fmtName, fmtMoney, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { stoppers, yieldOf, posOf, costOf, serialOf, jcDaily, jcFull, fyOf as fyOfDay } from './jobcard.js';

const W = {
  en: { card: 'Job card', oldNo: 'Old number', design: 'Design', lot: 'lot', started: 'started', late: 'days late', lateW: 'late', now: 'Where it is now', withFor: 'With {k} for {s}', due: 'Was due back {d}.', dueOn: 'Due back {d}.',
    nothing: 'Nothing received yet.', also: 'Also: {q} still with {k}.', inHouse: 'In house. To give for {s}.', allBack: 'Every piece is back.', closed: 'Closed', notStarted: 'Nothing given yet.',
    sPo: 'PO', sFin: 'Finished', sSold: 'Sold', po: 'PO and fabric', noPo: 'no PO found', poHas: '{n} PO', poNone: 'No open PO for this design. The app filled this by itself:', used: 'Fabric used', from: 'Came from',
    ord: 'Ordered', rec: 'Received', oldStock: 'no PO (old stock)', fromPo: 'PO', oldNote: 'Old stock: given with no PO. Counted, never stops staff.',
    given: 'Given', back: 'Back', out: 'Still out', fab: 'Fabric', pcsRow: 'pieces', givenOn: 'Given {d}', lastBack: 'last back {d}', dueBack: 'due back {d}', partBack: 'part back', allIn: 'all back', toCheck: 'To check',
    twice: '{p} is entered twice for {s}: in {a} and in {b}.', order: '{p}: {b} on {d2}, but {a} on {d1}. Dates out of order.',
    fin: 'Finished', finOf: 'of {n} pcs', finNone: 'not started', sizesNo: 'Sizes are not planned yet.', szMade: 'made', szSold: 'sold', szOlder: 'Sold from older stock: {n} pcs', sold: 'Sold', soldAfter: 'after finished', soldNote: 'Sold and stock show here after finished pieces come in.',
    soldPcs: 'sold', inStock: 'in stock', moved: 'How the goods moved', movedNote: 'Built from the slips, by date. Nobody picked a route.', gaveTo: 'Given to {k}', backFrom: 'Back from {k}', next: 'next', waitBack: 'Waiting: back from {k}',
    stop: 'What is stopping this lot', stopNone: 'Nothing. Every piece is back.', withK: 'with', days: 'days', hold: 'on hold for quality check', toGive: 'waiting in house to be given for',
    cost: 'Cost', owner: 'owner only', fabCost: 'Fabric', perPc: 'Cost a piece', noRate: 'rate not filled', workNo: 'Karigar rates are not in the app yet.', print: 'Print / PDF', readOnly: 'Read only. Use Give / Receive.' },
  hi: { card: 'जॉब कार्ड', oldNo: 'पुराना नंबर', design: 'डिज़ाइन', lot: 'लॉट', started: 'शुरू', late: 'दिन देर', lateW: 'देर', now: 'अभी कहाँ है', withFor: '{k} के पास — {s}', due: '{d} को वापस आना था।', dueOn: '{d} को वापस आना है।',
    nothing: 'अभी कुछ नहीं आया।', also: 'और: {q} अभी {k} के पास।', inHouse: 'घर में है। {s} के लिए देना है।', allBack: 'सारे पीस वापस आ गए।', closed: 'बंद', notStarted: 'अभी कुछ नहीं दिया।',
    sPo: 'PO', sFin: 'तैयार', sSold: 'बिका', po: 'PO और कपड़ा', noPo: 'PO नहीं मिला', poHas: '{n} PO', poNone: 'इस डिज़ाइन का कोई खुला PO नहीं। ऐप ने खुद भरा:', used: 'लगा कपड़ा', from: 'कहाँ से आया',
    ord: 'ऑर्डर', rec: 'आया', oldStock: 'PO नहीं (पुराना स्टॉक)', fromPo: 'PO', oldNote: 'पुराना स्टॉक: बिना PO दिया। गिना जाता है, स्टाफ नहीं रुकता।',
    given: 'दिया', back: 'वापस', out: 'अभी बाहर', fab: 'कपड़ा', pcsRow: 'पीस', givenOn: '{d} को दिया', lastBack: 'आख़िरी वापसी {d}', dueBack: '{d} तक वापस', partBack: 'कुछ वापस', allIn: 'सब वापस', toCheck: 'जाँचें',
    twice: '{s} में {p} दो बार लिखा है: {a} और {b} में।', order: '{p}: {b} {d2} को, पर {a} {d1} को। तारीखें आगे-पीछे।',
    fin: 'तैयार', finOf: '{n} पीस में से', finNone: 'शुरू नहीं', sizesNo: 'साइज़ अभी तय नहीं।', szMade: 'बने', szSold: 'बिके', szOlder: 'पुराने स्टॉक से बिके: {n} पीस', sold: 'बिका', soldAfter: 'तैयार होने के बाद', soldNote: 'तैयार पीस आने पर यहाँ बिका और स्टॉक दिखेगा।',
    soldPcs: 'बिके', inStock: 'स्टॉक में', moved: 'माल कैसे चला', movedNote: 'पर्चियों से, तारीख के हिसाब से बना। रास्ता किसी ने नहीं चुना।', gaveTo: '{k} को दिया', backFrom: '{k} से वापस', next: 'आगे', waitBack: 'इंतज़ार: {k} से वापसी',
    stop: 'यह लॉट कहाँ रुका है', stopNone: 'कुछ नहीं। सारे पीस वापस आ गए।', withK: '— पास है', days: 'दिन', hold: 'क्वालिटी जाँच के लिए रुके', toGive: 'घर में पड़े हैं, देना है —',
    cost: 'लागत', owner: 'सिर्फ़ मालिक', fabCost: 'कपड़ा', perPc: 'हर पीस की लागत', noRate: 'रेट नहीं भरा', workNo: 'कारीगर के रेट अभी ऐप में नहीं हैं।', print: 'प्रिंट / PDF', readOnly: 'सिर्फ़ देखें। देना / प्राप्त करें से भरें।' },
  bn: { card: 'জব কার্ড', oldNo: 'পুরোনো নম্বর', design: 'ডিজাইন', lot: 'লট', started: 'শুরু', late: 'দিন দেরি', lateW: 'দেরি', now: 'এখন কোথায়', withFor: '{k}-এর কাছে — {s}', due: '{d} তারিখে ফেরার কথা ছিল।', dueOn: '{d} তারিখে ফেরার কথা।',
    nothing: 'এখনও কিছু আসেনি।', also: 'আরও: {q} এখনও {k}-এর কাছে।', inHouse: 'ঘরে আছে। {s}-এর জন্য দিতে হবে।', allBack: 'সব পিস ফিরে এসেছে।', closed: 'বন্ধ', notStarted: 'এখনও কিছু দেওয়া হয়নি।',
    sPo: 'PO', sFin: 'তৈরি', sSold: 'বিক্রি', po: 'PO ও কাপড়', noPo: 'PO পাওয়া যায়নি', poHas: '{n} PO', poNone: 'এই ডিজাইনের কোনো খোলা PO নেই। অ্যাপ নিজে ভরেছে:', used: 'লাগা কাপড়', from: 'কোথা থেকে এল',
    ord: 'অর্ডার', rec: 'এসেছে', oldStock: 'PO নেই (পুরোনো স্টক)', fromPo: 'PO', oldNote: 'পুরোনো স্টক: PO ছাড়া দেওয়া। গোনা হয়, স্টাফ আটকায় না।',
    given: 'দেওয়া', back: 'ফেরত', out: 'এখনও বাইরে', fab: 'কাপড়', pcsRow: 'পিস', givenOn: '{d} দেওয়া', lastBack: 'শেষ ফেরত {d}', dueBack: '{d}-এ ফেরার কথা', partBack: 'কিছু ফেরত', allIn: 'সব ফেরত', toCheck: 'দেখুন',
    twice: '{s}-এ {p} দু’বার লেখা: {a} আর {b}-এ।', order: '{p}: {b} {d2}-এ, কিন্তু {a} {d1}-এ। তারিখ উল্টো।',
    fin: 'তৈরি', finOf: '{n} পিসের মধ্যে', finNone: 'শুরু হয়নি', sizesNo: 'সাইজ এখনও ঠিক হয়নি।', szMade: 'তৈরি', szSold: 'বিক্রি', szOlder: 'পুরনো স্টক থেকে বিক্রি: {n} পিস', sold: 'বিক্রি', soldAfter: 'তৈরি হওয়ার পর', soldNote: 'তৈরি পিস এলে এখানে বিক্রি আর স্টক দেখাবে।',
    soldPcs: 'বিক্রি', inStock: 'স্টকে', moved: 'মাল কীভাবে চলল', movedNote: 'স্লিপ থেকে, তারিখ ধরে বানানো। কেউ রাস্তা বাছেনি।', gaveTo: '{k}-কে দেওয়া', backFrom: '{k}-এর থেকে ফেরত', next: 'পরে', waitBack: 'অপেক্ষা: {k}-এর থেকে ফেরত',
    stop: 'এই লট কোথায় আটকে', stopNone: 'কিছু না। সব পিস ফিরে এসেছে।', withK: '— কাছে', days: 'দিন', hold: 'কোয়ালিটি দেখার জন্য আটকে', toGive: 'ঘরে পড়ে আছে, দিতে হবে —',
    cost: 'খরচ', owner: 'শুধু মালিক', fabCost: 'কাপড়', perPc: 'প্রতি পিসের খরচ', noRate: 'রেট ভরা নেই', workNo: 'কারিগরের রেট এখনও অ্যাপে নেই।', print: 'প্রিন্ট / PDF', readOnly: 'শুধু দেখা। দেওয়া / গ্রহণ দিয়ে লিখুন।' },
};
const L = pick(W);
const T = (k, o = {}) => String(L(k)).replace(/\{(\w+)\}/g, (_, x) => (o[x] == null ? '' : o[x]));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000;
const up = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
const DONE = ['Completed', 'Force Closed', 'Cancelled'];
const live = (m) => m.qty > 0 && m.status !== 'Cancelled';
const q = (n, u) => esc(fmtQty(n, String(u || 'PCS').toLowerCase()));

/** financial year of a day, "26-27" (April to March) */
export const fyOf = fyOfDay;
/** the two names of a job card (pure): daily "4078/2" and full "JC/26-27/53/4078/2" (the serial comes from the server; without it the full name has no serial) */
export function jcNames(b) {
  const s = serialOf(b.job.no);
  return { daily: jcDaily(b.job.no, b.job.design) || String(b.job.design || '').trim() || String(b.job.no), full: jcFull(b.job.no, b.job.design, b.job.date), old: String(b.job.no), serial: s && s.n ? s.n : 0 };
}
const partOf = (b) => { const line = {}, col = {}; b.lines.forEach((l) => { line[l.id] = l; }); b.cols.forEach((c) => { col[c.id] = c; });
  return (m) => { const l = m.lid ? line[m.lid] : null; return { name: l ? l.part : (col[m.cid] || {}).name || '', uom: l ? l.uom || 'PCS' : 'PCS', fabric: l ? l.fabric || l.part : '' }; }; };

/** one box per job (stage), in the order the lot reached them (pure). The numbers are the engine's own (the same as every other screen):
 *  given, good pieces back, still with karigars — so a piece sent back for rework counts as still out.
 *  [{ stage, k: [names], first, last, due, lines: [{ name, uom, given, back, out }], out, back }] */
export function stageBoxes(b) {
  const U = b.res.units || {}, line = {}, col = {}, by = {};
  b.lines.forEach((l) => { line[l.id] = l; }); b.cols.forEach((c) => { col[c.id] = c; });
  (b.res.order || []).forEach((key) => { const u = U[key]; if (!u || !(u.I || u.G || u.pend)) return;
    const x = (by[u.stage] = by[u.stage] || { stage: u.stage, kg: {}, first: '', last: '', due: '', rows: {} });
    const l = u.lid ? line[u.lid] : null, name = l ? l.part : (col[u.cid] || {}).name || '', uom = l ? l.uom || 'PCS' : 'PCS', rk = up(name) + '|' + up(uom);
    const row = (x.rows[rk] = x.rows[rk] || { name, uom, given: 0, back: 0, out: 0, set: !l });   // set = the pieces of a colour (what comes back from a job that takes parts in and gives pieces out)
    row.given = r3(row.given + (u.I || 0)); row.back = r3(row.back + (u.G || 0)); row.out = r3(row.out + (u.pend || 0));
    Object.keys(u.K || {}).forEach((n) => { if ((u.K[n].I || 0) > 0) x.kg[fmtName(n)] = 1; }); });
  b.moves.filter(live).forEach((m) => { const x = by[m.stage]; if (!x) return;
    if (m.type === 'I') { if (!x.first || m.date < x.first) x.first = m.date; if (m.dueBack && m.dueBack > x.due) x.due = m.dueBack; if (m.k) x.kg[fmtName(m.k)] = 1; }
    else if (m.date > x.last) x.last = m.date; });
  return Object.values(by).map((x) => { const lines = Object.values(x.rows).map((r) => ({ ...r, used: !r.set && r.given > 0 && !r.back && !r.out }));   // used = a part that went into the pieces: nothing of it comes back as itself
    return { stage: x.stage, k: Object.keys(x.kg), first: x.first, last: x.last, due: x.due, lines, out: lines.some((r) => r.out > 0), back: lines.some((r) => r.back > 0) }; })
    .sort((a, c) => String(a.first || '9').localeCompare(String(c.first || '9')) || String(a.stage).localeCompare(String(c.stage)));
}
/** the flow by date (pure): [{ date, type: 'I' | 'R', stage, k, lines: [{ name, uom, qty }] }] oldest first, gives before receives on one day */
export function flowRows(b) {
  const P = partOf(b), by = {};
  b.moves.filter(live).forEach((m) => { const key = [m.date, m.type, m.stage, up(m.k)].join('|'), x = (by[key] = by[key] || { date: m.date, type: m.type, stage: m.stage, k: m.k, rows: {} });
    const p = P(m), rk = up(p.name) + '|' + up(p.uom), row = (x.rows[rk] = x.rows[rk] || { name: p.name, uom: p.uom, qty: 0 }); row.qty = r3(row.qty + m.qty); });
  return Object.values(by).map((x) => ({ date: x.date, type: x.type, stage: x.stage, k: x.k, lines: Object.values(x.rows) }))
    .sort((a, c) => String(a.date).localeCompare(String(c.date)) || (a.type === c.type ? 0 : a.type === 'I' ? -1 : 1) || String(a.stage).localeCompare(String(c.stage)));
}
/** things in the slips that look wrong (pure): the same part given in two units at one job; a part given at a later job before the earlier one */
export function oddities(b) {
  const P = partOf(b), out = [], ord = (b.job.stages || []).map((s) => String(s).toLowerCase()), at = (s) => { const i = ord.indexOf(String(s).toLowerCase()); return i < 0 ? 999 : i; };
  const units = {}, first = {};
  b.moves.filter((m) => live(m) && m.type === 'I').forEach((m) => { const p = P(m), n = up(p.name); if (!n) return;
    const uk = m.stage + '|' + up(m.k) + '|' + n; (units[uk] = units[uk] || { stage: m.stage, name: p.name, u: {} }).u[up(p.uom)] = 1;
    const f = (first[n] = first[n] || { name: p.name, st: {} }); if (!f.st[m.stage] || m.date < f.st[m.stage]) f.st[m.stage] = m.date; });
  Object.values(units).forEach((x) => { const u = Object.keys(x.u); if (u.length > 1) out.push({ t: 'twice', stage: x.stage, name: x.name, a: u[0], b: u[1] }); });
  Object.values(first).forEach((f) => { const st = Object.keys(f.st).sort((a, c) => at(a) - at(c));
    for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) if (at(st[i]) < at(st[j]) && f.st[st[j]] < f.st[st[i]]) out.push({ t: 'order', name: f.name, a: st[i], b: st[j], d1: f.st[st[i]], d2: f.st[st[j]] }); });
  return out;
}
/** where each fabric of the lot came from (pure): its PO when the design has one for that item, else what the slip says, else old stock */
export function fabricRows(b) {
  const po = posOf(b), col = {}; b.cols.forEach((c) => { col[c.id] = c; });
  const by = {};
  b.lines.forEach((l) => { const given = r3(b.moves.filter((m) => live(m) && m.type === 'I' && m.lid === l.id).reduce((a, m) => Math.max(a, 0) + m.qty, 0)); if (!(given > 0)) return;
    const first = (l.route || [])[0] || '', g1 = first ? r3(b.moves.filter((m) => live(m) && m.type === 'I' && m.lid === l.id && m.stage === first).reduce((a, m) => a + m.qty, 0)) : given;
    const name = l.fabric || l.part, k = up(name) + '|' + up(l.uom), hit = po.filter((p) => up(p.item) === up(name));
    const x = (by[k] = by[k] || { name, uom: l.uom, qty: 0, from: '', po: [] }); x.qty = r3(x.qty + (g1 > 0 ? g1 : given));
    if (l.from && !x.from) x.from = l.from; hit.forEach((p) => { if (!x.po.includes(p.po)) x.po.push(p.po); }); });
  return Object.values(by).map((x) => ({ ...x, src: x.po.length ? 'po' : x.from ? 'from' : 'old' }));
}
/** one plain answer to "where is this lot now" (pure) */
export function whereNow(b, today) {
  if (DONE.includes(b.res.status)) return { t: 'closed' };
  const st = stoppers(b, today), boxes = stageBoxes(b), ks = st.filter((x) => x.t === 'k');
  if (!boxes.length) return { t: 'none' };
  if (!ks.length) { const g = st.find((x) => x.t === 'give'); return g ? { t: 'house', stage: g.stage } : { t: 'back' }; }
  const ord = (b.job.stages || []).map((s) => String(s).toLowerCase()), at = (s) => { const i = ord.indexOf(String(s).toLowerCase()); return i < 0 ? -1 : i; };
  const main = ks.slice().sort((a, c) => at(c.stage) - at(a.stage) || (c.days || 0) - (a.days || 0))[0];   // the furthest job the lot has reached
  const box = boxes.find((x) => x.stage === main.stage) || {};
  const rest = ks.filter((x) => x !== main && !(x.stage === main.stage && up(x.who) === up(main.who)));
  return { t: 'k', who: main.who, stage: main.stage, due: box.due || '', overdue: !!(box.due && box.due < today), lateDays: box.due && box.due < today ? Math.round((Date.parse(today) - Date.parse(box.due)) / 864e5) : 0,
    nothing: !box.back, also: rest[0] ? { q: rest[0].q, uom: rest[0].uom, who: rest[0].who } : null };
}

const chip = (t, tone) => `<span class="jp-chip ${tone || ''}">${esc(t)}</span>`;
const lineTable = (head, lines) => `<div class="jp-g"><small>${esc(head)}</small><small class="n">${L('given')}</small><small class="n">${L('back')}</small><small class="n">${L('out')}</small>
  ${lines.map((r) => `<span>${esc(fmtName(r.name))}${r.set ? ` · <b>${L('pcsRow')}</b>` : ''}</span><span class="n">${fmtNum(r.given)}${r.used ? ` <small>${esc(unitText(r.uom))}</small>` : ''}</span><span class="n">${r.used ? '–' : fmtNum(r.back)}</span><span class="n${r.out > 0 ? ' o' : ''}">${r.used ? '–' : `${fmtNum(r.out)} <small>${esc(unitText(r.uom))}</small>`}</span>`).join('')}</div>`;
const stopLine = (x) => (x.t === 'k' ? `<b>${q(x.q, x.uom)}</b> ${L('withK')} <b>${esc(fmtName(x.who))}</b> · ${esc(stageName(x.stage))} · ${x.days} ${L('days')}${x.late ? ` · <b>${L('lateW')}</b>` : ''}`
  : x.t === 'hold' ? `<b>${q(x.q, x.uom)}</b> ${L('hold')}` : `<b>${q(x.q, x.uom)}</b> ${L('toGive')} <b>${esc(stageName(x.stage))}</b>`);

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];
const szKey = (x) => String(x || '').trim().toUpperCase();
const szSort = (a, c) => { const i = SIZE_ORDER.indexOf(a), j = SIZE_ORDER.indexOf(c); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(c); };
/** "2XL:23, XL:30" (the size split typed on a receive slip) → { '2XL': 23, XL: 30 } */
export function parseSizes(t) { const o = {}; String(t || '').split(/[,;]+/).forEach((x) => { const m = x.match(/^\s*([^:=]+?)\s*[:=]\s*([\d.]+)\s*$/); if (m && Number(m[2]) > 0) o[szKey(m[1])] = (o[szKey(m[1])] || 0) + Number(m[2]); }); return o; }
/** Finished pieces of ONE lot by colour and size (28 Dec 2026): the size split of every receive slip of finished pieces. Nobody types anything new.
 *  → [{ colour, size, qty }] */
export function finishedSizes(b) {
  const col = {}, out = {}; (b.cols || []).forEach((c) => { col[c.id] = c.name; });
  (b.moves || []).filter((m) => m.type === 'R' && m.status !== 'Cancelled' && !m.lid && m.sizes).forEach((m) => { const sz = parseSizes(m.sizes), c = String(col[m.cid] || '').toUpperCase();
    Object.keys(sz).forEach((k) => { const key = c + '|' + k; (out[key] = out[key] || { colour: c, size: k, qty: 0 }).qty += sz[k]; }); });
  return Object.values(out).sort((a, c) => a.colour.localeCompare(c.colour) || szSort(a.size, c.size));
}
/** the size table: one line per colour, a chip per size. sold = [{ colour, size, made, sold, left }] from the oldest-lot-first sum, when known */
export function sizesHtml(rows, sold) {
  if (!rows.length) return '';
  const by = {}, sm = {}; rows.forEach((r) => { (by[r.colour] = by[r.colour] || []).push(r); }); (sold || []).forEach((x) => { sm[String(x.colour).toUpperCase() + '|' + szKey(x.size)] = x; });
  return `<div class="jp-sz">${Object.keys(by).map((c) => `<div><b>${esc(fmtName(c))}</b>${by[c].map((r) => { const x = sm[r.colour + '|' + r.size];
    return `<span><i>${esc(r.size)}</i> ${fmtNum(r.qty)}${x ? ` <small>${L('szSold')} ${fmtNum(x.sold)}</small>` : ''}</span>`; }).join('')}</div>`).join('')}</div>`;
}
/** the whole page. o = { today, sold: { sold, stock } | undefined (filled when lot-wise sales are known), print: true = no buttons } */
export function jcPageHtml(b, o = {}) {
  const today = o.today, nm = jcNames(b), w = whereNow(b, today), boxes = stageBoxes(b), flow = flowRows(b), odd = oddities(b), fab = fabricRows(b), po = posOf(b), y = yieldOf(b), st = stoppers(b, today), cost = costOf(b);
  const shut = DONE.includes(b.res.status), lot = y.lot, cols = b.cols.map((c) => `${esc(fmtName(c.name))} ${fmtNum(c.lot)}`).join(' · ');
  const head = `<div class="jp-c jp-h"><div class="jp-r"><b class="jp-no">${esc(nm.daily)}</b>${w.t === 'k' && w.lateDays ? chip(`${w.lateDays} ${L('late')}`, 'red') : shut ? chip(L('closed'), '') : ''}</div>
    <div>${L('design')} <b>${esc(b.job.design)}</b> · ${L('lot')} <b>${q(lot, 'PCS')}</b></div><div class="jp-m">${cols}${b.job.date ? ` · ${L('started')} ${esc(fmtDay(b.job.date))}` : ''}</div>
    ${o.lotNote || ''}<div class="jp-m">${L('card')} <b>${esc(nm.full)}</b></div>${nm.old !== nm.full ? `<small class="jp-m2">${L('oldNo')} ${esc(nm.old)}</small>` : ''}${o.strip || ''}</div>`;
  const now = `<div class="jp-now"><small>${L('now')}</small>${w.t === 'k' ? `<b>${esc(T('withFor', { k: fmtName(w.who), s: stageName(w.stage) }))}</b>
      <span>${w.due ? esc(T(w.overdue ? 'due' : 'dueOn', { d: fmtDay(w.due) })) + ' ' : ''}${w.nothing ? L('nothing') : ''}</span>${w.also ? `<span class="jp-also">${esc(T('also', { q: fmtQty(w.also.q, String(w.also.uom).toLowerCase()), k: fmtName(w.also.who) }))}</span>` : ''}`
    : `<b>${esc(w.t === 'house' ? T('inHouse', { s: stageName(w.stage) }) : w.t === 'back' ? L('allBack') : w.t === 'closed' ? L('closed') : L('notStarted'))}</b>`}</div>`;
  const tone = (x) => (!x.out ? 'green' : x.due && x.due < today ? 'red' : 'amber');
  const steps = `<div class="jp-steps">${[{ n: L('sPo'), c: po.length ? 'green' : 'grey' }].concat(boxes.map((x) => ({ n: stageName(x.stage), c: tone(x), on: 1 })))
    .concat([{ n: L('sFin'), c: y.fresh > 0 ? (y.fresh >= lot && lot ? 'green' : 'amber') : 'grey' }, { n: L('sSold'), c: o.sold && o.sold.sold > 0 ? 'green' : 'grey' }])
    .map((s) => `<span><i class="${s.c}"></i><small${s.on ? ' class="on"' : ''}>${esc(s.n)}</small></span>`).join('')}</div>`;
  const srcText = (f) => (f.src === 'po' ? `${L('fromPo')} ${esc(f.po.join(', '))}` : f.src === 'from' ? esc(fmtName(f.from)) : `<span class="o">${L('oldStock')}</span>`);
  const poBox = `<div class="jp-c"><div class="jp-r"><b class="jp-t">1 · ${L('po')}</b>${po.length ? chip(T('poHas', { n: fmtNum(new Set(po.map((p) => p.po)).size) }), 'green') : chip(L('noPo'), 'amber')}</div>
    ${po.length ? `<div class="jp-po">${po.map((p) => `<div><span><b>${esc(p.po)}</b> · ${esc(fmtName(p.item))}${p.colour ? ' · ' + esc(fmtName(p.colour)) : ''}${p.sup ? `<br><small>${esc(fmtName(p.sup))}${p.date ? ' · ' + esc(fmtDay(p.date)) : ''}</small>` : ''}</span>
      <span class="n">${L('ord')} ${q(p.ord, p.uom)}<br><span class="${Number(p.rec) >= Number(p.ord) ? 'g' : 'a'}">${L('rec')} ${q(p.rec, p.uom)}</span>${p.rate != null ? `<br><small>${esc(fmtMoney(p.rate, { paise: true }))}</small>` : ''}</span></div>`).join('')}</div>` : `<div class="jp-m">${L('poNone')}</div>`}
    ${fab.length ? `<div class="jp-g2"><small>${L('used')}</small><small class="n">${L('from')}</small>${fab.map((f) => `<span>${esc(fmtName(f.name))} · ${q(f.qty, f.uom)}</span><span class="n">${srcText(f)}</span>`).join('')}</div>` : ''}
    ${fab.some((f) => f.src === 'old') ? `<small class="jp-m2">${L('oldNote')}</small>` : ''}</div>`;
  const oddFor = (x) => odd.filter((d) => (d.t === 'twice' && d.stage === x.stage) || (d.t === 'order' && d.b === x.stage));
  const oddText = (d) => (d.t === 'twice' ? T('twice', { p: fmtName(d.name), s: stageName(d.stage), a: unitText(d.a), b: unitText(d.b) }) : T('order', { p: fmtName(d.name), a: stageName(d.a), b: stageName(d.b), d1: fmtDay(d.d1), d2: fmtDay(d.d2) }));
  const stBoxes = boxes.map((x, i) => { const t = tone(x);
    return `<div class="jp-c${t === 'red' ? ' jp-red' : ''}"><div class="jp-r"><b class="jp-t">${i + 2} · ${esc(stageName(x.stage))}${x.k.length ? ' · ' + esc(x.k.join(', ')) : ''}</b>${chip(t === 'green' ? L('allIn') : t === 'red' ? L('lateW') : x.back ? L('partBack') : L('out'), t)}</div>
      <small class="jp-m2">${[x.first ? T('givenOn', { d: fmtDay(x.first) }) : '', x.last ? T('lastBack', { d: fmtDay(x.last) }) : '', x.out && x.due ? T('dueBack', { d: fmtDay(x.due) }) : ''].filter(Boolean).map(esc).join(' · ')}</small>
      ${lineTable(L('fab'), x.lines)}${oddFor(x).map((d) => `<div class="jp-odd"><b>${L('toCheck')}:</b> ${esc(oddText(d))}</div>`).join('')}</div>`; }).join('');
  const n0 = boxes.length + 2;
  const sz = finishedSizes(b);
  const fin = `<div class="jp-c"><div class="jp-r"><b class="jp-t">${n0} · ${L('fin')}</b>${y.fresh > 0 ? '' : chip(L('finNone'), '')}</div><div class="jp-big">${fmtNum(y.fresh)} <small>${esc(T('finOf', { n: fmtNum(lot) }))}</small></div>${o.sizes ? o.sizes : sz.length ? sizesHtml(sz, o.sold && o.sold.by) : `<small class="jp-m2">${L('sizesNo')}</small>`}</div>`;
  const sold = `<div class="jp-c"><div class="jp-r"><b class="jp-t">${n0 + 1} · ${L('sold')}</b>${o.sold ? '' : chip(L('soldAfter'), '')}</div>${o.sold ? `<div class="jp-big">${fmtNum(o.sold.sold)} <small>${L('soldPcs')} · ${fmtNum(o.sold.stock)} ${L('inStock')}</small></div>${o.sold.older > 0 ? `<small class="jp-m2">${esc(T('szOlder', { n: fmtNum(o.sold.older) }))}</small>` : ''}` : `<small class="jp-m2">${L('soldNote')}</small>`}</div>`;
  const dot = (f) => (f.type === 'R' ? 'green' : 'amber');
  const wait = w.t === 'k' ? `<div class="jp-f"><b>${L('next')}</b><i class="grey"></i><span><b>${esc(T('waitBack', { k: fmtName(w.who) }))} · ${esc(stageName(w.stage))}</b></span></div>` : '';
  const moved = flow.length ? `<div class="jp-c"><b class="jp-t">${L('moved')}</b><small class="jp-m2">${L('movedNote')}</small>
    ${flow.map((f) => `<div class="jp-f"><b>${esc(fmtDay(f.date))}</b><i class="${dot(f)}"></i><span><b>${esc(T(f.type === 'R' ? 'backFrom' : 'gaveTo', { k: fmtName(f.k) }))} · ${esc(stageName(f.stage))}</b><br><small>${f.lines.map((r) => `${esc(fmtName(r.name))} ${q(r.qty, r.uom)}`).join(', ')}</small></span></div>`).join('')}${wait}
    ${odd.filter((d) => d.t === 'order').map((d) => `<div class="jp-odd"><b>${L('toCheck')}:</b> ${esc(oddText(d))}</div>`).join('')}</div>` : '';
  const stop = shut ? '' : `<div class="jp-c jp-stop"><b class="jp-t">${L('stop')}</b>${st.length ? st.slice(0, 6).map((x, i) => `<div>${i + 1}. ${stopLine(x)}</div>`).join('') : `<div>${L('stopNone')}</div>`}</div>`;
  const costBox = cost ? `<div class="jp-c jp-own"><div class="jp-r"><b class="jp-t">${L('cost')}</b><small class="jp-m2">${L('owner')}</small></div>
    <div class="jp-g2"><span>${L('fabCost')}</span><span class="n">${cost.fab > 0 ? esc(fmtMoney(cost.fab)) : `<small>${L('noRate')}</small>`}</span><span><b>${L('perPc')}</b></span><span class="n"><b>${cost.per > 0 ? esc(fmtMoney(cost.per, { paise: true })) : '–'}</b></span></div>
    ${cost.work ? '' : `<small class="jp-m2">${L('workNo')}</small>`}</div>` : '';
  return `<div class="jp jcard" data-jc="${esc(b.job.no)}">${head}${now}${steps}${poBox}${stBoxes}${fin}${sold}${moved}${o.flags || ''}${stop}${costBox}
    ${o.print ? '' : `<small class="jp-m2">${L('readOnly')}</small><button class="big noprint" data-jp="${esc(b.job.no)}">${L('print')}</button>`}</div>`;
}

export const JP_CSS = `.jp-sz{display:grid;gap:6px;margin-top:6px}.jp-sz>div{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}.jp-sz span{border:1px solid var(--line,var(--sand));border-radius:8px;padding:2px 8px}.jp-sz i{font-style:normal;color:var(--muted,var(--mute))}.jp-sz small{color:var(--muted,var(--mute))}
.jp{display:grid;gap:10px;border-top:1px solid var(--sand);padding-top:10px}.jp .n{text-align:right}.jp small{color:var(--muted,var(--ink-2))}
.jp-c{display:grid;gap:6px;background:var(--card,var(--card));border:1px solid var(--sand,var(--edge));border-radius:14px;padding:12px 14px}.jp-c.jp-red{border:2px solid var(--red,var(--red-2))}.jp-c.jp-own{border-style:dashed}
.jp-r{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.jp-no{font-size:28px;color:var(--maroon,var(--maroon-deep))}.jp-t{font-size:16px}.jp-m{font-size:14px;color:var(--ink2,var(--ink-2))}.jp-m2{font-size:12.5px}
.jp-chip{font-size:12.5px;font-weight:600;padding:4px 9px;border-radius:999px;background:var(--red-soft);color:var(--ink-2);white-space:nowrap}.jp-chip.red{background:var(--gold-soft);color:var(--red-2)}.jp-chip.amber{background:var(--gold-tint);color:var(--gold-ink)}.jp-chip.green{background:var(--green-soft);color:var(--green)}
.jp-now{display:grid;gap:4px;background:var(--maroon,var(--maroon-deep));color:var(--on-brand);border-radius:14px;padding:12px 14px}.jp-now small{color:var(--edge)}.jp-now b{font-size:18px}.jp-now span{font-size:14.5px}.jp-now .jp-also{color:var(--edge)}
.jp-steps{display:flex;gap:4px}.jp-steps span{flex:1;display:grid;gap:5px;justify-items:center;min-width:0}.jp-steps i{width:100%;height:6px;border-radius:3px;background:var(--edge)}.jp-steps i.green{background:var(--green)}.jp-steps i.amber{background:var(--amber)}.jp-steps i.red{background:var(--red-2)}.jp-steps i.grey{background:var(--faint)}
.jp-steps small{font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.jp-steps small.on{font-weight:600;color:inherit}
.jp-g{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,1fr));gap:6px 6px;align-items:baseline;font-size:14.5px}.jp-g .o{font-weight:600;color:var(--red,var(--red-2))}
.jp-g2{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:6px 10px;align-items:baseline;font-size:14.5px}.jp-g2 .o{color:var(--red,var(--red-2))}
.jp-po{display:grid;gap:8px}.jp-po>div{display:flex;justify-content:space-between;gap:10px;font-size:14.5px}.jp-po .g{color:var(--green,var(--green))}.jp-po .a{color:var(--amber,var(--amber))}
.jp-big{font-size:26px;font-weight:600}.jp-big small{font-size:14px;font-weight:400}.jp-odd{font-size:13.5px;background:var(--tint);border-radius:10px;padding:7px 10px}
.jp-f{display:grid;grid-template-columns:58px 12px minmax(0,1fr);gap:10px;align-items:start;font-size:14.5px;padding:4px 0}.jp-f i{width:11px;height:11px;border-radius:50%;margin-top:5px;background:var(--faint)}.jp-f i.green{background:var(--green)}.jp-f i.amber{background:var(--amber)}
.jp-stop{background:var(--tint);border-color:var(--edge)}@media print{.jp-c,.jp-now{break-inside:avoid}.jp-now{background:var(--card);color:#000;border:1px solid #000}.jp-now small,.jp-now .jp-also{color:#000}}`;
