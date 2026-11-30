// Business Analysis (rulebook "Rulebook – Business Analysis"; server build 30 Nov 2026 night). READ-ONLY: the Google app
// still reads the Ruh Reports folder; the sync copies what it read. Health out of 100, Do this today, Customers, Designs,
// Money (next 30 days, months, forecast), Marketplace, Uploads. Money screens only for "Full View Only For" (Settings).
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo } from '../../shared/clean.js';
import { navHtml, card, grid, rows, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtMonth } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Business Analysis', home: 'Health', cust: 'Customers', des: 'Designs', money: 'Money', mkt: 'Marketplace', up: 'Uploads',
    health: 'Business health', today: 'Do this today', growth: 'Growth', dues: 'Dues', returns: 'Returns', speed: 'Payment speed',
    collect: 'Collect', call: 'Call', make: 'Make again', clear: 'Clear stock', days: 'days', sales: 'Sales 90 days', prev: 'Before',
    o90: 'Over 90 days', payDays: 'Paid in', in30: 'Coming in · 30 days', out30: 'Going out · 30 days', forecast: 'Next month (forecast)',
    months: 'Sales by month', orders: 'Orders', ret: 'Returns', rto: 'RTO', stock: 'Stock', sold: 'Sold 90 days', last: 'Last order',
    Active: 'Active', Quiet: 'Quiet', Lost: 'Lost', search: 'Search', none: 'Nothing here', upto: 'Data up to', rows: 'rows', all: 'All',
    noMoney: 'Money screens are only for the owner.', h1: 'The Google app reads new reports. Here you see the results.' },
  hi: { title: 'बिज़नेस एनालिसिस', home: 'हेल्थ', cust: 'ग्राहक', des: 'डिज़ाइन', money: 'पैसा', mkt: 'मार्केटप्लेस', up: 'अपलोड',
    health: 'बिज़नेस हेल्थ', today: 'आज यह करें', growth: 'बढ़त', dues: 'बकाया', returns: 'रिटर्न', speed: 'भुगतान गति',
    collect: 'वसूली', call: 'फ़ोन', make: 'फिर बनाएँ', clear: 'स्टॉक निकालें', days: 'दिन', sales: 'बिक्री 90 दिन', prev: 'पहले',
    o90: '90 दिन से ऊपर', payDays: 'भुगतान में', in30: 'आएगा · 30 दिन', out30: 'जाएगा · 30 दिन', forecast: 'अगला महीना (अनुमान)',
    months: 'महीने की बिक्री', orders: 'ऑर्डर', ret: 'रिटर्न', rto: 'RTO', stock: 'स्टॉक', sold: 'बिका 90 दिन', last: 'आख़िरी ऑर्डर',
    Active: 'चालू', Quiet: 'शांत', Lost: 'खोया', search: 'खोजें', none: 'कुछ नहीं', upto: 'डेटा तक', rows: 'लाइन', all: 'सभी',
    noMoney: 'पैसे की स्क्रीन केवल मालिक के लिए।', h1: 'Google ऐप नई रिपोर्ट पढ़ता है। यहाँ नतीजे दिखते हैं।' },
  bn: { title: 'ব্যবসা বিশ্লেষণ', home: 'হেলথ', cust: 'গ্রাহক', des: 'ডিজাইন', money: 'টাকা', mkt: 'মার্কেটপ্লেস', up: 'আপলোড',
    health: 'ব্যবসার হেলথ', today: 'আজ এটা করুন', growth: 'বৃদ্ধি', dues: 'বকেয়া', returns: 'রিটার্ন', speed: 'পেমেন্টের গতি',
    collect: 'আদায়', call: 'ফোন', make: 'আবার বানান', clear: 'স্টক বের করুন', days: 'দিন', sales: 'বিক্রি ৯০ দিন', prev: 'আগে',
    o90: '৯০ দিনের বেশি', payDays: 'পেমেন্টে', in30: 'আসবে · ৩০ দিন', out30: 'যাবে · ৩০ দিন', forecast: 'পরের মাস (অনুমান)',
    months: 'মাসের বিক্রি', orders: 'অর্ডার', ret: 'রিটার্ন', rto: 'RTO', stock: 'স্টক', sold: 'বিক্রি ৯০ দিন', last: 'শেষ অর্ডার',
    Active: 'চালু', Quiet: 'চুপ', Lost: 'হারানো', search: 'খুঁজুন', none: 'কিছু নেই', upto: 'ডেটা পর্যন্ত', rows: 'লাইন', all: 'সব',
    noMoney: 'টাকার স্ক্রিন শুধু মালিকের জন্য।', h1: 'Google অ্যাপ নতুন রিপোর্ট পড়ে। এখানে ফল দেখা যায়।' },
};
const L = pick(W);
const M = (v) => fmtMoney(v, { short: true });

