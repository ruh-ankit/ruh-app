// Purchase Order — the smart layer (Ankit 18 Dec: "smart, intelligent, classy"; mocks https://claude.ai/artifact/KbvKzER5puh1NjgVgesfZq).
// READ-ONLY: works on the data the app already loads (ruh_po_data). It never saves anything itself — every fix opens the
// existing Edit PO / Receive screens, so rates, receipts and GRN balances keep their one tested path.
// smart() decides (pure, tested); readyHtml() / briefHtml() draw; waLink() builds a supplier WhatsApp message staff send by hand.
import { enrich, isOverdue } from './allpos.js';
import { fmtNum, fmtQty, fmtName, fmtMoney, fmtDate } from '../../shared/format.js';
import { promTag, pw as promW, promEvent } from './promise.js';
import { menu } from '../../shared/clean.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const canon = (t) => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase();
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const okDate = (s) => /^\d{4}-\d{2}-\d{2}/.test(String(s || ''));
export const addDays = (d, n) => (okDate(d) ? new Date(Date.parse(String(d).slice(0, 10)) + Math.round(n) * 864e5).toISOString().slice(0, 10) : '');
const RECV = /^(Full|Partial|Received)/;
/** grade rule (proposal 18 Dec, Ankit may change): A ≥ 80% on time, B 50–79%, C < 50%; fewer than 3 known lines = new */
export const gradeOf = (pct, n) => (n < 3 || pct == null ? '' : pct >= 80 ? 'A' : pct >= 50 ? 'B' : 'C');

/** one supplier's record from the lines + receipts in the app */
export function supStats(d, x) {
  const firstIn = {};
  (d.receipts || []).forEach((r) => { if (!RECV.test(r.type || '') || !(Number(r.qty) > 0) || !okDate(r.date)) return;
    const k = r.line, dt = String(r.date).slice(0, 10); if (!firstIn[k] || dt < firstIn[k]) firstIn[k] = dt; });
  const S = {};
  (d.lines || []).forEach((l) => {
    if (!l.sup || l.sup === '—') return;
    const s = (S[l.sup] = S[l.sup] || { sup: l.sup, got: 0, dsum: 0, timed: 0, onTime: 0, open: 0, late: 0, rates: {} });
    if (l.pend > 0 || (l.hold || 0) > 0) s.open++;
    const fi = firstIn[l.id];
    if (fi && okDate(l.date) && fi >= String(l.date).slice(0, 10)) {
      s.got++; s.dsum += days(l.date, fi);
      if (okDate(l.exp) && l.exp >= l.date) { s.timed++; if (fi <= l.exp) s.onTime++; }
    }
  });
  // the server's record (ruh_po_smart) covers closed POs too — it replaces the open-PO-only figures
  ((x && x.sups) || []).forEach((r) => { if (!r.sup) return; const s = (S[r.sup] = S[r.sup] || { sup: r.sup, got: 0, dsum: 0, timed: 0, onTime: 0, open: 0, late: 0, rates: {} });
    s.got = Number(r.got) || 0; s.dsum = Number(r.dsum) || 0; s.timed = Number(r.timed) || 0; s.onTime = Number(r.onTime) || 0; });
  Object.values(S).forEach((s) => { s.avg = s.got >= 2 ? Math.round(s.dsum / s.got) : null; s.pct = s.timed ? Math.round((s.onTime / s.timed) * 100) : null; s.grade = gradeOf(s.pct, s.timed); });
  return S;
}
/** the last rate typed for an item from a supplier (and from any supplier, for the rate check) */
export function lastRates(d, x) {
  const by = {}, any = {};
  ((d.lines || []).concat(((x && x.rates) || []).map((r) => ({ sup: r.sup, item: r.item, uom: r.uom, rate: r.rate, date: r.date, po: r.po })))).forEach((l) => { const r = Number(l.rate); if (!(r > 0) || !l.item) return;
    const k = canon(l.sup) + '|' + canon(l.item), dt = String(l.date || '');
    if (!by[k] || dt > by[k].date) by[k] = { rate: r, date: dt, po: l.po, uom: l.uom };
    const ik = canon(l.item); any[ik] = any[ik] || {};
    if (!any[ik][l.sup] || dt > any[ik][l.sup].date) any[ik][l.sup] = { rate: r, date: dt, uom: l.uom };
  });
  return { by, any, of: (sup, item) => by[canon(sup) + '|' + canon(item)] || null };
}
/** same item: the cheapest other supplier's last rate when it is lower (rate check; same unit only) */
export function cheaper(lr, sup, item, rate, uom) {
  const m = lr.any[canon(item)] || {}; let best = null;
  Object.keys(m).forEach((s) => { const x = m[s]; if (canon(s) === canon(sup) || canon(x.uom) !== canon(uom)) return; if (!best || x.rate < best.rate) best = { sup: s, ...x }; });
  return best && Number(rate) > 0 && best.rate < Number(rate) ? best : null;
}

