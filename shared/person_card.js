// One person card for every list (Ankit 19 Dec 2026): customer staff, agent staff, arath staff, transport staff.
// A person has a name, a post, and up to three numbers. Each number has two ticks — Phone and WhatsApp — and the person has
// one number to call first and one number to WhatsApp first; the two may be different numbers.
// Field names follow customer.party_people (phone, phone2, phone3, wa, wa2, wa3); new here: call1..3, call_def, wa_def.
// Pure helpers (tidyPerson, bestCall, bestWa) have no screen in them, so they are tested in node.
import { lang } from './words.js';
import { esc } from './core.js';

export const POSTS = ['Owner', 'Partner', 'Manager', 'Accountant', 'Purchaser', 'Salesman', 'Store in-charge', 'Helper', 'Driver'];
const PW = {
  en: { name: 'Name', post: 'Post', pick: 'Pick', num: 'Number', phone: 'Phone', wa: 'WhatsApp', callFirst: 'Call first', waFirst: 'WhatsApp first', addNum: 'Add another number',
    Owner: 'Owner', Partner: 'Partner', Manager: 'Manager', Accountant: 'Accountant', Purchaser: 'Purchaser', Salesman: 'Salesman', 'Store in-charge': 'Store in-charge', Helper: 'Helper', Driver: 'Driver',
    needName: 'Write the name.', needPost: 'Pick the post.', bad: 'Number {n} must have 10 digits.', twice: 'The same number is written twice.', needTick: 'Number {n}: tick Phone or WhatsApp.' },
  hi: { name: 'नाम', post: 'पद', pick: 'चुनें', num: 'नंबर', phone: 'फ़ोन', wa: 'व्हाट्सऐप', callFirst: 'पहले यहाँ कॉल', waFirst: 'पहले यहाँ व्हाट्सऐप', addNum: 'और नंबर जोड़ें',
    Owner: 'मालिक', Partner: 'पार्टनर', Manager: 'मैनेजर', Accountant: 'अकाउंटेंट', Purchaser: 'ख़रीदार', Salesman: 'सेल्समैन', 'Store in-charge': 'स्टोर इंचार्ज', Helper: 'हेल्पर', Driver: 'ड्राइवर',
    needName: 'नाम लिखें।', needPost: 'पद चुनें।', bad: 'नंबर {n} में 10 अंक चाहिए।', twice: 'एक ही नंबर दो बार लिखा है।', needTick: 'नंबर {n}: फ़ोन या व्हाट्सऐप पर टिक करें।' },
  bn: { name: 'নাম', post: 'পদ', pick: 'বেছে নিন', num: 'নম্বর', phone: 'ফোন', wa: 'হোয়াটসঅ্যাপ', callFirst: 'আগে এখানে কল', waFirst: 'আগে এখানে হোয়াটসঅ্যাপ', addNum: 'আরও নম্বর যোগ করুন',
    Owner: 'মালিক', Partner: 'পার্টনার', Manager: 'ম্যানেজার', Accountant: 'অ্যাকাউন্ট্যান্ট', Purchaser: 'ক্রেতা', Salesman: 'সেলসম্যান', 'Store in-charge': 'স্টোর ইনচার্জ', Helper: 'হেল্পার', Driver: 'ড্রাইভার',
    needName: 'নাম লিখুন।', needPost: 'পদ বেছে নিন।', bad: 'নম্বর {n}-এ 10টি সংখ্যা লাগবে।', twice: 'একই নম্বর দুবার লেখা আছে।', needTick: 'নম্বর {n}: ফোন বা হোয়াটসঅ্যাপে টিক দিন।' },
};
const L = (k, lg) => (PW[lg || lang()] || PW.en)[k] || PW.en[k] || k;
export const postName = (p, lg) => L(p, lg);

const KEYS = [['phone', 'call1', 'wa'], ['phone2', 'call2', 'wa2'], ['phone3', 'call3', 'wa3']];
/** only the digits of a typed number; a leading 91 or 0 on an Indian mobile is dropped */
export const tenDigits = (v) => { let d = String(v || '').replace(/[^0-9]/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); if (d.length === 11 && d.startsWith('0')) d = d.slice(1); return d; };

/** checks and tidies one person. Returns { ok, msg (key), n, p } — p is what to save. Never invents a number.
 *  Rules: name and post needed; a written number has 10 digits and at least one tick; no number twice;
 *  the call-first number must have the Phone tick and the WhatsApp-first number the WhatsApp tick — if the chosen one
 *  does not, the first number that has the tick is taken; no number with that tick = no default (0). */
