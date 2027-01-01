// Ruh Central › Staff — staff log + analysis (8 Dec 2026). Consolidated team view (active / idle / offline,
// actions, output) and a per-person day timeline. Server: ruh_ml_staff / ruh_ml_staff_day; presence from ruh_seen.
import { rpc } from '../../shared/auth.js';
import { toast } from '../../shared/ui.js';
import { fmtName, fmtNum, fmtTime, fmtDate } from '../../shared/format.js';
import { esc } from '../../shared/core.js';

const W = {
  en: { title: 'Staff', today: 'Today', active: 'Active', idle: 'Idle', offline: 'Offline', activeNow: 'Active now',
    actions: 'actions', pcs: 'pcs', onApp: 'on app', lastSeen: 'last seen', none: 'No staff to show.', wait: 'Loading…',
    timeline: 'Day timeline', signedIn: 'Signed in', apps: 'Apps', first: 'First', last: 'Last', back: 'Back',
    idleGap: 'Idle %m min — signed in, no action', noEv: 'No app activity logged today.',
    note: 'Active/idle is from app use; karigars show from their slips.',
    eff: 'work done', history: 'History', thisYear: 'Last 12 months', daysActive: 'Days worked', daysW: 'days', perMonth: 'By month', activeDays: 'Days (tap to open)', setTimes: 'Work times', timesH: 'Standard times', kindsH: 'Set this once per kind of work',
    perPcs: 'per piece', perAct: 'per action', minW: 'min', save: 'Save', saved: 'Saved', seenN: 'seen %n', setW: 'set',
    effNote: 'Work done = standard minutes earned ÷ minutes on the app.' },
  hi: { title: 'स्टाफ', today: 'आज', active: 'सक्रिय', idle: 'ख़ाली', offline: 'ऑफ़लाइन', activeNow: 'अभी सक्रिय',
    actions: 'काम', pcs: 'पीस', onApp: 'ऐप पर', lastSeen: 'आख़िरी बार', none: 'दिखाने को स्टाफ नहीं।', wait: 'लोड हो रहा है…',
    timeline: 'दिन की टाइमलाइन', signedIn: 'साइन इन', apps: 'ऐप', first: 'पहला', last: 'आख़िरी', back: 'वापस',
    idleGap: 'ख़ाली %m मिनट — साइन इन, कोई काम नहीं', noEv: 'आज ऐप पर कोई काम दर्ज नहीं।',
    note: 'सक्रिय/ख़ाली ऐप से; कारीगर अपने स्लिप से दिखते हैं।',
    eff: 'काम हुआ', history: 'इतिहास', thisYear: 'पिछले 12 महीने', daysActive: 'काम के दिन', daysW: 'दिन', perMonth: 'महीने के हिसाब से', activeDays: 'दिन (खोलें)', setTimes: 'काम का समय', timesH: 'मानक समय', kindsH: 'हर तरह के काम के लिए एक बार भरें',
    perPcs: 'प्रति पीस', perAct: 'प्रति काम', minW: 'मिनट', save: 'सेव', saved: 'सेव हुआ', seenN: '%n बार', setW: 'सेट',
    effNote: 'काम हुआ = कमाए मानक मिनट ÷ ऐप पर मिनट।' },
  bn: { title: 'স্টাফ', today: 'আজ', active: 'সক্রিয়', idle: 'খালি', offline: 'অফলাইন', activeNow: 'এখন সক্রিয়',
    actions: 'কাজ', pcs: 'পিস', onApp: 'অ্যাপে', lastSeen: 'শেষবার', none: 'দেখানোর স্টাফ নেই।', wait: 'লোড হচ্ছে…',
    timeline: 'দিনের টাইমলাইন', signedIn: 'সাইন ইন', apps: 'অ্যাপ', first: 'প্রথম', last: 'শেষ', back: 'ফিরুন',
    idleGap: 'খালি %m মিনিট — সাইন ইন, কাজ নেই', noEv: 'আজ অ্যাপে কোনো কাজ নেই।',
    note: 'সক্রিয়/খালি অ্যাপ থেকে; কারিগর নিজের স্লিপ থেকে দেখায়।',
    eff: 'কাজ হয়েছে', history: 'ইতিহাস', thisYear: 'গত ১২ মাস', daysActive: 'কাজের দিন', daysW: 'দিন', perMonth: 'মাস অনুযায়ী', activeDays: 'দিন (খুলুন)', setTimes: 'কাজের সময়', timesH: 'মানক সময়', kindsH: 'প্রতি ধরনের কাজে একবার লিখুন',
    perPcs: 'প্রতি পিস', perAct: 'প্রতি কাজ', minW: 'মিনিট', save: 'সেভ', saved: 'সেভ হয়েছে', seenN: '%n বার', setW: 'সেট',
    effNote: 'কাজ হয়েছে = অর্জিত মানক মিনিট ÷ অ্যাপে মিনিট।' },
};
const LG = ['en', 'hi', 'bn'];
let lgi = 0;
const L = (k) => (W[LG[lgi]] || W.en)[k] || W.en[k] || k;
const SF = { d: null, busy: false, err: '', open: null, dd: null, ddbusy: false, times: null, tbusy: false, view: null, day: null, pmode: 'day', hist: null, histbusy: false };

