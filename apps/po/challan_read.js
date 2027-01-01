// PO smart, phase 3 (18 Dec 2026): the challan photo reads itself on Receive goods.
// After staff take the challan photo, the po-ai server helper (?do=challan, Gemini) reads the challan no., challan date and how
// much came for each pending line. Only EMPTY boxes are filled, each marked "from photo — check" until staff touch it.
// If the helper is slow (9 s), off or unsure, nothing happens and staff type as today. Nothing is ever saved by this file.
import { fn } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { fmtDate } from '../../shared/format.js';

const W = {
  en: { reading: 'Reading the challan photo…', mark: 'from photo — check', done: 'Filled from the photo — please check each number.', none: '' },
  hi: { reading: 'चालान की फोटो पढ़ रहे हैं…', mark: 'फोटो से — जाँचें', done: 'फोटो से भरा — हर संख्या जाँच लें।', none: '' },
  bn: { reading: 'চালানের ছবি পড়ছি…', mark: 'ছবি থেকে — দেখে নিন', done: 'ছবি থেকে ভরা — প্রতিটি সংখ্যা দেখে নিন।', none: '' },
};
const L = pick(W);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
let off = false;   // the server said there is no AI key: don't ask again while the app is open

/** what the helper answered → only the empty boxes of S (pure, tested). Returns the marks it set. */
export function fillFromPhoto(S, r, lines) {
  const m = { challan: false, challanDate: false, lines: {} }, pend = {};
  (lines || []).forEach((l) => { pend[l.id] = Number(l.pend) || 0; });
  if (r.challan && !String(S.challan || '').trim()) { S.challan = String(r.challan).toUpperCase().slice(0, 40); m.challan = true; }
  // the challan date box starts as today, so "empty" here means: still the same as the goods-came date
  if (/^\d{4}-\d\d-\d\d$/.test(r.date || '') && r.date <= todayIST() && (!S.challanDate || S.challanDate === S.date)) { S.challanDate = r.date; m.challanDate = true; }
  (r.lines || []).forEach((x) => { const q = Number(x.qty); if (!(x.id in pend) || !(q > 0)) return; const cur = (S.lines[x.id] = S.lines[x.id] || {});
    if (cur.qty) return; cur.qty = String(Math.round(q * 1000) / 1000); m.lines[x.id] = true; });
  return m;
}

/** after the photo is taken: ask the helper, fill the empty boxes, show the marks (no redraw — staff may be typing) */
export async function readChallan(S, data, root) {
  if (off || !S || !S.photo || !S.po) return;
  const want = S.photo, lines = (data.lines || []).filter((l) => l.po === S.po && l.pend > 0)
    .map((l) => ({ id: l.id, design: l.design, colour: l.colour, item: l.item, uom: l.uom, pend: l.pend }));
  if (!lines.length) return;
  S.reading = true; photoMarks(root, S);
  let r = null;
  try { r = await Promise.race([fn('po-ai', 'challan', { image: want, lines, today: todayIST(), lang: lang() }), new Promise((res) => setTimeout(() => res(null), 9000))]); } catch { r = null; }
  S.reading = false;
  if (r && r.msg === 'nokey') off = true;
  if (r && r.ok && S.photo === want && !S.saved) { const m = fillFromPhoto(S, r, lines); S.marks = m; S.readOk = m.challan || m.challanDate || Object.keys(m.lines).length > 0; }
  if (root && root.isConnected) photoMarks(root, S);
}

const MARK = 'outline:2px solid var(--amber);outline-offset:1px;background:var(--ivory)';
/** call after every draw of the Receive screen: puts the filled values in the boxes and marks them until staff change them */
export function photoMarks(root, S) {
  if (!root || !S) return;
  const m = S.marks || { lines: {} };
  const tag = (el, on, clear) => { if (!el) return; const box = el.parentElement, old = box && box.querySelector(':scope > .ph-mk');
    if (!on) { el.style.cssText = el.style.cssText.replace(MARK, ''); if (old) old.remove(); return; }
    el.setAttribute('data-fromphoto', '1'); if (!el.style.cssText.includes('outline:2px')) el.style.cssText += ';' + MARK;
    if (box && !old) { const s = document.createElement('small'); s.className = 'ph-mk'; s.style.cssText = 'color:var(--gold-ink);font-weight:600;flex:1 1 100%'; s.textContent = L('mark'); box.appendChild(s); }
    el.addEventListener('input', () => { clear(); tag(el, false); el.removeAttribute('data-fromphoto'); }, { once: true });
    el.addEventListener('change', () => { clear(); tag(el, false); el.removeAttribute('data-fromphoto'); }, { once: true }); };
  const gc = root.querySelector('#gc'), gcd = root.querySelector('#gcd');
  if (gc && m.challan) gc.value = S.challan;
  if (gcd && m.challanDate) gcd.value = S.challanDate;
  tag(gc, m.challan, () => { m.challan = false; }); tag(gcd, m.challanDate, () => { m.challanDate = false; });
  // 2 Jan 2027: on the second step the challan number and date are shown as words (Supplier & challan block), not boxes:
  // what the photo gave is written there at once and marked the same way, so nothing read by the helper is saved unseen
  const sum = (sel, on, val) => { const el = root.querySelector(sel); if (!el) return; const box = el.parentElement, old = box && box.querySelector(':scope > .ph-mk');
    if (!on) { el.removeAttribute('data-fromphoto'); if (old) old.remove(); return; }
    el.textContent = val; el.setAttribute('data-fromphoto', '1');
    if (box && !old) { const s = document.createElement('small'); s.className = 'ph-mk'; s.style.cssText = 'display:block;color:var(--gold-ink);font-weight:600'; s.textContent = L('mark'); box.appendChild(s); } };
  sum('[data-sumch]', m.challan, S.challan); sum('[data-sumcd]', m.challanDate, fmtDate(S.challanDate));
  Object.keys(m.lines || {}).forEach((id) => { const e = [...root.querySelectorAll('[data-gq]')].find((x) => x.dataset.gq === id); if (!e) return;
    if (m.lines[id]) e.value = (S.lines[id] || {}).qty || ''; tag(e, m.lines[id], () => { m.lines[id] = false; }); });
  // one line under the photo buttons: reading… / filled — check
  const ph = root.querySelector('#gcam'), wrap = ph && ph.parentElement; if (!wrap) return;
  let n = root.querySelector('[data-phread]'); const txt = S.reading ? L('reading') : S.readOk ? L('done') : '';
  if (!txt) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement('small'); n.setAttribute('data-phread', '1'); n.style.cssText = 'flex:1 1 100%;color:var(--gold-ink);font-weight:600'; wrap.appendChild(n); }
  n.textContent = txt;
}
