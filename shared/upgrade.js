// E1 (version-gated network layer): force-upgrade a stale client.
// Called when the server tells a version-aware client it is behind (HTTP 426 from one of our edge functions).
// Safety first — this must never trap a phone in a reload loop:
//   - fires at most once per page load (module flag), and
//   - at most once per ~2 minutes per tab (sessionStorage stamp), so even a server wrongly reporting skew can't loop.
// It asks the service worker to fetch the new version, then reloads once. The normal SW controllerchange reload (main.js)
// usually does the reload for us; this is the backstop for when the SW update check hasn't run yet.
let fired = false;
const STAMP = 'ruh.upgrading';
const COOLDOWN_MS = 120000;

export function forceUpgrade() {
  if (fired) return;
  fired = true;
  try {
    const last = +(sessionStorage.getItem(STAMP) || 0);
    if (last && Date.now() - last < COOLDOWN_MS) return;   // already tried this minute — do not loop
    sessionStorage.setItem(STAMP, String(Date.now()));
  } catch { /* private mode: fall through, the module flag still blocks a same-load loop */ }

  const reload = () => { try { location.reload(); } catch { /* ignore */ } };
  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      let done = false; const once = () => { if (done) return; done = true; reload(); };
      setTimeout(once, 4000);   // never wait on the SW longer than 4s
      navigator.serviceWorker.getRegistration()
        .then((reg) => (reg ? reg.update().catch(() => {}).then(once) : once()))
        .catch(once);
      return;
    }
  } catch { /* no SW support */ }
  reload();
}

/** Clear the one-shot stamp once a fresh version is confirmed running (optional; the stamp also expires on its own). */
export function clearUpgradeStamp() {
  try { sessionStorage.removeItem(STAMP); } catch { /* ignore */ }
}