const iso = (dt) => dt.toISOString().slice(0, 10);
const todayIso = () => iso(new Date(Date.now() + 5.5 * 3600e3));   // IST
const addDays = (s, n) => { const dt = new Date(s + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n); return iso(dt); };
const ymLabel = (ym) => `${ym.slice(5)}/${ym.slice(0, 4)}`;

export const STAFF_TITLE = (lg) => (W[LG[lg || 0]] || W.en).title;
export function staffReset() { SF.d = null; SF.open = null; SF.dd = null; SF.err = ''; SF.times = null; SF.view = null; SF.day = null; SF.pmode = 'day'; SF.hist = null; }

async function load(draw) {
  SF.busy = true; SF.err = '';
  try { SF.d = await rpc('ruh_ml_staff'); if (SF.d && SF.d.ok === false) throw new Error(SF.d.msg || 'error'); }
  catch (e) { SF.err = String((e && e.message) || e); }
  SF.busy = false; draw();
}
async function loadDay(draw, user, day) {
  SF.open = user; SF.pmode = 'day'; SF.day = day || todayIso(); SF.dd = null; SF.ddbusy = true; draw();
  try { const r = await rpc('ruh_ml_staff_day', { p_user: user, p_day: SF.day }); if (SF.open === user) SF.dd = r; }
  catch (e) { if (SF.open === user) SF.dd = { ok: false, msg: String((e && e.message) || e) }; }
  SF.ddbusy = false; draw();
}
async function loadHist(draw, user) {
  SF.open = user; SF.pmode = 'hist'; SF.hist = null; SF.histbusy = true; draw();
  try { const r = await rpc('ruh_ml_staff_history', { p_user: user, p_days: 365 }); if (SF.open === user) SF.hist = r; }
  catch (e) { if (SF.open === user) SF.hist = { ok: false, msg: String((e && e.message) || e) }; }
  SF.histbusy = false; draw();
}
async function loadTimes(draw) {
  SF.tbusy = true; draw();
  try { SF.times = await rpc('ruh_std_times'); } catch { SF.times = { ok: false }; }
  SF.tbusy = false; draw();
}

const ini = (n) => String(fmtName(n || '?')).trim().charAt(0).toUpperCase() || '?';
const ST = { active: ['active', 'var(--green)', 'var(--green-soft)'], idle: ['idle', 'var(--amber)', 'var(--amber-soft)'], offline: ['offline', '#56645F', '#F1EDE2'] };
const chip = (st) => { const s = ST[st] || ST.offline; return `<span class="sf-chip" style="color:${s[1]};background:${s[2]}">${esc(L(s[0]))}</span>`; };
const mins = (a, b) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);

function personRow(p) {
  const bits = [];
  if (p.active_min != null && p.active_min > 0) bits.push(`${fmtNum(p.active_min)} min ${L('onApp')}`);
  if (p.actions) bits.push(`${fmtNum(p.actions)} ${L('actions')}`);
  if (p.pcs) bits.push(`${fmtNum(p.pcs)} ${L('pcs')}`);
  if (p.eff != null) bits.push(`${fmtNum(p.eff)}% ${L('eff')}`);
  if (!bits.length && p.last_seen) bits.push(`${L('lastSeen')} ${fmtTime(new Date(p.last_seen))}`);
  return `<button class="sf-row" data-sfp="${esc(p.username)}">
    <span class="sf-av" style="${p.status === 'active' ? 'box-shadow:0 0 0 3px var(--green-soft)' : ''}">${esc(ini(p.name))}</span>
    <span class="sf-t"><b>${esc(fmtName(p.name))}</b><small>${esc([p.dept, p.job].filter(Boolean).join(' · ') || '—')}</small></span>
    <span class="sf-m">${bits.length ? esc(bits.join(' · ')) : ''}</span>${chip(p.status)}</button>`;
}