export function tidyPerson(q) {
  const p = { name: String(q.name || '').trim().replace(/\s+/g, ' '), role: String(q.role || '').trim() };
  if (!p.name) return { ok: false, msg: 'needName' };
  if (!p.role) return { ok: false, msg: 'needPost' };
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    const [pk, ck, wk] = KEYS[i], raw = String(q[pk] || '').trim(), d = tenDigits(raw);
    if (!raw) { p[pk] = ''; p[ck] = false; p[wk] = false; continue; }
    if (d.length !== 10) return { ok: false, msg: 'bad', n: i + 1 };
    if (seen.has(d)) return { ok: false, msg: 'twice' };
    seen.add(d); p[pk] = d; p[ck] = !!q[ck]; p[wk] = !!q[wk];
    if (!p[ck] && !p[wk]) return { ok: false, msg: 'needTick', n: i + 1 };
  }
  const first = (tick) => { const i = KEYS.findIndex((k) => p[k[0]] && p[k[tick]]); return i < 0 ? 0 : i + 1; };
  const keep = (v, tick) => { const i = Number(v) || 0; return i >= 1 && i <= 3 && p[KEYS[i - 1][0]] && p[KEYS[i - 1][tick]] ? i : first(tick); };
  p.call_def = keep(q.call_def, 1); p.wa_def = keep(q.wa_def, 2);
  return { ok: true, p };
}
/** the number to call first / to WhatsApp first for a saved person ('' when there is none) */
export const bestCall = (p) => { const i = Number(p.call_def) || 0; return i ? p[KEYS[i - 1][0]] || '' : (KEYS.map((k) => p[k[0]]).find(Boolean) || ''); };
export const bestWa = (p) => { const i = Number(p.wa_def) || 0; if (i) return p[KEYS[i - 1][0]] || ''; const k = KEYS.find((x) => p[x[0]] && p[x[2]]); return k ? p[k[0]] : ''; };
export const personMsg = (r) => L(r.msg).replace('{n}', r.n || '');

const CSS = `<style>.pc{display:grid;gap:9px}.pc label.pc-f{display:grid;gap:3px;font-size:12px;color:var(--mute,#56645F)}.pc input[type=text],.pc input[type=tel],.pc select{min-height:42px;width:100%;font-size:16px}
.pc-n{border:1px solid var(--line,#DCD9CA);border-radius:11px;padding:8px 10px;display:grid;gap:6px;background:#fff}.pc-n>b{font-size:12px;color:var(--mute,#56645F);font-weight:600}
.pc-t{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px}.pc-t label{display:flex;align-items:center;gap:8px;min-height:32px;font-size:14px}
.pc-t input{width:20px;height:20px;flex:none}.pc-t .d{color:var(--maroon,#0F3B33)}
.pc-more{display:none}.pc-extra{display:none}.pc-more:checked~.pc-extra{display:grid}
.pc-addlbl{display:inline-flex;align-items:center;min-height:36px;color:var(--mute,#56645F);font-size:13px;font-weight:600;cursor:pointer;width:max-content}.pc-more:checked~.pc-addlbl{display:none}</style>`;
/** the form. q = a saved person or {}; posts = extra posts already used (shown after the standard ones) */
const numBlocks = (q, grp) => { const cd = Number(q.call_def) || 0, wd = Number(q.wa_def) || 0;
  const more = !!(q.phone2 || q.phone3);   // numbers 2/3 shown only when they already have a value, or on tapping "Add another number"
  const num = (i, extra) => { const [pk, ck, wk] = KEYS[i], has = !!q[pk], n = i + 1;
    return `<div class="pc-n${extra ? ' pc-extra' : ''}" data-pcn="${n}"><b>${esc(L('num'))} ${n}</b>
      <input type="tel" inputmode="tel" data-pc="${pk}" data-nocalc autocomplete="off" maxlength="16" value="${esc(q[pk] || '')}">
      <div class="pc-t"><label><input type="checkbox" data-pc="${ck}"${has ? (q[ck] === false ? '' : ' checked') : ' checked'}>${esc(L('phone'))}</label>
        <label><input type="checkbox" data-pc="${wk}"${q[wk] ? ' checked' : ''}>${esc(L('wa'))}</label>
        <label class="d"><input type="radio" name="pc-call${esc(grp)}" data-pc="call_def" value="${n}"${cd === n || (!cd && i === 0) ? ' checked' : ''}>${esc(L('callFirst'))}</label>
        <label class="d"><input type="radio" name="pc-wa${esc(grp)}" data-pc="wa_def" value="${n}"${wd === n || (!wd && i === 0) ? ' checked' : ''}>${esc(L('waFirst'))}</label></div></div>`; };
  return num(0, false)
    + `<input type="checkbox" class="pc-more" id="pcmore${esc(grp)}"${more ? ' checked' : ''}>`
    + `<label class="pc-addlbl" for="pcmore${esc(grp)}">+ ${esc(L('addNum'))}</label>`
    + num(1, true) + num(2, true); };
/** only the three number boxes with their ticks (for the older forms that keep their own name and role boxes); grp keeps two forms on one screen apart */
export const numberFields = (q = {}, grp = '') => `${CSS}<div class="pc" data-pcform>${numBlocks(q, grp)}</div>`;
export function personFields(q = {}, posts = []) {
  const all = [...POSTS, ...posts.filter((x) => x && !POSTS.includes(x))], role = q.role && !all.includes(q.role) ? [...all, q.role] : all;
  return `${CSS}<div class="pc" data-pcform><label class="pc-f">${esc(L('name'))}<input type="text" data-pc="name" autocomplete="off" value="${esc(q.name || '')}"></label>
    <label class="pc-f">${esc(L('post'))}<select data-pc="role"><option value="">${esc(L('pick'))}</option>${role.map((r) => `<option value="${esc(r)}"${q.role === r ? ' selected' : ''}>${esc(L(r))}</option>`).join('')}</select></label>
    ${numBlocks(q, '')}</div>`;
}
/** what is typed in the form, as plain fields for tidyPerson */
export function readPerson(root) {
  const f = root.querySelector('[data-pcform]') || root, q = {};
  f.querySelectorAll('[data-pc]').forEach((e) => {
    const k = e.dataset.pc;
    if (e.type === 'checkbox') q[k] = e.checked; else if (e.type === 'radio') { if (e.checked) q[k] = Number(e.value); } else q[k] = e.value;
  });
  return q;
}
