// Agent portal (Ankit 30 Nov 2026 18:38, server only). Rulebook "Rulebook – Agent".
// An agent (customer side or vendor side) sees ONLY his confirmed parties, read-only: 4 growth cards, "Do this", score,
// parties (biggest first), one party's bills / deliveries with a 12-month line, and the ledger (screen + PDF, every view logged).
// Super Admin: Agents list → links to confirm, ledger ticks, vendor money tick, View as, download log.
// No costs, margins, purchase rates, other agents or other parties ever reach this screen: the server leaves them out.
import { rpc } from '../../shared/auth.js';
import { softly, softSet } from '../../shared/soft.js';
import { save } from '../../shared/save.js';
import { lang, pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum, fmtName, fmtMonth, fmtTime } from '../../shared/format.js';
import { printPaper, LOGO, pickList, toast, paperWord } from '../../shared/ui.js';
import * as PV from './premium_view.js';
import { openMyPeople, myPeopleWord } from '../../shared/cust_people.js';
import { askBtn } from '../../shared/askchange.js';

const W = {
  en: { bColl: 'Collections', bSales: 'Sales', bRet: 'Returns', bAll: 'Whole business', dues: 'Dues to collect', o90: 'Over 90 days', broken: 'Promise broken', hold: 'On hold', collected: 'Collected this month', title: 'My parties', agents: 'Agents', tm: 'This month', lm: 'Last month', ly: 'Same month last year', ty: 'This year',
    todo: 'Do this', score: 'Score', parties: 'Parties', updated: 'Updated', none: 'Nothing here', back: 'Back',
    collect: 'Collect from {p} – {a} due {d} days', call: 'Call {p} – no order in {d} days', push: 'Push {p} – down {x}%',
    returns: 'Check returns at {p} – {x}% returned', late: 'Push {p} – {n} late deliveries', pending: 'Follow up {p} – {n} pcs pending',
    Growing: 'Growing', Steady: 'Steady', Dropping: 'Dropping', Idle: 'No order 60 days', ontime: 'On time', overdue: 'Overdue',
    lateN: 'Late', retN: 'Returns', ledger: 'Ledger', pdf: 'Download PDF', bills: 'Bills', deliveries: 'Deliveries', trend: '12 months',
    from: 'From', to: 'To', show: 'Show', bill: 'Bill', pay: 'Payment', ret: 'Return', po: 'PO', rec: 'Received', cancel: 'Cancelled',
    pendingK: 'Pending', note: 'Note', debit: 'Debit', credit: 'Credit', bal: 'Balance', days: 'days', ordered: 'Ordered', got: 'Received',
    prepared: 'Prepared for {a} on {d}', viewAs: 'View as', confirm: 'Confirm', remove: 'Remove', suggested: 'To confirm', confirmed: 'Confirmed',
    ledgerOk: 'Ledger', money: 'Show vendor payments', log: 'Views and downloads', add: 'Add party', draft: 'Draft', active: 'Active',
    test: 'TEST', unmatched: 'Not matched', shop: 'One shop', accounts: 'accounts', together: 'together (12 months)', cust: 'Customer side', vend: 'Vendor side', pcs: 'pcs', noLedger: 'Ledger not open for this party', mine: 'My account', groups: 'Groups', lOn: 'Login on', lOff: 'Login off', swOn: 'Switch on', swOff: 'Switch off', lockd: 'Agent logins are off', logins: 'Logins', makePin: 'Make PIN', resetPin: 'Reset PIN', turnOff: 'Turn off', turnOn: 'Turn on', mobile: 'Mobile', pinOnce: 'Hand over in person. Shown once.', pilot: 'Pilot', noLogin: 'No login', locked: 'Locked', lastIn: 'Last sign-in', d90: '90 days', more: 'More', total: 'Total', ownDue: 'Clear dues – {a}, {d} days', ownIdle: 'No order in {d} days', ownDown: 'Business down {x}%', ownRet: '{x}% returned' },
  hi: { bColl: 'वसूली', bSales: 'बिक्री', bRet: 'रिटर्न', bAll: 'पूरा कारोबार', dues: 'वसूली बाकी', o90: '90 दिन से ऊपर', broken: 'वादा टूटा', hold: 'रुका है', collected: 'इस महीने आया', title: 'मेरी पार्टियाँ', agents: 'एजेंट', tm: 'इस महीने', lm: 'पिछले महीने', ly: 'पिछले साल यही महीना', ty: 'इस साल',
    todo: 'यह करें', score: 'स्कोर', parties: 'पार्टियाँ', updated: 'अपडेट', none: 'कुछ नहीं', back: 'वापस',
    collect: '{p} से वसूली – {a}, {d} दिन से बाकी', call: '{p} को फ़ोन – {d} दिन से ऑर्डर नहीं', push: '{p} पर ज़ोर – {x}% कम',
    returns: '{p} के रिटर्न देखें – {x}% वापस', late: '{p} पर ज़ोर – {n} डिलीवरी लेट', pending: '{p} से पूछें – {n} पीस बाकी',
    Growing: 'बढ़ रहा', Steady: 'स्थिर', Dropping: 'घट रहा', Idle: '60 दिन से ऑर्डर नहीं', ontime: 'समय पर', overdue: 'बकाया',
    lateN: 'लेट', retN: 'रिटर्न', ledger: 'खाता', pdf: 'PDF लें', bills: 'बिल', deliveries: 'डिलीवरी', trend: '12 महीने',
    from: 'से', to: 'तक', show: 'दिखाएँ', bill: 'बिल', pay: 'भुगतान', ret: 'रिटर्न', po: 'PO', rec: 'आया', cancel: 'रद्द',
    pendingK: 'बाकी', note: 'नोट', debit: 'नाम', credit: 'जमा', bal: 'बाकी', days: 'दिन', ordered: 'ऑर्डर', got: 'आया',
    prepared: '{a} के लिए, {d}', viewAs: 'उनकी नज़र से देखें', confirm: 'पक्का करें', remove: 'हटाएँ', suggested: 'पक्का करना है', confirmed: 'पक्का',
    ledgerOk: 'खाता', money: 'वेंडर भुगतान दिखाएँ', log: 'देखा और डाउनलोड', add: 'पार्टी जोड़ें', draft: 'ड्राफ़्ट', active: 'चालू',
    test: 'टेस्ट', unmatched: 'मेल नहीं मिला', shop: 'एक दुकान', accounts: 'खाते', together: 'कुल (12 महीने)', cust: 'ग्राहक तरफ़', vend: 'वेंडर तरफ़', pcs: 'पीस', noLedger: 'इस पार्टी का खाता खुला नहीं', mine: 'मेरा खाता', groups: 'ग्रुप', lOn: 'लॉगिन चालू', lOff: 'लॉगिन बंद', swOn: 'चालू करें', swOff: 'बंद करें', lockd: 'एजेंट लॉगिन बंद हैं', logins: 'लॉगिन', makePin: 'पिन बनाएँ', resetPin: 'नया पिन', turnOff: 'बंद करें', turnOn: 'चालू करें', mobile: 'मोबाइल', pinOnce: 'खुद जाकर दें। एक बार दिखेगा।', pilot: 'पायलट', noLogin: 'लॉगिन नहीं', locked: 'लॉक', lastIn: 'आखिरी साइन इन', d90: '90 दिन', more: 'और', total: 'कुल', ownDue: 'बकाया चुकाएँ – {a}, {d} दिन', ownIdle: '{d} दिन से ऑर्डर नहीं', ownDown: 'कारोबार {x}% कम', ownRet: '{x}% वापस' },
  bn: { bColl: 'আদায়', bSales: 'বিক্রি', bRet: 'রিটার্ন', bAll: 'পুরো ব্যবসা', dues: 'আদায় বাকি', o90: '৯০ দিনের বেশি', broken: 'কথা রাখেনি', hold: 'আটকে', collected: 'এই মাসে এসেছে', title: 'আমার পার্টি', agents: 'এজেন্ট', tm: 'এই মাসে', lm: 'গত মাসে', ly: 'গত বছর এই মাস', ty: 'এই বছর',
    todo: 'এটা করুন', score: 'স্কোর', parties: 'পার্টি', updated: 'আপডেট', none: 'কিছু নেই', back: 'ফিরে যান',
    collect: '{p} থেকে আদায় – {a}, {d} দিন বাকি', call: '{p} কে ফোন – {d} দিন অর্ডার নেই', push: '{p} তে জোর – {x}% কম',
    returns: '{p} এর রিটার্ন দেখুন – {x}% ফেরত', late: '{p} তে জোর – {n} ডেলিভারি দেরি', pending: '{p} কে জিজ্ঞেস – {n} পিস বাকি',
    Growing: 'বাড়ছে', Steady: 'স্থির', Dropping: 'কমছে', Idle: '৬০ দিন অর্ডার নেই', ontime: 'সময়ে', overdue: 'বকেয়া',
    lateN: 'দেরি', retN: 'রিটার্ন', ledger: 'খাতা', pdf: 'PDF নিন', bills: 'বিল', deliveries: 'ডেলিভারি', trend: '১২ মাস',
    from: 'থেকে', to: 'পর্যন্ত', show: 'দেখান', bill: 'বিল', pay: 'পেমেন্ট', ret: 'রিটার্ন', po: 'PO', rec: 'এসেছে', cancel: 'বাতিল',
    pendingK: 'বাকি', note: 'নোট', debit: 'ডেবিট', credit: 'ক্রেডিট', bal: 'বাকি', days: 'দিন', ordered: 'অর্ডার', got: 'এসেছে',
    prepared: '{a} এর জন্য, {d}', viewAs: 'ওঁর চোখে দেখুন', confirm: 'পাকা করুন', remove: 'সরান', suggested: 'পাকা করতে হবে', confirmed: 'পাকা',
    ledgerOk: 'খাতা', money: 'ভেন্ডর পেমেন্ট দেখান', log: 'দেখা ও ডাউনলোড', add: 'পার্টি যোগ', draft: 'খসড়া', active: 'চালু',
    test: 'টেস্ট', unmatched: 'মেলেনি', shop: 'এক দোকান', accounts: 'খাতা', together: 'মোট (১২ মাস)', cust: 'কাস্টমার দিক', vend: 'ভেন্ডর দিক', pcs: 'পিস', noLedger: 'এই পার্টির খাতা খোলা নেই', mine: 'আমার খাতা', groups: 'গ্রুপ', lOn: 'লগইন চালু', lOff: 'লগইন বন্ধ', swOn: 'চালু করুন', swOff: 'বন্ধ করুন', lockd: 'এজেন্ট লগইন বন্ধ', logins: 'লগইন', makePin: 'পিন তৈরি', resetPin: 'নতুন পিন', turnOff: 'বন্ধ করুন', turnOn: 'চালু করুন', mobile: 'মোবাইল', pinOnce: 'নিজে হাতে দিন। একবারই দেখাবে।', pilot: 'পাইলট', noLogin: 'লগইন নেই', locked: 'লক', lastIn: 'শেষ সাইন ইন', d90: '৯০ দিন', more: 'আরও', total: 'মোট', ownDue: 'বকেয়া মেটান – {a}, {d} দিন', ownIdle: '{d} দিন অর্ডার নেই', ownDown: 'ব্যবসা {x}% কম', ownRet: '{x}% ফেরত' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? '');
const pct = (x) => x == null ? '' : `<span class="ag-pct ${x >= 0 ? 'up' : 'down'}">${x >= 0 ? '▲' : '▼'} ${fmtNum(Math.abs(x))}%</span>`;
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

let root, onHome, S = {};
// value of one card / party: ₹ for customers (and vendors when money is shown), pcs otherwise
const val = (v) => S.h && S.h.agent.money ? fmtMoney(v, { short: true }) : fmtNum(v) + ' ' + L('pcs');

/** 12-month line (no library) */
function trendSvg(tr) {
  if (!tr || !tr.length) return '';
  const w = 320, h = 90, max = Math.max(1, ...tr.map((x) => Math.max(0, x.v)));
  const pts = tr.map((x, i) => `${(i * (w - 20)) / Math.max(1, tr.length - 1) + 10},${h - 18 - (Math.max(0, x.v) / max) * (h - 30)}`).join(' ');
  return `<svg class="ag-trend" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(L('trend'))}">
    <polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    ${tr.map((x, i) => i % 2 ? '' : `<text x="${(i * (w - 20)) / Math.max(1, tr.length - 1) + 10}" y="${h - 3}" text-anchor="middle">${esc(fmtMonth(x.m))}</text>`).join('')}</svg>`;
}

// one dues rule (tester T4, 1 Dec): over-90-day dues from the Dues list win over the older 30-day number
function oneDues(h) {
  if (h.agent.side !== 'Customer' || !Array.isArray(S.col)) return h;
  const m = new Map(S.col.map((r) => [r.party_key, r]));
  const parties = h.parties.map((p) => { const r = m.get(p.party_key); return { ...p, overdue: r ? Number(r.over90) || 0 : 0, overdue_days: r ? r.oldest_days : 0 }; });
  const col = parties.filter((p) => p.overdue > 0).sort((a, b) => b.overdue - a.overdue).slice(0, 3)
    .map((p) => ({ k: 'collect', p: p.party_name, amt: p.overdue, days: p.overdue_days }));
  return { ...h, parties, todo: [...col, ...h.todo.filter((x) => x.k !== 'collect')].slice(0, 5) };
}
// Growing needs real sales: zero / minus in the last 90 days is never Growing
const healthOf = (p) => p.health === 'Growing' && Number(p.last90 ?? p.this_month) <= 0 ? 'Steady' : p.health;

/** Ankit 07:52: three labelled blocks, always in this order — Collections, Sales, Returns — each with its four period figures. No unlabelled money tile. */
const okBlocks = (b) => b && ['collections', 'sales', 'returns'].every((k) => Array.isArray(b[k]));
const blocksHtml = (b) => [['collections', 'bColl'], ['sales', 'bSales'], ['returns', 'bRet']].map(([k, w]) => `<section class="ag-blk" data-blk="${k}"><h3>${esc(L(w))}</h3>
  <div class="stats ag-b4">${b[k].map((c) => `<div class="stat"><span>${esc(L(w))} · ${esc(L(c.k))}</span><b>${c.k === 'ly' && !c.v ? '—' : fmtMoney(c.v, { short: true })}</b><i>${pct(c.pct)}</i></div>`).join('')}</div></section>`).join('');
function homeHtml(h0) {
  const h = oneDues(h0);
  const cards = h.cards.map((c) => `<div class="stat"><span>${esc(L(c.k))}</span><b>${c.k === 'ly' && !c.v ? '—' : val(c.v)}</b><i>${pct(c.pct)}</i></div>`).join('');   // no data a year ago: a dash, not ₹0
  const own = { collect: 'ownDue', call: 'ownIdle', push: 'ownDown', returns: 'ownRet' };   // Arath: nudges about his own account
  const todo = h.todo.length ? h.todo.map((x) => `<div class="ag-todo">→ ${esc(fill(L(h.arath && own[x.k] || x.k), { p: fmtName(x.p), a: fmtMoney(x.amt, { short: true }), d: x.days, x: Math.abs(x.pct || 0), n: fmtNum(x.amt) }))}</div>`).join('')
    : `<div class="muted">${esc(L('none'))}</div>`;
  const parties = h.parties.map((p) => listCard({ attr: ` data-party="${esc(p.party_key)}"`,
    title: `<button class="lc-t" data-party="${esc(p.party_key)}">${esc(fmtName(p.party_name))}</button>`,
    status: statusChip(L(healthOf(p)), { Growing: 'green', Dropping: 'red', Idle: 'red' }[healthOf(p)] || ''),
    sub: dots(`<b>${val(p.last90 ?? p.this_month)}</b> ${p.last90 != null ? esc(L('d90')) : ''} ${pct(p.growth)}`, p.ontime != null ? `${esc(L('ontime'))} <b>${p.ontime >= 90 ? 'A' : p.ontime >= 75 ? 'B' : 'C'}</b>` : '',
      p.overdue > 0 ? `<span class="bad">${esc(L('overdue'))} ${fmtMoney(p.overdue, { short: true })}</span>` : '',
      p.late > 0 ? `<span class="bad">${esc(L('lateN'))} ${fmtNum(p.late)}</span>` : '',
      p.returns_pct >= 15 ? `<span class="bad">${esc(L('retN'))} ${fmtNum(p.returns_pct)}%</span>` : ''),
    // one shop, several accounts (party map "Same shop as row N"): the shop's total, each account's own balance
    extra: p.shop ? `<div class="lc-2 muted">${esc(L('shop'))} · ${fmtNum(p.shop.accounts.length)} ${esc(L('accounts'))} · <b>${fmtMoney(p.shop.accounts.reduce((t, a) => t + Number(a.total12 || 0), 0), { short: true })}</b> ${esc(L('together'))}</div>
      ${p.shop.accounts.map((a) => `<div class="lc-2 muted">${esc(fmtName(a.name))} · ${esc(L('bal'))} ${fmtMoney(a.balance)}</div>`).join('')}` : '' })).join('');
  return `<div class="ag-head"><div><b>${esc(h.agent.name)}</b> ${h.agent.test ? statusChip(L('test'), 'red') : ''}
      <div class="muted">${esc(L(h.agent.side === 'Customer' ? 'cust' : 'vend'))} · ${esc(L('updated'))} ${esc(fmtDate(String(h.updated).slice(0, 10)))}, ${esc(fmtTime(h.updated))}</div></div>
      ${S.as ? `<div class="ag-score s-${esc(h.score)}" title="${esc(L('score'))}"><small>${esc(L('score'))}</small>${esc(h.score)}</div>` : ''}</div>
    ${okBlocks(h.blocks) ? blocksHtml(h.blocks) : `<div class="stats ag-cards">${cards}</div>`}
    <section class="card"><h3>${esc(L('todo'))}</h3>${todo}</section>
    ${h.arath ? '' : duesHtml(h)}
    ${h.arath ? '' : `<h3>${esc(L('parties'))} · ${fmtNum(h.parties.length)}</h3>`}${parties || `<div class="card muted">${esc(L('none'))}</div>`}`;
}

/** collections for this agent's own parties (customer side): amount × age order, broken promises red, hold chip (not live) */
function duesHtml(h) {
  const rows = (Array.isArray(S.col) ? S.col : []).filter((r) => Number(r.over90) > 0 || r.broken_promise).slice(0, 10);
  if (h.agent.side !== 'Customer' || !rows.length) return '';
  const got = h.score_parts && h.score_parts.collected;
  const tot = rows.reduce((t, r) => t + Number(r.over90 || 0), 0);
  return `<section class="card"><h3>${esc(L('dues'))} · <span class="bad">${fmtMoney(tot, { short: true })}</span>${got ? ` <small class="muted">${esc(L('collected'))} ${fmtMoney(got, { short: true })}</small>` : ''}</h3>${rows.map((r) =>
    `<div class="ag-todo"><button class="lc-t" data-party="${esc(r.party_key)}"><b>${esc(fmtName(r.party))}</b></button>
      <div class="lc-2">${dots(`<span class="bad">${esc(L('o90'))} ${fmtMoney(r.over90, { short: true })}</span>`, `${fmtNum(r.oldest_days)} ${esc(L('days'))}`,
        r.broken_promise ? statusChip(L('broken'), 'red') : '', r.hold ? statusChip(L('hold'), 'amber') : '')}</div></div>`).join('')}</section>`;
}

function partyHtml(p) {
  const cust = p.side === 'Customer';
  const all = p.rows, show = all.slice(0, S.n || 30);
  const row = (d, m, v) => `<div class="cr"><span class="cr-d">${esc(fmtDate(d))}</span><span class="cr-m">${m}</span><span class="cr-a">${v}</span></div>`;
  const rows = show.map((r) => cust
    ? row(r.date, `${r.kind === 'Return' ? `<span class="cr-t Return">${esc(L('ret'))}</span>` : ''}${esc(r.no || '')} <small>${fmtNum(r.pcs)} ${esc(L('pcs'))}</small>`, fmtMoney(r.amt))
    : row(r.date, `<span class="cr-t${r.kind === 'Pending' ? ' Return' : ''}">${esc(r.kind === 'Pending' ? L('pendingK') : r.kind === 'Cancel' || /close/i.test(r.kind) ? L('cancel') : L('rec'))}</span>${esc(dots(r.no, r.design))}`,
      `${fmtNum(r.pcs)} <small>${esc(L('pcs'))}</small>`)).join('');
  const ok = (S.h.parties.find((x) => x.party_key === S.party) || {}).ledger_ok;
  return `<button data-back>← ${esc(L('back'))}</button>
    <section class="card"><h3>${esc(fmtName(p.party))}</h3><div class="muted">${esc(L('trend'))}</div>${trendSvg(p.trend)}
      ${ok ? `<button class="btn-main big" data-ledger>${esc(L('ledger'))}</button>` : `<div class="muted">${esc(L('noLedger'))}</div>`}</section>
    <section class="card"><h3>${esc(L(cust ? 'bills' : 'deliveries'))}</h3>
      <div class="ag-rows">${rows || `<div class="muted">${esc(L('none'))}</div>`}</div>
      ${all.length > show.length ? `<button data-more>${esc(L('more'))} · ${fmtNum(all.length - show.length)}</button>` : ''}</section>`;
}

// foot: a <tfoot> row (Ruh logo + "Prepared for"), which the browser repeats at the bottom of every printed page
function ledgerTable(g, foot = '') {
  if (g.side === 'Customer') return `<table class="ag-led"><thead><tr><th>${esc(paperWord('date'))}</th><th>${esc(paperWord('entry'))}</th><th class="n">${esc(L('debit'))}</th><th class="n">${esc(L('credit'))}</th><th class="n">${esc(L('bal'))}</th></tr></thead>${foot}<tbody>
    ${g.rows.map((r) => `<tr><td>${esc(fmtDate(r.d))}</td><td>${esc({ Bill: L('bill'), Payment: L('pay'), Return: L('ret') }[r.kind])} ${esc(r.no)}${r.od > 0 ? ` <span class="bad">${fmtNum(r.od)} ${esc(L('days'))}</span>` : ''}</td>
      <td class="n">${r.dr ? fmtMoney(r.dr) : ''}</td><td class="n">${r.cr ? fmtMoney(r.cr) : ''}</td><td class="n">${fmtMoney(r.bal)}</td></tr>`).join('')}</tbody></table>`;
  return `<table class="ag-led"><thead><tr><th>${esc(paperWord('date'))}</th><th>${esc(paperWord('entry'))}</th><th>${esc(paperWord('design'))}</th><th class="n">${esc(L('ordered'))}</th><th class="n">${esc(L('got'))}</th>${g.money ? `<th class="n">₹</th>` : ''}</tr></thead>${foot}<tbody>
    ${g.rows.map((r) => `<tr><td>${esc(fmtDate(r.d))}</td><td>${esc({ PO: L('po'), Received: L('rec'), Cancel: L('cancel'), Payment: L('pay'), Note: L('note') }[r.kind])} ${esc(r.no)}</td><td>${esc(r.design || '')}</td>
      <td class="n">${r.qin ? fmtNum(r.qin) : ''}</td><td class="n">${r.qout ? fmtNum(r.qout) : ''}</td>${g.money ? `<td class="n">${r.amt ? fmtMoney(r.amt) : ''}</td>` : ''}</tr>`).join('')}
    <tr><td></td><td><b>${esc(L('pendingK'))}</b></td><td></td><td></td><td class="n"><b>${fmtNum(g.pending)}</b></td>${g.money ? '<td></td>' : ''}</tr></tbody></table>`;
}
function ledgerHtml(g) {
  return `<button data-back>← ${esc(L('back'))}</button>
    <section class="card"><h3>${esc(L('ledger'))} · ${esc(fmtName(g.party))}</h3>
      <div class="frow"><label>${esc(L('from'))}<input type="date" id="lf" value="${esc(g.from)}"></label><label>${esc(L('to'))}<input type="date" id="lt" value="${esc(g.to)}"></label>
        <button data-lshow>${esc(L('show'))}</button><button class="btn-main" data-pdf>${esc(L('pdf'))}</button></div>
      <div class="tbl">${ledgerTable(g)}</div></section>`;
}

function draw() {
  const h = S.h;
  // the new look (6 Dec, premium_view.js): every agent — customer side, Arath, and vendor side (pieces and pending instead of dues).
  const prem = !!h; if (h) PV.setMoney(h.agent.money !== false || h.agent.side === 'Customer');
  // the soft fade plays only when the screen changes, not on every letter typed in the search box
  const sk = `${S.open ? 'p' + S.party : S.tab || 'home'}`, enter = S._sk !== sk; S._sk = sk;
  const aq = prem && document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-aq]') ? document.activeElement.selectionStart : null;
  let body = !h ? `<div class="card">…</div>` : S.ledger ? ledgerHtml(S.ledger)
    : prem && S.open ? (S.p ? PV.partyHtml(S.p, oneDues(h).parties.find((x) => x.party_key === S.party), S.deal, { ptab: S.ptab, n: S.n, prom: S.prom, arath: h.arath, more: S.more, ro: S.as ? null : S.role }, (h.parties.find((x) => x.party_key === S.party) || {}).ledger_ok) : `<div class="ap-none">…</div>`)
    : prem ? PV.homeHtml(oneDues(h), S.col, { ...S, ro: S.as ? null : S.role, pplWord: myPeopleWord() }) : S.p ? partyHtml(S.p) : homeHtml(h);
  softSet(root).innerHTML = topBar({ title: S.as ? `${L('viewAs')}: ${h ? h.agent.name : ''}` : L(h && h.arath ? 'mine' : 'title'), me: S.me, homeId: 'agh' }) +
    (prem && !S.ledger ? `<style>${PV.AP_CSS}</style><main class="${enter ? 'rh-enter ' : ''}ag ap" data-ap>${body}</main>${S.open ? '' : PV.navHtml(S.tab || 'home', h.arath, h.agent.side !== 'Customer', S.as ? null : S.role)}`
      : `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${body}</main>`);
  if (aq != null) { const i = root.querySelector('[data-aq]'); if (i) { i.focus(); try { i.setSelectionRange(aq, aq); } catch { /* search type */ } } }
  const scr = S.ledger ? 'Ledger' : S.p ? 'Party' : 'Home';
  if (scr !== S.scr) { S.scr = scr; window.scrollTo(0, 0); }
  setTitle('Agent', scr);
  wireMenus(root, draw);
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = f);
  on('#agh', () => onHome());
  on('[data-party]', async (e) => { e.stopPropagation(); const k = e.currentTarget.dataset.party; S.party = k; S.p = null; S.n = 30; S.open = true; S.ptab = 'ov'; S.deal = null; S.prom = null; S.more = null; draw();
    const cs = S.h.agent.side === 'Customer'; if (!cs) S.deal = false;
    if (cs) rpc('ruh_agent_party_more', { p_party: k, p_agent: S.as || null }).then((m) => { if (S.party === k) { S.more = m; if (S.open && S.p) draw(); } }).catch(() => {});
    if (cs) rpc('ruh_agent_party_deal', { p_party: k, p_agent: S.as || null }).then((d) => { if (S.party === k) { S.deal = d || false; if (S.open && S.p) draw(); } }).catch(() => { if (S.party === k) { S.deal = false; if (S.open && S.p) draw(); } });
    S.p = await rpc('ruh_agent_party', { p_party: k, p_agent: S.as || null }); draw(); });
  on('[data-back]', () => { if (S.ledger) S.ledger = null; else { S.p = null; S.open = false; } draw(); });
  // new look: bottom tabs, search, filters, a client's tabs, downloads
  on('[data-atab]', (e) => { S.tab = e.currentTarget.dataset.atab; S.q = ''; draw(); window.scrollTo(0, 0); });
  on('[data-aflt]', (e) => { S.flt = e.currentTarget.dataset.aflt; draw(); });
  on('[data-agosearch]', () => { S.tab = 'clients'; S.q = ''; draw(); const i = root.querySelector('[data-aq]'); if (i) i.focus(); });
  // promise to pay: pick the day from a list, type only the amount; saved in the same place as our Collections promises
  on('[data-aprom]', () => { S.prom = S.prom ? null : { d: 7, amt: '' }; draw(); });
  on('[data-apd]', (e) => { const i = root.querySelector('[data-apamt]'); S.prom = { d: Number(e.currentTarget.dataset.apd), amt: i ? i.value : '' }; draw(); });
  on('[data-apsave]', async (e) => { const i = root.querySelector('[data-apamt]'), amt = (i ? i.value : '').replace(/\D/g, ''), k = S.party;
    const dt = new Date(Date.now() + 5.5 * 3600e3 + S.prom.d * 864e5).toISOString().slice(0, 10);
    const r = await save('ruh_agent_promise', { p: { party: k, agent: S.as || null, date: dt, amount: amt } }, e.currentTarget);
    if (!r || !r.ok) return toast((r && (r['msg_' + lang()] || r.msg)) || '?', true);
    S.prom = null; S.deal = { ...(S.deal || {}), promise: { date: dt, amount: Number(amt) } }; toast(r['msg_' + lang()] || r.msg); if (S.party === k) draw(); });
  on('[data-amypeople]', () => openMyPeople(S.me, 'agent'));
  on('[data-aptab]', (e) => { S.ptab = e.currentTarget.dataset.aptab; draw(); });
  root.querySelectorAll('[data-aq]').forEach((i) => { i.oninput = () => { S.q = i.value; softly('[data-aq]', draw); }; });
  on('[data-aouts]', () => printPaper(PV.PL('outs'), PV.outstandingPaper(S.h, S.col)));
  on('[data-astmt]', async () => { try { const g = await rpc('ruh_agent_ledger', { p_party: S.party, p_from: null, p_to: null, p_pdf: true, p_agent: S.as || null }); printPaper(`${PV.PL('statement')} · ${fmtName(g.party)}`, PV.statementPaper(g)); } catch { toast('?', true); } });
  on('[data-more]', () => { S.n = (S.n || 30) + 50; draw(); });
  const led = async (pdf) => {
    const f = root.querySelector('#lf'), t = root.querySelector('#lt');
    const g = await rpc('ruh_agent_ledger', { p_party: S.party, p_from: f ? f.value : null, p_to: t ? t.value : null, p_pdf: !!pdf, p_agent: S.as || null });
    S.ledger = g; draw();
    if (pdf) printPaper(`${L('ledger')} · ${fmtName(g.party)}`, `${g.side === 'Customer' ? PV.ledgerHead(g.agent) : ''}<div class="muted">${esc(fmtDate(g.from))} – ${esc(fmtDate(g.to))}</div>${ledgerTable(g,
      `<tfoot class="ag-pf"><tr><td colspan="6" class="muted"><img src="${LOGO}" alt="Ruh" style="height:16px;vertical-align:middle"> ${esc(fill(L('prepared'), { a: g.agent, d: fmtDate(today()) }))}</td></tr></tfoot>`)}`);
  };
  on('[data-ledger]', () => led(false));
  on('[data-lshow]', () => led(false));
  on('[data-pdf]', () => led(true));
}

