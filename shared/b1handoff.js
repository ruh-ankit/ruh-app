// B1 — one-tap GRN → Production. The PO app (Receive goods) hands a just-received, lot-order GRN to the
// Production app's Give slip, which opens pre-filled (design, colours, received fabric as metres, lot pieces
// from the PO). Staff only check and Save — the save creates the lot through the normal, tested slip engine.
// Nothing is written here; this is a one-shot handoff kept in sessionStorage so it survives the app switch.
const KEY = 'ruh.b1';

/** Called from the saved GRN screen. Stores the handoff and returns true if there was anything to send. */
export function setB1(obj) {
  try {
    if (!obj || !(obj.designs || []).length) return false;
    sessionStorage.setItem(KEY, JSON.stringify(obj));
    return true;
  } catch { return false; }   // private mode
}

/** Called once when the Production app opens. Reads and CLEARS the handoff (one-shot). */
export function takeB1() {
  try {
    const s = sessionStorage.getItem(KEY);
    if (!s) return null;
    sessionStorage.removeItem(KEY);
    const o = JSON.parse(s);
    return o && (o.designs || []).length ? o : null;
  } catch { return null; }
}
