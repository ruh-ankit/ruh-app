// Expand "Stock Valuation - Fifo" -> closing stock per finished-goods garment SKU, for the SKU master (core.skus).
// Reads PRODUCT NO + the CLOSING-group Qty column; maps a numeric size (38..50) to the letter size the master uses;
// keeps only real garment SKUs (RUH + a design number); negatives -> 0. Labels, tags, fabric and the total row are skipped.
const SZ = { '36': 'S', '38': 'M', '40': 'L', '42': 'XL', '44': '2XL', '46': '3XL', '48': '4XL', '50': '5XL' };
const LETTER = new Set(['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL']);
const up = (x) => String(x == null ? '' : x).trim().toUpperCase();

function findAsOn(rows) {
  for (const r of rows.slice(0, 14)) for (const c of r) {
    const m = /AS ON\s*[:\-]?\s*(\d{1,2})[-/](\d{1,2})[-/](\d{4})/i.exec(String(c == null ? '' : c));
    if (m) return `${m[3]}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  }
  return '';
}

/** one PRODUCT NO + closing qty -> { sku, design_no, colour_code, size, qty } (master letter-size form) or null */
function oneRow(productNo, closing) {
  const pn = up(productNo);
  if (!pn || pn.indexOf('TOTAL') === 0 || pn.indexOf('_') < 0) return null;
  const i = pn.lastIndexOf('_'), pre = pn.slice(0, i), suf = pn.slice(i + 1);
  if (pre.indexOf('RUH') !== 0 || !/[0-9]/.test(pre)) return null;        // labels / tags / samples: no design number
  const size = LETTER.has(suf) ? suf : SZ[suf];
  if (!size) return null;                                                 // odd size codes (S, 36, 3ZL …): skip
  const body = pre.slice(3), cm = /^(.*?)([A-Z]{2})$/.exec(body);         // design number + 2-letter colour code
  if (!cm || !/[0-9]/.test(cm[1])) return null;
  let q = Number(closing); if (!isFinite(q)) q = 0;
  return { sku: pre + '_' + size, design_no: cm[1], colour_code: cm[2], size, qty: Math.max(0, Math.round(q)) };
}

/** smart_read tables -> { asof, rows:[{sku,design_no,colour_code,size,qty}] } or null if the file isn't a stock valuation */
export function parseStockValuation(tables) {
  for (const t of (tables || [])) {
    const rows = t.rows || [];
    let h = -1;
    for (let i = 0; i < Math.min(rows.length, 40); i++) if ((rows[i] || []).some((c) => up(c) === 'PRODUCT NO')) { h = i; break; }
    if (h < 0) continue;
    const head = (rows[h] || []).map(up), sub = (rows[h + 1] || []).map(up);
    const pnCol = head.indexOf('PRODUCT NO'), closeStart = head.indexOf('CLOSING');
    if (pnCol < 0 || closeStart < 0) continue;
    let qtyCol = -1;
    for (let c = closeStart; c < sub.length; c++) if (sub[c] === 'QTY') { qtyCol = c; break; }
    if (qtyCol < 0) continue;
    const out = new Map();
    for (let i = h + 2; i < rows.length; i++) {
      const r = oneRow((rows[i] || [])[pnCol], (rows[i] || [])[qtyCol]);
      if (r) out.set(r.sku, r);                                           // last row per SKU wins
    }
    if (out.size) return { asof: findAsOn(rows), rows: [...out.values()] };
  }
  return null;
}