async function load() {
  try { const h = await rpc('ruh_agent_home', { p_agent: S.as || null }); S.h = h; LS.set('ruh.agent.' + (S.as || 'me'), h); }
  catch { /* saved copy stays on screen */ }
  // ROLES (6 Dec): Owner · Field · Accounts. The server refuses what a role may not do; here those parts are simply not shown.
  if (!S.as && S.h) { try { S.role = await rpc('ruh_agent_my_role'); } catch { S.role = null; } if (S.role && !S.role.money && S.tab === 'dl') S.tab = 'home'; }
  try { if (S.h && S.h.agent.side === 'Customer' && (S.as || !S.role || S.role.money)) S.col = await rpc('ruh_agent_collect', { p_agent: S.as || null }); } catch { /* dues are extra */ }
  if (S.h && S.h.agent.side === 'Customer' && !S.h.arath) rpc('ruh_agent_phones', { p_agent: S.as || null }).then((o) => { PV.setPhones(o); if (!S.open && !S.ledger) draw(); }).catch(() => {});   // Call buttons are extra
  try { if (S.h && S.h.agent.side === 'Customer') { const b = await rpc('ruh_agent_blocks', { p_agent: S.as || null }); if (okBlocks(b)) S.h.blocks = b; } } catch { /* fail closed: no blocks */ }
  draw();
}

