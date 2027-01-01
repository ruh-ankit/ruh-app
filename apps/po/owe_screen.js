// Purchase — We owe (Ankit 1 Jan 2027): what is owed to each vendor, and the goods that came and still wait for their bill.
// READ-ONLY, except that the Super Admin can mark a "new — please check" notice as seen. A bill is never marked paid here:
// it is cleared by Accounts (bank statement), Office cash or the Staff account.
import { toast } from '../../shared/ui.js';
import { topBar } from '../../shared/clean.js';
import { save as saveOnce, poTest } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { setTitle } from '../../shared/title.js';
import { esc, todayIST, daysBetween } from '../../shared/core.js';
import { fmtNum, fmtDay, fmtMoney, fmtName } from '../../shared/format.js';

const W = {
  en: { title: 'We owe', back: 'Back', search: 'Vendor name — type to search, or leave blank for all', owe: 'We owe', wait: 'Bill awaited', challans: 'challans', bills: 'Bills', owed: 'Owed', cleared: 'Cleared',
    days: 'days', none: 'Nothing here.', noWait: 'Nothing is waiting for a bill.', note: 'Cleared only by bank, cash or staff entry. Nothing is paid here.',
    check: 'New — please check', seen: 'Seen ✓', entry: '＋ New entry', loading: 'Loading…', noTick: 'You need the "See vendor names" tick for this screen.', expense: 'Expense', all: 'All vendors',
    kind: { vendor: 'New vendor', rate: 'New GST rate', head: 'New head', hsn: 'HSN not in the list', flag: 'Problem on a bill' }, err: 'Could not save. Please try again.' },
  hi: { title: 'हमें देना है', back: 'वापस', search: 'वेंडर का नाम — लिखकर खोजें, या सबके लिए खाली छोड़ें', owe: 'देना है', wait: 'बिल बाकी', challans: 'चालान', bills: 'बिल', owed: 'बाकी', cleared: 'चुकता',
    days: 'दिन', none: 'यहाँ कुछ नहीं।', noWait: 'किसी माल का बिल बाकी नहीं।', note: 'बिल बैंक, कैश या स्टाफ़ एंट्री से चुकता होता है। यहाँ भुगतान नहीं।',
    check: 'नया — जाँच लें', seen: 'देख लिया ✓', entry: '＋ नई एंट्री', loading: 'लोड हो रहा है…', noTick: 'इस स्क्रीन के लिए "वेंडर नाम देखें" टिक चाहिए।', expense: 'खर्च', all: 'सभी वेंडर',
    kind: { vendor: 'नया वेंडर', rate: 'नया GST रेट', head: 'नया खाता', hsn: 'HSN सूची में नहीं', flag: 'बिल में दिक्कत' }, err: 'सेव नहीं हुआ। फिर कोशिश करें।' },
  bn: { title: 'আমাদের দেনা', back: 'ফিরে যান', search: 'ভেন্ডরের নাম — লিখে খুঁজুন, বা সবার জন্য খালি রাখুন', owe: 'দিতে হবে', wait: 'বিল বাকি', challans: 'চালান', bills: 'বিল', owed: 'বাকি', cleared: 'শোধ',
    days: 'দিন', none: 'এখানে কিছু নেই।', noWait: 'কোনো মালের বিল বাকি নেই।', note: 'বিল শুধু ব্যাংক, ক্যাশ বা স্টাফ এন্ট্রিতে শোধ হয়। এখানে পেমেন্ট হয় না।',
    check: 'নতুন — দেখে নিন', seen: 'দেখেছি ✓', entry: '＋ নতুন এন্ট্রি', loading: 'লোড হচ্ছে…', noTick: 'এই স্ক্রিনের জন্য "ভেন্ডরের নাম দেখুন" টিক লাগবে।', expense: 'খরচ', all: 'সব ভেন্ডর',
    kind: { vendor: 'নতুন ভেন্ডর', rate: 'নতুন GST রেট', head: 'নতুন খাত', hsn: 'HSN তালিকায় নেই', flag: 'বিলে সমস্যা' }, err: 'সেভ হয়নি। আবার চেষ্টা করুন।' },
};
const L = pick(W);
const up = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
const STYLE = `<style>.ow{display:grid;gap:8px;padding:10px;max-width:640px;margin:0 auto}.ow .in{border:1px solid var(--edge-soft);border-radius:10px;padding:6px 10px;background:var(--card);min-height:40px}
.ow .in input{border:0;background:transparent;width:100%;min-height:28px;padding:0;font:inherit}.ow .g2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ow .in small,.ow small.s{color:var(--mute);font-size:12px;display:block}
.ow .in b{font-size:17px}.ow .lst{border:1px solid var(--edge-soft);border-radius:10px;overflow:hidden;background:var(--card)}
.ow .lst>div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-top:1px solid var(--edge-soft);font-size:14px}.ow .lst>div:first-child{border-top:0}
.ow .lst small{color:var(--mute);display:block}.ow .tg{font-size:11px;border-radius:999px;padding:1px 8px;background:var(--gold-tint);color:var(--gold-ink);white-space:nowrap}
.ow .tg.g{background:var(--green-soft);color:var(--green)}.ow .tg.late{background:var(--red-soft);color:var(--red)}.ow h4{margin:6px 0 0;font-size:13px;color:var(--gold-ink)}</style>`;