/** everything the "Ready for you" list, the Home brief and the PO cards need. today = 'YYYY-MM-DD' (IST) */
export function smart(d, today, x) {
  const all = enrich(d).filter((l) => !l.arc), stats = supStats(d, x), lr = lastRates(d, x), byPo = {};
  all.forEach((l) => { (byPo[l.po] = byPo[l.po] || []).push(l); });
  const open = all.filter((l) => l.pend > 0 || (l.hold || 0) > 0);
  const badDate = (l) => okDate(l.exp) && okDate(l.date) && l.exp < l.date;
  // 1 · wrong due date (due before the PO date) — they look late but are typing slips
  const bad = all.filter((l) => l.pend > 0 && badDate(l));
  // 2 · really late, per supplier (chase list), oldest first inside
  // D11 (Ankit 30 Dec 2026): ONE "Late lines" count everywhere = every pending line past its expected date (lateAll, the Home tile's rule).
  // A line whose expected date is before its PO date is counted in it and also kept apart as a wrong-date check (lateBad); only the rest is chased (late).
  const lateAll = all.filter((l) => isOverdue(l, today)), lateBad = lateAll.filter(badDate);
  const late = lateAll.filter((l) => !badDate(l)), chase = {};
  late.forEach((l) => { const c = (chase[l.sup] = chase[l.sup] || { sup: l.sup, lines: [], oldest: 0 }); c.lines.push({ ...l, lateBy: days(l.exp, today) }); c.oldest = Math.max(c.oldest, days(l.exp, today)); });
  const chaseList = Object.values(chase).filter((c) => c.sup && c.sup !== '—').map((c) => ({ ...c, lines: c.lines.sort((a, b) => b.lateBy - a.lateBy) })).sort((a, b) => b.lines.length - a.lines.length || b.oldest - a.oldest);
  // 3 · likely late: nothing in yet, and this supplier usually needs more days than the PO gave
  const likely = open.filter((l) => l.pend > 0 && !(l.rec > 0) && okDate(l.exp) && l.exp >= today && !badDate(l)
    && stats[l.sup] && stats[l.sup].avg != null && addDays(l.date, stats[l.sup].avg) > l.exp).map((l) => ({ ...l, likelyOn: addDays(l.date, stats[l.sup].avg) }));
  // 4 · missing rates — with the last rate of the same item from the same supplier when there is one
  const noRate = open.filter((l) => !(Number(l.rate) > 0)).map((l) => ({ ...l, sug: lr.of(l.sup, l.item) }));
  // 5 · no due date
  const noExp = open.filter((l) => l.pend > 0 && !okDate(l.exp));
  // 6 · came but not entered? nothing received yet and older than the supplier's usual days (30 when unknown)
  const check = open.filter((l) => l.pend > 0 && !(l.rec > 0) && !((l.hold || 0) > 0) && okDate(l.date)
    && days(l.date, today) > Math.max(30, (stats[l.sup] && stats[l.sup].avg) || 0));
  // one next step per PO (the first that applies)
  const next = {}, likelyIds = new Set(likely.map((x) => x.id));
  Object.keys(byPo).forEach((po) => { const ls = byPo[po];
    next[po] = ls.some((l) => l.pend > 0 && badDate(l)) ? 'date' : ls.some((l) => (l.hold || 0) > 0) ? 'review'
      : ls.some((l) => isOverdue(l, today)) ? 'chase' : d.rates !== false && ls.some((l) => (l.pend > 0 || (l.hold || 0) > 0) && !(Number(l.rate) > 0)) ? 'rate'
      : ls.some((l) => likelyIds.has(l.id)) ? 'likely' : ls.some((l) => l.pend > 0) ? 'wait' : ''; });
  late.forEach((l) => { stats[l.sup] && stats[l.sup].late++; });
  const sups = Object.values(stats).filter((s) => s.open || s.got).sort((a, b) => (b.late - a.late) || (b.open - a.open));
  return { today, late, lateAll, lateBad, chase: chaseList, bad, badPos: [...new Set(bad.map((l) => l.po))], likely, noRate, noRateSug: noRate.filter((l) => l.sug), noExp, check, next, sups, stats, lr };
}

