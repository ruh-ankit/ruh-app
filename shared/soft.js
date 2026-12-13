// A4 (audit): redraw without replacing the box being typed in. softDraw(root, html, '#q') keeps the focused box (and its
// parents) as the same elements and keeps unchanged neighbours; returns false, touching nothing, when it cannot — then do a full redraw.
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
    const used = new Set([oc]);
    const want = [...np.childNodes].map((n) => { if (n === nc) return oc; const o = olds.find((x) => !used.has(x) && x.isEqualNode(n)); if (o) { used.add(o); return o; } return n; });
    olds.forEach((o) => { if (!want.includes(o)) op.removeChild(o); });
    want.forEach((n, k) => { if (op.childNodes[k] !== n) op.insertBefore(n, op.childNodes[k] || null); });   // the kept box is never moved: everything before it is placed first
    if (i < po.length - 1) { [...oc.attributes].forEach((a) => { if (!nc.hasAttribute(a.name)) oc.removeAttribute(a.name); }); [...nc.attributes].forEach((a) => { if (oc.getAttribute(a.name) !== a.value) oc.setAttribute(a.name, a.value); }); }
    op = oc; np = nc;
  }
  return true;
}
