// Ruh Contacts — the New / Change form of a GENERAL contact (Ankit 2 Jan 2027 16:56: people who are not a customer, vendor,
// agent or supplier). Number first: as a mobile number is typed the server says if it is already saved and under whom.
// One tap saves (door ruh_contacts_general_save through the one save door); the server checks everything again and, when a
// number is already saved somewhere, answers with the places instead of saving — "Save anyway" then saves it.
import { esc } from '../../shared/core.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { fmtName } from '../../shared/format.js';
import { tenDigits, postName } from '../../shared/person_card.js';
import { lang } from '../../shared/words.js';
import { head } from '../../shared/list_look.js';
import { tidyGeneral, tidyPerson, tidyTodo, worksOf, placesOf, isMobile, showNum, keyOf, likeFirms, agentsFor, peopleMap } from './logic.js';

/** o: { L, d (list data), f (a saved contact as a form, or null for new), real, onDone(id), onOpen(key), onBack(),
 *       firm (set = the form is for a PERSON under this firm: name, designation, numbers, email; door ruh_contacts_person_save),
 *       todo ({k} = the form is for a NEW FIRM WITH NO CARD: numbers with the owner's mark, company, place, person, designation,
 *             agent and agent's person from the lists; door ruh_contacts_todo_save) } */
