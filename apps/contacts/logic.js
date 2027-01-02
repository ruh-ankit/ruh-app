// Ruh Contacts — the plain sums behind the screens (no screen code here, so they are tested in node).
// Data comes from ruh_contacts_data: rows = firms {k, ref, n, c, ph, ag, sp, wait}, people = {k, ref, id, n, r, p1..p3, w1..w3, cd, wd}.
// A general contact is a row too: {k:'general', ref, n, c, fm (firm), wk (what they do), nums:[{n, wa}], em, nt, t (TEST row), by}.
import { tenDigits } from '../../shared/person_card.js';

/** the groups in the order the chips show them */
export const GROUPS = ['customer', 'agent', 'arath', 'transport', 'vendor', 'vagent', 'general', 'staff'];
export const keyOf = (x) => `${x.k}|${x.ref}`;

/** chips: [{g:'', n}, {g:'customer', n}, …] — only groups the person has and that hold something */
export function chipsOf(d) {
  const rows = (d && d.rows) || [], have = new Set((d && d.groups) || []), cnt = {};
  for (const r of rows) cnt[r.k] = (cnt[r.k] || 0) + 1;
  const list = GROUPS.filter((g) => have.has(g) && cnt[g]).map((g) => ({ g, n: cnt[g] }));
  return list.length > 1 ? [{ g: '', n: rows.length }, ...list] : list;
}

/** people grouped by firm: Map(key -> [people]) */
export function peopleMap(d) {
  const m = new Map();
  for (const q of (d && d.people) || []) { const k = keyOf(q); if (!m.has(k)) m.set(k, []); m.get(k).push(q); }
  return m;
}

const low = (v) => String(v ?? '').toLowerCase();
/** what was typed is a number (7 digits or more, nothing but digits, spaces, +, -) */
export const isNumber = (q) => /^[0-9+\-\s()]{7,}$/.test(String(q || '').trim()) && tenDigits(q).length >= 7;

/** the rows for a chip and a search. Words match the firm, place, agent or a person's name; digits match any number. */
export function filterRows(d, pm, g, q) {
  const rows = ((d && d.rows) || []).filter((r) => !g || r.k === g), s = low(q).trim();
  if (!s) return rows;
  const dig = isNumber(s) ? tenDigits(s) : '';
  const hitNum = (r) => tenDigits(r.ph).includes(dig) || (r.nums || []).some((x) => tenDigits(x.n).includes(dig))
    || (pm.get(keyOf(r)) || []).some((p) => [p.p1, p.p2, p.p3].concat((p.more || []).map((x) => x.n)).some((x) => x && tenDigits(x).includes(dig)));
  const words = s.split(/\s+/).filter(Boolean);
  const hitWords = (r) => { const hay = low([r.n, r.c, r.ag, r.fm, r.wk].concat((pm.get(keyOf(r)) || []).map((p) => p.n)).join(' ')); return words.every((w) => hay.includes(w)); };
  return rows.filter(dig ? hitNum : hitWords);
}

