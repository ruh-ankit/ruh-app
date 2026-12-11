// Ruh Production — FRESH build from "Rulebook – Production" (29 Nov 2026), using only the shared blocks in web/shared/.
// Screens done so far: Home, Karigars (tiles + karigar card). The others say "being built" until they are written.
// Pilot: reads the TEST data (real rows + TEST rows laid over them); nothing here writes anything yet.
import { howTo } from '../../shared/clean.js';
import { esc, todayIST, kkey } from '../../shared/core.js';
import { fmtNum as fmtN, fmtDay as dayMonth, fmtName } from '../../shared/format.js';
import { t } from '../../shared/words.js';
import { shell, go, route, $ } from '../../shared/ui.js';
import { liveData } from '../../shared/live.js';
import { applyProdDelta } from '../../shared/merge.js';
import { rpc } from '../../shared/auth.js';
import { workAll, withKarigars, karigarTiles } from './lots.js';
import './words.js';

const APP = 'production-new';
const TABS = () => [
  { id: 'home', label: t('p_home') }, { id: 'give', label: t('p_give') }, { id: 'designs', label: t('p_designs') }, { id: 'karigars', label: t('p_karigars') },
  { id: 'jobs', label: t('p_jobs') }, { id: 'fabric', label: t('p_fabric') },
  { id: 'approvals', label: t('p_approvals') }, { id: 'problems', label: t('p_problems') }, { id: 'quality', label: t('p_quality') }, { id: 'report', label: t('p_report') },
  { id: 'checklist', label: t('p_checklist') }, { id: 'kpi', label: t('p_kpi') }, { id: 'qc', label: t('p_qc') }, { id: 'archive', label: t('p_archive') }];

/** Everything the screens show, worked out once per data version. */
export function work(d, today = todayIST()) {
  const all = workAll(d, today), rows = withKarigars(all);
  const names = ((d.lists && d.lists['Karigar / Unit']) || []);
  return { all, rows, tiles: karigarTiles(rows, names), today };
}

export function homeHtml(W, me) {
  const late = W.rows.filter((r) => r.late), lateLots = new Set(late.map((r) => r.lot));
  const dueToday = W.rows.filter((r) => r.dueBack === W.today);
  const open = W.all.lots.filter((L) => L.w.status === 'Open' || L.w.status === 'In Progress').length;
  const out = W.rows.reduce((a, r) => a + r.pieces, 0);
  const line = (r) => `<button class="line${r.late ? ' late' : ''}" data-k="${esc(r.karigar)}"><span><b>${esc(r.design)}</b> · ${esc(fmtName(r.colour))} · ${esc(fmtName(r.stage))}<br><small>${esc(fmtName(r.karigar))} · ${esc(r.lot)}</small></span>
      <span class="${r.late ? 'red' : ''}"><b>${fmtN(r.pieces)}</b> ${esc(t('pcs'))}<br><small>${esc(t('p_days', { n: r.days }))}</small></span></button>`;
  return `<h2>${esc(t('p_hello', { name: (me && me.name) || '' }))}</h2>
    <div class="kpis">
      <div class="kpi red"><small>${esc(t('p_lateLots'))}</small><b>${lateLots.size}</b></div>
      <div class="kpi"><small>${esc(t('p_dueToday'))}</small><b>${dueToday.length}</b></div>
      <div class="kpi"><small>${esc(t('p_openLots'))}</small><b>${open}</b></div>
      <div class="kpi"><small>${esc(t('p_withKarigars'))}</small><b>${fmtN(Math.round(out))}</b></div></div>
    ${dueToday.length ? `<h3>${esc(t('p_dueToday'))}</h3><div class="list">${dueToday.map(line).join('')}</div>` : ''}
    <h3>${esc(t('p_lateLots'))}</h3>${howTo(esc(t('p_lateHint')))}
    <div class="list" data-late>${late.length ? late.sort((a, b) => b.days - a.days).slice(0, 50).map(line).join('') : `<p>${esc(t('p_noLate'))}</p>`}</div>`;
}

export function karigarsHtml(W, chip = 'all', q = '') {
  const k = q.toLowerCase().trim();
  const list = W.tiles.filter((x) => (!k || x.name.toLowerCase().includes(k)) &&
    (chip === 'all' || (chip === 'late' && x.late) || (chip === 'work' && x.pieces > 0) || (chip === 'free' && !(x.pieces > 0))));
  const chips = [['all', t('all')], ['late', t('p_late')], ['work', t('p_hasWork')], ['free', t('p_free')]];
  return `<input type="search" data-q placeholder="${esc(t('search'))}" value="${esc(q)}">
    <div class="chips">${chips.map(([id, n]) => `<button class="chip${chip === id ? ' on' : ''}" data-chip="${id}">${esc(n)}</button>`).join('')}</div>
    <div class="tilegrid" data-tiles>${list.map((x) => `<button class="ktile" data-k="${esc(x.name)}">${x.late ? '<i class="reddot"></i>' : ''}
      <b>${esc(x.name)}</b><small>${esc(t('p_lots', { n: x.lots }))} · ${fmtN(Math.round(x.pieces))} ${esc(t('pcs'))}</small>
      ${x.late ? `<small class="red">${esc(t('p_late'))}: ${x.lateLots}</small>` : ''}</button>`).join('') || `<p>${esc(t('none'))}</p>`}</div>`;
}