export function openGeneralForm(box, o) {
  const L = o.L, person = !!o.firm, todo = o.todo || null, f = o.f ? { ...o.f, nums: o.f.nums.map((x) => ({ ...x })) } : { name: '', role: '', firm: '', work: '', city: '', email: '', note: '', agent: '', agp: '', nums: [{ n: o.num || '', wa: true, own: !!o.todo }] };   // o.num: a number brought from the dial pad
  const pm = todo ? peopleMap(o.d) : null, selfKey = todo && f.id ? todo.k + '|T:' + f.id : '';
  const own = new Set((o.f ? o.f.nums : []).map((x) => tenDigits(x.n)));   // his own saved numbers are not "already saved"
  if (!f.nums.length) f.nums.push({ n: '', wa: true });
  const chk = {}; let timer = 0;
  const kind = (x) => esc(L(x.k) || x.k);
  const foundHtml = (list) => list.map((x) => (x.ref
    ? `<button type="button" class="ct-hit" data-fopen="${esc(keyOf(x))}"><b>${esc(fmtName(x.n))}</b><small>${[kind(x), esc(fmtName(x.c || '')), x.person ? esc(fmtName(x.person)) : '', String(x.ref).startsWith('T:') ? esc(L('todo')) : ''].filter(Boolean).join(' · ')}${x.num ? ' · ' + esc(showNum(x.num)) : ''}</small></button>`
    : `<div class="ct-hit no">${esc(L('chkHid'))}${x.num ? ' · ' + esc(showNum(x.num)) : ''}</div>`)).join('');
  const lineHtml = (i) => { const ten = tenDigits(f.nums[i].n), c = chk[ten];
    if (!isMobile(f.nums[i].n) || !c || own.has(ten)) return '';
    if (c === 'wait') return `<span class="ct-mut">${esc(L('chkWait'))}</span>`;
    const list = (c.found || []).concat(c.hidden ? [{ k: '' }] : []);
    return list.length ? `<span class="no">${esc(L('chkYes'))}</span>${foundHtml(list)}` : `<span class="ok">✓ ${esc(L('chkFree'))}</span>`; };
  const numHtml = (x, i) => `<div class="ct-f" data-numrow="${i}"><label for="ctn${i}">${esc(L('fNum'))} ${i + 1}${i === 0 ? ' · ' + esc(L('fMain')) : ''}</label>
      <div class="ct-in"><input id="ctn${i}" type="tel" inputmode="tel" autocomplete="off" maxlength="16" data-n="${i}" data-nocalc value="${esc(x.n)}">
        <label class="ct-wa"><input type="checkbox" data-w="${i}"${x.wa ? ' checked' : ''}>${esc(L('wa'))}</label>${todo ? `<label class="ct-wa"><input type="checkbox" data-o="${i}"${x.own ? ' checked' : ''}>${esc(L('ownW'))}</label>` : ''}</div><div class="ct-line" data-line="${i}">${lineHtml(i)}</div></div>`;
  const field = (k, label, extra = '') => `<div class="ct-f"><label for="ctf-${k}">${esc(label)}</label><input id="ctf-${k}" data-f="${k}" autocomplete="off" value="${esc(f[k] || '')}" ${extra}></div>`;
  const list = (id, items) => `<datalist id="${id}">${items.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>`;

  const draw = () => {
    const posts = (o.d && o.d.posts) || [], roleSel = `<div class="ct-f"><label for="ctf-role">${esc(L('fRole'))}</label><select id="ctf-role" data-f="role"><option value="">${esc(L('pickW'))}</option>${
      posts.concat(f.role && !posts.includes(f.role) ? [f.role] : []).map((x) => `<option value="${esc(x)}"${x === f.role ? ' selected' : ''}>${esc(postName(x, lang()) || x)}</option>`).join('')}</select></div>`;
    const likeHtml = () => { const l = todo ? likeFirms(o.d, todo.k, f.firm, selfKey) : []; return l.length ? `<div class="ct-chk" data-likebox><span class="no">${esc(L('likeT'))}</span>${foundHtml(l)}</div>` : ''; };
    const ags = todo ? agentsFor(o.d, todo.k) : [], agpOpts = () => `<option value="">${esc(L('pickW'))}</option>` + (f.agent ? (pm.get(f.agent) || []).map((q) => q.n).concat(f.agp && !(pm.get(f.agent) || []).some((q) => q.n === f.agp) ? [f.agp] : []) : [])
      .map((n) => `<option value="${esc(n)}"${n === f.agp ? ' selected' : ''}>${esc(fmtName(n))}</option>`).join('');
    const todoHtml = !todo ? '' : `${field('firm', L('fComp'), 'maxlength="80"')}<div data-like>${likeHtml()}</div>${field('city', L('fCity'), 'maxlength="40" list="ct-places"')}${list('ct-places', placesOf(o.d))}
        ${field('name', L('fPerson'), 'maxlength="80"')}${roleSel}
        <div class="ct-f"><label for="ctf-agent">${esc(L('fAgent'))}</label><select id="ctf-agent" data-f="agent"><option value="">${esc(L('noAgent'))}</option>${ags.map((a) => `<option value="${esc(keyOf(a))}"${keyOf(a) === f.agent ? ' selected' : ''}>${esc(fmtName(a.n))}${a.c ? ' · ' + esc(fmtName(a.c)) : ''}</option>`).join('')}</select></div>
        <div class="ct-f" data-agpbox${f.agent ? '' : ' hidden'}><label for="ctf-agp">${esc(L('fAgp'))}</label><select id="ctf-agp" data-f="agp">${agpOpts()}</select></div>`;
    box.innerHTML = head({ back: 'data-fback', backText: L('back'), title: esc(L(todo ? (f.id ? 'chgF' : 'newF_' + todo.k) : person ? (f.id ? 'chgP' : 'newP') : f.id ? 'chgT' : 'newT')), note: esc(todo ? L('todo') : person ? fmtName(o.firm.n) : L('general')) }) +
      `<form class="ct-form" data-gform novalidate><div data-nums>${f.nums.map(numHtml).join('')}</div>
        <button type="button" class="ct-addn" data-addn>${esc(L('fAddN'))}</button>
        ${todo ? todoHtml : `${field('name', L('fName'), 'maxlength="80"')}${person ? roleSel : `${field('firm', L('fFirm'), 'maxlength="80"')}
        ${field('work', L('fWork'), 'maxlength="40" list="ct-works"')}${list('ct-works', worksOf(o.d))}
        ${field('city', L('fCity'), 'maxlength="40" list="ct-places"')}${list('ct-places', placesOf(o.d))}`}
        ${field('email', L('fMail'), 'type="email" inputmode="email" maxlength="80"')}${person ? '' : field('note', L('fNote'), 'maxlength="300"')}`}
        <div data-dup></div><div class="ct-err" data-err role="alert"></div>
        <button type="submit" class="btn-main ct-saveb" data-gsave>${esc(L('saveB'))}</button></form>`;
    const q = (s) => box.querySelector(s), all = (s) => box.querySelectorAll(s);
    q('[data-fback]').onclick = () => o.onBack();
    const bindOpen = () => all('[data-fopen]').forEach((b) => { b.onclick = () => o.onOpen(b.dataset.fopen); });
    const check = (i) => { const ten = tenDigits(f.nums[i].n), line = q(`[data-line="${i}"]`);
      if (!isMobile(f.nums[i].n) || own.has(ten)) { if (line) line.innerHTML = ''; return; }
      if (chk[ten] && chk[ten] !== 'wait') { if (line) { line.innerHTML = lineHtml(i); bindOpen(); } return; }
      chk[ten] = 'wait'; if (line) line.innerHTML = lineHtml(i);
      clearTimeout(timer);
      timer = setTimeout(async () => { try { chk[ten] = await rpc('ruh_contacts_number', { p: { phone: ten, real: !!o.real, skip: f.id || '' } }); } catch { delete chk[ten]; }
        f.nums.forEach((x, j) => { if (tenDigits(x.n) === ten) { const l = q(`[data-line="${j}"]`); if (l) { l.innerHTML = lineHtml(j); bindOpen(); } } }); }, 350); };
    all('[data-n]').forEach((inp) => { inp.oninput = () => { const i = +inp.dataset.n; f.nums[i].n = inp.value; check(i); }; });
    all('[data-w]').forEach((c) => { c.onchange = () => { f.nums[+c.dataset.w].wa = c.checked; }; });
    all('[data-o]').forEach((c) => { c.onchange = () => { f.nums[+c.dataset.o].own = c.checked; }; });
    all('[data-f]').forEach((inp) => { inp.oninput = inp.onchange = () => { f[inp.dataset.f] = inp.value;
      if (todo && inp.dataset.f === 'firm') { q('[data-like]').innerHTML = likeHtml(); bindOpen(); }
      if (todo && inp.dataset.f === 'agent') { f.agp = ''; q('#ctf-agp').innerHTML = agpOpts(); q('[data-agpbox]').hidden = !f.agent; } }; });
    q('[data-addn]').onclick = () => { f.nums.push({ n: '', wa: false }); draw(); const n = q(`#ctn${f.nums.length - 1}`); if (n) n.focus(); };
    bindOpen();
    const send = async (btn, sureIt) => {
      const t = todo ? tidyTodo(f, todo.k) : person ? tidyPerson(f, o.firm) : tidyGeneral(f), err = q('[data-err]'); err.textContent = '';
      if (!t.ok) { err.textContent = L(t.msg) + (t.bad ? ': ' + t.bad : ''); return; }
      let r; try { r = await save(todo ? 'ruh_contacts_todo_save' : person ? 'ruh_contacts_person_save' : 'ruh_contacts_general_save', { p: { ...t.p, ...(sureIt ? { sure: true } : {}) } }, btn); } catch { r = { ok: false, msg: L('fail') }; }
      if (r && r.ok) { toast(r.msg || L('saveB')); o.onDone(r.id); return; }
      if (r && r.code === 'firm_exists') r.msg = r.msg || L('likeT');
      if (r && (r.code === 'saved_elsewhere' || r.code === 'firm_exists')) {   // not saved: show where the number sits, and one button to save all the same
        q('[data-dup]').innerHTML = `<div class="ct-chk" data-dupcard><span class="no">${esc(r.msg || L('chkYes'))}</span>${foundHtml(r.found || [])}
          <button type="button" class="ct-anyway" data-anyway>${esc(L('anyway'))}</button></div>`;
        bindOpen(); q('[data-anyway]').onclick = (e) => send(e.currentTarget, true); return; }
      err.textContent = (r && r.msg) || L('fail');
    };
    q('[data-gform]').onsubmit = (e) => { e.preventDefault(); send(q('[data-gsave]'), false); };
  };
  draw();
  const first = box.querySelector('#ctn0'); if (first && !f.id) first.focus();
}
