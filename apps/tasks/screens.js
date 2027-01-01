// Task & Calendar (rulebook "Rulebook – Task & Calendar"; server build 30 Nov 2026 night, parallel run = TEST).
// My day · Tasks · Calendar (meetings, holidays) · Leave. One read (ruh_tasks_home), saves through save().
// Levels come from Master Links (App Levels → Tasks). Viewers only look. No Google invite / morning mail until switch day.
import { rpc, fn } from '../../shared/auth.js';
import { softly, softSet } from '../../shared/soft.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu, stats } from '../../shared/clean.js';
import { navHtml, icon } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtName, fmtMonth, fmtDay, fmtTime, plural } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';
import { score } from '../../shared/find.js';
import { micBtn } from '../../shared/mic.js';
import { lightbox } from '../../shared/photo.js';
import { putFile, signedUrl } from '../../shared/storage.js';
import { MAX_PHOTOS, VOICE_MS, pickPhotos, clipImages, shrink, record } from './attach.js';
import { hub } from './hub.js';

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
    whatNeed: 'What do you need?', askCancel: 'Ask to cancel', cancelAsked: 'Cancel asked', summary: 'Morning summary', notSent: 'Not sent in TEST', notSentR: 'Not sent yet',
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
    whatNeed: 'आपको क्या चाहिए?', askCancel: 'रद्द करने को कहें', cancelAsked: 'रद्द माँगा', summary: 'सुबह का सारांश', notSent: 'TEST में नहीं भेजा', notSentR: 'अभी नहीं भेजा',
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
    whatNeed: 'আপনার কী দরকার?', askCancel: 'বাতিল করতে বলুন', cancelAsked: 'বাতিল চাওয়া', summary: 'সকালের সারাংশ', notSent: 'TEST-এ পাঠানো হয়নি', notSentR: 'এখনও পাঠানো হয়নি',
    soon: 'আসছে', past: 'পুরনো', reopen: 'আবার খুলুন', headTold: 'প্রধানকে জানানো', gmTold: 'GM-কে জানানো', invites: 'আমন্ত্রণ (আটকে)', settings: 'সেটিং',
    h3: 'সেই কাজ দেখতে সংখ্যা ছুঁয়ে দিন।', h4: 'দিন দেখতে ছুঁয়ে দিন। নতুন মিটিং: নাম, দিন, সময়, লোক।',
    h5: 'কাজ লিখুন, ব্যক্তি আর দিন বাছুন। চেকলিস্টে ধাপ যোগ করুন।', h6: 'কী ভুল বাছুন, সঠিক তথ্য দিন, পাঠান। সুপার অ্যাডমিন মঞ্জুর করবেন।',
    h7: 'অনুরোধ সুপার অ্যাডমিনের কাছে থাকে। নিজেরটা ফিরিয়ে নিতে পারেন।', more: 'আরও', reqs: 'অনুরোধ', pending: 'অপেক্ষা', activity: 'কাজকর্ম', people: 'লোক', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন',
    inGoogle: 'Google অ্যাপে বদলান', inPractice: 'অনুশীলনের: বদলাতে Practice বাছুন', google: 'Google অ্যাপ', fTitle: 'নাম', fNotes: 'নোট', fOther: 'অন্য', reasonW: 'কারণ', search: 'খুঁজুন',
    dept: 'বিভাগ', filter: 'ফিল্টার', clear: 'মুছুন', offP: 'বন্ধ', fixSent: 'মঞ্জুরির জন্য পাঠানো', wday: 'দিন', dom: 'মাসের তারিখ', prev: 'আগে', next: 'পরে', wk: ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি'] },
};
// Google parity words (1 Dec 10:30): notes, meeting types, leave reasons, sort, calendar filters, checks, settings
const W2 = {
  en: { notes: 'Notes', kind: 'Type', tidy: 'Tidy up', tidyWait: 'Tidying…', tidied: 'Cleaned up', useThis: 'Use this', keepMine: 'Keep mine', noAi: 'AI is not set up yet', aiFail: 'Could not tidy — try again', sayFirst: 'Speak or write something first', Meeting: 'Meeting', Visit: 'Visit', Shoot: 'Shoot', Other: 'Other', Sick: 'Sick', Personal: 'Personal', Family: 'Family', Festival: 'Festival',
    sort: 'Sort', sDue: 'Due first', sNew: 'Newest', sOld: 'Oldest', sUrg: 'Urgent first', sAz: 'A–Z', month: 'Month', list: 'List', whose: 'Whose calendar?', everyone: 'Everyone',
    made: 'Made by', changed: 'Last change', checks: 'Checks', askChange: 'Ask to change', time: 'Time', allDay: 'All day', newL: 'Leave', fDate: 'Date', fPlace: 'Place', fCancel: 'Cancel meeting',
    open: 'Open', priv2: 'Private', pub: 'Open to all', login: 'Last sign-in', locked: 'Locked', tasksF: 'Tasks', hol: 'Holiday', by: 'by', asks: 'asks' },
  hi: { notes: 'नोट', kind: 'प्रकार', tidy: 'ठीक करें', tidyWait: 'ठीक हो रहा…', tidied: 'साफ़ किया', useThis: 'यह लें', keepMine: 'मेरा रखें', noAi: 'AI अभी सेट नहीं है', aiFail: 'ठीक नहीं हुआ — फिर करें', sayFirst: 'पहले बोलें या लिखें', Meeting: 'मीटिंग', Visit: 'विज़िट', Shoot: 'शूट', Other: 'अन्य', Sick: 'बीमार', Personal: 'निजी', Family: 'परिवार', Festival: 'त्योहार',
    sort: 'क्रम', sDue: 'पहले वाले', sNew: 'सबसे नया', sOld: 'सबसे पुराना', sUrg: 'ज़रूरी पहले', sAz: 'A–Z', month: 'महीना', list: 'सूची', whose: 'किसका कैलेंडर?', everyone: 'सब लोग',
    made: 'किसने बनाया', changed: 'आख़िरी बदलाव', checks: 'जाँच', askChange: 'बदलाव माँगें', time: 'समय', allDay: 'पूरा दिन', newL: 'छुट्टी', fDate: 'दिन', fPlace: 'जगह', fCancel: 'मीटिंग रद्द',
    open: 'खोलें', priv2: 'निजी', pub: 'सबको दिखाएँ', login: 'आख़िरी साइन इन', locked: 'लॉक', tasksF: 'काम', hol: 'छुट्टी का दिन', by: '', asks: 'ने माँगा' },
  bn: { notes: 'নোট', kind: 'ধরন', tidy: 'ঠিক করুন', tidyWait: 'ঠিক হচ্ছে…', tidied: 'পরিষ্কার হয়েছে', useThis: 'এটা নিন', keepMine: 'আমারটা রাখুন', noAi: 'AI এখনো সেট নেই', aiFail: 'ঠিক হয়নি — আবার করুন', sayFirst: 'আগে বলুন বা লিখুন', Meeting: 'মিটিং', Visit: 'ভিজিট', Shoot: 'শুট', Other: 'অন্য', Sick: 'অসুস্থ', Personal: 'ব্যক্তিগত', Family: 'পরিবার', Festival: 'উৎসব',
    sort: 'ক্রম', sDue: 'আগে যাদের', sNew: 'সবচেয়ে নতুন', sOld: 'সবচেয়ে পুরনো', sUrg: 'জরুরি আগে', sAz: 'A–Z', month: 'মাস', list: 'তালিকা', whose: 'কার ক্যালেন্ডার?', everyone: 'সবাই',
    made: 'কে বানালেন', changed: 'শেষ বদল', checks: 'চেক', askChange: 'বদল চান', time: 'সময়', allDay: 'সারাদিন', newL: 'ছুটি', fDate: 'দিন', fPlace: 'জায়গা', fCancel: 'মিটিং বাতিল',
    open: 'খুলুন', priv2: 'ব্যক্তিগত', pub: 'সবাইকে দেখান', login: 'শেষ সাইন ইন', locked: 'লক', tasksF: 'কাজ', hol: 'ছুটির দিন', by: '', asks: 'চেয়েছেন' } };
for (const k of Object.keys(W2)) Object.assign(W[k], W2[k]);
const L = pick(W);
// Colour labels (10 Dec): a small set of colours staff can put on a task or meeting
const COLS = { '': '', red: 'var(--red)', amber: 'var(--amber)', green: 'var(--green)', blue: '#1F6FEB', purple: '#7C3AED', grey: '#6B7280' };
const CWL = { en: { colour: 'Colour', cNone: 'None', red: 'Red', amber: 'Amber', green: 'Green', blue: 'Blue', purple: 'Purple', grey: 'Grey' },
  hi: { colour: 'रंग', cNone: 'कोई नहीं', red: 'लाल', amber: 'भूरा', green: 'हरा', blue: 'नीला', purple: 'बैंगनी', grey: 'स्लेटी' },
  bn: { colour: 'রং', cNone: 'কিছু না', red: 'লাল', amber: 'বাদামি', green: 'সবুজ', blue: 'নীল', purple: 'বেগুনি', grey: 'ধূসর' } };
for (const k of Object.keys(CWL)) Object.assign(W[k], CWL[k]);
const colName = (c) => L(c ? c : 'cNone');
const colDot = (c) => (c && COLS[c] ? `<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${COLS[c]};margin-right:5px;vertical-align:0;flex:none" aria-hidden="true"></i>` : '');
const colChips = (sel, attr) => `<div class="lk-seg scroll-x">${Object.keys(COLS).map((c) => `<button type="button" class="chip${(sel || '') === c ? ' on' : ''}" ${attr}="${c}" aria-pressed="${(sel || '') === c}"><i style="display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:-1px;margin-right:5px;background:${COLS[c] || 'transparent'};box-shadow:${c ? 'none' : 'inset 0 0 0 1.5px var(--sand)'}"></i>${esc(colName(c))}</button>`).join('')}</div>`;
// Reminders (10 Dec): a phone alert before a task's day or a meeting's time (goes to people who turned alerts on)
const REM_M = [['', 'cNone'], ['0', 'remAt'], ['10', 'rem10'], ['30', 'rem30'], ['60', 'rem1h'], ['1440', 'rem1day']];
const REM_T = [['', 'cNone'], ['day', 'remDay'], ['before', 'remBefore']];
const RWL = { en: { remind: 'Remind', remDay: 'On the day', remBefore: 'Day before', remAt: 'At time', rem10: '10 min before', rem30: '30 min before', rem1h: '1 hour before', rem1day: '1 day before' },
  hi: { remind: 'याद दिलाएँ', remDay: 'उसी दिन', remBefore: 'एक दिन पहले', remAt: 'समय पर', rem10: '10 मिनट पहले', rem30: '30 मिनट पहले', rem1h: '1 घंटा पहले', rem1day: '1 दिन पहले' },
  bn: { remind: 'মনে করান', remDay: 'সেই দিন', remBefore: 'এক দিন আগে', remAt: 'সময়ে', rem10: '১০ মিনিট আগে', rem30: '৩০ মিনিট আগে', rem1h: '১ ঘণ্টা আগে', rem1day: '১ দিন আগে' } };
for (const k of Object.keys(RWL)) Object.assign(W[k], RWL[k]);
// Insights (18 Dec, premium redesign phase-1): a weekly picture + per-person on-time — leaders / Super Admin, read-only
const W3 = {
  en: { insights: 'Insights', insSub: 'Your week at a glance', thisWeek: 'This week', givenW: 'Given', doneW: 'Done', slipping: 'Slipping',
    doneEachDay: 'Done each day', attention: 'Worth your attention', speed: 'Speed', avgDays: 'avg days to done', onTime: 'on time',
    scoreboard: 'On-time scoreboard', openN: 'open', blocked: 'stuck', overloaded: 'carrying the most', flowing: 'Work is flowing', allClear: 'All clear this week.', noData: 'Not enough finished tasks yet.' },
  hi: { insights: 'एक नज़र', insSub: 'आपका हफ़्ता एक नज़र में', thisWeek: 'इस हफ़्ते', givenW: 'दिए', doneW: 'पूरे', slipping: 'पिछड़ रहे',
    doneEachDay: 'हर दिन पूरे', attention: 'ध्यान देने योग्य', speed: 'रफ़्तार', avgDays: 'औसत दिन में पूरा', onTime: 'समय पर',
    scoreboard: 'समय-पर स्कोरबोर्ड', openN: 'खुले', blocked: 'अटका', overloaded: 'सबसे ज़्यादा काम', flowing: 'काम अच्छी तरह चल रहा', allClear: 'इस हफ़्ते सब ठीक।', noData: 'अभी पर्याप्त पूरे काम नहीं।' },
  bn: { insights: 'এক নজরে', insSub: 'আপনার সপ্তাহ এক নজরে', thisWeek: 'এই সপ্তাহ', givenW: 'দেওয়া', doneW: 'শেষ', slipping: 'পিছিয়ে',
    doneEachDay: 'প্রতিদিন শেষ', attention: 'নজর দেওয়ার মতো', speed: 'গতি', avgDays: 'গড়ে দিনে শেষ', onTime: 'সময়ে',
    scoreboard: 'সময়-মতো স্কোরবোর্ড', openN: 'খোলা', blocked: 'আটকে', overloaded: 'সবচেয়ে বেশি কাজ', flowing: 'কাজ ভালো চলছে', allClear: 'এই সপ্তাহে সব ঠিক।', noData: 'এখনও যথেষ্ট শেষ কাজ নেই।' } };