function histView(h) {
  const top = `<div class="sf-top"><button class="sf-back" data-sfback>‹ ${esc(L('back'))}</button>
      <span class="sf-av big">${esc(ini((h && h.name) || ''))}</span><span class="sf-t"><b>${esc(fmtName((h && h.name) || ''))}</b><small>${esc(L('thisYear'))}</small></span></div>`;
  if (!h) return top + `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>`;
  if (h.ok === false) return top + `<p class="sf-none bad">${esc(h.msg || L('none'))}</p>`;
  const sum = `<div class="sf-sum"><div><small>${esc(L('daysActive'))}</small><b>${fmtNum(h.tot_days || 0)}</b></div>
    <div><small>${esc(L('actions'))}</small><b>${fmtNum(h.tot_actions || 0)}</b></div>
    <div><small>${esc(L('pcs'))}</small><b>${fmtNum(h.tot_pcs || 0)}</b></div></div>`;
  const months = (h.months || []).map((m) => `<div class="sf-mrow"><b>${esc(ymLabel(m.ym))}</b><span>${fmtNum(m.actions)} ${esc(L('actions'))} · ${fmtNum(m.days)} ${esc(L('daysW'))}${m.pcs ? ` · ${fmtNum(m.pcs)} ${esc(L('pcs'))}` : ''}</span></div>`).join('');
  const days = (h.days || []).map((x) => `<button class="sf-dayrow" data-sfpick="${esc(x.day)}"><span class="sf-dd">${esc(fmtDate(x.day))}</span><span class="sf-di">${fmtNum(x.actions)} ${esc(L('actions'))}${x.pcs ? ` · ${fmtNum(x.pcs)} ${esc(L('pcs'))}` : ''}${x.apps ? ` · ${esc(x.apps)}` : ''}</span><i>›</i></button>`).join('');
  return top + sum
    + (months ? `<h3 class="sf-h3">${esc(L('perMonth'))}</h3><div class="sf-mlist">${months}</div>` : '')
    + (days ? `<h3 class="sf-h3">${esc(L('activeDays'))}</h3><div class="sf-dlist">${days}</div>` : `<p class="sf-none">${esc(L('noEv'))}</p>`);
}

function dayView(d) {
  const ev = d.events || [];
  const rail = [];
  if (d.first_seen) rail.push({ t: d.first_seen, in: true, title: L('signedIn') });
  ev.forEach((e) => rail.push({ t: e.at, title: e.kind, sub: e.title, app: e.app, pcs: e.pcs }));
  const rows = rail.map((r, i) => {
    let gap = '';
    const nxt = rail[i + 1];
    if (nxt) { const g = mins(r.t, nxt.t); if (g >= 20) gap = `<div class="sf-gap">${esc(L('idleGap').replace('%m', fmtNum(g)))}</div>`; }
    return `<div class="sf-ev"><div class="sf-time">${esc(fmtTime(new Date(r.t)))}</div>
      <div class="sf-rail"><span class="sf-dot ${r.in ? 'in' : 'work'}"></span>${nxt ? `<span class="sf-line${gap ? ' idle' : ''}"></span>` : ''}</div>
      <div class="sf-card ${r.in ? 'in' : ''}"><b>${esc(r.in ? L('signedIn') : (r.title || '—'))}</b>${r.pcs ? `<span class="sf-pcs">${fmtNum(r.pcs)} ${esc(L('pcs'))}</span>` : ''}
        ${r.sub || r.app ? `<small>${esc([r.sub, r.app].filter(Boolean).join(' · '))}</small>` : ''}${gap}</div></div>`;
  }).join('');
  return `<div class="sf-top"><button class="sf-back" data-sfback>‹ ${esc(L('back'))}</button>
      <span class="sf-av big">${esc(ini(d.name))}</span><span class="sf-t"><b>${esc(fmtName(d.name))}</b><small>${esc(d.dept || '—')} · ${esc(fmtDate(d.day))}</small></span>
      ${d.online_now ? `<span class="sf-live">● ${esc(L('activeNow'))}</span>` : ''}</div>
    <div class="sf-daynav"><button data-sfday="prev" aria-label="prev">‹</button><b>${esc(fmtDate(d.day))}</b><button data-sfday="next" ${(SF.day || todayIso()) >= todayIso() ? 'disabled' : ''} aria-label="next">›</button><button class="sf-histbtn" data-sfhist>${esc(L('history'))}</button></div>
    <div class="sf-sum"><div><small>${esc(L('first'))}</small><b>${d.first_seen ? esc(fmtTime(new Date(d.first_seen))) : '–'}</b></div>
      <div><small>${esc(L('last'))}</small><b>${d.last_seen ? esc(fmtTime(new Date(d.last_seen))) : '–'}</b></div>
      <div><small>${esc(L('actions'))}</small><b>${fmtNum((d.events || []).length)}</b></div>
      <div><small>${esc(L('apps'))}</small><b>${esc(d.apps || '–')}</b></div>
      ${d.eff != null ? `<div><small>${esc(L('eff'))}</small><b>${fmtNum(d.eff)}%</b></div>` : ''}</div>
    <div class="sf-tl">${rail.length ? rows : `<p class="sf-none">${esc(L('noEv'))}</p>`}</div>`;
}

