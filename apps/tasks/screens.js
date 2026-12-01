// Task & Calendar (rulebook "Rulebook – Task & Calendar"; server build 30 Nov 2026 night, parallel run = TEST).
// My day · Tasks · Calendar (meetings, holidays) · Leave. One read (ruh_tasks_home), saves through save().
// Levels come from Master Links (App Levels → Tasks). Viewers only look. No Google invite / morning mail until switch day.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu, stats } from '../../shared/clean.js';
import { navHtml, icon } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtName, fmtMonth, fmtDay, fmtTime, plural } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';
import { score } from '../../shared/find.js';

const W = {
  en: { title: 'Tasks', day: 'My day', tasks: 'Tasks', cal: 'Calendar', leave: 'Leave', today: 'Today', late: 'Late', meet: 'Meetings',
    off: 'On leave', help: 'Help asked', newT: 'New task', what: 'Task', who: 'Person', due: 'Due', urgent: 'Urgent', normal: 'Normal',
    check: 'Checklist', add: 'Add', save: 'Save', todo: 'To Do', working: 'Working', done: 'Done', start: 'Start', finish: 'Done', note: 'Note',
    send: 'Send', needHelp: 'Need help from', fix: 'Correction', priv: 'Private', mine: 'Mine', team: 'Team', all: 'All', none: 'Nothing here',
    back: 'Back', days: 'days', day1: 'day', newM: 'New meeting', date: 'Date', from: 'From', to: 'To', place: 'Place', guests: 'Guests', cancel: 'Cancel',
    holidays: 'Holidays', name: 'Name', ask: 'Ask leave', part: 'Part', full: 'Full day', half1: 'First half', half2: 'Second half', reason: 'Reason',
    approve: 'Approve', reject: 'Reject', withdraw: 'Withdraw', waiting: 'Waiting', approved: 'Approved', rejected: 'Rejected', edit: 'Change',
    repeat: 'Repeat', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', legal: 'Legal day', stop: 'Stop', timeline: 'Timeline', test: 'TEST',
    h1: 'Tap a task to open it. Tick the checklist; the first tick starts it.', h2: 'Leave counts working days only.',
    dueToday: 'Due today', teamLate: 'Team late', leaveWait: 'Leave waiting', wellDone: 'Nothing for today. Well done!',
    tasksN: 'tasks', task1: 'task', meetN: 'meetings', meet1: 'meeting', lateN: 'late', allDone: 'All done. Mark done?', closeHelp: 'Close help', asked: 'asked to help',
    whatNeed: 'What do you need?', askCancel: 'Ask to cancel', cancelAsked: 'Cancel asked', summary: 'Morning summary', notSent: 'Not sent in TEST',
    soon: 'Coming up', past: 'Past', reopen: 'Reopen', headTold: 'Head told', gmTold: 'GM told', invites: 'Invites (held)', settings: 'Settings',
    h3: 'Tap a number to see those tasks.', h4: 'Tap a day to see it. New meeting: name, day, time, guests.',
    h5: 'Write the task, pick the person and day. Add steps to the checklist.', h6: 'Pick what is wrong, give the right value, send. The Super Admin approves.',
    h7: 'Requests wait for the Super Admin. You can withdraw your own.', more: 'More', reqs: 'Requests', pending: 'Pending', activity: 'Activity', people: 'People', archive: 'Archive', restore: 'Restore',
    inGoogle: 'Change in the Google app', inPractice: 'Practice item: switch to Practice to change it', google: 'Google app', fTitle: 'Title', fNotes: 'Notes', fOther: 'Other', reasonW: 'Reason', search: 'Search',
    dept: 'Department', filter: 'Filter', clear: 'Clear', offP: 'Switched off', fixSent: 'Sent for approval', wday: 'Day', dom: 'Day of month', prev: 'Back', next: 'Next', wk: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
  hi: { title: 'काम', day: 'मेरा दिन', tasks: 'काम', cal: 'कैलेंडर', leave: 'छुट्टी', today: 'आज', late: 'देर', meet: 'मीटिंग',
    off: 'छुट्टी पर', help: 'मदद माँगी', newT: 'नया काम', what: 'काम', who: 'व्यक्ति', due: 'तारीख', urgent: 'ज़रूरी', normal: 'सामान्य',
    check: 'चेकलिस्ट', add: 'जोड़ें', save: 'सेव', todo: 'करना है', working: 'चल रहा', done: 'पूरा', start: 'शुरू', finish: 'पूरा', note: 'नोट',
    send: 'भेजें', needHelp: 'मदद चाहिए', fix: 'सुधार', priv: 'निजी', mine: 'मेरे', team: 'टीम', all: 'सभी', none: 'कुछ नहीं',
    back: 'वापस', days: 'दिन', day1: 'दिन', newM: 'नई मीटिंग', date: 'तारीख', from: 'से', to: 'तक', place: 'जगह', guests: 'लोग', cancel: 'रद्द',
    holidays: 'छुट्टियाँ', name: 'नाम', ask: 'छुट्टी माँगें', part: 'हिस्सा', full: 'पूरा दिन', half1: 'पहला आधा', half2: 'दूसरा आधा', reason: 'कारण',
    approve: 'मंज़ूर', reject: 'मना', withdraw: 'वापस लें', waiting: 'रुका', approved: 'मंज़ूर', rejected: 'मना', edit: 'बदलें',
    repeat: 'दोहराएँ', daily: 'रोज़', weekly: 'हर हफ़्ते', monthly: 'हर महीने', legal: 'आख़िरी तारीख', stop: 'बंद', timeline: 'इतिहास', test: 'TEST',
    h1: 'काम खोलने के लिए छुएँ। चेकलिस्ट पर टिक करें।', h2: 'छुट्टी में केवल कामकाजी दिन गिने जाते हैं।',
    dueToday: 'आज करना है', teamLate: 'टीम में देर', leaveWait: 'छुट्टी रुकी', wellDone: 'आज के लिए कुछ नहीं। बहुत अच्छे!',
    tasksN: 'काम', task1: 'काम', meetN: 'मीटिंग', meet1: 'मीटिंग', lateN: 'देर', allDone: 'सब हो गया। पूरा करें?', closeHelp: 'मदद बंद करें', asked: 'से मदद माँगी',
    whatNeed: 'आपको क्या चाहिए?', askCancel: 'रद्द करने को कहें', cancelAsked: 'रद्द माँगा', summary: 'सुबह का सारांश', notSent: 'TEST में नहीं भेजा',
    soon: 'आगे', past: 'पुराने', reopen: 'फिर खोलें', headTold: 'प्रमुख को बताया', gmTold: 'GM को बताया', invites: 'न्योते (रुके)', settings: 'सेटिंग',
    h3: 'वे काम देखने के लिए संख्या छुएँ।', h4: 'दिन देखने के लिए छुएँ। नई मीटिंग: नाम, दिन, समय, लोग।',
    h5: 'काम लिखें, व्यक्ति और दिन चुनें। चेकलिस्ट में कदम जोड़ें।', h6: 'क्या गलत है चुनें, सही जानकारी दें, भेजें। सुपर एडमिन मंज़ूर करेंगे।',
    h7: 'अनुरोध सुपर एडमिन के पास रुकते हैं। अपना अनुरोध वापस ले सकते हैं।', more: 'और', reqs: 'अनुरोध', pending: 'रुका', activity: 'गतिविधि', people: 'लोग', archive: 'आर्काइव', restore: 'वापस लाएँ',
    inGoogle: 'Google ऐप में बदलें', inPractice: 'अभ्यास वाला: बदलने के लिए Practice चुनें', google: 'Google ऐप', fTitle: 'नाम', fNotes: 'नोट', fOther: 'अन्य', reasonW: 'कारण', search: 'खोजें',
    dept: 'विभाग', filter: 'फ़िल्टर', clear: 'हटाएँ', offP: 'बंद', fixSent: 'मंज़ूरी के लिए भेजा', wday: 'दिन', dom: 'महीने की तारीख', prev: 'पीछे', next: 'आगे', wk: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'] },
  bn: { title: 'কাজ', day: 'আমার দিন', tasks: 'কাজ', cal: 'ক্যালেন্ডার', leave: 'ছুটি', today: 'আজ', late: 'দেরি', meet: 'মিটিং',
    off: 'ছুটিতে', help: 'সাহায্য চাওয়া', newT: 'নতুন কাজ', what: 'কাজ', who: 'ব্যক্তি', due: 'তারিখ', urgent: 'জরুরি', normal: 'সাধারণ',
    check: 'চেকলিস্ট', add: 'যোগ', save: 'সেভ', todo: 'করতে হবে', working: 'চলছে', done: 'শেষ', start: 'শুরু', finish: 'শেষ', note: 'নোট',
    send: 'পাঠান', needHelp: 'সাহায্য চাই', fix: 'সংশোধন', priv: 'ব্যক্তিগত', mine: 'আমার', team: 'টিম', all: 'সব', none: 'কিছু নেই',
    back: 'ফিরে যান', days: 'দিন', day1: 'দিন', newM: 'নতুন মিটিং', date: 'তারিখ', from: 'থেকে', to: 'পর্যন্ত', place: 'জায়গা', guests: 'লোক', cancel: 'বাতিল',
    holidays: 'ছুটির দিন', name: 'নাম', ask: 'ছুটি চান', part: 'অংশ', full: 'পুরো দিন', half1: 'প্রথম অর্ধেক', half2: 'দ্বিতীয় অর্ধেক', reason: 'কারণ',
    approve: 'মঞ্জুর', reject: 'না', withdraw: 'ফিরিয়ে নিন', waiting: 'অপেক্ষা', approved: 'মঞ্জুর', rejected: 'না', edit: 'বদলান',
    repeat: 'আবার', daily: 'রোজ', weekly: 'প্রতি সপ্তাহ', monthly: 'প্রতি মাস', legal: 'শেষ তারিখ', stop: 'বন্ধ', timeline: 'ইতিহাস', test: 'TEST',
    h1: 'কাজ খুলতে ছুঁয়ে দিন। চেকলিস্টে টিক দিন।', h2: 'ছুটিতে শুধু কাজের দিন গোনা হয়।',
    dueToday: 'আজ করতে হবে', teamLate: 'দলে দেরি', leaveWait: 'ছুটি অপেক্ষায়', wellDone: 'আজকের জন্য কিছু নেই। খুব ভালো!',
    tasksN: 'কাজ', task1: 'কাজ', meetN: 'মিটিং', meet1: 'মিটিং', lateN: 'দেরি', allDone: 'সব হয়ে গেছে। শেষ করবেন?', closeHelp: 'সাহায্য বন্ধ', asked: 'কাছে সাহায্য চাওয়া',
    whatNeed: 'আপনার কী দরকার?', askCancel: 'বাতিল করতে বলুন', cancelAsked: 'বাতিল চাওয়া', summary: 'সকালের সারাংশ', notSent: 'TEST-এ পাঠানো হয়নি',
    soon: 'আসছে', past: 'পুরনো', reopen: 'আবার খুলুন', headTold: 'প্রধানকে জানানো', gmTold: 'GM-কে জানানো', invites: 'আমন্ত্রণ (আটকে)', settings: 'সেটিং',
    h3: 'সেই কাজ দেখতে সংখ্যা ছুঁয়ে দিন।', h4: 'দিন দেখতে ছুঁয়ে দিন। নতুন মিটিং: নাম, দিন, সময়, লোক।',
    h5: 'কাজ লিখুন, ব্যক্তি আর দিন বাছুন। চেকলিস্টে ধাপ যোগ করুন।', h6: 'কী ভুল বাছুন, সঠিক তথ্য দিন, পাঠান। সুপার অ্যাডমিন মঞ্জুর করবেন।',
    h7: 'অনুরোধ সুপার অ্যাডমিনের কাছে থাকে। নিজেরটা ফিরিয়ে নিতে পারেন।', more: 'আরও', reqs: 'অনুরোধ', pending: 'অপেক্ষা', activity: 'কাজকর্ম', people: 'লোক', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন',
    inGoogle: 'Google অ্যাপে বদলান', inPractice: 'অনুশীলনের: বদলাতে Practice বাছুন', google: 'Google অ্যাপ', fTitle: 'নাম', fNotes: 'নোট', fOther: 'অন্য', reasonW: 'কারণ', search: 'খুঁজুন',
    dept: 'বিভাগ', filter: 'ফিল্টার', clear: 'মুছুন', offP: 'বন্ধ', fixSent: 'মঞ্জুরির জন্য পাঠানো', wday: 'দিন', dom: 'মাসের তারিখ', prev: 'আগে', next: 'পরে', wk: ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি'] },
};
const L = pick(W);
const nDays = (n) => `${fmtNum(n)} ${Number(n) === 1 && L('days') === 'days' ? 'day' : L('days')}`;   // "1 day" (Hindi / Bengali use one word)
// Look (Ruh Look Spec 1 Dec 2026, L6): screen only. Page head = title + the one main button (top-right on PC, sticky bottom on phone),
// one compact row of choices, list = name + one grey line + one chip, light skeleton while loading, empty = one short line.
const LOOK = `main.lk{max-width:1100px!important;padding:16px!important}
.lk-h{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}.lk-h>div{min-width:0}
.lk-h h2{font-size:20px;font-weight:600;overflow-wrap:anywhere}.lk-h small{display:block;color:var(--mute);font-size:13px}
.lk-h .btn-main{flex:none;min-height:40px;padding:0 20px}
.lk-seg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 28px 2px 2px}.lk-seg::-webkit-scrollbar{display:none}
.lk-seg .chip{flex:none;min-height:34px;background:#fff;box-shadow:inset 0 0 0 1px var(--sand)}.lk-seg .chip.on{background:var(--maroon);color:#fff;box-shadow:none}
.lk-sec{font-size:13px;font-weight:600;color:var(--mute);margin:6px 2px 0}
.lk-empty{text-align:center;padding:28px 16px;color:var(--mute)}
.lk-sk{height:62px;border-radius:var(--r);background:linear-gradient(90deg,#fff 0,var(--ivory) 50%,#fff 100%);background-size:200% 100%;animation:lk-sk 1.2s linear infinite;box-shadow:var(--shadow)}
@keyframes lk-sk{from{background-position:200% 0}to{background-position:-200% 0}}
.lk-ic{width:36px;height:36px;border-radius:12px;background:#F4E9EC;color:var(--maroon);display:grid;place-items:center;flex:none}.lk-ic .ic{color:var(--maroon)!important}
.lk-ic.s{width:28px;height:28px;border-radius:9px}.lk-ic.red{background:#FBE9E9;color:#A3302B}.lk-ic.green{background:#EBF0E7;color:var(--green)}.lk-ic.red .ic{color:#A3302B!important}.lk-ic.green .ic{color:var(--green)!important}
.lk-hd{display:flex;align-items:center;gap:10px}
.lc[data-pc] .lc-1>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 0}.lk-l2{display:flex;align-items:center;gap:8px;min-width:0}.lk-l2>.lc-2{flex:1;min-width:0}.lk-l2>button{flex:none}
button.lk-q{background:#fff;color:var(--maroon);box-shadow:inset 0 0 0 1px var(--sand);min-height:34px;padding:0 14px;white-space:nowrap}.lk-wrap{display:flex;flex-wrap:wrap;gap:6px}.lk-wrap .chip{min-height:38px}
.lk-back{justify-self:start;min-height:36px;padding:0 8px;color:var(--mute)}
.lk-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);min-width:0}.lk-row:last-child{border-bottom:0}
.lk-row>span:not(.lk-ic){flex:1;min-width:0;overflow-wrap:anywhere}.lk-row small{color:var(--mute);font-size:13px}.lk-row .ic{color:var(--gold);flex:none}
button.lk-row{width:100%;border-radius:0;text-align:left;color:var(--ink);font-weight:400;min-height:44px;padding:10px 0}
.lk-box{width:22px;height:22px;flex:none;border-radius:6px;box-shadow:inset 0 0 0 1.5px var(--sand);display:grid;place-items:center;color:#fff}.lk-box.on{background:var(--green);box-shadow:none}
.lk .lc-1>b,.lk .lc-1>.lc-t{flex:1;min-width:0;overflow-wrap:anywhere}.lk .lc-2 .ic{vertical-align:-2px}
.lk-foot{display:flex;justify-content:flex-end;gap:8px;padding-top:4px}.lk-foot>button:not(.btn-main){flex:none}
.lk .card{display:grid;gap:10px}.lk .card>h3{font-size:16px}
.lk-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.lk-cal small{color:var(--mute);font-size:12px;padding:4px 0}
.lk-cal button{min-height:46px;padding:4px 0;border-radius:10px;color:var(--ink);font-weight:500;display:grid;place-items:center;gap:2px;align-content:center}
.lk-cal button.td{box-shadow:inset 0 0 0 1.5px var(--maroon)}.lk-cal button.on{background:var(--maroon);color:#fff}
.lk-dots{display:flex;gap:3px;height:6px}.lk-dots i{width:6px;height:6px;border-radius:50%;background:var(--maroon)}.lk-dots i.h{background:var(--gold)}.lk-dots i.o{background:var(--green)}
.lk-cal button.on .lk-dots i{background:#fff}
.lk-mon{display:flex;align-items:center;justify-content:space-between}.lk-mon b{font-size:16px}.lk-mon button{min-width:44px;padding:0;font-size:20px}
@media (max-width:899px){.lk-h .btn-main{position:fixed;left:16px;right:16px;bottom:calc(70px + env(safe-area-inset-bottom));z-index:5;min-height:48px;font-size:15px}
body:has(.lk-h .btn-main) main.lk{padding-bottom:calc(190px + env(safe-area-inset-bottom))!important}body:has(.lk-h .btn-main) .rp-btn.rp-float{bottom:calc(128px + env(safe-area-inset-bottom))}
.lk-foot{position:sticky;bottom:calc(68px + env(safe-area-inset-bottom));background:var(--card);padding:8px 0;z-index:3}.lk-foot .btn-main{flex:1;min-height:48px}}`;
const lookOn = () => { if (typeof document === 'undefined' || document.getElementById('lk-tasks')) return;
  const s = document.createElement('style'); s.id = 'lk-tasks'; s.textContent = LOOK; document.head.appendChild(s); };
/** page head: title (+ one grey line) left, the one main button right */
const tile = (ic, tone = '', s = 18) => `<span class="lk-ic${tone ? ' ' + tone : ''}${s < 18 ? ' s' : ''}">${icon(ic, s)}</span>`;
/** card heading with a small tinted icon */
const hd = (ic, txt) => `<h3 class="lk-hd">${tile(ic, '', 16)}${esc(txt)}</h3>`;
const head = (title, sub, btn) => `<div class="lk-h"><div><h2>${esc(title)}</h2>${sub ? `<small>${sub}</small>` : ''}</div>${btn || ''}</div>`;
const empty = (txt) => `<div class="card lk-empty">${esc(txt)}</div>`;
const skel = () => '<div class="lk-sk"></div><div class="lk-sk"></div><div class="lk-sk"></div>';
const ST = { 'To Do': 'todo', Open: 'todo', Working: 'working', Done: 'done' };
const stName = (s) => L(ST[s] || 'todo');
const lvName = { Waiting: 'waiting', Pending: 'waiting', Approved: 'approved', Rejected: 'rejected', Declined: 'rejected' };   // Google says Pending / Declined
// while the Google app is the real system, only TEST rows change on the server (the server answers the same)
const isTest = (id) => String(id || '').startsWith('TEST-');
const isWaiting = (st) => !st || st === 'Waiting' || st === 'Pending';
// which rows can be changed: practice → TEST rows only; Tasks live (server says me.live) → real rows only
let LIVE = false;
const canTouch = (id) => (LIVE ? !isTest(id) : isTest(id));
let asking = false;   // one "Sure?" at a time: extra taps while it is open are ignored (T3, 1 Dec)
const ask = async (text) => { if (asking) return false; asking = true; try { return await sure(text); } finally { asking = false; } };
const FIX = [['Title', 'fTitle'], ['Notes', 'fNotes'], ['Person', 'who'], ['Due', 'due'], ['Priority', 'urgent'], ['Archive', 'archive'], ['Other', 'fOther']];

export function openTasks(root, goHome, me) {
  lookOn();
  const S = { d: LS.json('ruh.tasks'), tab: 'day', open: '', form: '', who: 'mine', chk: [] };
  const D = () => S.d || { me: {}, tasks: [], events: [], leave: [], holidays: [], people: [], repeats: [] };
  const person = (u) => { const p = D().people.find((x) => String(x.u).toLowerCase() === String(u || '').toLowerCase()); return p ? p.n : fmtName(u || ''); };
  const isMine = (t) => String(t.to || '').toLowerCase() === String(D().me.username || '').toLowerCase();
  const viewer = () => D().me.level === 'Viewer';
  const ppl = (sel = '') => D().people.map((p) => `<option value="${esc(p.u)}"${String(p.u).toLowerCase() === String(sel).toLowerCase() ? ' selected' : ''}>${esc(p.n)}</option>`).join('');

  const taskRow = (t) => listCard({ attr: ` data-open="${esc(t.id)}"`,
    title: `${tile(t.status === 'Done' ? 'check' : t.late ? 'alert' : t.pri === 'Urgent' ? 'flag' : t.status === 'Working' ? 'clock' : 'list', t.status === 'Done' ? 'green' : t.late || t.pri === 'Urgent' ? 'red' : '')}<button class="lc-t" data-open="${esc(t.id)}">${esc(t.title)}</button>`,
    // one chip: late (red) › urgent (red) › status
    status: t.late && t.status !== 'Done' ? statusChip(`${L('late')} · ${nDays(t.late)}`, 'red') : t.pri === 'Urgent' && t.status !== 'Done' ? statusChip(L('urgent'), 'red')
      : statusChip(stName(t.status), t.status === 'Done' ? 'green' : t.status === 'Working' ? 'amber' : ''),
    sub: dots(esc(person(t.to)), t.due ? esc(fmtDate(t.due)) : '', t.status !== 'Done' && t.late >= 3 ? esc(L('gmTold')) : t.status !== 'Done' && t.late >= 2 ? esc(L('headTold')) : '', t.check.length ? `${icon('check', 12)} ${t.check.filter((c) => c.d).length}/${t.check.length}` : '',
      (t.log || []).filter((u) => u.type === 'Note' || u.type === 'Help').length ? `${icon('edit', 12)} ${fmtNum((t.log || []).filter((u) => u.type === 'Note' || u.type === 'Help').length)}` : '', t.private ? esc(L('priv')) : '', t.app && t.app !== 'Tasks' ? esc(t.app) : '', t.test ? esc(L('test')) : '') });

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
    // summary cards: one number each; a tap opens the list behind it
    const sums = stats([{ label: L('late'), q: late.length, tone: late.length ? 'red' : '', go: 'late' }, { label: L('dueToday'), q: dueToday.length, go: 'today' },
      { label: L('help'), q: help.length, tone: 'amber', go: 'help', hideZero: true }, { label: L('teamLate'), q: up.length, tone: 'red', go: 'teamlate', hideZero: true },
      { label: L('leaveWait'), q: wait.length, tone: 'amber', go: 'leavewait', hideZero: true }].map((x) => ({ ...x, dedupe: false })), 'lk-stats');
    const agenda = [...meets.map((e) => `<div class="lk-row">${tile('users')}<span>${esc(e.title)}<br><small>${esc(dots(e.start || '', e.place || ''))}</small></span></div>`),
      ...off.map((l) => `<div class="lk-row">${tile('user', 'green')}<span>${esc(person(l.u))}<br><small>${esc(L('off'))} · ${esc(fmtDate(l.to))}</small></span></div>`)].join('');
    const list = [...help, ...late.filter((t) => !help.includes(t)), ...dueToday.filter((t) => !t.late && !help.includes(t))];
    return `${head(L('day'), esc(dots(fmtDate(today), line)), viewer() ? '' : `<button class="btn-main" data-new>${esc(L('newT'))}</button>`)}${sums}
      ${agenda ? `<section class="card">${hd('clock', L('today'))}<div>${agenda}</div></section>` : ''}
      ${list.length ? list.map(taskRow).join('') : empty(L('wellDone'))}${up.length ? `<div class="lk-sec">${esc(L('teamLate'))}</div>${up.map(taskRow).join('')}` : ''}
      ${howTo(esc(L('h3')))}
      ${D().me.sa ? `<details class="card" data-sum data-k="sum"><summary class="lk-hd" style="cursor:pointer">${tile('clock', '', 16)}<b style="flex:1">${esc(L('summary'))}</b> ${statusChip(L('notSent'), 'amber')}</summary>
        ${S.sum ? S.sum.map((x) => `<div class="lk-row" style="align-items:flex-start">${tile('user')}<span><b style="font-weight:500">${esc(x.n || person(x.u))}</b><br><small>${esc(dots( x.today ? plural(x.today, L('task1'), L('tasksN')) : '', x.meet ? plural(x.meet, L('meet1'), L('meetN')) : '',
          x.late ? `${fmtNum(x.late)} ${L('lateN')}` : '', x.help ? `${fmtNum(x.help)} ${L('help')}` : '', x.team_late ? `${fmtNum(x.team_late)} ${L('teamLate')}` : ''))}</small>
          ${(x.items || []).map((i) => `<br><small>· ${esc(i.t)}${i.late ? ` <span class="bad">${esc(L('late'))} ${esc(plural(i.late, L('day1'), L('days')))}</span>` : ''}</small>`).join('')}</span></div>`).join('')
          || `<p class="muted">${esc(L('none'))}</p>` : '<p class="muted">…</p>'}</details>` : ''}`;
  };
  const tasksHtml = () => {
    const d = D(), w = S.who;
    const q = S.q || '';
    const list = d.tasks.filter((t) => w === 'mine' ? isMine(t) : w === 'team' ? !isMine(t) : w === 'today' ? t.due === d.today && t.status !== 'Done'
      : w === 'late' ? !!t.late : w === 'done' ? t.status === 'Done' : true)
      .filter((t) => (!S.fp || String(t.to).toLowerCase() === S.fp.toLowerCase()) && (!S.fd || t.dept === S.fd) && (!q || score(q, t.title + ' ' + person(t.to)) >= 0));
    const depts = [...new Set(d.tasks.map((t) => t.dept).filter(Boolean))].sort();
    const groups = w === 'done' ? ['Done'] : w === 'today' || w === 'late' ? ['To Do', 'Working'] : ['To Do', 'Working', 'Done'];
    return `${head(L('tasks'), '', viewer() ? '' : `<button class="btn-main" data-new>${esc(L('newT'))}</button>`)}
      <div class="lk-seg scroll-x">${['mine', 'team', 'today', 'late', 'done'].map((k) => `<button class="chip${w === k ? ' on' : ''}" data-who="${k}">${esc(L(k))}</button>`).join('')}</div>
      <details data-k="flt"${S.fp || S.fd || q ? ' open' : ''}><summary class="label">${esc(L('filter'))}</summary><div style="display:grid;gap:8px;padding-top:8px">
        <input id="fq" maxlength="60" placeholder="${esc(L('search'))}" value="${esc(q)}">
        <div class="frow"><select id="fp"><option value="">${esc(L('who'))}</option>${ppl(S.fp || '')}</select>
        <select id="fd"><option value="">${esc(L('dept'))}</option>${depts.map((x) => `<option${x === S.fd ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
        <button class="chip" data-fclear>${esc(L('clear'))}</button></div></div></details>
      ${groups.map((s) => { const l = list.filter((t) => (ST[t.status] || 'todo') === ST[s]); return l.length ? `<div class="lk-sec">${esc(stName(s))} · ${fmtNum(l.length)}</div>${l.map(taskRow).join('')}` : ''; }).join('')
        || empty(L('none'))}
      ${d.repeats.length ? `<details class="card" data-k="reps"><summary><b>${esc(L('repeat'))} · ${fmtNum(d.repeats.length)}</b></summary>${d.repeats.map((r) =>
        `<div class="lk-row">${tile('clock')}<span>${esc(r.title)}<br><small>${esc(dots(person(r.to), L((r.every || '').toLowerCase()) || r.every, r.legal ? L('legal') + ' ' + r.legal : ''))}</small></span>
          ${(d.me.top || d.me.sa) && canTouch(r.id) ? `<button data-rstop="${esc(r.id)}">${esc(L('stop'))}</button>` : ''}</div>`).join('')}</details>` : ''}
      ${howTo(esc(L('h1')))}`;
  };
  const taskForm = (t) => {
    const x = t || { title: '', to: D().me.username, due: D().today, pri: 'Normal', check: [], notes: '', private: false };
    S.chk = S.chk.length || !t ? S.chk : x.check.map((c) => c.t);
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button><section class="card">${hd(t ? 'edit' : 'plus', t ? L('edit') : L('newT'))}
      <label>${esc(L('what'))}<input id="tt" maxlength="200" value="${esc(x.title)}"></label>
      <div class="frow"><label>${esc(L('who'))}<select id="tw">${ppl(x.to)}</select></label><label>${esc(L('due'))}<input id="td" type="date" value="${esc(x.due || '')}"></label></div>
      <div class="lk-seg scroll-x">${['Normal', 'Urgent'].map((p) => `<button class="chip${(S.pri || x.pri) === p ? ' on' : ''}" data-pri="${p}" aria-pressed="${(S.pri || x.pri) === p}">${esc(L(p.toLowerCase()))}</button>`).join('')}
        ${D().me.owner ? `<button class="chip${S.priv ? ' on' : ''}" data-priv aria-pressed="${!!S.priv}">${icon('lock', 14)} ${esc(L('priv'))}</button>` : ''}</div>
      <div><div class="label">${esc(L('check'))}</div>${S.chk.map((c, i) => `<div class="lk-row"><i class="lk-box"></i><span>${esc(c)}</span><button data-cdel="${i}" aria-label="✕">${icon('x', 16)}</button></div>`).join('')}
      <div class="frow"><input id="tc" maxlength="120" style="flex:1;min-width:0"><button data-cadd>+ ${esc(L('add'))}</button></div></div>
      ${!t ? `<details data-k="rep"${S.every ? ' open' : ''}><summary class="label">${esc(L('repeat'))}</summary><div class="lk-seg scroll-x">${['Daily', 'Weekly', 'Monthly'].map((e) => `<button class="chip${S.every === e ? ' on' : ''}" data-every="${e}">${esc(L(e.toLowerCase()))}</button>`).join('')}</div>
        ${S.every === 'Weekly' ? `<div class="lk-seg scroll-x">${L('wk').slice(0, 6).map((n, i) => `<button class="chip${String(S.wday || 1) === String(i + 1) ? ' on' : ''}" data-wday="${i + 1}">${esc(n)}</button>`).join('')}</div>` : ''}
        ${S.every === 'Monthly' ? `<div class="frow"><label>${esc(L('dom'))}<input id="tm" type="number" inputmode="numeric" min="1" max="28"></label>
          <label>${esc(L('legal'))}<input id="tl" type="number" inputmode="numeric" min="6" max="31"></label></div>` : ''}</details>` : ''}
      ${howTo(esc(L('h5')))}<div class="lk-foot"><button class="btn-main big" data-tsave>${esc(L('save'))}</button></div></section>`;
  };
  const taskOpen = () => {
    const t = D().tasks.find((x) => x.id === S.open); if (!t) { S.open = ''; return listFor(); }
    const locked = !canTouch(t.id), can = !viewer() && !locked && t.status !== 'Done';
    const next = t.status === 'Working' ? 'Done' : 'Working';
    const chip = t.late && t.status !== 'Done' ? statusChip(`${L('late')} · ${nDays(t.late)}`, 'red') : statusChip(stName(t.status), t.status === 'Done' ? 'green' : t.status === 'Working' ? 'amber' : '');
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button>
      <div class="lk-h"><div><h2>${esc(t.title)}</h2><small>${esc(dots(person(t.to), t.due ? fmtDate(t.due) : '', t.pri === 'Urgent' ? L('urgent') : '', t.test ? L('test') : '', locked ? L(D().me.live ? 'inPractice' : 'inGoogle') : ''))}</small></div>
        <span style="display:flex;align-items:center;gap:6px;flex:none">${chip}${can ? menu('tm', [t.can_edit ? { label: L('edit'), attr: 'data-edit' } : null, t.status !== 'To Do' ? { label: L('todo'), attr: 'data-move="To Do"' } : null,
            !D().me.sa ? { label: L('fix'), attr: 'data-fixform' } : null, D().me.sa ? { label: L('archive'), attr: 'data-tarch', bad: true } : null]) : ''}
          ${!locked && !viewer() && t.status === 'Done' ? (D().me.sa ? menu('td', [{ label: L('reopen'), attr: 'data-move="Working"' }, { label: L('archive'), attr: 'data-tarch', bad: true }]) : `<button class="chip" data-fixform>${esc(L('fix'))}</button>`) : ''}
          ${can ? `<button class="btn-main" data-move="${next}">${esc(next === 'Done' ? L('finish') : L('start'))}</button>` : ''}</span></div>
      ${t.notes || (t.help || []).length || t.check.length ? `<section class="card">${t.notes ? `<p style="margin:0">${esc(t.notes)}</p>` : ''}
      ${(t.help || []).map((h) => `<div class="lk-row">${tile('users')}<span>${esc(person(h.to) + ' ' + L('asked'))}<br><small>${esc(h.msg || '')}</small></span>
        ${!viewer() && !locked && (String(h.by).toLowerCase() === String(D().me.username).toLowerCase() || D().me.sa) ? `<button data-hclose="${esc(h.id)}">${esc(L('closeHelp'))}</button>` : ''}</div>`).join('')}
      ${t.check.length ? `<div>${t.check.map((c, i) => `<button class="lk-row" data-tick="${i}" ${can ? '' : 'disabled'}><i class="lk-box${c.d ? ' on' : ''}">${c.d ? icon('check', 14) : ''}</i><span${c.d ? ' class="muted"' : ''}>${esc(c.t)}</span></button>`).join('')}</div>` : ''}
</section>` : ''}
      ${viewer() || locked ? '' : `<section class="card">${hd('edit', L('note'))}<textarea id="tn" maxlength="500" rows="2"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="chip" data-note>${esc(L('send'))}</button></div>
        ${(t.help || []).length || t.status === 'Done' ? '' : `<details data-k="help"><summary class="label">${esc(L('needHelp'))}</summary><div style="display:grid;gap:8px;padding-top:8px"><select id="th"><option value="">—</option>${ppl()}</select>
          <input id="thm" maxlength="300" placeholder="${esc(L('whatNeed'))}"><button class="chip" data-help>${esc(L('send'))}</button></div></details>`}</section>`}
      <section class="card">${hd('clock', L('timeline'))}<div>${(t.log || []).map((u) => `<div class="lk-row"><span>${esc(u.msg || u.type || '')}<br><small>${esc(dots(fmtDate(String(u.at).slice(0, 10)), person(u.by), u.type === 'Note' || u.type === u.msg ? '' : u.type))}</small></span></div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</div></section>`;
  };
  // Calendar: month view (meetings, holidays, approved leave); tap a day to see it
  const dayItems = (k) => { const d = D(), out = [];
    d.holidays.filter((h) => h.date === k).forEach((h) => out.push({ hol: true, title: h.name, id: h.id }));
    d.events.filter((e) => e.date === k).forEach((e) => out.push(e));
    d.leave.filter((l) => l.status === 'Approved' && l.from <= k && l.to >= k).forEach((l) => out.push({ off: true, title: person(l.u) + ' · ' + L('off') }));
    return out; };
  // correction (Google "Requests"): pick what is wrong, give the right value; the Super Admin approves
  const fixForm = () => {
    const t = D().tasks.find((x) => x.id === S.open); if (!t) { S.form = ''; return listFor(); }
    const f = S.ff || 'Title';
    const box = f === 'Title' ? `<input id="fv" maxlength="200" value="${esc(t.title)}">` : f === 'Notes' ? `<textarea id="fv" maxlength="1000" rows="3">${esc(t.notes || '')}</textarea>`
      : f === 'Person' ? `<select id="fv">${ppl(t.to)}</select>` : f === 'Due' ? `<input id="fv" type="date" value="${esc(t.due || '')}">`
      : f === 'Priority' ? `<select id="fv">${['Normal', 'Urgent'].map((p) => `<option value="${p}"${p === t.pri ? ' selected' : ''}>${esc(L(p.toLowerCase()))}</option>`).join('')}</select>`
      : f === 'Other' ? `<input id="fv" maxlength="300">` : '';
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button><section class="card">${hd('edit', `${L('fix')} · ${t.title}`)}
      <div class="lk-wrap">${FIX.map(([k, w]) => `<button class="chip${f === k ? ' on' : ''}" data-ff="${k}">${esc(L(w))}</button>`).join('')}</div>
      ${box ? `<label>${box}</label>` : ''}<label>${esc(L('reasonW'))}<input id="fr" maxlength="300"></label>${howTo(esc(L('h6')))}
      <div class="lk-foot"><button class="btn-main big" data-fixsend>${esc(L('send'))}</button></div></section>`;
  };
  // More: requests for everyone; Activity, People, Archive for the Super Admin (read when the tab opens)
  const moreHtml = () => {
    const m = S.more; if (!m) return skel();
    const st = S.rs || 'Pending', sa = D().me.sa;
    const fl = (r) => L((FIX.find(([k]) => k === r.field) || [])[1] || 'fOther');
    const val = (r, v) => r.field === 'Person' ? person(v) : r.field === 'Due' ? fmtDate(v) : v || '';
    const reqs = (m.requests || []).filter((r) => st === 'All' || r.status === st);
    // one title, one row of choices, requests as rows (action on the grey line); Super Admin extras as closed cards with an icon
    const row = (ic, a, b, end = '') => `<div class="lk-row">${tile(ic)}<span>${a}${b ? `<br><small>${b}</small>` : ''}</span>${end}</div>`;
    const box = (k, ic, title, n, body, chip = '') => `<details class="card" data-k="${k}"><summary class="lk-hd" style="cursor:pointer">${tile(ic, '', 16)}<b style="flex:1">${esc(title)}${n == null ? '' : ' · ' + fmtNum(n)}</b>${chip}</summary><div>${body || `<p class="muted" style="margin:0">${esc(L('none'))}</p>`}</div></details>`;
    return `${head(sa ? L('more') : L('reqs'), '', '')}
      <div class="lk-seg scroll-x">${['Pending', 'Approved', 'Rejected', 'All'].map((k) => `<button class="chip${st === k ? ' on' : ''}" data-rs="${k}">${esc(L(lvName[k] || 'all'))}</button>`).join('')}</div>
      ${reqs.map((r) => listCard({ attr: ' data-pc', title: `${tile('edit', r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : '')}<b>${esc(r.title)}</b>`,
        status: statusChip(L(lvName[r.status] || '') || r.status, r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'),
        menu: sa && r.status === 'Pending' ? menu('r' + r.id, [{ label: L('reject'), attr: `data-rno="${esc(r.id)}"`, bad: true }]) : '',
        extra: `<div class="lk-l2"><span class="lc-2">${dots(esc(fl(r)), r.field === 'Archive' ? '' : `${esc(val(r, r.old))} → ${esc(val(r, r.new))}`, esc(r.reason || ''), esc(person(r.by)), r.at ? esc(fmtDate(String(r.at).slice(0, 10))) : '', esc(L('test')))}</span>
          ${sa && r.status === 'Pending' ? `<button class="lk-q" data-rok="${esc(r.id)}">${esc(L('approve'))}</button>` : r.mine && r.status === 'Pending' ? `<button class="lk-q" data-rwd="${esc(r.id)}">${esc(L('withdraw'))}</button>` : ''}</div>` })).join('') || empty(L('none'))}
      ${(m.google || []).length ? box('greq', 'file', L('google'), m.google.length, m.google.map((r) => row('file', esc(r.title), esc(dots(r.field, r.new ? '→ ' + r.new : '', person(r.by), r.status, fmtDate(String(r.at || '').slice(0, 10)))))).join('')) : ''}
      ${sa ? box('act', 'list', L('activity'), null, (m.activity || []).map((a) => row('clock', esc(dots(person(a.who), a.action)), esc(dots(fmtDate(String(a.at || '').slice(0, 10)), a.at ? fmtTime(a.at) : '', a.what || '')))).join(''))
        + box('ppl', 'users', L('people'), (m.people || []).filter((x) => x.on).length, (m.people || []).map((x) => row('user', esc(x.n), esc(dots(x.d || '', x.l || '')), x.on ? '' : statusChip(L('offP'), 'red'))).join(''))
        + box('inv', 'users', L('invites'), (m.invites || []).length, (m.invites || []).map((i) => row('users', esc(i.title), esc(dots(i.action, i.kind, fmtDate(i.date) + (i.to && i.to !== i.date ? ' – ' + fmtDate(i.to) : ''), i.start || '', i.guests || '')))).join(''), statusChip(L('notSent'), 'amber'))
        + box('set', 'list', L('settings'), null, (m.settings || []).map((x) => row('list', esc(x.k), esc(x.v))).join(''))
        + box('arc', 'archive', L('archive'), (m.archive || []).length, (m.archive || []).map((x) => row('archive', esc(x.title), esc(dots(person(x.to), fmtDate(String(x.at || '').slice(0, 10)), x.why || '')), x.test ? `<button class="lk-q" data-trest="${esc(x.id)}">${esc(L('restore'))}</button>` : '')).join('')) : ''}
      ${howTo(esc(L('h7')))}`;
  };
  const calHtml = () => {
    const d = D(), ym = S.mon || d.today.slice(0, 7), sel = S.day || d.today;
    const [y, m] = ym.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const pad = (first.getUTCDay() + 6) % 7, cells = [];
    for (let i = 0; i < pad; i++) cells.push('<span></span>');
    for (let i = 1; i <= days; i++) {
      const k = `${ym}-${String(i).padStart(2, '0')}`, it = dayItems(k), live = it.filter((e) => e.status !== 'Cancelled');
      // small dots under the day: maroon = meeting, gold = holiday, green = someone on leave
      const dts = [live.some((e) => !e.hol && !e.off) ? '<i></i>' : '', live.some((e) => e.hol) ? '<i class="h"></i>' : '', live.some((e) => e.off) ? '<i class="o"></i>' : ''].join('');
      cells.push(`<button class="${k === sel ? 'on' : ''}${k === d.today ? ' td' : ''}" data-day="${k}">${i}<span class="lk-dots">${dts}</span></button>`);
    }
    const it = dayItems(sel);
    const ic = (e) => tile(e.hol ? 'flag' : e.off ? 'user' : 'users', e.off ? 'green' : '');
    // next meetings and holidays after the picked day (up to 6)
    const soon = [...d.events.filter((e) => e.date > sel && e.status !== 'Cancelled'), ...d.holidays.filter((h) => h.date > sel).map((h) => ({ date: h.date, title: h.name, hol: true }))]
      .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 6);
    return `${head(L('cal'), '', viewer() ? '' : `<button class="btn-main" data-newm>${esc(L('newM'))}</button>`)}
      <section class="card"><div class="lk-mon"><button data-mon="-1" aria-label="${esc(L('prev'))}">‹</button><b>${esc(fmtMonth(ym))} ${y}</b><button data-mon="1" aria-label="${esc(L('next'))}">›</button></div>
        <div class="lk-cal">${L('wk').map((n) => `<small>${esc(n)}</small>`).join('')}${cells.join('')}</div></section>
      <section class="card">${hd('clock', fmtDate(sel))}<div>${it.map((e) => `<div class="lk-row">${ic(e)}<span>${esc(e.title)}${e.start || e.place || e.people ? `<br><small>${esc(dots(e.start || '', e.place || '', e.people || '', e.test ? L('test') : ''))}</small>` : ''}</span>
        ${e.status === 'Cancelled' ? statusChip(L('cancel'), 'red') : ''}
        ${d.me.sa && canTouch(e.id) && !e.hol && e.status !== 'Cancelled' ? menu('m' + e.id, [{ label: L('cancel'), attr: `data-mcancel="${esc(e.id)}"`, bad: true }]) : ''}
        ${d.me.sa && e.hol && canTouch(e.id) ? menu('h' + e.id, [{ label: L('cancel'), attr: `data-hoff="${esc(e.id)}"`, bad: true }]) : ''}</div>`).join('') || `<p class="muted" style="margin:0">${esc(L('none'))}</p>`}</div></section>
      ${soon.length ? `<section class="card">${hd('flag', L('soon'))}<div>${soon.map((e) => `<button class="lk-row" data-day="${esc(e.date)}">${ic(e)}<span>${esc(e.title)}<br><small>${esc(dots(fmtDay(e.date), e.start || '', e.place || ''))}</small></span></button>`).join('')}</div></section>` : ''}
      ${d.me.sa ? `<details class="card" data-k="hol"><summary><b>${esc(L('holidays'))}</b></summary><div class="frow"><input id="hd" type="date" value="${esc(sel)}"><input id="hn" maxlength="100" placeholder="${esc(L('name'))}"><button class="chip" data-hadd>+ ${esc(L('add'))}</button></div></details>` : ''}`;
  };
  const meetForm = () => `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button><section class="card">${hd('users', L('newM'))}
    <label>${esc(L('name'))}<input id="mt" maxlength="200"></label>
    <div class="frow"><label>${esc(L('date'))}<input id="md" type="date" value="${esc(S.day || D().today)}"></label><label>${esc(L('from'))}<input id="ms" type="time"></label><label>${esc(L('to'))}<input id="me" type="time"></label></div>
    <label>${esc(L('place'))}<input id="mp" maxlength="120"></label>
    <label>${esc(L('guests'))}<select id="mg" multiple size="5" style="height:auto;padding:6px">${ppl()}</select></label>
    <div class="lk-foot"><button class="btn-main big" data-msave>${esc(L('save'))}</button></div></section>`;
  const leaveHtml = () => {
    const d = D();
    const row = (l) => listCard({ attr: ' data-pc', title: `${tile('user', l.status === 'Approved' ? 'green' : l.status === 'Rejected' ? 'red' : '')}<b>${esc(person(l.u))}</b>`, status: l.cancel_ask && l.status === 'Approved' ? statusChip(L('cancelAsked'), 'amber')
        : statusChip(L(lvName[l.status] || '') || l.status, l.status === 'Approved' ? 'green' : l.status === 'Rejected' ? 'red' : 'amber'),
      extra: `<div class="lk-l2"><span class="lc-2">${dots(l.from === l.to ? esc(fmtDate(l.from)) : `${esc(fmtDate(l.from))} – ${esc(fmtDate(l.to))}`, esc(nDays(l.days)), esc(l.reason || ''), l.test ? esc(L('test')) : '')}</span>
        ${!canTouch(l.id) ? '' : l.can_decide ? `<button class="lk-q" data-lok="${esc(l.id)}">${esc(L('approve'))}</button>` : l.mine && isWaiting(l.status) ? `<button class="lk-q" data-lwd="${esc(l.id)}">${esc(L('withdraw'))}</button>`
        : l.mine && l.status === 'Approved' && l.to >= d.today && !l.cancel_ask && !d.me.sa ? `<button class="lk-q" data-lask2="${esc(l.id)}">${esc(L('askCancel'))}</button>` : ''}</div>`,
      menu: !canTouch(l.id) ? '' : menu('l' + l.id, [l.can_decide ? { label: L('reject'), attr: `data-lno="${esc(l.id)}"`, bad: true } : null, d.me.sa && l.status === 'Approved' ? { label: L('cancel'), attr: `data-lcan="${esc(l.id)}"`, bad: true } : null]) });
    // "Ask leave" is the one main button; the form opens only when tapped
    return `${head(L('leave'), '', viewer() || S.lform ? '' : `<button class="btn-main" data-lform>${esc(L('ask'))}</button>`)}
      ${viewer() || !S.lform ? '' : `<section class="card">${hd('user', L('ask'))}
      <div class="frow"><label>${esc(L('from'))}<input id="lf" type="date" value="${esc((S.lvf || {}).f || d.today)}"></label><label>${esc(L('to'))}<input id="lt" type="date" value="${esc((S.lvf || {}).t || d.today)}"></label></div>
      <div class="lk-seg scroll-x">${[['Full', 'full'], ['First half', 'half1'], ['Second half', 'half2']].map(([v, k]) => `<button class="chip${(S.part || 'Full') === v ? ' on' : ''}" data-part="${v}">${esc(L(k))}</button>`).join('')}</div>
      <label>${esc(L('reason'))}<input id="lr" maxlength="300" value="${esc((S.lvf || {}).r || '')}"></label>${howTo(esc(L('h2')))}
      <div class="lk-foot"><button data-lclose>${esc(L('cancel'))}</button><button class="btn-main big" data-lask>${esc(L('send'))}</button></div></section>`}
      ${(() => { const now = d.leave.filter((l) => isWaiting(l.status) || (l.status === 'Approved' && l.to >= d.today)), past = d.leave.filter((l) => !now.includes(l));
        return (now.map(row).join('') || empty(L('none'))) + (past.length ? `<details class="card" data-k="lpast"><summary><b>${esc(L('past'))} · ${fmtNum(past.length)}</b></summary>${past.map(row).join('')}</details>` : ''); })()}`;
  };
  const listFor = () => S.form === 'task' ? taskForm(null) : S.form === 'edit' ? taskForm(D().tasks.find((x) => x.id === S.open)) : S.form === 'meet' ? meetForm()
    : S.form === 'fix' ? fixForm() : S.open ? taskOpen() : S.tab === 'tasks' ? tasksHtml() : S.tab === 'cal' ? calHtml() : S.tab === 'leave' ? leaveHtml() : S.tab === 'more' ? moreHtml() : dayHtml();

  const draw = () => {
    const d = D(); const late = d.tasks.filter((t) => isMine(t) && t.late).length;
    const wait = d.leave.filter((l) => l.can_decide).length;
    const opened = [...root.querySelectorAll('details[data-k][open]')].map((x) => x.dataset.k);   // a refresh keeps open panels open
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'tkh' }) +
      navHtml([{ key: 'day', name: L('day'), ic: 'home', n: late }, { key: 'tasks', name: L('tasks'), ic: 'check' }, { key: 'cal', name: L('cal'), ic: 'clock' },
        { key: 'leave', name: L('leave'), ic: 'user', n: wait }, { key: 'more', name: L('more'), ic: 'more', n: S.more && d.me.sa ? (S.more.requests || []).filter((r) => r.status === 'Pending').length : 0 }], S.tab) +
      `<main class="rh-enter ag lk" style="margin:0 auto;display:grid;gap:var(--gap)">${S.d ? listFor() : skel()}</main>`;
    opened.forEach((k) => { const x = root.querySelector(`details[data-k="${k}"]`); if (x) x.open = true; });
    setTitle('Tasks', S.open ? 'Task' : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r) => { if (r && r.ok) { toast(r.msg || L('save')); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#tkh', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.open = ''; S.form = ''; S.lform = false; draw(); if (S.tab === 'more') loadMore(); });
    on('[data-lform]', () => { S.lform = true; draw(); });
    on('[data-lclose]', () => { S.lform = false; S.lvf = null; draw(); });
    const fset = () => { S.q = val('fq'); S.fp = val('fp'); S.fd = val('fd'); draw(); const q = root.querySelector('#fq'); if (q && S.q) { q.focus(); q.setSelectionRange(99, 99); } };
    root.querySelectorAll('#fp, #fd').forEach((x) => x.onchange = fset);
    const fq = root.querySelector('#fq'); if (fq) fq.oninput = () => { clearTimeout(S.qt); S.qt = setTimeout(fset, 250); };
    on('[data-fclear]', () => { S.q = S.fp = S.fd = ''; draw(); });
    on('[data-fixform]', () => { S.form = 'fix'; S.ff = 'Title'; draw(); });
    on('[data-ff]', (b) => { S.ff = b.dataset.ff; draw(); });
    on('[data-fixsend]', async (b) => { if (await after(await save('ruh_task_fix', { p: { do: 'ask', id: S.open, field: S.ff || 'Title', value: val('fv'), reason: val('fr') } }, b))) { toast(L('fixSent')); S.form = ''; S.more = null; draw(); } });
    on('[data-tarch]', async (b) => { if (await ask()) { if (await after(await save('ruh_task_archive', { p: { do: 'archive', id: S.open } }, b))) { S.open = ''; S.more = null; draw(); } } });
    on('[data-trest]', async (b) => { if (await after(await save('ruh_task_archive', { p: { do: 'restore', id: b.dataset.trest } }, b))) loadMore(); });
    on('[data-rs]', (b) => { S.rs = b.dataset.rs; draw(); });
    const rq = (k, d) => on(`[data-${k}]`, async (b) => { if (d !== 'approve' && !(await ask())) return; if (await after(await save('ruh_task_fix', { p: { do: d, rid: b.dataset[k] } }, b))) loadMore(); });
    rq('rok', 'approve'); rq('rno', 'reject'); rq('rwd', 'withdraw');
    on('[data-back]', () => { if (S.form === 'edit' || S.form === 'fix') S.form = ''; else { S.form = ''; S.open = ''; } S.chk = []; draw(); });
    on('[data-open]', (b) => { S.open = b.dataset.open; draw(); });
    on('[data-who]', (b) => { S.who = b.dataset.who; draw(); });
    on('[data-new]', () => { S.form = 'task'; S.chk = []; S.pri = 'Normal'; S.priv = false; S.every = ''; draw(); });
    on('[data-edit]', () => { const t = D().tasks.find((x) => x.id === S.open) || {}; S.form = 'edit'; S.chk = []; S.pri = t.pri || 'Normal'; S.priv = !!t.private; draw(); });
    on('[data-pri]', (b) => { S.pri = b.dataset.pri; root.querySelectorAll('[data-pri]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    on('[data-priv]', (b) => { S.priv = !S.priv; b.classList.toggle('on', S.priv); b.setAttribute('aria-pressed', String(S.priv)); });
    on('[data-every]', (b) => { keep(); S.every = S.every === b.dataset.every ? '' : b.dataset.every; draw(); });
    on('[data-wday]', (b) => { S.wday = +b.dataset.wday; root.querySelectorAll('[data-wday]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-cadd]', () => { const v = val('tc').trim(); if (v) { S.chk.push(v); keep(); draw(); } });
    on('[data-cdel]', (b) => { S.chk.splice(+b.dataset.cdel, 1); keep(); draw(); });
    const keep = () => { S.keep = { tt: val('tt'), tw: val('tw'), td: val('td') }; };
    if (S.keep) { for (const k of Object.keys(S.keep)) { const el = root.querySelector('#' + k); if (el && S.keep[k]) el.value = S.keep[k]; } S.keep = null; }
    on('[data-tsave]', async (b) => {
      const p = { title: val('tt'), to: val('tw'), due: val('td'), pri: S.pri || 'Normal', check: S.chk.map((t) => ({ t, d: false })),
        private: !!S.priv };
      if (S.form === 'edit') { const t = D().tasks.find((x) => x.id === S.open); p.id = t.id; p.check = S.chk.map((x) => ({ t: x, d: !!(t.check.find((c) => c.t === x) || {}).d })); p.notes = t.notes; }
      const day = S.every === 'Weekly' ? String(S.wday || 1) : S.every === 'Monthly' ? val('tm') : '';
      const r = S.every && S.form === 'task' ? await save('ruh_repeat_save', { p: { ...p, every: S.every, day, legal: val('tl') } }, b) : await save('ruh_task_save', { p }, b);
      if (await after(r)) { S.form = ''; S.chk = []; if (r.id && !S.every) S.open = r.id; draw(); }
    });
    on('[data-move]', async (b) => { if (b.dataset.move === 'Done' && !(await ask())) return; await after(await save('ruh_task_move', { p: { id: S.open, status: b.dataset.move } }, b)); draw(); });
    on('[data-tick]', async (b) => {
      const t = D().tasks.find((x) => x.id === S.open), i = +b.dataset.tick;
      const last = t && !t.check[i].d && t.check.every((c, j) => j === i || c.d);   // this tick finishes the checklist
      if (await after(await save('ruh_task_tick', { p: { id: S.open, i } }, b)) && last && await ask(L('allDone'))) await after(await save('ruh_task_move', { p: { id: S.open, status: 'Done' } }));
      draw(); });
    on('[data-note]', async (b) => { await after(await save('ruh_task_note', { p: { id: S.open, msg: val('tn') } }, b)); draw(); });
    on('[data-help]', async (b) => { if (!val('th')) return toast(L('who'), true); if (!val('thm').trim()) return toast(L('whatNeed'), true);
      await after(await save('ruh_task_note', { p: { id: S.open, msg: val('thm'), help: val('th') } }, b)); draw(); });
    on('[data-hclose]', async (b) => { if (await ask()) { await after(await save('ruh_task_note', { p: { id: S.open, do: 'closehelp', help_id: b.dataset.hclose } }, b)); draw(); } });
    on('[data-rstop]', async (b) => { if (await ask()) { await after(await save('ruh_repeat_save', { p: { do: 'stop', id: b.dataset.rstop } }, b)); draw(); } });
    on('[data-newm]', () => { S.form = 'meet'; draw(); });
    on('[data-day]', (b) => { S.day = b.dataset.day; S.mon = S.day.slice(0, 7); draw(); });
    on('[data-mon]', (b) => { const [y, m] = (S.mon || D().today.slice(0, 7)).split('-').map(Number), n = new Date(Date.UTC(y, m - 1 + +b.dataset.mon, 1));
      S.mon = n.toISOString().slice(0, 7); S.day = S.mon === D().today.slice(0, 7) ? D().today : S.mon + '-01'; draw(); });
    on('[data-msave]', async (b) => {
      const g = Array.from((root.querySelector('#mg') || { selectedOptions: [] }).selectedOptions).map((o) => o.value);
      if (await after(await save('ruh_meeting_save', { p: { title: val('mt'), date: val('md'), start: val('ms'), end: val('me'), place: val('mp'), people: g } }, b))) { S.form = ''; S.tab = 'cal'; draw(); }
    });
    on('[data-mcancel]', async (b) => { if (await ask()) { await after(await save('ruh_meeting_save', { p: { do: 'cancel', id: b.dataset.mcancel } }, b)); draw(); } });
    on('[data-hadd]', async (b) => { await after(await save('ruh_holiday_save', { p: { date: val('hd'), name: val('hn') } }, b)); draw(); });
    on('[data-hoff]', async (b) => { if (await ask()) { await after(await save('ruh_holiday_save', { p: { do: 'off', id: b.dataset.hoff } }, b)); draw(); } });
    on('[data-part]', (b) => { S.part = b.dataset.part; root.querySelectorAll('[data-part]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-lask]', async (b) => { S.lvf = { f: val('lf'), t: val('lt'), r: val('lr') };
      if (await after(await save('ruh_leave_save', { p: { do: 'ask', from: S.lvf.f, to: S.lvf.t, part: S.part || 'Full', reason: S.lvf.r } }, b))) { S.lvf = null; S.lform = false; } draw(); });
    const lv = (k, d) => on(`[data-${k}]`, async (b) => { if (d !== 'approve' && !(await ask())) return; await after(await save('ruh_leave_save', { p: { do: d, id: b.dataset[k] } }, b)); draw(); });
    lv('lok', 'approve'); lv('lno', 'reject'); lv('lwd', 'withdraw'); lv('lcan', 'cancel'); lv('lask2', 'askcancel');
    on('.lk-stats [data-go]', (b) => { const go = b.dataset.go; if (go === 'help') return; if (go === 'leavewait') S.tab = 'leave'; else { S.tab = 'tasks'; S.who = go === 'teamlate' ? 'team' : go === 'today' || go === 'late' ? go : 'mine'; } draw(); });
    const sum = root.querySelector('[data-sum]');
    if (sum) sum.ontoggle = async () => { if (!sum.open || S.sum) return;
      try { S.sum = await rpc('ruh_task_summary', { p_real: viewReal() }); } catch (e) { S.sum = []; toast(String(e.message || e), true); } draw(); };
  };
  const loadMore = async () => {
    try { S.more = await rpc('ruh_tasks_more', { p_real: viewReal() }); } catch (e) { S.more = S.more || { requests: [] }; toast(String(e.message || e), true); }
    if (S.tab === 'more' && !S.open && !S.form) draw();
  };
  const load = async () => {
    try { S.d = await rpc('ruh_tasks_home', { p_real: viewReal() }); LS.put('ruh.tasks', S.d); } catch (e) { if (!S.d) toast(String(e.message || e), true); }
    LIVE = !!(S.d && S.d.me && S.d.me.live);   // the server says if Tasks saves are real for me
    if (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) draw();
  };
  draw(); load();
  // smart refresh: every 20 s while this screen is open and nobody is typing
  const timer = setInterval(() => { if (!root.querySelector('#tkh')) return clearInterval(timer); if (!S.form) { load(); if (S.tab === 'more') loadMore(); } }, 20000);
}
