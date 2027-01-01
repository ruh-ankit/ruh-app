// One app for the sales team (Ankit 5 Dec 2026): the Sales app and the staff side of the Customer App under one bar.
// Both apps keep their own screens, data and server rules; this file only gives them ONE bottom bar and lets one open the other.
// The customer's own app (shop, PIN login) is not part of this.
import { pmCss } from './premium.js';
import { navHtml } from './dash.js';
import { lang, pick } from './words.js';
import { toast } from './ui.js';

const W = {
  en: { title: 'Sales', custs: 'Customers', more: 'More', calls: 'Calls', orders: 'Orders', acct: 'Account', card: 'Card', parcels: 'Parcels', viewAs: 'View as customer', bookOrder: 'Book order', waiting: 'Waiting for you',
    toApprove: 'Orders to approve', toChoose: 'Designs to choose', preCome: 'Stock has come (pre-order)', fuDue: 'Follow-ups due', notIn: 'This customer is not in the order list yet.', back: 'Back' },
  hi: { title: 'सेल्स', custs: 'ग्राहक', more: 'और', calls: 'कॉल', orders: 'ऑर्डर', acct: 'खाता', card: 'कार्ड', parcels: 'पार्सल', viewAs: 'ग्राहक की तरह देखें', bookOrder: 'ऑर्डर बुक करें', waiting: 'आपके लिए रुका है',
    toApprove: 'मंज़ूर करने वाले ऑर्डर', toChoose: 'डिज़ाइन चुनने हैं', preCome: 'माल आ गया (प्री-ऑर्डर)', fuDue: 'फॉलो-अप बाकी', notIn: 'यह ग्राहक अभी ऑर्डर सूची में नहीं है।', back: 'वापस' },
  bn: { title: 'সেলস', custs: 'কাস্টমার', more: 'আরও', calls: 'কল', orders: 'অর্ডার', acct: 'হিসাব', card: 'কার্ড', parcels: 'পার্সেল', viewAs: 'গ্রাহকের মতো দেখুন', bookOrder: 'অর্ডার বুক করুন', waiting: 'আপনার জন্য অপেক্ষায়',
    toApprove: 'অনুমোদনের অর্ডার', toChoose: 'ডিজাইন বাছতে হবে', preCome: 'মাল এসেছে (প্রি-অর্ডার)', fuDue: 'ফলো-আপ বাকি', notIn: 'এই কাস্টমার এখনো অর্ডার তালিকায় নেই।', back: 'ফিরুন' },
};
const w = pick(W);
// which app owns each button of the bar, and the order they sit in (first four show; the rest sit under More)
const OWN = { today: 'sl', clients: 'sl', book: 'cu', orders: 'cu', tasks: 'sl', bal: 'cu', team: 'sl', req: 'sl', bis: 'sl', act: 'sl', logins: 'cu', agents: 'ag' };
// the four most-used first; under More: daily work first (follow-ups, balances, back in stock, agents), then the manager's screens
const ORDER = ['today', 'clients', 'book', 'orders', 'tasks', 'bal', 'bis', 'agents', 'team', 'req', 'act', 'logins'];
// 20 Dec (Ankit: fewer tabs): two pairs share one menu place. Balances opens from a switch on top of Customers, Agents from a switch on top of Logins.
// The second of a pair leaves the menu only when this person has both screens; otherwise it stays in the menu as before.
const PAIR = { clients: ['clients', 'bal'], bal: ['clients', 'bal'], logins: ['logins', 'agents'], agents: ['logins', 'agents'] }, SECOND = ['bal', 'agents'];

/** apps = { openSales, openCustomer, openCard } — handed in by main.js, so no app imports another app */
export function openSalesOne(root, goHome, me, apps) {
  const { openSales, openCustomer, openCard, openAgents } = apps;
  pmCss(); root.innerHTML = '<div data-one="sl" class="pm"></div><div data-one="cu" class="pm" hidden></div><div data-one="ag" class="pm" hidden></div>';   // pm = the premium look (shared/premium.js)
  const el = { sl: root.querySelector('[data-one="sl"]'), cu: root.querySelector('[data-one="cu"]'), ag: root.querySelector('[data-one="ag"]') }, api = {};
  let cur = 'sl', more = false;
  const show = (k) => { if (cur === k) return; const old = cur; cur = k; el.sl.hidden = k !== 'sl'; el.cu.hidden = k !== 'cu'; el.ag.hidden = k !== 'ag'; if (api[old]) api[old].draw(); };
  const allItems = () => [...(api.sl ? api.sl.items() : []), ...(api.cu ? api.cu.items() : []), ...(api.ag ? api.ag.items() : [])].filter(Boolean).map((x) => (x.key === 'clients' ? { ...x, name: w('custs') } : x));
  const host = {
    w, lang, openCard,
    reg: (k, a) => { api[k] = a; },
    owner: (key) => OWN[key],
    cur: () => cur,
    show: (k) => { if (api[k]) show(k); },
    title: () => w('title'),
    /** the one bottom bar; the hidden app draws none, so the address always follows the app on screen */
    nav: (k, current) => { if (k !== cur) return '';
      const items = allItems(), both = (key) => PAIR[key] && PAIR[key].every((x) => items.find((y) => y.key === x));
      const second = SECOND.includes(current) && both(current);   /* EVERY SCREEN HAS ITS OWN LINK (27 Dec): the second of a pair sits under the first one's button, so it adds its own mark to the address */
      return navHtml(ORDER.map((key) => items.find((x) => x.key === key)).filter(Boolean).filter((x) => !(SECOND.includes(x.key) && both(x.key))), second ? PAIR[current][0] : current, w('more'), more) + (second ? `<i hidden data-route="p/${current}" data-route-sub></i>` : ''); },
    /** the switch on top of a paired screen (Customers | Balances, Logins | Agents); '' when this person has only one of the two */
    pair: (key) => { const items = allItems(), p = (PAIR[key] || []).map((x) => items.find((y) => y.key === x));
      return p.length === 2 && p.every(Boolean) ? `<div class="sl-chips one-pair" data-pair>${p.map((x) => `<button class="chip${x.key === key ? ' on' : ''}" data-tab="${x.key}">${String(x.name).replace(/[<>&"]/g, '')}</button>`).join('')}</div>` : ''; },
    more: () => { more = !more; api[cur].draw(); },
    go: (key, arg) => { more = false; const k = OWN[key] || (key === 'see' ? 'cu' : 'sl'); if (!api[k]) return;
      if (api[k].tab(key, arg || {}) === false) return void toast(w('notIn'), true);
      show(k); api[k].draw(); },
    /** numbers the Today screen shows from the order side */
    counts: () => (api.cu ? api.cu.counts() : {}),
    redraw: (k) => { if (api[k] && cur === k) api[k].draw(); },
  };
  // a link to the second of a pair (/sales/clients/p/bal, /sales/logins/p/agents) opens it; the plain address goes back to the first
  const onRoute = (e) => { const r = e.detail || {}, it = r.item || []; if (r.app !== 'sales' || !root.isConnected || !el.sl.isConnected) return;
    if (it[0] === 'p' && SECOND.includes(it[1]) && api[OWN[it[1]]] && allItems().find((x) => x.key === it[1])) host.go(it[1]); };
  try { if (window.__ruhOneRoute) removeEventListener('ruh:route', window.__ruhOneRoute); window.__ruhOneRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  openSales(el.sl, goHome, me, { host });
  openCustomer(el.cu, goHome, me, { host });
  if (openAgents) openAgents(el.ag, goHome, me, { host });   // the staff Agents screen, folded in for Super Admin (8 Dec)
}