for (const k of Object.keys(W3)) Object.assign(W[k], W3[k]);
// Attachments on a task (18 Dec, phase-2): photo + voice note, via the existing note door (kind Photo/Voice)
const W4 = {
  en: { addPhoto: 'Photo', addVoice: 'Voice', recording: 'Recording…', stopRec: 'Stop', sending: 'Sending…', micNo: 'Mic not available', upFail: 'Could not send', playVoice: 'Voice note' },
  hi: { addPhoto: 'फोटो', addVoice: 'आवाज़', recording: 'रिकॉर्ड हो रहा…', stopRec: 'रोकें', sending: 'भेज रहा…', micNo: 'माइक नहीं है', upFail: 'भेज नहीं सका', playVoice: 'आवाज़ नोट' },
  bn: { addPhoto: 'ছবি', addVoice: 'ভয়েস', recording: 'রেকর্ড হচ্ছে…', stopRec: 'থামান', sending: 'পাঠানো হচ্ছে…', micNo: 'মাইক নেই', upFail: 'পাঠানো গেল না', playVoice: 'ভয়েস নোট' } };
for (const k of Object.keys(W4)) Object.assign(W[k], W4[k]);
// 24 Dec: many photos (camera / files / paste), 1-minute voice, on the new-task form too; the archive shows a task's files
const W5 = {
  en: { atCam: 'Camera', atPick: 'Photos', atPaste: 'You can also paste a screenshot.', atMax: 'Only 10 photos on one task', atHead: 'Photos and voice', atFiles: 'Files', atLockOn: 'Files lock on', atLocked: 'Files locked', atDel: 'Remove' },
  hi: { atCam: 'कैमरा', atPick: 'फोटो चुनें', atPaste: 'स्क्रीनशॉट पेस्ट भी कर सकते हैं।', atMax: 'एक काम पर सिर्फ़ 10 फोटो', atHead: 'फोटो और आवाज़', atFiles: 'फ़ाइलें', atLockOn: 'फ़ाइलें बंद होंगी', atLocked: 'फ़ाइलें बंद', atDel: 'हटाएँ' },
  bn: { atCam: 'ক্যামেরা', atPick: 'ছবি বাছুন', atPaste: 'স্ক্রিনশট পেস্টও করতে পারেন।', atMax: 'এক কাজে মাত্র 10টি ছবি', atHead: 'ছবি ও ভয়েস', atFiles: 'ফাইল', atLockOn: 'ফাইল বন্ধ হবে', atLocked: 'ফাইল বন্ধ', atDel: 'সরান' } };