function timesView() {
  const t = SF.times;
  const top = `<div class="sf-top"><button class="sf-back" data-sftback>‹ ${esc(L('back'))}</button><span class="sf-t"><b>${esc(L('timesH'))}</b><small>${esc(L('kindsH'))}</small></span></div>`;
  if (!t) return top + `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>`;
  if (t.ok === false) return top + `<p class="sf-none bad">${esc(L('none'))}</p>`;
  const row = (kind, label, minutes, per, seen) => `<div class="sf-trow" data-kind="${esc(kind)}">
    <div class="sf-tk"><b>${esc(label || kind)}</b>${seen != null ? `<small>${esc(L('seenN').replace('%n', fmtNum(seen)))}</small>` : ''}</div>
    <input class="sf-tmin" type="number" inputmode="decimal" min="0" value="${minutes != null ? esc(String(minutes)) : ''}" placeholder="${esc(L('minW'))}">
    <button class="sf-tper" data-per="${per === 'action' ? 'action' : 'pcs'}">${esc(per === 'action' ? L('perAct') : L('perPcs'))}</button>
    <button class="sf-tsave" data-tsave>${esc(L('save'))}</button></div>`;
  const setRows = (t.times || []).map((x) => row(x.kind, x.label, x.minutes, x.per, null)).join('');
  const kindRows = (t.kinds || []).filter((k) => !k.set).map((k) => row(k.kind, k.kind, null, 'pcs', k.seen)).join('');
  return top + `<p class="sf-foot" style="padding-top:0">${esc(L('effNote'))}</p>
    <div class="sf-tlist">${setRows}${kindRows || (setRows ? '' : `<p class="sf-none">${esc(L('none'))}</p>`)}</div>`;
}

export function staffView(lg) {
  lgi = lg || 0;
  if (SF.err) return SF_CSS + `<p class="sf-none bad">${esc(SF.err)}</p>`;
  if (SF.view === 'times') return SF_CSS + `<div data-staff>${timesView()}</div>`;
  if (SF.open && SF.pmode === 'hist') return SF_CSS + `<div data-staff>${SF.histbusy || !SF.hist ? `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>` : histView(SF.hist)}</div>`;
  if (SF.open) return SF_CSS + `<div data-staff>${SF.ddbusy || !SF.dd ? `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>` : SF.dd.ok === false ? `<p class="sf-none bad">${esc(SF.dd.msg)}</p>` : dayView(SF.dd)}</div>`;
  if (!SF.d) return SF_CSS + `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>`;
  const list = SF.d.staff || [];
  const n = { active: list.filter((p) => p.status === 'active').length, idle: list.filter((p) => p.status === 'idle').length, offline: list.filter((p) => p.status === 'offline').length };
  const canSet = SF.d.scope === 'all';
  return SF_CSS + `<div data-staff>
    <div class="sf-counts"><span class="sf-c" style="color:var(--green)">${fmtNum(n.active)} ${esc(L('active'))}</span>
      <span class="sf-c" style="color:var(--amber)">${fmtNum(n.idle)} ${esc(L('idle'))}</span>
      <span class="sf-c" style="color:var(--ink-2)">${fmtNum(n.offline)} ${esc(L('offline'))}</span>
      ${canSet ? `<button class="sf-settimes" data-sftimes>⚙ ${esc(L('setTimes'))}</button>` : ''}</div>
    <div class="sf-list">${list.length ? list.map(personRow).join('') : `<p class="sf-none">${esc(L('none'))}</p>`}</div>
    <p class="sf-foot">${esc(L('note'))}</p></div>`;
}

