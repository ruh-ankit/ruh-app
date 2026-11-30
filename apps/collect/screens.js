// Collections (Ankit 30 Nov 2026 19:42). Goal: dues over 90 days from ₹2.58 Cr to ₹1.5 Cr by 31 Jan 2027.
// Owner / Accounts / Sales: "Cash to collect" card, the collection list (amount × age, top 20 pinned), one party →
// bill-wise dues, follow-ups (call / visit / WhatsApp / promise), dues PDF and a ready WhatsApp reminder (the person sends it).
// Holds are SHOWN only; nothing is blocked until Ankit switches them on. Over 365 days: "Decision needed" for Ankit.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum, fmtName } from '../../shared/format.js';
import { printPaper } from '../../shared/ui.js';

const W = {
  en: { title: 'Collections', card: 'Cash to collect', total: 'Total due', o90: 'Over 90 days', o180: 'Over 180', week: 'Collected this week',
    target: 'Target today', goal: 'Goal 31 Jan', top: 'Top 20', all: 'All parties', decide: 'Decision needed', days: 'days', oldest: 'Oldest',
    paid: 'Last paid', never: 'Never', hold: 'On hold', limit: 'Over limit', notLive: 'Holds not live yet', back: 'Back', bills: 'Bills due',
    follow: 'Follow-ups', call: 'Call', visit: 'Visit', wa: 'WhatsApp', promise: 'Promise', date: 'Date', amount: '₹', save: 'Save',
    remind: 'WhatsApp reminder', pdf: 'Dues PDF', broken: 'Promise broken', next: 'Next step', none: 'Nothing here',
    fn: 'Final notice', settle: 'Settle', legal: 'Legal', wo: 'Write-off proposal', asOn: 'As on', agent: 'Agent', salesman: 'Salesman' },
  hi: { title: 'वसूली', card: 'वसूलना है', total: 'कुल बाकी', o90: '90 दिन से ऊपर', o180: '180 से ऊपर', week: 'इस हफ़्ते आया',
    target: 'आज का लक्ष्य', goal: '31 जन लक्ष्य', top: 'टॉप 20', all: 'सभी पार्टियाँ', decide: 'फ़ैसला चाहिए', days: 'दिन', oldest: 'सबसे पुराना',
    paid: 'आख़िरी भुगतान', never: 'कभी नहीं', hold: 'रुका है', limit: 'लिमिट से ऊपर', notLive: 'रोक अभी चालू नहीं', back: 'वापस', bills: 'बाकी बिल',
    follow: 'फ़ॉलो-अप', call: 'फ़ोन', visit: 'मिलने गए', wa: 'व्हाट्सऐप', promise: 'वादा', date: 'तारीख', amount: '₹', save: 'सेव',
    remind: 'व्हाट्सऐप याद', pdf: 'बाकी PDF', broken: 'वादा टूटा', next: 'अगला कदम', none: 'कुछ नहीं',
    fn: 'आख़िरी नोटिस', settle: 'समझौता', legal: 'कानूनी', wo: 'छोड़ने का प्रस्ताव', asOn: 'तक', agent: 'एजेंट', salesman: 'सेल्समैन' },
  bn: { title: 'আদায়', card: 'আদায় বাকি', total: 'মোট বাকি', o90: '৯০ দিনের বেশি', o180: '১৮০-র বেশি', week: 'এই সপ্তাহে এসেছে',
    target: 'আজকের লক্ষ্য', goal: '৩১ জানু লক্ষ্য', top: 'টপ ২০', all: 'সব পার্টি', decide: 'সিদ্ধান্ত দরকার', days: 'দিন', oldest: 'সবচেয়ে পুরনো',
    paid: 'শেষ পেমেন্ট', never: 'কখনও না', hold: 'আটকে', limit: 'লিমিটের বেশি', notLive: 'আটকানো এখনও চালু নয়', back: 'ফিরে যান', bills: 'বাকি বিল',
    follow: 'ফলো-আপ', call: 'ফোন', visit: 'দেখা', wa: 'হোয়াটসঅ্যাপ', promise: 'কথা দিয়েছে', date: 'তারিখ', amount: '₹', save: 'সেভ',
    remind: 'হোয়াটসঅ্যাপ মনে করান', pdf: 'বাকি PDF', broken: 'কথা রাখেনি', next: 'পরের কাজ', none: 'কিছু নেই',
    fn: 'শেষ নোটিস', settle: 'মীমাংসা', legal: 'আইনি', wo: 'ছেড়ে দেওয়ার প্রস্তাব', asOn: 'পর্যন্ত', agent: 'এজেন্ট', salesman: 'সেলসম্যান' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const money = (v) => fmtMoney(v, { short: true });

export function openCollections(root, goHome, me) {
  const S = { card: LS.get('ruh.col.card'), list: LS.get('ruh.col.list'), rem: null, open: '', party: null, all: false, kind: 'Call' };
  const cardHtml = (c) => !c ? '' : `<section class="card"><h3>${esc(L('card'))} <small class="muted">${esc(L('asOn'))} ${esc(fmtDate(c.as_on))}</small></h3>
    <div class="stats ag-cards"><div class="stat"><span>${esc(L('total'))}</span><b>${money(c.total)}</b></div>
      <div class="stat"><span>${esc(L('o90'))}</span><b class="${c.over90 > c.target_today ? 'bad' : ''}">${money(c.over90)}</b><i>${esc(L('target'))} ${money(c.target_today)}</i></div>
      <div class="stat"><span>${esc(L('o180'))}</span><b>${money(c.over180)}</b></div>
      <div class="stat"><span>${esc(L('week'))}</span><b>${money(c.collected_week)}</b><i>${esc(L('goal'))} ${money(c.goal)}</i></div></div></section>`;
  const row = (r) => listCard({ attr: ` data-p="${esc(r.party_key)}"`, title: `<button class="lc-t" data-p="${esc(r.party_key)}">${esc(fmtName(r.party))}</button>`,
    status: (r.broken_promise ? statusChip(L('broken'), 'red') : '') + (r.hold ? statusChip(L(r.hold === 'On hold' ? 'hold' : 'limit'), 'amber') : ''),
    sub: dots(`<b>${money(r.total)}</b>`, r.over90 ? `<span class="bad">${esc(L('o90'))} ${money(r.over90)}</span>` : '', `${esc(L('oldest'))} ${fmtNum(r.oldest_days)} ${esc(L('days'))}`,
      `${esc(L('paid'))} ${r.last_paid ? esc(fmtDate(r.last_paid)) + ' · ' + money(r.last_paid_amt) : esc(L('never'))}`),
    extra: `<div class="lc-2 muted">${esc(dots(fmtName(r.city || ''), r.agent ? L('agent') + ' ' + r.agent : '', r.salesman ? L('salesman') + ' ' + r.salesman : '', r.grade || '', r.next_step || ''))}</div>` });
  const listHtml = () => {
    const rows = (S.list && S.list.rows) || [];
    const shown = S.all ? rows : rows.slice(0, 20);
    const old = rows.filter((r) => r.over365 > 0);
    return `${cardHtml(S.card)}
      ${S.list && S.list.holds_live !== 'ON' ? `<div class="muted">${esc(L('notLive'))}</div>` : ''}
      <h3>${esc(S.all ? L('all') : L('top'))} · ${fmtNum(rows.length)}</h3>${shown.map(row).join('') || `<div class="card">${esc(L('none'))}</div>`}
      ${!S.all && rows.length > 20 ? `<button data-all>${esc(L('all'))}</button>` : ''}
      ${old.length ? `<details class="card"><summary><b>${esc(L('decide'))} · ${fmtNum(old.length)}</b></summary>${old.map((r) =>
        `<div class="ag-todo"><b>${esc(fmtName(r.party))}</b> · ${money(r.over365)} · ${fmtNum(r.oldest_days)} ${esc(L('days'))}
         <div class="rp-row">${['fn', 'settle', 'legal', 'wo'].map((k) => `<button data-dec="${esc(r.party_key)}" data-ch="${esc(W.en[k])}">${esc(L(k))}</button>`).join('')}</div></div>`).join('')}</details>` : ''}`;
  };
  const partyHtml = () => {
    const r = ((S.list && S.list.rows) || []).find((x) => x.party_key === S.open) || {};
    const p = S.party || { bills: [], followups: [] };
    const rem = (S.rem || []).find((x) => x.party_key === S.open);
    return `<button data-back>← ${esc(L('back'))}</button>
      <section class="card"><h3>${esc(fmtName(r.party || ''))}</h3><div class="muted">${esc(dots(fmtName(r.city || ''), r.agent || '', r.grade || ''))}</div>
        <div class="rp-row"><button class="btn-main" data-pdf>${esc(L('pdf'))}</button>
        ${rem ? `<a class="btn" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center" target="_blank" rel="noopener" href="https://wa.me/${esc(String(rem.phone || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}?text=${encodeURIComponent(rem.text)}">${esc(L('remind'))} · ${fmtNum(rem.step)}+</a>` : ''}</div></section>
      <section class="card"><h3>${esc(L('bills'))}</h3><div class="tbl"><table class="ag-led"><tbody>${p.bills.map((b) =>
        `<tr><td>${esc(fmtDate(b.date))}</td><td>${esc(b.bill)}</td><td class="n">${fmtMoney(b.amount)}</td><td class="n ${b.days > 90 ? 'bad' : ''}">${fmtNum(b.days)} ${esc(L('days'))}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="card"><h3>${esc(L('follow'))}</h3>
        <div class="rp-row">${['call', 'visit', 'wa', 'promise'].map((k) => `<button class="${S.kind === W.en[k === 'wa' ? 'wa' : k] ? 'btn-main' : ''}" data-k="${esc(W.en[k])}">${esc(L(k))}</button>`).join('')}</div>
        ${S.kind === 'Promise' ? `<div class="frow"><label>${esc(L('date'))}<input type="date" id="cd"></label><label>${esc(L('amount'))}<input type="number" inputmode="numeric" id="ca"></label></div>` : ''}
        <button class="btn-main big" data-fsave>${esc(L('save'))}</button>
        ${p.followups.map((f) => `<div class="ag-todo">${esc(fmtDate(String(f.at).slice(0, 10)))} · ${esc(f.kind)}${f.promise_amount ? ' · ' + fmtMoney(f.promise_amount) + ' · ' + esc(fmtDate(f.promise_date)) : ''} · ${esc(f.by_username || '')}</div>`).join('')}</section>`;
  };
  const draw = () => {
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'colh' }) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${S.open ? partyHtml() : listHtml()}</main>`;
    setTitle('Collections', S.open ? 'Party' : 'List');
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = f);
    on('#colh', () => goHome());
    on('[data-all]', () => { S.all = true; draw(); });
    on('[data-p]', async (e) => { e.stopPropagation(); S.open = e.currentTarget.dataset.p; S.party = null; draw();
      const [p, rem] = await Promise.all([rpc('ruh_collect_party', { p_party: S.open }), S.rem ? S.rem : rpc('ruh_collect_reminders')]); S.party = p; S.rem = rem; draw(); });
    on('[data-back]', () => { S.open = ''; draw(); });
    on('[data-k]', (e) => { S.kind = e.currentTarget.dataset.k; draw(); });
    on('[data-fsave]', async (e) => {
      const d = root.querySelector('#cd'), a = root.querySelector('#ca');
      const r = await save('ruh_collect_followup', { p: { party: S.open, kind: S.kind, date: d ? d.value : '', amount: a ? a.value : '' } }, e.currentTarget);
      if (r && r.ok) { S.party = await rpc('ruh_collect_party', { p_party: S.open }); draw(); } else alertLine(r);
    });
    on('[data-dec]', async (e) => { await save('ruh_collect_decide', { p: { party: e.currentTarget.dataset.dec, choice: e.currentTarget.dataset.ch } }, e.currentTarget); e.currentTarget.classList.add('btn-main'); });
    on('[data-pdf]', () => {
      const r = ((S.list && S.list.rows) || []).find((x) => x.party_key === S.open) || {};
      printPaper(`${L('bills')} · ${fmtName(r.party || '')}`, `<table class="ag-led"><tbody>${(S.party ? S.party.bills : []).map((b) =>
        `<tr><td>${esc(fmtDate(b.date))}</td><td>${esc(b.bill)}</td><td class="n">${fmtMoney(b.amount)}</td><td class="n">${fmtNum(b.days)} ${esc(L('days'))}</td></tr>`).join('')}
        <tr><td></td><td><b>${esc(L('total'))}</b></td><td class="n"><b>${fmtMoney(r.total)}</b></td><td></td></tr></tbody></table>`);
    });
  };
  const alertLine = (r) => { const m = root.querySelector('[data-fsave]'); if (m && r && r.msg) m.insertAdjacentHTML('afterend', `<div class="bad">${esc(r.msg)}</div>`); };
  const load = async () => {
    try { const [c, l] = await Promise.all([rpc('ruh_collect_card'), rpc('ruh_collect_list')]); S.card = c; S.list = l; LS.set('ruh.col.card', c); LS.set('ruh.col.list', l); } catch { }
    if (!S.open) draw();
  };
  draw(); load();
}
