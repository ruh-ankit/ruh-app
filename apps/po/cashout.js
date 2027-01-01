// PO smart, phase 3 (18 Dec 2026): "Money to pay" plan — READ-ONLY, only for people with the rates tick.
// Goods still to come × the PO rate, grouped by the month they are expected (and "no due date"), and by supplier.
// A line with no rate is never guessed: it is left out and counted in one clear line ("N lines have no rate — not counted").
import { enrich } from './allpos.js';
import { pick } from '../../shared/words.js';
import { fmtMoney, fmtNum, fmtMonth, fmtName, fmtQtys } from '../../shared/format.js';

const W = {
  en: { title: 'Money to pay — plan', sub: 'Goods still to come × PO rate. Read only — nothing changes here.', total: 'Total to pay when all goods come', byMonth: 'By expected month',
    bySup: 'By supplier', noDate: 'No due date', late: 'date gone', lines: 'lines', noRate: '{n} lines have no rate — not counted', noRateQ: 'Not counted', back: 'Back', open: 'Money to pay',
    only: 'Only people who can see rates can open this.', none: 'Nothing pending.' },
  hi: { title: 'पैसे देने की योजना', sub: 'जो माल आना बाकी है × PO का रेट। सिर्फ़ देखने के लिए — यहाँ कुछ नहीं बदलता।', total: 'सारा माल आने पर कुल देना', byMonth: 'माल आने के महीने से',
    bySup: 'सप्लायर से', noDate: 'तारीख नहीं', late: 'तारीख निकल गई', lines: 'लाइन', noRate: '{n} लाइन में रेट नहीं — नहीं जोड़ा', noRateQ: 'नहीं जोड़ा', back: 'वापस', open: 'पैसे देने की योजना',
    only: 'यह सिर्फ़ रेट देखने वाले खोल सकते हैं।', none: 'कुछ बाकी नहीं।' },
  bn: { title: 'টাকা দেওয়ার পরিকল্পনা', sub: 'যে মাল আসা বাকি × PO-র রেট। শুধু দেখার জন্য — এখানে কিছু বদলায় না।', total: 'সব মাল এলে মোট দিতে হবে', byMonth: 'মাল আসার মাস অনুযায়ী',
    bySup: 'সাপ্লায়ার অনুযায়ী', noDate: 'তারিখ নেই', late: 'তারিখ পেরিয়ে গেছে', lines: 'লাইন', noRate: '{n} লাইনে রেট নেই — যোগ করা হয়নি', noRateQ: 'যোগ করা হয়নি', back: 'ফিরে যান', open: 'টাকা দেওয়ার পরিকল্পনা',
    only: 'শুধু যাঁরা রেট দেখতে পান তাঁরা খুলতে পারেন।', none: 'কিছু বাকি নেই।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const okDate = (s) => /^\d{4}-\d{2}-\d{2}/.test(String(s || ''));

/** the plan (pure, tested). today = 'YYYY-MM-DD' */
export function cashPlan(d, today) {
  const open = enrich(d).filter((l) => !l.arc && Number(l.pend) > 0);
  const months = {}, sups = {}, noRate = { n: 0, q: {} }; let total = 0;
  open.forEach((l) => {
    const rate = Number(l.rate);
    if (!(rate > 0)) { noRate.n++; noRate.q[l.uom || ''] = (noRate.q[l.uom || ''] || 0) + Number(l.pend); return; }
    const v = Math.round(Number(l.pend) * rate), m = okDate(l.exp) ? String(l.exp).slice(0, 7) : '';
    total += v;
    const M = (months[m] = months[m] || { m, v: 0, n: 0 }); M.v += v; M.n++;
    const S = (sups[l.sup || '—'] = sups[l.sup || '—'] || { sup: l.sup || '—', v: 0, n: 0, pos: new Set() }); S.v += v; S.n++; S.pos.add(l.po);
  });
  const nowM = String(today).slice(0, 7);
  const ms = Object.values(months).sort((a, b) => (a.m === '' ? 1 : b.m === '' ? -1 : a.m < b.m ? -1 : 1)).map((x) => ({ ...x, past: !!x.m && x.m < nowM }));
  const ss = Object.values(sups).sort((a, b) => b.v - a.v).map((x) => ({ sup: x.sup, v: x.v, n: x.n, pos: x.pos.size }));
  return { total, months: ms, sups: ss, noRate };
}

const bar = (v, max) => `<div class="sm-bar"><span style="width:${max > 0 ? Math.max(2, Math.round((v / max) * 100)) : 0}%"></span></div>`;
/** the screen body (inside the PO app's frame) */
export function cashHtml(d, today) {
  const back = `<button class="chip" data-cash="back">‹ ${esc(L('back'))}</button>`;
  if (d.rates === false) return `${back}<p class="muted">${esc(L('only'))}</p>`;
  const p = cashPlan(d, today), mx = Math.max(0, ...p.months.map((x) => x.v)), sx = Math.max(0, ...p.sups.map((x) => x.v)), vendors = d.vendors !== false;
  const nr = p.noRate.n ? `<div class="card" data-cashnr style="border-left:4px solid var(--amber)"><b>${esc(L('noRate').replace('{n}', fmtNum(p.noRate.n)))}</b><br><small class="muted">${esc(L('noRateQ'))}: ${esc(fmtQtys(p.noRate.q))}</small></div>` : '';
  const months = p.months.map((x) => `<div class="sm-r" data-cm="${esc(x.m || 'none')}"><span class="m"><b>${esc(x.m ? fmtMonth(x.m) + ' ' + x.m.slice(0, 4) : L('noDate'))}</b>
      <small>${fmtNum(x.n)} ${esc(L('lines'))}${x.past ? ' · ' + esc(L('late')) : ''}</small>${bar(x.v, mx)}</span><b style="white-space:nowrap">${esc(fmtMoney(x.v))}</b></div>`).join('');
  const sups = vendors ? p.sups.slice(0, 40).map((x) => `<div class="sm-r" data-cs="${esc(x.sup)}"><span class="m"><b>${esc(fmtName(x.sup))}</b><small>${fmtNum(x.pos)} PO · ${fmtNum(x.n)} ${esc(L('lines'))}</small>${bar(x.v, sx)}</span>
      <b style="white-space:nowrap">${esc(fmtMoney(x.v))}</b></div>`).join('') : '';
  return `<div class="sm" data-cashplan>${back}<div><h2 class="ttl" style="margin:0">${esc(L('title'))}</h2><p class="sub">${esc(L('sub'))}</p></div>
    <section class="card"><span class="label">${esc(L('total'))}</span><div style="font-size:26px;font-weight:700" data-cashtot>${esc(fmtMoney(p.total))}</div></section>${nr}
    <section class="card"><h3><span>${esc(L('byMonth'))}</span></h3>${months || `<p class="sm-none">${esc(L('none'))}</p>`}</section>
    ${vendors ? `<section class="card"><h3><span>${esc(L('bySup'))}</span></h3>${sups || `<p class="sm-none">${esc(L('none'))}</p>`}</section>` : ''}</div>`;
}
/** the button that opens it (Ready for you and Purchase); shown only with the rates tick */
export const cashBtn = (d) => (d && d.rates !== false && d.rates !== undefined ? `<button class="chip on" data-cash="open" style="min-height:44px;justify-self:start">₹ ${esc(L('open'))} ›</button>` : '');
