// PO smart, phase 3 (18 Dec 2026): Ask Ruh answers NUMBER questions about POs from the data already on the phone —
// "how much pending from Bright", "late from Aagman", "Mili Creation open POs", "Bright ka kitna baki", "Aagman er koto baki".
// Facts only, worked out from the open PO lines (and the smart layer's late list). A supplier is matched only by a word of its
// name — never a guess; if a question fits more than 3 suppliers it is left to the help answers. Anything else → help (server).
import { fmtNum, fmtMoney, fmtName, fmtQtys } from '../../shared/format.js';

const W = {
  en: { all: 'All suppliers', open: '{a} open POs · {b} lines pending', pend: 'Pending: {q}', val: 'Value: {v}', noRate: '{n} lines have no rate — not counted', late: '{n} lines late · oldest {d} days',
    noLate: 'Nothing late', none: 'Nothing pending', hold: '{n} lines on hold' },
  hi: { all: 'सभी सप्लायर', open: '{a} खुले PO · {b} लाइन बाकी', pend: 'बाकी: {q}', val: 'रकम: {v}', noRate: '{n} लाइन में रेट नहीं — नहीं जोड़ा', late: '{n} लाइन देर से · सबसे पुरानी {d} दिन',
    noLate: 'कुछ देर से नहीं', none: 'कुछ बाकी नहीं', hold: '{n} लाइन रोकी हुई' },
  bn: { all: 'সব সাপ্লায়ার', open: '{a}টি খোলা PO · {b} লাইন বাকি', pend: 'বাকি: {q}', val: 'টাকা: {v}', noRate: '{n} লাইনে রেট নেই — যোগ করা হয়নি', late: '{n} লাইন দেরি · সবচেয়ে পুরনো {d} দিন',
    noLate: 'কিছু দেরি নয়', none: 'কিছু বাকি নেই', hold: '{n} লাইন আটকে' },
};
const RX = {
  late: /\b(late|overdue|delay(ed)?|der|deri|der\s*se|lait)\b|देर|लेट|দেরি|লেট/i,
  open: /\b(open|khule|khula|khuli)\b|खुले|खुला|খোলা/i,
  pend: /\b(pending|baki|baaki|bakaya|remaining|due)\b|बाकी|बकाया|বাকি/i,
  count: /\b(how\s+much|how\s+many|kitna|kitne|kitni|total|koto|kot)\b|कितना|कितने|कितनी|কত|কতো/i,
  money: /₹|\b(rupees?|rupaye|rs|value|money|paisa|paise|amount|taka)\b|पैसे|रुपये|रकम|টাকা/i,
};
const STOP = new Set(['how', 'much', 'many', 'from', 'pending', 'late', 'open', 'pos', 'the', 'and', 'what', 'kitna', 'kitne', 'baki', 'baaki', 'ka', 'ki', 'ke', 'se', 'hai', 'er', 'koto',
  'order', 'orders', 'goods', 'maal', 'mal', 'supplier', 'total', 'value', 'all', 'show', 'tell', 'me', 'is', 'are', 'for', 'with', 'fabric', 'fabrics', 'creation', 'creations', 'textile', 'textiles',
  'trading', 'company', 'enterprise', 'enterprises', 'mills', 'industries', 'pvt', 'ltd']);
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = (s) => norm(s).split(' ').filter(Boolean);

/** suppliers a question names (by a whole word of the name, or the whole name). More than 3 = not sure → none. */
export function supsIn(q, names) {
  const qw = words(q), qs = ' ' + qw.join(' ') + ' ', hit = [];
  names.forEach((n) => { const nw = words(n); if (!nw.length) return;
    if (qs.includes(' ' + nw.join(' ') + ' ') || nw.some((w) => w.length >= 4 && !STOP.has(w) && qw.includes(w))) hit.push(n); });
  return hit.length > 3 ? [] : hit;
}

/** the answer text, or null when the question is not a number question about POs. ctx = { d, s (smart), today } */
export function askNumbers(q, ctx, lg = 'en') {
  const d = ctx && ctx.d; if (!d || !Array.isArray(d.lines)) return null;
  const w = W[lg] || W.en, t = (k, o = {}) => String(w[k] ?? W.en[k]).replace(/\{(\w)\}/g, (_, x) => o[x] ?? '');
  const names = d.vendors === false ? [] : [...new Set(d.lines.map((l) => l.sup).filter((x) => x && x !== '—'))];
  const sups = supsIn(q, names), want = { late: RX.late.test(q), open: RX.open.test(q), pend: RX.pend.test(q), money: RX.money.test(q) };
  const any = want.late || want.open || want.pend || want.money;
  if (!sups.length && !(any && RX.count.test(q))) return null;   // a help question ("how to make a PO") goes to the help answers
  const all = !want.late && !want.open && !want.pend && !want.money;
  const s = ctx.s || { late: [] }, rates = d.rates !== false;
  const block = (sup) => {
    const ls = d.lines.filter((l) => !l.arc && (!sup || l.sup === sup)), open = ls.filter((l) => Number(l.pend) > 0 || Number(l.hold) > 0), pend = ls.filter((l) => Number(l.pend) > 0);
    const out = [sup ? fmtName(sup) : t('all')];
    if (!open.length) { out.push(t('none')); return out.join('\n'); }
    if (all || want.open || want.pend) out.push(t('open', { a: fmtNum(new Set(open.map((l) => l.po)).size), b: fmtNum(pend.length) }));
    if (all || want.pend || want.money) { const qq = {}; pend.forEach((l) => { qq[l.uom || ''] = (qq[l.uom || ''] || 0) + Number(l.pend); }); out.push(t('pend', { q: fmtQtys(qq) })); }
    if (rates && (all || want.pend || want.money)) { let v = 0, nr = 0; pend.forEach((l) => { const r = Number(l.rate); if (r > 0) v += Number(l.pend) * r; else nr++; });
      out.push(t('val', { v: fmtMoney(Math.round(v)) })); if (nr) out.push(t('noRate', { n: fmtNum(nr) })); }
    const held = open.filter((l) => Number(l.hold) > 0).length; if (all && held) out.push(t('hold', { n: fmtNum(held) }));
    if (all || want.late) { const late = (s.lateAll || s.late || []).filter((l) => !sup || l.sup === sup);   // D11: the one late count (wrong-date lines included)
      const oldest = late.reduce((m, l) => Math.max(m, Math.round((Date.parse(ctx.today) - Date.parse(l.exp)) / 864e5) || 0), 0);
      out.push(late.length ? t('late', { n: fmtNum(late.length), d: fmtNum(oldest) }) : t('noLate')); }
    return out.join('\n');
  };
  return (sups.length ? sups : ['']).map(block).join('\n\n');
}
