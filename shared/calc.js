// RUH SHELL — type a sum in any number box (Ankit 19 Dec 2026): 120*1.5 → 180, 30+20 → 50, 12.5*8 → 100.
// Installed ONCE in main.js (and the vendor / customer / agent doors), so EVERY number box in every app gets it
// with no change to the apps themselves. The box keeps the sum you typed (120 × 1.5) so there is a record of how
// the number was made — shown under the box at once, and saved by apps that pass data-formula on to their save.
//
// Inside an area marked data-calc-show (Production: give, receive … stitch) the break-up line also stays through re-draws.
//
// How it stays safe and never gets in the way:
//  - Only boxes that take numbers are touched: <input> with inputmode numeric / decimal (the house rule for a
//    number box). Opt a box out with data-nocalc, or a whole area with a data-nocalc wrapper.
//  - A plain number (no + - * / sign) is left completely alone — the app's own box behaves exactly as before.
//  - While a sum is being typed, the box's own "digits only" cleaner is held back (capture-phase stopPropagation)
//    so the * and / are not stripped; the sum is worked out only when you leave the box or press Enter, and the
//    box then fires a normal 'input' so the app's totals update with the final number.
//  - The sum is worked out by a tiny parser here (+ - * / and brackets, decimals) — never eval() — and anything
//    that is not a clean sum is left as typed, so a bad entry can never put a wrong number in silently.

// A "sum in progress": an operator that has a number (or ")") before it — so a plain number, a lone
// leading + / - (e.g. a phone "+91…"), or an id never counts; only "9+", "120*", "12/…" do.
const OPSTART = /[\d.)]\s*[-+*/]/;
// A complete sum to work out: number, operator, number — "120*1.5", "30+20", "(2+3)*4".
const SUM = /[\d.)]\s*[-+*/]\s*[\d.(]/;
const SAFE = /^[0-9+\-*/(). ]+$/;                 // only these characters may be worked out
const PRETTY = (s) => s.replace(/\s+/g, ' ').replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\s+/g, ' ').trim();
const round = (n) => Math.round((n + Number.EPSILON) * 1000) / 1000;   // keep up to 3 decimals (metres, kg)

/** is this a number box we should help? */
function isNumBox(el) {
  if (!el || el.tagName !== 'INPUT') return false;
  const im = (el.getAttribute('inputmode') || el.inputMode || '').toLowerCase();
  if (im !== 'numeric' && im !== 'decimal') return false;
  if (el.disabled || el.readOnly) return false;
  // 19 Dec: a box that holds a phone, PIN, code or a search is not a quantity — "98765-43210" or "4080-02" must never be worked out as a sum.
  const ty = (el.getAttribute('type') || 'text').toLowerCase(), ac = (el.getAttribute('autocomplete') || '').toLowerCase();
  if (ty !== 'text' || /^(tel|one-time-code|current-password|new-password|username|email)$/.test(ac) || el.hasAttribute('list')) return false;
  if (el.dataset.nocalc != null || el.closest('[data-nocalc]')) return false;
  return true;
}

/** work out a sum safely: digits, + - * / ( ) and decimals only. Returns a number, or null if it is not a clean sum. */
export function evalCalc(src) {
  const s = String(src || '').trim();
  if (!s || !SUM.test(s) || !SAFE.test(s)) return null;
  // tokenise
  const toks = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if ('+-*/()'.includes(c)) { toks.push(c); i++; continue; }
    if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const num = s.slice(i, j);
      if ((num.match(/\./g) || []).length > 1) return null; toks.push(num); i = j; continue; }
    return null;
  }
  if (!toks.length) return null;
  // recursive-descent: expr = term (('+'|'-') term)* ; term = unary (('*'|'/') unary)* ; unary = '-'? factor ; factor = number | '(' expr ')'
  let p = 0; const peek = () => toks[p]; const eat = () => toks[p++];
  let bad = false;
  function factor() {
    const t = peek();
    if (t === '(') { eat(); const v = expr(); if (peek() !== ')') { bad = true; return 0; } eat(); return v; }
    if (t == null || !/^[0-9.]/.test(t)) { bad = true; return 0; }
    eat(); const n = Number(t); if (!isFinite(n)) { bad = true; return 0; } return n;
  }
  function unary() { if (peek() === '-') { eat(); return -unary(); } if (peek() === '+') { eat(); return unary(); } return factor(); }
  function term() { let v = unary(); while (peek() === '*' || peek() === '/') { const op = eat(); const r = unary();
    if (op === '/') { if (r === 0) { bad = true; return 0; } v = v / r; } else v = v * r; } return v; }
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const op = eat(); const r = term(); v = op === '+' ? v + r : v - r; } return v; }
  const out = expr();
  if (bad || p !== toks.length || !isFinite(out)) return null;
  return out;
}

/** The break-up line is drawn under the box in every app (as since v441). Inside an area marked data-calc-show — Production marks
 *  its screens (give, receive … stitch) — it is ALSO kept on screen through the app's re-draws (Ankit 19 Dec 13:56). */