// ---------- words (EN / HI / BN) ----------
const W = {
  en: { tl: 'Timeline', tlMade: 'PO made', tlGot: 'Goods came', tlCan: 'Cancelled / closed', tlExp: 'Expected', tlNow: 'Today', tlNo: 'nothing received yet', usual: 'Grade {g} · usually {n} days · {p}% on time', usualNew: 'New supplier — not enough record yet', expAuto: 'Due date set from this supplier\'s usual days — change it if needed', dupW: 'Already on an open PO', cheapW: 'cheaper before', badExp: 'Due date cannot be before the PO date.', ready: 'Ready for you', readyS: 'Checked every open PO. Tap to act — nothing changes until you save.', chase: 'Chase late suppliers', chaseS: '{n} late lines', wa: 'WhatsApp', likely: 'Likely to be late', likelyS: 'This supplier usually takes longer than the PO gives',
    bad: 'Wrong due dates', badS: 'Due date is before the PO date — a typing slip, not late', fix: 'Fix', rate: 'Missing rates', rateS: '{n} open lines have no rate · {m} can take the last rate', last: 'Last rate', noLast: 'No past rate',
    nopo: 'Came with no PO', nopoS: 'Orders the app made from Receive goods',
    noExp: 'No due date', noExpS: 'Open lines with no expected date', check: 'Came but not entered?', checkS: 'Nothing received in the app yet, older than the usual days', share: 'Send list', open: 'Open', recv: 'Receive', stillC: 'Still coming', wontC: 'Will not come',
    sups: 'Suppliers', supsS: 'Real record from the app: days to deliver and on time', avg: 'usually {n} days', onTime: '{n}% on time', newS: 'new — not enough record', lines: 'lines', late: 'late', openN: 'open', got: 'received',
    grade: 'Grade', gradeS: 'A ≥ 80% on time · B 50–79% · C below 50%', showAll: 'Show all {n}', more: '+{n} more', allClear: 'All clear — nothing to do here.', dueBy: 'due {d}', lateBy: '{n} days late', exp: 'expected', by: 'by',
    nx: { date: 'Fix date', review: 'Check issue', chase: 'Chase', rate: 'Add rate', likely: 'May be late', wait: 'Waiting' },
    brief0: 'Nothing is late today.', brief1: '{n} lines are late.', brief2: '{s} alone has {n}.', brief3: '{n} with a wrong date.', briefS: '{a} suppliers to chase · {b} wrong dates · {c} missing rates', go: 'Open ready list',
    msgHi: 'Namaste {s} ji,', msgL: 'These items for Ruh are pending:', msgEnd: 'Please tell us the ready date.', checkMsg: 'Please check — did these come? Tick what has already come:' },
  hi: { tl: 'समय-रेखा', tlMade: 'PO बना', tlGot: 'माल आया', tlCan: 'कैंसल / बंद', tlExp: 'माल की तारीख', tlNow: 'आज', tlNo: 'अभी कुछ नहीं आया', usual: 'ग्रेड {g} · आम तौर पर {n} दिन · {p}% समय पर', usualNew: 'नया सप्लायर — रिकॉर्ड अभी कम है', expAuto: 'तारीख इस सप्लायर के आम दिनों से भरी — चाहें तो बदलें', dupW: 'पहले से खुले PO में है', cheapW: 'पहले सस्ता मिला', badExp: 'माल की तारीख PO की तारीख से पहले नहीं हो सकती।', ready: 'आपके लिए तैयार', readyS: 'ऐप ने हर खुला PO देख लिया। काम के लिए दबाएँ — सेव करने तक कुछ नहीं बदलता।', chase: 'देर वाले सप्लायर को याद दिलाएँ', chaseS: '{n} लाइन देर से', wa: 'WhatsApp', likely: 'देर हो सकती है', likelyS: 'यह सप्लायर PO में दिए दिनों से ज़्यादा लेता है',
    bad: 'गलत तारीख', badS: 'माल की तारीख PO की तारीख से पहले है — देर दिखती है पर लिखने की गलती है', fix: 'ठीक करें', rate: 'रेट नहीं है', rateS: '{n} खुली लाइन में रेट नहीं · {m} में पिछला रेट लग सकता है', last: 'पिछला रेट', noLast: 'पिछला रेट नहीं',
    nopo: 'बिना PO आया', nopoS: 'रिसीव से ऐप ने बनाए ऑर्डर',
    noExp: 'तारीख नहीं', noExpS: 'खुली लाइन जिनमें माल आने की तारीख नहीं', check: 'आया पर चढ़ा नहीं?', checkS: 'ऐप में अभी तक कुछ नहीं आया, आम दिनों से पुराना', share: 'लिस्ट भेजें', open: 'खोलें', recv: 'माल लें', stillC: 'अभी आएगा', wontC: 'नहीं आएगा',
    sups: 'सप्लायर', supsS: 'ऐप से असली रिकॉर्ड: कितने दिन में और समय पर', avg: 'आम तौर पर {n} दिन', onTime: '{n}% समय पर', newS: 'नया — रिकॉर्ड कम', lines: 'लाइन', late: 'देर', openN: 'खुली', got: 'आई',
    grade: 'ग्रेड', gradeS: 'A ≥ 80% समय पर · B 50–79% · C 50% से कम', showAll: 'सभी {n} देखें', more: '+{n} और', allClear: 'सब ठीक — यहाँ कुछ नहीं करना।', dueBy: '{d} तक', lateBy: '{n} दिन देर', exp: 'माल की तारीख', by: 'तक',
    nx: { date: 'तारीख ठीक करें', review: 'समस्या देखें', chase: 'याद दिलाएँ', rate: 'रेट डालें', likely: 'देर हो सकती है', wait: 'इंतज़ार' },
    brief0: 'आज कुछ भी देर से नहीं है।', brief1: '{n} लाइन देर से हैं।', brief2: 'अकेले {s} की {n} हैं।', brief3: '{n} की तारीख गलत है।', briefS: '{a} सप्लायर को याद दिलाना · {b} गलत तारीख · {c} रेट नहीं', go: 'तैयार लिस्ट खोलें',
    msgHi: 'नमस्ते {s} जी,', msgL: 'Ruh का यह माल बाकी है:', msgEnd: 'कृपया माल तैयार होने की तारीख बताएं।', checkMsg: 'कृपया देखें — क्या यह माल आ गया? जो आ गया उस पर टिक करें:' },
  bn: { tl: 'সময়রেখা', tlMade: 'PO তৈরি', tlGot: 'মাল এসেছে', tlCan: 'বাতিল / বন্ধ', tlExp: 'আসার তারিখ', tlNow: 'আজ', tlNo: 'এখনও কিছু আসেনি', usual: 'গ্রেড {g} · সাধারণত {n} দিন · {p}% সময়মতো', usualNew: 'নতুন সাপ্লায়ার — রেকর্ড এখনও কম', expAuto: 'তারিখ এই সাপ্লায়ারের সাধারণ দিন থেকে বসানো — দরকারে বদলান', dupW: 'আগেই খোলা PO-তে আছে', cheapW: 'আগে সস্তা ছিল', badExp: 'মাল আসার তারিখ PO-র তারিখের আগে হতে পারে না।', ready: 'আপনার জন্য তৈরি', readyS: 'অ্যাপ প্রতিটি খোলা PO দেখেছে। কাজের জন্য চাপুন — সেভ না করা পর্যন্ত কিছু বদলায় না।', chase: 'দেরি করা সাপ্লায়ারকে মনে করান', chaseS: '{n} লাইন দেরি', wa: 'WhatsApp', likely: 'দেরি হতে পারে', likelyS: 'এই সাপ্লায়ার PO-র দিনের চেয়ে বেশি নেয়',
    bad: 'ভুল তারিখ', badS: 'মাল আসার তারিখ PO-র তারিখের আগে — দেরি দেখায় কিন্তু লেখার ভুল', fix: 'ঠিক করুন', rate: 'রেট নেই', rateS: '{n} খোলা লাইনে রেট নেই · {m} লাইনে আগের রেট বসতে পারে', last: 'আগের রেট', noLast: 'আগের রেট নেই',
    nopo: 'PO ছাড়া এসেছে', nopoS: 'রিসিভ থেকে অ্যাপের বানানো অর্ডার',
    noExp: 'তারিখ নেই', noExpS: 'খোলা লাইন যাতে মাল আসার তারিখ নেই', check: 'এসেছে কিন্তু তোলা হয়নি?', checkS: 'অ্যাপে এখনও কিছু আসেনি, সাধারণ দিনের চেয়ে পুরনো', share: 'লিস্ট পাঠান', open: 'খুলুন', recv: 'মাল নিন', stillC: 'এখনও আসবে', wontC: 'আসবে না',
    sups: 'সাপ্লায়ার', supsS: 'অ্যাপের আসল রেকর্ড: কত দিনে ও সময়মতো', avg: 'সাধারণত {n} দিন', onTime: '{n}% সময়মতো', newS: 'নতুন — রেকর্ড কম', lines: 'লাইন', late: 'দেরি', openN: 'খোলা', got: 'এসেছে',
    grade: 'গ্রেড', gradeS: 'A ≥ 80% সময়মতো · B 50–79% · C 50%-এর কম', showAll: 'সব {n} দেখুন', more: '+{n} আরও', allClear: 'সব ঠিক — এখানে কিছু করার নেই।', dueBy: '{d} পর্যন্ত', lateBy: '{n} দিন দেরি', exp: 'মাল আসার তারিখ', by: 'পর্যন্ত',
    nx: { date: 'তারিখ ঠিক করুন', review: 'সমস্যা দেখুন', chase: 'মনে করান', rate: 'রেট দিন', likely: 'দেরি হতে পারে', wait: 'অপেক্ষা' },
    brief0: 'আজ কিছুই দেরি নয়।', brief1: '{n} লাইন দেরিতে।', brief2: 'শুধু {s}-এর {n}টি।', brief3: '{n}টির তারিখ ভুল।', briefS: '{a} সাপ্লায়ারকে মনে করানো · {b} ভুল তারিখ · {c} রেট নেই', go: 'তৈরি লিস্ট খুলুন',
    msgHi: 'নমস্কার {s} জি,', msgL: 'Ruh-এর এই মাল বাকি আছে:', msgEnd: 'দয়া করে মাল তৈরির তারিখ জানান।', checkMsg: 'দয়া করে দেখুন — এই মাল কি এসেছে? যা এসেছে তাতে টিক দিন:' },
};
export const SW = W;
/** the server record (ruh_po_smart), kept here so New PO can use it too */
export let SX = null;
export const setSX = (x) => { SX = x; };
const tw = (lg) => { const w = W[lg] || W.en; return (k, o = {}) => String(w[k] ?? W.en[k] ?? k).replace(/\{(\w)\}/g, (_, x) => (o[x] ?? '')); };
export const swt = tw;
export const nextWord = (k, lg) => ((W[lg] || W.en).nx || W.en.nx)[k] || '';