/** first letter for the side rail: A–Z, everything else under # */
export const letterOf = (name) => { const c = String(name || '').trim().charAt(0).toUpperCase(); return c >= 'A' && c <= 'Z' ? c : '#'; };
/** two letters for the round badge: first letters of the first two words */
export const initials = (name) => { const w = String(name || '').replace(/[^A-Za-z0-9\u0900-\u09FF ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  return ((w[0] || '?').charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase(); };
/** a steady badge shade 0–3 for a name (the same firm always gets the same one) */
export const shade = (name) => { let h = 0; for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) % 997; return h % 4; };

/** every number of a firm, ready for the card: the people's numbers first (call-first number on top), then the firm's own
 *  number if no person carries it. Each: {num, ten, person, post, wa, first}. A number is listed once. */
export function numbersOf(row, people) {
  const out = [], seen = new Set();
  // a general contact carries its own numbers, the first one is the main number
  // (a to-complete firm carries the numbers of its one person; the owner's number is marked)
  if (row && Array.isArray(row.nums)) return row.nums.filter((x) => x && x.n).map((x, i) => ({ num: x.n, ten: tenDigits(x.n), person: row.pn || '', post: row.pr || '', own: !!x.own, wa: !!x.wa, first: i === 0 }));
  for (const p of people || []) {
    const nums = [[p.p1, p.w1, 1], [p.p2, p.w2, 2], [p.p3, p.w3, 3]].concat((p.more || []).map((x, i) => [x.n, x.wa, 4 + i])).filter((x) => x[0]);   // a 4th number onward sits in `more`
    nums.sort((a, b) => (b[2] === (p.cd || 1)) - (a[2] === (p.cd || 1)));
    for (const [num, wa, i] of nums) { const ten = tenDigits(num); if (!ten || seen.has(ten)) continue; seen.add(ten);
      out.push({ num, ten, person: p.n || '', post: p.r || '', wa: !!wa, first: i === (p.cd || 1) }); }
  }
  const own = tenDigits(row && row.ph);
  if (own && !seen.has(own)) out.push({ num: row.ph, ten: own, person: '', post: '', wa: false, first: !out.length, firm: true });
  return out;
}

/** an Indian mobile: ten digits starting 6 to 9. Anything else (a landline with its code, a short number) is dialled as written. */
export const isMobile = (num) => /^[6-9][0-9]{9}$/.test(tenDigits(num));
/** the links that open the phone's own dialer and WhatsApp. Nothing is sent by the app. */
export const telHref = (num) => { const t = tenDigits(num); return t ? 'tel:' + (isMobile(num) ? '+91' + t : String(num).replace(/[^0-9+]/g, '')) : ''; };
export const waHref = (num) => (isMobile(num) ? 'https://wa.me/91' + tenDigits(num) : '');
/** how a number reads on the screen: 98000 00001 */
export const showNum = (num) => { const t = tenDigits(num); return isMobile(num) ? t.slice(0, 5) + ' ' + t.slice(5) : String(num || '').trim(); };

// ---- the New / Change form of a general contact ----
/** what was already typed for "what they do" and "place", for the suggestions under those boxes (no fixed list) */
export const worksOf = (d) => [...new Set(((d && d.rows) || []).filter((r) => r.k === 'general' && r.wk).map((r) => String(r.wk).trim()))].sort((a, b) => a.localeCompare(b));
export const placesOf = (d) => [...new Set(((d && d.rows) || []).map((r) => String(r.c || '').trim()).filter(Boolean).map((c) => c.charAt(0).toUpperCase() + c.slice(1).toLowerCase()))].sort((a, b) => a.localeCompare(b));
/** a number as written is long enough to save: 7 to 12 digits */
export const numOk = (v) => { const t = tenDigits(v); return t.length >= 7 && t.length <= 12; };
/** checks the form before it goes to the server. f = {id, name, firm, work, city, nums:[{n, wa}], email, note}.
 *  Returns {ok, msg (word key), p} — p is what to send. The server checks everything again. */
export function tidyGeneral(f) {
  const name = String(f.name || '').trim().replace(/\s+/g, ' ');
  const nums = [], seen = new Set();
  for (const x of f.nums || []) { const raw = String((x && x.n) || '').trim(); if (!raw) continue;
    if (!numOk(raw)) return { ok: false, msg: 'eNum', bad: raw };
    const t = tenDigits(raw); if (seen.has(t)) continue; seen.add(t); nums.push({ n: raw, wa: !!x.wa && isMobile(raw), ...(x.own ? { own: true } : {}) }); }
  if (!nums.length) return { ok: false, msg: 'eNoNum' };
  if (name.length < 2) return { ok: false, msg: 'eName' };
  const email = String(f.email || '').trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, msg: 'eMail' };
  const t = (v) => String(v || '').trim().replace(/\s+/g, ' ');
  return { ok: true, p: { ...(f.id ? { id: f.id } : {}), name, firm: t(f.firm), work: t(f.work), city: t(f.city), phones: nums, email, note: t(f.note).slice(0, 300) } };
}
/** a saved general contact, ready for the Change form */
export const formOf = (r) => ({ id: r.ref, name: r.n || '', firm: r.fm || '', work: r.wk || '', city: r.c || '', email: r.em || '', note: r.nt || '',
  nums: (r.nums || []).map((x) => ({ n: x.n, wa: !!x.wa })) });

// ---- a person under a firm ----
/** may a person be added to this firm from Contacts? Not to Ruh staff, not to a general contact, not to a supplier that is only a name in the list */
export const canHoldPeople = (r) => !!r && !['staff', 'general'].includes(r.k) && !/^[LT]:/.test(String(r.ref));   // L: = only a name in the list · T: = a firm still to complete
/** a saved person, ready for the Change form: numbers in their saved order */
export const formOfPerson = (p) => ({ id: p.id, src: p.src, name: p.n || '', role: p.r || '', email: p.em || '',
  nums: [[p.p1, p.w1], [p.p2, p.w2], [p.p3, p.w3]].filter((x) => x[0]).map(([n, wa]) => ({ n, wa: !!wa })).concat((p.more || []).map((x) => ({ n: x.n, wa: !!x.wa }))) });
/** checks the person form. firm = the row he goes under. Returns {ok, msg, p}. */
export function tidyPerson(f, firm) {
  const t = tidyGeneral(f);
  if (!t.ok) return t;
  const role = String(f.role || '').trim();
  if (!role) return { ok: false, msg: 'eRole' };
  return { ok: true, p: { k: firm.k, ref: firm.ref, ...(f.id ? { id: f.id, src: f.src } : {}), name: t.p.name, role, phones: t.p.phones, email: t.p.email } };
}

// ---- a firm with no card (saved at once, completed later by the back office) ----
const flat = (v) => low(v).replace(/[^a-z0-9\u0900-\u09ff ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** which kinds of firm this person may add with no card: a customer (Sales), a vendor (Purchase) */
export const newKinds = (d) => ['customer', 'vendor'].filter((k) => ((d && d.groups) || []).includes(k));
/** firms of this kind whose name holds every typed word: shown under the company box so an existing card is opened instead */
export function likeFirms(d, k, name, skip) {
  const words = flat(name).split(' ').filter((w) => w.length > 1);
  if (!words.length || flat(name).length < 3) return [];
  return ((d && d.rows) || []).filter((r) => r.k === k && keyOf(r) !== skip && words.every((w) => flat(r.n).includes(w))).slice(0, 4);
}
/** the agents to pick from: selling agents and araths for a customer, buying agents for a vendor */
export const agentsFor = (d, k) => ((d && d.rows) || []).filter((r) => (k === 'customer' ? ['agent', 'arath'] : ['vagent']).includes(r.k) && !r.wait);
/** a saved to-complete firm, ready for the Change form */
export const formOfTodo = (r) => ({ id: String(r.ref).slice(2), firm: r.n || '', city: r.c || '', name: r.pn || '', role: r.pr || '', agent: r.agr || '', agp: r.agp || '',
  nums: (r.nums || []).map((x) => ({ n: x.n, wa: !!x.wa, own: !!x.own })) });
/** checks the new-firm form. Returns {ok, msg, p}. */
export function tidyTodo(f, k) {
  const firm = String(f.firm || '').trim().replace(/\s+/g, ' ');
  const t = tidyGeneral({ ...f, email: '' });
  if (!t.ok && t.msg !== 'eName') return t;
  if (firm.length < 2) return { ok: false, msg: 'eComp' };
  if (!t.ok) return { ok: false, msg: 'ePerson' };
  const role = String(f.role || '').trim();
  if (!role) return { ok: false, msg: 'eRole' };
  return { ok: true, p: { ...(f.id ? { id: f.id } : {}), k, name: firm, city: t.p.city, person: t.p.name, role, phones: t.p.phones, agent: f.agent || '', agent_person: f.agent ? String(f.agp || '').trim() : '' } };
}
/** how many days ago a day (YYYY-MM-DD) was, from today's India date */
export const daysOld = (at, today) => { const a = Date.parse(String(at || '') + 'T00:00:00Z'), b = Date.parse(String(today || '') + 'T00:00:00Z'); return isNaN(a) || isNaN(b) ? 0 : Math.max(0, Math.round((b - a) / 864e5)); };
/** the firms still to complete that this person sees, oldest first */
export const todoRows = (d) => ((d && d.rows) || []).filter((r) => r.todo).sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')) || low(a.n).localeCompare(low(b.n)));
/** real cards a to-complete firm may be completed into: same kind, has a card; typed words filter, else the look-alikes of its name first */
export function doneChoices(d, r, q) {
  const all = ((d && d.rows) || []).filter((x) => x.k === r.k && !x.todo && !String(x.ref).startsWith('L:'));
  const words = flat(q).split(' ').filter(Boolean);
  if (words.length) return all.filter((x) => words.every((w) => flat([x.n, x.c].join(' ')).includes(w))).slice(0, 30);
  const mine = flat(r.n).split(' ').filter((w) => w.length > 2);
  return all.map((x) => [mine.filter((w) => flat(x.n).includes(w)).length, x]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).map((x) => x[1]).slice(0, 8);
}

// ---- one customer's strip and history (read-only; every figure comes as the server's existing functions give it) ----
const HK = { Bill: 'bill', Return: 'ret', Payment: 'pay', TDS: 'tds' }, RANK = { pay: 1, tds: 2, ret: 3, bill: 4, order: 5, follow: 6, call: 7 };
/** one date-by-date list out of what the firm door sent: bills, returns, payments (only when the person may see money), orders, calls, follow-ups.
 *  amt = the amount to show (undefined = none); cr = money that came in or reduced the due. Newest first. */
export function activityOf(fx) {
  const out = [], push = (d, kind, o) => { if (/^\d{4}-\d\d-\d\d/.test(String(d || ''))) out.push({ d: String(d).slice(0, 10), kind, ...o }); };
  for (const h of (fx && fx.history) || []) { const kind = HK[h.kind]; if (!kind) continue; const cr = kind !== 'bill';
    push(h.date, kind, { no: h.no || '', pcs: h.pcs || 0, amt: Number(cr ? h.cr : h.dr) || 0, cr }); }
  for (const o of (fx && fx.orders) || []) push(o.at, 'order', { no: o.no || '', pcs: o.pcs || 0, st: o.st || '', ...(o.amt != null ? { amt: Number(o.amt) || 0 } : {}) });
  for (const c of (fx && fx.calls) || []) push(c.at, 'call', { by: c.by || '', st: c.out || '', note: c.note || '' });
  for (const f of (fx && fx.follow) || []) push(f.at, 'follow', { by: f.by || '', st: f.kind || '', note: f.note || '', ...(f.pa != null ? { amt: Number(f.pa) || 0, pd: f.pd || '' } : {}) });
  return out.sort((a, b) => b.d.localeCompare(a.d) || RANK[a.kind] - RANK[b.kind]);
}
/** only a real customer card has a strip: not a to-complete firm */
export const hasStrip = (r) => !!r && r.k === 'customer' && !r.todo;

// ---- the dial pad ----
/** what a dial pad may hold: digits and a leading +; at most 15 keys */
export const padClean = (v) => { const x = String(v ?? '').replace(/[^0-9+]/g, ''); return (x.startsWith('+') ? '+' : '') + x.replace(/\+/g, '').slice(0, 15); };
/** names from Ruh as a number is typed: every saved number this person may see that holds the typed digits (three or more).
 *  Numbers that START with the digits come first, then by name. Ruh staff carry no number and are left out. */
export function padMatches(d, pm, typed, max = 6) {
  const raw = String(typed ?? '').trim(), all = raw.replace(/[^0-9]/g, '');
  // +91 and a leading 0 are how a number is dialled, not how it is saved
  const t = raw.startsWith('+91') ? all.slice(2) : all.length > 10 ? all.slice(-10) : all.length > 3 && all[0] === '0' ? all.slice(1) : all;
  if (t.length < 3) return [];
  const out = [];
  for (const r of (d && d.rows) || []) { if (r.k === 'staff') continue;
    for (const x of numbersOf(r, (pm && pm.get(keyOf(r))) || [])) { const at = String(x.ten || '').indexOf(t); if (at < 0) continue;
      out.push({ key: keyOf(r), k: r.k, n: r.n, c: r.c || '', person: x.person || '', num: x.num, ten: x.ten, at }); } }
  out.sort((a, b) => (a.at > 0) - (b.at > 0) || String(a.n).localeCompare(String(b.n)) || String(a.ten).localeCompare(String(b.ten)));
  return out.slice(0, max);
}
/** can the pad's number be dialled: three digits or more (a short service number counts) */
export const padCanCall = (v) => String(v ?? '').replace(/[^0-9]/g, '').length >= 3;

// ---- calls: the result of a call, and the Calls list ----
/** the eight results of a call (Ankit's brief), as the server keeps them */
export const CALL_RESULTS = ['Order', 'Payment', 'Enquiry', 'Complaint', 'Asked for WhatsApp', 'Asked to call later', 'Did not pick up', 'Wrong number'];
/** the word key of a result: r0 … r7 for the eight, rT for "Talked" (a call made from the Sales app), '' for anything else */
export const resKey = (res) => { const i = CALL_RESULTS.indexOf(res); return i >= 0 ? 'r' + i : res === 'Talked' ? 'rT' : ''; };
/** only "Asked to call later" cannot be saved without a day */
export const callNeedsDay = (res) => res === 'Asked to call later';
/** the day after a day written YYYY-MM-DD */
export const dayAfter = (day) => { const d = new Date(String(day).slice(0, 10) + 'T00:00:00Z'); return isNaN(d) ? '' : new Date(d.getTime() + 864e5).toISOString().slice(0, 10); };
/** talk time the way the Sales app counts it: the time away from the app less 15 seconds, never under 0 */
export const callSecs = (call, now) => Math.max(0, Math.round((((call && call.back) || now) - ((call && call.at) || now)) / 1000) - 15);
/** what is sent to save the result of a call. call: {k, ref, num, person, at, back} */
export const callArgs = (call, res, again, now) => ({ ...(call.k && call.ref ? { k: call.k, ref: call.ref } : {}), phone: String(call.num || ''), ...(call.person ? { person: call.person } : {}),
  res, ...(again ? { again } : {}), sec: callSecs(call, now) });
/** who a call is to: the firm that is open, or the first firm the number check found that this person may open, or only the number */
export function callTarget(row, x, chk) {
  if (row) return { k: row.k, ref: row.ref, n: row.n, person: (x && !x.firm && x.person) || '', num: (x && x.num) || '' };
  const f = ((chk && chk.found) || []).find((h) => h.k && h.ref && h.k !== 'staff');
  return f ? { k: f.k, ref: f.ref, n: f.n || '', person: f.person || '', num: (x && x.num) || '' } : { num: (x && x.num) || '' };
}
/** a "call again" day that has come (today or before) */
export const againDue = (again, today) => /^\d{4}-\d\d-\d\d$/.test(String(again || '')) && String(again) <= String(today);
