// PO saves + practice switch (H1, 1 Dec, T1 08:30).
// On a LIVE PO the Super Admin can switch on "Practice" (TEST): the screens then show TEST + real data (ruh_po_test_data),
// new entries are saved as TEST (p.test = true → the server's PO doors take the TEST path, po_20261201_19),
// and actions on a real PO are refused on the phone (only TEST- POs can be changed in practice).
import { save as baseSave, saveDoor } from '../../shared/save.js';
import { PO_MODE, showTest } from '../../shared/config.js';
import { lang } from '../../shared/words.js';

const KEY = 'ruh.po.practice';
export const practice = () => { try { return PO_MODE === 'live' && localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const setPractice = (on) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
/** true when the screens should read / show TEST data */
export const poTest = () => (PO_MODE === 'test' ? showTest(PO_MODE) : practice());

const NO = () => ({ ok: false, msg: { hi: 'प्रैक्टिस: सिर्फ़ TEST- वाले PO बदल सकते हैं।', bn: 'প্র্যাকটিস: শুধু TEST- PO বদলানো যায়।' }[lang()] || 'Practice: only TEST- POs can change.' });
/** practice never touches real things (10 Dec): settings shared with real work, and real GRNs on a bill */
const REAL_ONLY = ['ruh_po_red_days_set'];
const REAL_REF = (a) => [a.p_po, a.p_id].find((x) => typeof x === 'string' && x.trim() && !/^TEST-/i.test(x.trim()));
export const save = (name, args = {}, btn = null) => {
  if (!practice()) return baseSave(name, args, btn);
  if (args && args.p && typeof args.p === 'object') {
    const p = args.p, ref = [p.po, p.lineId, p.id].find((x) => typeof x === 'string' && x.trim() && !/^TEST-/i.test(x.trim()));
    if (ref || (Array.isArray(p.grns) && p.grns.some((g) => !/^TEST-/i.test(String(g).trim())))) return Promise.resolve(NO());
    return baseSave(name, { ...args, p: { ...p, test: true } }, btn);
  }
  if (REAL_ONLY.includes(name) || (args && REAL_REF(args))) return Promise.resolve(NO());
  return baseSave(name, args, btn);
};
export { saveDoor };
