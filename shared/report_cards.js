// web/shared/report_cards.js
// Report cards screen for Ruh Central > Reports. Three parts: Internal Use / Agent / Customer.
// READ-ONLY. Owner-gated server functions: ruh_report_card_lists, ruh_report_cust_card(key),
// ruh_report_company_card(), ruh_report_agent_card(agent_id). No money/floor change.
// Plain-look: every number/date through web/shared/format.js. Scoped under .rcx.
import { printPage } from './ui.js';
import { lang } from './words.js';
import { htmlCanvas, canvasPdf, shareFile, fileName } from './share.js';
import { fmtNum, fmtMoney, fmtDate } from './format.js';

const L = (o) => o[lang()] || o.en;
const lakh = (v) => '₹' + fmtNum(Math.round(Number(v || 0) / 1e5 * 10) / 10) + ' ' + L({ en: 'lakh', hi: 'लाख', bn: 'লাখ' });
const money = (v) => fmtMoney(Math.round(Number(v || 0)));
const duesNote = (d) => !d.dues_as_on ? '' : ' · ' + L({ en: 'as of ' + fmtDate(d.dues_as_on), hi: fmtDate(d.dues_as_on) + ' तक', bn: fmtDate(d.dues_as_on) + ' পর্যন্ত' });
const pct = (v, dp = 1) => (v == null ? '—' : fmtNum(Math.round(Number(v) * (dp ? 10 : 1)) / (dp ? 10 : 1)) + '%');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `.rcx{--mar:#0F3B33;--gold:#A5803F;--ink:#14211E;--mut:#56645F;--line:#DCD9CA;--paper:#F6F2E8;--good:#1B6E45;--warn:#9A4D08;--bad:#A8322A;
  font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink)}
.rcx *{box-sizing:border-box;min-width:0}
.rcx .rcpk{max-width:720px;margin:0 auto}
.rcx .parts{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:4px 0 18px}
.rcx .part{border:1px solid var(--line);border-radius:14px;padding:16px;background:#fff;cursor:pointer;text-align:left;transition:.15s}
.rcx .part:hover{border-color:var(--gold);box-shadow:0 6px 18px rgba(40,25,20,.07);transform:translateY(-1px)}
.rcx .part.on{border-color:var(--mar);box-shadow:0 0 0 2px rgba(109,27,46,.12)}
.rcx .part .ic{font-size:22px}.rcx .part b{display:block;margin:6px 0 2px;font-size:15px}.rcx .part small{color:var(--mut);font-size:12px}
.rcx .srch{width:100%;border:1px solid var(--line);border-radius:10px;padding:11px 13px;font:inherit;margin:2px 0 10px}
.rcx .srch:focus{outline:none;border-color:var(--gold)}
.rcx .rclist{max-height:420px;overflow:auto;border:1px solid var(--line);border-radius:12px;background:#fff}
.rcx .row{display:flex;align-items:center;gap:10px;padding:10px 13px;border-bottom:1px solid var(--tint,#F1EDE2);cursor:pointer}
.rcx .row:last-child{border-bottom:0}.rcx .row:hover{background:var(--ivory,#F6F2E8)}
.rcx .row .nm{flex:1;font-weight:600}.rcx .row .ci{color:var(--mut);font-size:12px}.rcx .row .nt{color:var(--mar);font-weight:600;font-variant-numeric:tabular-nums}
.rcx .bk{border:1px solid var(--line);background:#fff;border-radius:10px;padding:8px 13px;font:inherit;font-weight:600;cursor:pointer}
.rcx .bk:hover{border-color:var(--gold)}
.rcx .bar{display:flex;gap:8px;align-items:center;margin:0 0 14px;flex-wrap:wrap}
.rcx .bar .sp{flex:1}
.rcx .btn{border:1px solid var(--line);background:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-weight:600;cursor:pointer}
.rcx .btn.p{background:var(--mar);color:#fff;border-color:var(--mar)}
/* the card */
.rcx .card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;box-shadow:0 1px 2px rgba(40,25,20,.05),0 10px 30px rgba(40,25,20,.06);max-width:940px;margin:0 auto}
.rcx .hd{display:flex;align-items:center;gap:13px;border-bottom:2.5px solid var(--mar);padding-bottom:9px}
.rcx .hd img{height:42px;width:42px;object-fit:contain}.rcx .hd h1{font-size:21px;margin:0;color:var(--mar)}.rcx .hd .s{color:var(--mut);font-size:12px}
.rcx .badge{margin-left:auto;padding:3px 11px;border-radius:999px;font-size:12px;font-weight:700;color:#fff}
.rcx .badge.int{background:var(--bad)}.rcx .badge.cus{background:var(--good)}.rcx .badge.agt{background:var(--mar)}
.rcx .idr{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:12px 0}
.rcx .idr .f b{display:block;font-size:11px;color:var(--mut);font-weight:400}.rcx .idr .nm{font-size:18px;font-weight:700}
.rcx .grade{margin-left:auto;width:52px;height:52px;border-radius:50%;background:var(--mar);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:20px;font-weight:700;line-height:1}
.rcx .grade small{font-size:8px;font-weight:400}
.rcx .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;margin:4px 0 12px}
.rcx .t{border:1px solid var(--line);border-top:4px solid var(--mute,#56645F);border-radius:8px;padding:9px 12px;background:#fff}
.rcx .t.good{border-top-color:var(--good)}.rcx .t.warn{border-top-color:var(--gold)}.rcx .t.bad{border-top-color:var(--bad)}
.rcx .t.good .tv{color:var(--good)}.rcx .t.warn .tv{color:var(--warn)}.rcx .t.bad .tv{color:var(--bad)}
.rcx .t .tn{font-size:12px;color:var(--mut)}.rcx .t .tv{font-size:19px;font-weight:700;line-height:1.15;margin-top:1px}.rcx .t .ts{font-size:11px;color:var(--mute,#56645F);margin-top:2px}
.rcx .strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));border:1px solid var(--line);border-radius:8px;background:var(--paper);margin:0 0 12px;overflow:hidden}
.rcx .strip div{padding:7px 11px;border-left:1px solid var(--line)}.rcx .strip div:first-child{border-left:0}
.rcx .strip b{display:block;font-size:15px}.rcx .strip span{font-size:11px;color:var(--mute,#56645F)}
.rcx .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.rcx .bx{border:1px solid var(--line);border-radius:8px;padding:11px 13px;margin-bottom:12px;background:#fff}
.rcx .bx h2{font-size:14px;color:var(--mar);margin:0 0 7px}
.rcx .nt{font-size:11px;color:var(--mut);margin-top:5px}
.rcx table{width:100%;border-collapse:collapse;font-size:12.5px}
.rcx th{background:var(--mar);color:#fff;text-align:left;padding:4px 7px;font-size:11.5px;font-weight:600}
.rcx td{padding:3px 7px;border-bottom:1px solid var(--tint,#F1EDE2)}.rcx .r{text-align:right;font-variant-numeric:tabular-nums}.rcx th.r{text-align:right}
.rcx td.bad{color:var(--bad);font-weight:700}
.rcx .kv td:first-child{color:var(--mute,#56645F)}.rcx .kv td:last-child{text-align:right;font-weight:700}
.rcx svg text.v{font:bold 7px Arial;fill:#14211E}.rcx svg text.l{font:6.3px Arial;fill:#56645F}
.rcx .lgs{display:flex;flex-wrap:wrap;gap:3px 12px;margin:5px 0 2px}.rcx .lg{font-size:11px}.rcx .lg i{display:inline-block;width:9px;height:9px;margin-right:4px;border-radius:2px}
.rcx .key{display:flex;gap:12px;font-size:11px;color:var(--mute,#56645F);flex-wrap:wrap}.rcx .key i{display:inline-block;width:9px;height:9px;margin-right:4px;border-radius:2px}
.rcx .muted{color:var(--mut)}
@media(max-width:620px){.rcx .g2{grid-template-columns:1fr}.rcx .parts{grid-template-columns:1fr}}
@media print{
  .rcx .pgb{break-after:page}
  .rcx .rcpk,.rcx .bar{display:none!important}
  .rcx .card{box-shadow:none;border:0;max-width:none;padding:0}
  .rcx .bx,.rcx table{break-inside:avoid}
  @page{size:A4;margin:11mm}
}`;