export function karigarCardHtml(W, name) {
  const x = W.tiles.find((y) => kkey(y.name) === kkey(name));
  if (!x) return `<p>${esc(t('none'))}</p>`;
  return `<button data-back>‹ ${esc(t('back'))}</button><h2>${esc(x.name)}</h2>
    <div class="kpis"><div class="kpi"><small>${esc(t('p_out'))}</small><b>${fmtN(Math.round(x.pieces))}</b></div>
      <div class="kpi"><small>${esc(t('p_openLots'))}</small><b>${x.lots}</b></div>
      <div class="kpi${x.late ? ' red' : ''}"><small>${esc(t('p_lateLots'))}</small><b>${x.lateLots}</b></div></div>
    <div class="list">${x.rows.length ? x.rows.map((r) => `<div class="line${r.late ? ' late' : ''}"><span><b>${esc(r.design)}</b> · ${esc(fmtName(r.colour))}<br>
        <small>${esc(r.lot)} · ${esc(fmtName(r.stage))} · ${esc(t('p_since'))} ${esc(dayMonth(r.lastGive))}${r.dueBack ? ` · ${esc(t('p_dueBack'))} ${esc(dayMonth(r.dueBack))}` : ''}</small><br>
        <small>${r.parts.map((p) => esc((p.part ? p.part + ' ' : '') + fmtN(p.qty) + ' ' + p.uom)).join(' · ')}</small></span>
        <span class="${r.late ? 'red' : ''}"><b>${fmtN(r.pieces)}</b> ${esc(t('pcs'))}<br><small>${esc(t('p_days', { n: r.days }))}</small></span></div>`).join('') : `<p>${esc(t('p_noWork'))}</p>`}</div>`;
}

/** Opens the fresh Production app inside root. */
export function openProductionNew(root, me, onHome, onSignOut) {
  let W = null, live = null;
  const ui = { chip: 'all', q: '' };
  const tabNow = () => { const r = route(); return r[0] === APP && r[1] ? r[1] : 'home'; };
  function frame() {
    // a fresh inner box each time: shell() adds its click listener to the box it draws in, so an old box takes its listener
    // away with it (before, listeners piled up on root and every tap ran many times — H8, 30 Nov)
    const host = document.createElement('div'); host.className = 'rh-host'; root.replaceChildren(host);
    const sh = shell({ root: host, app: APP, title: t('p_title'), me, tabs: TABS(), tab: tabNow(), test: true,
      onTab: (id) => { go(APP, id); frame(); }, onHome: () => { live && live.stop(); onHome(); }, onSignOut, onLang: frame });
    S = sh; draw(sh.view);
    return sh;
  }
  let S = null;
  function draw(view = S && S.view) {
    if (!view) return;
    const tab = tabNow(), item = route()[2];
    if (!W) { view.innerHTML = `<p class="muted">${esc(t('loading'))}</p>`; return; }
    if (tab === 'home') view.innerHTML = homeHtml(W, me);
    else if (tab === 'karigars') view.innerHTML = item ? karigarCardHtml(W, item) : karigarsHtml(W, ui.chip, ui.q);
    else view.innerHTML = `<p class="muted">${esc(t('building'))}</p>`;
    view.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.chip) { ui.chip = b.dataset.chip; draw(); return; }
      if (b.dataset.k) { go(APP, 'karigars', b.dataset.k); S = frame(); return; }
      if (b.hasAttribute('data-back')) { history.back(); }
    };
    const q = $('[data-q]', view); if (q) q.oninput = () => { ui.q = q.value; const tl = $('[data-tiles]', view); const tmp = document.createElement('div'); tmp.innerHTML = karigarsHtml(W, ui.chip, ui.q); tl.replaceWith($('[data-tiles]', tmp)); };
  }
  if (route()[0] !== APP) go(APP, 'home', undefined, true);
  S = frame();
  // A1 delta sync: once the server returns a `maxts` cursor (A1 migration live), the 20s refresh fetches only the rows
  // changed since the copy we hold and merges them; before that (no maxts) it full-loads as before. Any delta/merge
  // problem falls back to a full load, and live.js full-loads every few refreshes anyway, so the copy can't drift.
  live = liveData({ key: 'ruh.prodnew.data', load: () => rpc('ruh_prod_test_data'), version: () => rpc('ruh_prod_ver'),
    delta: (since) => rpc('ruh_prod_rows_since', { p_since: since }), applyDelta: (d, dl) => applyProdDelta(d, dl),
    onData: (d) => { W = work(d); draw(); }, onLive: (ok) => S && S.setLive(ok), busy: () => !!root.querySelector('form') });
  addEventListener('popstate', function pop() { if (route()[0] !== APP) { live.stop(); removeEventListener('popstate', pop); return; } S = frame(); });
  return live;
}