for (const k of Object.keys(W5)) Object.assign(W[k], W5[k]);
const remChips = (sel, attr, kind) => `<div class="lk-seg scroll-x">${(kind === 'task' ? REM_T : REM_M).map(([v, w]) => `<button type="button" class="chip${(sel || '') === v ? ' on' : ''}" ${attr}="${v}" aria-pressed="${(sel || '') === v}">${esc(L(w))}</button>`).join('')}</div>`;
const nDays = (n) => `${fmtNum(n)} ${Number(n) === 1 && L('days') === 'days' ? 'day' : L('days')}`;   // "1 day" (Hindi / Bengali use one word)
// Look (Ruh Look Spec 1 Dec 2026, L6): screen only. Page head = title + the one main button (top-right on PC, sticky bottom on phone),
// one compact row of choices, list = name + one grey line + one chip, light skeleton while loading, empty = one short line.
const LOOK = `main.lk{max-width:1100px!important;padding:16px!important}
.lk-h{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}.lk-h>div{min-width:0}
.lk-h h2{font-size:20px;font-weight:600;overflow-wrap:anywhere}.lk-h small{display:block;color:var(--mute);font-size:13px}
.lk-h .btn-main{flex:none;min-height:40px;padding:0 20px}
.lk-seg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 28px 2px 2px}.lk-seg::-webkit-scrollbar{display:none}
.lk-seg .chip{flex:none;min-height:34px;background:var(--card);box-shadow:inset 0 0 0 1px var(--sand)}.lk-seg .chip.on{background:var(--maroon);color:var(--on-brand);box-shadow:none}
.lk-sec{font-size:13px;font-weight:600;color:var(--mute);margin:6px 2px 0}
.lk-empty{text-align:center;padding:28px 16px;color:var(--mute)}
.lk-sk{height:62px;border-radius:var(--r);background:linear-gradient(90deg,var(--card) 0,var(--ivory) 50%,var(--card) 100%);background-size:200% 100%;animation:lk-sk 1.2s linear infinite;box-shadow:var(--shadow)}
@keyframes lk-sk{from{background-position:200% 0}to{background-position:-200% 0}}
.lk-ic{width:36px;height:36px;border-radius:12px;background:var(--maroon-soft);color:var(--maroon);display:grid;place-items:center;flex:none}.lk-ic .ic{color:var(--maroon)!important}
.lk-ic.s{width:28px;height:28px;border-radius:9px}.lk-ic.red{background:var(--red-soft);color:var(--red)}.lk-ic.green{background:var(--green-soft);color:var(--green)}.lk-ic.red .ic{color:var(--red)!important}.lk-ic.green .ic{color:var(--green)!important}
.lk-hd{display:flex;align-items:center;gap:10px}
.lc[data-pc] .lc-1>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 0}.lk-l2{display:flex;align-items:center;gap:8px;min-width:0}.lk-l2>.lc-2{flex:1;min-width:0}.lk-l2>button{flex:none}
button.lk-q{background:var(--card);color:var(--maroon);box-shadow:inset 0 0 0 1px var(--sand);min-height:34px;padding:0 14px;white-space:nowrap}.lk-wrap{display:flex;flex-wrap:wrap;gap:6px}.lk-wrap .chip{min-height:38px}
.lk-back{justify-self:start;min-height:36px;padding:0 8px;color:var(--mute)}
.lk-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);min-width:0}.lk-row:last-child{border-bottom:0}
.lk-row>span:not(.lk-ic){flex:1;min-width:0;overflow-wrap:anywhere}.lk-row small{color:var(--mute);font-size:13px}.lk-row .ic{color:var(--gold);flex:none}
button.lk-row{width:100%;border-radius:0;text-align:left;color:var(--ink);font-weight:400;min-height:44px;padding:10px 0}
.lk-box{width:22px;height:22px;flex:none;border-radius:6px;box-shadow:inset 0 0 0 1.5px var(--sand);display:grid;place-items:center;color:var(--on-brand)}.lk-box.on{background:var(--green);box-shadow:none}
.lk .lc-1>b,.lk .lc-1>.lc-t{flex:1;min-width:0;overflow-wrap:anywhere}.lk .lc-2 .ic{vertical-align:-2px}
.lk-foot{display:flex;justify-content:flex-end;gap:8px;padding-top:4px}.lk-foot>button:not(.btn-main){flex:none}
.lk .card{display:grid;gap:10px}.lk .card>*{min-width:0}.lk .card>h3{font-size:16px}
.lk button.card.lk-row{display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:var(--r);border-bottom:0}
.lk-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.lk-cal small{color:var(--mute);font-size:12px;padding:4px 0}
.lk-cal button{min-height:46px;padding:4px 0;border-radius:10px;color:var(--ink);font-weight:500;display:grid;place-items:center;gap:2px;align-content:center}
.lk-cal button.td{box-shadow:inset 0 0 0 1.5px var(--maroon)}.lk-cal button.on{background:var(--maroon);color:var(--on-brand)}
.lk-dots{display:flex;gap:3px;height:6px}.lk-dots i{width:6px;height:6px;border-radius:50%;background:var(--maroon)}.lk-dots i.h{background:var(--gold)}.lk-dots i.o{background:var(--green)}
.lk-cal button.on .lk-dots i{background:var(--card)}
.lk-mon{display:flex;align-items:center;justify-content:space-between}.lk-mon b{font-size:16px}.lk-mon button{min-width:44px;padding:0;font-size:20px}
@media (max-width:899px){.lk-h .btn-main{position:fixed;left:16px;right:16px;bottom:calc(70px + env(safe-area-inset-bottom));z-index:5;min-height:48px;font-size:15px}
body:has(.lk-h .btn-main) main.lk{padding-bottom:calc(190px + env(safe-area-inset-bottom))!important}body:has(.lk-h .btn-main) .rp-btn.rp-float{bottom:calc(128px + env(safe-area-inset-bottom))}
.lk-foot{position:sticky;bottom:calc(68px + env(safe-area-inset-bottom));background:var(--card);padding:8px 0;z-index:3}.lk-foot .btn-main{flex:1;min-height:48px}}
/* premium lift (v424) — enhances existing classes only, no markup change */
.lk-h h2{letter-spacing:-.02em;font-weight:650}
.lk .card{border:1px solid var(--line)}
.lk-sec{display:flex;align-items:center;gap:8px}
.lk-sec::before{content:"";width:3px;height:13px;border-radius:2px;background:var(--gold);display:inline-block;flex:none}
.lk-stats{gap:10px}
.lk-stats .stat{position:relative;overflow:hidden;border:1px solid var(--line);padding-left:15px}
.lk-stats .stat::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--sand)}
.lk-stats .stat.red::before{background:var(--red)}.lk-stats .stat.amber::before{background:var(--amber)}.lk-stats .stat.green::before{background:var(--green)}
.lk-stats .stat b{font-size:22px;letter-spacing:-.01em}
/* insights screen */
.ins-k{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.ins-k .kk{background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:12px;position:relative;overflow:hidden}
.ins-k .kk::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--sand)}
.ins-k .kk.red::before{background:var(--red)}.ins-k .kk.green::before{background:var(--green)}
.ins-k .kn{font:700 22px/1 var(--sans);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ins-k .kn.red{color:var(--red)}.ins-k .kn.green{color:var(--green)}
.ins-k .kl{font-size:11px;color:var(--mute);margin-top:4px;line-height:1.25}
.ins-spark{display:flex;align-items:flex-end;gap:5px;height:46px;margin-top:10px}
.ins-spark i{flex:1;background:linear-gradient(180deg,var(--maroon-2),var(--maroon));border-radius:4px 4px 2px 2px;min-height:3px;opacity:.9}
.ins-spark i.td{outline:2px solid var(--gold);outline-offset:1px}
.ins-sl{display:flex;justify-content:space-between;font-size:10px;color:var(--mute);margin-top:4px}
.ins-flag{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-top:1px solid var(--line);font-size:13px;line-height:1.4}
.ins-flag:first-of-type{border-top:0}
.ins-flag .fi{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;flex:none}
.ins-fi-red{background:var(--red-soft);color:var(--red)}.ins-fi-amber{background:var(--amber-soft);color:var(--amber)}.ins-fi-green{background:var(--green-soft);color:var(--green)}
.ins-p{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}
.ins-p:first-of-type{border-top:0}
.ins-rank{width:20px;text-align:center;font-weight:700;color:var(--mute);flex:none;font-variant-numeric:tabular-nums}
.ins-av{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--on-brand);font-weight:700;font-size:14px;flex:none}
.ins-pm{flex:1;min-width:0}
.ins-pn{display:block;font-weight:600;font-size:14px;overflow-wrap:anywhere}
.ins-ps{display:block;font-size:12px;color:var(--mute);margin-top:1px}
.ins-ot{text-align:right;flex:none}
.ins-ot b{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.ins-ot small{display:block;font-size:10px;color:var(--mute)}
.ins-bar{height:6px;border-radius:6px;background:var(--sand);overflow:hidden;display:flex;margin-top:9px}
.ins-bar i{height:100%}
.tk-thumb{width:130px;max-width:62%;height:auto;border-radius:12px;box-shadow:var(--shadow);cursor:pointer;display:block;margin:2px 0 2px;background:var(--sand);min-height:44px}
.tk-att{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0}.tk-ai{position:relative;display:inline-flex;align-items:center}.tk-ai img{width:72px;height:72px;object-fit:cover;border-radius:10px;background:var(--sand)}
.tk-ai>button[data-attdel]{position:absolute;top:-8px;right:-8px;width:26px;height:26px;min-height:0;border-radius:50%;padding:0;line-height:1;background:var(--card);box-shadow:var(--shadow)}.tk-av>button[data-attdel]{position:static;margin-left:4px}
.tk-af{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}`;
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
  const ppl = (sel = '', only) => D().people.filter((p) => !only || p.a || String(p.u).toLowerCase() === String(sel).toLowerCase()).map((p) => `<option value="${esc(p.u)}"${String(p.u).toLowerCase() === String(sel).toLowerCase() ? ' selected' : ''}>${esc(p.n)}</option>`).join('');

  // voice hub (18 Dec): speak tasks, check, send; "given by me"; stuck — its own file, wired in below
  const HB = hub({ S, D, L, root, person, ppl, viewer, head, hd, tile, empty, taskRow: (t) => taskRow(t), draw: () => draw(), load: () => load() });
  const taskRow = (t) => listCard({ attr: ` data-open="${esc(t.id)}"`,
    title: `${tile(t.status === 'Done' ? 'check' : t.late ? 'alert' : t.pri === 'Urgent' ? 'flag' : t.status === 'Working' ? 'clock' : 'list', t.status === 'Done' ? 'green' : t.late || t.pri === 'Urgent' ? 'red' : '')}<button class="lc-t" data-open="${esc(t.id)}">${colDot(t.colour)}${esc(t.title)}</button>`,
    // one chip: late (red) › urgent (red) › status
    status: t.stuck && t.status !== 'Done' ? HB.stuckChip() : t.late && t.status !== 'Done' ? statusChip(`${L('late')} · ${nDays(t.late)}`, 'red') : t.pri === 'Urgent' && t.status !== 'Done' ? statusChip(L('urgent'), 'red')
      : statusChip(stName(t.status), t.status === 'Done' ? 'green' : t.status === 'Working' ? 'amber' : ''),
    sub: dots(esc(person(t.to) + (t.via ? ' → ' + t.via : '')), t.due ? esc(fmtDate(t.due)) : '', t.gate ? esc(HB.gateName(t.gate)) : '', t.status !== 'Done' && t.late >= 3 ? esc(L('gmTold')) : t.status !== 'Done' && t.late >= 2 ? esc(L('headTold')) : '', t.check.length ? `${icon('check', 12)} ${t.check.filter((c) => c.d).length}/${t.check.length}` : '',
      (t.log || []).filter((u) => u.type === 'Note' || u.type === 'Help').length ? `${icon('edit', 12)} ${fmtNum((t.log || []).filter((u) => u.type === 'Note' || u.type === 'Help').length)}` : '', t.repeat ? esc(L(String(t.repeat).toLowerCase())) : '', t.remind ? icon('bell', 12) : '', t.private ? esc(L('priv')) : '', t.app && t.app !== 'Tasks' ? esc(t.app) : '', t.test ? esc(L('test')) : '') });

  const helpOf = (t) => (t.help || []).filter((h) => String(h.to).toLowerCase() === String(D().me.username || '').toLowerCase());
  // late work goes up: day 2 the Head, day 3 GM / Owner
  const upLate = () => { const d = D(); return d.me.top ? d.tasks.filter((t) => t.late >= 3 && !isMine(t))
    : (d.me.heads || []).length ? d.tasks.filter((t) => t.late >= 2 && !isMine(t) && (d.me.heads || []).includes(t.dept)) : []; };
  // ---- Insights (premium phase-1, read-only, client-side over the tasks already loaded) ----
  const canSee = () => { const m = D().me || {}; return !!(m.sa || m.owner || m.top || m.leader || (m.heads || []).length); };
  const dnum = (s) => String(s || '').slice(0, 10);
  const avc = (u) => { const AV = ['#8a4fb0', '#2E7D4F', '#b4792b', '#3C6E9C', '#84283B', '#7C3AED', '#1F6FEB']; let h = 0; const s = String(u || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return AV[h % AV.length]; };
  const inits = (nm) => { const p = String(nm || '').trim().split(/\s+/); return (((p[0] || '')[0] || '') + ((p[1] || '')[0] || '')).toUpperCase() || '?'; };
  const insightsHtml = () => {
    const d = D(), today = d.today, tasks = (d.tasks || []).concat(d.done_recent || []);
    const days = []; for (let i = 6; i >= 0; i--) days.push(new Date(Date.parse(today + 'T00:00:00Z') - i * 864e5).toISOString().slice(0, 10));
    const wk0 = days[0], inWk = (k) => k && k >= wk0 && k <= today;
    const doneAt = (t) => t.status === 'Done' ? dnum(t.done_at || t.upd_at || t.at) : '';
    const notDone = (t) => t.status !== 'Done';
    const given = tasks.filter((t) => inWk(dnum(t.at)));
    const doneWk = tasks.filter((t) => t.status === 'Done' && inWk(doneAt(t)));
    const slipping = tasks.filter((t) => notDone(t) && (t.late || t.stuck));
    const perDay = days.map((k) => tasks.filter((t) => t.status === 'Done' && doneAt(t) === k).length);
    const mx = Math.max(1, ...perDay);
    const doneDue = tasks.filter((t) => t.status === 'Done' && t.due && doneAt(t));
    const onTime = doneDue.filter((t) => doneAt(t) <= t.due).length;
    const otPct = doneDue.length ? Math.round(onTime * 100 / doneDue.length) : null;
    const spans = doneDue.map((t) => Math.round((Date.parse(doneAt(t) + 'T00:00:00Z') - Date.parse(dnum(t.at) + 'T00:00:00Z')) / 864e5)).filter((n) => !isNaN(n) && n >= 0);
    const speed = spans.length ? spans.reduce((a, b) => a + b, 0) / spans.length : null;
    const byP = {};
    tasks.forEach((t) => { const u = String(t.to || '').toLowerCase(); if (!u) return; const P = (byP[u] = byP[u] || { u: t.to, open: 0, stuck: 0, done: 0, due: 0, ot: 0 });
      if (t.status === 'Done') { P.done++; if (t.due && doneAt(t)) { P.due++; if (doneAt(t) <= t.due) P.ot++; } } else { P.open++; if (t.stuck) P.stuck++; } });
    const ppl2 = Object.values(byP).map((P) => ({ ...P, pct: P.due ? Math.round(P.ot * 100 / P.due) : null }))
      .sort((a, b) => (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct) || b.done - a.done);
    const medal = (i) => ['🥇', '🥈', '🥉'][i] || String(i + 1);
    const flags = [];
    tasks.filter((t) => t.stuck && notDone(t)).slice(0, 3).forEach((t) => flags.push(['red', `<b>${esc(person(t.to))}</b> ${esc(L('blocked'))} — ${esc(t.title)}`]));
    const over = ppl2.filter((P) => P.open >= 4).sort((a, b) => b.open - a.open)[0];
    if (over) flags.push(['amber', `<b>${esc(person(over.u))}</b> ${esc(L('overloaded'))} — ${fmtNum(over.open)} ${esc(L('openN'))}${over.stuck ? ` · ${fmtNum(over.stuck)} ${esc(L('blocked'))}` : ''}`]);
    if (doneWk.length && doneWk.length >= Math.max(1, given.length) * 0.6) flags.push(['green', `<b>${esc(L('flowing'))}</b> — ${fmtNum(doneWk.length)} ${esc(String(L('doneW')).toLowerCase())} ${esc(String(L('thisWeek')).toLowerCase())}`]);
    const fiCls = { red: 'ins-fi-red', amber: 'ins-fi-amber', green: 'ins-fi-green' }, fIc = { red: 'alert', amber: 'flag', green: 'check' };
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button>
      ${head(L('insights'), esc(dots(L('insSub'), fmtDate(wk0) + ' – ' + fmtDate(today))), '')}
      <div class="ins-k">
        <div class="kk"><div class="kn">${fmtNum(given.length)}</div><div class="kl">${esc(L('givenW'))}</div></div>
        <div class="kk green"><div class="kn green">${fmtNum(doneWk.length)}</div><div class="kl">${esc(L('doneW'))}</div></div>
        <div class="kk${slipping.length ? ' red' : ''}"><div class="kn${slipping.length ? ' red' : ''}">${fmtNum(slipping.length)}</div><div class="kl">${esc(L('slipping'))}</div></div>
      </div>
      <section class="card">${hd('chart', L('doneEachDay'))}
        <div class="ins-spark">${perDay.map((n, i) => `<i class="${days[i] === today ? 'td' : ''}" style="height:${Math.round(n / mx * 100)}%" title="${esc(fmtDate(days[i]))}: ${fmtNum(n)}"></i>`).join('')}</div>
        <div class="ins-sl"><span>${esc(fmtDate(wk0))}</span><span>${esc(L('today'))}</span></div>
        ${otPct != null ? `<p class="label" style="margin:10px 0 0"><b style="color:var(--ink)">${fmtNum(otPct)}%</b> ${esc(L('onTime'))}${speed != null ? ` · ${esc(L('speed'))} ${speed.toFixed(1)} ${esc(L('avgDays'))}` : ''}</p>` : ''}
      </section>
      <section class="card">${hd('flag', L('attention'))}
        ${flags.length ? flags.map(([tone, txt]) => `<div class="ins-flag"><span class="fi ${fiCls[tone]}">${icon(fIc[tone], 14)}</span><span>${txt}</span></div>`).join('') : `<p class="muted" style="margin:0">${esc(L('allClear'))}</p>`}
      </section>
      <section class="card">${hd('users', L('scoreboard'))}
        ${ppl2.length ? ppl2.map((P, i) => { const pct = P.pct, g = pct == null ? 0 : pct, r = pct == null ? 0 : 100 - pct;
          return `<div class="ins-p"><span class="ins-rank">${medal(i)}</span>
            <span class="ins-av" style="background:${avc(P.u)}">${esc(inits(person(P.u)))}</span>
            <span class="ins-pm"><span class="ins-pn">${esc(person(P.u))}</span><span class="ins-ps">${esc(dots(fmtNum(P.open) + ' ' + L('openN'), P.stuck ? fmtNum(P.stuck) + ' ' + L('blocked') : '', fmtNum(P.done) + ' ' + String(L('doneW')).toLowerCase()))}</span>
              ${pct != null ? `<span class="ins-bar"><i style="width:${g}%;background:var(--green)"></i><i style="width:${r}%;background:var(--red)"></i></span>` : ''}</span>
            <span class="ins-ot">${pct != null ? `<b class="${pct >= 80 ? 'green' : pct < 50 ? 'red' : ''}">${fmtNum(pct)}%</b><small>${esc(L('onTime'))}</small>` : '<small>—</small>'}</span></div>`; }).join('')
          : `<p class="muted" style="margin:0">${esc(L('noData'))}</p>`}
      </section>`;
  };

  const dayHtml = () => {
    const d = D(), today = d.today;
    const mine = d.tasks.filter((t) => isMine(t) && t.status !== 'Done');
    const dueToday = mine.filter((t) => t.due === today), late = mine.filter((t) => t.late);
    const meets = d.events.filter((e) => e.date === today && e.status !== 'Cancelled' && e.mine);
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
    // 20 Dec (Ankit: fewer buttons): "+ meeting" and "+ leave" sit behind ⋯ beside New task (both are also on Calendar)
    return `${head(L('day'), esc(dots(fmtDate(today), line)), viewer() ? '' : `<button class="btn-main" data-new>${esc(L('newT'))}</button>` + menu('day', [{ label: '+ ' + L('meet1'), attr: 'data-newm' }, { label: '+ ' + L('newL'), attr: 'data-lgo' }]))}${sums}
      ${canSee() ? `<button class="card lk-row" data-ins>${tile('chart')}<span><b style="font-weight:600">${esc(L('insights'))}</b><br><small>${esc(L('insSub'))}</small></span></button>` : ''}${HB.dayBar()}
      ${agenda ? `<section class="card">${hd('clock', L('today'))}<div>${agenda}</div></section>` : ''}
      ${d.me.sa && d.me.checks ? `<button class="card lk-row" data-tab="more" style="color:var(--red)">${tile('alert', 'red')}<span>${esc(L('checks'))} · ${fmtNum(d.me.checks)}</span></button>` : ''}
      ${help.map((t) => helpOf(t).map((h) => `<button class="card lk-row" data-open="${esc(t.id)}">${tile('users')}<span><b style="font-weight:500">${esc(t.title)}</b><br><small>${esc(person(h.by))}: “${esc(h.msg || '')}”</small></span></button>`).join('')).join('')}
      ${list.filter((t) => !help.includes(t)).length ? list.filter((t) => !help.includes(t)).map(taskRow).join('') : help.length ? '' : empty(L('wellDone'))}${up.length ? `<div class="lk-sec">${esc(L('teamLate'))}</div>${up.map(taskRow).join('')}` : ''}
      ${howTo(esc(L('h3')))}
      ${D().me.sa ? `<details class="card" data-sum data-k="sum"><summary class="lk-hd" style="cursor:pointer">${tile('clock', '', 16)}<b style="flex:1">${esc(L('summary'))}</b> ${statusChip(L(viewReal() ? 'notSentR' : 'notSent'), 'amber')}</summary>
        ${S.sum ? S.sum.map((x) => `<div class="lk-row" style="align-items:flex-start">${tile('user')}<span><b style="font-weight:500">${esc(x.n || person(x.u))}</b><br><small>${esc(dots( x.today ? plural(x.today, L('task1'), L('tasksN')) : '', x.meet ? plural(x.meet, L('meet1'), L('meetN')) : '',
          x.late ? `${fmtNum(x.late)} ${L('lateN')}` : '', x.help ? `${fmtNum(x.help)} ${L('help')}` : '', x.team_late ? `${fmtNum(x.team_late)} ${L('teamLate')}` : ''))}</small>
          ${(x.items || []).map((i) => `<br><small>· ${esc(i.t)}${i.late ? ` <span class="bad">${esc(L('late'))} ${esc(plural(i.late, L('day1'), L('days')))}</span>` : ''}</small>`).join('')}</span></div>`).join('')
          || `<p class="muted">${esc(L('none'))}</p>` : '<p class="muted">…</p>'}</details>` : ''}`;
  };
  const tasksHtml = () => {
    const d = D(), w = S.who;
    const q = S.q || '';
    const F = { mine: (t) => isMine(t) && t.status !== 'Done', team: (t) => !isMine(t) && t.status !== 'Done', today: (t) => t.due === d.today && t.status !== 'Done',
      late: (t) => !!t.late && t.status !== 'Done', done: (t) => t.status === 'Done' };
    const SO = { due: (a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')), new: (a, b) => String(b.at || '').localeCompare(String(a.at || '')),
      old: (a, b) => String(a.at || '').localeCompare(String(b.at || '')), urgent: (a, b) => (b.pri === 'Urgent') - (a.pri === 'Urgent') || String(a.due || '9999').localeCompare(String(b.due || '9999')),
      az: (a, b) => String(a.title).localeCompare(String(b.title)) };
    const list = d.tasks.filter(F[w] || F.mine)
      .filter((t) => (!S.fp || String(t.to).toLowerCase() === S.fp.toLowerCase()) && (!S.fd || t.dept === S.fd) && (!q || score(q, [t.title, person(t.to), t.notes || '', t.dept || ''].join(' ')) >= 0))
      .sort(SO[S.sort || 'due'] || SO.due);
    const depts = [...new Set(d.tasks.map((t) => t.dept).filter(Boolean))].sort();
    const groups = ['To Do', 'Working'];   // a Done task goes to the archive at once (24 Dec)
    return `${head(L('tasks'), '', viewer() ? '' : `<button class="btn-main" data-new>${esc(L('newT'))}</button>`)}
      <div class="lk-seg scroll-x">${['mine', 'team', 'today', 'late'].map((k) => `<button class="chip${w === k ? ' on' : ''}" data-who="${k}">${esc(L(k))} <small>${fmtNum(d.tasks.filter(F[k]).length)}</small></button>`).join('')}</div>
      <details data-k="flt"${S.fp || S.fd || q || (S.sort && S.sort !== 'due') ? ' open' : ''}><summary class="label">${esc(L('filter'))}</summary><div style="display:grid;gap:8px;padding-top:8px">
        <input id="fq" maxlength="60" placeholder="${esc(L('search'))}" value="${esc(q)}">
        <div class="frow"><select id="fp"><option value="">${esc(L('who'))}</option>${ppl(S.fp || '')}</select>
        <select id="fd"><option value="">${esc(L('dept'))}</option>${depts.map((x) => `<option${x === S.fd ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
        <select id="fs" aria-label="${esc(L('sort'))}">${[['due', 'sDue'], ['new', 'sNew'], ['old', 'sOld'], ['urgent', 'sUrg'], ['az', 'sAz']].map(([v, k]) => `<option value="${v}"${(S.sort || 'due') === v ? ' selected' : ''}>${esc(L(k))}</option>`).join('')}</select>
        <button class="chip" data-fclear>${esc(L('clear'))}</button></div></div></details>
      ${groups.map((s) => { const l = list.filter((t) => (ST[t.status] || 'todo') === ST[s]); return l.length ? `<div class="lk-sec">${esc(stName(s))} · ${fmtNum(l.length)}</div>${l.map(taskRow).join('')}` : ''; }).join('')
        || empty(L('none'))}
      ${d.repeats.length ? `<details class="card" data-k="reps"><summary><b>${esc(L('repeat'))} · ${fmtNum(d.repeats.length)}</b></summary>${d.repeats.map((r) =>
        `<div class="lk-row">${tile('clock')}<span>${esc(r.title)}<br><small>${esc(dots(person(r.to), L((r.every || '').toLowerCase()) || r.every, r.legal ? L('legal') + ' ' + r.legal : ''))}</small></span>
          ${r.can_stop && canTouch(r.id) ? `<button data-rstop="${esc(r.id)}">${esc(L('stop'))}</button>` : ''}</div>`).join('')}</details>` : ''}
      ${howTo(esc(L('h1')))}`;
  };
  const taskForm = (t) => {
    const x = t || { title: '', to: D().me.username, due: D().today, pri: 'Normal', check: [], notes: '', private: false };
    const full = !t || D().me.sa;   // Google: the maker / their Head change only title, due day and checklist; the Super Admin all
    S.chk = S.chk.length || !t ? S.chk : x.check.map((c) => c.t);
    if (S._colKey !== (t ? t.id : 'new')) { S.colour = t ? (t.colour || '') : ''; S._colKey = t ? t.id : 'new'; }
    if (S._remKey !== (t ? t.id : 'new')) { S.remind = t ? (t.remind || '') : ''; S._remKey = t ? t.id : 'new'; }
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button><section class="card">${hd(t ? 'edit' : 'plus', t ? L('edit') : L('newT'))}
      <label>${esc(L('what'))}<div class="frow"><input id="tt" maxlength="120" value="${esc(x.title)}" style="flex:1;min-width:0">${micBtn('#tt')}</div></label>
      <div class="frow">${full ? `<label>${esc(L('who'))}<select id="tw">${ppl(x.to, !D().me.sa)}</select></label>` : ''}<label>${esc(L('due'))}<input id="td" type="date" value="${esc(x.due || '')}"></label></div>
      ${full ? `<div class="lk-seg scroll-x">${['Normal', 'Urgent'].map((p) => `<button class="chip${(S.pri || x.pri) === p ? ' on' : ''}" data-pri="${p}" aria-pressed="${(S.pri || x.pri) === p}">${esc(L(p.toLowerCase()))}</button>`).join('')}
        ${D().me.owner ? `<button class="chip${S.priv ? ' on' : ''}" data-priv aria-pressed="${!!S.priv}">${icon('lock', 14)} ${esc(L('priv'))}</button>` : ''}</div>
      <label>${esc(L('notes'))}<div class="frow" style="align-items:flex-start"><textarea id="tx" maxlength="1000" rows="2" style="flex:1;min-width:0">${esc(x.notes || '')}</textarea>${micBtn('#tx')}</div></label><button type="button" class="chip" data-tidy style="margin-top:2px">✨ ${esc(L('tidy'))}</button>` : ''}
      <div><div class="label">${esc(L('check'))}</div>${S.chk.map((c, i) => `<div class="lk-row"><i class="lk-box"></i><span>${esc(c)}</span><button data-cdel="${i}" aria-label="✕">${icon('x', 16)}</button></div>`).join('')}
      <div class="frow"><input id="tc" maxlength="120" style="flex:1;min-width:0"><button data-cadd>+ ${esc(L('add'))}</button></div></div>
      <div><div class="label">${esc(L('colour'))}</div>${colChips(S.colour, 'data-colour')}</div>
      <div><div class="label">${esc(L('remind'))}</div>${remChips(S.remind, 'data-remind', 'task')}</div>
      ${!t && !S.every ? `<div><div class="label">${esc(L('atHead'))}</div>
        <div class="tk-att">${(S.att || []).map((a, i) => a.kind === 'Photo' ? `<span class="tk-ai"><img src="${esc(a.url)}" alt=""><button type="button" data-attdel="${i}" aria-label="${esc(L('atDel'))}">✕</button></span>`
          : `<span class="tk-ai tk-av"><button type="button" class="chip" data-attplay="${i}">▶ ${esc(L('playVoice'))}</button><button type="button" data-attdel="${i}" aria-label="${esc(L('atDel'))}">✕</button></span>`).join('')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="chip" data-fcam>📷 ${esc(L('atCam'))}</button>
          <button type="button" class="chip" data-fpick>🖼 ${esc(L('atPick'))} <small>${fmtNum((S.att || []).filter((a) => a.kind === 'Photo').length)}/${fmtNum(MAX_PHOTOS)}</small></button>
          <button type="button" class="chip${S.rec ? ' on' : ''}" data-fvoice>${S.rec ? '● ' + esc(L('stopRec')) : '🎤 ' + esc(L('addVoice'))}</button></div>
        <small class="muted">${esc(L('atPaste'))}</small></div>` : ''}
      ${!t ? `<details data-k="rep"${S.every ? ' open' : ''}><summary class="label">${esc(L('repeat'))}</summary><div class="lk-seg scroll-x">${['Daily', 'Weekly', 'Monthly'].map((e) => `<button class="chip${S.every === e ? ' on' : ''}" data-every="${e}">${esc(L(e.toLowerCase()))}</button>`).join('')}</div>
        ${S.every === 'Weekly' ? `<div class="lk-seg scroll-x">${L('wk').slice(0, 6).map((n, i) => `<button class="chip${String(S.wday || 1) === String(i + 1) ? ' on' : ''}" data-wday="${i + 1}">${esc(n)}</button>`).join('')}</div>` : ''}
        ${S.every === 'Monthly' ? `<div class="frow"><label>${esc(L('dom'))}<input id="tm" type="number" inputmode="numeric" min="1" max="28"></label>
          <label>${esc(L('legal'))}<input id="tl" type="number" inputmode="numeric" min="6" max="31"></label></div>` : ''}</details>` : ''}
      ${howTo(esc(L('h5')))}<div class="lk-foot"><button class="btn-main big" data-tsave>${esc(L('save'))}</button></div></section>`;
  };
  const taskOpen = () => {
    const t = D().tasks.find((x) => x.id === S.open); if (!t) { S.open = ''; return listFor(); }
    const locked = !canTouch(t.id), can = !viewer() && !locked && t.status !== 'Done', mv = can && t.can_move !== false, me = String(D().me.username || '').toLowerCase();
    const next = t.status === 'Working' ? 'Done' : 'Working';
    const chip = t.late && t.status !== 'Done' ? statusChip(`${L('late')} · ${nDays(t.late)}`, 'red') : statusChip(stName(t.status), t.status === 'Done' ? 'green' : t.status === 'Working' ? 'amber' : '');
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button>
      <div class="lk-h"><div><h2>${esc(t.title)}</h2><small>${esc(dots(person(t.to), t.due ? fmtDate(t.due) : '', t.pri === 'Urgent' ? L('urgent') : '', t.test ? L('test') : '', locked ? L(D().me.live ? 'inPractice' : 'inGoogle') : ''))}</small></div>
        <span style="display:flex;align-items:center;gap:6px;flex:none">${chip}${can ? menu('tm', [t.can_edit ? { label: L('edit'), attr: 'data-edit' } : null, mv && t.status !== 'To Do' ? { label: L('todo'), attr: 'data-move="To Do"' } : null,
            !t.can_edit ? { label: L('fix'), attr: 'data-fixform' } : null, D().me.sa ? { label: L('archive'), attr: 'data-tarch', bad: true } : null]) : ''}
          ${!locked && !viewer() && t.status === 'Done' ? menu('td', [t.can_move !== false ? { label: L('reopen'), attr: 'data-move="To Do"' } : null, D().me.sa ? { label: L('edit'), attr: 'data-edit' } : { label: L('fix'), attr: 'data-fixform' },
            D().me.sa ? { label: L('archive'), attr: 'data-tarch', bad: true } : null]) : ''}
          ${mv ? `<button class="btn-main" data-move="${next}">${esc(next === 'Done' ? L('finish') : L('start'))}</button>` : ''}</span></div>
      ${HB.openBits(t, can)}
      ${t.notes || (t.help || []).length || t.check.length ? `<section class="card">${t.notes ? `<p style="margin:0">${esc(t.notes)}</p>` : ''}
      ${(t.help || []).map((h) => `<div class="lk-row">${tile('users')}<span>${esc(person(h.to) + ' ' + L('asked'))}<br><small>${esc(h.msg || '')}</small></span>
        ${!viewer() && !locked && (String(h.by).toLowerCase() === me || String(h.to).toLowerCase() === me || D().me.sa) ? `<button data-hclose="${esc(h.id)}">${esc(L('closeHelp'))}</button>` : ''}</div>`).join('')}
      ${t.check.length ? `<div>${t.check.map((c, i) => `<button class="lk-row" data-tick="${i}" ${can ? '' : 'disabled'}><i class="lk-box${c.d ? ' on' : ''}">${c.d ? icon('check', 14) : ''}</i><span${c.d ? ' class="muted"' : ''}>${esc(c.t)}</span></button>`).join('')}</div>` : ''}
</section>` : ''}
      ${viewer() || locked ? '' : `<section class="card">${hd('edit', L('note'))}<textarea id="tn" maxlength="500" rows="2"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="chip" data-note>${esc(L('send'))}</button>
          <button class="chip" data-addcam>📷 ${esc(L('atCam'))}</button><button class="chip" data-addphotos>🖼 ${esc(L('atPick'))} <small>${fmtNum((t.log || []).filter((u) => u.type === 'Photo').length)}/${fmtNum(MAX_PHOTOS)}</small></button>
          <button class="chip${S.rec ? ' on' : ''}" data-addvoice>${S.rec ? '● ' + esc(L('stopRec')) : '🎤 ' + esc(L('addVoice'))}</button>${HB.stuckBtn(t)}</div>
        <small class="muted">${esc(L('atPaste'))}</small>
        ${(t.help || []).length || t.status === 'Done' ? '' : `<details data-k="help"><summary class="label">${esc(L('needHelp'))}</summary><div style="display:grid;gap:8px;padding-top:8px"><select id="th"><option value="">—</option>${ppl()}</select>
          <input id="thm" maxlength="300" placeholder="${esc(L('whatNeed'))}"><button class="chip" data-help>${esc(L('send'))}</button></div></details>`}</section>`}
      <section class="card">${hd('clock', L('timeline'))}<div>${(t.log || []).map((u) => { const isP = u.type === 'Photo', isV = u.type === 'Voice';
        const body = isP ? `<img class="tk-thumb" data-photo="${esc(u.msg)}" alt="${esc(L('addPhoto'))}">` : isV ? `<button class="chip" data-voice="${esc(u.msg)}">▶ ${esc(L('playVoice'))}</button>` : esc(u.msg || u.type || '');
        return `<div class="lk-row"><span>${body}<br><small>${esc(dots(fmtDate(String(u.at).slice(0, 10)), person(u.by), ['Note', 'Status', 'System', 'Made', 'Changed', 'Stuck', 'Photo', 'Voice', u.msg].includes(u.type) ? '' : u.type === 'Help' ? L('needHelp') : u.type, u.at ? fmtTime(u.at) : ''))}</small></span></div>`; }).join('') || `<p class="muted">${esc(L('none'))}</p>`}</div>
        <small class="muted">${esc(dots(`${L('made')} ${person(t.by)}`, t.at ? fmtDate(String(t.at).slice(0, 10)) : '', t.upd_by ? `${L('changed')} ${person(t.upd_by)}` : '', t.upd_at ? fmtDate(String(t.upd_at).slice(0, 10)) : ''))}</small></section>`;
  };
  // Calendar (Google): meetings, holidays, leave (waiting = dashed), tasks by due day; filter All / Mine / Tasks / Meetings / Leave / Holidays; "Whose calendar?" for leaders
  const calF = (k) => (S.cf || 'all') === 'all' || S.cf === k;
  const dayItems = (k) => { const d = D(), out = [], who = S.cwho ? String(S.cwho).toLowerCase() : '', mineOnly = S.cf === 'mine', meU = String(d.me.username || '').toLowerCase();
    const mineP = (u) => String(u || '').toLowerCase() === (who || meU);
    if ((calF('hol') || mineOnly) && !mineOnly) d.holidays.filter((h) => h.date === k).forEach((h) => out.push({ hol: true, title: h.name, id: h.id }));
    if (calF('meet') || mineOnly) d.events.filter((e) => e.date === k && (!who && !mineOnly ? true : who ? String(e.by).toLowerCase() === who || new RegExp(`(^|[,;] *)${who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( *[,;]|$)`, 'i').test(e.people || '') : e.mine)).forEach((e) => out.push(e));
    if (calF('leave') || mineOnly) d.leave.filter((l) => (l.status === 'Approved' || isWaiting(l.status)) && l.from <= k && l.to >= k && (!who && !mineOnly || mineP(l.u)))
      .forEach((l) => out.push({ off: true, wait: isWaiting(l.status), id: l.id, title: person(l.u) + ' · ' + L('off') + (l.part && !/^Full/.test(l.part) ? ' · ½' : '') + (isWaiting(l.status) ? ' · ' + L('waiting') : '') }));
    if (calF('task') || mineOnly) d.tasks.filter((t) => t.due === k && (!who && !mineOnly || mineP(t.to))).forEach((t) => out.push({ task: true, id: t.id, title: t.title, done: t.status === 'Done', sub: person(t.to) }));
    return out; };
  const calRow = (e, d) => {
    const ic = tile(e.hol ? 'flag' : e.off ? 'user' : e.task ? 'check' : 'users', e.off ? 'green' : e.task && e.done ? 'green' : '');
    const sub = e.task ? dots(e.sub, e.done ? L('done') : '') : e.off || e.hol ? (e.hol ? L('hol') : '') : dots(L(e.kind || 'Meeting'), e.start ? e.start + (e.end ? '–' + e.end : '') : L('allDay'), e.place || '', e.people || '', e.by ? `${L('made')} ${person(e.by)}` : '', e.remind ? icon('bell', 12) : '', e.private ? L('priv2') : '', e.test ? L('test') : '');
    const mt = !e.hol && !e.off && !e.task && canTouch(e.id) && e.status !== 'Cancelled' && !viewer();
    return `<div class="lk-row"${e.wait ? ' style="opacity:.75;border-bottom-style:dashed"' : ''}>${ic}<span>${e.task ? `<button class="lc-t" data-open="${esc(e.id)}" style="padding:0;min-height:0;text-align:left">${esc(e.title)}</button>` : colDot(e.colour) + esc(e.title)}${sub ? `<br><small>${esc(sub)}</small>` : ''}${e.notes ? `<br><small>${esc(e.notes)}</small>` : ''}</span>
        ${e.status === 'Cancelled' ? statusChip(L('cancel'), 'red') : ''}
        ${mt ? menu('m' + e.id, [d.me.sa ? { label: L('edit'), attr: `data-medit="${esc(e.id)}"` } : null, d.me.owner ? { label: e.private ? L('pub') : L('priv2'), attr: `data-mpriv="${esc(e.id)}"` } : null,
          !d.me.sa ? { label: L('askChange'), attr: `data-mfix="${esc(e.id)}"` } : null, d.me.sa ? { label: L('cancel'), attr: `data-mcancel="${esc(e.id)}"`, bad: true } : null]) : ''}
        ${d.me.sa && e.hol && canTouch(e.id) ? menu('h' + e.id, [{ label: L('cancel'), attr: `data-hoff="${esc(e.id)}"`, bad: true }]) : ''}</div>`; };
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
    const fl = (r) => L((FIX.find(([k]) => k === r.field) || [])[1] || { Date: 'fDate', Time: 'time', Place: 'fPlace', Cancel: 'fCancel' }[r.field] || 'fOther');
    const val = (r, v) => r.field === 'Person' ? person(v) : r.field === 'Due' || r.field === 'Date' ? (v ? fmtDate(v) : '') : v || '';
    const reqs = (m.requests || []).filter((r) => st === 'All' || r.status === st);
    const AR = (S.arch && S.arch.archive) || m.archive || [];   // with Done day, lock day and files when the server has them
    // one title, one row of choices, requests as rows (action on the grey line); Super Admin extras as closed cards with an icon
    const row = (ic, a, b, end = '') => `<div class="lk-row">${tile(ic)}<span>${a}${b ? `<br><small>${b}</small>` : ''}</span>${end}</div>`;
    const box = (k, ic, title, n, body, chip = '') => `<details class="card" data-k="${k}"><summary class="lk-hd" style="cursor:pointer">${tile(ic, '', 16)}<b style="flex:1">${esc(title)}${n == null ? '' : ' · ' + fmtNum(n)}</b>${chip}</summary><div>${body || `<p class="muted" style="margin:0">${esc(L('none'))}</p>`}</div></details>`;
    return `${head(sa ? L('more') : L('reqs'), '', '')}
      <div class="lk-seg scroll-x">${['Pending', 'Approved', 'Rejected', 'All'].map((k) => `<button class="chip${st === k ? ' on' : ''}" data-rs="${k}">${esc(L(lvName[k] || 'all'))}</button>`).join('')}</div>
      ${reqs.map((r) => listCard({ attr: ' data-pc', title: `${tile('edit', r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : '')}<b>${esc(r.title)}</b>`,
        status: statusChip(L(lvName[r.status] || '') || r.status, r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'),
        menu: sa && r.status === 'Pending' ? menu('r' + r.id, [{ label: L('reject'), attr: `data-rno="${esc(r.id)}"`, bad: true }]) : '',
        extra: `<div class="lk-l2"><span class="lc-2">${dots(esc(fl(r)), r.field === 'Archive' || r.field === 'Cancel' ? '' : `${esc(val(r, r.old))} → ${esc(val(r, r.new))}`, esc(r.reason || ''), esc(person(r.by)), r.at ? esc(fmtDate(String(r.at).slice(0, 10))) : '',
            r.rby && r.status !== 'Pending' ? esc(`${person(r.rby)}${r.note ? ': ' + r.note : ''}`) : '', r.test ? esc(L('test')) : '')}</span>
          ${sa && r.status === 'Pending' ? `<button class="lk-q" data-rok="${esc(r.id)}">${esc(L('approve'))}</button>` : r.mine && r.status === 'Pending' ? `<button class="lk-q" data-rwd="${esc(r.id)}">${esc(L('withdraw'))}</button>` : ''}</div>` })).join('') || empty(L('none'))}
      ${(m.google || []).length ? box('greq', 'file', L('google'), m.google.length, m.google.map((r) => row('file', esc(r.title), esc(dots(r.field, r.new ? '→ ' + r.new : '', person(r.by), r.status, fmtDate(String(r.at || '').slice(0, 10)))))).join('')) : ''}
      ${sa && (m.checks || []).length ? box('chk', 'alert', L('checks'), m.checks.length, m.checks.map((c) => row('alert', esc(`${c.check} · ${fmtNum(c.count)}`), esc(c.details || ''))).join('')) : ''}
      ${sa ? box('act', 'list', L('activity'), null, (m.activity || []).map((a) => row('clock', esc(dots(person(a.who), a.action)), esc(dots(fmtDate(String(a.at || '').slice(0, 10)), a.at ? fmtTime(a.at) : '', a.what || '')))).join(''))
        + box('ppl', 'users', L('people'), (m.people || []).filter((x) => x.on).length, (m.people || []).map((x) => row('user', esc(x.n), esc(dots(x.d || '', x.l || '', x.login ? `${L('login')} ${fmtDate(String(x.login).slice(0, 10))}` : '')), x.on ? (x.locked ? statusChip(L('locked'), 'amber') : '') : statusChip(L('offP'), 'red'))).join(''))
        + box('inv', 'users', L('invites'), (m.invites || []).length, (m.invites || []).map((i) => row('users', esc(i.title), esc(dots(i.action, i.kind, fmtDate(i.date) + (i.to && i.to !== i.date ? ' – ' + fmtDate(i.to) : ''), i.start || '', i.guests || '')))).join(''), statusChip(L(viewReal() ? 'notSentR' : 'notSent'), 'amber'))
        + box('set', 'list', L('settings'), null, (m.settings || []).map((x) => { const opts = { 'Default Language': ['English', 'Hindi', 'Bengali'], 'Google Calendar': ['On', 'Off'], 'Morning Summary': ['On', 'Off'] }[x.k];
            return row('list', esc(x.k), '', opts ? `<select data-set="${esc(x.k)}">${opts.map((o) => `<option${o === x.v ? ' selected' : ''}>${o}</option>`).join('')}</select>`
              : `<input data-set="${esc(x.k)}" value="${esc(x.v || '')}" maxlength="200" style="max-width:160px"${x.k === 'Archive After Days' ? ' inputmode="numeric"' : ''}>`); }).join(''))
        + box('arc', 'archive', L('archive'), AR.length, `<input id="aq" maxlength="60" placeholder="${esc(L('search'))}" value="${esc(S.aq || '')}">`
          + AR.filter((x) => !S.aq || score(S.aq, `${x.title} ${person(x.to)}`) >= 0).slice(0, 100).map((x) => { const fs = x.files || [], cold = fs.length && fs.every((f) => f.cold); let pn = 0, vn = 0;
            return row('archive', esc(x.title), esc(dots(person(x.to), x.status ? stName(x.status) : '', fmtDate(String(x.done_at || x.at || '').slice(0, 10)), x.why && x.why !== 'Done' ? x.why : '',
                fs.length ? `${L('atFiles')} ${fmtNum(fs.length)}` : '', !fs.length ? '' : cold ? L('atLocked') : x.cold_on ? `${L('atLockOn')} ${fmtDate(x.cold_on)}` : ''))
              + (fs.length ? `<span class="tk-af">${fs.map((f) => f.kind === 'Photo' ? `<button class="chip" data-photo="${esc(f.path)}">📷 ${fmtNum(++pn)}</button>` : `<button class="chip" data-voice="${esc(f.path)}">▶ ${fmtNum(++vn)}</button>`).join('')}</span>` : ''),
              canTouch(x.id) ? `<button class="lk-q" data-trest="${esc(x.id)}">${esc(L('restore'))}</button>` : ''); }).join('')) : ''}
      ${howTo(esc(L('h7')))}`;
  };
  const calHtml = () => {
    const d = D(), ym = S.mon || d.today.slice(0, 7), sel = S.day || d.today;
    const [y, m] = ym.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const pad = (first.getUTCDay() + 6) % 7, cells = [];
    for (let i = 0; i < pad; i++) cells.push('<span></span>');
    for (let i = 1; i <= days; i++) {
      const k = `${ym}-${String(i).padStart(2, '0')}`, it = dayItems(k).filter((e) => e.status !== 'Cancelled');
      // small dots under the day: maroon = meeting / task, gold = holiday, green = someone on leave
      const dts = [it.some((e) => !e.hol && !e.off) ? '<i></i>' : '', it.some((e) => e.hol) ? '<i class="h"></i>' : '', it.some((e) => e.off) ? '<i class="o"></i>' : ''].join('');
      cells.push(`<button class="${k === sel ? 'on' : ''}${k === d.today ? ' td' : ''}" data-day="${k}">${i}<span class="lk-dots">${dts}</span></button>`);
    }
    const leaders = d.me.leader ? d.people.filter((p) => ['Super Admin', 'Owner', 'General Manager', 'Department Head', 'Admin', 'Manager'].includes(p.l)) : [];
    const chips = `<div class="lk-seg scroll-x">${[['all', 'all'], ['mine', 'mine'], ['task', 'tasksF'], ['meet', 'meet'], ['leave', 'leave'], ['hol', 'holidays']].map(([k, w]) => `<button class="chip${(S.cf || 'all') === k ? ' on' : ''}" data-cf="${k}">${esc(L(w))}</button>`).join('')}
      ${[['month', 'month'], ['list', 'list']].map(([k, w]) => `<button class="chip${(S.cv || 'month') === k ? ' on' : ''}" data-cv="${k}">${esc(L(w))}</button>`).join('')}</div>
      ${leaders.length > 1 ? `<select id="cwho" aria-label="${esc(L('whose'))}"><option value="">${esc(L('whose'))} · ${esc(L('everyone'))}</option>${leaders.map((p) => `<option value="${esc(p.u)}"${String(S.cwho || '') === p.u ? ' selected' : ''}>${esc(p.n)}</option>`).join('')}</select>` : ''}`;
    // 20 Dec (Ankit: fewer tabs): Leave is no longer a bar tab; its door is here, with the waiting count
    const lvWait = (d.leave || []).filter((l) => l.can_decide).length;
    const headH = head(L('cal'), S.cwho ? esc(person(S.cwho)) : '', `<button class="chip" data-tab="leave" style="min-height:40px">${esc(L('leave'))}${lvWait ? ' · ' + fmtNum(lvWait) : ''}</button>` + (viewer() ? '' : `<button class="btn-main" data-newm>${esc(L('newM'))}</button>`));
    if (S.cv === 'list') {   // List: the next 60 days, day by day (Google agenda)
      const start = sel > d.today ? sel : d.today, rows = [];
      for (let i = 0; i < 60; i++) { const k = new Date(Date.parse(start + 'T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), it = dayItems(k); if (it.length) rows.push(`<div class="lk-sec">${esc(k === d.today ? L('today') : fmtDay(k))}</div><section class="card">${it.map((e) => calRow(e, d)).join('')}</section>`); }
      return `${headH}${chips}${rows.join('') || empty(L('none'))}`;
    }
    const it = dayItems(sel);
    return `${headH}${chips}
      <section class="card"><div class="lk-mon"><button data-mon="-1" aria-label="${esc(L('prev'))}">‹</button><b>${esc(fmtMonth(ym))} ${y}</b><button data-mon="1" aria-label="${esc(L('next'))}">›</button></div>
        <div class="lk-cal">${L('wk').map((n) => `<small>${esc(n)}</small>`).join('')}${cells.join('')}</div></section>
      <section class="card">${hd('clock', fmtDate(sel))}<div>${it.map((e) => calRow(e, d)).join('') || `<p class="muted" style="margin:0">${esc(L('none'))}</p>`}</div>
        ${viewer() ? '' : `<div class="lk-wrap"><button class="chip" data-newm>+ ${esc(L('meet1'))}</button><button class="chip" data-lgo="${esc(sel)}">+ ${esc(L('newL'))}</button></div>`}</section>
      ${(() => { const soon = [...d.events.filter((e) => e.date > sel && e.status !== 'Cancelled' && calF('meet')), ...d.holidays.filter((h) => h.date > sel && calF('hol')).map((h) => ({ date: h.date, title: h.name, hol: true }))]
          .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 6);   // the next meetings and holidays after the picked day
        return soon.length ? `<section class="card">${hd('flag', L('soon'))}<div>${soon.map((e) => `<button class="lk-row" data-day="${esc(e.date)}">${tile(e.hol ? 'flag' : 'users')}<span>${esc(e.title)}<br><small>${esc(dots(fmtDay(e.date), e.start || '', e.place || ''))}</small></span></button>`).join('')}</div></section>` : ''; })()}
      ${d.me.sa ? `<details class="card" data-k="hol"><summary><b>${esc(L('holidays'))}</b></summary><div class="frow"><input id="hd" type="date" value="${esc(sel)}"><input id="hn" maxlength="80" placeholder="${esc(L('name'))}"><button class="chip" data-hadd>+ ${esc(L('add'))}</button></div></details>` : ''}`;
  };
  // meeting form (Google): name, type, day, from / to (to = +1 hour when empty), place, guests, notes, private (Owner / Super Admin); the Super Admin also changes a saved one
  const meetForm = () => { const e = S.medit ? D().events.find((x) => x.id === S.medit) : null, ps = String((e && e.people) || '').toLowerCase().split(/\s*[,;]\s*/);
    const kd = S.mkind || (e && e.kind) || 'Meeting';
    if (S._mcolKey !== (e ? e.id : 'new')) { S.mcolour = e ? (e.colour || '') : ''; S._mcolKey = e ? e.id : 'new'; }
    if (S._mremKey !== (e ? e.id : 'new')) { S.mremind = e ? (e.remind || '') : ''; S._mremKey = e ? e.id : 'new'; }
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button><section class="card">${hd('users', e ? L('edit') : L('newM'))}
    <label>${esc(L('name'))}<input id="mt" maxlength="120" value="${esc(e ? e.title : '')}"></label>
    <div class="lk-seg scroll-x">${['Meeting', 'Visit', 'Shoot', 'Other'].map((k) => `<button class="chip${kd === k ? ' on' : ''}" data-mkind="${k}">${esc(L(k))}</button>`).join('')}</div>
    <div class="frow"><label>${esc(L('date'))}<input id="md" type="date" value="${esc(e ? e.date : S.day || D().today)}"></label><label>${esc(L('from'))}<input id="ms" type="time" value="${esc((e && e.start) || '')}"></label><label>${esc(L('to'))}<input id="me" type="time" value="${esc((e && e.end) || '')}"></label></div>
    <label>${esc(L('place'))}<input id="mp" maxlength="120" value="${esc((e && e.place) || '')}"></label>
    <label>${esc(L('guests'))}<select id="mg" multiple size="5" style="height:auto;padding:6px">${D().people.map((p) => `<option value="${esc(p.u)}"${ps.includes(String(p.u).toLowerCase()) ? ' selected' : ''}>${esc(p.n)}</option>`).join('')}</select></label>
    <label>${esc(L('notes'))}<textarea id="mn" maxlength="1000" rows="2">${esc((e && e.notes) || '')}</textarea></label>
    ${D().me.owner ? `<button class="chip${S.mpriv ? ' on' : ''}" data-mpv aria-pressed="${!!S.mpriv}">${icon('lock', 14)} ${esc(L('priv'))}</button>` : ''}
    <div><div class="label">${esc(L('colour'))}</div>${colChips(S.mcolour, 'data-mcolour')}</div>
    <div><div class="label">${esc(L('remind'))}</div>${remChips(S.mremind, 'data-mremind', 'event')}</div>
    <div class="lk-foot"><button class="btn-main big" data-msave>${esc(L('save'))}</button></div></section>`; };
  // ask to change a meeting (Google requestEventFix): Day / Time / Place / Title / Cancel / Other → the Super Admin approves
  const meetFix = () => { const e = D().events.find((x) => x.id === S.mfix); if (!e) { S.form = ''; return listFor(); }
    const f = S.mff || 'Date';
    const box = f === 'Date' ? `<input id="mfv" type="date" value="${esc(e.date)}">` : f === 'Time' ? `<div class="frow"><input id="mfs" type="time" value="${esc(e.start || '')}"><input id="mfe" type="time" value="${esc(e.end || '')}"></div>`
      : f === 'Place' ? `<input id="mfv" maxlength="120" value="${esc(e.place || '')}">` : f === 'Title' ? `<input id="mfv" maxlength="120" value="${esc(e.title)}">` : f === 'Other' ? `<input id="mfv" maxlength="300">` : '';
    return `<button class="lk-back" data-back>‹ ${esc(L('back'))}</button><section class="card">${hd('edit', `${L('askChange')} · ${e.title}`)}
      <div class="lk-wrap">${[['Date', 'fDate'], ['Time', 'time'], ['Place', 'fPlace'], ['Title', 'fTitle'], ['Cancel', 'fCancel'], ['Other', 'fOther']].map(([k, w]) => `<button class="chip${f === k ? ' on' : ''}" data-mff="${k}">${esc(L(w))}</button>`).join('')}</div>
      ${box ? `<label>${box}</label>` : ''}<label>${esc(L('reasonW'))}<input id="mfr" maxlength="300"></label>
      <div class="lk-foot"><button class="btn-main big" data-mfsend>${esc(L('send'))}</button></div></section>`; };
  const leaveHtml = () => {
    const d = D();
    const row = (l) => listCard({ attr: ' data-pc', title: `${tile('user', l.status === 'Approved' ? 'green' : l.status === 'Rejected' ? 'red' : '')}<b>${esc(person(l.u))}</b>`, status: l.cancel_ask && l.status === 'Approved' ? statusChip(L('cancelAsked'), 'amber')
        : statusChip(L(lvName[l.status] || '') || l.status, l.status === 'Approved' ? 'green' : l.status === 'Rejected' ? 'red' : 'amber'),
      extra: `<div class="lk-l2"><span class="lc-2">${dots(l.from === l.to ? esc(fmtDate(l.from)) : `${esc(fmtDate(l.from))} – ${esc(fmtDate(l.to))}`, esc(nDays(l.days)), l.part && !/^Full/.test(l.part) ? esc(L(l.part === 'First half' ? 'half1' : 'half2')) : '', l.reason ? esc(L(l.reason) || l.reason) : '', esc(l.notes || ''), l.by && !isWaiting(l.status) ? esc(`${person(l.by)}${l.note ? ': ' + l.note : ''}`) : '', l.test ? esc(L('test')) : '')}</span>
        ${!canTouch(l.id) ? '' : l.can_decide ? `</div><div class="lk-l2"><input data-lnote="${esc(l.id)}" maxlength="300" placeholder="${esc(L('note'))}" style="flex:1;min-width:0;min-height:38px"><button class="lk-q" data-lok="${esc(l.id)}">${esc(L('approve'))}</button>` : l.mine && isWaiting(l.status) ? `<button class="lk-q" data-lwd="${esc(l.id)}">${esc(L('withdraw'))}</button>`
        : (l.can_ask ?? (l.mine && l.status === 'Approved' && l.to >= d.today && !d.me.sa)) && !l.cancel_ask ? `<button class="lk-q" data-lask2="${esc(l.id)}">${esc(L('askCancel'))}</button>` : ''}</div>`,
      menu: !canTouch(l.id) ? '' : menu('l' + l.id, [l.can_decide ? { label: L('reject'), attr: `data-lno="${esc(l.id)}"`, bad: true } : null, d.me.sa && l.status === 'Approved' ? { label: L('cancel'), attr: `data-lcan="${esc(l.id)}"`, bad: true } : null]) });
    // "Ask leave" is the one main button; the form opens only when tapped
    return `${head(L('leave'), '', viewer() || S.lform ? '' : `<button class="btn-main" data-lform>${esc(L('ask'))}</button>`)}
      ${viewer() || !S.lform ? '' : `<section class="card">${hd('user', L('ask'))}
      <div class="frow"><label>${esc(L('from'))}<input id="lf" type="date" value="${esc((S.lvf || {}).f || d.today)}"></label><label>${esc(L('to'))}<input id="lt" type="date" value="${esc((S.lvf || {}).t || d.today)}"></label></div>
      <div class="lk-seg scroll-x">${[['Full', 'full'], ['First half', 'half1'], ['Second half', 'half2']].map(([v, k]) => `<button class="chip${(S.part || 'Full') === v ? ' on' : ''}" data-part="${v}">${esc(L(k))}</button>`).join('')}</div>
      <div><div class="label">${esc(L('reason'))}</div><div class="lk-wrap">${['Sick', 'Personal', 'Family', 'Festival', 'Other'].map((k) => `<button class="chip${(S.lrs || '') === k ? ' on' : ''}" data-lrs="${k}">${esc(L(k))}</button>`).join('')}</div></div>
      <label>${esc(L('note'))}<input id="lr" maxlength="300" value="${esc((S.lvf || {}).r || '')}"></label>${howTo(esc(L('h2')))}
      <div class="lk-foot"><button data-lclose>${esc(L('cancel'))}</button><button class="btn-main big" data-lask>${esc(L('send'))}</button></div></section>`}
      ${(() => { const now = d.leave.filter((l) => isWaiting(l.status) || (l.status === 'Approved' && l.to >= d.today)), past = d.leave.filter((l) => !now.includes(l));
        return (now.map(row).join('') || empty(L('none'))) + (past.length ? `<details class="card" data-k="lpast"><summary><b>${esc(L('past'))} · ${fmtNum(past.length)}</b></summary>${past.map(row).join('')}</details>` : ''); })()}`;
  };
  const listFor = () => /^(hub|hubc|roll)$/.test(S.form || '') ? HB.html() : S.form === 'task' ? taskForm(null) : S.form === 'edit' ? taskForm(D().tasks.find((x) => x.id === S.open)) : S.form === 'meet' ? meetForm() : S.form === 'mfix' ? meetFix()
    : S.form === 'fix' ? fixForm() : S.form === 'insights' ? insightsHtml() : S.open ? taskOpen() : S.tab === 'tasks' ? tasksHtml() : S.tab === 'cal' ? calHtml() : S.tab === 'leave' ? leaveHtml() : S.tab === 'more' ? moreHtml() : dayHtml();

  const draw = () => {
    const d = D(); const late = d.tasks.filter((t) => isMine(t) && t.late).length;
    const wait = d.leave.filter((l) => l.can_decide).length;
    const opened = [...root.querySelectorAll('details[data-k][open]')].map((x) => x.dataset.k);   // a refresh keeps open panels open
    // deep link: the open task, or the My-day segment, goes in the URL so refresh/Back keep it — Ankit 22 Dec "every tab its own link"
    const subRoute = S.open ? `open/${encodeURIComponent(S.open)}` : (S.tab === 'tasks' && S.who && S.who !== 'mine' ? S.who : '');
    softSet(root).innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'tkh' }) +
      navHtml([{ key: 'day', name: L('day'), ic: 'home', n: late }, { key: 'tasks', name: L('tasks'), ic: 'check' }, { key: 'cal', name: L('cal'), ic: 'clock', n: wait },
        { key: 'more', name: L('more'), ic: 'more', n: S.more && d.me.sa ? (S.more.requests || []).filter((r) => r.status === 'Pending').length : 0 }], S.tab === 'leave' ? 'cal' : S.tab) +
      `<main class="rh-enter ag lk" style="margin:0 auto;display:grid;gap:var(--gap)"><i hidden data-route="${esc(subRoute)}"${!subRoute && S.tab !== 'tasks' ? ' data-route-sub' : ''}></i>${S.d ? listFor() : skel()}</main>`;   // data-route-sub (Ankit 27 Dec 2026, every screen has its own link): on Calendar and More the part chosen is added to the address by the shared rule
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
    root.querySelectorAll('[data-set]').forEach((x) => x.onchange = async () => { if (await after(await save('ruh_task_settings', { p: { key: x.dataset.set, value: x.value } }, x))) loadMore(); });
    const aq = root.querySelector('#aq'); if (aq) aq.oninput = () => { clearTimeout(S.aqt); S.aqt = setTimeout(() => { S.aq = aq.value; softly('#aq', draw); const n = root.querySelector('#aq'); if (n && n !== aq) { n.focus(); n.setSelectionRange(99, 99); } }, 250); };
    const rq = (k, d) => on(`[data-${k}]`, async (b) => { if (d !== 'approve' && !(await ask())) return; if (await after(await save('ruh_task_fix', { p: { do: d, rid: b.dataset[k] } }, b))) loadMore(); });
    rq('rok', 'approve'); rq('rno', 'reject'); rq('rwd', 'withdraw');
    on('[data-back]', () => { if (S.form === 'edit' || S.form === 'fix') S.form = ''; else { S.form = ''; S.open = ''; S.medit = ''; } S.chk = []; draw(); });
    on('[data-open]', (b) => { S.open = b.dataset.open; draw(); });
    on('[data-who]', (b) => { S.who = b.dataset.who; draw(); });
    on('[data-new]', () => { S.form = 'task'; S.chk = []; S.pri = 'Normal'; S.priv = false; S.every = ''; S.att = []; draw(); });
    on('[data-ins]', () => { S.form = 'insights'; S.open = ''; draw(); });
    on('[data-edit]', () => { const t = D().tasks.find((x) => x.id === S.open) || {}; S.form = 'edit'; S.chk = []; S.pri = t.pri || 'Normal'; S.priv = !!t.private; draw(); });
    on('[data-pri]', (b) => { S.pri = b.dataset.pri; root.querySelectorAll('[data-pri]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    on('[data-colour]', (b) => { S.colour = b.dataset.colour; root.querySelectorAll('[data-colour]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    on('[data-mcolour]', (b) => { S.mcolour = b.dataset.mcolour; root.querySelectorAll('[data-mcolour]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    on('[data-remind]', (b) => { S.remind = b.dataset.remind; root.querySelectorAll('[data-remind]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    on('[data-mremind]', (b) => { S.mremind = b.dataset.mremind; root.querySelectorAll('[data-mremind]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    on('[data-priv]', (b) => { S.priv = !S.priv; b.classList.toggle('on', S.priv); b.setAttribute('aria-pressed', String(S.priv)); });
    on('[data-every]', (b) => { keep(); S.every = S.every === b.dataset.every ? '' : b.dataset.every; draw(); });
    on('[data-wday]', (b) => { S.wday = +b.dataset.wday; root.querySelectorAll('[data-wday]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-cadd]', () => { const v = val('tc').trim(); if (v) { S.chk.push(v); keep(); draw(); } });
    on('[data-cdel]', (b) => { S.chk.splice(+b.dataset.cdel, 1); keep(); draw(); });
    const keep = () => { S.keep = { tt: val('tt'), tw: val('tw'), td: val('td'), tx: val('tx') }; };
    if (S.keep) { for (const k of Object.keys(S.keep)) { const el = root.querySelector('#' + k); if (el && S.keep[k]) el.value = S.keep[k]; } S.keep = null; }
    on('[data-tsave]', async (b) => {
      const full = S.form !== 'edit' || D().me.sa;
      const p = { title: val('tt'), due: val('td'), check: S.chk.map((t) => ({ t, d: false })) };
      if (full) Object.assign(p, { to: val('tw'), pri: S.pri || 'Normal', private: !!S.priv, notes: val('tx') });
      if (S.form === 'edit') { const t = D().tasks.find((x) => x.id === S.open); p.id = t.id; p.check = S.chk.map((x) => ({ t: x, d: !!(t.check.find((c) => c.t === x) || {}).d })); }
      const day = S.every === 'Weekly' ? String(S.wday || 1) : S.every === 'Monthly' ? val('tm') : '';
      const r = S.every && S.form === 'task' ? await save('ruh_repeat_save', { p: { ...p, every: S.every, day, legal: val('tl') } }, b) : await save('ruh_task_save', { p }, b);
      if (await after(r)) {
        const cid = r.id || (S.form === 'edit' ? S.open : '');
        if (cid && !S.every && (S.colour || '') !== (((D().tasks.find((x) => x.id === cid) || {}).colour) || '')) await save('ruh_cal_colour', { p: { id: cid, kind: 'task', colour: S.colour || '' } });
        if (cid && !S.every && (S.remind || '') !== (((D().tasks.find((x) => x.id === cid) || {}).remind) || '')) await save('ruh_cal_remind', { p: { id: cid, kind: 'task', remind: S.remind || '' } });
        if (r.id && !S.every && S.form === 'task' && (S.att || []).length) { let i = 0;   // the photos and voice picked on the form
          for (const a of S.att) { const isP = a.kind === 'Photo';
            const up = await putFile('task-files', `${D().me.username}/tasks/${r.id}/${isP ? 'p' : 'v'}-${Date.now()}-${i++}.${isP ? 'jpg' : a.ext}`, isP ? await shrink(a.blob) : a.blob);
            if (!up.ok) { toast(up.msg || L('upFail'), true); continue; }
            await noteQ({ id: r.id, kind: a.kind, msg: up.path }); }
          await load(); }
        (S.att || []).forEach((a) => { if (a.url) URL.revokeObjectURL(a.url); }); S.att = [];
        S.form = ''; S.chk = []; S.colour = undefined; S._colKey = null; S.remind = undefined; S._remKey = null; if (r.id && !S.every) S.open = r.id; draw();
      }
    });
    on('[data-tidy]', async (b) => {
      const tt = root.querySelector('#tt'), tx = root.querySelector('#tx');
      const title = tt ? tt.value.trim() : '', notes = tx ? tx.value.trim() : '';
      if (!title && !notes) { toast(L('sayFirst'), true); return; }
      const old = b.textContent; b.disabled = true; b.textContent = L('tidyWait');
      let r = null; try { r = await fn('tidy-task', 'tidy', { title, notes, lang: lang() }); } catch { r = null; }
      b.disabled = false; b.textContent = old;
      if (!r || !r.ok) { toast(r && r.msg === 'nokey' ? L('noAi') : L('aiFail'), true); return; }
      const box = 'background:var(--tint);border:1px solid var(--edge);border-radius:8px;padding:8px 10px';
      const el = document.createElement('div'); el.className = 'rh-sheet';
      el.innerHTML = `<div class="card"><p style="margin:0 0 6px"><b>${esc(L('tidied'))}</b></p>
        <div class="label">${esc(L('what'))}</div><div style="${box}">${esc(r.title || '')}</div>
        ${r.notes ? `<div class="label" style="margin-top:6px">${esc(L('notes'))}</div><div style="${box}">${esc(r.notes)}</div>` : ''}
        ${(r.person || r.due) ? `<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${r.person ? `<span class="chip">\u{1F464} ${esc(r.person)}</span>` : ''}${r.due ? `<span class="chip">\u{1F4C5} ${esc(r.due)}</span>` : ''}</div>` : ''}
        <div class="row2" style="margin-top:10px"><button class="big" data-n>${esc(L('keepMine'))}</button><button class="big btn-main" data-y>${esc(L('useThis'))}</button></div></div>`;
      document.body.appendChild(el);
      el.onclick = (e) => { const bb = e.target.closest('button'); if (!bb && e.target !== el) return;
        if (bb && bb.hasAttribute('data-y')) {
          if (tt && r.title) { tt.value = r.title; tt.dispatchEvent(new Event('input', { bubbles: true })); }
          if (tx && r.notes) { tx.value = r.notes; tx.dispatchEvent(new Event('input', { bubbles: true })); }
          const td = root.querySelector('#td'); if (td && r.due) td.value = r.due;
          const tw = root.querySelector('#tw'); if (tw && r.person) { const o = [...tw.options].find((x) => x.text.toLowerCase().includes(String(r.person).toLowerCase())); if (o) tw.value = o.value; }
        }
        el.remove(); };
    });
    on('[data-move]', async (b) => { if (b.dataset.move === 'Done' && !(await ask())) return; await after(await save('ruh_task_move', { p: { id: S.open, status: b.dataset.move } }, b)); draw(); });
    on('[data-tick]', async (b) => {
      const t = D().tasks.find((x) => x.id === S.open), i = +b.dataset.tick;
      const last = t && !t.check[i].d && t.check.every((c, j) => j === i || c.d);   // this tick finishes the checklist
      if (await after(await save('ruh_task_tick', { p: { id: S.open, i } }, b)) && last && await ask(L('allDone'))) await after(await save('ruh_task_move', { p: { id: S.open, status: 'Done' } }));
      draw(); });
    on('[data-note]', async (b) => { await after(await save('ruh_task_note', { p: { id: S.open, msg: val('tn') } }, b)); draw(); });
    // photos: camera, many from files, or a pasted screenshot — made small, sent one by one, 10 on a task at most
    const noteQ = async (p) => { const r = await save('ruh_task_note', { p }); if (!(r && r.ok)) toast((r && r.msg) || L('upFail'), true); return !!(r && r.ok); };
    S.sendPhotos = async (files, b) => {
      if (!files.length || !S.open || S.busyUp) return;
      const id = S.open, t = D().tasks.find((x) => x.id === id), room = MAX_PHOTOS - (t ? (t.log || []).filter((u) => u.type === 'Photo').length : 0);
      const over = files.length > room; if (room <= 0) return toast(L('atMax'), true);
      S.busyUp = true; if (b) { b.disabled = true; b.textContent = L('sending'); }
      let n = 0;
      try { for (const f of files.slice(0, room)) {
        const r = await putFile('task-files', `${D().me.username}/tasks/${id}/p-${Date.now()}-${n}.jpg`, await shrink(f));
        if (!r.ok) { toast(r.msg || L('upFail'), true); break; }
        if (!(await noteQ({ id, kind: 'Photo', msg: r.path }))) break; n++; } }
      finally { S.busyUp = false; }
      await load(); draw(); if (over) toast(L('atMax'), true); else if (n) toast(L('save'));
    };
    on('[data-addcam]', async (b) => S.sendPhotos(await pickPhotos(true), b));
    on('[data-addphotos]', async (b) => S.sendPhotos(await pickPhotos(false), b));
    const voiceTick = (sel) => (sec) => { const x = root.querySelector(sel); if (x) x.textContent = `● ${L('stopRec')} · ${fmtNum(sec)}`; };
    on('[data-addvoice]', async (b) => {
      if (S.rec) return S.rec.stop();
      const id = S.open, rc = await record(VOICE_MS, voiceTick('[data-addvoice]')); if (!rc) return toast(L('micNo'), true);
      S.rec = rc; b.textContent = '● ' + L('stopRec'); b.classList.add('on');
      const v = await rc.done; S.rec = null; if (!v) return draw();
      const r = await putFile('task-files', `${D().me.username}/tasks/${id}/v-${Date.now()}.${v.ext}`, v.blob);
      if (!r.ok) { toast(r.msg || L('upFail'), true); return draw(); }
      if (await noteQ({ id, kind: 'Voice', msg: r.path })) toast(L('save')); await load(); draw();
    });
    // the same on the new-task form: kept on the phone until the task is saved, then sent
    S.addAtt = (files) => { S.att = S.att || []; const room = MAX_PHOTOS - S.att.filter((a) => a.kind === 'Photo').length;
      if (files.length > room) toast(L('atMax'), true);
      files.slice(0, Math.max(0, room)).forEach((f) => S.att.push({ kind: 'Photo', blob: f, url: URL.createObjectURL(f) })); keep(); draw(); };
    on('[data-fcam]', async () => S.addAtt(await pickPhotos(true)));
    on('[data-fpick]', async () => S.addAtt(await pickPhotos(false)));
    on('[data-attdel]', (b) => { const a = (S.att || []).splice(+b.dataset.attdel, 1)[0]; if (a && a.url) URL.revokeObjectURL(a.url); keep(); draw(); });
    on('[data-attplay]', (b) => { const a = (S.att || [])[+b.dataset.attplay]; if (a) { try { new Audio(a.url).play(); } catch { } } });
    on('[data-fvoice]', async (b) => {
      if (S.rec) return S.rec.stop();
      const rc = await record(VOICE_MS, voiceTick('[data-fvoice]')); if (!rc) return toast(L('micNo'), true);
      S.rec = rc; b.textContent = '● ' + L('stopRec'); b.classList.add('on');
      const v = await rc.done; S.rec = null;
      if (v) { S.att = S.att || []; S.att.push({ kind: 'Voice', blob: v.blob, ext: v.ext, url: URL.createObjectURL(v.blob) }); }
      if (S.form === 'task') { keep(); draw(); }
    });
    on('[data-photo]', async (b) => { const u = await signedUrl('task-files', b.dataset.photo); if (u) lightbox(u); else toast(L('upFail'), true); });
    on('[data-voice]', async (b) => { const u = await signedUrl('task-files', b.dataset.voice); if (!u) return toast(L('upFail'), true); try { new Audio(u).play(); } catch { } });
    root.querySelectorAll('img.tk-thumb[data-photo]').forEach(async (im) => { const s = await signedUrl('task-files', im.dataset.photo); if (s) im.src = s; });
    on('[data-help]', async (b) => { if (!val('th')) return toast(L('who'), true); if (!val('thm').trim()) return toast(L('whatNeed'), true);
      await after(await save('ruh_task_note', { p: { id: S.open, msg: val('thm'), help: val('th') } }, b)); draw(); });
    on('[data-hclose]', async (b) => { if (await ask()) { await after(await save('ruh_task_note', { p: { id: S.open, do: 'closehelp', help_id: b.dataset.hclose } }, b)); draw(); } });
    on('[data-rstop]', async (b) => { if (await ask()) { await after(await save('ruh_repeat_save', { p: { do: 'stop', id: b.dataset.rstop } }, b)); draw(); } });
    on('[data-newm]', () => { S.form = 'meet'; S.medit = ''; S.mkind = ''; S.mpriv = false; S.open = ''; draw(); });
    on('[data-medit]', (b) => { const e = D().events.find((x) => x.id === b.dataset.medit) || {}; S.form = 'meet'; S.medit = b.dataset.medit; S.mkind = e.kind || 'Meeting'; S.mpriv = !!e.private; draw(); });
    on('[data-mkind]', (b) => { S.mkind = b.dataset.mkind; root.querySelectorAll('[data-mkind]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-mpv]', (b) => { S.mpriv = !S.mpriv; b.classList.toggle('on', S.mpriv); b.setAttribute('aria-pressed', String(S.mpriv)); });
    on('[data-mpriv]', async (b) => { const e = D().events.find((x) => x.id === b.dataset.mpriv) || {}; await after(await save('ruh_meeting_save', { p: { do: 'private', id: b.dataset.mpriv, private: !e.private } }, b)); draw(); });
    on('[data-mfix]', (b) => { S.form = 'mfix'; S.mfix = b.dataset.mfix; S.mff = 'Date'; draw(); });
    on('[data-mff]', (b) => { S.mff = b.dataset.mff; draw(); });
    on('[data-mfsend]', async (b) => { const f = S.mff || 'Date', v = f === 'Time' ? `${val('mfs')}-${val('mfe')}` : val('mfv');
      if (await after(await save('ruh_task_fix', { p: { do: 'ask', id: S.mfix, field: f, value: v, reason: val('mfr') } }, b))) { toast(L('fixSent')); S.form = ''; S.more = null; draw(); } });
    on('[data-cf]', (b) => { S.cf = b.dataset.cf; draw(); });
    on('[data-cv]', (b) => { S.cv = b.dataset.cv; draw(); });
    const cw = root.querySelector('#cwho'); if (cw) cw.onchange = () => { S.cwho = cw.value; draw(); };
    const fs = root.querySelector('#fs'); if (fs) fs.onchange = () => { S.sort = fs.value; draw(); };
    on('[data-day]', (b) => { S.day = b.dataset.day; S.mon = S.day.slice(0, 7); draw(); });
    on('[data-mon]', (b) => { const [y, m] = (S.mon || D().today.slice(0, 7)).split('-').map(Number), n = new Date(Date.UTC(y, m - 1 + +b.dataset.mon, 1));
      S.mon = n.toISOString().slice(0, 7); S.day = S.mon === D().today.slice(0, 7) ? D().today : S.mon + '-01'; draw(); });
    on('[data-msave]', async (b) => {
      const g = Array.from((root.querySelector('#mg') || { selectedOptions: [] }).selectedOptions).map((o) => o.value);
      const mp = { title: val('mt'), kind: S.mkind || 'Meeting', date: val('md'), start: val('ms'), end: val('me'), place: val('mp'), notes: val('mn'), people: g, private: !!S.mpriv };
      if (S.medit) Object.assign(mp, { do: 'edit', id: S.medit });
      const mr = await save('ruh_meeting_save', { p: mp }, b);
      if (await after(mr)) {
        const eid = mr.id || S.medit || '';
        if (eid && (S.mcolour || '') !== (((D().events.find((x) => x.id === eid) || {}).colour) || '')) await save('ruh_cal_colour', { p: { id: eid, kind: 'event', colour: S.mcolour || '' } });
        if (eid && (S.mremind || '') !== (((D().events.find((x) => x.id === eid) || {}).remind) || '')) await save('ruh_cal_remind', { p: { id: eid, kind: 'event', remind: S.mremind || '' } });
        S.form = ''; S.medit = ''; S.mcolour = undefined; S._mcolKey = null; S.mremind = undefined; S._mremKey = null; S.tab = 'cal'; draw();
      }
    });
    on('[data-mcancel]', async (b) => { if (await ask()) { await after(await save('ruh_meeting_save', { p: { do: 'cancel', id: b.dataset.mcancel } }, b)); draw(); } });
    on('[data-hadd]', async (b) => { await after(await save('ruh_holiday_save', { p: { date: val('hd'), name: val('hn') } }, b)); draw(); });
    on('[data-hoff]', async (b) => { if (await ask()) { await after(await save('ruh_holiday_save', { p: { do: 'off', id: b.dataset.hoff } }, b)); draw(); } });
    on('[data-part]', (b) => { S.part = b.dataset.part; root.querySelectorAll('[data-part]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-lask]', async (b) => { S.lvf = { f: val('lf'), t: val('lt'), r: val('lr') };
      if (!S.lrs) return toast(L('reason'), true);
      if (await after(await save('ruh_leave_save', { p: { do: 'ask', from: S.lvf.f, to: S.lvf.t, part: S.lvf.f === S.lvf.t ? S.part || 'Full' : 'Full', reason: S.lrs, notes: S.lvf.r } }, b))) { S.lvf = null; S.lform = false; S.lrs = ''; } draw(); });
    on('[data-lrs]', (b) => { S.lvf = { f: val('lf'), t: val('lt'), r: val('lr') }; S.lrs = b.dataset.lrs; draw(); });
    on('[data-lgo]', (b) => { S.tab = 'leave'; S.lform = true; S.open = ''; S.form = ''; if (b.dataset.lgo) S.lvf = { f: b.dataset.lgo, t: b.dataset.lgo, r: '' }; draw(); });
    const lv = (k, d) => on(`[data-${k}]`, async (b) => { if (d !== 'approve' && !(await ask())) return; const nb = root.querySelector(`[data-lnote="${b.dataset[k]}"]`);
      await after(await save('ruh_leave_save', { p: { do: d, id: b.dataset[k], ...(nb && nb.value.trim() ? { note: nb.value.trim() } : {}) } }, b)); draw(); });
    lv('lok', 'approve'); lv('lno', 'reject'); lv('lwd', 'withdraw'); lv('lcan', 'cancel'); lv('lask2', 'askcancel');
    on('.lk-stats [data-go]', (b) => { const go = b.dataset.go; if (go === 'help') return; if (go === 'leavewait') S.tab = 'leave'; else { S.tab = 'tasks'; S.who = go === 'teamlate' ? 'team' : go === 'today' || go === 'late' ? go : 'mine'; } draw(); });
    const sum = root.querySelector('[data-sum]');
    if (sum) sum.ontoggle = async () => { if (!sum.open || S.sum) return;
      try { S.sum = await rpc('ruh_task_summary', { p_real: viewReal() }); } catch (e) { S.sum = []; toast(String(e.message || e), true); } draw(); };
    HB.wire(on, val);   // last, so the hub screens own their Back / Open
  };
  const loadMore = async () => {
    try { S.more = await rpc('ruh_tasks_more', { p_real: viewReal() }); } catch (e) { S.more = S.more || { requests: [] }; toast(String(e.message || e), true); }
    if (D().me.sa) { try { S.arch = await rpc('ruh_task_arch', { p_real: viewReal() }); } catch { S.arch = null; } }   // the archive with files (Super Admin)
    if (S.tab === 'more' && !S.open && !S.form) draw();
  };
  const load = async () => {
    try { const d = await rpc('ruh_tasks_home', { p_real: viewReal() });
      // finished tasks have left the lists; leaders still get the last 30 days for Insights and "Given by me"
      if (d && d.me && d.me.leader) { try { d.done_recent = await rpc('ruh_tasks_done_recent', { p_real: viewReal() }); } catch { d.done_recent = (S.d && S.d.done_recent) || []; } }
      S.d = d; LS.put('ruh.tasks', S.d); } catch (e) { if (!S.d) toast(String(e.message || e), true); }
    LIVE = !!(S.d && S.d.me && S.d.me.live);   // the server says if Tasks saves are real for me
    if (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) draw();
    HB.load();
  };
  // deep link: restore the open task / My-day segment from the URL on cold load + Back/forward (direct-set, data already loaded) — Ankit 22 Dec
  const onRoute = (e) => { if (!e.detail || e.detail.app !== 'tasks') return; const it = e.detail.item || [];
    if (it[0] === 'open' && it[1]) { if (S.open !== it[1] || S.form) { S.open = it[1]; S.form = ''; draw(); } return; }
    const who = it[0] && ['mine', 'team', 'today', 'late'].includes(it[0]) ? it[0] : '';
    let ch = false; if (S.open || S.form) { S.open = ''; S.form = ''; ch = true; } if (who && S.who !== who) { S.who = who; ch = true; } if (ch) draw(); };
  try { if (window.__ruhTaskRoute) removeEventListener('ruh:route', window.__ruhTaskRoute); window.__ruhTaskRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  // paste a screenshot (Ctrl+V): onto the new-task form, or onto the open task
  const onPaste = (e) => { if (!root.querySelector('#tkh')) return; const f = clipImages(e); if (!f.length) return;
    if (S.form === 'task' && root.querySelector('[data-fpick]')) { e.preventDefault(); S.addAtt && S.addAtt(f); }
    else if (S.open && !S.form && root.querySelector('[data-addphotos]')) { e.preventDefault(); S.sendPhotos && S.sendPhotos(f, root.querySelector('[data-addphotos]')); } };
  try { if (window.__ruhTaskPaste) document.removeEventListener('paste', window.__ruhTaskPaste); window.__ruhTaskPaste = onPaste; } catch { }
  document.addEventListener('paste', onPaste);
  draw(); load();
  // smart refresh: every 20 s while this screen is open and nobody is typing
  const timer = setInterval(() => { if (!root.querySelector('#tkh')) { HB.stop(); return clearInterval(timer); } if ((!S.form || S.form === 'roll') && !S.rec && !S.busyUp) { load(); if (S.tab === 'more') loadMore(); } }, 20000);
}