let S = null, root = null, data = null, B = null, onBack = null, onSaved = null;

/** the figures of the screen for one vendor (or all): owed, waiting challans, bills newest first */
export function oweView(b, q) {
  const k = up(q), hit = (v) => !k || up(v).includes(k);
  const bills = (b.bills || []).filter((x) => hit(x.v)), wait = (b.wait || []).filter((w) => hit(w.v));
  const owed = Math.round(bills.filter((x) => x.status !== 'Paid').reduce((a, x) => a + (Number(x.amount) || 0), 0) * 100) / 100;
  return { bills, wait, owed };
}

function draw() {
  setTitle('PO', 'We owe');
  let body;
  if (!B) body = `<p class="muted">${L('loading')}</p>`;
  else if (!B.vendors) body = `<p class="muted">${L('noTick')}</p>`;
  else { const v = oweView(B, S.q), today = B.today || todayIST(), K = L('kind') || {};
    body = `<div class="in"><input id="oq" autocomplete="off" placeholder="${esc(L('search'))}" value="${esc(S.q)}"></div>
      <div class="g2"><div class="in"><small>${L('owe')}</small><b data-owed>${B.rates ? fmtMoney(v.owed) : '—'}</b></div><div class="in"><small>${L('wait')} · ${L('challans')}</small><b data-waitn>${v.wait.length}</b></div></div>
      ${(B.notices || []).length ? `<h4>${L('check')}</h4><div class="lst">${B.notices.map((n) => `<div><span><b>${esc(K[n.kind] || n.kind)}</b><small>${esc(n.what)} · ${esc(fmtName(n.by || ''))} · ${fmtDay(n.at)}</small></span><button class="chip" data-seen="${esc(n.id)}">${L('seen')}</button></div>`).join('')}</div>` : ''}
      <h4>${L('bills')}</h4><div class="lst">${v.bills.length ? v.bills.slice(0, 60).map((x) => `<div><span><b>${esc(x.no)}</b> · ${fmtDay(x.date)}<small>${esc(fmtName(x.v))}${x.kind === 'expense' ? ' · ' + L('expense') + (x.head ? ' · ' + esc(x.head) : '') : x.grns ? ' · ' + esc(x.grns) : ''}</small></span>
        <span style="text-align:right">${B.rates && x.amount != null ? `<b>${fmtMoney(x.amount)}</b><br>` : ''}<span class="tg${x.status === 'Paid' ? ' g' : ''}">${x.status === 'Paid' ? L('cleared') + (x.paidOn ? ' · ' + fmtDay(x.paidOn) : '') : L('owed')}</span></span></div>`).join('') : `<div><small>${L('none')}</small></div>`}</div>
      <h4>${L('wait')}</h4><div class="lst">${v.wait.length ? v.wait.map((w) => { const d = daysBetween(w.date, today); return `<div><span><b>${esc(w.challan || w.grn)}</b> · ${esc(fmtName(w.v))}<small>${esc(w.po)} · ${fmtDay(w.date)} · ${fmtNum(w.qty)}</small></span><span class="tg${d > 7 ? ' late' : ''}">${d} ${L('days')}</span></div>`; }).join('') : `<div><small>${L('noWait')}</small></div>`}</div>
      <small class="s">${L('note')}</small>${B.canWork ? `<button class="btn-main big" id="onew">${L('entry')}</button>` : ''}`; }
  root.innerHTML = `${STYLE}<i hidden data-route="owe"></i>${topBar({ titleHtml: L('title'), back: 'id="ob"', backLabel: L('back'), practice: poTest() })}<main class="ow">${body}</main>`;
  const $ = (s) => root.querySelector(s);
  if ($('#ob')) $('#ob').onclick = () => onBack();
  const q = $('#oq'); if (q) q.oninput = () => { const c = q.selectionStart; S.q = q.value; draw(); const n = $('#oq'); if (n) { n.focus(); n.setSelectionRange(c, c); } };
  if ($('#onew')) $('#onew').onclick = () => { const el = root, d0 = data, bk = onBack, sv = onSaved; import('./bill_screen.js').then((m) => m.openEntry(el, d0, bk, sv)).catch(() => toast(L('err'), true)); };
  root.querySelectorAll('[data-seen]').forEach((b) => b.onclick = async () => { try { const r = await saveOnce('ruh_po_bill_notice_seen', { p_id: b.dataset.seen }); if (r && r.ok) { B.notices = B.notices.filter((n) => n.id !== b.dataset.seen); draw(); } else toast((r && r.msg) || L('err'), true); } catch { toast(L('err'), true); } });
}
async function load() {
  try { const r = await rpc('ruh_po_bill2_data', { p_test: poTest() }); B = r && r.ok ? r : (B || { vendors: false }); } catch { if (!B) B = { vendors: false }; }
  if (!root.querySelector('#oq:focus')) draw();
}
export function openOwe(el, d, goBack, saved, vendor) { root = el; data = d; onBack = goBack; onSaved = saved || null; S = { q: vendor ? fmtName(vendor) : '' }; B = null; draw(); load(); }