// ---------- WhatsApp (staff press Send themselves; nothing is sent by the app) ----------
const dShort = (s) => (okDate(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) : '');
export function phoneOf(d, sup) {
  const i = (d.supplierInfo || []).find((s) => canon(s.name) === canon(sup)); let p = String((i && (i.phone || i.mobile || i.whatsapp)) || '').replace(/\D/g, '');
  if (p.length === 10) p = '91' + p; else if (p.length === 11 && p[0] === '0') p = '91' + p.slice(1);
  return p.length >= 11 && p.length <= 13 ? p : '';
}
/** the chase message for one supplier: English for every supplier, then the same request in Hindi */
export function chaseText(c) {
  const e = tw('en'), h = tw('hi'), max = 20;
  const rows = c.lines.slice(0, max).map((l) => `• ${l.po} · ${l.design} · ${fmtName(l.colour)} · ${l.item} — ${fmtQty(l.pend, l.uom)} (due ${dShort(l.exp)})`);
  if (c.lines.length > max) rows.push(e('more', { n: c.lines.length - max }));
  return [e('msgHi', { s: fmtName(c.sup) }), e('msgL'), ...rows, '', e('msgEnd'), h('msgEnd'), '— Ruh'].join('\n');
}
export const waLink = (phone, text) => `https://wa.me/${phone || ''}?text=${encodeURIComponent(text)}`;
export function checkText(list, lg) {
  const t = tw(lg), rows = list.slice(0, 60).map((l) => `☐ ${l.po} · ${fmtName(l.sup)} · ${l.design} · ${fmtName(l.colour)} · ${l.item} — ${fmtQty(l.pend, l.uom)}`);
  if (list.length > 60) rows.push(t('more', { n: list.length - 60 }));
  return [t('checkMsg'), ...rows].join('\n');
}

