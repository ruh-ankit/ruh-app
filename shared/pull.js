// PULL DOWN TO REFRESH, without leaving the page (Ankit 6 Dec 2026: "when we pull down a page for refresh, the screen changes").
// The browser's own pull-down reloads the whole app, which loses the page that was open. So that is switched off, and our own
// pull-down asks every open screen to check the server now: fresh data, same page, typed work untouched. (The ↻ button on top
// still does the full refresh that also picks up a new version of the app.)
// Installed once per page (staff app and the three outside doors).
const NEED = 78;   // px to pull before it refreshes
export function installPull() {
  if (typeof window === 'undefined' || window.__ruhPull) return; window.__ruhPull = 1;
  const st = document.createElement('style');
  st.textContent = 'html,body{overscroll-behavior-y:contain}.rh-pull{position:fixed;left:50%;top:0;z-index:9999;width:40px;height:40px;margin-left:-20px;border-radius:50%;background:#fff;color:var(--maroon);display:grid;place-items:center;font-size:22px;line-height:1;box-shadow:0 3px 12px rgba(0,0,0,.18);transform:translateY(-52px);pointer-events:none;transition:transform .18s}.rh-pull.go{animation:rhpull .7s linear infinite}@keyframes rhpull{to{rotate:360deg}}';
  document.head.appendChild(st);
  // every screen already checks the server by itself every 15–30 seconds (smart refresh). Pull-down runs those same checks NOW:
  // we remember each such timer when a screen starts it, and call them once on a pull. No reload, so the page stays as it is.
  const live = new Map(), si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  window.setInterval = (fn, ms, ...rest) => { const id = si(fn, ms, ...rest); if (typeof fn === 'function' && ms >= 8000 && ms <= 120000) live.set(id, fn); return id; };
  window.clearInterval = (id) => { live.delete(id); return ci(id); };
  const refreshNow = () => { for (const fn of [...live.values()]) { try { fn(); } catch { /* that screen is gone */ } } window.dispatchEvent(new Event('ruh:pull')); };
  let y0 = null, dy = 0, dot = null;
  const mk = () => { if (!dot) { dot = document.createElement('div'); dot.className = 'rh-pull noprint'; dot.textContent = '↻'; document.body.appendChild(dot); } return dot; };
  const scrolled = (t) => { for (let e = t; e && e !== document.body && e.nodeType === 1; e = e.parentElement) if (e.scrollTop > 0) return true; return false; };   // inside a list or sheet that is itself scrolled
  addEventListener('touchstart', (e) => { y0 = null; dy = 0;
    if (e.touches.length !== 1 || (window.scrollY || document.documentElement.scrollTop) > 0 || scrolled(e.target)) return;
    if (e.target.closest && e.target.closest('input, textarea, select, canvas, [data-nopull]')) return;
    y0 = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0;
    if (dy < 0 || (window.scrollY || 0) > 0) { y0 = null; if (dot) dot.style.transform = ''; return; }
    if (dy > 12) { const d = mk(); d.style.transition = 'none'; d.style.transform = `translateY(${Math.min(dy * 0.5, 64) - 52}px) rotate(${Math.round(dy * 2)}deg)`; } }, { passive: true });
  const end = () => { if (y0 == null) return; const go = dy >= NEED; y0 = null; if (!dot) return;
    dot.style.transition = '';
    if (!go) { dot.style.transform = ''; return; }
    dot.style.transform = 'translateY(14px)'; dot.classList.add('go');
    refreshNow();
    setTimeout(() => { if (dot) { dot.classList.remove('go'); dot.style.transform = ''; } }, 900); };
  addEventListener('touchend', end, { passive: true }); addEventListener('touchcancel', () => { y0 = null; if (dot) dot.style.transform = ''; }, { passive: true });
}