export function openBA(root, goHome, me) {
  const S = { d: LS.json('ruh.ba'), tab: 'home', q: '', st: 'all' };
  const D = () => S.d || { me: {}, parts: {}, today: [], customers: [], designs: [], uploads: [], market: [] };
  const homeHtml = () => {
    const d = D(), n = d.nums || {};
    const tone = d.health >= 75 ? 'green' : d.health >= 50 ? 'amber' : 'red';
    return `${grid([
      card('health', 'chart', L('health'), `<div class="stats"><div class="stat"><span>${esc(L('health'))}</span><b class="${tone === 'red' ? 'bad' : ''}">${fmtNum(d.health)}/100</b></div></div>
        ${rows([{ n: d.parts.growth, label: L('growth') + ' /25', go: 'cust' }, { n: d.parts.dues, label: L('dues') + ' /25', go: 'money' },
          { n: d.parts.returns, label: L('returns') + ' /25', go: 'des' }, { n: d.parts.speed, label: L('speed') + ' /25', go: 'money' }])}`),
      d.me.money ? card('nums', 'rupee', L('sales'), `<div class="stats"><div class="stat"><span>${esc(L('sales'))}</span><b>${M(n.sales)}</b><i>${esc(L('prev'))} ${M(n.sales_prev)}</i></div>
        <div class="stat"><span>${esc(L('o90'))}</span><b class="bad">${M(n.over90)}</b></div><div class="stat"><span>${esc(L('returns'))}</span><b>${fmtNum(n.returns_pct)}%</b></div>
        <div class="stat"><span>${esc(L('payDays'))}</span><b>${fmtNum(n.pay_days)} ${esc(L('days'))}</b></div></div>`) : null,
    ].filter(Boolean))}
      ${d.me.money ? `<section class="card"><h3>${esc(L('today'))}</h3>${d.today.map((t) => `<div class="ag-todo"><b>${esc(L(t.k))}</b> · ${esc(t.k === 'make' ? t.p : fmtName(t.p))}
        · ${M(t.amt)}${t.days ? ` · ${fmtNum(t.days)} ${esc(L('days'))}` : ''}${t.k === 'make' ? ` · ${esc(L('stock'))} ${fmtNum(t.stock)}` : ''}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`
        : `<div class="card muted">${esc(L('noMoney'))}</div>`}
      <div class="muted">${esc(L('upto'))} ${esc(fmtDate(d.last))}</div>${howTo(esc(L('h1')))}`;
  };
  const custHtml = () => {
    const k = S.q.trim().toLowerCase();
    const list = D().customers.filter((c) => (S.st === 'all' || c.state === S.st) && (!k || `${c.p} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k)));
    return `<div class="rp-row">${['all', 'Active', 'Quiet', 'Lost'].map((s) => `<button class="chip${S.st === s ? ' on' : ''}" data-st="${s}">${esc(L(s))}</button>`).join('')}</div>
      <input id="bq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}"><div data-blist>${list.slice(0, 100).map((c) => listCard({ title: `<b>${esc(fmtName(c.p))}</b>`,
      status: (c.grade ? statusChip(c.grade) : '') + statusChip(L(c.state), c.state === 'Active' ? 'green' : c.state === 'Lost' ? 'red' : 'amber'),
      sub: dots(`<b>${M(c.s12)}</b>`, c.o90 ? `<span class="bad">${esc(L('o90'))} ${M(c.o90)}</span>` : '', `${esc(L('last'))} ${esc(fmtDate(c.last))}`, c.gap ? `~${fmtNum(c.gap)} ${esc(L('days'))}` : ''),
      extra: `<div class="lc-2 muted">${esc(dots(fmtName(c.city || ''), c.agent || '', c.credit ? c.credit + ' ' + L('days') : ''))}</div>` })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>`;
  };
  const desHtml = () => {
    const k = S.q.trim().toUpperCase();
    const list = D().designs.filter((x) => (S.st === 'all' || x.act === S.st) && (!k || String(x.d).includes(k)));
    return `<div class="rp-row">${[['all', 'all'], ['make', 'make'], ['clear', 'clear']].map(([s, w]) => `<button class="chip${S.st === s ? ' on' : ''}" data-st="${s}">${esc(L(w))}</button>`).join('')}</div>
      <input id="bq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}"><div data-blist>${list.slice(0, 120).map((x) => listCard({ title: `<b>${esc(x.d)}</b>`,
      status: x.act === 'make' ? statusChip(L('make'), 'green') : x.act === 'clear' ? statusChip(L('clear'), 'red') : '',
      sub: dots(`${esc(L('sold'))} ${fmtNum(x.qty)}`, `${esc(L('stock'))} ${fmtNum(x.stock)}`, x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}` : '', x.amt ? M(x.amt) : ''),
      extra: x.sizes ? `<div class="lc-2 muted">${esc(Object.entries(x.sizes).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, q]) => `${s} ${q}`).join(' · '))}${x.colours ? ' | ' + esc(Object.entries(x.colours).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, q]) => `${s} ${q}`).join(' · ')) : ''}</div>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>`;
  };
  const moneyHtml = () => {
    const m = D().money || {}; const mx = Math.max(1, ...(m.months || []).map((x) => x.sales));
    return `<div class="stats"><div class="stat"><span>${esc(L('in30'))}</span><b>${M(m.in30)}</b></div><div class="stat"><span>${esc(L('out30'))}</span><b>${M(m.out30)}</b></div>
      <div class="stat"><span>${esc(L('forecast'))}</span><b>${M(m.forecast)}</b></div></div>
      <section class="card"><h3>${esc(L('months'))}</h3>${(m.months || []).map((x) => `<div class="ag-todo" style="display:grid;grid-template-columns:64px 1fr 80px;gap:8px;align-items:center">
        <span>${esc(fmtMonth(x.m))}</span><i style="display:block;height:10px;border-radius:5px;background:var(--rose,#8b3a4a);width:${Math.round(x.sales / mx * 100)}%"></i><b class="n">${M(x.sales)}</b></div>`).join('')}</section>`;
  };
  const mktHtml = () => D().market.map((c) => listCard({ title: `<b>${esc(c.ch)}</b>`, sub: dots(`${esc(L('orders'))} ${fmtNum(c.orders)}`,
    `${esc(L('ret'))} ${fmtNum(c.ret)} (${fmtNum(Math.round(c.ret / Math.max(c.orders, 1) * 100))}%)`, `${esc(L('rto'))} ${fmtNum(c.rto)} (${fmtNum(Math.round(c.rto / Math.max(c.orders, 1) * 100))}%)`, c.amt ? M(c.amt) : '') })).join('')
    || `<div class="card muted">${esc(L('none'))}</div>`;
  const upHtml = () => D().uploads.map((u) => listCard({ title: `<b>${esc(u.report || '')}</b>`, status: u.status ? statusChip(u.status, /fail|error|not/i.test(u.status) ? 'red' : '') : '',
    sub: dots(esc(u.file || ''), u.at ? esc(fmtDate(String(u.at).slice(0, 10))) : '', u.rows != null ? `${fmtNum(u.rows)} ${esc(L('rows'))}` : ''),
    extra: u.note ? `<div class="lc-2 muted">${esc(u.note)}</div>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`;

  const draw = () => {
    const d = D(), money = d.me.money;
    const nav = [{ key: 'home', name: L('home'), ic: 'chart' }, money ? { key: 'cust', name: L('cust'), ic: 'users' } : null, { key: 'des', name: L('des'), ic: 'box' },
      money ? { key: 'money', name: L('money'), ic: 'rupee' } : null, money ? { key: 'mkt', name: L('mkt'), ic: 'truck' } : null, { key: 'up', name: L('up'), ic: 'file' }].filter(Boolean);
    if (!nav.find((x) => x.key === S.tab)) S.tab = 'home';
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'bah' }) + navHtml(nav, S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:960px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>'
        : { home: homeHtml, cust: custHtml, des: desHtml, money: moneyHtml, mkt: mktHtml, up: upHtml }[S.tab]()}</main>`;
    setTitle('Business Analysis', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    on('#bah', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.q = ''; S.st = 'all'; draw(); });
    on('[data-st]', (b) => { S.st = b.dataset.st; draw(); });
    const bq = root.querySelector('#bq');
    if (bq) bq.oninput = () => { S.q = bq.value; const tmp = document.createElement('div'); tmp.innerHTML = S.tab === 'cust' ? custHtml() : desHtml();
      root.querySelector('[data-blist]').replaceWith(tmp.querySelector('[data-blist]')); };
    wireDash(root, (go) => { S.tab = go; draw(); });
  };
  const load = async () => {
    try { S.d = await rpc('ruh_ba_home'); LS.put('ruh.ba', S.d); } catch (e) { /* keep saved data */ }
    if (!document.activeElement || document.activeElement.id !== 'bq') draw();
  };
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#bah')) return clearInterval(timer); load(); }, 60000);
}
