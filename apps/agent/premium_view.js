// THE AGENT'S APP, new look (Ankit 6 Dec 2026, mock approved 10:52): simple, neat, premium — so an agent likes working with Ruh.
// Customer-side agents only (a vendor-side agent and an Arath's own account keep the earlier screens).
// Four bottom tabs, one job each:
//   Home      — three numbers, search, "Call today" (with the reason), biggest dues
//   Clients   — search by shop or city + filters (All · Overdue · On hold · Growing · Dropping)
//   Analysis  — the whole book against the 90 days before, who grew most / dropped most, who returns most
//   Downloads — outstanding list (all clients, by age) as a PDF; ledger and statement are on each client's page
// One client: Overview (to collect, oldest bill, 12 months, returns, discount, credit days, 12-month line) · Bills · Downloads.
// Nothing here asks the server for another agent: every call goes through the same functions as before (p_agent only for
// the Super Admin's "View as"). The agent never sees his commission or his grade here.
import { pick } from '../../shared/words.js';
import { fmtMoney, fmtNum, fmtName, fmtDate } from '../../shared/format.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const COMPANY = { name: 'SHREE BALAJI', address: '12, Sir Hariram Goenka Street, 3rd Floor, Kolkata - 700 007', gstin: '19AFWPA1706Q1ZW' };
const W = {
  en: { home: 'Home', clients: 'Clients', ana: 'Analysis', dl: 'Downloads', hello: 'Welcome', sales: 'Sales this month', overdue: 'Overdue', toCall: 'To call today', search: 'Search shop or city', call: 'Call today', none: 'Nothing here',
    all: 'All', hold: 'On hold', grow: 'Growing', drop: 'Dropping', d90: 'in 90 days', back: 'Back', ov: 'Overview', bills: 'Bills', toCollect: 'Overdue', oldest: 'Oldest bill', days: 'days', m12: '12 months', returns: 'Returns',
    disc: 'Discount', credit: 'Credit days', line: 'Last 12 months', ledger: 'Ledger', statement: 'Statement', pdf: 'PDF', outs: 'Outstanding list', byAge: 'by age of bill', oneClient: 'One client', allClients: 'All my clients',
    pickClient: 'Open a client for ledger and statement', book: 'My clients', vsPrev: 'against 90 days before', buying: 'Clients buying', grew: 'Grew the most', dropped: 'Dropped the most', retMost: 'Return the most', total90: 'Sales, 90 days',
    c_collect: 'Overdue {a} · {d} days', c_call: 'No order in {d} days', c_push: 'Sales down {x}%', c_returns: 'Returns {x}%', duesT: 'Biggest dues', party: 'Client', city: 'City', total: 'To pay', o90: 'Over 90 days', last: 'Last paid',
    unpaid: 'Unpaid bills', from: 'From', to: 'To', noData: 'Not enough data yet', notSet: 'Not set', forAgent: 'Prepared for {a}', show: 'Show', acc: 'My accounts', todo: 'To do', toDo: 'To do', month: 'This month', callB: 'Call', prom: 'Promise to pay', promBy: 'Promised {a} by {d}', when: 'When will they pay?', inDays: 'In {d} days', howMuch: 'How much? ₹', saveP: 'Save promise', vendors: 'Vendors', pend: 'Pending', pcs: 'pcs', deliv: 'Deliveries', lateN: 'Late', byYear: 'Sales by year', buysMost: 'Buys most', sizes: 'Sizes', k_Pending: 'Pending', k_Cancel: 'Cancelled', k_Rec: 'Received' },
  hi: { home: 'होम', clients: 'ग्राहक', ana: 'विश्लेषण', dl: 'डाउनलोड', hello: 'स्वागत है', sales: 'इस महीने की बिक्री', overdue: 'बकाया', toCall: 'आज फ़ोन करें', search: 'दुकान या शहर खोजें', call: 'आज फ़ोन करें', none: 'कुछ नहीं',
    all: 'सभी', hold: 'रोका हुआ', grow: 'बढ़ रहे', drop: 'घट रहे', d90: '90 दिन में', back: 'वापस', ov: 'झलक', bills: 'बिल', toCollect: 'बकाया', oldest: 'सबसे पुराना बिल', days: 'दिन', m12: '12 महीने', returns: 'वापसी',
    disc: 'छूट', credit: 'उधार के दिन', line: 'पिछले 12 महीने', ledger: 'खाता', statement: 'स्टेटमेंट', pdf: 'PDF', outs: 'बकाया सूची', byAge: 'बिल की उम्र से', oneClient: 'एक ग्राहक', allClients: 'मेरे सभी ग्राहक',
    pickClient: 'खाता और स्टेटमेंट के लिए ग्राहक खोलें', book: 'मेरे ग्राहक', vsPrev: 'पिछले 90 दिन से', buying: 'ख़रीदने वाले ग्राहक', grew: 'सबसे ज़्यादा बढ़े', dropped: 'सबसे ज़्यादा घटे', retMost: 'सबसे ज़्यादा वापसी', total90: 'बिक्री, 90 दिन',
    c_collect: 'बकाया {a} · {d} दिन', c_call: '{d} दिन से ऑर्डर नहीं', c_push: 'बिक्री {x}% कम', c_returns: 'वापसी {x}%', duesT: 'सबसे बड़ा बकाया', party: 'ग्राहक', city: 'शहर', total: 'देना है', o90: '90 दिन से ऊपर', last: 'आख़िरी भुगतान',
    unpaid: 'बिना चुके बिल', from: 'से', to: 'तक', noData: 'अभी पूरा डेटा नहीं', notSet: 'तय नहीं', forAgent: '{a} के लिए', show: 'दिखाएँ', acc: 'मेरे खाते', todo: 'करना है', toDo: 'करना है', month: 'इस महीने', callB: 'फ़ोन करें', prom: 'भुगतान का वादा', promBy: '{d} तक {a} का वादा', when: 'कब भुगतान करेंगे?', inDays: '{d} दिन में', howMuch: 'कितना? ₹', saveP: 'वादा सेव करें', vendors: 'वेंडर', pend: 'बाकी', pcs: 'पीस', deliv: 'माल आया', lateN: 'देर', byYear: 'साल-दर-साल बिक्री', buysMost: 'सबसे ज़्यादा ख़रीद', sizes: 'साइज़', k_Pending: 'बाकी', k_Cancel: 'रद्द', k_Rec: 'मिला' },
  bn: { home: 'হোম', clients: 'গ্রাহক', ana: 'বিশ্লেষণ', dl: 'ডাউনলোড', hello: 'স্বাগত', sales: 'এই মাসের বিক্রি', overdue: 'বাকি', toCall: 'আজ ফোন করুন', search: 'দোকান বা শহর খুঁজুন', call: 'আজ ফোন করুন', none: 'কিছু নেই',
    all: 'সব', hold: 'আটকানো', grow: 'বাড়ছে', drop: 'কমছে', d90: '৯০ দিনে', back: 'ফিরে যান', ov: 'এক নজরে', bills: 'বিল', toCollect: 'বাকি', oldest: 'সবচেয়ে পুরনো বিল', days: 'দিন', m12: '১২ মাস', returns: 'ফেরত',
    disc: 'ছাড়', credit: 'বাকির দিন', line: 'গত ১২ মাস', ledger: 'খাতা', statement: 'স্টেটমেন্ট', pdf: 'PDF', outs: 'বাকির তালিকা', byAge: 'বিলের বয়স অনুযায়ী', oneClient: 'একজন গ্রাহক', allClients: 'আমার সব গ্রাহক',
    pickClient: 'খাতা ও স্টেটমেন্টের জন্য গ্রাহক খুলুন', book: 'আমার গ্রাহক', vsPrev: 'আগের ৯০ দিনের তুলনায়', buying: 'কিনছেন এমন গ্রাহক', grew: 'সবচেয়ে বেড়েছে', dropped: 'সবচেয়ে কমেছে', retMost: 'সবচেয়ে বেশি ফেরত', total90: 'বিক্রি, ৯০ দিন',
    c_collect: 'বাকি {a} · {d} দিন', c_call: '{d} দিন অর্ডার নেই', c_push: 'বিক্রি {x}% কম', c_returns: 'ফেরত {x}%', duesT: 'সবচেয়ে বড় বাকি', party: 'গ্রাহক', city: 'শহর', total: 'দিতে হবে', o90: '৯০ দিনের বেশি', last: 'শেষ পেমেন্ট',
    unpaid: 'না-মেটানো বিল', from: 'থেকে', to: 'পর্যন্ত', noData: 'এখনও যথেষ্ট ডেটা নেই', notSet: 'ঠিক হয়নি', forAgent: '{a}-এর জন্য', show: 'দেখান', acc: 'আমার খাতা', todo: 'করতে হবে', toDo: 'করতে হবে', month: 'এই মাস', callB: 'ফোন করুন', prom: 'পেমেন্টের প্রতিশ্রুতি', promBy: '{d}-এর মধ্যে {a} প্রতিশ্রুতি', when: 'কবে পেমেন্ট করবেন?', inDays: '{d} দিনে', howMuch: 'কত? ₹', saveP: 'প্রতিশ্রুতি সেভ করুন', vendors: 'ভেন্ডর', pend: 'বাকি', pcs: 'পিস', deliv: 'মাল এসেছে', lateN: 'দেরি', byYear: 'বছর অনুযায়ী বিক্রি', buysMost: 'সবচেয়ে বেশি কেনেন', sizes: 'সাইজ', k_Pending: 'বাকি', k_Cancel: 'বাতিল', k_Rec: 'পেয়েছি' },
};
export const PL = pick(W);
const L = PL;
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? '');
let MONEY = true;   // a vendor-side agent who may not see money: pieces instead of ₹
export const setMoney = (on) => { MONEY = on !== false; };
const M = (v) => (MONEY ? fmtMoney(v, { short: true }) : `${fmtNum(v || 0)} ${L('pcs')}`);
const pct = (x) => (x == null ? '' : `<span class="${x >= 0 ? 'ap-up' : 'ap-dn'}">${x >= 0 ? '▲' : '▼'} ${fmtNum(Math.abs(x))}%</span>`);
const TONE = ['#E6EFE9;color:var(--maroon)', '#ECEFF2;color:var(--info,#3F5566)', '#E2F1E8;color:var(--green,#1B6E45)', '#F1EDE2;color:var(--gold-ink)'];
const av = (n) => { const s = String(n || '?').trim(); return `<span class="ap-av" style="background:${TONE[(s.charCodeAt(0) || 0) % 4]}">${esc(s.charAt(0).toUpperCase())}</span>`; };
// "The Big Shop – Bhagalpur" → shop + city (the party names carry the city after a dash)
const split = (name) => { const m = String(name || '').split(/\s[–-]\s|-(?=[^-]*$)/); return m.length > 1 ? { shop: m.slice(0, -1).join(' - ').trim(), city: m[m.length - 1].trim() } : { shop: String(name || ''), city: '' }; };
const healthOf = (p) => (p.health === 'Growing' && Number(p.last90 ?? p.this_month) <= 0 ? 'Steady' : p.health);
const pill = (p, hold) => (p.overdue > 0 ? `<i class="ap-pill red">${esc(L('overdue'))}</i>` : hold ? `<i class="ap-pill gold">${esc(L('hold'))}</i>` : healthOf(p) === 'Growing' ? `<i class="ap-pill grn">${esc(L('grow'))}</i>` : healthOf(p) === 'Dropping' ? `<i class="ap-pill red">${esc(L('drop'))}</i>` : '');
let PH = {};   // party_key → the shop's mobile (own clients only, from the server)
export const setPhones = (o) => { PH = o && typeof o === 'object' ? o : {}; };
const tel = (n) => `tel:+${n.length === 10 ? '91' + n : n}`;
const clientCard = (p, hold, line) => { const s = split(fmtName(p.party_name)), ph = PH[p.party_key];
  return `<div class="ap-clw"><button class="ap-cl" data-party="${esc(p.party_key)}">${av(s.shop)}<span class="ap-t"><b>${esc(s.shop)}</b><small>${line || `${s.city ? esc(s.city) + ' · ' : ''}${M(p.last90 ?? p.this_month)} ${esc(L('d90'))} ${pct(p.growth)}`}</small></span>${pill(p, hold)}</button>${ph ? `<a class="ap-call" data-acall1 href="${esc(tel(ph))}" aria-label="${esc(L('callB'))}">📞</a>` : ''}</div>`; };