// ---- 3-language labels ----
const T = {
  title: { en: 'Report cards', hi: 'रिपोर्ट कार्ड', bn: 'রিপোর্ট কার্ড' },
  lead: { en: 'Pick what to open. Download or share as PDF.', hi: 'क्या खोलें चुनिए। PDF डाउनलोड या शेयर करें।', bn: 'কী খুলবেন বাছুন। PDF ডাউনলোড বা শেয়ার করুন।' },
  internal: { en: 'Internal use', hi: 'इंटरनल यूज़', bn: 'ইন্টারনাল ইউজ' },
  internalS: { en: 'Full detail for us — rank, share, plan, dues.', hi: 'हमारे लिए पूरा ब्योरा — रैंक, हिस्सा, प्लान, बकाया।', bn: 'আমাদের জন্য পূর্ণ বিবরণ — র‍্যাঙ্ক, শেয়ার, প্ল্যান, বকেয়া।' },
  agent: { en: 'Agent', hi: 'एजेंट', bn: 'এজেন্ট' },
  agentS: { en: "An agent's own customers, monthly.", hi: 'एजेंट के अपने कस्टमर, मंथली।', bn: 'এজেন্টের নিজের কাস্টমার, মাসিক।' },
  customer: { en: 'Customer', hi: 'कस्टमर', bn: 'কাস্টমার' },
  customerS: { en: 'A copy to share with the customer — their data only.', hi: 'कस्टमर को देने की कॉपी — सिर्फ़ उनका डेटा।', bn: 'কাস্টমারকে দেওয়ার কপি — শুধু তাদের ডেটা।' },
  searchC: { en: 'Search a customer…', hi: 'कस्टमर खोजें…', bn: 'কাস্টমার খুঁজুন…' },
  searchA: { en: 'Search an agent…', hi: 'एजेंट खोजें…', bn: 'এজেন্ট খুঁজুন…' },
  back: { en: '← Back', hi: '← वापस', bn: '← ফিরে' },
  pdf: { en: 'Download PDF', hi: 'PDF डाउनलोड', bn: 'PDF ডাউনলোড' },
  loading: { en: 'Loading…', hi: 'लोड हो रहा है…', bn: 'লোড হচ্ছে…' },
  netSale: { en: 'Net sale', hi: 'नेट बिक्री', bn: 'নেট বিক্রি' },
  growth: { en: 'Growth', hi: 'ग्रोथ', bn: 'গ্রোথ' },
  returns: { en: 'Returns', hi: 'रिटर्न', bn: 'রিটার্ন' },
  payment: { en: 'Payment', hi: 'पेमेंट', bn: 'পেমেন্ট' },
  regular: { en: 'Regular buying', hi: 'नियमित खरीद', bn: 'নিয়মিত কেনা' },
  days: { en: 'days', hi: 'दिन', bn: 'দিন' },
  dues: { en: 'Money to collect', hi: 'वसूलने का पैसा', bn: 'আদায়যোগ্য টাকা' },
  yourAcct: { en: 'Your account', hi: 'आपका खाता', bn: 'আপনার হিসাব' },
  yearly: { en: 'Sales year by year (₹ lakh)', hi: 'साल दर साल बिक्री (₹ लाख)', bn: 'বছরে বছরে বিক্রি (₹ লাখ)' },
  last12: { en: 'Last 12 months — net sale', hi: 'पिछले 12 महीने — नेट बिक्री', bn: 'গত ১২ মাস — নেট বিক্রি' },
  topDesigns: { en: 'Top designs', hi: 'टॉप डिज़ाइन', bn: 'টপ ডিজাইন' },
  sizesCols: { en: 'Sizes and colours', hi: 'साइज़ और रंग', bn: 'সাইজ ও রঙ' },
  bought: { en: 'Bought', hi: 'खरीदा', bn: 'কিনেছে' },
  back2: { en: 'Back', hi: 'वापस', bn: 'ফেরত' },
  howBuy: { en: 'How they buy', hi: 'कैसे खरीदते हैं', bn: 'কীভাবে কেনে' },
  bestMonths: { en: 'Best months', hi: 'सबसे अच्छे महीने', bn: 'সেরা মাস' },
  newRepeat: { en: 'New vs repeat designs', hi: 'नए बनाम दोहराए डिज़ाइन', bn: 'নতুন বনাম পুনরাবৃত্ত ডিজাইন' },
  priceBand: { en: 'Price band', hi: 'कीमत बैंड', bn: 'দামের ব্যান্ড' },
  size: { en: 'Size', hi: 'साइज़', bn: 'সাইজ' }, colour: { en: 'Colour', hi: 'रंग', bn: 'রঙ' },
  rank: { en: 'Rank', hi: 'रैंक', bn: 'র‍্যাঙ্ক' }, share: { en: 'share of Ruh sales', hi: 'रुह बिक्री में हिस्सा', bn: 'রুহ বিক্রিতে অংশ' },
  customers: { en: 'customers', hi: 'कस्टमर', bn: 'কাস্টমার' },
  thisMonth: { en: 'This month', hi: 'इस महीने', bn: 'এই মাসে' },
  lastYr: { en: 'Same month last yr', hi: 'पिछले साल यही महीना', bn: 'গত বছর একই মাস' },
  net12: { en: 'Net 12 months', hi: 'नेट 12 महीने', bn: 'নেট ১২ মাস' },
  idle: { en: 'idle', hi: 'सुस्त', bn: 'নিষ্ক্রিয়' },
  mom: { en: 'MoM', hi: 'महीना-दर-महीना', bn: 'মাসে মাসে' }, yoy: { en: 'YoY', hi: 'साल-दर-साल', bn: 'বছরে বছরে' },
  book: { en: "Agent's book", hi: 'एजेंट का बुक', bn: 'এজেন্টের বুক' },
  nw: { en: 'New', hi: 'नया', bn: 'নতুন' },
  netFy: { en: 'Net FY', hi: 'नेट FY', bn: 'নেট FY' },
  best: { en: 'Best customers', hi: 'सबसे अच्छे कस्टमर', bn: 'সেরা কাস্টমার' },
  chase: { en: 'To revive', hi: 'दोबारा जगाएँ', bn: 'আবার জাগান' },
  od: { en: 'overdue', hi: 'ओवरड्यू', bn: 'বকেয়া' },
  idleD: { en: 'idle', hi: 'सुस्त', bn: 'নিষ্ক্রিয়' },
};

