// Office Petty Cash (Ankit "Go", 16 Dec 2026) — a SEPARATE app for an in-office cash keeper (Abhijit).
// One job per screen, big buttons, pick from lists, type only numbers, EN/HI/BN, Ruh logo. Money: the +/- amount is
// re-parsed on the SERVER (ruh_pc_add), never trusted from here. Settlement = close-whenever; only the Super Admin settles.
// Screens: Home (float) · Add expense (type-to-search item + 30+20 mini-adder + many items) · Cash received (who gave) ·
//          All expenses · All items (+ archive) · Day-end count (S1) · Settle & approve (owner). Smart: S1–S6.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { softly, softSet } from '../../shared/soft.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum } from '../../shared/format.js';
import { toast, printPaper } from '../../shared/ui.js';

const W = {
  en: { title: 'Office cash', bill: 'Paid a supplier bill', inHand: 'Cash in hand', today: 'Spent today', add: 'Add expense', cashIn: 'Cash received', all: 'All expenses', items: 'Items', count: 'Count cash', settle: 'Settle & approve', report: 'Report',
    back: 'Back', save: 'Save', saveAll: 'Save all', item: 'Item', category: 'Category', amount: 'Amount', addLine: '+ one more', remove: 'Remove', total: 'Total', forWhom: 'For (optional)',
    date: 'Date', givenBy: 'Given by', note: 'Note (optional)', addItem: 'Add', newItem: "Add '{x}' as new", pick: 'Pick', search: 'Type to search', none: 'Nothing yet', addCat: 'Add category', addGiver: 'Add person', newCat: "Add '{x}'", archive: 'Archive', restore: 'Restore', archived: 'Archived', seeAll: 'All items', pending: 'Waiting', approved: 'Approved',
    lowCash: 'Cash is low', topUp: 'Maybe top up about {x}', byCat: 'By category', byGiver: 'Who gave cash', thisPeriod: 'This period', spent: 'Spent', cashAdded: 'Cash in', closing: 'Closing', openSince: 'Open since',
    counted: 'Cash counted now', expected: 'Should be', diff: 'Difference', short: 'short', over: 'over', ok: 'matches', countSave: 'Save count', typeAmt: 'Type amount', remove1: 'Remove this?', removed: 'Removed', usualHigh: 'Usually about {x} — is {y} right?', dup: 'Just added the same a moment ago',
    settleQ: 'Settle this period? Everything below is approved and a new period starts.', settleGo: 'Settle now', closed: 'Settled', nothingOpen: 'Nothing to settle', cap: 'cap', nearCap: 'near cap', onlyKeeper: 'Only the office cash keeper uses this.', repeat: '↻ Repeat yesterday' },
  hi: { title: 'ऑफिस कैश', bill: 'सप्लायर का बिल चुकाया', inHand: 'हाथ में कैश', today: 'आज खर्च', add: 'खर्च जोड़ें', cashIn: 'कैश मिला', all: 'सभी खर्च', items: 'चीज़ें', count: 'कैश गिनें', settle: 'सेटल और मंज़ूरी', report: 'रिपोर्ट',
    back: 'वापस', save: 'सेव', saveAll: 'सब सेव करें', item: 'चीज़', category: 'श्रेणी', amount: 'रकम', addLine: '+ एक और', remove: 'हटाएँ', total: 'कुल', forWhom: 'किसके लिए (वैकल्पिक)',
    date: 'तारीख', givenBy: 'किसने दिया', note: 'नोट (वैकल्पिक)', addItem: 'जोड़ें', newItem: "'{x}' नई जोड़ें", pick: 'चुनें', search: 'लिखकर खोजें', none: 'अभी कुछ नहीं', addCat: 'श्रेणी जोड़ें', addGiver: 'व्यक्ति जोड़ें', newCat: "'{x}' जोड़ें", archive: 'आर्काइव', restore: 'वापस लाएँ', archived: 'आर्काइव्ड', seeAll: 'सभी चीज़ें', pending: 'बाकी', approved: 'मंज़ूर',
    lowCash: 'कैश कम है', topUp: 'लगभग {x} डालें', byCat: 'श्रेणी अनुसार', byGiver: 'किसने कैश दिया', thisPeriod: 'इस अवधि', spent: 'खर्च', cashAdded: 'कैश आया', closing: 'बचा', openSince: 'से खुला',
    counted: 'अभी गिना कैश', expected: 'होना चाहिए', diff: 'फ़र्क़', short: 'कम', over: 'ज़्यादा', ok: 'मिल गया', countSave: 'गिनती सेव करें', typeAmt: 'रकम लिखें', remove1: 'यह हटाएँ?', removed: 'हटा दिया', usualHigh: 'आम तौर पर ~{x} — {y} सही है?', dup: 'अभी-अभी यही जोड़ा था',
    settleQ: 'यह अवधि सेटल करें? नीचे सब मंज़ूर होगा और नई अवधि शुरू होगी।', settleGo: 'अभी सेटल करें', closed: 'सेटल हो गया', nothingOpen: 'सेटल को कुछ नहीं', cap: 'सीमा', nearCap: 'सीमा के पास', onlyKeeper: 'सिर्फ़ ऑफिस कैश कीपर इसे चलाता है।', repeat: '↻ कल जैसा' },
  bn: { title: 'অফিস ক্যাশ', bill: 'সাপ্লায়ারের বিল মেটানো হল', inHand: 'হাতে ক্যাশ', today: 'আজ খরচ', add: 'খরচ যোগ করুন', cashIn: 'ক্যাশ পেলাম', all: 'সব খরচ', items: 'জিনিস', count: 'ক্যাশ গুনুন', settle: 'সেটল ও অনুমোদন', report: 'রিপোর্ট',
    back: 'ফিরে যান', save: 'সেভ', saveAll: 'সব সেভ করুন', item: 'জিনিস', category: 'শ্রেণি', amount: 'টাকা', addLine: '+ আরেকটি', remove: 'সরান', total: 'মোট', forWhom: 'কার জন্য (ঐচ্ছিক)',
    date: 'তারিখ', givenBy: 'কে দিয়েছে', note: 'নোট (ঐচ্ছিক)', addItem: 'যোগ', newItem: "'{x}' নতুন যোগ করুন", pick: 'বাছুন', search: 'লিখে খুঁজুন', none: 'এখনও কিছু নেই', addCat: 'শ্রেণি যোগ', addGiver: 'ব্যক্তি যোগ', newCat: "'{x}' যোগ করুন", archive: 'আর্কাইভ', restore: 'ফেরত', archived: 'আর্কাইভড', seeAll: 'সব জিনিস', pending: 'বাকি', approved: 'অনুমোদিত',
    lowCash: 'ক্যাশ কম', topUp: 'প্রায় {x} দিন', byCat: 'শ্রেণি অনুযায়ী', byGiver: 'কে ক্যাশ দিয়েছে', thisPeriod: 'এই সময়', spent: 'খরচ', cashAdded: 'ক্যাশ এলো', closing: 'বাকি', openSince: 'থেকে খোলা',
    counted: 'এখন গোনা ক্যাশ', expected: 'থাকার কথা', diff: 'পার্থক্য', short: 'কম', over: 'বেশি', ok: 'মিলে গেছে', countSave: 'গোনা সেভ করুন', typeAmt: 'টাকা লিখুন', remove1: 'এটি সরাবেন?', removed: 'সরানো হলো', usualHigh: 'সাধারণত ~{x} — {y} ঠিক?', dup: 'একটু আগেই একই যোগ হয়েছে',
    settleQ: 'এই সময় সেটল করবেন? নিচের সব অনুমোদিত হবে ও নতুন সময় শুরু হবে।', settleGo: 'এখন সেটল', closed: 'সেটল হলো', nothingOpen: 'সেটল করার কিছু নেই', cap: 'সীমা', nearCap: 'সীমার কাছে', onlyKeeper: 'শুধু অফিস ক্যাশ কিপার এটি চালান।', repeat: '↻ কালকের মতো' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (v) => fmtMoney(v, { short: false });
const istDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
// mirror of the server amount parser, for the live preview only (the server re-parses on save)
const calcExpr = (x) => { const s = String(x || '').replace(/[^0-9.+\-]/g, ''); if (!s) return 0;
  let tot = 0, sign = 1, cur = ''; for (const ch of s + '+') { if (ch === '+' || ch === '-') { if (cur && cur !== '.') tot += sign * parseFloat(cur); cur = ''; sign = ch === '-' ? -1 : 1; } else cur += ch; }
  return Math.max(Math.round(tot * 100) / 100, 0); };
const cleanAmt = (v) => String(v || '').replace(/[^0-9.+\-]/g, '');

export function openPettyCash(root, goHome, me) {
  const S = { view: 'home', d: null, lines: [{ item_id: '', item_name: '', category: '', amount_expr: '' }], pick: -1, q: '', cash: { amount: '', date: istDay(), given_by: '', note: '' }, count: '', allq: '', itemq: '', msg: '' };

  // ---------- small shared bits ----------
  const items = () => (S.d && S.d.items) || [];
  const liveItems = () => items().filter((i) => !i.archived);
  const cats = () => (S.d && S.d.cats) || [];
  const givers = () => (S.d && S.d.givers) || [];
  const lineTotal = () => S.lines.reduce((a, l) => a + calcExpr(l.amount_expr), 0);
  const CSS = `<style>
    .pc-wrap{padding:0 2px}
    .pc-float{background:var(--maroon,var(--maroon));color:var(--on-brand);border-radius:16px;padding:16px 18px;margin:8px 0 12px;text-align:center}
    .pc-float b{display:block;font-size:30px;line-height:1.1;margin-top:2px}
    .pc-float small{opacity:.85}
    .pc-float .pc-sub{display:flex;justify-content:center;gap:16px;margin-top:8px;font-size:13px;opacity:.9}
    .pc-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}
    .pc-big{min-height:72px;border-radius:14px;border:1px solid var(--sand,var(--sand));background:var(--card);font-size:16px;font-weight:600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
    .pc-big .pc-ic{font-size:22px}
    .pc-big.pri{background:var(--gold,var(--gold-soft));border-color:var(--edge)}
    .pc-card{background:var(--card);border:1px solid var(--sand,var(--sand));border-radius:14px;padding:12px;margin:10px 0}
    .pc-line{border:1px solid var(--sand,var(--sand));border-radius:12px;padding:10px;margin:8px 0;position:relative}
    .pc-l-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .pc-in{width:100%;min-height:46px;border:1px solid var(--sand,var(--sand));border-radius:10px;padding:8px 10px;font-size:16px;box-sizing:border-box}
    .pc-drop{border:1px solid var(--sand,var(--sand));border-top:0;border-radius:0 0 10px 10px;max-height:180px;overflow:auto;background:var(--card)}
    .pc-opt{padding:10px;min-height:44px;border-top:1px solid var(--green-soft);cursor:pointer;display:flex;justify-content:space-between;gap:8px}
    .pc-opt.new{color:var(--maroon,var(--maroon));font-weight:600}
    .pc-chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
    .pc-chip{min-height:38px;padding:6px 12px;border-radius:999px;border:1px solid var(--sand,var(--sand));background:var(--card);font-size:14px}
    .pc-chip.on{background:var(--maroon,var(--maroon));color:var(--on-brand);border-color:var(--maroon,var(--maroon))}
    .pc-row{display:flex;justify-content:space-between;gap:8px;padding:9px 0;border-top:1px solid var(--green-soft)}
    .pc-row:first-child{border-top:0}
    .pc-tot{display:flex;justify-content:space-between;font-size:18px;font-weight:700;padding:10px 2px;border-top:2px solid var(--sand,var(--sand));margin-top:4px}
    .pc-warn{background:var(--tint);border:1px solid var(--edge);border-radius:10px;padding:8px 10px;font-size:13px;color:var(--gold-ink);margin:6px 0}
    .pc-low{background:var(--tint);border:1px solid var(--red-soft);color:var(--red)}
    .pc-x{border:0;background:transparent;color:var(--red,var(--red));font-size:14px;min-height:36px}
    .pc-del{font-size:13px}
    .pc-mut{color:var(--mute,var(--mute))}
    .pc-stat{display:flex;gap:10px;flex-wrap:wrap}
    .pc-stat .s{flex:1;min-width:90px;background:var(--gold,var(--gold-soft));border-radius:12px;padding:10px;text-align:center}
    .pc-stat .s b{display:block;font-size:18px}
  </style>`;

  // ---------- HOME ----------
  const homeHtml = () => {
    const d = S.d; if (!d) return CSS + skelHome();
    const low = d.week_avg > 0 && d.float <= Math.max(d.week_avg, 300);
    const topUp = Math.max(Math.round((d.week_avg * 1.5) / 100) * 100, 500);
    return CSS + `<div class="pc-wrap">
      <div class="pc-float"><small>${esc(L('inHand'))}</small><b>${money(d.float)}</b>
        <div class="pc-sub"><span>${esc(L('today'))} ${money(d.today)}</span>${d.period ? `<span>${esc(L('openSince'))} ${esc(fmtDate(d.period.opened_at))}</span>` : ''}</div></div>
      ${low ? `<div class="pc-card pc-warn pc-low"><b>${esc(L('lowCash'))}.</b> ${esc(L('topUp').replace('{x}', money(topUp)))}</div>` : ''}
      <div class="pc-grid">
        <button class="pc-big pri" data-go="add"><span class="pc-ic">🧾</span>${esc(L('add'))}</button>
        <button class="pc-big" data-go="cash"><span class="pc-ic">💵</span>${esc(L('cashIn'))}</button>
        <button class="pc-big" data-go="all"><span class="pc-ic">📄</span>${esc(L('all'))}</button>
        <button class="pc-big" data-go="count"><span class="pc-ic">🧮</span>${esc(L('count'))}</button>
      </div>
      <button class="pc-big" data-go="bill" style="width:100%;min-height:56px;flex-direction:row;gap:10px"><span class="pc-ic">🏷️</span>${esc(L('bill'))}</button>
      ${(d.by_cat || []).length ? `<div class="pc-card"><b>${esc(L('byCat'))}</b><div style="margin-top:6px">${d.by_cat.map((c) => `<div class="pc-row"><span>${esc(c.cat)}</span><b>${money(c.amt)}</b></div>`).join('')}</div></div>` : ''}
      ${(d.by_giver || []).length ? `<div class="pc-card"><b>${esc(L('byGiver'))}</b><div style="margin-top:6px">${d.by_giver.map((g) => `<div class="pc-row"><span>${esc(g.who)}</span><b>${money(g.amt)}</b></div>`).join('')}</div></div>` : ''}
      ${recentCard(d.recent)}
      <div class="pc-grid" style="grid-template-columns:1fr 1fr">
        <button class="pc-big" data-go="items" style="min-height:52px"><span>${esc(L('seeAll'))}</span></button>
        ${d.admin ? `<button class="pc-big pri" data-go="settle" style="min-height:52px"><span>${esc(L('settle'))}</span></button>` : `<span></span>`}
      </div></div>`;
  };
  const recentCard = (recent) => !recent || !recent.length ? '' :
    `<div class="pc-card"><b>${esc(L('today'))}</b><div style="margin-top:6px">${recent.slice(0, 12).map((r) =>
      `<div class="pc-row"><span>${esc(r.item)}${r.cat ? ` <small class="pc-mut">· ${esc(r.cat)}</small>` : ''}${r.who ? ` <small class="pc-mut">· ${esc(r.who)}</small>` : ''}</span><b>${money(r.amt)}</b></div>`).join('')}</div></div>`;

  // ---------- ADD EXPENSE (the hero) ----------
  const itemDrop = (idx) => {
    const l = S.lines[idx], q = (l.item_name || '').trim().toLowerCase();
    const matches = liveItems().filter((i) => i.name.toLowerCase().includes(q));
    const exact = liveItems().some((i) => i.name.toLowerCase() === q);
    if (!q && !matches.length) return '';
    return `<div class="pc-drop">${matches.slice(0, 8).map((i) =>
        `<div class="pc-opt" data-pickitem="${idx}" data-id="${i.id}" data-nm="${esc(i.name)}" data-icat="${esc(i.cat || '')}"><span>${esc(i.name)}</span>${i.cat ? `<small class="pc-mut">${esc(i.cat)}</small>` : ''}</div>`).join('')}
      ${q && !exact ? `<div class="pc-opt new" data-newitem="${idx}">${esc(L('newItem').replace('{x}', l.item_name))}</div>` : ''}</div>`;
  };
  const lineHtml = (l, idx) => {
    const amt = calcExpr(l.amount_expr);
    const it = items().find((i) => String(i.id) === String(l.item_id));
    const usual = it && it.usual ? Number(it.usual) : 0;
    const high = usual > 0 && amt > 0 && amt >= usual * 3 && amt - usual > 50;
    return `<div class="pc-line" data-ln="${idx}">
      <div class="pc-l-top"><b>${esc(L('item'))} ${idx + 1}</b>${S.lines.length > 1 ? `<button class="pc-x" data-rmln="${idx}">✕ ${esc(L('remove'))}</button>` : ''}</div>
      <input class="pc-in it" data-it="${idx}" placeholder="${esc(L('search'))}" value="${esc(l.item_name)}" autocomplete="off" style="margin-top:6px">
      ${S.pick === idx ? itemDrop(idx) : ''}
      <div style="margin-top:8px"><small class="pc-mut">${esc(L('category'))}</small>
        <div class="pc-chips">${cats().map((c) => `<button type="button" class="pc-chip cat ${l.category === c.name ? 'on' : ''}" data-cat="${idx}" data-nm="${esc(c.name)}">${esc(c.name)}</button>`).join('')}
          <button type="button" class="pc-chip" data-addcat="${idx}">+ ${esc(L('addCat'))}</button></div></div>
      <div style="margin-top:6px"><small class="pc-mut">${esc(L('amount'))} (₹) — 30+20</small>
        <input class="pc-in am" data-am="${idx}" inputmode="text" placeholder="0" value="${esc(l.amount_expr)}" autocomplete="off">
        ${amt > 0 && /[+\-]/.test(l.amount_expr) ? `<div class="pc-mut" style="font-size:13px;margin-top:2px">= ${money(amt)}</div>` : ''}
        ${high ? `<div class="pc-warn">${esc(L('usualHigh').replace('{x}', money(usual)).replace('{y}', money(amt)))}</div>` : ''}</div>
    </div>`;
  };
  const addHtml = () => CSS + `<div class="pc-wrap">
    ${S.lines.map(lineHtml).join('')}
    <button class="pc-chip" data-addln style="min-height:44px">${esc(L('addLine'))}</button>
    <div class="pc-card"><label><small class="pc-mut">${esc(L('date'))}</small><input class="pc-in" id="pc-exp-date" type="date" max="${istDay()}" value="${esc(S.expDate || istDay())}"></label></div>
    <div class="pc-tot"><span>${esc(L('total'))}</span><span>${money(lineTotal())}</span></div>
    ${S.msg ? `<div class="pc-card pc-warn">${esc(S.msg)}</div>` : ''}
    <button class="btn-main big" data-saveadd style="width:100%;min-height:54px">${esc(L('saveAll'))} · ${money(lineTotal())}</button></div>`;

  // ---------- CASH RECEIVED ----------
  const cashHtml = () => { const c = S.cash, amt = calcExpr(c.amount);
    return CSS + `<div class="pc-wrap">
    <div class="pc-card">
      <small class="pc-mut">${esc(L('amount'))} (₹)</small>
      <input class="pc-in" id="pc-cash-amt" inputmode="text" placeholder="0" value="${esc(c.amount)}" autocomplete="off">
      ${amt > 0 && /[+\-]/.test(c.amount) ? `<div class="pc-mut" style="font-size:13px">= ${money(amt)}</div>` : ''}
      <div style="margin-top:10px"><small class="pc-mut">${esc(L('givenBy'))}</small>
        <div class="pc-chips">${givers().map((g) => `<button type="button" class="pc-chip ${c.given_by === g.name ? 'on' : ''}" data-giver="${esc(g.name)}">${esc(g.name)}</button>`).join('')}
          <button type="button" class="pc-chip" data-addgiver>+ ${esc(L('addGiver'))}</button></div></div>
      <label style="display:block;margin-top:10px"><small class="pc-mut">${esc(L('date'))}</small><input class="pc-in" id="pc-cash-date" type="date" max="${istDay()}" value="${esc(c.date)}"></label>
      <label style="display:block;margin-top:10px"><small class="pc-mut">${esc(L('note'))}</small><input class="pc-in" id="pc-cash-note" value="${esc(c.note)}" autocomplete="off"></label>
    </div>
    ${S.msg ? `<div class="pc-card pc-warn">${esc(S.msg)}</div>` : ''}
    <button class="btn-main big" data-savecash style="width:100%;min-height:54px">${esc(L('save'))}${amt > 0 ? ' · ' + money(amt) : ''}</button></div>`;
  };

  // ---------- ALL EXPENSES ----------
  const allHtml = () => { const d = S.d; if (!d) return CSS + skelHome();
    const k = S.allq.trim().toLowerCase();
    const rows = (d.recent || []).filter((r) => !k || `${r.item} ${r.cat || ''} ${r.who || ''}`.toLowerCase().includes(k));
    return CSS + `<div class="pc-wrap">
      <input class="pc-in" id="pc-allq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.allq)}" autocomplete="off" style="margin:6px 0">
      <div class="pc-card">${rows.length ? rows.map((r) => `<div class="pc-row"><span>${esc(fmtDate(r.date))} · ${esc(r.item)}${r.cat ? ` <small class="pc-mut">· ${esc(r.cat)}</small>` : ''}${r.expr && /[+\-]/.test(r.expr) ? ` <small class="pc-mut">(${esc(r.expr)})</small>` : ''}</span><span><b>${money(r.amt)}</b> <button class="pc-x pc-del" data-cancel="${r.id}">✕</button></span></div>`).join('') : `<p class="pc-mut">${esc(L('none'))}</p>`}</div></div>`;
  };

  // ---------- ALL ITEMS (+ archive) ----------
  const itemsHtml = () => { const k = S.itemq.trim().toLowerCase();
    const list = items().filter((i) => !k || i.name.toLowerCase().includes(k));
    return CSS + `<div class="pc-wrap">
      <input class="pc-in" id="pc-itemq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.itemq)}" autocomplete="off" style="margin:6px 0">
      <div class="pc-card">${list.map((i) => `<div class="pc-row"><span>${esc(i.name)}${i.cat ? ` <small class="pc-mut">· ${esc(i.cat)}</small>` : ''}${i.archived ? ` <small class="pc-mut">· ${esc(L('archived'))}</small>` : ''}</span>
        <button class="pc-chip" data-arch="${i.id}" data-restore="${i.archived ? 1 : 0}">${esc(i.archived ? L('restore') : L('archive'))}</button></div>`).join('')}</div></div>`;
  };

  // ---------- DAY-END COUNT (S1) ----------
  const countHtml = () => { const cnt = calcExpr(S.count), exp = S.d ? S.d.float : 0, diff = cnt - exp;
    return CSS + `<div class="pc-wrap">
      <div class="pc-card"><div class="pc-row"><span>${esc(L('expected'))}</span><b>${money(exp)}</b></div>
        <label style="display:block;margin-top:10px"><small class="pc-mut">${esc(L('counted'))}</small><input class="pc-in" id="pc-count" inputmode="text" placeholder="0" value="${esc(S.count)}" autocomplete="off"></label>
        ${S.count ? `<div class="pc-row"><span>${esc(L('diff'))}</span><b class="${diff === 0 ? '' : ''}" style="color:${diff === 0 ? 'var(--green,#1B6E45)' : 'var(--red,#A8322A)'}">${diff === 0 ? esc(L('ok')) : money(Math.abs(diff)) + ' ' + esc(diff < 0 ? L('short') : L('over'))}</b></div>` : ''}</div>
      <button class="btn-main big" data-savecount style="width:100%;min-height:54px">${esc(L('countSave'))}</button></div>`;
  };

  // ---------- SETTLE (owner) ----------
  const settleHtml = () => { const d = S.d; if (!d) return CSS + skelHome();
    const spent = (d.by_cat || []).reduce((a, c) => a + Number(c.amt), 0);
    return CSS + `<div class="pc-wrap">
      <div class="pc-stat"><div class="s"><small>${esc(L('cashAdded'))}</small><b>${money((d.by_giver || []).reduce((a, g) => a + Number(g.amt), 0))}</b></div>
        <div class="s"><small>${esc(L('spent'))}</small><b>${money(spent)}</b></div>
        <div class="s"><small>${esc(L('closing'))}</small><b>${money(d.float)}</b></div></div>
      ${(d.by_cat || []).length ? `<div class="pc-card"><b>${esc(L('byCat'))}</b><div style="margin-top:6px">${d.by_cat.map((c) => `<div class="pc-row"><span>${esc(c.cat)}</span><b>${money(c.amt)}</b></div>`).join('')}<div class="pc-tot"><span>${esc(L('spent'))}</span><span>${money(spent)}</span></div></div></div>` : `<div class="pc-card pc-mut">${esc(L('nothingOpen'))}</div>`}
      <div class="pc-card pc-warn">${esc(L('settleQ'))}</div>
      <button class="btn-main big" data-settle style="width:100%;min-height:54px">${esc(L('settleGo'))}</button></div>`;
  };

  const skelHome = () => `<div class="pc-wrap"><div class="pc-float"><small>${esc(L('inHand'))}</small><b>…</b></div><div class="pc-card">…</div></div>`;

  const titleFor = { home: 'title', add: 'add', cash: 'cashIn', all: 'all', items: 'seeAll', count: 'count', settle: 'settle', bill: 'bill' };
  const bodyFor = () => ({ home: homeHtml, add: addHtml, cash: cashHtml, all: allHtml, items: itemsHtml, count: countHtml, settle: settleHtml, bill: () => CSS + '<div class="pc-wrap" id="pc-bill"></div>' }[S.view] || homeHtml)();

  // ---------- draw + wire ----------
  const draw = () => {
    const onHome = S.view === 'home';
    const backBar = onHome ? '' : `<button class="pc-chip" data-pcback style="margin:8px 2px 0;min-height:44px">← ${esc(L('back'))}</button>`;
    softSet(root).innerHTML = topBar({ title: L(titleFor[S.view] || 'title'), me: me && me.name, homeId: 'pch' })
      + `<main class="rh-enter" data-route-bare data-route="pc/${S.view}">${backBar}${bodyFor()}</main>`;
    setTitle('Office cash', onHome ? '' : L(titleFor[S.view] || ''));
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = f);
    const inp = (sel, f) => { const e = root.querySelector(sel); if (e) e.oninput = () => f(e); };
    // logo/name: from a sub-screen go back to the app home; from home exit to the Ruh hub
    on('#pch', () => { if (S.view !== 'home') { S.view = 'home'; S.msg = ''; S.pick = -1; draw(); } else goHome(); });
    on('[data-pcback]', () => { S.view = 'home'; S.msg = ''; S.pick = -1; draw(); });
    on('[data-go]', (e) => { S.view = e.currentTarget.dataset.go; S.msg = ''; if (S.view === 'add') { S.lines = [{ item_id: '', item_name: '', category: '', amount_expr: '' }]; S.expDate = istDay(); } draw(); });

    if (S.view === 'add') wireAdd(on, inp);
    if (S.view === 'bill') import('../../shared/bill_pay.js').then((m) => { const el = root.querySelector('#pc-bill'); if (el) m.mountBillPay(el, { door: 'ruh_billpay_cash', onDone: () => load(false) }); });
    if (S.view === 'cash') wireCash(on, inp);
    if (S.view === 'all') { inp('#pc-allq', (e) => { S.allq = e.value; softly('#pc-allq', draw); focusEnd('#pc-allq'); });
      on('[data-cancel]', (e) => cancelEntry(e.currentTarget.dataset.cancel, 'exp')); }
    if (S.view === 'items') { inp('#pc-itemq', (e) => { S.itemq = e.value; softly('#pc-itemq', draw); focusEnd('#pc-itemq'); });
      on('[data-arch]', async (e) => { const b = e.currentTarget; const r = await save('ruh_pc_item_archive', { p: { id: b.dataset.arch, restore: b.dataset.restore === '1' } }, b).catch(() => null); if (r && r.ok) await load(true); }); }
    if (S.view === 'count') { inp('#pc-count', (e) => { S.count = cleanAmt(e.value); e.value = S.count; });
      on('[data-savecount]', async (e) => { const r = await save('ruh_pc_daycount', { p: { counted: S.count } }, e.currentTarget).catch(() => null);
        if (r && r.ok) { toast(r.diff === 0 ? L('ok') : money(Math.abs(r.diff)) + ' ' + (r.diff < 0 ? L('short') : L('over'))); S.count = ''; S.view = 'home'; await load(true); } }); }
    if (S.view === 'settle') on('[data-settle]', async (e) => { const r = await save('ruh_pc_settle', { p: {} }, e.currentTarget).catch(() => null);
      if (r && r.ok) { toast(msg(r) || L('closed')); S.view = 'home'; await load(true); } else S.msg = msg(r) || ''; draw(); });
  };

  const focusEnd = (sel) => { const n = root.querySelector(sel); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch {} } };
  const msg = (r) => r && (r['msg_' + lang()] || r.msg);

  function wireAdd(on, inp) {
    S.lines.forEach((l, idx) => {
      const it = root.querySelector(`.it[data-it="${idx}"]`);
      if (it) { it.oninput = () => { S.lines[idx].item_name = it.value; S.lines[idx].item_id = ''; S.pick = idx; softly(`.it[data-it="${idx}"]`, draw); focusEnd(`.it[data-it="${idx}"]`); };
        it.onfocus = () => { if (S.pick !== idx) { S.pick = idx; draw(); } }; }
      const am = root.querySelector(`.am[data-am="${idx}"]`);
      if (am) am.oninput = () => { S.lines[idx].amount_expr = cleanAmt(am.value); am.value = S.lines[idx].amount_expr; softly(`.am[data-am="${idx}"]`, draw); focusEnd(`.am[data-am="${idx}"]`); };
    });
    on('[data-pickitem]', (e) => { const b = e.currentTarget, i = +b.dataset.pickitem; S.lines[i].item_id = b.dataset.id; S.lines[i].item_name = b.dataset.nm; if (b.dataset.icat && !S.lines[i].category) S.lines[i].category = b.dataset.icat; S.pick = -1; draw(); });
    on('[data-newitem]', (e) => { const i = +e.currentTarget.dataset.newitem; S.lines[i].item_id = ''; S.pick = -1; draw(); });   // keep typed name; server creates it on save
    on('[data-cat]', (e) => { const b = e.currentTarget, i = +b.dataset.cat; S.lines[i].category = S.lines[i].category === b.dataset.nm ? '' : b.dataset.nm; draw(); });
    on('[data-addcat]', async (e) => { const i = +e.currentTarget.dataset.addcat; const nm = (prompt(L('addCat')) || '').trim(); if (!nm) return; const r = await save('ruh_pc_cat_add', { p: { name: nm } }).catch(() => null); if (r && r.ok) { S.lines[i].category = r.name; await load(true); } });
    on('[data-addln]', () => { S.lines.push({ item_id: '', item_name: '', category: '', amount_expr: '' }); S.pick = -1; draw(); });
    on('[data-rmln]', (e) => { S.lines.splice(+e.currentTarget.dataset.rmln, 1); S.pick = -1; draw(); });
    const dt = root.querySelector('#pc-exp-date'); if (dt) dt.onchange = () => { S.expDate = dt.value; };
    on('[data-saveadd]', async (e) => {
      const lines = S.lines.map((l) => ({ item_id: l.item_id, item_name: l.item_name, category: l.category, amount_expr: l.amount_expr })).filter((l) => (l.item_name || l.item_id) && calcExpr(l.amount_expr) > 0);
      if (!lines.length) { S.msg = L('typeAmt'); return draw(); }
      const r = await save('ruh_pc_add', { p: { lines, date: S.expDate || istDay() } }, e.currentTarget).catch(() => null);
      if (r && r.ok) { toast(msg(r) || L('save')); S.lines = [{ item_id: '', item_name: '', category: '', amount_expr: '' }]; S.view = 'home'; S.msg = ''; await load(true); }
      else { S.msg = msg(r) || L('typeAmt'); draw(); }
    });
  }

  function wireCash(on, inp) {
    const am = root.querySelector('#pc-cash-amt'); if (am) am.oninput = () => { S.cash.amount = cleanAmt(am.value); am.value = S.cash.amount; const t = root.querySelector('[data-savecash]'); const v = calcExpr(S.cash.amount); if (t) t.textContent = `${L('save')}${v > 0 ? ' · ' + money(v) : ''}`; };
    on('[data-giver]', (e) => { S.cash.given_by = e.currentTarget.dataset.giver; draw(); });
    on('[data-addgiver]', async () => { const nm = (prompt(L('addGiver')) || '').trim(); if (!nm) return; const r = await save('ruh_pc_giver_add', { p: { name: nm } }).catch(() => null); if (r && r.ok) { S.cash.given_by = r.name; await load(true); } });
    const dt = root.querySelector('#pc-cash-date'); if (dt) dt.onchange = () => { S.cash.date = dt.value; };
    const nt = root.querySelector('#pc-cash-note'); if (nt) nt.oninput = () => { S.cash.note = nt.value; };
    on('[data-savecash]', async (e) => {
      const r = await save('ruh_pc_cash_in', { p: { amount: S.cash.amount, date: S.cash.date, given_by: S.cash.given_by, note: S.cash.note } }, e.currentTarget).catch(() => null);
      if (r && r.ok) { toast(msg(r) || L('save')); S.cash = { amount: '', date: istDay(), given_by: '', note: '' }; S.view = 'home'; S.msg = ''; await load(true); }
      else { S.msg = msg(r) || L('typeAmt'); draw(); }
    });
  }

  async function cancelEntry(id, what) {
    if (!confirm(L('remove1'))) return;
    const r = await save('ruh_pc_cancel', { p: { id, what } }).catch(() => null);
    if (r && r.ok) { toast(msg(r) || L('removed')); await load(true); } else if (r && r.msg) toast(msg(r));
  }

  const load = async (redraw) => { try { const d = await rpc('ruh_pc_home'); if (d && d.ok) S.d = d; } catch {} if (redraw || S.view === 'home') draw(); };

  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): the address already named the screen (/pettycash/-/pc/all); now opening that address, or Back, shows it
  const onRoute = (e) => { const q = e.detail || {}, it = q.item || []; if (q.app !== 'pettycash' || !root.isConnected) return;
    const v = it[0] === 'pc' && titleFor[it[1]] ? it[1] : 'home'; if (v === S.view) return;
    S.view = v; S.msg = ''; S.pick = -1; if (v === 'add' && !S.expDate) S.expDate = istDay(); draw(); };
  try { if (window.__ruhPtRoute) removeEventListener('ruh:route', window.__ruhPtRoute); window.__ruhPtRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  draw(); load(true);
  const timer = setInterval(() => { if (!root.querySelector('[data-route^="pc/"]')) return clearInterval(timer); if (!document.hidden && S.view === 'home') load(false); }, 25000);
}