/** the agent's own portal (agentId = Super Admin "View as") */
export function openAgent(el, goHome, me, agentId) {
  root = el; onHome = goHome; S = { as: agentId || '', me: me && me.name, h: LS.get('ruh.agent.' + (agentId || 'me')) };
  draw(); load();
}

// ---------- Super Admin: Agents ----------
export async function openAgents(el, goHome, me, opts) {
  root = el; onHome = goHome;
  const host = (opts && opts.host) || null;   // set when Agents runs inside the one Sales app (sales_one.js)
  // a reply without the agents list (a refusal, a half answer) is shown as an empty list, never a crash (13 Dec 2026)
  const whole = (x) => (x && (!Array.isArray(x.agents) || !Array.isArray(x.log)) ? { ...x, agents: Array.isArray(x.agents) ? x.agents : [], log: Array.isArray(x.log) ? x.log : [] } : x);
  let d = whole(LS.get('ruh.agents')), ob = null, open = '', um = null, gr = null, lg = { on: false, list: [] }, scr2 = null, shown = null;   // shown = the PIN just made, kept in memory only
  const draw2 = () => {
    const list = d ? d.agents : [];
    const a = list.find((x) => x.id === open);
    let body;
    if (!d) body = '<div class="card">…</div>';
    else if (a) body = `<button data-back>← ${esc(L('back'))}</button>
      <section class="card"><h3>${esc(a.name)} ${a.test ? statusChip(L('test'), 'red') : ''}</h3>
        <div class="muted">${esc(dots(L(a.side === 'Customer' ? 'cust' : 'vend'), L(a.status === 'Active' ? 'active' : 'draft'), a.username || ''))}</div>
        <button class="btn-main big" data-viewas="${a.id}">${esc(L('viewAs'))}</button>
        ${a.side === 'Vendor' ? `<label class="ag-tick"><input type="checkbox" data-money ${a.money ? 'checked' : ''}> ${esc(L('money'))}</label>` : ''}
        <div class="lc-2">${statusChip(L(a.status === 'Active' ? 'lOn' : 'lOff'), a.status === 'Active' ? 'green' : '')}
          ${a.test || lg.on ? `<button data-sw="${a.status === 'Active' ? 'Paused' : 'Active'}">${esc(L(a.status === 'Active' ? 'swOff' : 'swOn'))}</button>` : `<span class="muted">${esc(L('lockd'))}</span>`}</div>
        <button data-add>${esc(L('add'))}</button><div data-pick></div></section>
      ${a.links.map((l) => listCard({ title: `<b>${esc(fmtName(l.name))}</b>`, status: statusChip(L(l.status === 'Confirmed' ? 'confirmed' : 'suggested'), l.status === 'Confirmed' ? 'green' : ''),
        sub: `<label class="ag-tick"><input type="checkbox" data-lt="${l.id}" ${l.ledger ? 'checked' : ''}> ${esc(L('ledgerOk'))}</label>`,
        main: l.status === 'Confirmed' ? `<button data-lk="${l.id}" data-st="Removed">${esc(L('remove'))}</button>` : `<button class="btn-main" data-lk="${l.id}" data-st="Confirmed">${esc(L('confirm'))}</button>` })).join('')}`;
    else body = (okBlocks(ob) ? `<section class="card"><h3>${esc(L('bAll'))}</h3>${blocksHtml(ob)}</section>` : '') + ((lg.list || []).length ? `<section class="card ag-logins"><h3>${esc(L('logins'))} ${statusChip(L(lg.on ? 'lOn' : 'lOff'), lg.on ? 'green' : '')}</h3>${lg.list.map((x) => {
        const st = !x.mobile ? statusChip(L('noLogin')) : x.locked ? statusChip(L('locked'), 'red') : statusChip(L(x.active ? 'lOn' : 'lOff'), x.active ? 'green' : '');
        const pin = shown && shown.id === x.id ? `<div class="card ag-pin"><b style="font-size:28px">${esc(shown.pin)}</b><div class="muted">${esc(shown.mobile)} · ${esc(L('pinOnce'))}</div></div>` : '';
        return `<div class="ag-lg" data-lgid="${x.id}"><div><b>${esc(x.name)}</b> ${x.test ? statusChip(L('test'), 'red') : statusChip(L('pilot'), 'amber')} ${st}</div>
          <div class="lc-2">${esc(dots(x.mobile || '', x.last ? `${L('lastIn')} ${fmtDate(String(x.last).slice(0, 10))}` : ''))}</div>
          ${x.mobile ? `<div class="rp-row"><button data-lgdo="reset">${esc(L('resetPin'))}</button><button data-lgdo="${x.active ? 'off' : 'on'}">${esc(L(x.active ? 'turnOff' : 'turnOn'))}</button></div>`
            // 20 Dec (Ankit: fewer boxes): an agent with no login shows one quiet "Make PIN" line; the mobile box and the button open on tap
            : `<details data-lgset><summary style="cursor:pointer;min-height:40px;display:flex;align-items:center;color:var(--mute)">${esc(L('makePin'))} ▾</summary><div class="rp-row"><input data-lgm type="tel" inputmode="numeric" data-nocalc maxlength="14" placeholder="${esc(L('mobile'))}" style="max-width:180px"><button class="btn-main" data-lgdo="make">${esc(L('makePin'))}</button></div></details>`}${pin}</div>`; }).join('')}</section>` : '')
      + list.map((x) => listCard({ attr: ` data-ag="${x.id}"`, title: `<button class="lc-t" data-ag="${x.id}"><b>${esc(x.name)}</b></button>`,
        status: (x.test ? statusChip(L('test'), 'red') : '') + statusChip(L(x.status === 'Active' ? 'active' : 'draft'), x.status === 'Active' ? 'green' : ''),
        sub: dots(L(x.side === 'Customer' ? 'cust' : 'vend'), `${x.links.filter((l) => l.status === 'Confirmed').length}/${x.links.length} ${L('confirmed')}`,
          x.year ? `${L('ty')} ${x.side === 'Customer' || x.money ? fmtMoney(x.year.v, { short: true }) : fmtNum(x.year.v) + ' ' + L('pcs')}` : '', x.score ? `${L('score')} ${x.score}` : '') })).join('')
      + (um && um.length ? `<details class="card"><summary><b>${esc(L('unmatched'))} · ${fmtNum(um.length)}</b></summary><div class="tbl"><table><tbody>${um.map((u) =>
          `<tr><td>${fmtNum(u.row)}</td><td>${esc(u.agent)}</td><td>${esc(u.party)}</td><td>${esc(u.city || '')}</td><td>${esc(u.portal || '')}</td></tr>`).join('')}</tbody></table></div></details>` : '')
      + (gr && gr.length ? `<section class="card"><h3>${esc(L('groups'))}</h3>${gr.map((g) => `<div class="lc-2">${esc(g.name)} · <span class="muted">${esc(L(g.side === 'Customer' ? 'cust' : 'vend'))} · ${fmtNum(g.parties)} ${esc(L('parties'))}</span></div>`).join('')}</section>` : '')
      + `<section class="card"><h3>${esc(L('log'))}</h3>${d.log.length ? `<div class="ag-rows">${d.log.slice(0, 50).map((v) =>
          `<div class="cr"><span class="cr-d">${esc(fmtDate(String(v.at).slice(0, 10)))}</span><span class="cr-m">${esc(fmtName(v.party))} <small>${esc(dots(v.agent, v.super ? L('viewAs') : ''))}</small></span>
            <span class="cr-a">${esc(v.what === 'pdf' ? 'PDF' : L('ledger'))}<small>${esc(fmtTime(v.at))}</small></span></div>`).join('')}</div>` : `<div class="muted">${esc(L('none'))}</div>`}</section>`;
    root.innerHTML = (host ? '' : topBar({ title: L('agents'), me: me && me.name, homeId: 'agh' })) +
      `<main class="rh-enter ag${host ? ' pm' : ''}" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${host && !a ? host.pair('agents') : ''}${a || host ? '' : `<h2 style="font-size:20px;font-weight:600;margin:0">${esc(L('agents'))}</h2>`}${body}${a ? '' : askBtn('agent')}</main>`
      + (host ? host.nav('ag', 'agents') : '');
    if ((a ? a.id : '') !== scr2) { scr2 = a ? a.id : ''; window.scrollTo(0, 0); }
    if (!host || host.cur() === 'ag') setTitle('Agents', a ? a.name : 'List');
    wireMenus(root, draw2);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = f);
    if (host) { on('[data-tab]', (e) => host.go(e.currentTarget.dataset.tab)); on('[data-slmore]', () => host.more()); }
    else on('#agh', () => onHome());
    on('[data-ag]', (e) => { e.stopPropagation(); open = e.currentTarget.dataset.ag; shown = null; draw2(); });
    on('[data-back]', () => { open = ''; draw2(); });
    on('[data-sw]', async (e) => { await save('ruh_agent_set', { p: { do: 'status', id: open, status: e.currentTarget.dataset.sw } }, e.currentTarget); load2(); });
    on('[data-add]', async () => {
      const box = root.querySelector('[data-pick]'), a2 = d.agents.find((x) => x.id === open), have = new Set(a2.links.map((l) => l.key));
      box.innerHTML = '…';
      const list = (await rpc('ruh_agent_party_list', { p_side: a2.side })).filter((x) => !have.has(x.key));
      pickList(box, list.map((x) => ({ value: x.key, label: fmtName(x.name) })), async (x) => {
        await save('ruh_agent_set', { p: { do: 'add_link', agent: open, key: x.value, name: list.find((y) => y.key === x.value).name } }); load2(); }, { search: true });
    });
    on('[data-lgdo]', async (e) => {
      const b = e.currentTarget, row = b.closest('[data-lgid]'), id = row.dataset.lgid, d0 = b.dataset.lgdo;
      const mob = row.querySelector('[data-lgm]'); b.disabled = true;
      let r; try { r = await rpc('ruh_agent_login', { p: { id, do: d0, ...(mob ? { mobile: mob.value } : {}) } }); } catch { r = null; }
      b.disabled = false;
      if (!r || !r.ok) return toast((r && (r[`msg_${lang()}`] || r.msg)) || '✕', true);
      shown = r.pin ? { id, pin: r.pin, mobile: r.mobile } : null;
      if (!r.pin) toast('✓');
      try { lg = await rpc('ruh_agent_logins'); } catch { /* keep */ } draw2();
    });
    on('[data-viewas]', (e) => openAgent(root, () => openAgents(el, goHome, me, opts), me, e.currentTarget.dataset.viewas));
    on('[data-lk]', async (e) => { await save('ruh_agent_set', { p: { do: 'link', id: e.currentTarget.dataset.lk, status: e.currentTarget.dataset.st } }, e.currentTarget); load2(); });
    root.querySelectorAll('[data-lt]').forEach((c) => c.onchange = async () => { await save('ruh_agent_set', { p: { do: 'ledger', id: c.dataset.lt, on: c.checked } }); load2(); });
    const m = root.querySelector('[data-money]'); if (m) m.onchange = async () => { await save('ruh_agent_set', { p: { do: 'money', id: open, on: m.checked } }); load2(); };
  };
  const load2 = async () => { try { const [d0, um0] = await Promise.all([rpc('ruh_agents'), rpc('ruh_agent_unmatched')]); d = whole(d0); um = um0; if (d0 && Array.isArray(d0.agents)) LS.set('ruh.agents', d0); } catch { }
    try { [gr, lg] = await Promise.all([rpc('ruh_agent_groups'), rpc('ruh_agent_logins')]); } catch { /* extras */ }
    try { const b = await rpc('ruh_owner_blocks'); ob = okBlocks(b) ? b : null; } catch { ob = null; /* owner only: others see nothing */ } draw2(); };
  if (host) host.reg('ag', { items: () => [{ key: 'agents', name: L('agents'), ic: 'users' }], draw: draw2, tab: (key, arg) => { open = (arg && arg.open) || ''; shown = null; return true; } });
  draw2(); load2();
}