// ---------- drawing ----------
export const SMART_CSS = `<style>.sm-all>summary{list-style:none;cursor:pointer;min-height:44px;display:flex;align-items:center;justify-content:center;color:var(--mute);font-size:14px;border-top:1px solid var(--sand)}.sm-all>summary::-webkit-details-marker{display:none}.sm-all[open]>summary{display:none}.sm{display:grid;gap:14px;min-width:0}.sm h3{margin:0;display:flex;align-items:center;gap:10px;font-size:17px}.sm h3 i{font-style:normal;min-width:28px;height:28px;padding:0 8px;box-sizing:border-box;border-radius:9px;display:inline-grid;place-items:center;font-size:14px;font-weight:700;background:var(--gold-soft,var(--gold-soft));color:var(--ink)}
.sm .rd i{background:var(--red-soft);color:var(--red)}.sm .am i{background:var(--amber-soft);color:var(--amber)}.sm .gy i{background:var(--maroon-soft);color:var(--ink-2)}.sm .sub{margin:4px 0 8px;font-size:13px;color:var(--mute)}
.sm-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line,var(--sand));min-width:0}.sm-r:first-of-type{border-top:0}.sm-r .m{flex:1;min-width:0}.sm-r .m b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sm-r small{display:block;color:var(--mute);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sm-r .chip,.sm-r a.chip{flex:none;min-height:40px;text-decoration:none;display:inline-flex;align-items:center}.sm-g{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;font-weight:700}.sm-gA{background:var(--green-soft);color:var(--green)}.sm-gB{background:var(--amber-soft);color:var(--amber)}.sm-gC{background:var(--red-soft);color:var(--red)}.sm-g0{background:var(--maroon-soft);color:var(--ink-2);font-size:12px}
.sm-none{color:var(--mute);font-size:14px;margin:0}.sm-bar{height:6px;border-radius:3px;background:var(--sand);overflow:hidden;margin-top:4px}.sm-bar span{display:block;height:100%;background:var(--maroon,var(--maroon))}
.sm-brief{display:grid;gap:8px;border-radius:16px;padding:16px;background:var(--card);border:1px solid var(--line,var(--sand))}.sm-brief p{margin:0;font-size:19px;font-weight:600;line-height:1.3}.sm-brief small{color:var(--mute)}.sm-brief button{justify-self:start}
.sm-nx{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--tint);color:var(--ink-2);white-space:nowrap}.sm-nx.rd{background:var(--red-soft);color:var(--red)}.sm-nx.am{background:var(--amber-soft);color:var(--amber)}</style>`;
const NX_TONE = { date: 'am', review: 'am', chase: 'rd', rate: 'am', likely: 'am', wait: '' };
export const nextChip = (k, lg) => (k ? `<span class="sm-nx ${NX_TONE[k] || ''}" data-nx="${esc(k)}">${esc(nextWord(k, lg))}</span>` : '');

