// Customer App — staff side on the server (rulebook "Rulebook – Customer App" + PRE-ORDER, 30 Nov 2026 night, TEST).
// Customers do not sign in yet (Ankit). Staff: Book for a customer (shop → cart kept on the server → order; repeat designs only,
// free stock and price checked on the server) · Orders (Super Admin approves / rejects / steps back; staff pack / dispatch;
// Packed → Dispatched by itself when a parcel to that customer is in Parcels) · Customers (page: orders, account + PDF, parcels
// with Track, insights; Super Admin: View as customer, switch off / on) · Balances (Manager and up).
// Pre-order: designs in production are shown with the ready date; booking them waits for Ankit's go (setting "Pre-order Live").
// Customers' own app (openCustomerSelf) = the same parts; the server keeps each customer to their own data. Real logins OFF until Ankit says so.
// Super Admin: Logins (live now, recent), sign-ups (TEST only while closed), New TEST shop. Send PIN: Manager and up (TEST shops only while closed).
import { rpc } from '../../shared/auth.js';
import { save, plain } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu, stats } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtMonth } from '../../shared/format.js';
import { toast, sure, printPaper } from '../../shared/ui.js';
import { lightbox } from '../../shared/photo.js';
import { esc, LS } from '../../shared/core.js';
import { viewReal } from '../../shared/config.js';
export { customerSignIn } from './signin.js';   // the customer's sign-in screen (main.js opens it when customer logins are on)

