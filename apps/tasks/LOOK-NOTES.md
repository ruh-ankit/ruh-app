# Tasks — notes for the look chat (L6), from H14 · 1 Dec 2026 03:00

Read with Ankit's Ruh Look Spec (1 Dec 2026). Screen only — no change to saves, data or permissions.

## Before you start
- **Base your branch on `app/task` (PR #13), not on main.** PR #13 rewrites most of `web/apps/tasks/screens.js` (month calendar, More tab, corrections, filters, real-item read-only). Starting from main will conflict everywhere. Best: the lead merges #13 first.
- From now on H14 does **not** edit `screens.js` unless agreed in the lead chat. H14 keeps the database doors (`ruh_task*`, `ruh_leave_save`, `ruh_meeting_save`, `ruh_holiday_save`, `ruh_repeat_save`, `ruh_tasks_more`, `ruh_task_summary`).
- Tests that must stay green: `tests/web_tasks_test.cjs`, `tests/web_tasks_parity_test.cjs` (they click `data-*` hooks — keep every `data-…` attribute and `id` such as `#tt #tw #td #tc #th #thm #fv #fr #lf #lt #lr #fq #fp #fd`).

## Tabs (bottom bar = 5, fits the spec)
My day · Tasks · Calendar · Leave · More. PC should use the shared left rail (L1) — nothing app-specific.

## Gaps against the spec, by tab
**All tabs**
- Icons: the app still uses emoji (🙋 help, 🎉 holiday, 🌴 leave, 🔒 private, 💬 updates, • dot on calendar days). Spec: one line-icon set (Lucide style).
- Main button sits at the top in the page flow ("New task", "New meeting", "Send" on Leave). Spec: sticky bottom on phone, top-right on PC.
- Loading shows a "…" card. Spec: light skeletons.
- `<main>` is `max-width:860px`; spec says about 1100px. Bottom padding 88px was added so the floating Problem link covers nothing — keep it (or the shell moves the link).

**My day**
- Summary line under the date ("1 task · 1 meeting · 1 late") + count rows (help, late, due today, team late, leave waiting) — fine as "one number + one unit".
- Empty state: "Nothing for today. Well done!" + main button — matches the spec.
- Super Admin "Morning summary" panel (closed `<details>`) — fine; chip "Not sent in TEST".

**Tasks**
- One chip row (Mine · Team · Today · Late · Done) + a closed "Filter" (search, person, department). OK — keep to one row; search should be full content width.
- Task cards can show up to 4 chips (TEST, Urgent, Head told / GM told, status). Spec: one chip on the right. Suggest: one chip by priority — Late/Head told/GM told > Urgent > status; TEST as a small grey tag in the grey line.
- Task screen: main button (Start / Done) + "⋯" menu (Edit, To do, Correction, Archive). Done task: Reopen / Archive in "⋯" for the Super Admin.
- New / edit task form: Normal / Urgent chips + 🔒 Private chip (Owner / SA), checklist add, repeat in a closed panel (Daily / Weekly / Monthly + weekday chips or day-of-month). These chips are pickers, not tabs.

**Calendar**
- Month grid uses inline CSS grid of `.chip` buttons (selected day = `.on`, today = maroon outline). Might deserve a shared "calendar" part from L1.
- Day list + "Coming up" (next 6). Holidays panel closed (SA).

**Leave**
- Form (from / to / part / reason) then lists. Approve is the main button on a waiting row; Reject / Cancel in "⋯". Own approved leave: "Ask to cancel"; SA sees chip "Cancel asked".
- Nobody approves their own leave (rule, not a bug).

**More**
- Requests (chips Pending · Approved · Rejected · All) — that's a second chip row on this tab only; fine as long as it's the only one.
- SA panels, all closed: Google app requests (read only), Activity, People, Invites (held), Settings, Archive (Restore).

## Words
All labels are in the `W` object at the top of `screens.js` (EN / HI / BN). Help text only behind "?" (`howTo`). Longest chips to check at 390px in Bengali: "আবার খুলুন", "বাতিল করতে বলুন", "ছুটি অপেক্ষায়".
