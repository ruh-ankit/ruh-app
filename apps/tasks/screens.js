// Task & Calendar (rulebook "Rulebook – Task & Calendar"; server build 30 Nov 2026 night, parallel run = TEST).
// My day · Tasks · Calendar (meetings, holidays) · Leave. One read (ruh_tasks_home), saves through save().
// Levels come from Master Links (App Levels → Tasks). Viewers only look. No Google invite / morning mail until switch day.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml, card, grid, rows, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtName, fmtMonth, fmtDay, plural } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Tasks', day: 'My day', tasks: 'Tasks', cal: 'Calendar', leave: 'Leave', today: 'Today', late: 'Late', meet: 'Meetings',
    off: 'On leave', help: 'Help asked', newT: 'New task', what: 'Task', who: 'Person', due: 'Due', urgent: 'Urgent', normal: 'Normal',
    check: 'Checklist', add: 'Add', save: 'Save', todo: 'To Do', working: 'Working', done: 'Done', start: 'Start', finish: 'Done', note: 'Note',
    send: 'Send', needHelp: 'Need help from', fix: 'Correction', priv: 'Private', mine: 'Mine', team: 'My team', none: 'Nothing here',
    back: 'Back', days: 'days', newM: 'New meeting', date: 'Date', from: 'From', to: 'To', place: 'Place', guests: 'Guests', cancel: 'Cancel',
    holidays: 'Holidays', name: 'Name', ask: 'Ask leave', part: 'Part', full: 'Full day', half1: 'First half', half2: 'Second half', reason: 'Reason',
    approve: 'Approve', reject: 'Reject', withdraw: 'Withdraw', waiting: 'Waiting', approved: 'Approved', rejected: 'Rejected', edit: 'Change',
    repeat: 'Repeat', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', legal: 'Legal day', stop: 'Stop', timeline: 'Timeline', test: 'TEST',
    h1: 'Tap a task to open it. Tick the checklist; the first tick starts it.', h2: 'Leave counts working days only.',
    dueToday: 'Due today', teamLate: 'Late in my team', leaveWait: 'Leave waiting', wellDone: 'Nothing for today. Well done!',
    tasksN: 'tasks', task1: 'task', meetN: 'meetings', meet1: 'meeting', lateN: 'late', allDone: 'All done. Mark done?', closeHelp: 'Close help', asked: 'asked to help',
    whatNeed: 'What do you need?', askCancel: 'Ask to cancel', cancelAsked: 'Cancel asked', summary: 'Morning summary', notSent: 'Not sent in TEST',
    soon: 'Coming up', wday: 'Day', dom: 'Day of month', prev: 'Back', next: 'Next', wk: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
  hi: { title: 'काम', day: 'मेरा दिन', tasks: 'काम', cal: 'कैलेंडर', leave: 'छुट्टी', today: 'आज', late: 'देर', meet: 'मीटिंग',
    off: 'छुट्टी पर', help: 'मदद माँगी', newT: 'नया काम', what: 'काम', who: 'व्यक्ति', due: 'तारीख', urgent: 'ज़रूरी', normal: 'सामान्य',
    check: 'चेकलिस्ट', add: 'जोड़ें', save: 'सेव', todo: 'करना है', working: 'चल रहा', done: 'पूरा', start: 'शुरू', finish: 'पूरा', note: 'नोट',
    send: 'भेजें', needHelp: 'मदद चाहिए', fix: 'सुधार', priv: 'निजी', mine: 'मेरे', team: 'मेरी टीम', none: 'कुछ नहीं',
    back: 'वापस', days: 'दिन', newM: 'नई मीटिंग', date: 'तारीख', from: 'से', to: 'तक', place: 'जगह', guests: 'लोग', cancel: 'रद्द',
    holidays: 'छुट्टियाँ', name: 'नाम', ask: 'छुट्टी माँगें', part: 'हिस्सा', full: 'पूरा दिन', half1: 'पहला आधा', half2: 'दूसरा आधा', reason: 'कारण',
    approve: 'मंज़ूर', reject: 'मना', withdraw: 'वापस लें', waiting: 'रुका', approved: 'मंज़ूर', rejected: 'मना', edit: 'बदलें',
    repeat: 'दोहराएँ', daily: 'रोज़', weekly: 'हर हफ़्ते', monthly: 'हर महीने', legal: 'आख़िरी तारीख', stop: 'बंद', timeline: 'इतिहास', test: 'TEST',
    h1: 'काम खोलने के लिए छुएँ। चेकलिस्ट पर टिक करें।', h2: 'छुट्टी में केवल कामकाजी दिन गिने जाते हैं।',
    dueToday: 'आज करना है', teamLate: 'मेरी टीम में देर', leaveWait: 'छुट्टी रुकी', wellDone: 'आज के लिए कुछ नहीं। बहुत अच्छे!',
    tasksN: 'काम', task1: 'काम', meetN: 'मीटिंग', meet1: 'मीटिंग', lateN: 'देर', allDone: 'सब हो गया। पूरा करें?', closeHelp: 'मदद बंद करें', asked: 'से मदद माँगी',
    whatNeed: 'आपको क्या चाहिए?', askCancel: 'रद्द करने को कहें', cancelAsked: 'रद्द माँगा', summary: 'सुबह का सारांश', notSent: 'TEST में नहीं भेजा',
    soon: 'आगे', wday: 'दिन', dom: 'महीने की तारीख', prev: 'पीछे', next: 'आगे', wk: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'] },
  bn: { title: 'কাজ', day: 'আমার দিন', tasks: 'কাজ', cal: 'ক্যালেন্ডার', leave: 'ছুটি', today: 'আজ', late: 'দেরি', meet: 'মিটিং',
    off: 'ছুটিতে', help: 'সাহায্য চাওয়া', newT: 'নতুন কাজ', what: 'কাজ', who: 'ব্যক্তি', due: 'তারিখ', urgent: 'জরুরি', normal: 'সাধারণ',
    check: 'চেকলিস্ট', add: 'যোগ', save: 'সেভ', todo: 'করতে হবে', working: 'চলছে', done: 'শেষ', start: 'শুরু', finish: 'শেষ', note: 'নোট',
    send: 'পাঠান', needHelp: 'সাহায্য চাই', fix: 'সংশোধন', priv: 'ব্যক্তিগত', mine: 'আমার', team: 'আমার টিম', none: 'কিছু নেই',
    back: 'ফিরে যান', days: 'দিন', newM: 'নতুন মিটিং', date: 'তারিখ', from: 'থেকে', to: 'পর্যন্ত', place: 'জায়গা', guests: 'লোক', cancel: 'বাতিল',
    holidays: 'ছুটির দিন', name: 'নাম', ask: 'ছুটি চান', part: 'অংশ', full: 'পুরো দিন', half1: 'প্রথম অর্ধেক', half2: 'দ্বিতীয় অর্ধেক', reason: 'কারণ',
    approve: 'মঞ্জুর', reject: 'না', withdraw: 'ফিরিয়ে নিন', waiting: 'অপেক্ষা', approved: 'মঞ্জুর', rejected: 'না', edit: 'বদলান',
    repeat: 'আবার', daily: 'রোজ', weekly: 'প্রতি সপ্তাহ', monthly: 'প্রতি মাস', legal: 'শেষ তারিখ', stop: 'বন্ধ', timeline: 'ইতিহাস', test: 'TEST',
    h1: 'কাজ খুলতে ছুঁয়ে দিন। চেকলিস্টে টিক দিন।', h2: 'ছুটিতে শুধু কাজের দিন গোনা হয়।',
    dueToday: 'আজ করতে হবে', teamLate: 'আমার দলে দেরি', leaveWait: 'ছুটি অপেক্ষায়', wellDone: 'আজকের জন্য কিছু নেই। খুব ভালো!',
    tasksN: 'কাজ', task1: 'কাজ', meetN: 'মিটিং', meet1: 'মিটিং', lateN: 'দেরি', allDone: 'সব হয়ে গেছে। শেষ করবেন?', closeHelp: 'সাহায্য বন্ধ', asked: 'কাছে সাহায্য চাওয়া',
    whatNeed: 'আপনার কী দরকার?', askCancel: 'বাতিল করতে বলুন', cancelAsked: 'বাতিল চাওয়া', summary: 'সকালের সারাংশ', notSent: 'TEST-এ পাঠানো হয়নি',
    soon: 'আসছে', wday: 'দিন', dom: 'মাসের তারিখ', prev: 'আগে', next: 'পরে', wk: ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি'] },
};
const L = pick(W);
const ST = { 'To Do': 'todo', Open: 'todo', Working: 'working', Done: 'done' };
const stName = (s) => L(ST[s] || 'todo');
const lvName = { Waiting: 'waiting', Approved: 'approved', Rejected: 'rejected' };

export function openTasks(root, goHome, me) {
  const S = { d: LS.json('ruh.tasks'), tab: 'day', open: '', form: '', who: 'mine', chk: [] };
  const D = () => S.d || { me: {}, tasks: [], events: [], leave: [], holidays: [], people: [], repeats: [] };
  const person = (u) => { const p = D().people.find((x) => String(x.u).toLowerCase() === String(u || '').toLowerCase()); return p ? p.n : fmtName(u || ''); };
  const isMine = (t) => String(t.to || '').toLowerCase() === String(D().me.username || '').toLowerCase();
  const viewer = () => D().me.level === 'Viewer';
  const ppl = (sel = '') => D().people.map((p) => `<option value="${esc(p.u)}"${String(p.u).toLowerCase() === String(sel).toLowerCase() ? ' selected' : ''}>${esc(p.n)}</option>`).join('');

  const taskRow = (t) => listCard({ attr: ` data-open="${esc(t.id)}"`,
    title: `<button class="lc-t" data-open="${esc(t.id)}">${esc(t.title)}</button>`,
    status: (t.test ? statusChip(L('test'), 'amber') : '') + (t.pri === 'Urgent' ? statusChip(L('urgent'), 'red') : '') + statusChip(stName(t.status), t.status === 'Done' ? 'green' : ''),
    sub: dots(esc(person(t.to)), t.due ? esc(fmtDate(t.due)) : '', t.late ? `<span class="bad">${esc(L('late'))} ${fmtNum(t.late)} ${esc(L('days'))}</span>` : '',
      t.check.length ? `${t.check.filter((c) => c.d).length}/${t.check.length}` : '', t.private ? esc(L('priv')) : '', t.app && t.app !== 'Tasks' ? esc(t.app) : '') });

  const helpOf = (t) => (t.help || []).filter((h) => String(h.to).toLowerCase() === String(D().me.username || '').toLowerCase());
  // late work goes up: day 2 the Head, day 3 GM / Owner
  const upLate = () => { const d = D(); return d.me.top ? d.tasks.filter((t) => t.late >= 3 && !isMine(t))
    : (d.me.heads || []).length ? d.tasks.filter((t) => t.late >= 2 && !isMine(t) && (d.me.heads || []).includes(t.dept)) : []; };
  const dayHtml = () => {
    const d = D(), today = d.today;
    const mine = d.tasks.filter((t) => isMine(t) && t.status !== 'Done');
    const dueToday = mine.filter((t) => t.due === today), late = mine.filter((t) => t.late);
    const meets = d.events.filter((e) => e.date === today && e.status !== 'Cancelled');
    const off = d.leave.filter((l) => l.status === 'Approved' && l.from <= today && l.to >= today);
    const help = d.tasks.filter((t) => helpOf(t).length && t.status !== 'Done');
    const wait = d.leave.filter((l) => l.can_decide), up = upLate();
    // the 9:00 morning summary line ("Today: 4 tasks · 1 meeting · 2 late")
    const line = dots(plural(dueToday.length, L('task1'), L('tasksN')), plural(meets.length, L('meet1'), L('meetN')), late.length ? `${fmtNum(late.length)} ${L('lateN')}` : '');
    const cards = [
      card('today', 'clock', L('today'), rows([{ n: help.length, label: L('help'), go: 'help', tone: help.length ? 'amber' : '' },
        { n: late.length, label: L('late'), go: 'late', tone: late.length ? 'red' : '' }, { n: dueToday.length, label: L('dueToday'), go: 'today' },
        up.length ? { n: up.length, label: L('teamLate'), go: 'teamlate', tone: 'red' } : null,
        wait.length ? { n: wait.length, label: L('leaveWait'), go: 'leavewait', tone: 'amber' } : null].filter(Boolean))),
      card('meet', 'users', L('meet'), meets.length ? meets.map((e) => `<div class="ag-todo">${esc(dots(e.start || '', e.title, e.place || ''))}</div>`).join('') : `<p class="muted">${esc(L('none'))}</p>`),
      card('off', 'user', L('off'), off.length ? off.map((l) => `<div class="ag-todo">${esc(dots(person(l.u), fmtDate(l.to)))}</div>`).join('') : `<p class="muted">${esc(L('none'))}</p>`),
    ];
    const list = [...help, ...late.filter((t) => !help.includes(t)), ...dueToday.filter((t) => !t.late && !help.includes(t))];
    return `<div class="muted">${esc(fmtDate(today))} · ${esc(line)}</div>${viewer() ? '' : `<button class="btn-main big" data-new>${esc(L('newT'))}</button>`}${grid(cards)}
      ${list.map(taskRow).join('') || `<div class="card muted">${esc(L('wellDone'))}</div>`}${up.length ? `<h3>${esc(L('teamLate'))}</h3>${up.map(taskRow).join('')}` : ''}
      ${D().me.sa ? `<details class="card" data-sum data-k="sum"><summary><b>${esc(L('summary'))}</b> ${statusChip(L('notSent'), 'amber')}</summary>
        ${S.sum ? S.sum.map((x) => `<div class="ag-todo">${esc(dots(x.n || person(x.u), x.today ? plural(x.today, L('task1'), L('tasksN')) : '', x.meet ? plural(x.meet, L('meet1'), L('meetN')) : '',
          x.late ? `${fmtNum(x.late)} ${L('lateN')}` : '', x.help ? `${fmtNum(x.help)} ${L('help')}` : '', x.team_late ? `${fmtNum(x.team_late)} ${L('teamLate')}` : ''))}</div>`).join('')
          || `<p class="muted">${esc(L('none'))}</p>` : '<p class="muted">…</p>'}</details>` : ''}`;
  };
  const tasksHtml = () => {
    const d = D(), w = S.who;
    const list = d.tasks.filter((t) => w === 'mine' ? isMine(t) : w === 'team' ? !isMine(t) : w === 'today' ? t.due === d.today && t.status !== 'Done'
      : w === 'late' ? !!t.late : w === 'done' ? t.status === 'Done' : true);
    const groups = w === 'done' ? ['Done'] : w === 'today' || w === 'late' ? ['To Do', 'Working'] : ['To Do', 'Working', 'Done'];
    return `${viewer() ? '' : `<button class="btn-main big" data-new>${esc(L('newT'))}</button>`}
      <div class="rp-row">${['mine', 'team', 'today', 'late', 'done'].map((k) => `<button class="chip${w === k ? ' on' : ''}" data-who="${k}">${esc(L(k))}</button>`).join('')}</div>
      ${groups.map((s) => { const l = list.filter((t) => (ST[t.status] || 'todo') === ST[s]); return l.length ? `<h3>${esc(stName(s))} · ${fmtNum(l.length)}</h3>${l.map(taskRow).join('')}` : ''; }).join('')
        || `<div class="card muted">${esc(L('none'))}</div>`}
      ${d.repeats.length ? `<details class="card" data-k="reps"><summary><b>${esc(L('repeat'))} · ${fmtNum(d.repeats.length)}</b></summary>${d.repeats.map((r) =>
        `<div class="ag-todo">${esc(dots(r.title, person(r.to), L((r.every || '').toLowerCase()) || r.every, r.legal ? L('legal') + ' ' + r.legal : ''))}
          ${d.me.top || d.me.sa ? `<button data-rstop="${esc(r.id)}">${esc(L('stop'))}</button>` : ''}</div>`).join('')}</details>` : ''}
      ${howTo(esc(L('h1')))}`;
  };
  const taskForm = (t) => {
    const x = t || { title: '', to: D().me.username, due: D().today, pri: 'Normal', check: [], notes: '', private: false };
    S.chk = S.chk.length || !t ? S.chk : x.check.map((c) => c.t);
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(t ? L('edit') : L('newT'))}</h3>
      <label>${esc(L('what'))}<input id="tt" maxlength="200" value="${esc(x.title)}"></label>
      <div class="frow"><label>${esc(L('who'))}<select id="tw">${ppl(x.to)}</select></label><label>${esc(L('due'))}<input id="td" type="date" value="${esc(x.due || '')}"></label></div>
      <div class="rp-row">${['Normal', 'Urgent'].map((p) => `<button class="chip${x.pri === p ? ' on' : ''}" data-pri="${p}">${esc(L(p.toLowerCase()))}</button>`).join('')}
        ${D().me.owner ? `<label class="chip"><input type="checkbox" id="tp"${x.private ? ' checked' : ''}> ${esc(L('priv'))}</label>` : ''}</div>
      <label>${esc(L('check'))}</label>${S.chk.map((c, i) => `<div class="ag-todo">☐ ${esc(c)} <button data-cdel="${i}">✕</button></div>`).join('')}
      <div class="frow"><input id="tc" maxlength="120"><button data-cadd>${esc(L('add'))}</button></div>
      ${!t ? `<details data-k="rep"${S.every ? ' open' : ''}><summary>${esc(L('repeat'))}</summary><div class="rp-row">${['Daily', 'Weekly', 'Monthly'].map((e) => `<button class="chip${S.every === e ? ' on' : ''}" data-every="${e}">${esc(L(e.toLowerCase()))}</button>`).join('')}</div>
        ${S.every === 'Weekly' ? `<div class="rp-row">${L('wk').slice(0, 6).map((n, i) => `<button class="chip${String(S.wday || 1) === String(i + 1) ? ' on' : ''}" data-wday="${i + 1}">${esc(n)}</button>`).join('')}</div>` : ''}
        ${S.every === 'Monthly' ? `<div class="frow"><label>${esc(L('dom'))}<input id="tm" type="number" inputmode="numeric" min="1" max="28"></label>
          <label>${esc(L('legal'))}<input id="tl" type="number" inputmode="numeric" min="6" max="31"></label></div>` : ''}</details>` : ''}
      <button class="btn-main big" data-tsave>${esc(L('save'))}</button></section>`;
  };
  const taskOpen = () => {
    const t = D().tasks.find((x) => x.id === S.open); if (!t) { S.open = ''; return listFor(); }
    const can = !viewer() && t.status !== 'Done';
    const next = t.status === 'Working' ? 'Done' : 'Working';
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(t.title)} ${t.test ? statusChip(L('test'), 'amber') : ''}</h3>
      <div class="muted">${esc(dots(person(t.to), t.due ? fmtDate(t.due) : '', stName(t.status), t.pri === 'Urgent' ? L('urgent') : ''))}</div>
      ${t.notes ? `<p>${esc(t.notes)}</p>` : ''}
      ${(t.help || []).map((h) => `<div class="ag-todo">🙋 ${esc(dots(person(h.to) + ' ' + L('asked'), h.msg))}
        ${!viewer() && (String(h.by).toLowerCase() === String(D().me.username).toLowerCase() || D().me.sa) ? `<button data-hclose="${esc(h.id)}">${esc(L('closeHelp'))}</button>` : ''}</div>`).join('')}
      ${t.check.map((c, i) => `<button class="ag-todo" data-tick="${i}" ${can ? '' : 'disabled'}>${c.d ? '☑' : '☐'} ${esc(c.t)}</button>`).join('')}
      ${can ? `<div class="rp-row"><button class="btn-main big" data-move="${next}">${esc(next === 'Done' ? L('finish') : L('start'))}</button>
        ${menu('tm', [t.can_edit ? { label: L('edit'), attr: 'data-edit' } : null, t.status !== 'To Do' ? { label: L('todo'), attr: 'data-move="To Do"' } : null])}</div>` : ''}
      ${D().me.sa && t.status === 'Done' ? `<button data-move="Working">${esc(L('working'))}</button>` : ''}</section>
      ${viewer() ? '' : `<section class="card"><h3>${esc(L('note'))}</h3><textarea id="tn" maxlength="500" rows="2"></textarea>
        ${(t.help || []).length || t.status === 'Done' ? '' : `<details data-k="help"><summary>🙋 ${esc(L('needHelp'))}</summary><select id="th"><option value="">—</option>${ppl()}</select>
          <input id="thm" maxlength="300" placeholder="${esc(L('whatNeed'))}"><button data-help>${esc(L('send'))}</button></details>`}
        <div class="rp-row"><button class="btn-main" data-note>${esc(L('send'))}</button>${!t.can_edit ? `<button data-fix>${esc(L('fix'))}</button>` : ''}</div></section>`}
      <section class="card"><h3>${esc(L('timeline'))}</h3>${(t.log || []).map((u) => `<div class="ag-todo">${esc(dots(fmtDate(String(u.at).slice(0, 10)), person(u.by), u.type === 'Note' ? '' : u.type, u.msg))}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`;
  };
  // Calendar: month view (meetings, holidays, approved leave); tap a day to see it
  const dayItems = (k) => { const d = D(), out = [];
    d.holidays.filter((h) => h.date === k).forEach((h) => out.push({ hol: true, title: h.name, id: h.id }));
    d.events.filter((e) => e.date === k).forEach((e) => out.push(e));
    d.leave.filter((l) => l.status === 'Approved' && l.from <= k && l.to >= k).forEach((l) => out.push({ off: true, title: person(l.u) + ' · ' + L('off') }));
    return out; };
  const calHtml = () => {
    const d = D(), ym = S.mon || d.today.slice(0, 7), sel = S.day || d.today;
    const [y, m] = ym.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const pad = (first.getUTCDay() + 6) % 7, cells = [];
    for (let i = 0; i < pad; i++) cells.push('<span></span>');
    for (let i = 1; i <= days; i++) {
      const k = `${ym}-${String(i).padStart(2, '0')}`, it = dayItems(k), live = it.filter((e) => e.status !== 'Cancelled');
      cells.push(`<button class="chip${k === sel ? ' on' : ''}" data-day="${k}" style="min-height:44px;padding:2px;border-radius:8px;${k === d.today && k !== sel ? 'outline:2px solid var(--maroon)' : ''}">${i}${live.length ? `<br>${live.some((e) => e.hol) ? '🎉' : live.some((e) => e.off) && !live.some((e) => !e.off) ? '🌴' : '•'}` : ''}</button>`);
    }
    const it = dayItems(sel);
    // next meetings and holidays after the picked day (up to 6)
    const soon = [...d.events.filter((e) => e.date > sel && e.status !== 'Cancelled'), ...d.holidays.filter((h) => h.date > sel).map((h) => ({ date: h.date, title: h.name, hol: true }))]
      .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 6);
    return `${viewer() ? '' : `<button class="btn-main big" data-newm>${esc(L('newM'))}</button>`}
      <section class="card"><div class="rp-row"><button data-mon="-1">← ${esc(L('prev'))}</button><b>${esc(fmtMonth(ym))} ${y}</b><button data-mon="1">${esc(L('next'))} →</button></div>
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center">${L('wk').map((n) => `<small class="muted">${esc(n)}</small>`).join('')}${cells.join('')}</div></section>
      <section class="card"><h3>${esc(fmtDate(sel))}</h3>${it.map((e) => `<div class="ag-todo">${e.hol ? '🎉 ' : e.off ? '🌴 ' : ''}${esc(dots(e.start || '', e.title, e.place || '', e.people || ''))}
        ${e.status === 'Cancelled' ? statusChip(L('cancel'), 'red') : ''}${e.test ? statusChip(L('test'), 'amber') : ''}
        ${d.me.sa && e.id && !e.hol && e.status !== 'Cancelled' ? `<button data-mcancel="${esc(e.id)}">${esc(L('cancel'))}</button>` : ''}
        ${d.me.sa && e.hol ? `<button data-hoff="${esc(e.id)}">✕</button>` : ''}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
      ${soon.length ? `<section class="card"><h3>${esc(L('soon'))}</h3>${soon.map((e) => `<button class="ag-todo" data-day="${esc(e.date)}" style="display:block;width:100%;text-align:left">${e.hol ? '🎉 ' : ''}${esc(dots(fmtDay(e.date), e.start || '', e.title, e.place || ''))}</button>`).join('')}</section>` : ''}
      ${d.me.sa ? `<details class="card" data-k="hol"><summary><b>${esc(L('holidays'))}</b></summary><div class="frow"><input id="hd" type="date" value="${esc(sel)}"><input id="hn" maxlength="100" placeholder="${esc(L('name'))}"><button data-hadd>${esc(L('add'))}</button></div></details>` : ''}`;
  };
  const meetForm = () => `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('newM'))}</h3>
    <label>${esc(L('name'))}<input id="mt" maxlength="200"></label>
    <div class="frow"><label>${esc(L('date'))}<input id="md" type="date" value="${esc(S.day || D().today)}"></label><label>${esc(L('from'))}<input id="ms" type="time"></label><label>${esc(L('to'))}<input id="me" type="time"></label></div>
    <label>${esc(L('place'))}<input id="mp" maxlength="120"></label>
    <label>${esc(L('guests'))}<select id="mg" multiple size="5">${ppl()}</select></label>
    <button class="btn-main big" data-msave>${esc(L('save'))}</button></section>`;
  const leaveHtml = () => {
    const d = D();
    const row = (l) => listCard({ title: `<b>${esc(person(l.u))}</b>`, status: (l.test ? statusChip(L('test'), 'amber') : '') + (l.cancel_ask && l.status === 'Approved' ? statusChip(L('cancelAsked'), 'amber') : '') + statusChip(L(lvName[l.status] || '') || l.status, l.status === 'Approved' ? 'green' : l.status === 'Rejected' ? 'red' : ''),
      sub: dots(`${esc(fmtDate(l.from))} → ${esc(fmtDate(l.to))}`, `${fmtNum(l.days)} ${esc(L('days'))}`, esc(l.reason || '')),
      main: l.can_decide ? `<button class="btn-main" data-lok="${esc(l.id)}">${esc(L('approve'))}</button>` : l.mine && l.status === 'Waiting' ? `<button data-lwd="${esc(l.id)}">${esc(L('withdraw'))}</button>`
        : l.mine && l.status === 'Approved' && l.to >= d.today && !l.cancel_ask && !d.me.sa ? `<button data-lask2="${esc(l.id)}">${esc(L('askCancel'))}</button>` : '',
      menu: menu('l' + l.id, [l.can_decide ? { label: L('reject'), attr: `data-lno="${esc(l.id)}"`, bad: true } : null, d.me.sa && l.status === 'Approved' ? { label: L('cancel'), attr: `data-lcan="${esc(l.id)}"`, bad: true } : null]) });
    return `${viewer() ? '' : `<section class="card"><h3>${esc(L('ask'))}</h3>
      <div class="frow"><label>${esc(L('from'))}<input id="lf" type="date" value="${esc(d.today)}"></label><label>${esc(L('to'))}<input id="lt" type="date" value="${esc(d.today)}"></label></div>
      <div class="rp-row">${[['Full', 'full'], ['First half', 'half1'], ['Second half', 'half2']].map(([v, k]) => `<button class="chip${(S.part || 'Full') === v ? ' on' : ''}" data-part="${v}">${esc(L(k))}</button>`).join('')}</div>
      <label>${esc(L('reason'))}<input id="lr" maxlength="300"></label><button class="btn-main big" data-lask>${esc(L('send'))}</button>${howTo(esc(L('h2')))}</section>`}
      ${d.leave.map(row).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`;
  };
  const listFor = () => S.form === 'task' ? taskForm(null) : S.form === 'edit' ? taskForm(D().tasks.find((x) => x.id === S.open)) : S.form === 'meet' ? meetForm()
    : S.open ? taskOpen() : S.tab === 'tasks' ? tasksHtml() : S.tab === 'cal' ? calHtml() : S.tab === 'leave' ? leaveHtml() : dayHtml();

  const draw = () => {
    const d = D(); const late = d.tasks.filter((t) => isMine(t) && t.late).length;
    const wait = d.leave.filter((l) => l.can_decide).length;
    const opened = [...root.querySelectorAll('details[data-k][open]')].map((x) => x.dataset.k);   // a refresh keeps open panels open
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'tkh' }) +
      navHtml([{ key: 'day', name: L('day'), ic: 'home', n: late }, { key: 'tasks', name: L('tasks'), ic: 'check' }, { key: 'cal', name: L('cal'), ic: 'clock' },
        { key: 'leave', name: L('leave'), ic: 'user', n: wait }], S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${S.d ? listFor() : '<div class="card muted">…</div>'}</main>`;
    opened.forEach((k) => { const x = root.querySelector(`details[data-k="${k}"]`); if (x) x.open = true; });
    setTitle('Tasks', S.open ? 'Task' : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r) => { if (r && r.ok) { toast(r.msg || L('save')); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#tkh', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.open = ''; S.form = ''; draw(); });
    on('[data-back]', () => { if (S.form === 'edit') S.form = ''; else { S.form = ''; S.open = ''; } S.chk = []; draw(); });
    on('[data-open]', (b) => { S.open = b.dataset.open; draw(); });
    on('[data-who]', (b) => { S.who = b.dataset.who; draw(); });
    on('[data-new]', () => { S.form = 'task'; S.chk = []; S.pri = 'Normal'; S.every = ''; draw(); });
    on('[data-edit]', () => { S.form = 'edit'; S.chk = []; draw(); });
    on('[data-pri]', (b) => { S.pri = b.dataset.pri; root.querySelectorAll('[data-pri]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-every]', (b) => { keep(); S.every = S.every === b.dataset.every ? '' : b.dataset.every; draw(); });
    on('[data-wday]', (b) => { S.wday = +b.dataset.wday; root.querySelectorAll('[data-wday]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-cadd]', () => { const v = val('tc').trim(); if (v) { S.chk.push(v); keep(); draw(); } });
    on('[data-cdel]', (b) => { S.chk.splice(+b.dataset.cdel, 1); keep(); draw(); });
    const keep = () => { S.keep = { tt: val('tt'), tw: val('tw'), td: val('td') }; };
    if (S.keep) { for (const k of Object.keys(S.keep)) { const el = root.querySelector('#' + k); if (el && S.keep[k]) el.value = S.keep[k]; } S.keep = null; }
    on('[data-tsave]', async (b) => {
      const p = { title: val('tt'), to: val('tw'), due: val('td'), pri: S.pri || 'Normal', check: S.chk.map((t) => ({ t, d: false })),
        private: !!(root.querySelector('#tp') || {}).checked };
      if (S.form === 'edit') { const t = D().tasks.find((x) => x.id === S.open); p.id = t.id; p.check = S.chk.map((x) => ({ t: x, d: !!(t.check.find((c) => c.t === x) || {}).d })); p.notes = t.notes; }
      const day = S.every === 'Weekly' ? String(S.wday || 1) : S.every === 'Monthly' ? val('tm') : '';
      const r = S.every && S.form === 'task' ? await save('ruh_repeat_save', { p: { ...p, every: S.every, day, legal: val('tl') } }, b) : await save('ruh_task_save', { p }, b);
      if (await after(r)) { S.form = ''; S.chk = []; if (r.id && !S.every) S.open = r.id; draw(); }
    });
    on('[data-move]', async (b) => { if (b.dataset.move === 'Done' && !(await sure())) return; await after(await save('ruh_task_move', { p: { id: S.open, status: b.dataset.move } }, b)); draw(); });
    on('[data-tick]', async (b) => {
      const t = D().tasks.find((x) => x.id === S.open), i = +b.dataset.tick;
      const last = t && !t.check[i].d && t.check.every((c, j) => j === i || c.d);   // this tick finishes the checklist
      if (await after(await save('ruh_task_tick', { p: { id: S.open, i } }, b)) && last && await sure(L('allDone'))) await after(await save('ruh_task_move', { p: { id: S.open, status: 'Done' } }));
      draw(); });
    on('[data-note]', async (b) => { await after(await save('ruh_task_note', { p: { id: S.open, msg: val('tn') } }, b)); draw(); });
    on('[data-help]', async (b) => { if (!val('th')) return toast(L('who'), true); if (!val('thm').trim()) return toast(L('whatNeed'), true);
      await after(await save('ruh_task_note', { p: { id: S.open, msg: val('thm'), help: val('th') } }, b)); draw(); });
    on('[data-hclose]', async (b) => { if (await sure()) { await after(await save('ruh_task_note', { p: { id: S.open, do: 'closehelp', help_id: b.dataset.hclose } }, b)); draw(); } });
    on('[data-fix]', async (b) => { await after(await save('ruh_task_note', { p: { id: S.open, msg: val('tn'), kind: 'Fix' } }, b)); draw(); });
    on('[data-rstop]', async (b) => { if (await sure()) { await after(await save('ruh_repeat_save', { p: { do: 'stop', id: b.dataset.rstop } }, b)); draw(); } });
    on('[data-newm]', () => { S.form = 'meet'; draw(); });
    on('[data-day]', (b) => { S.day = b.dataset.day; S.mon = S.day.slice(0, 7); draw(); });
    on('[data-mon]', (b) => { const [y, m] = (S.mon || D().today.slice(0, 7)).split('-').map(Number), n = new Date(Date.UTC(y, m - 1 + +b.dataset.mon, 1));
      S.mon = n.toISOString().slice(0, 7); S.day = S.mon === D().today.slice(0, 7) ? D().today : S.mon + '-01'; draw(); });
    on('[data-msave]', async (b) => {
      const g = Array.from((root.querySelector('#mg') || { selectedOptions: [] }).selectedOptions).map((o) => o.value);
      if (await after(await save('ruh_meeting_save', { p: { title: val('mt'), date: val('md'), start: val('ms'), end: val('me'), place: val('mp'), people: g } }, b))) { S.form = ''; S.tab = 'cal'; draw(); }
    });
    on('[data-mcancel]', async (b) => { if (await sure()) { await after(await save('ruh_meeting_save', { p: { do: 'cancel', id: b.dataset.mcancel } }, b)); draw(); } });
    on('[data-hadd]', async (b) => { await after(await save('ruh_holiday_save', { p: { date: val('hd'), name: val('hn') } }, b)); draw(); });
    on('[data-hoff]', async (b) => { if (await sure()) { await after(await save('ruh_holiday_save', { p: { do: 'off', id: b.dataset.hoff } }, b)); draw(); } });
    on('[data-part]', (b) => { S.part = b.dataset.part; root.querySelectorAll('[data-part]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-lask]', async (b) => { await after(await save('ruh_leave_save', { p: { do: 'ask', from: val('lf'), to: val('lt'), part: S.part || 'Full', reason: val('lr') } }, b)); draw(); });
    const lv = (k, d) => on(`[data-${k}]`, async (b) => { if (d !== 'approve' && !(await sure())) return; await after(await save('ruh_leave_save', { p: { do: d, id: b.dataset[k] } }, b)); draw(); });
    lv('lok', 'approve'); lv('lno', 'reject'); lv('lwd', 'withdraw'); lv('lcan', 'cancel'); lv('lask2', 'askcancel');
    wireDash(root, (go) => { if (go === 'help') return; if (go === 'leavewait') S.tab = 'leave'; else { S.tab = 'tasks'; S.who = go === 'teamlate' ? 'team' : go === 'today' || go === 'late' ? go : 'mine'; } draw(); });
    const sum = root.querySelector('[data-sum]');
    if (sum) sum.ontoggle = async () => { if (!sum.open || S.sum) return;
      try { S.sum = await rpc('ruh_task_summary', { p_real: viewReal() }); } catch (e) { S.sum = []; toast(String(e.message || e), true); } draw(); };
  };
  const load = async () => {
    try { S.d = await rpc('ruh_tasks_home', { p_real: viewReal() }); LS.put('ruh.tasks', S.d); } catch (e) { if (!S.d) toast(String(e.message || e), true); }
    if (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) draw();
  };
  draw(); load();
  // smart refresh: every 20 s while this screen is open and nobody is typing
  const timer = setInterval(() => { if (!root.querySelector('#tkh')) return clearInterval(timer); if (!S.form) load(); }, 20000);
}