export function wireStaff(root, draw) {
  if (!root.querySelector('[data-staff],[data-sfwait]')) return;
  if (SF.view === 'times') { if (!SF.times && !SF.tbusy) loadTimes(draw); }
  else if (SF.open && SF.pmode === 'hist') { if (!SF.hist && !SF.histbusy) loadHist(draw, SF.open); }
  else if (SF.open) { if (!SF.dd && !SF.ddbusy) loadDay(draw, SF.open, SF.day); }
  else if (!SF.d && !SF.busy && !SF.err) { load(draw); return; }
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }; });
  on('[data-sfp]', (b) => loadDay(draw, b.dataset.sfp));
  on('[data-sfback]', () => { SF.open = null; SF.dd = null; SF.hist = null; SF.pmode = 'day'; SF.day = null; draw(); });
  on('[data-sfday]', (b) => { const base = SF.day || todayIso(); const nd = addDays(base, b.dataset.sfday === 'next' ? 1 : -1); if (nd > todayIso()) return; loadDay(draw, SF.open, nd); });
  on('[data-sfhist]', () => loadHist(draw, SF.open));
  on('[data-sfpick]', (b) => loadDay(draw, SF.open, b.dataset.sfpick));
  on('[data-sftimes]', () => { SF.view = 'times'; SF.times = null; draw(); });
  on('[data-sftback]', () => { SF.view = null; SF.times = null; draw(); });
  on('[data-per]', (b) => { const p = b.dataset.per === 'action' ? 'pcs' : 'action'; b.dataset.per = p; b.textContent = p === 'action' ? L('perAct') : L('perPcs'); });
  on('[data-tsave]', async (b) => {
    const r = b.closest('[data-kind]'); if (!r) return;
    const kind = r.dataset.kind, min = parseFloat(r.querySelector('.sf-tmin').value || '0') || 0, per = r.querySelector('.sf-tper').dataset.per;
    b.disabled = true;
    try { const res = await rpc('ruh_std_time_set', { p_kind: kind, p_minutes: min, p_per: per }); toast(res && res.ok ? L('saved') : L('none'), !(res && res.ok)); }
    catch (e) { toast(String((e && e.message) || e), true); }
    b.disabled = false;
  });
}

