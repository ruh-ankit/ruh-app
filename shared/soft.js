// A4 (audit): redraw without replacing the box being typed in. softDraw(root, html, '#q') keeps the focused box (and its
// parents) as the same elements; returns false, touching nothing, when it cannot — then do a full redraw.
// For a screen whose draw() ends in `root.innerHTML = …`: write softSet(root).innerHTML = … there, and softly('#q', draw) in the box's oninput.
export function softDraw(root, html, keepSel) {
  const keep = root && root.querySelector(keepSel); if (!keep || document.activeElement !== keep) return false;
  const t = document.createElement('template'); t.innerHTML = html;
  const nk = t.content.querySelector(keepSel); if (!nk) return false;
  const path = (el, top) => { const p = []; for (let e = el; e && e !== top; e = e.parentNode) p.unshift(e); return p; };
  const po = path(keep, root), pn = path(nk, t.content);
  if (po.length !== pn.length || po.some((e, i) => e.tagName !== pn[i].tagName || e.className !== pn[i].className)) return false;
  let op = root, np = t.content;
  for (let i = 0; i < po.length; i++) {
    const oc = po[i], nc = pn[i], olds = [...op.childNodes];
    const want = [...np.childNodes].map((n) => (n === nc ? oc : n));   // neighbours are always drawn fresh (13 Dec): a kept neighbour would get its listeners wired twice
    olds.forEach((o) => { if (!want.includes(o)) op.removeChild(o); });
    want.forEach((n, k) => { if (op.childNodes[k] !== n) op.insertBefore(n, op.childNodes[k] || null); });   // the kept box is never moved: everything before it is placed first
    if (i < po.length - 1) { [...oc.attributes].forEach((a) => { if (!nc.hasAttribute(a.name) && !(a.name === 'open' && oc.tagName === 'DETAILS')) oc.removeAttribute(a.name); }); [...nc.attributes].forEach((a) => { if (oc.getAttribute(a.name) !== a.value) oc.setAttribute(a.name, a.value); }); }
    op = oc; np = nc;
  }
  return true;
}
let softSel = '';
/** runs draw() so that its softSet(root).innerHTML = … keeps the box `sel` (when it has the focus) instead of replacing everything */
export function softly(sel, draw) { softSel = sel; try { return draw(); } finally { softSel = ''; } }
export const softSet = (root) => ({ set innerHTML(h) { if (!(softSel && softDraw(root, h, softSel))) root.innerHTML = h; } });