export const navHtml = (tab, arath, vend, ro) => `<nav class="rh-nav ap-nav noprint" aria-label="Menu">${[['home', '⌂'], ['clients', '☺'], ['ana', '▤'], ['dl', '⇩']].filter(([k]) => k !== 'dl' || !ro || ro.money).map(([k, ic]) => `<button data-atab="${k}" class="${tab === k ? 'on' : ''}"><em>${ic}</em><span>${esc(L(arath && k === 'clients' ? 'acc' : vend && k === 'clients' ? 'vendors' : k))}</span></button>`).join('')}</nav>`;

/** h = home data (dues already merged), col = dues rows (hold, total, city), st = { tab, q, flt } */
export function homeHtml(h, col, st) {
  const hold = new Set((col || []).filter((r) => r.hold).map((r) => r.party_key)), P = h.parties || [];
  const byKey = new Map(P.map((p) => [p.party_key, p])), byName = new Map(P.map((p) => [p.party_name, p]));
  const sum = (f) => P.reduce((t, p) => t + (Number(f(p)) || 0), 0);
  const tab = st.tab || 'home', ar = !!h.arath, vd = h.agent.side !== 'Customer' || !!(st.ro && !st.ro.money), vend = h.agent.side !== 'Customer';   // vd = no dues shown: a vendor-side agent, or a Field person (collections stay with Accounts)   // vd = a vendor-side agent: no dues, pending pieces instead   // an Arath: the same look, about his own account(s)
  if (tab === 'clients') {
    const q = (st.q || '').trim().toLowerCase(), f = st.flt || 'all';
    const n = { all: P.length, overdue: P.filter((p) => p.overdue > 0).length, hold: P.filter((p) => hold.has(p.party_key)).length, grow: P.filter((p) => healthOf(p) === 'Growing').length, drop: P.filter((p) => healthOf(p) === 'Dropping').length };
    const rows = P.filter((p) => (!q || String(p.party_name).toLowerCase().includes(q)) && (f === 'all' || (f === 'overdue' && p.overdue > 0) || (f === 'hold' && hold.has(p.party_key)) || (f === 'grow' && healthOf(p) === 'Growing') || (f === 'drop' && healthOf(p) === 'Dropping')));
    if (ar) return `<h2 class="ap-h">${esc(L('acc'))}</h2><div data-alist class="ap-list">${P.map((p) => clientCard(p, hold.has(p.party_key))).join('') || `<div class="ap-none">${esc(L('none'))}</div>`}</div>`;
    return `<h2 class="ap-h">${esc(L(vend ? 'vendors' : 'clients'))} · ${fmtNum(P.length)}</h2><input class="ap-srch" type="search" data-aq placeholder="${esc(L('search'))}" value="${esc(st.q || '')}" autocomplete="off">
      <div class="ap-chips">${(vd ? ['all', 'grow', 'drop'] : ['all', 'overdue', 'hold', 'grow', 'drop']).map((k) => `<button data-aflt="${k}" class="${f === k ? 'on' : ''}">${esc(L(k))}${k === 'all' ? '' : ` ${n[k]}`}</button>`).join('')}</div>
      <div data-alist class="ap-list">${rows.slice(0, 80).map((p) => clientCard(p, hold.has(p.party_key))).join('') || `<div class="ap-none">${esc(L('none'))}</div>`}</div>`;
  }
  if (tab === 'ana') {
    const t90 = sum((p) => p.last90), prev = P.reduce((t, p) => t + (p.growth != null && p.growth > -100 && Number(p.last90) > 0 ? Number(p.last90) / (1 + p.growth / 100) : 0), 0);
    const g = prev > 0 ? Math.round((t90 / prev - 1) * 100) : null, buying = P.filter((p) => Number(p.last90) > 0).length;
    const live = P.filter((p) => p.growth != null && Number(p.total12) > 0);
    const rk = (title, list, val) => (list.length ? `<h3 class="ap-sec">${esc(title)}</h3><div class="ap-rk">${list.map((p, i) => `<button data-party="${esc(p.party_key)}"><i>${i + 1}</i><b>${esc(split(fmtName(p.party_name)).shop)}</b><span>${val(p)}</span></button>`).join('')}</div>` : '');
    return `<h2 class="ap-h">${esc(L('ana'))}</h2><div class="ap-st"><div><span>${esc(L('total90'))}</span><b>${M(t90)}</b></div><div><span>${esc(L('vsPrev'))}</span><b>${g == null ? `<small>${esc(L('noData'))}</small>` : pct(g)}</b></div>
        ${ar ? `<div><span>${esc(L('month'))}</span><b>${M(sum((p) => p.this_month))}</b></div>` : `<div><span>${esc(L('buying'))}</span><b>${fmtNum(buying)} / ${fmtNum(P.length)}</b></div>`}${vend ? `<div><span>${esc(L('pend'))}</span><b>${fmtNum(sum((p) => p.pending))} ${esc(L('pcs'))}</b></div>` : vd ? `<div><span>${esc(L('month'))}</span><b>${M(sum((p) => p.this_month))}</b></div>` : `<div><span>${esc(L('overdue'))}</span><b class="ap-dn">${M(sum((p) => p.overdue))}</b></div>`}</div>
      ${ar ? '' : `${rk(L('grew'), live.filter((p) => p.growth > 0 && Number(p.last90) > 0).sort((a, b) => b.growth - a.growth).slice(0, 5), (p) => pct(p.growth))}
      ${rk(L('dropped'), live.filter((p) => p.growth < 0).sort((a, b) => a.growth - b.growth).slice(0, 5), (p) => pct(p.growth))}
      ${rk(L('retMost'), P.filter((p) => p.returns_pct >= 10).sort((a, b) => b.returns_pct - a.returns_pct).slice(0, 5), (p) => `<span class="ap-dn">${fmtNum(p.returns_pct)}%</span>`)}`}${ar && P[0] ? `<div class="ap-st"><div><span>${esc(L('m12'))}</span><b>${M(sum((p) => p.total12))}</b></div><div><span>${esc(L('returns'))}</span><b>${fmtNum(P[0].returns_pct || 0)}%</b></div></div>` : ''}`;
  }
  if (tab === 'dl') {
    if (ar || vend) return `<h2 class="ap-h">${esc(L('dl'))}</h2><div class="ap-note">${esc(L('pickClient'))}</div><div data-alist class="ap-list">${P.map((p) => clientCard(p, hold.has(p.party_key))).join('')}</div>`;
    return `<h2 class="ap-h">${esc(L('dl'))}</h2><h3 class="ap-sec">${esc(L('allClients'))}</h3>
      <div class="ap-dl"><span class="ap-ic">📄</span><span class="ap-t"><b>${esc(L('outs'))}</b><small>${fmtNum((col || []).length)} · ${esc(L('byAge'))}</small></span><button class="btn-main" data-aouts>${esc(L('pdf'))}</button></div>
      <h3 class="ap-sec">${esc(L('oneClient'))}</h3><div class="ap-note">${esc(L('pickClient'))}</div>
      <input class="ap-srch" type="search" data-aq placeholder="${esc(L('search'))}" value="${esc(st.q || '')}" autocomplete="off">
      <div data-alist class="ap-list">${P.filter((p) => !(st.q || '').trim() || String(p.party_name).toLowerCase().includes(st.q.trim().toLowerCase())).slice(0, 12).map((p) => clientCard(p, hold.has(p.party_key))).join('')}</div>`;
  }
  // Home
  const todo = (h.todo || []).map((x) => { const p = byName.get(x.p) || [...byKey.values()].find((y) => y.party_name === x.p); if (!p) return '';
    return clientCard(p, hold.has(p.party_key), `${split(fmtName(p.party_name)).city ? esc(split(fmtName(p.party_name)).city) + ' · ' : ''}${esc(fill(L('c_' + x.k) || '', { a: M(x.amt), d: x.days, x: Math.abs(x.pct || 0) }))}`); }).join('');
  return `<section class="ap-hero"><small>${esc(L('hello'))}</small><h2>${esc(h.agent.name)}</h2>
      <div class="ap-h3 ag-cards"><div class="stat"><b>${M(sum((p) => p.this_month))}</b><span>${esc(L('sales'))}</span></div><div class="stat"><b>${vend ? fmtNum(sum((p) => p.pending)) : vd ? fmtNum(P.filter((p) => Number(p.last90) > 0).length) : M(sum((p) => p.overdue))}</b><span>${esc(L(vend ? 'pend' : vd ? 'buying' : 'overdue'))}</span></div><div class="stat"><b>${fmtNum((h.todo || []).length)}</b><span>${esc(L(ar ? 'toDo' : 'toCall'))}</span></div></div></section>
    ${ar ? '' : `<button class="ap-srch ap-fake" data-agosearch>🔍 ${esc(L('search'))}</button>`}
    <h3 class="ap-sec">${esc(L(ar ? 'todo' : 'call'))}</h3><div class="ap-list">${todo || `<div class="ap-none">${esc(L('none'))}</div>`}</div>${st.ro && st.ro.owner && !ar ? `<button class="ap-more" data-amypeople style="background:var(--card);border:1px solid var(--edge);border-radius:14px;min-height:48px">${esc(st.pplWord || 'My people')}</button>` : ''}${ar ? `<h3 class="ap-sec">${esc(L('acc'))}</h3><div class="ap-list">${P.map((p) => clientCard(p, hold.has(p.party_key))).join('')}</div>` : ''}`;
}