// ---- chart helpers (inline SVG) ----
function barsYears(years) {
  const mx = Math.max(1, ...years.map((y) => Math.abs(y.net)));
  let s = '';
  years.forEach((y, i) => {
    const x = 12 + i * 78, h = 84 * Math.abs(y.net) / mx, col = i >= years.length - 1 ? '#E6EFE9' : '#0F3B33';
    s += `<rect x="${x}" y="${(100 - h).toFixed(1)}" width="52" height="${h.toFixed(1)}" fill="${col}" rx="2"/>`
      + `<text x="${x + 26}" y="${(96 - h).toFixed(1)}" text-anchor="middle" class="v">${fmtNum(Math.round(y.net / 1e5 * 10) / 10)}</text>`
      + `<text x="${x + 26}" y="113" text-anchor="middle" class="l">${esc(y.yr)}</text>`;
  });
  return `<svg viewBox="0 0 ${12 + years.length * 78} 120" width="100%" height="76">${s}</svg>`;
}
function barsMonths(m12) {
  const vals = m12.flatMap((m) => [m.ty, m.ly]);
  const mx = Math.max(1, ...vals), mn = Math.min(0, ...vals), W = 340, top = 8, bot = 104;
  const z = top + (bot - top) * mx / (mx - mn || 1), sc = (bot - top) / (mx - mn || 1);
  let s = `<line x1="4" x2="${W - 4}" y1="${z.toFixed(1)}" y2="${z.toFixed(1)}" stroke="#A9B2AD" stroke-width=".6"/>`;
  const step = (W - 14) / m12.length;
  m12.forEach((m, i) => {
    const x = 8 + i * step;
    [[m.ly, '#E6EFE9'], [m.ty, '#0F3B33']].forEach(([v, col], j) => {
      const h = Math.abs(v) * sc, y = v >= 0 ? z - h : z;
      s += `<rect x="${(x + j * (step / 2.4)).toFixed(1)}" y="${y.toFixed(1)}" width="${(step / 2.6).toFixed(1)}" height="${Math.max(h, .6).toFixed(1)}" fill="${col}" rx="1"/>`;
    });
    s += `<text x="${(x + step / 3).toFixed(1)}" y="118" text-anchor="middle" class="l">${esc((m.ym || '').slice(5))}</text>`;
  });
  return `<svg viewBox="0 0 ${W} 126" width="100%" height="76">${s}</svg>`;
}
function ageBar(du) {
  const parts = [[L({ en: '0–30 days', hi: '0–30 दिन', bn: '০–৩০ দিন' }), du.d0, '#1B6E45'], [L({ en: '31–60', hi: '31–60', bn: '৩১–৬০' }), du.d30, '#A5803F'], [L({ en: '61–90', hi: '61–90', bn: '৬১–৯০' }), du.d60, '#A5803F'], [L({ en: 'Over 90', hi: '90 से ऊपर', bn: '৯০-এর বেশি' }), du.d90, '#A8322A']];
  const tot = Math.max(1, du.total); let x = 0, s = '', lg = '';
  parts.forEach(([lab, v, col]) => { const w = 330 * (v || 0) / tot; if (w > 0) s += `<rect x="${x.toFixed(1)}" y="2" width="${w.toFixed(1)}" height="15" fill="${col}"/>`; x += w; if (v > 0) lg += `<span class="lg"><i style="background:${col}"></i>${lab}: ${money(v)}</span>`; });
  return `<svg viewBox="0 0 330 19" width="100%">${s}</svg><div class="lgs">${lg}</div>`;
}
function miniBars(rows, labk, valk, mx) {
  const m = mx || Math.max(1, ...rows.map((r) => r[valk] || 0));
  return rows.map((r) => `<div style="display:flex;align-items:center;gap:8px;margin:3px 0"><span style="width:90px;font-size:12px" class="muted">${esc(r[labk])}</span><span style="flex:1;height:8px;background:var(--tint,#F1EDE2);border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:${(100 * (r[valk] || 0) / m).toFixed(0)}%;background:var(--maroon,#0F3B33)"></i></span><b style="width:50px;text-align:right;font-size:12px">${fmtNum(r[valk])}</b></div>`).join('');
}

// ---- tone by the fixed limits ----
const toneGrowth = (g) => g == null ? '' : g >= 10 ? 'good' : g >= 0 ? 'warn' : 'bad';
const toneRet = (r) => r == null ? '' : r < 10 ? 'good' : r <= 15 ? 'warn' : 'bad';
const tonePay = (p) => p == null ? '' : p <= 45 ? 'good' : p <= 75 ? 'warn' : 'bad';
const toneIdle = (dd) => dd == null ? '' : dd <= 30 ? 'good' : dd <= 60 ? 'warn' : 'bad';

function tile(name, val, sub, tone) {
  return `<div class="t ${tone || ''}"><div class="tn">${esc(name)}</div><div class="tv">${val}</div><div class="ts">${sub || ''}</div></div>`;
}

