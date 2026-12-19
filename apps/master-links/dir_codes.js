// Ruh Central — Directory codes (Ankit 19 Dec 2026). Pure rules, no screen, no server.
// A code reads WHO-WHERE-PERSON in capital letters: MSM-BGP (Modern Shubham, Bhagalpur), MSM-PAT (its Patna branch),
// MSM-BGP-AKASH (a person there), RUH-RAHUL (Ruh staff). The app proposes; the owner checks and fixes; a fixed code never changes.
const SKIP = new Set(['LLP', 'PVT', 'LTD', 'LIMITED', 'PRIVATE', 'AND', '&', 'CO', 'M/S', 'MS', 'JI', 'BHAIYA', 'SIR', 'SHRI', 'SRI', 'MR', 'MRS']);
const DIG = ['BH', 'DH', 'GH', 'KH', 'PH', 'TH', 'CH', 'SH', 'JH'];
const VOW = 'AEIOU';
// short forms people already use; every other place follows the sound rule below
export const KNOWN_PLACES = { PATNA: 'PAT', KOLKATA: 'KOL', MUZAFFARPUR: 'MUZ', GAYA: 'GAY', BHAGALPUR: 'BGP', DARBHANGA: 'DBG', RANCHI: 'RNC', BARAHAT: 'BRH',
  BANGALORE: 'BLR', BENGALURU: 'BLR', CHENNAI: 'CHN', HYDERABAD: 'HYD', DELHI: 'DEL', 'NEW DELHI': 'DEL', MUMBAI: 'MUM', LUCKNOW: 'LKO', VARANASI: 'VNS', GUWAHATI: 'GHY', CUTTACK: 'CTC', COIMBATORE: 'CBE' };

/** the words of a name that count: capitals, no dots, skip words dropped, a short word with no vowel (NC, JJ) read letter by letter */
export function nameWords(s) {
  const out = [];
  for (const w of String(s || '').toUpperCase().replace(/[^A-Z0-9& ]+/g, ' ').split(/\s+/).filter(Boolean)) {
    if (SKIP.has(w)) continue;
    if (w.length <= 3 && /^[A-Z]+$/.test(w) && !/[AEIOU]/.test(w)) out.push(...w.split('')); else out.push(w);
  }
  return out;
}

/** three letters for a company name. The place is dropped when the name ends with it ("The Big Shop -Bhagalpur"). */
export function nameCode(name, place) {
  let w = nameWords(name); const c = nameWords(place);
  while (c.length && w.length > c.length && c.every((x, i) => w[w.length - c.length + i] === x)) w = w.slice(0, w.length - c.length);
  if (!w.length) return '';
  if (w.length >= 3) return w.slice(0, 3).map((x) => x[0]).join('');
  if (w.length === 2) return w[0][0] + w[1][0] + w[1][w[1].length - 1];
  return (w[0] + 'XX').slice(0, 3);
}

const units = (wd) => { const out = []; for (let i = 0; i < wd.length;) { if (DIG.includes(wd.slice(i, i + 2))) { out.push(wd.slice(i, i + 2)); i += 2; } else { out.push(wd[i]); i += 1; } } return out; };

/** three letters for a place: the known short form, else the first sound of each part (Bha-Gal-Pur = BGP, Ba-Ra-Hat = BRH) */
export function placeCode(place) {
  const c = String(place || '').toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
  if (!c) return '';
  if (KNOWN_PLACES[c]) return KNOWN_PLACES[c];
  const w = c.split(' ');
  if (w.length >= 3) return w.slice(0, 3).map((x) => x[0]).join('');
  const u = []; for (const x of w) u.push(...units(x), '|');
  const ons = [];
  u.forEach((t, i) => { if (VOW.includes(t[0]) && (i === 0 || u[i - 1] === '|' || !VOW.includes(u[i - 1][0]))) ons.push(i > 0 && u[i - 1] !== '|' ? u[i - 1][0] : t[0]); });
  const flat = u.filter((t) => t !== '|');
  if (ons.length >= 3) return ons.slice(0, 3).join('');
  if (ons.length === 2) {
    let j = flat.findIndex((t) => VOW.includes(t[0])); if (j < 0) j = 0;
    while (j < flat.length && VOW.includes(flat[j][0])) j += 1;
    const cons = []; while (j < flat.length && !VOW.includes(flat[j][0])) { cons.push(flat[j][0]); j += 1; }
    if (cons.length >= 2) return ons[0] + cons[0] + ons[1];
    return flat.length <= 4 ? (flat.map((t) => t[0]).join('') + 'XX').slice(0, 3) : ons[0] + ons[1] + flat[flat.length - 1][0];
  }
  return (flat.map((t) => t[0]).join('') + 'XX').slice(0, 3);
}

/** the first name in capitals, titles dropped: "Akash Ji" → AKASH */
export const firstName = (name) => (nameWords(name).find((w) => w.length > 1) || nameWords(name)[0] || '');

/** "Nx" or "2.0" (or "2") at the end of a name marks the second branch of the same shop (Ankit 19 Dec 2026): the code is the first branch's code + -B2 */
export const BRANCH2 = /[\s\-]+(nx|2\.0|2)\s*$/i;
export const isBranch2 = (name) => BRANCH2.test(String(name || '').trim());
export const companyCode = (name, place, placeCodeOf) => { const b2 = isBranch2(name); if (b2) name = String(name).trim().replace(BRANCH2, ''); const n = nameCode(name, place); const p = placeCodeOf ? placeCodeOf(place) : placeCode(place); const c = n && p ? `${n}-${p}` : n; return c && b2 ? `${c}-B2` : c; };
export const branchCode = (companyName, branchPlace, placeCodeOf) => companyCode(companyName, branchPlace, placeCodeOf);
export const personCode = (company, name) => { const f = firstName(name); return company && f ? `${company}-${f}` : ''; };
export const staffCode = (name) => personCode('RUH', name);

/** codes used by more than one row: { code: [rows] } */
export function clashes(rows) { const m = new Map(); for (const r of rows) { if (!r.code) continue; (m.get(r.code) || m.set(r.code, []).get(r.code)).push(r); } return [...m].filter(([, v]) => v.length > 1); }
