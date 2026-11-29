// Type-to-search for pick lists (Ankit 29 Nov 2026 23:50): part of a word or a small spelling mistake still finds the name.
// "19" → designs with 19 in them; "chifon" → CHIFFON; "ruh 5031" → 5031. Best matches first, at most `max`.
export const key = (s) => String(s ?? '').toUpperCase().replace(/^RUH[\s\-_]*(?=\d)/, '').replace(/[^A-Z0-9]/g, '');

/** smallest number of letter changes to turn q into any piece of c (free start and end in c) */
function nearDist(q, c) {
  let prev = new Array(c.length + 1).fill(0);
  for (let i = 1; i <= q.length; i++) {
    const cur = [i];
    for (let j = 1; j <= c.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (q[i - 1] === c[j - 1] ? 0 : 1));
    prev = cur;
  }
  return Math.min(...prev);
}
const inOrder = (q, c) => { let j = 0; for (const ch of c) if (ch === q[j]) j++; return j === q.length; };

/** 0 starts with · 1 contains · 2 letters in order · 3 one or two letters wrong · -1 no match */
export function score(q, c) {
  q = key(q); c = key(c);
  if (!q) return 0;
  if (!c) return -1;
  if (c.startsWith(q)) return 0;
  if (c.includes(q)) return 1;
  if (/\D/.test(q) && q.length >= 3 && inOrder(q, c)) return 2;      // letters only: "chfn" → CHIFFON (numbers must be exact pieces)
  if (/\D/.test(q) && q.length >= 3 && nearDist(q, c) <= (q.length >= 7 ? 2 : 1)) return 3;
  return -1;
}
/** list = strings or objects; get(x) gives the text to match */
export function find(list, q, max = 8, get = (x) => x) {
  const out = [];
  (list || []).forEach((x, i) => { const s = score(q, get(x)); if (s >= 0) out.push([s, key(get(x)).length, i, x]); });
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return out.slice(0, max).map((r) => r[3]);
}