// ---- CUSTOMER card (copy: 'internal' | 'customer') ----
function custCard(d, copy, logo) {
  const b = d.boxes || {}, g = d.growth || {}, du = d.dues || {}, inn = d.internal || {};
  const grow = g.net_td_ly > 0 ? Math.round((g.net_td / g.net_td_ly - 1) * 100) : null;
  const idle = b.last_order ? Math.round(((d.as_on ? new Date(d.as_on).getTime() : Date.now()) - new Date(b.last_order)) / 864e5) : null;
  const internal = copy === 'internal';
  const pb = d.price_band || {};
  const tiles = [
    tile(L(T.netSale), lakh(b.net_ytd), internal ? `${L(T.rank)} #${inn.rank} · ${pct(inn.share_pct)} ${L(T.share)}` : L({ en: 'your purchases after returns, this year', hi: 'रिटर्न के बाद आपकी खरीद, इस साल', bn: 'রিটার্নের পর আপনার কেনা, এ বছর' }), 'good'),
    tile(L(T.growth), grow == null ? '—' : (grow > 0 ? '+' : '') + grow + '%', L({ en: 'vs same months last year', hi: 'पिछले साल इन्हीं महीनों से', bn: 'গত বছর একই মাসের তুলনায়' }), toneGrowth(grow)),
    tile(L(T.returns), pct(b.ret_pct), `${money(b.ret_ytd)} ${L(T.back2).toLowerCase()}` + (internal ? ` · ${L({ en: 'co. avg', hi: 'कंपनी औसत', bn: 'কোম্পানি গড়' })} ${pct(inn.co_ret_pct)}` : ''), toneRet(b.ret_pct)),
    tile(L(T.payment), (b.pay_days == null ? '—' : fmtNum(b.pay_days) + ' ' + L(T.days)), (internal ? L({ en: 'average time to pay · credit days: ____', hi: 'पैसा देने में औसत समय · क्रेडिट दिन: ____', bn: 'টাকা দিতে গড় সময় · ক্রেডিট দিন: ____' }) : L({ en: 'average time to pay', hi: 'पैसा देने में औसत समय', bn: 'টাকা দিতে গড় সময়' })), tonePay(b.pay_days)),
    tile(L(T.regular), (idle == null ? '—' : fmtNum(idle) + ' ' + L(T.days)), L({ en: 'since last bill', hi: 'पिछले बिल से', bn: 'শেষ বিলের পর' }) + (b.last_order ? ' (' + fmtDate(b.last_order) + ')' : ''), toneIdle(idle)),
  ].join('');
  const years = barsYears(d.years || []);
  const months = barsMonths(d.months12 || []);
  const topd = (d.top_designs || []).slice(0, 6).map((x) => `<tr><td>#${esc(x.design)}</td><td class="r">${fmtNum(x.qty)}</td><td class="r">${money(x.amt)}</td></tr>`).join('');
  const szMx = Math.max(1, ...(d.sizes_bought || []).map((x) => x.qty));
  const sizes = (d.sizes_bought || []).map((x) => { const r = (d.sizes_ret || []).find((y) => y.size === x.size); const rq = r ? r.qty : 0; const bad = rq >= 0.3 * x.qty; return `<tr><td>${esc(x.size)}</td><td style="width:30%"><svg viewBox="0 0 100 8" width="100%" height="9"><rect x="0" y="1" width="${(100 * x.qty / szMx).toFixed(0)}" height="6" fill="#E6EFE9" rx="1"/><rect x="0" y="1" width="${(100 * rq / szMx).toFixed(0)}" height="6" fill="#0F3B33" rx="1"/></svg></td><td class="r">${fmtNum(x.qty)}</td><td class="r ${bad ? 'bad' : ''}">${fmtNum(rq)}</td></tr>`; }).join('');
  const cols = (d.colours_bought || []).slice(0, 6).map((x) => { const r = (d.colours_ret || []).find((y) => y.colour === x.colour); const rq = r ? r.qty : 0; const bad = rq >= 0.3 * x.qty; return `<tr><td>${esc(x.colour)}</td><td class="r">${fmtNum(x.qty)}</td><td class="r ${bad ? 'bad' : ''}">${fmtNum(rq)}</td></tr>`; }).join('');
  const bm = (d.best_months || []).map((x) => esc((x.ym || '').slice(5))).join(', ');
  const acctTitle = (internal ? `${L(T.dues)}: ${money(du.total)}` : `${L(T.yourAcct)}: ${money(du.total)}`) + `<small style="font-weight:400;color:var(--mute,#56645F)">${duesNote(d)}</small>`;
  const badge = internal ? '<span class="badge int">INTERNAL USE</span>' : '<span class="badge cus">CUSTOMER COPY</span>';
  const h1 = internal ? L({ en: 'Customer report card', hi: 'कस्टमर रिपोर्ट कार्ड', bn: 'কাস্টমার রিপোর্ট কার্ড' }) : L({ en: 'Your year with Ruh', hi: 'रुह के साथ आपका साल', bn: 'রুহের সাথে আপনার বছর' });
  const p = d.party || {};
  return `<div class="card rcx-card"><div class="hd"><img src="${logo}" alt=""><div><h1>${h1}</h1><div class="s">${L({ en: 'amounts in ₹, before GST', hi: 'राशि ₹ में, GST से पहले', bn: 'পরিমাণ ₹-তে, GST-র আগে' })}${d.as_on ? ` · ${L({ en: 'as on', hi: 'एज ऑन', bn: 'এজ অন' })} ${fmtDate(d.as_on)}` : ''}</div></div>${badge}</div>
  <div class="idr"><div class="f"><b>${internal ? L(T.customer) : L({ en: 'Prepared for', hi: 'के लिए', bn: 'জন্য' })}</b><span class="nm">${esc(p.name || '')}</span></div>
    <div class="f"><b>${L({ en: 'City', hi: 'शहर', bn: 'শহর' })}</b>${esc(p.city || '—')}</div>
    ${internal ? `<div class="f"><b>${L({ en: 'Channel · agent', hi: 'चैनल · एजेंट', bn: 'চ্যানেল · এজেন্ট' })}</b>${esc(p.channel || '—')} · ${esc(p.agent || '____')}</div><div class="grade">${esc(p.grade || '—')}<small>${L({ en: 'grade', hi: 'ग्रेड', bn: 'গ্রেড' })}</small></div>` : ''}</div>
  <div class="tiles">${tiles}</div>
  <div class="g2"><div class="bx"><h2>${internal ? L(T.yearly) : L({ en: 'Your purchases year by year (₹ lakh)', hi: 'साल दर साल आपकी खरीद (₹ लाख)', bn: 'বছরে বছরে আপনার কেনা (₹ লাখ)' })}</h2>${years}<div class="nt">${L({ en: '23-24 & 24-25 from Tally (not verified). This year is to date.', hi: '23-24 और 24-25 Tally से (असत्यापित)। इस साल अब तक।', bn: '২৩-২৪ ও ২৪-২৫ Tally থেকে (অযাচাই)। এ বছর আজ পর্যন্ত।' })}</div></div>
    <div class="bx"><h2>${L(T.last12)}</h2>${months}<div class="key"><span><i style="background:var(--maroon-soft,#E6EFE9)"></i>${L({ en: 'last year', hi: 'पिछला साल', bn: 'গত বছর' })}</span><span><i style="background:var(--maroon,#0F3B33)"></i>${L({ en: 'this year', hi: 'इस साल', bn: 'এ বছর' })}</span><span>${L({ en: 'below line = more returns', hi: 'रेखा के नीचे = ज़्यादा रिटर्न', bn: 'রেখার নিচে = বেশি রিটার্ন' })}</span></div></div></div>
  <div class="g2"><div class="bx"><h2>${acctTitle}</h2>${ageBar(du)}${internal ? `<table class="kv"><tr><td>${L({ en: 'Credit days agreed', hi: 'तय क्रेडिट दिन', bn: 'নির্ধারিত ক্রেডিট দিন' })}</td><td>____</td></tr></table>` : ''}</div>
    <div class="bx"><h2>${L(T.topDesigns)}</h2><table><tr><th>${L({ en: 'Design', hi: 'डिज़ाइन', bn: 'ডিজাইন' })}</th><th class="r">${L({ en: 'Pcs', hi: 'पीस', bn: 'পিস' })}</th><th class="r">${L({ en: 'Billed ₹', hi: 'बिल ₹', bn: 'বিল ₹' })}</th></tr>${topd}</table><div class="nt">${fmtNum(d.designs)} ${L({ en: 'designs this year', hi: 'डिज़ाइन इस साल', bn: 'ডিজাইন এ বছর' })}</div></div></div>
  <div class="bx"><h2>${L(T.sizesCols)} — ${internal ? L({ en: 'their buying', hi: 'उनकी खरीद', bn: 'তাদের কেনা' }) : L({ en: 'your buying', hi: 'आपकी खरीद', bn: 'আপনার কেনা' })}</h2>
    <div class="g2"><table><tr><th>${L(T.size)}</th><th></th><th class="r">${L(T.bought)}</th><th class="r">${L(T.back2)}</th></tr>${sizes}</table>
    <table><tr><th>${L(T.colour)}</th><th class="r">${L(T.bought)}</th><th class="r">${L(T.back2)}</th></tr>${cols}</table></div>
    <div class="nt">${L({ en: 'Red = 30%+ of the pieces came back.', hi: 'लाल = 30%+ पीस वापस आए।', bn: 'লাল = ৩০%+ পিস ফেরত।' })}</div></div>
  <div class="bx"><h2>${internal ? L(T.howBuy) : L({ en: 'How you buy', hi: 'आप कैसे खरीदते हैं', bn: 'আপনি কীভাবে কেনেন' })}</h2><div class="g2"><div><b>${L(T.bestMonths)}</b><div class="nt">${bm || '—'}</div></div>
    <div><b>${L(T.newRepeat)}</b><div style="font-size:16px;font-weight:700;color:var(--maroon,#0F3B33)">${fmtNum(d.new_designs)} ${L(T.nw).toLowerCase()} · ${fmtNum((d.designs || 0) - (d.new_designs || 0))} ${L({ en: 'repeat', hi: 'दोबारा', bn: 'পুনরায়' })}</div></div></div>
    <div class="nt">${L(T.priceBand)}: ${money(pb.lo)} – ${money(pb.hi)} (${L({ en: 'avg', hi: 'औसत', bn: 'গড়' })} ${money(pb.av)})</div></div>
  ${internal ? `<div class="bx"><h2>${L({ en: 'What to do', hi: 'क्या करें', bn: 'কী করতে হবে' })}</h2><ul style="margin:0;padding-left:16px;font-size:12.5px"><li>${money((du.d60 || 0) + (du.d90 || 0))} ${L({ en: 'is older than 60 days — collect before the next dispatch.', hi: '60 दिन से पुराना — अगली डिस्पैच से पहले वसूलें।', bn: '৬০ দিনের বেশি পুরনো — পরের ডিসপ্যাচের আগে আদায় করুন।' })}</li>${grow != null && grow < 0 ? `<li>${L({ en: 'Sales are', hi: 'बिक्री', bn: 'বিক্রি' })} ${Math.abs(grow)}% ${L({ en: 'below last year — call before the season.', hi: 'पिछले साल से कम — सीज़न से पहले कॉल करें।', bn: 'গত বছরের চেয়ে কম — সিজনের আগে কল করুন।' })}</li>` : ''}</ul><div class="nt">${L({ en: 'Blanks (____) are not in the app yet.', hi: 'खाली (____) अभी ऐप में नहीं हैं।', bn: 'ফাঁকা (____) এখনো অ্যাপে নেই।' })}</div></div>` : `<div class="bx"><div class="nt">${L({ en: 'Thank you for your business. Tell us if a figure looks wrong.', hi: 'आपके व्यापार के लिए धन्यवाद। कोई आँकड़ा गलत लगे तो बताइए।', bn: 'আপনার ব্যবসার জন্য ধন্যবাদ। কোনো সংখ্যা ভুল মনে হলে জানাবেন।' })}</div></div>`}
  </div>`;
}