const shows = (el) => !!(el.closest && el.closest('[data-calc-show]'));
// Production re-draws its screen after most taps, which would wipe the line under the box. So the break-ups shown are remembered
// (by the box's own id / data- names, with the number they made) and put back after a re-draw while the box still holds that number.
const KEEP = new Map();
const keyOf = (el) => (el.id ? '#' + el.id : [...el.attributes].filter((a) => a.name.startsWith('data-') && !/^data-(formula|calcing|settling|nocalc)$/.test(a.name)).map((a) => a.name + '=' + a.value).sort().join('&'));
function paint(el, f) {
  let tag = el.nextElementSibling && el.nextElementSibling.classList.contains('ruh-calc-rec') ? el.nextElementSibling : null;
  if (!tag) { tag = document.createElement('small'); tag.className = 'ruh-calc-rec noprint';
    tag.style.cssText = 'display:block;color:var(--mute,#8a7f78);font-size:11px;margin-top:2px;line-height:1.2;overflow-wrap:anywhere';
    el.insertAdjacentElement('afterend', tag); }
  const t = PRETTY(f) + ' = ' + el.value; if (tag.textContent !== t) tag.textContent = t;
}
function unpaint(el) { const k = keyOf(el); if (k) KEEP.delete(k); const n = el.nextElementSibling; if (n && n.classList.contains('ruh-calc-rec')) n.remove(); }
function showRecord(el) {
  const f = el.dataset.formula; if (!f) return;
  el.title = PRETTY(f) + ' = ' + el.value;
  paint(el, f);                       // drawn under the box in every app, exactly as before (v441)
  if (!shows(el)) return;             // only Production also keeps it through its re-draws
  const k = keyOf(el); if (k) { if (KEEP.size > 300) KEEP.clear(); KEEP.set(k, { f, v: el.value }); }
}
/** after a re-draw: put the remembered break-ups back under their boxes (only where the box still holds the same number) */
function repaint() {
  if (!KEEP.size) return;
  document.querySelectorAll('[data-calc-show] input').forEach((el) => { if (!isNumBox(el)) return; const r = KEEP.get(keyOf(el)); if (!r || el.value !== r.v) return;
    if (!el.dataset.formula) el.dataset.formula = r.f; paint(el, r.f); });
}

/** work out the box when the person leaves it or presses Enter */
function settle(el) {
  if (!isNumBox(el) || !el.dataset.calcing) return;
  delete el.dataset.calcing;
  const raw = el.value;
  const v = evalCalc(raw);
  const fire = (t) => { el.dataset.settling = '1'; el.dispatchEvent(new Event(t, { bubbles: true })); delete el.dataset.settling; };
  // 19 Dec: a whole sum that cannot be worked out (100/0) or that comes out below zero (5-10) is emptied — before, the box's own cleaner
  // dropped the signs and glued the digits into a number nobody typed (100/0 → 1000, 5-10 → 5).
  const whole_sum = /[\d.)]\s*[-+*/]\s*[-+]?\s*[\d.(]/.test(raw);
  if ((v == null && whole_sum) || (v != null && v < 0)) { el.value = ''; el.title = ''; fire('input'); fire('change'); return; }
  if (v == null) { el.title = ''; fire('input'); return; }   // half-typed / not a clean sum → let the box's own cleaner tidy it
  el.dataset.formula = raw.trim();
  // 19 Dec (Ankit: Lot pcs "150 ÷ .7 = 214286"): a whole-number box (inputmode numeric — pieces, lots) takes no point, and its own cleaner
  // used to drop the point out of 214.286. Such a box now gets the nearest whole number. Boxes that take a point (inputmode decimal) are unchanged.
  const whole = (el.getAttribute('inputmode') || el.inputMode || '').toLowerCase() === 'numeric';
  el.value = String(whole ? Math.round(v + Number.EPSILON) : round(v));
  fire('input');  // now the app's own cleaner + totals run with the final number
  fire('change');
  showRecord(el);
}

/** install once on a root (document by default). Safe to call more than once per root — it guards itself. */
export function installCalc(root = document) {
  const host = root === document ? document : root;
  if (host.__ruhCalc) return; host.__ruhCalc = true;
  // 1) while a sum is being typed, hold back the box's own digits-only cleaner so * and / survive
  host.addEventListener('input', (e) => { const el = e.target; if (!isNumBox(el) || el.dataset.settling) return;
    if (OPSTART.test(el.value)) { el.dataset.calcing = '1'; e.stopPropagation(); }   // a sum in progress (a number then an operator)
    else { if (el.dataset.calcing) delete el.dataset.calcing; if (el.dataset.formula) { delete el.dataset.formula; el.title = ''; } unpaint(el); } }, true);   // a plain number typed over a sum: the old break-up goes
  // 2) let an operator key through a box whose own keydown blocks non-digits — but only once the box already has a number,
  //    so a lone leading + / - (a phone "+91…") is never affected
  host.addEventListener('keydown', (e) => { const el = e.target; if (!isNumBox(el)) return;
    if (e.key === 'Enter' && el.dataset.calcing) { e.preventDefault(); settle(el); return; }
    if ('+-*/()'.includes(e.key) && /\d/.test(el.value)) e.stopPropagation(); }, true);
  // 3) work it out when the box loses focus
  host.addEventListener('blur', (e) => settle(e.target), true);
  // 4) keep the break-ups on screen through an app's re-draw (only areas marked data-calc-show have any)
  if (root === document && typeof MutationObserver !== 'undefined') { let due = false;
    new MutationObserver(() => { if (due || !KEEP.size) return; due = true; requestAnimationFrame(() => { due = false; repaint(); }); }).observe(document.documentElement, { childList: true, subtree: true }); }
}