/** Home: one sentence + the counts, one button to the ready list */
export function briefHtml(s, lg, vendors = true, rates = true) {
  const t = tw(lg), top = s.chase[0];
  const nLate = (s.lateAll || s.late).length, nBad = (s.lateBad || []).length;   // the same count as the "Late lines" tile beside it
  const line = nLate ? t('brief1', { n: fmtNum(nLate) }) + (nBad ? ' ' + t('brief3', { n: fmtNum(nBad) }) : '') + (vendors && top && s.chase.length > 1 ? ' ' + t('brief2', { s: fmtName(top.sup), n: top.lines.length }) : '') : t('brief0');
  return `<section class="sm-brief" data-card="brief" data-late="${nLate}" data-latebad="${nBad}"><p>${esc(line)}</p><small>${esc(t('briefS', { a: vendors ? s.chase.length : '—', b: s.bad.length, c: rates ? s.noRate.length : '—' }))}</small>
    <button class="chip on" data-go="tab:smart">${esc(t('go'))} ›</button></section>`;
}

// which "Show all" folds are open (kept through redraws); toggle does not bubble, so it is caught on the way down
const SM_OPEN = new Set();
if (typeof document !== 'undefined') document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.matches && d.matches('details[data-small]')) { if (d.open) SM_OPEN.add(d.dataset.small); else SM_OPEN.delete(d.dataset.small); } }, true);
/** the "Ready for you" screen */
export function readyHtml(d, s, lg, px) {
  const t = tw(lg), pt = promW(lg), canProm = d.level !== 'Viewer', vendors = d.vendors !== false, rates = d.rates !== false, can = d.can || {}, rcv = d.level !== 'Viewer' && can.receive !== false;
  const sec = (tone, n, title, sub, body, id) => `<section class="card ${tone}" data-sm="${id}"><h3><i>${n}</i><span>${esc(title)}</span></h3><p class="sub">${esc(sub)}</p>${body || `<p class="sm-none">✓ ${esc(t('allClear'))}</p>`}</section>`;
  const more = (n, max) => (n > max ? `<p class="sub">${esc(t('more', { n: n - max }))}</p>` : '');
  // 20 Dec (Ankit approved the mock): a section shows its first five rows; the rest open from one "Show all" line and stay open while the app is open
  const fold = (id, rows, tail = '') => (rows.length <= 5 ? rows.join('') + tail : rows.slice(0, 5).join('') + `<details class="sm-all" data-small="${id}"${SM_OPEN.has(id) ? ' open' : ''}><summary>${esc(t('showAll', { n: rows.length }))}</summary>${rows.slice(5).join('')}${tail}</details>`);
  const what = (l) => `${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(l.item)}`;
  const editB = (po) => (can.edit ? `<button class="chip" data-edit="${esc(po)}">${esc(t('fix'))}</button>` : `<button class="chip" data-smopen="${esc(po)}">${esc(t('open'))}</button>`);
  // chase
  const chase = vendors ? fold('chase', s.chase.slice(0, 12).map((c) => { const ph = phoneOf(d, c.sup), st = s.stats[c.sup] || {};
    // phase 2: the supplier's promised date (latest promise among its late POs; red when it passed)
    const pos = [...new Set(c.lines.map((l) => l.po))], pr = px ? pos.map((po) => px.of(po)).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] : null;
    return `<div class="sm-r"><span class="sm-g sm-g${st.grade || '0'}">${esc(st.grade || '—')}</span><span class="m"><b>${esc(fmtName(c.sup))}</b><small>${esc(t('chaseS', { n: c.lines.length }))} · ${esc(t('lateBy', { n: c.oldest }))}${pr ? ' · ' + promTag(pr, true, s.today, lg) : ''}</small></span>
      <span style="display:grid;gap:6px;flex:none"><a class="chip on" data-wa="${esc(c.sup)}" href="${esc(waLink(ph, chaseText(c)))}" target="_blank" rel="noopener">${esc(t('wa'))}</a>${canProm ? `<button class="chip" data-promise="${esc(pos.join('|'))}" data-psup="${esc(c.sup)}">${esc(pt('btn'))}</button>` : ''}</span></div>`; }), more(s.chase.length, 12)) : '';
  // wrong dates — one row per PO
  const badRows = fold('bad', s.badPos.slice(0, 15).map((po) => { const l = s.bad.find((x) => x.po === po), n = s.bad.filter((x) => x.po === po).length;
    return `<div class="sm-r"><span class="m"><b>${esc(po)}${vendors ? ' · ' + esc(fmtName(l.sup)) : ''}</b><small>PO ${esc(fmtDate(l.date))} · ${esc(t('exp'))} ${esc(fmtDate(l.exp))} · ${n} ${esc(t('lines'))}</small></span>${editB(po)}</div>`; }), more(s.badPos.length, 15));
  // likely late
  const likely = fold('likely', s.likely.slice(0, 12).map((l) => `<div class="sm-r"><span class="m"><b>${esc(l.po)} · ${what(l)}</b><small>${esc(t('exp'))} ${esc(fmtDate(l.exp))} · ${esc(t('avg', { n: (s.stats[l.sup] || {}).avg }))}${vendors ? ' · ' + esc(fmtName(l.sup)) : ''}</small></span><button class="chip" data-smopen="${esc(l.po)}">${esc(t('open'))}</button></div>`), more(s.likely.length, 12));
  // missing rates — suggested ones first
  const rl = s.noRate.slice().sort((a, b) => (b.sug ? 1 : 0) - (a.sug ? 1 : 0));
  const rateRows = fold('rate', rl.slice(0, 20).map((l) => `<div class="sm-r"><span class="m"><b>${esc(l.po)} · ${what(l)}</b><small>${l.sug ? `${esc(t('last'))} <b style="display:inline">${esc(fmtMoney(l.sug.rate))}</b> · ${esc(l.sug.po)} · ${esc(fmtDate(l.sug.date))}` : esc(t('noLast'))}</small></span>${editB(l.po)}</div>`), more(rl.length, 20));
  // no due date — one row per PO
  const nePos = [...new Set(s.noExp.map((l) => l.po))];
  const neRows = fold('noexp', nePos.slice(0, 12).map((po) => { const l = s.noExp.find((x) => x.po === po); return `<div class="sm-r"><span class="m"><b>${esc(po)}${vendors ? ' · ' + esc(fmtName(l.sup)) : ''}</b><small>PO ${esc(fmtDate(l.date))} · ${s.noExp.filter((x) => x.po === po).length} ${esc(t('lines'))}</small></span>${editB(po)}</div>`; }), more(nePos.length, 12));
  // came but not entered
  const ckPos = [...new Set(s.check.map((l) => l.po))];
  const ckRows = fold('check', ckPos.slice(0, 25).map((po) => { const l = s.check.find((x) => x.po === po); return `<div class="sm-r"><span class="m"><b>${esc(po)}${vendors ? ' · ' + esc(fmtName(l.sup)) : ''}</b><small>PO ${esc(fmtDate(l.date))} · ${s.check.filter((x) => x.po === po).length} ${esc(t('lines'))}</small></span><span style="display:grid;gap:6px;flex:none">${canProm ? `<button class="chip" data-promise="${esc(po)}" data-psup="${esc(l.sup || '')}">${esc(t('stillC'))}</button>` : ''}${can.close ? `<button class="chip" data-close="${esc(po)}">${esc(t('wontC'))}</button>` : ''}</span>${menu('ck' + po, [rcv && { label: t('recv'), attr: `data-hrcv="${esc(po)}"` }, { label: t('open'), attr: `data-smopen="${esc(po)}"` }])}</div>`; }), more(ckPos.length, 25)) + (s.check.length ? `<a class="chip on" style="margin-top:8px;display:inline-flex;min-height:44px;align-items:center;text-decoration:none" data-wack href="${esc(waLink('', checkText(s.check, lg)))}" target="_blank" rel="noopener">${esc(t('share'))}</a>` : '');
  // suppliers
  // four-gate flow (Ankit 20 Dec 2026): orders the app made because goods came with no PO — the owner's list, newest first
  const npL = (d.lines || []).filter((l) => /came with no po/i.test(String(l.remark || ''))), npPos = [...new Set(npL.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((l) => l.po))];
  const npRows = fold('nopo', npPos.slice(0, 25).map((po) => { const ls = npL.filter((x) => x.po === po), l = ls[0]; return `<div class="sm-r" data-nopo="${esc(po)}"><span class="m"><b>${esc(po)}${vendors ? ' · ' + esc(fmtName(l.sup)) : ''}</b><small>${esc(fmtDate(l.date))} · ${what(l)}${ls.length > 1 ? ` · ${ls.length} ${esc(t('lines'))}` : ''}</small></span><button class="chip" data-smopen="${esc(po)}">${esc(t('open'))}</button></div>`; }), more(npPos.length, 25));
  const supRows = vendors ? fold('sups', s.sups.slice(0, 20).map((x) => `<div class="sm-r"><span class="sm-g sm-g${x.grade || '0'}">${esc(x.grade || '—')}</span><span class="m"><b>${esc(fmtName(x.sup))}</b>
      <small>${x.grade ? `${esc(t('avg', { n: x.avg ?? '—' }))} · ${esc(t('onTime', { n: x.pct }))} · ${x.timed} ${esc(t('lines'))}` : esc(t('newS'))} · ${x.open} ${esc(t('openN'))}${x.late ? ' · ' + x.late + ' ' + esc(t('late')) : ''}</small>
      ${x.pct != null ? `<div class="sm-bar"><span style="width:${x.pct}%"></span></div>` : ''}</span><button class="chip" data-go="sup:${esc(x.sup)}">${esc(t('open'))}</button></div>`)) : '';
  return `${SMART_CSS}<div class="sm"><div><h2 class="ttl" style="margin:0">${esc(t('ready'))}</h2><p class="sub">${esc(t('readyS'))}</p></div>
    ${vendors ? sec('rd', s.chase.length, t('chase'), t('chaseS', { n: s.late.length }), chase, 'chase') : ''}
    ${sec('am', s.badPos.length, t('bad'), t('badS'), badRows, 'bad')}
    ${sec('am', s.likely.length, t('likely'), t('likelyS'), likely, 'likely')}
    ${rates ? sec('am', s.noRate.length, t('rate'), t('rateS', { n: s.noRate.length, m: s.noRateSug.length }), rateRows, 'rate') : ''}
    ${sec('gy', nePos.length, t('noExp'), t('noExpS'), neRows, 'noexp')}
    ${sec('gy', s.check.length, t('check'), t('checkS'), ckRows, 'check')}
    ${npPos.length ? sec('gy', npPos.length, t('nopo'), t('nopoS'), npRows, 'nopo') : ''}
    ${vendors ? sec('', s.sups.filter((x) => x.grade).length, t('sups'), t('supsS') + ' · ' + t('gradeS'), supRows, 'sups') : ''}</div>`;
}