/** one client. p = party data (rows, trend), row = his line in the home list, deal = { discount_pct, credit_days } or null, st = { ptab, n } */
export function partyHtml(p, row, deal, st, ledgerOk) {
  const s = split(fmtName(p.party)), t = st.ptab || 'ov', r = row || {}, vd = p.side !== 'Customer', mo = st.more || {};
  const list = (title, rows, f) => (rows && rows.length ? `<div class="ap-card"><b>${esc(title)}</b><div>${rows.map(f).join('')}</div></div>` : '');
  const tr = p.trend || [], max = Math.max(1, ...tr.map((x) => Math.max(0, x.v)));
  const bars = tr.length ? `<div class="ap-bars ag-trend">${tr.map((x, i) => `<i class="${i === tr.length - 1 ? 'n' : ''}" style="height:${Math.max(3, Math.round((Math.max(0, x.v) / max) * 100))}%"></i>`).join('')}</div>` : `<div class="ap-none">${esc(L('noData'))}</div>`;
  const tile = (k, v, cls = '') => `<div><span>${esc(k)}</span><b class="${cls}">${v}</b></div>`;
  const body = t === 'bills' ? `<div class="ap-card"><div class="ag-rows">${(p.rows || []).slice(0, st.n || 30).map((b) => (vd ? `<div class="ap-bill"><span><b>${esc([b.no, b.design].filter(Boolean).join(' · '))}</b><small>${esc(b.date ? fmtDate(b.date) : '')} · ${esc(L(b.kind === 'Pending' ? 'k_Pending' : b.kind === 'Cancel' || /close/i.test(b.kind || '') ? 'k_Cancel' : 'k_Rec'))}</small></span><span class="n"><b>${fmtNum(b.pcs)} ${esc(L('pcs'))}</b></span></div>`
      : `<div class="ap-bill"><span><b>${esc(b.no || '')}</b><small>${esc(fmtDate(b.date))}${b.kind === 'Return' ? ` · ${esc(L('returns'))}` : ''}</small></span><span class="n"><b>${fmtMoney(b.amt)}</b><small>${fmtNum(b.pcs)} ${esc(L('pcs'))}</small></span></div>`)).join('') || `<div class="ap-none">${esc(L('none'))}</div>`}</div>
      ${(p.rows || []).length > (st.n || 30) ? `<button data-more class="ap-more">+ ${fmtNum(p.rows.length - (st.n || 30))}</button>` : ''}</div>`
    : t === 'dl' ? (ledgerOk ? `<div class="ap-dl"><span class="ap-ic">📒</span><span class="ap-t"><b>${esc(L('ledger'))}</b><small>${esc(s.shop)}</small></span><button data-ledger>${esc(L('show'))}</button><button class="btn-main" data-pdf>${esc(L('pdf'))}</button></div>
        ${vd ? '' : `<div class="ap-dl"><span class="ap-ic">🧾</span><span class="ap-t"><b>${esc(L('statement'))}</b><small>${esc(L('unpaid'))}</small></span><button class="btn-main" data-astmt>${esc(L('pdf'))}</button></div>`}` : `<div class="ap-none">${esc(L('noData'))}</div>`)
    : vd ? `<div class="ap-st">${tile(L('m12'), `${M(r.total12 || 0)} ${pct(r.growth)}`)}${tile(L('pend'), `${fmtNum(r.pending || 0)} ${esc(L('pcs'))}`)}${tile(L('d90'), M(r.last90 ?? r.this_month ?? 0))}${tile(L('lateN'), fmtNum(r.late || 0), r.late > 0 ? 'ap-dn' : '')}</div><div class="ap-card"><b>${esc(L('line'))}</b>${bars}</div>`
    : `${st.arath ? '' : `<div class="ap-act">${deal && deal.phone ? `<a class="btn-main" data-acall href="tel:+${esc(deal.phone.length === 10 ? '91' + deal.phone : deal.phone)}">📞 ${esc(L('callB'))}</a>` : ''}${r.overdue > 0 && (!st.ro || st.ro.money) ? `<button data-aprom>${esc(L('prom'))}</button>` : ''}</div>
      ${deal && deal.promise ? `<div class="ap-note" data-apromline>${esc(fill(L('promBy'), { a: fmtMoney(deal.promise.amount), d: fmtDate(deal.promise.date) }))}</div>` : ''}
      ${st.prom ? `<div class="ap-card" data-apromform><b>${esc(L('when'))}</b><div class="ap-chips">${[3, 7, 15, 30].map((d) => `<button data-apd="${d}" class="${st.prom.d === d ? 'on' : ''}">${esc(fill(L('inDays'), { d }))}</button>`).join('')}</div>
        <label><b>${esc(L('howMuch'))}</b><input class="ap-srch" data-apamt inputmode="numeric" pattern="[0-9]*" value="${esc(st.prom.amt || '')}"></label><button class="btn-main" data-apsave style="min-height:50px">${esc(L('saveP'))}</button></div>` : ''}`}
      <div class="ap-st">${st.ro && !st.ro.money ? '' : `${tile(L('toCollect'), M(r.overdue || 0), r.overdue > 0 ? 'ap-dn' : '')}${tile(L('oldest'), r.overdue > 0 ? `${fmtNum(r.overdue_days || 0)} ${esc(L('days'))}` : '–')}`}
        ${tile(L('m12'), `${M(r.total12 || 0)} ${pct(r.growth)}`)}${tile(L('returns'), `${fmtNum(r.returns_pct || 0)}%`, r.returns_pct >= 15 ? 'ap-dn' : '')}
        ${deal === false ? '' : `${tile(L('disc'), !deal ? '…' : deal.discount_pct != null ? `${fmtNum(deal.discount_pct)}%` : `<small>${esc(L('notSet'))}</small>`)}${tile(L('credit'), !deal ? '…' : deal.credit_days != null ? fmtNum(deal.credit_days) : `<small>${esc(L('notSet'))}</small>`)}`}</div>
      <div class="ap-card"><b>${esc(L('line'))}</b>${bars}</div>
      ${list(L('byYear'), (mo.years || []).length > 1 ? mo.years : [], (y) => `<div class="ap-bill"><span><b>${y.fy}–${String(y.fy + 1).slice(2)}</b></span><span class="n"><b>${M(y.amt)}</b><small>${fmtNum(y.pcs)} ${esc(L('pcs'))}</small></span></div>`)}
      ${list(L('buysMost'), mo.top, (x) => `<div class="ap-bill" data-apmore><span><b>${esc(x.d)}</b></span><span class="n"><b>${fmtNum(x.pcs)} ${esc(L('pcs'))}</b><small>${M(x.amt)}</small></span></div>`)}
      ${list(L('sizes'), mo.sizes, (x) => `<div class="ap-bill"><span><b>${esc(x.s)}</b></span><span class="n"><b>${fmtNum(x.pcs)} ${esc(L('pcs'))}</b></span></div>`)}${r.shop && (r.shop.accounts || []).length ? `<div class="ap-card" data-apshop>${r.shop.accounts.map((a) => `<div class="ap-bill"><span><b>${esc(fmtName(a.name))}</b></span><span class="n"><b>${fmtMoney(a.balance)}</b></span></div>`).join('')}</div>` : ''}`;
  return `<div class="ap-hd"><button class="ap-back" data-back aria-label="${esc(L('back'))}">←</button><span><b>${esc(s.shop)}</b>${s.city ? `<small>${esc(s.city)}</small>` : ''}</span></div>
    <div class="ap-tabs">${[['ov', L('ov')], ['bills', L(vd ? 'deliv' : 'bills')], ['dl', L('dl')]].filter(([k]) => k !== 'dl' || !st.ro || st.ro.money).map(([k, n]) => `<button data-aptab="${k}" class="${t === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>${body}`;
}