const W = {
  en: { title: 'Customer App', book: 'Book', orders: 'Orders', custs: 'Customers', bal: 'Balances', cart: 'Cart', pick: 'Pick customer', search: 'Search',
    add: 'Add', place: 'Place order', pre: 'Pre-order', inProd: 'In production', ready: 'Ready by', preSoon: 'Pre-order opens soon', pcs: 'pcs', total: 'Total', empty: 'Cart is empty',
    Placed: 'Placed', Approved: 'Approved', Packed: 'Packed', Dispatched: 'Dispatched', Rejected: 'Rejected', approve: 'Approve', reject: 'Reject',
    pack: 'Packed', dispatch: 'Dispatched', back: 'Back', stepBack: 'Step back', hold: 'On hold', holdOff: 'Holds not live yet', bills: 'Open bills', allBills: 'Bills', rets: 'Returns',
    paid: 'Payments', due: 'To pay', days: 'days', none: 'Nothing here', change: 'Other shop', all: 'All', open: 'Open', test: 'TEST', grade: 'Grade', ins: 'Insights', top: 'Most bought', payDays: 'Pays in', onTime: 'Paid on time', retPct: 'Returns', lastOrder: 'Last order',
    acct: 'Account', parcels: 'Parcels', track: 'Track', shop: 'Shop', viewAs: 'View as customer', viewing: 'Viewing as', exit: 'Exit', off: 'Off', swOff: 'Switch off', swOn: 'Switch on',
    few: 'Few left', min: 'Minimum order', pdf: 'PDF', again: 'Order again', like: 'New designs like theirs', sizes: 'Sizes', year: 'Year', months: 'Months', custN: 'customers', over90: 'Over 90 days', oldest: 'Oldest',
    sendPin: 'Send PIN', pinIs: 'New PIN', logins: 'Logins', live: 'Live now', signups: 'Sign-ups', newShop: 'New TEST shop', shopName: 'Shop name', mobile: 'Mobile', city: 'City', saveB: 'Save',
    mins: 'min', waiting: 'Waiting', signOut: 'Sign out', recent: 'Recent', askPrice: 'Price on request', pickParcel: 'Which parcel?', noParcel: 'No parcel yet', onOrder: 'on order', notInApp: 'Not in app',
    h1: 'Tap a size to add 1 pc. Change pcs in the cart. Stock and price are checked when you place the order.' },
  hi: { title: 'कस्टमर ऐप', book: 'बुक', orders: 'ऑर्डर', custs: 'ग्राहक', bal: 'बाकी', cart: 'कार्ट', pick: 'ग्राहक चुनें', search: 'खोजें',
    add: 'जोड़ें', place: 'ऑर्डर करें', pre: 'प्री-ऑर्डर', inProd: 'बन रहा है', ready: 'तैयार', preSoon: 'प्री-ऑर्डर जल्द', pcs: 'पीस', total: 'कुल', empty: 'कार्ट खाली है',
    Placed: 'दिया', Approved: 'मंज़ूर', Packed: 'पैक', Dispatched: 'भेजा', Rejected: 'मना', approve: 'मंज़ूर', reject: 'मना',
    pack: 'पैक हुआ', dispatch: 'भेज दिया', back: 'वापस', stepBack: 'एक कदम पीछे', hold: 'रुका है', holdOff: 'रोक अभी चालू नहीं', bills: 'खुले बिल', allBills: 'बिल', rets: 'रिटर्न',
    paid: 'भुगतान', due: 'देना है', days: 'दिन', none: 'कुछ नहीं', change: 'दुकान', all: 'सभी', open: 'खुले', test: 'TEST', grade: 'ग्रेड', ins: 'जानकारी', top: 'सबसे ज़्यादा ख़रीदा', payDays: 'भुगतान में', onTime: 'समय पर भुगतान', retPct: 'रिटर्न', lastOrder: 'आख़िरी ऑर्डर',
    acct: 'खाता', parcels: 'पार्सल', track: 'ट्रैक', shop: 'दुकान', viewAs: 'ग्राहक की तरह देखें', viewing: 'देख रहे हैं', exit: 'बंद', off: 'बंद', swOff: 'बंद करें', swOn: 'चालू करें',
    few: 'कुछ ही बचे', min: 'कम से कम ऑर्डर', pdf: 'PDF', again: 'फिर से मँगाएँ', like: 'इन जैसे नए डिज़ाइन', sizes: 'साइज़', year: 'साल', months: 'महीने', custN: 'ग्राहक', over90: '90 दिन से ज़्यादा', oldest: 'सबसे पुराना',
    sendPin: 'PIN भेजें', pinIs: 'नया PIN', logins: 'लॉगिन', live: 'अभी चालू', signups: 'नए खाते', newShop: 'नई TEST दुकान', shopName: 'दुकान का नाम', mobile: 'मोबाइल', city: 'शहर', saveB: 'सेव',
    mins: 'मिनट', waiting: 'बाकी', signOut: 'बाहर निकलें', recent: 'हाल के', askPrice: 'दाम पूछें', pickParcel: 'कौन सा पार्सल?', noParcel: 'पार्सल अभी नहीं', onOrder: 'ऑर्डर पर', notInApp: 'ऐप में नहीं',
    h1: 'साइज़ छुएँ = 1 पीस। पीस कार्ट में बदलें। ऑर्डर पर स्टॉक और दाम जाँचे जाते हैं।' },
  bn: { title: 'কাস্টমার অ্যাপ', book: 'বুক', orders: 'অর্ডার', custs: 'গ্রাহক', bal: 'বাকি', cart: 'কার্ট', pick: 'গ্রাহক বাছুন', search: 'খুঁজুন',
    add: 'যোগ', place: 'অর্ডার দিন', pre: 'প্রি-অর্ডার', inProd: 'তৈরি হচ্ছে', ready: 'তৈরি', preSoon: 'প্রি-অর্ডার শীঘ্রই', pcs: 'পিস', total: 'মোট', empty: 'কার্ট খালি',
    Placed: 'দেওয়া', Approved: 'মঞ্জুর', Packed: 'প্যাক', Dispatched: 'পাঠানো', Rejected: 'না', approve: 'মঞ্জুর', reject: 'না',
    pack: 'প্যাক হয়েছে', dispatch: 'পাঠানো হয়েছে', back: 'ফিরে যান', stepBack: 'এক ধাপ পিছনে', hold: 'আটকে', holdOff: 'আটকানো এখনও চালু নয়', bills: 'খোলা বিল', allBills: 'বিল', rets: 'রিটার্ন',
    paid: 'পেমেন্ট', due: 'দিতে হবে', days: 'দিন', none: 'কিছু নেই', change: 'দোকান', all: 'সব', open: 'খোলা', test: 'TEST', grade: 'গ্রেড', ins: 'তথ্য', top: 'সবচেয়ে বেশি কেনা', payDays: 'পেমেন্টে', onTime: 'সময়ে পেমেন্ট', retPct: 'রিটার্ন', lastOrder: 'শেষ অর্ডার',
    acct: 'হিসাব', parcels: 'পার্সেল', track: 'ট্র্যাক', shop: 'দোকান', viewAs: 'গ্রাহকের মতো দেখুন', viewing: 'দেখছেন', exit: 'বন্ধ', off: 'বন্ধ', swOff: 'বন্ধ করুন', swOn: 'চালু করুন',
    few: 'অল্প বাকি', min: 'ন্যূনতম অর্ডার', pdf: 'PDF', again: 'আবার অর্ডার', like: 'এদের মতো নতুন ডিজাইন', sizes: 'সাইজ', year: 'বছর', months: 'মাস', custN: 'গ্রাহক', over90: '৯০ দিনের বেশি', oldest: 'সবচেয়ে পুরনো',
    sendPin: 'PIN পাঠান', pinIs: 'নতুন PIN', logins: 'লগইন', live: 'এখন চালু', signups: 'নতুন খাতা', newShop: 'নতুন TEST দোকান', shopName: 'দোকানের নাম', mobile: 'মোবাইল', city: 'শহর', saveB: 'সেভ',
    mins: 'মিনিট', waiting: 'বাকি', signOut: 'বেরিয়ে যান', recent: 'সাম্প্রতিক', askPrice: 'দাম জানতে চান', pickParcel: 'কোন পার্সেল?', noParcel: 'পার্সেল এখনও নেই', onOrder: 'অর্ডারে', notInApp: 'অ্যাপে নেই',
    h1: 'সাইজ ছুঁলে 1 পিস। পিস কার্টে বদলান। অর্ডারে স্টক ও দাম দেখা হয়।' },
};
const L = pick(W);
const M = (v) => fmtMoney(v);
// a saved time (UTC) → its day in India (IST, Asia/Kolkata): 00:26 IST on 1 Dec is 1 Dec, not 30 Nov
const istDay = (ts) => { const t = Date.parse(ts); return isNaN(t) ? String(ts || '').slice(0, 10) : new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10); };
const photoUrl = (id) => (id ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w400` : '');
const none = () => `<div class="card muted">${esc(L('none'))}</div>`;
const RANK = { 'Super Admin': 5, Admin: 4, Manager: 3, Employee: 2 };
const BIG = /^(3XL|4XL|5XL|46|48|50)$/i;

/** The customer's own app (signed in with mobile + PIN): same parts as "View as customer"; the server keeps them to their own data. */
export const openCustomerSelf = (root, signOut) => openCustomer(root, signOut, null, { self: true });

export function openCustomer(root, goHome, me, opt = {}) {
  const self = !!opt.self;
  const lvl = self ? 'Customer' : (me && me.apps && me.apps['Customer App']) || (me && me.level) || '';
  const rank = RANK[lvl] || 1, sa = rank === 5, canAcct = self || rank >= 3, canBook = !self && rank >= 2;
  const S = { tab: self ? 'custs' : 'book', lv: '', sup: 'live', live: null, sups: null, pinShow: null, shop: LS.json('ruh.cust.shop'), clients: LS.json('ruh.cust.clients'), set: LS.json('ruh.cust.set') || {}, orders: null, bal: null,
    cust: null, cart: [], q: '', cq: '', st: 'open', see: '', sub: self ? 'shop' : 'orders', as: self, acct: null, ins: null, parcels: null, open: '' };
  const byId = (id) => (S.clients || []).find((c) => c.id === id) || {};
  const client = () => byId(S.cust);
  const showPrice = () => !S.as || S.set.prices !== false;
  const lineRate = (l) => { const x = (S.shop || []).find((y) => y.d === l.d) || {}; return x.rate ? x.rate + (BIG.test(l.s || '') ? 100 : 0) : 0; };
  const cartTotal = () => S.cart.reduce((a, l) => a + l.qty * lineRate(l), 0);

  // cart on the server (same on every phone); quiet save 0.6 s after the last change
  let cartTimer = 0, lastSz = { k: '', t: 0 };
  const cartSave = () => { clearTimeout(cartTimer); const id = S.cust, lines = S.cart.map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty }));
    cartTimer = setTimeout(() => rpc('ruh_cust_cart_put', { p: { id, lines } }).catch(() => toast('Cart not saved', true)), 600); };
  const pickCust = async (id) => { S.cust = id; S.cart = []; S.q = ''; draw();
    try { S.cart = ((await rpc('ruh_cust_cart', { p_id: id })) || []).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: Number(l.qty) || 0 })); } catch { } draw(); };

  const custRow = (c, attr) => listCard({ title: `<button class="lc-t" ${attr}="${esc(c.id)}">${esc(fmtName(c.n))}</button>`,
    status: (c.test ? statusChip(L('test'), 'amber') : '') + (c.grade ? statusChip(`${L('grade')} ${c.grade}`) : '') + (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.active ? '' : statusChip(L('off'), 'red')),
    sub: esc(dots(fmtName(c.city || ''), c.agent || '')) });
  const findCust = (k) => (S.clients || []).filter((c) => !k || `${c.n} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k));
  const pickHtml = () => `<h3>${esc(L('pick'))}</h3><input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">
    <div data-clist>${findCust(S.cq.trim().toLowerCase()).filter((c) => c.active).slice(0, 60).map((c) => custRow(c, 'data-cust')).join('') || none()}</div>`;

  const colName = (c) => (S.set.colours && S.set.colours[String(c).toUpperCase()]) || c;
  const dash = (v, f) => (v === null || v === undefined || v === '' ? '–' : f(v));
  const designCard = (x) => {
    const sizes = x.stock || [], cols = [...new Set(sizes.map((s) => s.c))], few = Number(S.set.few) || 3;
    // q = real stock; t = pieces held by TEST orders (shown apart in TEST view, never taken off the real number)
    const tv = !viewReal(), fr = (s) => Math.max(0, (Number(s.q) || 0) - (tv ? Number(s.t) || 0 : 0));
    const isFew = sizes.some((s) => fr(s) > 0 && fr(s) <= few), pre = x.state === 'preorder', preOk = pre && S.set.pre_live === true;
    return `<section class="card" data-dcard="${esc(x.d)}"><div style="display:flex;gap:12px">${x.photo ? `<img src="${esc(photoUrl(x.photo))}" alt="" loading="lazy" data-big="${esc(x.photo)}" style="width:96px;height:120px;object-fit:cover;border-radius:10px">` : ''}
      <div style="flex:1;min-width:0"><b>${esc(x.d)}</b> ${pre ? statusChip(L('inProd'), 'amber') : isFew ? statusChip(L('few'), 'amber') : ''}
      <div class="muted">${esc(dots(fmtName(x.name || ''), x.cat || '', showPrice() ? (x.rate ? M(x.rate) : L('askPrice')) : ''))}</div>
      ${pre ? `<div class="muted">${esc(dots(`${L('ready')} ${fmtDate(x.due)}`, preOk ? '' : L('preSoon')))}</div>` : ''}</div></div>
      ${!pre ? cols.map((c) => `<div class="rp-row"><b style="min-width:42px">${esc(colName(c))}</b>${sizes.filter((s) => s.c === c).map((s) =>
        `<button class="chip" data-sz="${esc(x.d)}|${esc(c)}|${esc(s.s)}" ${fr(s) > 0 ? '' : 'disabled'}>${esc(s.s)} · ${fmtNum(s.q)}${tv && s.t ? ` (${fmtNum(s.t)} ${esc(L('test'))})` : ''}</button>`).join('')}</div>`).join('')
        : `<div class="rp-row">${(x.production || []).map((p) => `<button class="chip" data-sz="${esc(x.d)}|${esc(p.colour)}|" ${preOk ? '' : 'disabled'}>${esc(colName(p.colour))} · ${fmtNum(p.pcs)}</button>`).join('')}</div>`}
      </section>`;
  };
  const shopHtml = () => {
    const k = S.q.trim().toUpperCase();
    const list = (S.shop || []).filter((x) => !k || `${x.d} ${x.name || ''} ${x.cat || ''}`.toUpperCase().includes(k)).slice(0, 40);
    return `<div class="rp-row">${S.as ? '' : `<b>${esc(fmtName(client().n || ''))}</b>${client().hold ? statusChip(L('hold'), 'amber') : ''}<button data-uncust>${esc(L('change'))}</button>`}
      <button class="btn-main" data-tocart>${esc(L('cart'))} · ${fmtNum(S.cart.length)}</button></div>
      <input id="sq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      <div data-slist>${list.map(designCard).join('') || none()}</div>${howTo(esc(L('h1')))}`;
  };
  const cartHtml = () => { const tot = cartTotal(), min = Number(S.set.min) || 0;
    return `<button data-tocart="0">← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('cart'))} · ${esc(fmtName(client().n || ''))}</h3>
    ${S.cart.map((l, i) => `<div class="ag-todo">${esc(dots(l.d, l.c, l.s || L('pre')))} · <input type="number" inputmode="numeric" min="0" data-cq="${i}" value="${l.qty}" style="width:72px"> ${esc(L('pcs'))}
      ${lineRate(l) && showPrice() ? ' · ' + M(lineRate(l) * l.qty) : ''} <button data-cdel="${i}" aria-label="x">✕</button></div>`).join('') || `<p class="muted">${esc(L('empty'))}</p>`}
    ${showPrice() ? `<div><b>${esc(L('total'))} ${M(tot)}</b>${min && tot < min ? ` <span class="bad">${esc(L('min'))} ${M(min)}</span>` : ''}</div>` : ''}
    ${S.cart.length ? `<button class="btn-main big" data-place>${esc(L('place'))}</button>` : ''}</section>`; };

  const ordersHtml = (only) => {
    const list = (S.orders || []).filter((o) => (only ? o.shop === only : true) && (only || S.st === 'all' || ['Placed', 'Approved', 'Packed'].includes(o.status)));
    const staff = !only;
    return `${staff ? `<div class="rp-row">${['open', 'all'].map((k) => `<button class="chip${S.st === k ? ' on' : ''}" data-st="${k}">${esc(L(k))}</button>`).join('')}</div>` : ''}
      ${list.map((o) => { const next = o.status === 'Placed' && sa ? ['approve', 'Approved'] : o.status === 'Approved' && canBook ? ['pack', 'Packed'] : o.status === 'Packed' && canBook ? ['dispatch', 'Dispatched'] : null;
        const opened = S.open === o.id, edit = staff && o.status === 'Placed' && sa;
        return listCard({ attr: ` data-oid="${esc(o.id)}"`, title: `<button class="lc-t" data-oopen="${esc(o.id)}">${esc(only ? fmtDate(istDay(o.at)) : fmtName(o.shop))}</button>`,
          status: statusChip(L('test'), 'amber') + (o.hold ? statusChip(L('hold'), 'amber') : '') + statusChip(L(o.status), o.status === 'Dispatched' ? 'green' : o.status === 'Rejected' ? 'red' : ''),
          main: next && staff ? `<button class="btn-main" data-oset="${esc(o.id)}" data-do="${next[0]}">${esc(L(next[0]))}</button>` : '',
          menu: staff && sa ? menu('o' + o.id, [['Placed', 'Approved'].includes(o.status) ? { label: L('reject'), attr: `data-oset="${esc(o.id)}" data-do="reject"`, bad: true } : null,
            !['Placed', 'Rejected'].includes(o.status) ? { label: L('stepBack'), attr: `data-oset="${esc(o.id)}" data-do="back"` } : null]) : '',
          sub: dots(only ? '' : esc(fmtDate(istDay(o.at))), `${fmtNum(o.pcs != null ? o.pcs : (o.lines || []).reduce((a, l) => a + (Number(l.q) || 0), 0))} ${esc(L('pcs'))}`,
            showPrice() ? M(o.total) : '', S.as ? '' : esc(o.by || ''), o.parcel ? esc(o.parcel) : '') + (o.track ? ` <a href="${esc(o.track)}" target="_blank" rel="noopener">${esc(L('track'))}</a>` : ''),
          extra: opened ? `<div class="lc-2">${(o.lines || []).map((l) => `<div>${esc(dots(l.d, l.c, l.s))} · ${edit ? `<input type="number" inputmode="numeric" min="0" step="1" data-lq="${esc(l.id)}" value="${l.q}" style="width:64px">` : fmtNum(l.q)} ${esc(L('pcs'))}${showPrice() ? ' · ' + M(l.rate) : ''}</div>`).join('')}</div>` : '' }); }).join('')
        || none()}`;
  };

  // one customer: the same parts the customer sees (Shop only when viewing as them)
  const lines = (rows, f) => rows && rows.length ? rows.map(f).join('') : `<p class="muted">${esc(L('none'))}</p>`;
  const acctHtml = () => { const a = S.acct; if (!a) return '<div class="card muted">…</div>';
    return `${stats([{ label: L('due'), q: M(a.due || 0) }, { label: L('bills'), q: (a.bills || []).length }])}${a.hold ? `<div class="muted">${esc(L('hold'))} · ${esc(L('holdOff'))}</div>` : ''}
      <div class="rp-row"><button data-pdf>${esc(L('pdf'))}</button>${self ? `<button data-out>${esc(L('signOut'))}</button>` : ''}</div>
      <section class="card"><h3>${esc(L('bills'))}</h3>${lines(a.bills, (b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill))} · ${M(b.amount)} · <span class="${b.days > 90 ? 'bad' : ''}">${fmtNum(b.days)} ${esc(L('days'))}</span></div>`)}</section>
      <section class="card"><h3>${esc(L('allBills'))}</h3>${lines(a.all_bills, (b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill, `${fmtNum(b.pcs)} ${L('pcs')}`))} · ${M(b.amount)}</div>`)}</section>
      <section class="card"><h3>${esc(L('rets'))}</h3>${lines(a.returns, (b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill, `${fmtNum(b.pcs)} ${L('pcs')}`))} · ${M(b.amount)}</div>`)}</section>
      <section class="card"><h3>${esc(L('paid'))}</h3>${lines(a.paid, (p) => `<div class="ag-todo">${esc(fmtDate(p.date))} · ${M(p.amount)}</div>`)}</section>`; };
  const parcelsHtml = () => !S.parcels ? '<div class="card muted">…</div>' : S.parcels.map((p) => listCard({
    title: `<span class="lc-t">${esc(dots(p.courier || '', p.no || ''))}</span>`, status: (p.test ? statusChip(L('test'), 'amber') : '') + statusChip(p.status || '', p.done ? 'green' : ''),
    main: p.track ? `<a class="btn-main" href="${esc(p.track)}" target="_blank" rel="noopener">${esc(L('track'))}</a>` : '',
    sub: esc(dots(fmtDate(p.sent), p.exp ? `${L('ready')} ${fmtDate(p.exp)}` : '', p.boxes ? `${fmtNum(p.boxes)} box` : '')) })).join('') || none();
  const insHtml = () => { const i = S.ins; if (!i) return '<div class="card muted">…</div>';
    const yr = i.years || [], mo = (i.months || []).slice(-12).reverse(), sz = Object.entries(i.sizes || {}).sort((a, b) => b[1] - a[1]);
    const tap = (d) => `<button class="chip" ${(canBook && !S.as) || self ? '' : 'disabled'} data-goshop="${esc(d)}">${esc(d)}</button>`;
    return `${stats([{ label: L('payDays'), q: dash(i.pay_days, (v) => `${fmtNum(v)} ${L('days')}`) }, { label: L('onTime'), q: dash(i.on_time, (v) => `${fmtNum(v)}%`) },
      { label: L('retPct'), q: dash(i.returns_pct, (v) => `${fmtNum(v)}%`) }, { label: L('lastOrder'), q: dash(i.last_order, fmtDate) }])}
      ${yr.length ? `<section class="card"><h3>${esc(L('year'))}</h3>${yr.map((y) => `<div class="ag-todo">${esc(String(y.y))} · ${showPrice() ? M(y.amt) + ' · ' : ''}${fmtNum(y.pcs)} ${esc(L('pcs'))}${y.ret ? ` · <span class="bad">${esc(L('rets'))} ${M(y.ret)}</span>` : ''}</div>`).join('')}</section>` : ''}
      ${mo.length ? `<section class="card"><h3>${esc(L('months'))}</h3>${mo.map((m) => `<div class="ag-todo">${esc(fmtMonth(m.m, 'year'))} · ${showPrice() ? M(m.amt) + ' · ' : ''}${fmtNum(m.pcs)} ${esc(L('pcs'))}</div>`).join('')}</section>` : ''}
      ${(i.again || []).length ? `<section class="card"><h3>${esc(L('again'))}</h3><div class="rp-row">${i.again.map(tap).join('')}</div></section>` : ''}
      ${(i.like || []).length ? `<section class="card"><h3>${esc(L('like'))}</h3><div class="rp-row">${i.like.map(tap).join('')}</div></section>` : ''}
      <section class="card"><h3>${esc(L('top'))}</h3>${lines(i.designs, (x) => `<div class="ag-todo">${esc(x.d)} · ${fmtNum(x.pcs)} ${esc(L('pcs'))}${showPrice() ? ' · ' + M(x.amt) : ''}${x.ret ? ` · <span class="bad">${esc(L('retPct'))} ${fmtNum(x.ret)}</span>` : ''}</div>`)}</section>
      ${sz.length ? `<section class="card"><h3>${esc(L('sizes'))}</h3><div class="rp-row">${sz.map(([s, q]) => `<span class="chip">${esc(s)} · ${fmtNum(q)}</span>`).join('')}</div></section>` : ''}`; };
  const custHtml = () => {
    const c = byId(S.see), subs = [S.as ? 'shop' : '', 'orders', canAcct ? 'acct' : '', 'parcels', canAcct ? 'ins' : ''].filter(Boolean);
    if (!subs.includes(S.sub)) S.sub = subs[0];
    const pinCard = S.pinShow && S.pinShow.id === c.id ? `<div class="card"><b>${esc(L('pinIs'))}: ${esc(S.pinShow.pin)}</b> · ${esc(S.pinShow.mobile)} ${statusChip(L('test'), 'amber')}</div>` : '';
    const head = self ? '' : S.as ? `<div class="card rp-row" style="background:var(--gold-soft)"><b>${esc(L('viewing'))} ${esc(fmtName(c.n || ''))}</b><button data-exitas>${esc(L('exit'))}</button></div>`
      : `<button data-unsee>← ${esc(L('back'))}</button>${listCard({ title: `<b class="lc-t">${esc(fmtName(c.n || ''))}</b>`,
        status: (c.grade ? statusChip(`${L('grade')} ${c.grade}`) : '') + (c.hold ? statusChip(L('hold'), 'amber') : '') + (c.active ? '' : statusChip(L('off'), 'red')),
        main: canBook && c.active ? `<button class="btn-main" data-cust="${esc(c.id)}">${esc(L('book'))}</button>` : '',
        menu: canAcct ? menu('c' + c.id, [sa ? { label: L('viewAs'), attr: 'data-as' } : null, { label: L('sendPin'), attr: 'data-pin' },
          sa ? { label: c.off ? L('swOn') : L('swOff'), attr: `data-sw="${c.off ? 'on' : 'off'}"`, bad: !c.off } : null]) : '',
        sub: esc(dots(fmtName(c.city || ''), c.agent || '')) })}${pinCard}`;
    const body = S.sub === 'shop' ? (S.tab === 'cart' ? cartHtml() : !S.shop ? '<div class="card muted">…</div>' : shopHtml())
      : S.sub === 'acct' ? acctHtml() : S.sub === 'parcels' ? parcelsHtml() : S.sub === 'ins' ? insHtml() : ordersHtml(c.n);
    return `${head}${self ? '' : `<div class="rp-row">${subs.map((k) => `<button class="chip${S.sub === k ? ' on' : ''}" data-sub="${k}">${esc(L(k))}</button>`).join('')}</div>`}${body}`;
  };
  const custsHtml = () => S.see ? custHtml() : `<input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">
    <div data-clist>${findCust(S.cq.trim().toLowerCase()).slice(0, 60).map((c) => custRow(c, 'data-see')).join('') || none()}</div>`;
  const balHtml = () => { if (!S.bal) return '<div class="card muted">…</div>';
    const k = S.cq.trim().toLowerCase(), list = S.bal.filter((b) => !k || `${b.n} ${b.city || ''}`.toLowerCase().includes(k));
    return `${stats([{ label: L('due'), q: M(S.bal.reduce((a, b) => a + (Number(b.due) || 0), 0)) }, { label: L('custN'), q: S.bal.length },
      { label: L('over90'), q: M(S.bal.reduce((a, b) => a + (Number(b.over90) || 0), 0)), hideZero: true }])}
      <input id="cq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.cq)}">
      <div data-clist>${list.slice(0, 80).map((b) => listCard({ title: b.in_app === false ? `<span class="lc-t">${esc(fmtName(b.n))}</span>` : `<button class="lc-t" data-see="${esc(b.id)}">${esc(fmtName(b.n))}</button>`,
        status: (b.in_app === false ? statusChip(L('notInApp')) : '') + (b.grade ? statusChip(`${L('grade')} ${b.grade}`) : '') + (b.hold ? statusChip(L('hold'), 'amber') : ''), main: `<b>${M(b.due)}</b>`,
        sub: esc(dots(fmtName(b.city || ''), b.old ? `${L('oldest')} ${fmtNum(b.old)} ${L('days')}` : '', b.paid ? `${L('paid')} ${fmtDate(b.paid)}` : '')) })).join('') || none()}</div>`; };

  const loginsHtml = () => `<div class="rp-row">${['live', 'signups', 'newShop'].map((k) => `<button class="chip${S.sup === k ? ' on' : ''}" data-sup="${k}">${esc(L(k))}</button>`).join('')}</div>
    ${S.sup === 'newShop' ? `<section class="card" data-newshop><input name="name" placeholder="${esc(L('shopName'))}"><input name="mobile" type="tel" inputmode="numeric" maxlength="10" placeholder="${esc(L('mobile'))}">
      <input name="city" placeholder="${esc(L('city'))}"><button class="btn-main big" data-mkshop>${esc(L('saveB'))}</button></section>`
    : S.sup === 'signups' ? (!S.sups ? '<div class="card muted">…</div>' : S.sups.map((g) => listCard({ title: `<span class="lc-t">${esc(fmtName(g.shop))}</span>`,
        status: (g.test ? statusChip(L('test'), 'amber') : '') + statusChip(g.status === 'Waiting' ? L('waiting') : g.status, g.status === 'Approved' ? 'green' : g.status === 'Rejected' ? 'red' : ''),
        main: g.test && g.status === 'Waiting' ? `<button class="btn-main" data-sud="${esc(g.id)}" data-do="approve">${esc(L('approve'))}</button>` : '',
        menu: g.test && g.status === 'Waiting' ? menu('s' + g.id, [{ label: L('reject'), attr: `data-sud="${esc(g.id)}" data-do="reject"`, bad: true }]) : '',
        sub: esc(dots(fmtName(g.city || ''), g.mobile, g.person || '', fmtDate(istDay(g.at)))) })).join('') || none())
    : !S.live ? '<div class="card muted">…</div>' : `<h3>${esc(L('live'))} · ${fmtNum(S.live.live.length)}</h3>${S.live.live.map((x) => listCard({ title: `<span class="lc-t">${esc(fmtName(x.n || ''))}</span>`,
        status: statusChip(L('live'), 'green'), sub: esc(dots(x.screen ? L(x.screen) || x.screen : '', `${fmtNum(x.mins)} ${L('mins')}`)) })).join('') || none()}
      <h3>${esc(L('recent'))}</h3>${S.live.logins.slice(0, 50).map((x) => `<div class="ag-todo">${esc(dots(fmtName(x.n || ''), x.screen ? L(x.screen) || x.screen : '', fmtDate(istDay(x.at)),
        x.secs ? `${fmtNum(Math.round(x.secs / 60))} ${L('mins')}` : ''))}</div>`).join('') || none()}`}`;

  const draw = () => {
    const nav = self ? [['shop', 'plus'], ['orders', 'box'], ['acct', 'rupee'], ['parcels', 'truck'], ['ins', 'chart']].map(([k, ic]) => ({ key: k, name: L(k), ic, n: k === 'shop' ? S.cart.length : 0 }))
      : [{ key: 'book', name: L('book'), ic: 'plus' }, { key: 'orders', name: L('orders'), ic: 'box', n: (S.orders || []).filter((o) => o.status === 'Placed').length },
      { key: 'custs', name: L('custs'), ic: 'users' }, canAcct ? { key: 'bal', name: L('bal'), ic: 'rupee' } : null, sa ? { key: 'logins', name: L('logins'), ic: 'user' } : null].filter(Boolean);
    const inCust = S.tab === 'custs' || (S.tab === 'cart' && S.as);
    const myName = self ? (S.set.me && S.set.me.n) || '' : me && me.name;
    root.innerHTML = topBar({ title: self ? fmtName(myName) || 'Ruh' : L('title'), me: myName, homeId: 'cuh' }) + navHtml(nav, self ? S.sub : S.tab === 'cart' ? (S.as ? 'custs' : 'book') : S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${self && !S.see ? '<div class="card muted">…</div>' : inCust ? custsHtml() : S.tab === 'orders' ? ordersHtml() : S.tab === 'bal' ? balHtml() : S.tab === 'logins' ? loginsHtml()
        : S.tab === 'cart' ? cartHtml() : !S.clients ? '<div class="card muted">…</div>' : !S.cust ? pickHtml() : !S.shop ? '<div class="card muted">…</div>' : shopHtml()}</main>`;
    setTitle('Customer App', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    const after = async (r) => { if (r && r.ok) { toast(r.msg || 'OK'); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#cuh', () => goHome());
    if (self) on('[data-tab]', (b) => { S.sub = b.dataset.tab; S.tab = 'custs'; ping(); draw(); });
    else on('[data-tab]', (b) => { S.tab = b.dataset.tab; if (S.tab === 'logins') loadLogins(); S.see = ''; S.as = false; S.cq = ''; if (S.tab === 'orders') loadOrders().then(draw); if (S.tab === 'bal') loadBal(); draw(); });
    on('[data-cust]', (b) => { S.tab = 'book'; S.see = ''; S.as = false; pickCust(b.dataset.cust); });
    on('[data-uncust]', () => { S.cust = null; S.cart = []; draw(); });
    on('[data-tocart]', (b) => { S.tab = b.dataset.tocart === '0' ? (S.as ? 'custs' : 'book') : 'cart'; draw(); });
    on('[data-big]', (b) => lightbox(`https://lh3.googleusercontent.com/d/${b.dataset.big}=w1200`));
    on('[data-sz]', (b) => {
      const now = Date.now(); if (b.dataset.sz === lastSz.k && now - lastSz.t < 450) return; lastSz = { k: b.dataset.sz, t: now };   // a quick double tap adds 1, not 2
      const [d, c, s] = b.dataset.sz.split('|'); const cur = S.cart.find((l) => l.d === d && l.c === c && l.s === s);
      if (cur) cur.qty += 1; else S.cart.push({ d, c, s, qty: 1 });
      cartSave(); toast(`${d} ${c} ${s} · ${L('add')}`); const t = root.querySelector('[data-tocart]'); if (t) t.textContent = `${L('cart')} · ${S.cart.length}`;
    });
    root.querySelectorAll('[data-cq]').forEach((i) => i.onchange = () => { S.cart[+i.dataset.cq].qty = Math.max(0, Math.round(Number(i.value) || 0)); cartSave(); draw(); });
    on('[data-cdel]', (b) => { S.cart.splice(+b.dataset.cdel, 1); cartSave(); draw(); });
    on('[data-place]', async (b) => { clearTimeout(cartTimer);
      const r = await save('ruh_cust_order', { p: { customer: S.cust, lines: S.cart.filter((l) => l.qty > 0).map((l) => ({ d: l.d, c: l.c, s: l.s, qty: l.qty })) } }, b);
      if (await after(r)) { S.cart = []; if (S.as) { S.tab = 'custs'; S.sub = 'orders'; } else S.tab = 'orders'; ping(); await Promise.all([loadOrders(), loadShop()]); draw(); }
    });
    on('[data-st]', (b) => { S.st = b.dataset.st; draw(); });
    on('[data-oopen]', (b) => { S.open = S.open === b.dataset.oopen ? '' : b.dataset.oopen; draw(); });
    on('[data-oset]', async (b) => {
      const d = b.dataset.do, id = b.dataset.oset;
      if (['reject', 'back'].includes(d) && !(await sure())) return;
      const ls = d === 'approve' ? Array.from(root.querySelectorAll(`[data-oid="${id}"] [data-lq]`)).map((i) => ({ id: i.dataset.lq, q: Number(i.value) })) : undefined;
      let parcel;
      if (d === 'dispatch') { parcel = await pickParcel(id); if (parcel === null) return; }
      if (await after(await save('ruh_cust_order_set', { p: { id, do: d, lines: ls, parcel: parcel || undefined } }, b))) { await loadOrders(); draw(); }
    });
    on('[data-see]', (b) => { S.tab = 'custs'; S.see = b.dataset.see; S.as = false; S.sub = 'orders'; loadCust(); });
    on('[data-unsee]', () => { S.see = ''; draw(); });
    on('[data-out]', () => goHome());
    on('[data-sub]', (b) => { S.sub = b.dataset.sub; if (S.tab === 'cart') S.tab = 'custs'; draw(); });
    on('[data-as]', () => { S.as = true; S.sub = 'shop'; S.cust = S.see; pickCust(S.see); });
    on('[data-exitas]', () => { S.as = false; S.sub = 'orders'; S.tab = 'custs'; S.cust = null; S.cart = []; draw(); });
    on('[data-goshop]', (b) => { S.q = b.dataset.goshop; if (self) { S.sub = 'shop'; return draw(); } S.tab = 'book'; const id = S.see; S.see = ''; pickCust(id); });
    // Send PIN: NOT through save() — its answer (the TEST PIN) must never be kept in core.saves. A double tap only makes the newer PIN win.
    on('[data-pin]', async (b) => { if (b.disabled || !(await sure())) return; b.disabled = true;
      let r; try { r = plain(await rpc('ruh_cust_send_pin', { p: { id: S.see } })); } catch { r = null; } b.disabled = false;
      if (await after(r)) { S.pinShow = r.pin ? { id: S.see, pin: r.pin, mobile: r.mobile } : null; await loadClients(); draw(); } });
    on('[data-sup]', (b) => { S.sup = b.dataset.sup; loadLogins(); draw(); });
    on('[data-sud]', async (b) => { if (b.dataset.do === 'reject' && !(await sure())) return;
      if (await after(await save('ruh_cust_signup_decide', { p: { id: b.dataset.sud, do: b.dataset.do } }, b))) { await Promise.all([loadLogins(), loadClients()]); draw(); } });
    on('[data-mkshop]', async (b) => { const f = root.querySelector('[data-newshop]'), v = (n) => f.querySelector(`[name="${n}"]`).value.trim();
      const r = await save('ruh_cust_test_shop', { p: { name: v('name'), mobile: v('mobile'), city: v('city') } }, b);
      if (await after(r)) { await loadClients(); S.tab = 'custs'; S.see = r.id; S.sub = 'orders'; loadCust(); } });
    on('[data-sw]', async (b) => { const off = b.dataset.sw === 'off'; if (!(await sure())) return;
      if (await after(await save('ruh_cust_switch', { p: { id: S.see, off } }, b))) { await loadClients(); draw(); } });
    on('[data-pdf]', () => { const c = byId(S.see), a = S.acct || {};
      printPaper(`${fmtName(c.n || '')} · ${L('acct')}`, `<p><b>${esc(L('due'))} ${M(a.due || 0)}</b></p><table><tbody>${(a.bills || []).map((x) =>
        `<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(x.bill)}</td><td style="text-align:right">${M(x.amount)}</td><td style="text-align:right">${fmtNum(x.days)} ${esc(L('days'))}</td></tr>`).join('')}</tbody></table>
        <h3>${esc(L('paid'))}</h3><table><tbody>${(a.paid || []).map((p) => `<tr><td>${esc(fmtDate(p.date))}</td><td style="text-align:right">${M(p.amount)}</td></tr>`).join('')}</tbody></table>`); });
    const live = (id) => { const el = root.querySelector('#' + id); if (!el) return;
      el.oninput = () => { if (id === 'sq') S.q = el.value; else S.cq = el.value; draw();
        const n = root.querySelector('#' + id); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } }; };
    live('sq'); live('cq');
  };
  // Dispatched: pick the parcel from the Parcels app (recent parcels to this customer); "No parcel yet" dispatches without one; tap outside = cancel
  const pickParcel = async (id) => { let list = []; try { list = (await rpc('ruh_cust_order_parcels', { p_id: id })) || []; } catch { }
    return new Promise((res) => { const el = document.createElement('div'); el.className = 'rh-sheet';
      el.innerHTML = `<div class="card" style="display:grid;gap:8px"><b>${esc(L('pickParcel'))}</b>${list.map((p) => `<button class="${p.used ? '' : 'btn-main'}" data-par="${esc(p.id)}" ${p.used ? 'disabled' : ''}>${esc(dots(p.courier || '', p.no || '', fmtDate(p.sent), p.used ? `${L('onOrder')} ${p.used}` : ''))}</button>`).join('')}
        <button data-par="">${esc(L('noParcel'))}</button><button data-par-x>${esc(L('back'))}</button></div>`;
      document.body.appendChild(el);
      el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); res(!b || b.hasAttribute('data-par-x') ? null : b.dataset.par); }; }); };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const loadShop = async () => { try { S.shop = await rpc('ruh_cust_shop'); LS.put('ruh.cust.shop', S.shop); } catch { } };
  const loadClients = async () => { try { S.clients = await rpc('ruh_cust_clients'); LS.put('ruh.cust.clients', S.clients); } catch { } };
  let lastAuto = 0;
  const loadOrders = async () => {
    if (canBook && !self && S.set.auto !== false && Date.now() - lastAuto > 60000) { lastAuto = Date.now(); try { await rpc('ruh_cust_auto_dispatch'); } catch { } }
    try { S.orders = await rpc('ruh_cust_orders'); } catch { S.orders = S.orders || []; } };
  const loadBal = async () => { try { S.bal = await rpc('ruh_cust_balances'); } catch { S.bal = S.bal || []; } if (S.tab === 'bal' && !typing()) draw(); };
  const loadCust = async () => { const c = byId(S.see); S.acct = null; S.ins = null; S.parcels = null; draw(); if (!S.orders) await loadOrders();
    if (!c.key) { S.parcels = []; return draw(); }
    const [a, i, p] = await Promise.all([canAcct ? rpc('ruh_cust_account', { p_key: c.key }).catch(() => null) : null,
      canAcct ? rpc('ruh_cust_insights', { p_key: c.key }).catch(() => null) : null, rpc('ruh_cust_parcels', { p_key: c.key }).catch(() => [])]);
    if (S.see !== c.id) return; S.acct = a; S.ins = i; S.parcels = Array.isArray(p) ? p : []; draw(); };
  const loadLogins = async () => { try { if (S.sup === 'signups') S.sups = await rpc('ruh_cust_signups'); else if (S.sup === 'live') S.live = await rpc('ruh_cust_live'); } catch { }
    if (S.tab === 'logins' && !typing()) draw(); };
  // customer's own app: which screen is open (live now), 15 min with no use signs out unless "Keep me signed in"
  let lastUse = Date.now(), keepIn = false;
  const ping = () => { if (self) rpc('ruh_cust_ping', { p_screen: S.sub }).then((r) => { keepIn = !!(r && r.keep); }).catch(() => {}); };
  if (self) ['pointerdown', 'keydown'].forEach((ev) => root.addEventListener(ev, () => { lastUse = Date.now(); }));
  (async () => { draw();
    try { const s = await rpc('ruh_cust_settings'); if (s && typeof s === 'object' && 'pre_live' in s) { S.set = s; if (!self) LS.put('ruh.cust.set', s); } } catch { }
    if (self) { const m = S.set.me; if (!m) return goHome();
      S.clients = [{ id: m.id, n: m.n, city: m.city, key: m.key, active: true }]; S.see = m.id; S.cust = m.id; ping();
      await Promise.all([loadShop(), pickCust(m.id)]); return loadCust(); }
    await loadClients(); draw();
    await Promise.all([loadShop(), loadOrders()]); if (!typing()) draw(); })();
  const timer = setInterval(async () => { if (!root.querySelector('#cuh')) return clearInterval(timer);
    if (self) { if (!keepIn && Date.now() - lastUse > 15 * 60000) { clearInterval(timer); return goHome(); } ping(); }
    if (typing() || S.tab === 'cart') return;
    await Promise.all([loadShop(), loadOrders()]); if (!typing()) draw(); }, 30000);
}
