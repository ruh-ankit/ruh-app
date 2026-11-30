// Customer App — staff side on the server (rulebook "Rulebook – Customer App" + PRE-ORDER, 30 Nov 2026 night, TEST).
// Customers do not sign in yet (Ankit). Staff: Book for a customer (shop → cart → order; repeat designs only, free stock and
// price checked on the server, designs in production go to pre-orders) · Orders (Super Admin approves / rejects / steps back;
// staff pack / dispatch) · Customers (account: bills, payments, amount to pay; their orders = "view as customer").
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName } from '../../shared/format.js';
import { toast, sure } from '../../shared/ui.js';
import { lightbox } from '../../shared/photo.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Customer App', book: 'Book', orders: 'Orders', custs: 'Customers', cart: 'Cart', pick: 'Pick customer', search: 'Search',
    add: 'Add', place: 'Place order', pre: 'Pre-order', inProd: 'In production', ready: 'Ready by', pcs: 'pcs', total: 'Total', empty: 'Cart is empty',
    Placed: 'Placed', Approved: 'Approved', Packed: 'Packed', Dispatched: 'Dispatched', Rejected: 'Rejected', approve: 'Approve', reject: 'Reject',
    pack: 'Packed', dispatch: 'Dispatched', back: 'Back', stepBack: 'Step back', hold: 'On hold', holdOff: 'Holds not live yet', bills: 'Open bills',
    paid: 'Payments', due: 'To pay', days: 'days', none: 'Nothing here', change: 'Other shop', all: 'All', open: 'Open', test: 'TEST', grade: 'Grade', ins: 'Insights', top: 'Most bought', payDays: 'Pays in', onTime: 'Paid on time', retPct: 'Returns', lastOrder: 'Last order',
    h1: 'Tap a size, type pcs, Add. Free stock and price are checked when you place the order.' },
  hi: { title: 'कस्टमर ऐप', book: 'बुक', orders: 'ऑर्डर', custs: 'ग्राहक', cart: 'कार्ट', pick: 'ग्राहक चुनें', search: 'खोजें',
    add: 'जोड़ें', place: 'ऑर्डर करें', pre: 'प्री-ऑर्डर', inProd: 'बन रहा है', ready: 'तैयार', pcs: 'पीस', total: 'कुल', empty: 'कार्ट खाली है',
    Placed: 'दिया', Approved: 'मंज़ूर', Packed: 'पैक', Dispatched: 'भेजा', Rejected: 'मना', approve: 'मंज़ूर', reject: 'मना',
    pack: 'पैक हुआ', dispatch: 'भेज दिया', back: 'वापस', stepBack: 'एक कदम पीछे', hold: 'रुका है', holdOff: 'रोक अभी चालू नहीं', bills: 'खुले बिल',
    paid: 'भुगतान', due: 'देना है', days: 'दिन', none: 'कुछ नहीं', change: 'दुकान', all: 'सभी', open: 'खुले', test: 'TEST', grade: 'ग्रेड', ins: 'जानकारी', top: 'सबसे ज़्यादा ख़रीदा', payDays: 'भुगतान में', onTime: 'समय पर भुगतान', retPct: 'रिटर्न', lastOrder: 'आख़िरी ऑर्डर',
    h1: 'साइज़ छुएँ, पीस लिखें, जोड़ें। ऑर्डर पर स्टॉक और दाम जाँचे जाते हैं।' },
  bn: { title: 'কাস্টমার অ্যাপ', book: 'বুক', orders: 'অর্ডার', custs: 'গ্রাহক', cart: 'কার্ট', pick: 'গ্রাহক বাছুন', search: 'খুঁজুন',
    add: 'যোগ', place: 'অর্ডার দিন', pre: 'প্রি-অর্ডার', inProd: 'তৈরি হচ্ছে', ready: 'তৈরি', pcs: 'পিস', total: 'মোট', empty: 'কার্ট খালি',
    Placed: 'দেওয়া', Approved: 'মঞ্জুর', Packed: 'প্যাক', Dispatched: 'পাঠানো', Rejected: 'না', approve: 'মঞ্জুর', reject: 'না',
    pack: 'প্যাক হয়েছে', dispatch: 'পাঠানো হয়েছে', back: 'ফিরে যান', stepBack: 'এক ধাপ পিছনে', hold: 'আটকে', holdOff: 'আটকানো এখনও চালু নয়', bills: 'খোলা বিল',
    paid: 'পেমেন্ট', due: 'দিতে হবে', days: 'দিন', none: 'কিছু নেই', change: 'দোকান', all: 'সব', open: 'খোলা', test: 'TEST', grade: 'গ্রেড', ins: 'তথ্য', top: 'সবচেয়ে বেশি কেনা', payDays: 'পেমেন্টে', onTime: 'সময়ে পেমেন্ট', retPct: 'রিটার্ন', lastOrder: 'শেষ অর্ডার',
    h1: 'সাইজ ছুঁয়ে পিস লিখুন, যোগ করুন। অর্ডারে স্টক ও দাম দেখা হয়।' },
};
const L = pick(W);
const M = (v) => fmtMoney(v);
const photoUrl = (id) => (id ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w400` : '');

export function openCustomer(root, goHome, me) {
  const lvl = (me && me.apps && me.apps['Customer App']) || (me && me.level) || '';
  const sa = lvl === 'Super Admin', canAcct = ['Super Admin', 'Admin', 'Manager'].includes(lvl);
  const S = { tab: 'book', shop: LS.json('ruh.cust.shop'), clients: LS.json('ruh.cust.clients'), orders: null, cust: null, cart: [], q: '', cq: '', st: 'open', acct: null, see: '', open: '' };
  const client = () => (S.clients || []).find((c) => c.id === S.cust);
  const cartTotal = () => S.cart.reduce((a, l) => a + l.qty * (l.rate || 0), 0);

  const pickHtml = () => {
    const k = S.cq.trim().toLowerCase();
    const list = (S.clients || []).filter((c) => c.active && (!k || `${c.n} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k))).slice(0, 60);
    return `<h3>${esc(L('pick'))}</h3><input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">
      <div data-clist>${list.map((c) => listCard({ title: `<button class="lc-t" data-cust="${esc(c.id)}">${esc(fmtName(c.n))}</button>`,
        status: (c.grade ? statusChip(`${L('grade')} ${c.grade}`) : '') + (c.hold ? statusChip(L('hold'), 'amber') : ''), sub: esc(dots(fmtName(c.city || ''), c.agent || '')) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>`;
  };
  const designCard = (x) => {
    const sizes = (x.stock || []);
    const cols = [...new Set(sizes.map((s) => s.c))];
    return `<section class="card" data-dcard="${esc(x.d)}"><div style="display:flex;gap:12px">${x.photo ? `<img src="${esc(photoUrl(x.photo))}" alt="" loading="lazy" data-big="${esc(x.photo)}" style="width:96px;height:120px;object-fit:cover;border-radius:10px">` : ''}
      <div style="flex:1;min-width:0"><b>${esc(x.d)}</b> ${x.state === 'preorder' ? statusChip(L('pre'), 'amber') : ''}<div class="muted">${esc(dots(fmtName(x.name || ''), x.cat || '', x.rate ? M(x.rate) : ''))}</div>
      ${x.state === 'preorder' ? `<div class="muted">${esc(L('inProd'))} · ${esc(L('ready'))} ${esc(fmtDate(x.due))}</div>` : ''}</div></div>
      ${x.state === 'in_stock' ? cols.map((c) => `<div class="rp-row"><b style="min-width:42px">${esc(c)}</b>${sizes.filter((s) => s.c === c).map((s) =>
        `<button class="chip" data-sz="${esc(x.d)}|${esc(c)}|${esc(s.s)}" ${s.q > 0 ? '' : 'disabled'}>${esc(s.s)} · ${fmtNum(s.q)}</button>`).join('')}</div>`).join('')
        : `<div class="rp-row">${(x.production || []).map((p) => `<button class="chip" data-sz="${esc(x.d)}|${esc(p.colour)}|">${esc(p.colour)} · ${fmtNum(p.pcs)}</button>`).join('')}</div>`}
      </section>`;
  };
  const shopHtml = () => {
    const k = S.q.trim().toUpperCase();
    const list = (S.shop || []).filter((x) => !k || `${x.d} ${x.name || ''} ${x.cat || ''}`.toUpperCase().includes(k)).slice(0, 40);
    return `<div class="rp-row"><b>${esc(fmtName(client().n))}</b>${client().hold ? statusChip(L('hold'), 'amber') : ''}<button data-uncust>${esc(L('change'))}</button>
      <button class="btn-main" data-tocart>${esc(L('cart'))} · ${fmtNum(S.cart.length)}</button></div>
      <input id="sq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      <div data-slist>${list.map(designCard).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>${howTo(esc(L('h1')))}`;
  };
  const cartHtml = () => `<button data-tab="book">← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('cart'))} · ${esc(fmtName(client().n))}</h3>
    ${S.cart.map((l, i) => `<div class="ag-todo">${esc(dots(l.d, l.c, l.s || L('pre')))} · <input type="number" inputmode="numeric" min="0" data-cq="${i}" value="${l.qty}" style="width:72px"> ${esc(L('pcs'))}
      ${l.rate ? ' · ' + M(l.rate * l.qty) : ''} <button data-cdel="${i}">✕</button></div>`).join('') || `<p class="muted">${esc(L('empty'))}</p>`}
    <div><b>${esc(L('total'))} ${M(cartTotal())}</b></div>
    ${S.cart.length ? `<button class="btn-main big" data-place>${esc(L('place'))}</button>` : ''}</section>`;
  const ordersHtml = (only) => {
    const list = (S.orders || []).filter((o) => (only ? o.shop === only : true) && (S.st === 'all' || ['Placed', 'Approved', 'Packed'].includes(o.status)));
    return `${only ? '' : `<div class="rp-row">${['open', 'all'].map((k) => `<button class="chip${S.st === k ? ' on' : ''}" data-st="${k}">${esc(L(k))}</button>`).join('')}</div>`}
      ${list.map((o) => { const next = o.status === 'Placed' && sa ? ['approve', 'Approved'] : o.status === 'Approved' ? ['pack', 'Packed'] : o.status === 'Packed' ? ['dispatch', 'Dispatched'] : null;
        const opened = S.open === o.id;
        return listCard({ attr: ` data-oid="${esc(o.id)}"`, title: `<button class="lc-t" data-oopen="${esc(o.id)}">${esc(fmtName(o.shop))}</button>`,
          status: statusChip(L('test'), 'amber') + (o.hold ? statusChip(L('hold'), 'amber') : '') + statusChip(L(o.status), o.status === 'Dispatched' ? 'green' : o.status === 'Rejected' ? 'red' : ''),
          main: next && !only ? `<button class="btn-main" data-oset="${esc(o.id)}" data-do="${next[0]}">${esc(L(next[0]))}</button>` : '',
          menu: !only && sa ? menu('o' + o.id, [['Placed', 'Approved'].includes(o.status) ? { label: L('reject'), attr: `data-oset="${esc(o.id)}" data-do="reject"`, bad: true } : null,
            !['Placed', 'Rejected'].includes(o.status) ? { label: L('stepBack'), attr: `data-oset="${esc(o.id)}" data-do="back"` } : null]) : '',
          sub: dots(esc(fmtDate(String(o.at).slice(0, 10))), `${fmtNum((o.lines || []).length)} × `, M(o.total), esc(o.by || '')),
          extra: opened ? `<div class="lc-2">${(o.lines || []).map((l) => `<div>${esc(dots(l.d, l.c, l.s))} · ${o.status === 'Placed' && sa ? `<input type="number" inputmode="numeric" min="0" data-lq="${esc(l.id)}" value="${l.q}" style="width:64px">` : fmtNum(l.q)} ${esc(L('pcs'))} · ${M(l.rate)}</div>`).join('')}</div>` : '' }); }).join('')
        || `<div class="card muted">${esc(L('none'))}</div>`}`;
  };
  const custsHtml = () => {
    if (S.see) { const c = (S.clients || []).find((x) => x.id === S.see) || {}; const a = S.acct;
      return `<button data-unsee>← ${esc(L('back'))}</button><section class="card"><h3>${esc(fmtName(c.n || ''))}</h3><div class="muted">${esc(dots(fmtName(c.city || ''), c.agent || '', c.grade ? L('grade') + ' ' + c.grade : ''))}</div>
        ${a ? `<div class="stats"><div class="stat"><span>${esc(L('due'))}</span><b>${M(a.due || 0)}</b></div></div>${a.hold ? `<div class="muted">${esc(L('hold'))} · ${esc(L('holdOff'))}</div>` : ''}` : ''}</section>
        ${a ? `<section class="card"><h3>${esc(L('bills'))}</h3>${a.bills.map((b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill))} · ${M(b.amount)} · <span class="${b.days > 90 ? 'bad' : ''}">${fmtNum(b.days)} ${esc(L('days'))}</span></div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
        <section class="card"><h3>${esc(L('paid'))}</h3>${a.paid.map((p) => `<div class="ag-todo">${esc(fmtDate(p.date))} · ${M(p.amount)}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>` : ''}
        ${S.ins ? `<section class="card"><h3>${esc(L('ins'))}</h3><div class="stats"><div class="stat"><span>${esc(L('payDays'))}</span><b>${fmtNum(S.ins.pay_days)} ${esc(L('days'))}</b></div>
          <div class="stat"><span>${esc(L('onTime'))}</span><b>${fmtNum(S.ins.on_time)}%</b></div><div class="stat"><span>${esc(L('retPct'))}</span><b>${fmtNum(S.ins.returns_pct)}%</b></div>
          <div class="stat"><span>${esc(L('lastOrder'))}</span><b>${esc(fmtDate(S.ins.last_order))}</b></div></div>
          <b>${esc(L('top'))}</b>${S.ins.designs.slice(0, 10).map((x) => `<div class="ag-todo">${esc(x.d)} · ${fmtNum(x.pcs)} ${esc(L('pcs'))} · ${M(x.amt)}${x.ret ? ` · <span class="bad">${esc(L('retPct'))} ${fmtNum(x.ret)}</span>` : ''}</div>`).join('')}</section>` : ''}
        <h3>${esc(L('orders'))}</h3>${ordersHtml(c.n)}`; }
    const k = S.cq.trim().toLowerCase();
    return `<input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}"><div data-clist>${(S.clients || []).filter((c) => !k || `${c.n} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k)).slice(0, 60)
      .map((c) => listCard({ title: `<button class="lc-t" data-see="${esc(c.id)}">${esc(fmtName(c.n))}</button>`, status: (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.active ? '' : statusChip('off', 'red')),
        sub: esc(dots(fmtName(c.city || ''), c.agent || '', c.grade ? L('grade') + ' ' + c.grade : '')) })).join('')}</div>`;
  };

  const draw = () => {
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'cuh' }) +
      navHtml([{ key: 'book', name: L('book'), ic: 'plus' }, { key: 'orders', name: L('orders'), ic: 'box', n: (S.orders || []).filter((o) => o.status === 'Placed').length },
        { key: 'custs', name: L('custs'), ic: 'users' }], S.tab === 'cart' ? 'book' : S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${S.tab === 'orders' ? ordersHtml() : S.tab === 'custs' ? custsHtml()
        : S.tab === 'cart' ? cartHtml() : !S.clients ? '<div class="card muted">…</div>' : !S.cust ? pickHtml() : !S.shop ? '<div class="card muted">…</div>' : shopHtml()}</main>`;
    setTitle('Customer App', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    const after = async (r) => { if (r && r.ok) { toast(r.msg || 'OK'); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#cuh', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.see = ''; if (S.tab === 'orders') loadOrders(); draw(); });
    on('[data-cust]', (b) => { S.cust = b.dataset.cust; S.cart = []; draw(); });
    on('[data-uncust]', () => { S.cust = null; S.cart = []; draw(); });
    on('[data-tocart]', () => { S.tab = 'cart'; draw(); });
    on('[data-big]', (b) => lightbox(`https://lh3.googleusercontent.com/d/${b.dataset.big}=w1200`));
    on('[data-sz]', (b) => {
      const [d, c, s] = b.dataset.sz.split('|'); const x = (S.shop || []).find((y) => y.d === d) || {};
      const cur = S.cart.find((l) => l.d === d && l.c === c && l.s === s);
      if (cur) cur.qty += 1; else S.cart.push({ d, c, s, qty: 1, rate: x.rate ? x.rate + (/^(3XL|4XL|5XL|46|48|50)$/i.test(s) ? 100 : 0) : 0 });
      toast(`${d} ${c} ${s} · ${L('add')}`); const t = root.querySelector('[data-tocart]'); if (t) t.textContent = `${L('cart')} · ${S.cart.length}`;
    });
    root.querySelectorAll('[data-cq]').forEach((i) => i.onchange = () => { S.cart[+i.dataset.cq].qty = Math.max(0, Math.round(Number(i.value) || 0)); draw(); });
    on('[data-cdel]', (b) => { S.cart.splice(+b.dataset.cdel, 1); draw(); });
    on('[data-place]', async (b) => {
      const r = await save('ruh_cust_order', { p: { customer: S.cust, lines: S.cart.filter((l) => l.qty > 0).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty })) } }, b);
      if (await after(r)) { S.cart = []; S.tab = 'orders'; await Promise.all([loadOrders(), loadShop()]); draw(); }
    });
    on('[data-st]', (b) => { S.st = b.dataset.st; draw(); });
    on('[data-oopen]', (b) => { S.open = S.open === b.dataset.oopen ? '' : b.dataset.oopen; draw(); });
    on('[data-oset]', async (b) => {
      const d = b.dataset.do, id = b.dataset.oset;
      if (['reject', 'back'].includes(d) && !(await sure())) return;
      const lines = d === 'approve' ? Array.from(root.querySelectorAll(`[data-oid="${id}"] [data-lq]`)).map((i) => ({ id: i.dataset.lq, q: Number(i.value) })) : undefined;
      if (await after(await save('ruh_cust_order_set', { p: { id, do: d, lines } }, b))) { await loadOrders(); draw(); }
    });
    on('[data-see]', async (b) => { S.see = b.dataset.see; S.acct = null; draw(); if (!S.orders) await loadOrders();
      const c = (S.clients || []).find((x) => x.id === S.see) || {};
      S.ins = null; if (canAcct && c.key) { try { [S.acct, S.ins] = await Promise.all([rpc('ruh_cust_account', { p_key: c.key }), rpc('ruh_cust_insights', { p_key: c.key })]); } catch { } } draw(); });
    on('[data-unsee]', () => { S.see = ''; draw(); });
    const live = (id) => { const el = root.querySelector('#' + id); if (!el) return;
      el.oninput = () => { if (id === 'sq') S.q = el.value; else S.cq = el.value; draw();
        const n = root.querySelector('#' + id); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } }; };
    live('sq'); live('cq');
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const loadShop = async () => { try { S.shop = await rpc('ruh_cust_shop'); LS.put('ruh.cust.shop', S.shop); } catch { } };
  const loadOrders = async () => { try { S.orders = await rpc('ruh_cust_orders'); } catch { S.orders = S.orders || []; } };
  (async () => { draw(); try { S.clients = await rpc('ruh_cust_clients'); LS.put('ruh.cust.clients', S.clients); } catch { } draw();
    await Promise.all([loadShop(), loadOrders()]); if (!typing()) draw(); })();
  const timer = setInterval(async () => { if (!root.querySelector('#cuh')) return clearInterval(timer); if (typing() || S.tab === 'cart') return;
    await Promise.all([loadShop(), loadOrders()]); if (!typing()) draw(); }, 30000);
}