// ---- COMPANY card ----
function companyCard(d, logo) {
  const b = d.boxes || {}, g = d.growth || {}, c = d.cmp || {};
  const grow = g.net_td_ly > 0 ? Math.round((g.net_td / g.net_td_ly - 1) * 100) : null;
  const tiles = [
    tile(L(T.netSale), fmtMoney(b.net_ytd, { short: true }), L({ en: 'this year to date', hi: 'इस साल अब तक', bn: 'এ বছর আজ পর্যন্ত' }), 'good'),
    tile(L(T.growth), grow == null ? '—' : (grow > 0 ? '+' : '') + grow + '%', L({ en: 'vs same period last year', hi: 'पिछले साल इसी अवधि से', bn: 'গত বছর একই সময়ের তুলনায়' }), toneGrowth(grow)),
    tile(L(T.returns), pct(b.ret_pct), `${fmtMoney(b.ret_ytd, { short: true })} ${L(T.back2).toLowerCase()}`, toneRet(b.ret_pct)),
    tile(L(T.customers), fmtNum(b.customers), L({ en: 'billed this year', hi: 'इस साल बिल हुए', bn: 'এ বছর বিল হয়েছে' }), ''),
    tile(L(T.dues), fmtMoney(d.dues_total, { short: true }), L({ en: 'to collect', hi: 'वसूलना है', bn: 'আদায় করতে হবে' }) + duesNote(d), 'bad'),
  ].join('');
  const cmpRow = (lab, bo, re) => `<tr><td>${lab}</td><td class="r">${money(bo)}</td><td class="r">${money(re)}</td><td class="r">${money((bo || 0) - (re || 0))}</td></tr>`;
  const top = (d.top_customers || []).map((x, i) => `<tr><td>${i + 1}. ${esc(x.name || x.party_key)}</td><td class="r">${fmtNum(x.qty)}</td><td class="r">${money(x.net)}</td><td class="r">${money(x.dues)}</td></tr>`).join('');
  return `<div class="card rcx-card"><div class="hd"><img src="${logo}" alt=""><div><h1>${L({ en: 'Company report', hi: 'कंपनी रिपोर्ट', bn: 'কোম্পানি রিপোর্ট' })}</h1><div class="s">${L({ en: 'amounts in ₹, before GST', hi: 'राशि ₹ में, GST से पहले', bn: 'পরিমাণ ₹-তে, GST-র আগে' })}${d.as_on ? ` · ${L({ en: 'as on', hi: 'एज ऑन', bn: 'এজ অন' })} ${fmtDate(d.as_on)}` : ''}</div></div><span class="badge int">INTERNAL USE</span></div>
  <div class="tiles">${tiles}</div>
  <div class="g2"><div class="bx"><h2>${L(T.yearly)}</h2>${barsYears(d.years || [])}</div>
    <div class="bx"><h2>${L(T.last12)}</h2>${barsMonths(d.months12 || [])}<div class="key"><span><i style="background:var(--maroon-soft,#E6EFE9)"></i>${L({ en: 'last year', hi: 'पिछला साल', bn: 'গত বছর' })}</span><span><i style="background:var(--maroon,#0F3B33)"></i>${L({ en: 'this year', hi: 'इस साल', bn: 'এ বছর' })}</span></div></div></div>
  <div class="bx"><h2>${L({ en: 'Bought vs returned', hi: 'खरीद बनाम रिटर्न', bn: 'কেনা বনাম রিটার্ন' })}</h2><table><tr><th></th><th class="r">${L(T.bought)}</th><th class="r">${L(T.back2)}</th><th class="r">${L(T.netSale)}</th></tr>
    ${cmpRow(L({ en: 'Last 12 months', hi: 'पिछले 12 महीने', bn: 'গত ১২ মাস' }), c.last12_b, c.last12_r)}${cmpRow(L({ en: 'This year to date', hi: 'इस साल अब तक', bn: 'এ বছর আজ পর্যন্ত' }), c.ty_b, c.ty_r)}${cmpRow(L({ en: 'Last year to date', hi: 'पिछला साल अब तक', bn: 'গত বছর আজ পর্যন্ত' }), c.ly_b, c.ly_r)}</table></div>
  <div class="bx"><h2>${L({ en: 'Top customers', hi: 'टॉप कस्टमर', bn: 'টপ কাস্টমার' })}</h2><table><tr><th>${L(T.customer)}</th><th class="r">${L({ en: 'Pieces', hi: 'पीस', bn: 'পিস' })}</th><th class="r">${L(T.netSale)}</th><th class="r">${L(T.dues)}</th></tr>${top}</table></div></div>`;
}

