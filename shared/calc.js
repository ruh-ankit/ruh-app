// RUH SHELL — type a sum in any number box (Ankit 19 Dec 2026): 120*1.5 → 180, 30+20 → 50, 12.5*8 → 100.
// Installed ONCE in main.js (and the vendor / customer / agent doors), so EVERY number box in every app gets it
// with no change to the apps themselves. The box keeps the sum you typed (120 × 1.5) so there is a record of how
// the number was made — shown under the box at once, and saved by apps that pass data-formula on to their save.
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

/** the small grey "120 × 1.5" record shown right under the box (best-effort; an app that re-draws its own
 *  screen will clear it, which is fine — the box also carries data-formula and title for the app to save / show). */
function showRecord(el) {
  const f = el.dataset.formula; if (!f) return;
  let tag = el.parentElement && el.parentElement.querySelector(':scope > .ruh-calc-rec');
  if (!tag || tag.previousElementSibling !== el) {
    tag = document.createElement('small'); tag.className = 'ruh-calc-rec noprint';
    tag.style.cssText = 'display:block;color:var(--mute,#8a7f78);font-size:11px;margin-top:2px;line-height:1.2';
    el.insertAdjacentElement('afterend', tag);
  }
  tag.textContent = PRETTY(f) + ' = ' + el.value;
  el.title = PRETTY(f) + ' = ' + el.value;
}

/** work out the box when the person leaves it or presses Enter */
function settle(el) {
  if (!isNumBox(el) || !el.dataset.calcing) return;
  delete el.dataset.calcing;
  const raw = el.value;
  const v = evalCalc(raw);
  const fire = (t) => { el.dataset.settling = '1'; el.dispatchEvent(new Event(t, { bubbles: true })); delete el.dataset.settling; };
  if (v == null) { el.title = ''; fire('input'); return; }   // half-typed / not a clean sum → let the box's own cleaner tidy it
  el.dataset.formula = raw.trim();
  el.value = String(round(v));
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
    else if (el.dataset.calcing) delete el.dataset.calcing; }, true);
  // 2) let an operator key through a box whose own keydown blocks non-digits — but only once the box already has a number,
  //    so a lone leading + / - (a phone "+91…") is never affected
  host.addEventListener('keydown', (e) => { const el = e.target; if (!isNumBox(el)) return;
    if (e.key === 'Enter' && el.dataset.calcing) { e.preventDefault(); settle(el); return; }
    if ('+-*/()'.includes(e.key) && /\d/.test(el.value)) e.stopPropagation(); }, true);
  // 3) work it out when the box loses focus
  host.addEventListener('blur', (e) => settle(e.target), true);
}
