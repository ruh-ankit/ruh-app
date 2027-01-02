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
  if (row && Array.isArray(row.nums)) return row.nums.filter((x) => x && x.n).map((x, i) => ({ num: x.n, ten: tenDigits(x.n), person: '', post: '', wa: !!x.wa, first: i === 0 }));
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
    const t = tenDigits(raw); if (seen.has(t)) continue; seen.add(t); nums.push({ n: raw, wa: !!x.wa && isMobile(raw) }); }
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
export const canHoldPeople = (r) => !!r && !['staff', 'general'].includes(r.k) && !String(r.ref).startsWith('L:');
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