// ---- AGENT card (client-wise monthly) ----
function agentCard(d, logo) {
  const t = d.totals || {};
  const growP = (cur, prev) => (prev > 0) ? Math.round((cur - prev) / prev * 100) : null;
  const upDown = (cur, prev) => (cur || 0) > (prev || 0) ? 1 : ((cur || 0) < (prev || 0) ? -1 : 0);
  const fyg = growP(t.net_fy, t.net_fy_ly);
  const mg = growP(t.net_tm, t.net_lym);
  const gBadge = (g, ud) => g != null ? `<b style="font-size:15px;color:${g >= 0 ? '#1B6E45' : '#A8322A'}">${(g > 0 ? '+' : '') + g}%</b> ` : (ud ? `<b style="font-size:15px;color:${ud > 0 ? '#1B6E45' : '#A8322A'}">${ud > 0 ? '▲ ' + L({ en: 'up', hi: 'बढ़ा', bn: 'বেড়েছে' }) : '▼ ' + L({ en: 'down', hi: 'घटा', bn: 'কমেছে' })}</b> ` : '');
  const gTone = (g, ud) => g != null ? (g >= 0 ? 'good' : 'bad') : (ud > 0 ? 'good' : (ud < 0 ? 'bad' : ''));
  const vsLast = L({ en: 'vs last yr', hi: 'पिछले साल से', bn: 'গত বছরের তুলনায়' });
  const tiles = [
    tile(L(T.customers), fmtNum(t.customers), `${fmtNum(t.selling_12m)} ${L({ en: 'bought in 12m', hi: '12म में खरीदे', bn: '১২ম-এ কিনেছে' })}`, ''),
    tile(L({ en: 'This FY (net)', hi: 'इस FY (नेट)', bn: 'এই FY (নেট)' }), fmtMoney(t.net_fy, { short: true }), `${gBadge(fyg, upDown(t.net_fy, t.net_fy_ly))}${vsLast} ${fmtMoney(t.net_fy_ly, { short: true })}`, gTone(fyg, upDown(t.net_fy, t.net_fy_ly))),
    tile(L(T.thisMonth), fmtMoney(t.net_tm, { short: true }), `${gBadge(mg, upDown(t.net_tm, t.net_lym))}${vsLast} ${fmtMoney(t.net_lym, { short: true })}`, gTone(mg, upDown(t.net_tm, t.net_lym))),
    tile(L(T.dues), fmtMoney(t.dues, { short: true }), L({ en: 'to collect', hi: 'वसूलना है', bn: 'আদায় করতে হবে' }) + duesNote(d), 'bad'),
    tile(L(T.idle), fmtNum(t.idle_60), L({ en: 'idle customers', hi: 'सुस्त कस्टमर', bn: 'নিষ্ক্রিয় কাস্টমার' }), toneIdle(t.idle_60 > 0 ? 61 : 0)),
  ].join('');
  const gCell = (cur, prev) => { const v = (prev > 0) ? Math.round((cur - prev) / prev * 100) : null; return v == null ? `<td class="r muted">—</td>` : `<td class="r" style="color:${v >= 0 ? '#1B6E45' : '#A8322A'}">${(v > 0 ? '+' : '') + v}%</td>`; };
  const rows = (d.clients || []).map((x) => `<tr${x.party_key ? ` data-ck="${esc(x.party_key)}" style="cursor:pointer"` : ''}><td class="r">${x.rnk}</td><td style="min-width:150px">${esc(x.name)}</td><td class="r">${money(x.net_tm)}</td><td class="r">${money(x.net_lym)}</td>${gCell(x.net_tm, x.net_lym)}<td class="r b">${money(x.net_fy)}</td><td class="r">${money(x.net_fy_ly)}</td>${gCell(x.net_fy, x.net_fy_ly)}<td class="r ${x.ret_pct_fy > 15 ? 'bad' : ''}">${pct(x.ret_pct_fy)}</td><td class="r">${money(x.dues)}</td><td class="r ${x.pay_days != null && x.pay_days > 75 ? 'bad' : ''}">${x.pay_days == null ? '—' : fmtNum(x.pay_days)}</td><td class="r ${x.idle_days > 60 ? 'bad' : ''}">${x.idle_days == null ? '—' : fmtNum(x.idle_days)}</td></tr>`).join('');
  const sumOf = (k) => (d.clients || []).reduce((a, x) => a + Number(x[k] || 0), 0);
  const totRow = (d.clients || []).length ? `<tr style="font-weight:700;background:var(--ivory,#F6F2E8)"><td></td><td>${L({ en: 'Total', hi: 'कुल', bn: 'মোট' })}</td><td class="r">${money(sumOf('net_tm'))}</td><td class="r">${money(sumOf('net_lym'))}</td>${gCell(sumOf('net_tm'), sumOf('net_lym'))}<td class="r">${money(sumOf('net_fy'))}</td><td class="r">${money(sumOf('net_fy_ly'))}</td>${gCell(sumOf('net_fy'), sumOf('net_fy_ly'))}<td class="r">${t.ret_pct_fy == null ? '' : pct(t.ret_pct_fy)}</td><td class="r">${money(sumOf('dues'))}</td><td></td><td></td></tr>` : '';
  const payHdr = L({ en: 'Pay days', hi: 'भुगतान दिन', bn: 'পেমেন্ট দিন' });
  const idleHdr = L({ en: 'Idle', hi: 'सुस्त', bn: 'নিষ্ক্রিয়' });
  const bestTbl = (arr) => arr.length ? `<table><tr><th>${L(T.customer)}</th><th class="r">${L(T.netSale)}</th><th class="r">${L(T.returns)}</th></tr>` + arr.map((x) => `<tr><td>${esc(x.name)}</td><td class="r" style="color:var(--green,#1B6E45);font-weight:700;white-space:nowrap">${money(x.net_fy)}</td><td class="r" style="white-space:nowrap">${pct(x.ret_pct_12)}</td></tr>`).join('') + `</table>` : `<div class="muted">—</div>`;
  const chaseTbl = (arr) => arr.length ? `<table><tr><th>${L(T.customer)}</th><th class="r">${L(T.netSale)}</th><th class="r">${idleHdr}</th></tr>` + arr.map((x) => `<tr><td>${esc(x.name)}</td><td class="r" style="color:var(--red,#A8322A);font-weight:700;white-space:nowrap">${money(x.net_fy)}</td><td class="r" style="white-space:nowrap">${x.idle_days == null ? '—' : fmtNum(x.idle_days) + 'd'}</td></tr>`).join('') + `</table>` : `<div class="muted">—</div>`;
  const allBest = d.best || [], allChase = (d.chase || []).filter((x) => x.idle_days > 60);
  return `<div class="card rcx-card"><div class="hd"><img src="${logo}" alt=""><div><h1>${esc(d.agent || '')} — ${L({ en: 'monthly', hi: 'मंथली', bn: 'মাসিক' })}</h1><div class="s">${L({ en: 'his customers · amounts in ₹, before GST', hi: 'उसके कस्टमर · राशि ₹ में, GST से पहले', bn: 'তার কাস্টমার · পরিমাণ ₹-তে, GST-র আগে' })}${d.as_on ? ` · ${L({ en: 'as on', hi: 'एज ऑन', bn: 'এজ অন' })} ${fmtDate(d.as_on)}` : ''}</div></div><span class="badge agt">AGENT</span></div>
  <div class="tiles">${tiles}</div>
  <div class="g2"><div class="bx"><h2>${L(T.best)}</h2>${bestTbl(allBest.slice(0, 10))}</div><div class="bx"><h2>${L(T.chase)}</h2>${chaseTbl(allChase.slice(0, 10))}</div></div>
  <div class="bx"><h2>${L({ en: 'Customer by customer', hi: 'कस्टमर दर कस्टमर', bn: 'কাস্টমার ধরে ধরে' })}</h2><div style="overflow-x:auto"><table data-xl="1"><tr><th class="r">#</th><th>${L(T.customer)}</th><th class="r">${L(T.thisMonth)}</th><th class="r">${L({ en: 'Same mth last yr', hi: 'वही माह पिछला साल', bn: 'একই মাস গত বছর' })}</th><th class="r">${L({ en: 'Mth growth', hi: 'माह ग्रोथ', bn: 'মাস গ্রোথ' })}</th><th class="r">${L({ en: 'Net this FY', hi: 'नेट इस FY', bn: 'নেট এই FY' })}</th><th class="r">${L({ en: 'Net last FY', hi: 'नेट पिछला FY', bn: 'নেট গত FY' })}</th><th class="r">${L({ en: 'FY growth', hi: 'FY ग्रोथ', bn: 'FY গ্রোথ' })}</th><th class="r">${L(T.returns)}</th><th class="r">${L(T.dues)}</th><th class="r">${payHdr}</th><th class="r">${L({ en: 'Last buy', hi: 'पिछली खरीद', bn: 'শেষ কেনা' })}</th></tr>${rows}${totRow}</table></div>
  <div class="nt">${L({ en: "Ranked by net sale. Tap a customer to open the card.", hi: 'नेट बिक्री से रैंक। कार्ड खोलने के लिए कस्टमर दबाएँ।', bn: 'নেট বিক্রিতে র‍্যাঙ্ক। কার্ড খুলতে কাস্টমারে চাপুন।' })}</div></div></div>`;
}

