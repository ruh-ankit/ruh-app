// Health Check — server side (rulebook "Rulebook – Health Check"; 30 Nov 2026 night). Super Admins only, read-only.
// Sync of every sheet (last look, last copy, red runs, rows sheet vs server), timed jobs, open ⚑ problems, duplicates, speed.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo } from '../../shared/clean.js';
import { navHtml, card, grid, rows, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtNum, fmtTime, fmtDate } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Health Check', apps: 'Sync', jobs: 'Jobs', speed: 'Speed', probs: 'Problems', ok: 'OK', red: 'Red', late: 'Late', looked: 'Looked',
    copied: 'Copied', tabs: 'tabs', diff: 'Rows differ', dups: 'Possible copies', open: 'Open', fails: 'Failed 24 h', check: 'Check now', ms: 'ms',
    none: 'Nothing here', h1: 'Green = fine. Red = needs a look. The Google Health Check still watches the Google apps.' },
  hi: { title: 'हेल्थ चेक', apps: 'सिंक', jobs: 'जॉब', speed: 'स्पीड', probs: 'समस्याएँ', ok: 'ठीक', red: 'लाल', late: 'देर', looked: 'देखा',
    copied: 'कॉपी', tabs: 'टैब', diff: 'लाइन अलग', dups: 'शायद दोहराए', open: 'खुले', fails: '24 घं. में फ़ेल', check: 'अभी जाँचें', ms: 'ms',
    none: 'कुछ नहीं', h1: 'हरा = ठीक। लाल = देखना है। Google हेल्थ चेक Google ऐप देखता रहता है।' },
  bn: { title: 'হেলথ চেক', apps: 'সিঙ্ক', jobs: 'জব', speed: 'স্পিড', probs: 'সমস্যা', ok: 'ঠিক', red: 'লাল', late: 'দেরি', looked: 'দেখা',
    copied: 'কপি', tabs: 'ট্যাব', diff: 'লাইন আলাদা', dups: 'হয়তো কপি', open: 'খোলা', fails: '২৪ ঘণ্টায় ফেল', check: 'এখন দেখুন', ms: 'ms',
    none: 'কিছু নেই', h1: 'সবুজ = ঠিক। লাল = দেখতে হবে। Google হেলথ চেক Google অ্যাপ দেখে চলে।' },
};
const L = pick(W);
const when = (t) => (t ? `${fmtDate(String(t).slice(0, 10))} ${fmtTime(t)}` : '—');

export function openHealth(root, goHome, me) {
  const S = { d: LS.json('ruh.hc'), tab: 'apps', speed: null };
  const D = () => S.d || { apps: [], jobs: [], problems: [], dups: [], mismatch: [] };
  const appsHtml = () => {
    const d = D(); const red = d.apps.filter((a) => a.red24 || a.late).length;
    return `${grid([card('sum', 'chart', L('apps'), rows([{ n: d.apps.length - red, label: L('ok'), go: 'apps' }, { n: red, label: L('red'), go: 'apps', tone: red ? 'rose' : '' },
        { n: d.jobs.filter((j) => j.fails24).length, label: L('fails'), go: 'jobs', tone: d.jobs.some((j) => j.fails24) ? 'rose' : '' },
        { n: d.problems.reduce((a, p) => a + p.open, 0), label: L('probs'), go: 'probs' }]))])}
      ${d.apps.map((a) => listCard({ title: `<b>${esc(a.app)}</b>`, status: statusChip(a.red24 ? L('red') : a.late ? L('late') : L('ok'), a.red24 || a.late ? 'red' : 'green'),
        sub: dots(`${fmtNum(a.tabs)} ${esc(L('tabs'))}`, `${esc(L('looked'))} ${esc(when(a.looked))}`, `${esc(L('copied'))} ${esc(when(a.copied))}`, a.diff ? `${esc(L('diff'))} ${fmtNum(a.diff)}` : ''),
        extra: a.last_red && a.red24 ? `<div class="lc-2 bad">${esc(dots(a.last_red.tab, a.last_red.note))}</div>` : '' })).join('')}${howTo(esc(L('h1')))}`;
  };
  const jobsHtml = () => D().jobs.map((j) => listCard({ title: `<b>${esc(j.job)}</b>`, status: statusChip(!j.active ? '—' : j.fails24 ? L('red') : L('ok'), !j.active ? '' : j.fails24 ? 'red' : 'green'),
    sub: dots(esc(j.schedule), j.last ? esc(when(j.last.at)) : '', j.last ? esc(j.last.status) : '', j.fails24 ? `${esc(L('fails'))} ${fmtNum(j.fails24)}` : ''),
    extra: j.fails24 && j.last && j.last.msg ? `<div class="lc-2 bad">${esc(j.last.msg)}</div>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`;
  const probsHtml = () => `<section class="card"><h3>${esc(L('probs'))}</h3>${D().problems.map((p) => `<div class="ag-todo">${esc(p.app)} · ${fmtNum(p.open)} ${esc(L('open'))}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
    <section class="card"><h3>${esc(L('dups'))}</h3>${D().dups.map((p) => `<div class="ag-todo">${esc(p.app)} · ${fmtNum(p.open)} ${esc(L('open'))}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
    <section class="card"><h3>${esc(L('diff'))}</h3>${D().mismatch.slice(0, 40).map((m) => `<div class="ag-todo">${esc(dots(m.app, m.table, `${fmtNum(m.sheet)} / ${fmtNum(m.server)}`))}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`;
  const speedHtml = () => `<button class="btn-main big" data-speed>${esc(L('check'))}</button>${(S.speed || []).map((s) => listCard({ title: `<b>${esc(s.door)}</b>`,
    status: statusChip(`${fmtNum(s.ms)} ${L('ms')}`, !s.ok || s.ms > 1000 ? 'red' : s.ms > 300 ? 'amber' : 'green'), sub: s.msg ? esc(s.msg) : '' })).join('')}`;
  const draw = () => {
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'hch' }) +
      navHtml([{ key: 'apps', name: L('apps'), ic: 'chart' }, { key: 'jobs', name: L('jobs'), ic: 'clock' }, { key: 'probs', name: L('probs'), ic: 'flag' }, { key: 'speed', name: L('speed'), ic: 'bell' }], S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:960px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>' : { apps: appsHtml, jobs: jobsHtml, probs: probsHtml, speed: speedHtml }[S.tab]()}</main>`;
    setTitle('Health Check', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    on('#hch', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; draw(); });
    on('[data-speed]', async (b) => { b.disabled = true; try { S.speed = await rpc('ruh_hc_speed'); } catch { } draw(); });
    wireDash(root, (go) => { S.tab = go; draw(); });
  };
  const load = async () => { try { S.d = await rpc('ruh_hc_home'); LS.put('ruh.hc', S.d); } catch { } draw(); };
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#hch')) return clearInterval(timer); load(); }, 60000);
}