const paperHead = (agent) => `<div style="margin:0 0 8px"><b>${esc(COMPANY.name)}</b><br><small>${esc(COMPANY.address)} · GSTIN ${esc(COMPANY.gstin)}</small><br><small>${esc(fill(L('forAgent'), { a: agent }))}</small></div>`;
/** Outstanding list of all his clients (PDF body): biggest first */
export function outstandingPaper(h, col) {
  const rows = (col || []).filter((r) => Number(r.total) > 0 || Number(r.over90) > 0).sort((a, b) => Number(b.total || 0) - Number(a.total || 0));
  const tot = rows.reduce((t, r) => t + Number(r.total || 0), 0), o90 = rows.reduce((t, r) => t + Number(r.over90 || 0), 0);
  return `${paperHead(h.agent.name)}<table class="ag-led"><thead><tr><th>${esc(L('party'))}</th><th>${esc(L('city'))}</th><th class="n">${esc(L('total'))}</th><th class="n">${esc(L('o90'))}</th><th class="n">${esc(L('oldest'))}</th><th>${esc(L('last'))}</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(fmtName(r.party))}</td><td>${esc(fmtName(r.city || ''))}</td><td class="n">${fmtMoney(r.total || 0)}</td><td class="n">${Number(r.over90) > 0 ? fmtMoney(r.over90) : ''}</td><td class="n">${r.oldest_days ? fmtNum(r.oldest_days) : ''}</td><td>${r.last_paid ? esc(fmtDate(r.last_paid)) : ''}</td></tr>`).join('')}
    <tr><td><b>${fmtNum(rows.length)}</b></td><td></td><td class="n"><b>${fmtMoney(tot)}</b></td><td class="n"><b>${fmtMoney(o90)}</b></td><td></td><td></td></tr></tbody></table>`;
}
/** Statement of one client (PDF body): the bills still unpaid, from the ledger rows */
export function statementPaper(g) {
  // a bill still unpaid carries its days (od) from the server's outstanding list; a paid bill has none
  const list = (g.rows || []).filter((r) => r.kind === 'Bill' && r.od != null), tot = list.reduce((t, r) => t + Number(r.dr || 0), 0);
  return `${paperHead(g.agent || '')}<div><b>${esc(fmtName(g.party))}</b> · ${esc(L('unpaid'))}</div>${list.length ? `<table class="ag-led"><thead><tr><th></th><th></th><th class="n">₹</th><th class="n">${esc(L('days'))}</th></tr></thead><tbody>
    ${list.map((r) => `<tr><td>${esc(fmtDate(r.d))}</td><td>${esc(r.no || '')}</td><td class="n">${fmtMoney(r.dr || 0)}</td><td class="n">${r.od > 0 ? fmtNum(r.od) : ''}</td></tr>`).join('')}
    <tr><td><b>${fmtNum(list.length)}</b></td><td></td><td class="n"><b>${fmtMoney(tot)}</b></td><td></td></tr></tbody></table>` : `<p>${esc(L('none'))}</p>`}`;
}
export const ledgerHead = (agent) => paperHead(agent);

export const AP_CSS = `.ap{display:grid;gap:12px;padding:12px 12px 96px;max-width:560px;margin:0 auto}.ap-h{font-size:22px;margin:4px 2px 0}.ap-sec{font-size:13px;font-weight:700;color:var(--mute);margin:8px 2px 0}
.ap-hero{border-radius:22px;padding:18px;background:linear-gradient(150deg,var(--maroon-2),#0F3B33);color:var(--on-brand)}.ap-hero small{opacity:.8;font-size:13px}.ap-hero h2{font-size:24px;margin:2px 0 14px;color:var(--on-brand)}
.ap-h3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ap-h3 .stat{background:rgba(255,255,255,.12);border-radius:14px;padding:10px;border:0;box-shadow:none;display:block;min-width:0}.ap-h3 .stat b{display:block;font-size:18px;color:var(--on-brand)}.ap-h3 .stat span{font-size:11.5px;opacity:.85;color:var(--on-brand)}
.ap-srch{width:100%;min-height:52px;border-radius:16px;background:var(--card);border:1px solid var(--edge);padding:0 16px;font-size:16px}.ap-fake{text-align:left;color:var(--mute,#56645F);font-weight:400}
.ap-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px}.ap-chips button{flex:none;min-height:40px;padding:0 13px;border-radius:99px;background:var(--card);border:1px solid var(--edge);font-size:13.5px;font-weight:600;color:var(--mute,#56645F)}.ap-chips button.on{background:var(--maroon);color:var(--on-brand);border-color:var(--maroon)}
.ap-list{display:grid;gap:10px}.ap-clw{display:flex;gap:8px;align-items:stretch}.ap-clw .ap-cl{flex:1;min-width:0}.ap-call{flex:none;width:56px;border-radius:18px;background:var(--green-soft);display:grid;place-items:center;font-size:22px;text-decoration:none}.ap-cl{display:flex;gap:12px;align-items:center;text-align:left;width:100%;background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;min-height:74px}
.ap-av{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;font-weight:700;font-size:18px;flex:none}.ap-t{flex:1;min-width:0;display:grid;gap:2px}.ap-t b{font-size:16px;overflow-wrap:anywhere}.ap-t small{color:var(--mute);font-size:13px;font-weight:400;overflow-wrap:anywhere}
.ap-pill{font-style:normal;flex:none;padding:4px 10px;border-radius:99px;font-size:12.5px;font-weight:600}.ap-pill.red{background:var(--tint);color:var(--red)}.ap-pill.gold{background:var(--gold-soft);color:var(--gold-ink)}.ap-pill.grn{background:var(--green-soft);color:var(--green,#1B6E45)}
.ap-up{color:var(--green,#1B6E45);font-weight:700;white-space:nowrap}.ap-dn{color:var(--red);font-weight:700;white-space:nowrap}.ap-none{padding:16px;text-align:center;color:var(--mute);border:1px dashed var(--edge);border-radius:14px}.ap-note{font-size:13.5px;color:var(--mute)}
.ap-st{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ap-st div{background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:12px;min-width:0}.ap-st span{font-size:12px;color:var(--mute)}.ap-st b{display:block;font-size:18px;margin-top:2px}.ap-st b small{font-size:13px;font-weight:500;color:var(--mute)}.ap-st b span{font-size:13px}
.ap-rk{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:4px 14px}.ap-rk button{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;text-align:left;background:none;border-top:1px solid var(--gold-tint);border-radius:0}.ap-rk button:first-child{border-top:0}
.ap-rk i{font-style:normal;width:24px;height:24px;border-radius:8px;background:var(--tint);display:grid;place-items:center;font-size:12px;font-weight:700;color:var(--gold-ink);flex:none}.ap-rk b{flex:1;font-size:14.5px;font-weight:600;overflow-wrap:anywhere}
.ap-dl{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:14px}.ap-ic{width:42px;height:42px;border-radius:12px;background:var(--tint);display:grid;place-items:center;font-size:20px;flex:none}.ap-dl button{min-height:42px;padding:0 14px;border-radius:11px;font-weight:700;font-size:13.5px;flex:none}
.ap-hd{display:flex;align-items:center;gap:8px}.ap-hd span{display:grid}.ap-hd b{font-size:20px;overflow-wrap:anywhere}.ap-hd small{color:var(--mute);font-size:13px}.ap-back{min-width:44px;min-height:44px;font-size:22px;background:none}
.ap-tabs{display:flex;gap:6px;background:var(--card);border:1px solid var(--edge-soft);border-radius:16px;padding:4px}.ap-tabs button{flex:1;min-height:44px;border-radius:12px;font-weight:600;font-size:14px;color:var(--mute,#56645F);background:none}.ap-tabs button.on{background:var(--maroon);color:var(--on-brand)}
.ap-card{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;display:grid;gap:10px}.ap-bars{display:flex;align-items:flex-end;gap:5px;height:110px}.ap-bars i{flex:1;border-radius:6px 6px 0 0;background:var(--edge)}.ap-bars i.n{background:var(--maroon)}
.ap-bill{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--gold-tint)}.ap-bill:first-child{border-top:0}.ap-bill span{display:grid;gap:1px}.ap-bill b{font-size:14.5px}.ap-bill small{color:var(--mute);font-size:12.5px}.ap-bill .n{text-align:right}.ap-more{min-height:44px;background:none;color:var(--maroon);font-weight:600}
.ap-act{display:flex;gap:8px}.ap-act>*{flex:1;min-height:50px;border-radius:14px;font-weight:700;font-size:15px;display:grid;place-items:center;text-decoration:none}.ap-act button{background:var(--card);border:1px solid var(--edge);color:var(--maroon)}.ap-nav button em{display:block;font-style:normal;font-size:19px;line-height:1.1}.ap-nav button{flex:1}`;