const SF_CSS = `<style>
.sf-none{padding:24px 12px;text-align:center;color:var(--mute)}
.sf-counts{display:flex;gap:16px;padding:4px 2px 10px}
.sf-c{font-weight:700;font-size:13px}
.sf-list{display:grid;background:var(--card);border:1px solid var(--edge);border-radius:16px;overflow:hidden}
.sf-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--card);border:0;border-top:1px solid var(--gold-tint);padding:11px 14px;cursor:pointer}
.sf-row:first-child{border-top:0}
.sf-av{width:36px;height:36px;border-radius:12px;background:var(--maroon-soft);color:var(--maroon);display:grid;place-items:center;font-weight:700;font-size:15px;flex:none}
.sf-av.big{width:44px;height:44px;border-radius:14px;font-size:18px}
.sf-t{flex:1;min-width:0}.sf-t b{font-size:14px;display:block}.sf-t small{color:var(--mute);font-size:11.5px}
.sf-m{font-size:11.5px;color:var(--mute);text-align:right;max-width:40%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sf-chip{font-size:10.5px;font-weight:800;border-radius:999px;padding:3px 9px;flex:none}
.sf-foot{font-size:11.5px;color:var(--mute);padding:10px 4px 0;line-height:1.5}
.sf-top{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--edge);border-radius:16px;padding:11px 13px;margin-bottom:10px;flex-wrap:wrap}
.sf-back{border:0;background:none;color:var(--maroon);font-weight:700;font-size:13px;padding:0 4px 0 0}
.sf-live{margin-left:auto;color:var(--green);font-weight:700;font-size:12.5px}
.sf-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}
.sf-sum div{background:var(--card);border:1px solid var(--edge);border-radius:12px;padding:8px 10px}
.sf-sum small{font-size:10.5px;color:var(--mute);display:block}.sf-sum b{font-size:14px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.sf-tl{background:var(--card);border:1px solid var(--edge);border-radius:16px;padding:8px 14px}
.sf-ev{display:grid;grid-template-columns:58px 20px 1fr;gap:9px;align-items:start}
.sf-time{text-align:right;font-size:12px;color:var(--ink-2);font-weight:600;padding-top:11px}
.sf-rail{display:flex;flex-direction:column;align-items:center}
.sf-dot{width:12px;height:12px;border-radius:50%;margin-top:12px;background:var(--card);box-shadow:0 0 0 1.5px var(--edge);z-index:1}
.sf-dot.work{background:var(--maroon);box-shadow:0 0 0 1.5px var(--maroon)}.sf-dot.in{background:var(--green);box-shadow:0 0 0 1.5px var(--green)}
.sf-line{flex:1;width:2px;background:var(--edge);min-height:12px}
.sf-line.idle{background:repeating-linear-gradient(#F3EADB 0 5px,transparent 5px 10px)}
.sf-card{margin:7px 0;background:var(--card);border:1px solid var(--edge);border-radius:11px;padding:8px 11px}
.sf-card.in{background:var(--ivory);border-color:var(--sand)}
.sf-card b{font-size:13px}.sf-card small{color:var(--mute);font-size:11.5px;display:block;margin-top:1px}
.sf-pcs{float:right;font-size:11.5px;color:var(--ink-2);font-weight:700}
.sf-gap{margin-top:6px;padding:5px 9px;border-radius:8px;font-size:11px;font-weight:600;background:var(--tint);color:var(--amber)}
.sf-settimes{margin-left:auto;border:1px solid var(--edge);background:var(--card);color:var(--maroon);font-weight:700;font-size:12px;border-radius:999px;padding:5px 12px;cursor:pointer}
.sf-tlist{display:grid;gap:8px}
.sf-trow{display:grid;grid-template-columns:1fr 72px auto auto;gap:7px;align-items:center;background:var(--card);border:1px solid var(--edge);border-radius:12px;padding:9px 11px}
.sf-tk{min-width:0}.sf-tk b{font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-tk small{color:var(--mute);font-size:11px}
.sf-tmin{width:72px;border:1px solid var(--edge);border-radius:8px;padding:7px 8px;font-size:14px;text-align:center}
.sf-tper{border:1px solid var(--edge);background:var(--tint);color:var(--ink-2);border-radius:8px;padding:7px 9px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap}
.sf-tsave{border:0;background:var(--maroon);color:var(--on-brand);border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer}
.sf-daynav{display:flex;align-items:center;gap:10px;margin:10px 0 2px;padding:6px 10px;background:var(--card);border:1px solid var(--edge);border-radius:999px}
.sf-daynav>b{flex:1;text-align:center;font-size:14px}
.sf-daynav button[data-sfday]{border:0;background:var(--tint);color:var(--maroon);width:34px;height:34px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}
.sf-daynav button[data-sfday][disabled]{opacity:.35}
.sf-histbtn{border:1px solid var(--edge);background:var(--card);color:var(--maroon);font-weight:700;font-size:12px;border-radius:999px;padding:6px 12px;cursor:pointer}
.sf-h3{font-size:13px;color:var(--mute);margin:14px 2px 6px;font-weight:600}
.sf-mlist,.sf-dlist{display:grid;gap:7px}
.sf-mrow{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--card);border:1px solid var(--edge);border-radius:12px;padding:10px 12px}
.sf-mrow>b{font-size:14px}.sf-mrow>span{font-size:12px;color:var(--ink-2);text-align:right}
.sf-dayrow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--card);border:1px solid var(--edge);border-radius:12px;padding:10px 12px;cursor:pointer}
.sf-dd{font-weight:600;font-size:13px;white-space:nowrap}.sf-di{flex:1;font-size:12px;color:var(--ink-2);min-width:0;overflow:hidden;text-overflow:ellipsis}.sf-dayrow>i{color:var(--faint)}
</style>`;