/** PO timeline (detail screen): made → each day goods came (GRN) → expected → today. Read-only. */
export function timelineHtml(d, po, lg, today, prom) {
  const t = tw(lg), ls = (d.lines || []).filter((l) => l.po === po); if (!ls.length) return '';
  const ids = new Set(ls.map((l) => l.id)), first = ls[0], ev = [];
  if (okDate(first.date)) ev.push({ d: first.date.slice(0, 10), k: 'made', txt: t('tlMade') + (first.by ? ' · ' + fmtName(first.by) : '') });
  const days_ = {};
  (d.receipts || []).forEach((r) => { if (!ids.has(r.line) || !okDate(r.date)) return; const k = String(r.date).slice(0, 10), x = (days_[k] = days_[k] || { got: 0, can: 0, grn: new Set() });
    if (RECV.test(r.type || '')) x.got += Number(r.qty) || 0; else x.can += Number(r.qty) || 0; if (r.grn) x.grn.add(r.grn); });
  Object.keys(days_).forEach((k) => { const x = days_[k]; if (x.got) ev.push({ d: k, k: 'got', txt: t('tlGot') + ' · ' + fmtNum(x.got) + (x.grn.size ? ' · ' + [...x.grn].join(', ') : '') });
    if (x.can) ev.push({ d: k, k: 'can', txt: t('tlCan') + ' · ' + fmtNum(x.can) }); });
  const exp = ls.map((l) => l.exp).filter(okDate).sort()[0], pend = ls.some((l) => l.pend > 0);
  if (exp) ev.push({ d: exp.slice(0, 10), k: 'exp', txt: t('tlExp') });
  { const pe = promEvent(prom, pend, today, lg); if (pe) ev.push(pe); }   // phase 2: the supplier's promised date
  if (pend) ev.push({ d: today, k: 'now', txt: t('tlNow') + (Object.keys(days_).length ? '' : ' · ' + t('tlNo')) });
  ev.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.k === 'now' ? 1 : -1));
  const dot = { made: 'var(--maroon)', got: 'var(--green)', can: '#56645F', exp: 'var(--amber)', now: '#0F3B33', prom: '#3F5566', pmiss: 'var(--red)' };
  const lateExp = exp && pend && exp < today;
  return `<section class="card" data-tl style="padding:12px 16px"><b style="font-size:14px">${esc(t('tl'))}</b><div style="display:grid;gap:0;margin-top:8px">${ev.map((e, i) => `<div style="display:grid;grid-template-columns:14px 1fr auto;gap:10px;align-items:start;min-height:30px">
    <span style="display:grid;justify-items:center"><i style="width:10px;height:10px;border-radius:5px;background:${e.k === 'exp' && lateExp ? 'var(--red)' : dot[e.k]};margin-top:4px"></i>${i < ev.length - 1 ? '<i style="width:2px;height:20px;background:var(--edge)"></i>' : ''}</span>
    <span ${e.k === 'prom' || e.k === 'pmiss' ? `data-tlp="${e.k}" ` : ''}style="font-size:13px${e.k === 'now' ? ';font-weight:600' : ''}${(e.k === 'exp' && lateExp) || e.k === 'pmiss' ? ';color:var(--red)' : ''}">${esc(e.txt)}</span><small style="color:var(--ink-2);font-size:12px">${esc(fmtDate(e.d))}</small></div>`).join('')}</div></section>`;
}