// ---- shell ----
let INJECTED = false;
function inject() { if (INJECTED) return; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); INJECTED = true; }

export async function openReportCards(root, opts) {
  const rpc = opts.rpc, logo = opts.logo || '/ruh-logo.png';
  inject();
  const S = { part: null, lists: null, q: '', asOn: '' };
  const FY0 = '2026-04-01';
  const todayIso = () => { const n = new Date(); const p2 = (x) => String(x).padStart(2, '0'); return n.getFullYear() + '-' + p2(n.getMonth() + 1) + '-' + p2(n.getDate()); };
  root.innerHTML = `<div class="rcx keepcase"><div id="rcbody"></div></div>`;
  const body = root.querySelector('#rcbody');

  const pickScreen = () => {
    const on = (p) => S.part === p ? 'on' : '';
    return `<div class="rcpk"><p class="muted" style="margin:0 0 10px">${L(T.lead)}</p>
      <label style="display:flex;align-items:center;gap:10px;margin:0 0 12px;font-weight:600">${L({ en: 'Report as on', hi: 'रिपोर्ट किस तारीख तक', bn: 'রিপোর্ট কোন তারিখ পর্যন্ত' })}
        <input type="date" id="rcdate" data-nocalc class="srch" style="width:auto;min-width:160px;margin:0" min="${FY0}" max="${todayIso()}" value="${S.asOn || todayIso()}"></label>
      <div class="parts">
        <button class="part ${on('internal')}" data-p="internal"><span class="ic">🔒</span><b>${L(T.internal)}</b><small>${L(T.internalS)}</small></button>
        <button class="part ${on('agent')}" data-p="agent"><span class="ic">👤</span><b>${L(T.agent)}</b><small>${L(T.agentS)}</small></button>
        <button class="part ${on('customer')}" data-p="customer"><span class="ic">🛍️</span><b>${L(T.customer)}</b><small>${L(T.customerS)}</small></button>
      </div>
      <div id="rcsub"></div></div>`;
  };
  const subScreen = () => {
    if (!S.part) return '';
    if (S.part === 'internal') {
      // internal: company report + a customer internal card (pick a customer)
      return `<button class="btn p" id="coBtn" style="width:100%;margin:0 0 12px;text-align:left">${L({ en: '📊 Company report (whole business)', hi: '📊 कंपनी रिपोर्ट (पूरा बिज़नेस)', bn: '📊 কোম্পানি রিপোর্ট (পুরো ব্যবসা)' })}</button>
        <div class="muted" style="margin:6px 0">${L({ en: 'or open one customer (internal detail):', hi: 'या एक कस्टमर खोलें (इंटरनल ब्योरा):', bn: 'অথবা একটি কাস্টমার খুলুন (ইন্টারনাল বিবরণ):' })}</div>${custPicker()}`;
    }
    if (S.part === 'customer') return custPicker();
    if (S.part === 'agent') return agentPicker();
  };
  const custPicker = () => {
    const cs = ((S.lists && S.lists.customers) || []).filter((c) => !S.q || (c.name || '').toLowerCase().includes(S.q.toLowerCase())).slice(0, 60);
    return `<input class="srch" id="rcq" placeholder="${L(T.searchC)}" value="${esc(S.q)}">
      <div class="rclist">${cs.map((c) => `<div class="row" data-c="${esc(c.key)}"><span class="nm">${esc(c.name)}</span><span class="ci">${esc(c.city || '')}</span><span class="nt">${money(c.net)}</span></div>`).join('') || `<div class="row muted">${S.lists ? L({ en: 'No match', hi: 'कुछ नहीं मिला', bn: 'কিছু মেলেনি' }) : L(T.loading)}</div>`}</div>`;
  };
  const agentPicker = () => {
    const as = ((S.lists && S.lists.agents) || []).filter((a) => !S.q || (a.name || '').toLowerCase().includes(S.q.toLowerCase()));
    return `<button class="btn p" id="allAg" style="width:100%;margin:0 0 12px;text-align:left">${L({ en: '📅 All agents — last month end', hi: '📅 सभी एजेंट — पिछला महीना अंत', bn: '📅 সব এজেন্ট — গত মাসের শেষ' })}</button><input class="srch" id="rcq" placeholder="${L(T.searchA)}" value="${esc(S.q)}">
      <div class="rclist">${as.map((a) => `<div class="row" data-a="${esc(a.id)}"><span class="nm">${esc(a.name)}</span><span class="nt">${fmtNum(a.selling)} ${L(T.customers)}</span></div>`).join('') || `<div class="row muted">${S.lists ? L({ en: 'No match', hi: 'कुछ नहीं मिला', bn: 'কিছু মেলেনি' }) : L(T.loading)}</div>`}</div>`;
  };

  function drawPick() {
    body.innerHTML = pickScreen();
    const sub = body.querySelector('#rcsub'); if (sub) sub.innerHTML = subScreen();
    body.querySelectorAll('.part').forEach((el) => el.onclick = () => { S.part = el.dataset.p; S.q = ''; drawPick(); if (!S.lists) loadLists(); });
    const co = body.querySelector('#coBtn'); if (co) co.onclick = () => showCompany();
    const dt = body.querySelector('#rcdate'); if (dt) dt.onchange = () => { const v = dt.value, t = todayIso(); S.asOn = (!v || v >= t) ? '' : (v < FY0 ? FY0 : v); dt.value = S.asOn || t; };
    wirePickerRows();
  }
  function wirePickerRows() {
    const q = body.querySelector('#rcq'); if (q) q.oninput = () => { S.q = q.value; const sub = body.querySelector('#rcsub'); if (sub) { sub.innerHTML = subScreen(); wirePickerRows(); const q2 = body.querySelector('#rcq'); if (q2) { q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } } };
    body.querySelectorAll('[data-c]').forEach((el) => el.onclick = () => showCust(el.dataset.c, S.part === 'customer' ? 'customer' : 'internal'));
    body.querySelectorAll('[data-a]').forEach((el) => el.onclick = () => showAgent(el.dataset.a));
    const aa = body.querySelector('#allAg'); if (aa) aa.onclick = () => showAllAgents();
  }
  async function loadLists() { try { S.lists = await rpc('ruh_report_card_lists'); } catch { S.lists = { customers: [], agents: [] }; } if (!S.card) drawPick(); }

  function cardShell(inner, back) {
    const xl = inner.includes('data-xl="1"');
    const one = inner.split('rcx-card').length === 2;
    body.innerHTML = `<div class="bar"><button class="bk" id="rcback">${L(T.back)}</button><span class="sp"></span>${xl ? `<button class="btn" id="rcxl">Excel</button> ` : ''}${one ? `<button class="btn" id="rcwa">WhatsApp</button> ` : ''}<button class="btn p" id="rcpdf">${L(T.pdf)}</button></div><div id="rcwabox"></div><div class="rcx keepcase" id="rcdoc">${inner}</div>`;
    body.querySelector('#rcback').onclick = back || (() => { S.card = false; drawPick(); });
    body.querySelector('#rcpdf').onclick = () => printPage({ margin: '11mm 11mm 14mm' });
    const xb = body.querySelector('#rcxl'); if (xb) xb.onclick = () => {
      const csv = []; body.querySelectorAll('table[data-xl]').forEach((tb) => { const h = tb.closest('.card') && tb.closest('.card').querySelector('h1'); if (h) csv.push('"' + h.textContent.trim() + '"'); tb.querySelectorAll('tr').forEach((tr) => csv.push([...tr.children].map((c) => '"' + c.textContent.replace(/"/g, '""').trim() + '"').join(','))); csv.push(''); });
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'Ruh agent report ' + (S.asOn || todayIso()) + '.csv'; a.click();
    };
    body.querySelectorAll('[data-ck]').forEach((el) => el.onclick = () => showCust(el.dataset.ck, 'internal', () => cardShell(inner, back)));
    const wa = body.querySelector('#rcwa'); if (wa) wa.onclick = () => {
      const box = body.querySelector('#rcwabox'); if (box.innerHTML) { box.innerHTML = ''; return; }
      box.innerHTML = `<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end;margin:0 0 10px"><small class="muted" id="rcwamsg"></small><button class="btn" data-k="pdf">PDF</button><button class="btn" data-k="image">${L({ en: 'Image', hi: 'फ़ोटो', bn: 'ছবি' })}</button></div>`;
      box.querySelectorAll('button').forEach((b) => b.onclick = async () => {
        const msg = box.querySelector('#rcwamsg'); msg.textContent = L({ en: 'Making the file…', hi: 'फ़ाइल बन रही है…', bn: 'ফাইল তৈরি হচ্ছে…' });
        const doc = body.querySelector('#rcdoc'), h = doc.querySelector('h1'), nm = doc.querySelector('.idr .nm');
        const base = 'Ruh ' + (h ? h.textContent : 'report') + (nm ? ' ' + nm.textContent : '') + ' ' + (S.asOn || todayIso());
        try {
          const c = await _shareCanvas(doc);
          const blob = b.dataset.k === 'image' ? await new Promise((ok) => c.toBlob(ok, 'image/png')) : canvasPdf(c);
          const r = await shareFile({ blob, name: fileName(base, b.dataset.k === 'image' ? 'png' : 'pdf') }, base, base);
          msg.textContent = r === 'saved' ? L({ en: 'File saved. Attach it in WhatsApp.', hi: 'फ़ाइल सेव हो गई। WhatsApp में जोड़ें।', bn: 'ফাইল সেভ হয়েছে। WhatsApp-এ যোগ করুন।' }) : '';
          if (r === 'shared') box.innerHTML = '';
        } catch { msg.textContent = L({ en: 'Could not make the file. Use Download PDF.', hi: 'फ़ाइल नहीं बनी। Download PDF दबाएँ।', bn: 'ফাইল তৈরি হয়নি। Download PDF চাপুন।' }); }
      });
    };
  }
  async function showCust(key, copy, back) {
    S.card = true; cardShell(`<div class="card"><div class="muted">${L(T.loading)}</div></div>`, back);
    try { const d = await rpc('ruh_report_cust_card', { p_key: key, p_as_on: S.asOn || null }); cardShell(custCard(d, copy, logo), back); } catch (e) { cardShell(`<div class="card"><div class="muted">${esc(String(e && e.message || e))}</div></div>`, back); }
  }
  async function showAllAgents() {
    const n = new Date(); const e = new Date(n.getFullYear(), n.getMonth(), 0); const p2 = (x) => String(x).padStart(2, '0');
    const me = e.getFullYear() + '-' + p2(e.getMonth() + 1) + '-' + p2(e.getDate());
    S.asOn = me < FY0 ? FY0 : me; S.card = true;
    const list = ((S.lists && S.lists.agents) || []).filter((a) => Number(a.selling) > 0);
    let out = '';
    for (let i = 0; i < list.length; i++) {
      cardShell(`<div class="card"><div class="muted">${L(T.loading)} ${fmtNum(i + 1)} / ${fmtNum(list.length)}</div></div>` + out);
      try { const d = await rpc('ruh_report_agent_card', { p_agent_id: list[i].id, p_as_on: S.asOn }); out += `<div class="pgb" style="margin-bottom:14px">${agentCard(d, logo)}</div>`; } catch { /* skip one that fails */ }
      if (!S.card) return;
    }
    cardShell(out || `<div class="card"><div class="muted">—</div></div>`);
  }
  async function showCompany() {
    S.card = true; cardShell(`<div class="card"><div class="muted">${L(T.loading)}</div></div>`);
    try { const d = await rpc('ruh_report_company_card', { p_as_on: S.asOn || null }); cardShell(companyCard(d, logo)); } catch (e) { cardShell(`<div class="card"><div class="muted">${esc(String(e && e.message || e))}</div></div>`); }
  }
  async function showAgent(id) {
    S.card = true; cardShell(`<div class="card"><div class="muted">${L(T.loading)}</div></div>`);
    try { const d = await rpc('ruh_report_agent_card', { p_agent_id: id, p_as_on: S.asOn || null }); cardShell(agentCard(d, logo)); } catch (e) { cardShell(`<div class="card"><div class="muted">${esc(String(e && e.message || e))}</div></div>`); }
  }

  drawPick();
  loadLists();
}

// test hook
export const _cards = { custCard, companyCard, agentCard };
export const _css = CSS;
// the open report as a picture (wide for the agent table), used for WhatsApp PDF / image
export function _shareCanvas(doc) {
  return htmlCanvas(doc, { width: doc.querySelector('table[data-xl]') ? 1180 : 820, css: CSS + '\n.rcx [style*="overflow-x"]{overflow:visible!important}.rcx .card{max-width:none;box-shadow:none}' });
}
