// Expand "Group Balances" (Account Group - Sundry Debtors / Sundry Creditors) -> closing balance per party, with its agent group and sub-group.
// The Code column carries the agent and the area in one text ("N.C JAIN (BIHAR)"): group = N.C JAIN, sub-group = BIHAR. A code with no brackets is a group with no sub-group.
// Known by its own title and column heads, never by the file name. Dr is a plus balance, Cr a minus one. The Grand Total row is read only to check the sum.
const s = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const num = (x) => { if (typeof x === 'number') return isFinite(x) ? x : NaN; const t = s(x).replace(/,/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? +t : NaN; };
const day = (d, m, y) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** "N.C JAIN (BIHAR)" -> { agent: 'N.C JAIN', area: 'BIHAR' } */
export function splitCode(code) {
  const c = s(code), m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(c);
  return m && s(m[1]) ? { agent: s(m[1]), area: s(m[2]) } : { agent: c, area: '' };
}

/** smart_read tables -> { group, from, asof, rows: [{ code, agent, area, party, bal }], total, fileTotal } or null when the file is not a Group Balances report */
export function parseGroupBalances(tables) {
  for (const t of (tables || [])) {
    const rows = t.rows || []; let group = '', from = '', asof = '', h = -1;
    for (let i = 0; i < Math.min(rows.length, 30) && h < 0; i++) {
      const cells = (rows[i] || []).map(s);
      for (const c of cells) {
        const g = /^account group\s*[-:]\s*(.+)$/i.exec(c); if (g) group = s(g[1]);
        const p = /from\s+(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\s+to\s+(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/i.exec(c); if (p) { from = day(p[1], p[2], p[3]); asof = day(p[4], p[5], p[6]); }
      }
      const low = cells.map((c) => c.toLowerCase());
      if (low.includes('code') && low.includes('particulars') && low.some((c) => c === 'closing balance')) h = i;
    }
    if (h < 0 || !group) continue;
    const low = (rows[h] || []).map((c) => s(c).toLowerCase()), cCode = low.indexOf('code'), cPart = low.indexOf('particulars');
    const out = new Map(); let fileTotal = null;
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [], cells = r.map(s);
      if (cells.some((c) => /^grand total/i.test(c))) {
        const tot = cells.map((c) => /^([\d,]+(?:\.\d+)?)\s*(dr|cr)$/i.exec(c)).find(Boolean);
        if (tot) fileTotal = +tot[1].replace(/,/g, '') * (/cr/i.test(tot[2]) ? -1 : 1);
        break;
      }
      const party = cells[cPart]; if (!party) continue;
      let k = -1; for (let c = r.length - 1; c > cPart; c--) if (/^(dr|cr)$/i.test(cells[c])) { k = c; break; }
      if (k < 0) continue;
      let amt = NaN; for (let c = k - 1; c > cPart && isNaN(amt); c--) if (cells[c] !== '') amt = num(r[c]);
      if (isNaN(amt)) continue;
      const code = cells[cCode] || '', sp = splitCode(code), bal = Math.round(amt * (/cr/i.test(cells[k]) ? -1 : 1) * 100) / 100;
      out.set(party.toUpperCase(), { code, agent: sp.agent, area: sp.area, party, bal: bal === 0 ? 0 : bal });
    }
    if (!out.size) continue;
    const list = [...out.values()];
    return { group, from, asof, rows: list, total: Math.round(list.reduce((a, x) => a + x.bal, 0) * 100) / 100, fileTotal };
  }
  return null;
}
