// "Paid a supplier bill" (Ankit 1 Jan 2027, decision 18): ONE small screen used by Office cash (cash from the box) and by
// Staff account (a staff member paid it). Pick the supplier, tick the bills, the amount is filled with what is owed and can be
// made smaller. Nothing is worked out here that matters: the server checks every amount again and refuses more than is owed.
// Mounts itself inside the element it is given; the app around it only passes the door to save through.
import { rpc } from './auth.js';
import { save, newSaveId } from './save.js';
import { pick, lang } from './words.js';
import { fmtMoney, fmtDate } from './format.js';
import { toast } from './ui.js';

const W = {
  en: { who: 'Which supplier?', search: 'Type the supplier name', owed: 'We owe', none: 'No supplier bill is waiting to be paid.', noneHit: 'No supplier by this name.', bills: 'Tick the bills paid',
    bill: 'Bill', left: 'Owed', paying: 'Paid now', date: 'Date paid', total: 'Total paid', save: 'Save', change: 'Change supplier', part: 'Part paid', held: 'waiting for approval',
    box: 'Cash in the box', over: 'More than the cash in the box.', pickOne: 'Tick a bill first.', wait: 'Saved. It waits for approval.', done: 'Saved', loading: 'Opening…', fail: 'Could not open. Try again.',
    howCash: 'Cash goes out of the box and the bill is cleared.', howStaff: 'It is added to your account. The bill is cleared after approval.' },
  hi: { who: 'कौन सा सप्लायर?', search: 'सप्लायर का नाम लिखें', owed: 'देना है', none: 'कोई सप्लायर बिल भुगतान के लिए बाकी नहीं है।', noneHit: 'इस नाम का कोई सप्लायर नहीं।', bills: 'जो बिल चुकाए, उन्हें चुनें',
    bill: 'बिल', left: 'बाकी', paying: 'अभी दिया', date: 'भुगतान की तारीख', total: 'कुल दिया', save: 'सेव', change: 'सप्लायर बदलें', part: 'कुछ दिया', held: 'मंज़ूरी बाकी',
    box: 'बॉक्स में कैश', over: 'बॉक्स के कैश से ज़्यादा है।', pickOne: 'पहले एक बिल चुनें।', wait: 'सेव हुआ। मंज़ूरी बाकी है।', done: 'सेव हुआ', loading: 'खुल रहा है…', fail: 'नहीं खुला। फिर कोशिश करें।',
    howCash: 'कैश बॉक्स से निकलेगा और बिल चुक जाएगा।', howStaff: 'यह आपके खाते में जुड़ेगा। मंज़ूरी के बाद बिल चुकेगा।' },
  bn: { who: 'কোন সাপ্লায়ার?', search: 'সাপ্লায়ারের নাম লিখুন', owed: 'দিতে হবে', none: 'কোনো সাপ্লায়ার বিল বাকি নেই।', noneHit: 'এই নামে কোনো সাপ্লায়ার নেই।', bills: 'যে বিল মেটানো হল সেগুলো বাছুন',
    bill: 'বিল', left: 'বাকি', paying: 'এখন দেওয়া', date: 'টাকা দেওয়ার তারিখ', total: 'মোট দেওয়া', save: 'সেভ', change: 'সাপ্লায়ার বদলান', part: 'কিছু দেওয়া', held: 'অনুমোদন বাকি',
    box: 'বাক্সে ক্যাশ', over: 'বাক্সের ক্যাশের চেয়ে বেশি।', pickOne: 'আগে একটি বিল বাছুন।', wait: 'সেভ হয়েছে। অনুমোদন বাকি।', done: 'সেভ হয়েছে', loading: 'খুলছে…', fail: 'খোলা গেল না। আবার চেষ্টা করুন।',
    howCash: 'ক্যাশ বাক্স থেকে যাবে, বিল মিটে যাবে।', howStaff: 'এটা আপনার খাতায় যোগ হবে। অনুমোদনের পর বিল মিটবে।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (v) => fmtMoney(v, { short: false });
const istDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const r2 = (x) => Math.round((+x || 0) * 100) / 100;
const cleanAmt = (v) => { const t = String(v || '').replace(/[^0-9.]/g, ''); const i = t.indexOf('.'); return i < 0 ? t : t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, '').slice(0, 2); };

/** the sum of what is typed against the ticked bills (for the total line only; the server adds it up again) */
export const billPayTotal = (pays) => r2(Object.values(pays || {}).reduce((a, v) => a + (+v || 0), 0));

const CSS = `<style>
  .bp{padding:0 2px}
  .bp-card{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px;margin:10px 0}
  .bp-in{width:100%;min-height:48px;border:1px solid var(--edge);border-radius:12px;padding:8px 12px;font-size:16px;background:var(--card);color:var(--ink);box-sizing:border-box}
  .bp-sup{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:56px;padding:10px 12px;margin:8px 0;border:1px solid var(--edge);border-radius:14px;background:var(--card);font-size:16px;text-align:left;color:var(--ink)}
  .bp-sup b{color:var(--ink);white-space:nowrap}
  .bp-bill{display:grid;grid-template-columns:44px 1fr 118px;gap:8px;align-items:center;padding:10px 0;border-top:1px solid var(--edge)}
  .bp-bill:first-of-type{border-top:0}
  .bp-tick{width:36px;height:36px;border-radius:10px;border:2px solid var(--edge);background:var(--card);font-size:20px;line-height:1;color:var(--on-brand)}
  .bp-tick.on{background:var(--maroon);border-color:var(--maroon)}
  .bp-bill small,.bp-mut{color:var(--mute);font-size:13px}
  .bp-amt{min-height:44px;text-align:right;font-weight:600}
  .bp-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:12px 0}
  .bp-foot b{font-size:22px}
  .bp-save{width:100%;min-height:54px;border:0;border-radius:14px;background:var(--maroon);color:var(--on-brand);font-size:18px;font-weight:700}
  .bp-save:disabled{opacity:.5}
  .bp-chip{min-height:40px;padding:6px 14px;border-radius:999px;border:1px solid var(--edge);background:var(--card);font-size:14px;color:var(--ink)}
  .bp-msg{color:var(--red);font-weight:600;margin:8px 0}
  .bp-st{display:inline-block;padding:2px 8px;border-radius:999px;background:var(--amber-soft);color:var(--amber);font-size:12px}
</style>`;

/**
 * mountBillPay(el, { door, onDone }) — door is 'ruh_billpay_cash' (Office cash) or 'ruh_billpay_staff' (Staff account);
 * user (optional) is the staff member the Super Admin is entering for; onDone(result) runs after a save.
 */
export function mountBillPay(el, { door, user = '', onDone = () => {} }) {
  const cash = door === 'ruh_billpay_cash';
  const S = { d: null, err: false, q: '', v: '', pays: {}, date: istDay(), msg: '', sid: newSaveId() };
  const sup = () => ((S.d && S.d.suppliers) || []).find((s) => s.v === S.v);
  const tot = () => billPayTotal(S.pays);

  const listHtml = () => {
    const all = (S.d && S.d.suppliers) || [], q = S.q.trim().toLowerCase();
    const hit = q ? all.filter((s) => s.v.toLowerCase().includes(q)) : all;
    if (!all.length) return `<div class="bp-card bp-mut" data-bp-none>${esc(L('none'))}</div>`;
    return `<div class="bp-card"><b>${esc(L('who'))}</b>
        <input class="bp-in" id="bp-q" style="margin-top:8px" placeholder="${esc(L('search'))}" value="${esc(S.q)}" autocomplete="off">
      </div>
      ${hit.length ? hit.map((s) => `<button type="button" class="bp-sup" data-bp-v="${esc(s.v)}"><span>${esc(s.v)}<br><small class="bp-mut">${s.bills.length} ${esc(L('bill'))}</small></span><b>${money(s.owed)}</b></button>`).join('')
        : `<div class="bp-card bp-mut">${esc(L('noneHit'))}</div>`}`;
  };
  const billsHtml = () => {
    const s = sup(), box = S.d && S.d.float, over = cash && box != null && tot() > box;
    return `<div class="bp-card">
        <div class="bp-foot" style="margin:0 0 8px"><b style="font-size:17px">${esc(s.v)}</b><button type="button" class="bp-chip" data-bp-back>${esc(L('change'))}</button></div>
        <div class="bp-mut">${esc(L('owed'))} ${money(s.owed)}${cash && box != null ? ` · ${esc(L('box'))} ${money(box)}` : ''}</div>
      </div>
      <div class="bp-card"><b>${esc(L('bills'))}</b>
        ${s.bills.map((b) => { const on = b.id in S.pays;
          return `<div class="bp-bill" data-bp-row="${esc(b.id)}">
            <button type="button" class="bp-tick ${on ? 'on' : ''}" data-bp-tick="${esc(b.id)}" aria-pressed="${on}" aria-label="${esc(L('bill'))} ${esc(b.no || b.id)}">${on ? '✓' : ''}</button>
            <span><b>${esc(b.no || b.id)}</b><br><small>${esc(fmtDate(b.date))} · ${esc(L('left'))} ${money(b.owed)}${b.paid > 0 ? ` · <span class="bp-st">${esc(L('part'))}</span>` : ''}${b.waiting > 0 ? ` · <span class="bp-st">${money(b.waiting)} ${esc(L('held'))}</span>` : ''}</small></span>
            ${on ? `<input class="bp-in bp-amt" inputmode="decimal" data-bp-amt="${esc(b.id)}" value="${esc(S.pays[b.id])}" aria-label="${esc(L('paying'))}">` : `<span></span>`}
          </div>`; }).join('')}
      </div>
      <div class="bp-card"><label class="bp-mut" for="bp-date">${esc(L('date'))}</label>
        <input class="bp-in" id="bp-date" type="date" max="${istDay()}" value="${esc(S.date)}" style="margin-top:6px"></div>
      <div class="bp-mut">${esc(L(cash ? 'howCash' : 'howStaff'))}</div>
      <div class="bp-foot"><span>${esc(L('total'))}</span><b data-bp-total>${money(tot())}</b></div>
      ${over ? `<div class="bp-msg" data-bp-over>${esc(L('over'))}</div>` : ''}
      ${S.msg ? `<div class="bp-msg" data-bp-msg>${esc(S.msg)}</div>` : ''}
      <button type="button" class="bp-save" data-bp-save ${tot() > 0 && !over ? '' : 'disabled'}>${esc(L('save'))} ${tot() > 0 ? money(tot()) : ''}</button>`;
  };

  const draw = () => {
    el.innerHTML = CSS + `<div class="bp" data-bp="${cash ? 'cash' : 'staff'}">${!S.d ? `<div class="bp-card bp-mut">${esc(L(S.err ? 'fail' : 'loading'))}</div>` : sup() ? billsHtml() : listHtml()}</div>`;
    const on = (sel, f) => el.querySelectorAll(sel).forEach((b) => b.onclick = f);
    const q = el.querySelector('#bp-q');
    if (q) q.oninput = () => { S.q = q.value; draw(); const n = el.querySelector('#bp-q'); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch {} } };
    on('[data-bp-v]', (e) => { S.v = e.currentTarget.dataset.bpV; S.pays = {}; S.msg = ''; const s = sup(); if (s && s.bills.length === 1) S.pays[s.bills[0].id] = String(s.bills[0].owed); draw(); });
    on('[data-bp-back]', () => { S.v = ''; S.q = ''; S.pays = {}; S.msg = ''; draw(); });
    on('[data-bp-tick]', (e) => { const id = e.currentTarget.dataset.bpTick, b = sup().bills.find((x) => x.id === id);
      if (id in S.pays) delete S.pays[id]; else S.pays[id] = String(b.owed); S.msg = ''; draw(); });
    el.querySelectorAll('[data-bp-amt]').forEach((i) => { i.oninput = () => { i.value = cleanAmt(i.value); S.pays[i.dataset.bpAmt] = i.value; };
      i.onchange = () => { const b = sup().bills.find((x) => x.id === i.dataset.bpAmt); if (+i.value > b.owed) S.pays[b.id] = String(b.owed); draw(); }; });
    const dt = el.querySelector('#bp-date'); if (dt) dt.onchange = () => { S.date = dt.value || istDay(); };
    on('[data-bp-save]', async (e) => {
      const pays = Object.entries(S.pays).filter(([, v]) => +v > 0).map(([bill, amount]) => ({ bill, amount: String(r2(amount)) }));
      if (!pays.length) { S.msg = L('pickOne'); return draw(); }
      const p = { pays, date: S.date, save_id: S.sid }; if (user) p.user = user;
      const r = await save(door, { p }, e.currentTarget).catch(() => null);
      if (r && r.ok) { toast(r.waiting ? L('wait') : (r['msg_' + lang()] || r.msg || L('done'))); S.sid = newSaveId(); S.v = ''; S.pays = {}; S.msg = ''; onDone(r); await load(); }
      else { S.msg = (r && (r['msg_' + lang()] || r.msg)) || L('fail'); if (r && (r.code === 'BILL_GONE' || r.code === 'TOO_MUCH')) { const keep = S.v; await load(); S.v = keep; S.pays = {}; } draw(); }
    });
  };
  const load = async () => { try { const d = await rpc('ruh_billpay_open'); if (d && d.ok) { S.d = d; S.err = false; } else S.err = true; } catch { S.err = true; } if (!sup()) S.v = ''; draw(); };
  draw(); load();
  return { reload: load };
}
