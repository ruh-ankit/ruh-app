// web/shared/po_reports_full.js
// Premium PO Reports screen — faithful port of the approved mock, on LIVE data, 3 languages.
// READ-ONLY. Shown inside the PO app and inside Ruh Central. No money/floor change.
// Data: rpc('ruh_po_report_ops',{p_from,p_to}) -> { lines, receipts, closures, rates }.
// Localisation follows the app: labels through t() (DICT keyed by the English string);
// dynamic sentences through sent({en,hi,bn}). Missing hi/bn fall back to English.

import { printFoot } from './ui.js';
import { lang } from './words.js';
import { fmtNum, fmtMoney, fmtDate, fmtTime } from './format.js';   // plain-look rule: numbers/dates formatted only here

const CSS = `.rpf{
  --ink:#14211E; --ink2:#56645F; --mut:#56645F; --line:#DCD9CA; --line2:#F1EDE2;
  --paper:#F6F2E8; --card:#ffffff; --accent:#0F3B33; --accent2:#0F3B33; --gold:#A5803F;
  --good:#1B6E45; --warn:#9A4D08; --bad:#A8322A; --chip:#F1EDE2;
  --h0:#efe6d8; --h1:#e7cbb0; --h2:#d99e7e; --h3:#c66a52; --h4:#a23a3a;
  --sh:0 1px 2px rgba(40,25,20,.05),0 8px 24px rgba(40,25,20,.06);
} .rpf *{box-sizing:border-box} .rpf html, .rpf body{margin:0} .rpf body{background:var(--paper);color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased} .rpf .rhead{font-family:inherit} .rpf .wrap{max-width:1180px;margin:0 auto;padding:0 18px 80px} .rpf /* top bar */
.bar{position:sticky;top:0;z-index:30;background:rgba(250,247,242,.88);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)} .rpf .bar .in{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:16px;padding:12px 18px} .rpf .brand{display:flex;align-items:center;gap:12px} .rpf .logo{width:40px;height:40px;border-radius:11px;background:linear-gradient(145deg,var(--accent),var(--accent2));display:grid;place-items:center;color:#fff;font-family:inherit;font-size:23px;font-weight:700;box-shadow:var(--sh)} .rpf .brand b{font-size:17px;letter-spacing:.3px} .rpf .brand small{display:block;color:var(--mut);font-size:11.5px;letter-spacing:.3px;} .rpf .actions{margin-left:auto;display:flex;gap:8px} .rpf .btn{border:1px solid var(--line);background:var(--card);color:var(--ink);padding:8px 13px;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:.15s} .rpf .btn:hover{border-color:var(--gold);transform:translateY(-1px);box-shadow:var(--sh)} .rpf .btn.p{background:var(--accent);color:#fff;border-color:var(--accent)} .rpf .btn.p:hover{background:var(--accent2)} .rpf /* controls */
.controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:20px 0 6px} .rpf .seg{display:inline-flex;background:var(--chip);border-radius:11px;padding:3px} .rpf .seg button{border:0;background:transparent;padding:7px 14px;border-radius:9px;font-size:13px;font-weight:600;color:var(--ink2);cursor:pointer} .rpf .seg button.on{background:var(--card);color:var(--accent);box-shadow:var(--sh)} .rpf .cl{color:var(--mut);font-size:12.5px;margin-left:4px} .rpf /* hero */
.hero{margin:14px 0 6px} .rpf .hero h1{font-size:30px;margin:0 0 4px;letter-spacing:-.4px} .rpf .hero p{margin:0;color:var(--ink2);max-width:760px} .rpf /* tabs */
.tabs{display:flex;gap:4px;flex-wrap:wrap;margin:22px 0 18px;border-bottom:1px solid var(--line)} .rpf .tabs button{border:0;background:transparent;padding:11px 15px;font-size:13.5px;font-weight:600;color:var(--mut);cursor:pointer;border-bottom:2.5px solid transparent;margin-bottom:-1px} .rpf .tabs button.on{color:var(--accent);border-color:var(--accent)} .rpf .tabs button:hover{color:var(--ink)} .rpf .tabsep{width:1px;height:18px;background:var(--line);margin:0 5px;align-self:center;flex:none} .rpf #groups{margin:22px 0 10px} .rpf .subtabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 20px} .rpf .subtabs button{border:0;background:var(--chip);padding:7px 13px;font-size:12.5px;font-weight:600;color:var(--ink2);cursor:pointer;border-radius:999px} .rpf .subtabs button.on{background:var(--accent);color:#fff} .rpf .subtabs button:hover{filter:brightness(.97)} .rpf #filterbar{margin:0 0 18px;padding:12px 14px;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh)} .rpf .sel, .rpf .inp{border:1px solid var(--line);background:var(--card);border-radius:9px;padding:7px 11px;font-size:13px;color:var(--ink);font-family:inherit} .rpf .inp{min-width:220px;flex:1;max-width:340px} .rpf select.sel, .rpf input.sel, .rpf .inp{width:auto;display:inline-block;margin:0} .rpf select.sel{max-width:100%} .rpf .sel:hover{border-color:var(--gold)} .rpf .inp:focus, .rpf .sel:focus{outline:none;border-color:var(--gold)} .rpf /* sections */
section{display:none;animation:f .25s ease} .rpf section.on{display:block}
@keyframes f{from{opacity:0;transform:translateY(5px)} .rpf to{opacity:1;transform:none}} .rpf .sh{display:flex;align-items:baseline;gap:10px;margin:26px 0 12px} .rpf .sh h2{font-size:20px;margin:0;letter-spacing:-.2px} .rpf .sh span{color:var(--mut);font-size:13px} .rpf .lead{background:linear-gradient(120deg,#fff,var(--ivory,#F6F2E8));border:1px solid var(--line);border-left:3px solid var(--gold);border-radius:12px;padding:13px 16px;margin:0 0 18px;color:var(--ink2);box-shadow:var(--sh)} .rpf .lead b{color:var(--ink)} .rpf /* kpi */
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px} .rpf .kpi{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:15px 16px;box-shadow:var(--sh)} .rpf .kpi .k{color:var(--mut);font-size:12px;font-weight:600;;letter-spacing:.3px} .rpf .kpi .v{font-size:27px;font-weight:700;margin-top:5px;letter-spacing:-.5px} .rpf .kpi .v small{font-size:14px;font-weight:600;color:var(--mut)} .rpf .kpi .s{font-size:12px;color:var(--ink2);margin-top:3px} .rpf /* cards row */
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:14px} .rpf .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 17px;box-shadow:var(--sh)} .rpf .card h3{margin:0 0 12px;font-size:14px;letter-spacing:.2px} .rpf .bar2{display:flex;align-items:center;gap:10px;margin:8px 0} .rpf .bar2 .lab{width:108px;font-size:12.5px;color:var(--ink2);flex:none} .rpf .track{flex:1;height:9px;background:var(--line2);border-radius:6px;overflow:hidden} .rpf .fill{height:100%;border-radius:6px} .rpf .bar2 .num{width:60px;text-align:right;font-size:12.5px;font-weight:600;flex:none} .rpf /* table */
.tbl{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;box-shadow:var(--sh);font-size:13.5px} .rpf .tbl th, .rpf .tbl td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--line2)} .rpf .tbl thead th{background:var(--ivory,#F6F2E8);font-size:11.5px;;letter-spacing:.3px;color:var(--mut);cursor:pointer;white-space:nowrap} .rpf .tbl tbody tr:hover{background:var(--ivory,#F6F2E8)} .rpf .tbl td.n, .rpf .tbl th.n{text-align:right;font-variant-numeric:tabular-nums} .rpf .tbl .b{font-weight:600} .rpf .tbl tr:last-child td{border-bottom:0} .rpf .pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600} .rpf .pg{background:var(--green-soft,#E2F1E8);color:var(--good)} .rpf .pw{background:var(--amber-soft,#FBE8D3);color:var(--warn)} .rpf .pb{background:var(--maroon-soft,#E6EFE9);color:var(--bad)} .rpf .pn{background:var(--chip);color:var(--ink2)} .rpf .scrollx{overflow-x:auto;border-radius:14px} .rpf /* heatmap */
.hm{border-collapse:separate;border-spacing:0;font-size:12.5px;min-width:620px} .rpf .hm th, .rpf .hm td{padding:9px 10px;border-bottom:1px solid #fff;text-align:center;white-space:nowrap} .rpf .hm thead th{background:var(--ivory,#F6F2E8);color:var(--ink2);font-size:11px;;letter-spacing:.3px;position:sticky;left:auto} .rpf .hm tbody th{text-align:left;background:var(--card);font-weight:600;max-width:230px;overflow:hidden;text-overflow:ellipsis} .rpf .hm td{color:var(--ink,#14211E);font-weight:600;font-variant-numeric:tabular-nums} .rpf .hm td.z{color:var(--faint,#A9B2AD);font-weight:400} .rpf .legend{display:flex;align-items:center;gap:6px;margin:8px 2px;font-size:12px;color:var(--mut)} .rpf .legend i{width:20px;height:12px;border-radius:3px;display:inline-block} .rpf /* split cards */
.splits{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px} .rpf .split h4{margin:0 0 3px;font-size:14px} .rpf .split .sub{color:var(--mut);font-size:12px;margin-bottom:10px} .rpf .mini{width:100%;border-collapse:collapse;font-size:12.5px} .rpf .mini th, .rpf .mini td{padding:6px 8px;border-bottom:1px solid var(--line2);text-align:right} .rpf .mini th:first-child, .rpf .mini td:first-child{text-align:left} .rpf .mini thead th{color:var(--mut);font-size:11px;} .rpf .best{background:var(--green-soft,#E2F1E8)} .rpf /* phase2 */
.ph2{border:1.5px dashed var(--line);border-radius:14px;padding:18px;background:repeating-linear-gradient(45deg,var(--ivory,#F6F2E8),var(--ivory,#F6F2E8) 10px,var(--ivory,#F6F2E8) 10px,var(--ivory,#F6F2E8) 20px)} .rpf .ph2 .tag{display:inline-block;background:var(--chip);color:var(--ink2);font-size:11px;font-weight:700;;letter-spacing:.3px;padding:3px 9px;border-radius:999px;margin-bottom:8px} .rpf .ph2 h3{margin:0 0 6px} .rpf .ph2 p{margin:0;color:var(--ink2)} .rpf .note{color:var(--mut);font-size:12px;margin-top:10px} .rpf .foot{margin-top:40px;padding-top:18px;border-top:1px solid var(--line);color:var(--mut);font-size:12.5px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px} .rpf /* detailed by design */
.dwrap{display:flex;flex-direction:column;gap:10px} .rpf .dcard{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh);overflow:hidden} .rpf .dcard summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:14px;padding:13px 16px;flex-wrap:wrap} .rpf .dcard summary::-webkit-details-marker{display:none} .rpf .dcard summary::before{content:'▸';color:var(--mut);font-size:12px;transition:.15s;flex:none} .rpf .dcard[open] summary::before{transform:rotate(90deg)} .rpf .dcard summary:hover{background:var(--ivory,#F6F2E8)} .rpf .dnum{font-family:inherit;font-weight:700;font-size:17px;color:var(--ink);white-space:nowrap} .rpf .dmeta{color:var(--mut);font-size:12.5px} .rpf .dven{font-family:inherit;font-weight:700;font-size:17px;color:var(--accent);letter-spacing:.2px} .rpf .dnums{margin-left:auto;font-size:13px;font-variant-numeric:tabular-nums;color:var(--ink2);display:flex;gap:12px} .rpf .dnums b{font-weight:700;color:var(--mut);font-size:10.5px;;letter-spacing:.3px;margin-right:3px} .rpf .dnums b.pk{color:var(--accent)} .rpf .mini2{width:100%;border-collapse:collapse;font-size:12.5px;border-top:1px solid var(--line)} .rpf .mini2 th, .rpf .mini2 td{padding:8px 12px;border-top:1px solid var(--line2);text-align:left;white-space:nowrap} .rpf .mini2 thead th{background:var(--ivory,#F6F2E8);color:var(--mut);font-size:11px;;letter-spacing:.3px} .rpf .mini2 td.n, .rpf .mini2 th.n{text-align:right;font-variant-numeric:tabular-nums} .rpf .mini2 .b{font-weight:600} .rpf .mini2 tr.cg td{background:var(--ivory,#F6F2E8);border-top:1px solid var(--line2)} .rpf .mini2 .cgname{font-weight:800;color:var(--ink);font-size:13px;letter-spacing:.3px} .rpf .mini2 .clot{font-weight:400;color:var(--mut);font-size:11.5px} .rpf .mini2 td.it{padding-left:24px;color:var(--ink2)}
@media(max-width:560px){.dnums{margin-left:0;width:100%}} .rpf /* toast */
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(20px);background:var(--ink);color:#fff;padding:12px 18px;border-radius:12px;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:.25s;z-index:60} .rpf .toast.on{opacity:1;transform:translateX(-50%) translateY(0)}

@media(max-width:560px){.hero h1{font-size:24px} .rpf .kpi .v{font-size:22px} .rpf .actions .lbl{display:none}}

.rpf .lk{cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px} .rpf .pa{background:var(--violet-soft,#ECE6F6);color:var(--violet,#5A3D91)}
.rpf .how{margin-top:16px;background:var(--ivory,#F6F2E8);border:1px solid var(--line);border-radius:12px;padding:11px 15px;font-size:13.5px;color:var(--ink2)} .rpf .how summary{cursor:pointer;font-weight:700;color:var(--accent);list-style:none} .rpf .how summary::-webkit-details-marker{display:none} .rpf .how ul{margin:8px 0 2px;padding-left:18px} .rpf .how li{margin:4px 0} .rpf .how b{color:var(--ink)} .rpf #filterbar .dt{max-width:150px}
.rpf .dueprint{display:none}
@media screen{.rpf.tidy .bar{display:none}}
.rpf.tidy .hero{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0 4px;margin:0} .rpf.tidy .hero h1{font-size:19px;margin:0;line-height:1.2} .rpf.tidy .hero .actions{display:flex;gap:6px}
.rpf.tidy #groups,.rpf.tidy #subtabs{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:4px;scrollbar-width:none;margin:4px 0;padding-bottom:2px} .rpf.tidy #groups::-webkit-scrollbar,.rpf.tidy #subtabs::-webkit-scrollbar{display:none} .rpf.tidy #groups button,.rpf.tidy #subtabs button{flex:0 0 auto;white-space:nowrap}
.rpf.tidy #filterbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;margin:4px 0 8px} .rpf.tidy #fSearch{flex:1 1 160px;min-width:0}
.rpf.tidy #fMore{flex-direction:column;align-items:stretch!important;gap:8px!important;border-top:1px solid var(--edge,#DCD9CA);padding-top:8px;margin-top:2px}
.rpf.tidy .frow{display:flex;flex-wrap:wrap;gap:6px;align-items:center} .rpf.tidy .frow .flab{min-width:92px;font-weight:600} .rpf.tidy .frow .sel{max-width:100%} .rpf.tidy .frow input[type=date]{height:36px;padding:4px 8px;width:150px}
.rpf.tidy input[type=checkbox]{width:18px;height:18px;min-height:0;padding:0;flex:0 0 18px;appearance:auto;-webkit-appearance:checkbox}
.rpf details.ublock>summary::-webkit-details-marker{display:none}
.rpf .plogo{display:none} @media print{.rpf .plogo{display:block;height:30px;width:auto;margin-right:10px} .rpf.tidy .hero{justify-content:flex-start} .rpf .noprint{display:none!important}}
.rpf .duea details.its summary{cursor:pointer;list-style:none;color:var(--maroon,#0F3B33)} .rpf .duea details.its summary::-webkit-details-marker{display:none} .rpf .duea details.its[open]{font-size:12px;color:var(--mute,#56645F)}
.rpf .duea{font-size:13px;color:var(--ink,#14211E)}
.rpf .duea .dp-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:8px 0 4px}
.rpf .duea .dp-kp div{border:1px solid var(--edge,#DCD9CA);border-radius:10px;padding:8px 10px;font-size:12px;color:var(--mute,#56645F);background:#fff} .rpf .duea .dp-kp b{display:block;font-size:19px;color:var(--ink,#14211E)} .rpf .duea .dp-kp .r b{color:var(--red,#A8322A)}
.rpf .duea .dpa{margin-top:6px;border:1px solid var(--edge,#DCD9CA);border-radius:10px;overflow:hidden;background:#fff}
.rpf .duea .dp-v{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;background:#fff;color:var(--ink,#14211E);padding:10px 12px;cursor:pointer;list-style:none;min-height:44px} .rpf .duea .dpa[open]>.dp-v{background:var(--ivory,#F6F2E8);border-bottom:1px solid var(--edge,#DCD9CA)} .rpf .duea .dp-v::-webkit-details-marker{display:none}
.rpf .duea .dp-v b{font-size:15px;color:var(--maroon,#0F3B33);text-transform:none} .rpf .duea .dp-v span{color:var(--mute,#56645F);font-size:12px} .rpf .duea .dp-v em{margin-left:auto;font-style:normal;font-weight:600;font-size:13px;color:var(--ink,#14211E)}
.rpf .duea .dp-t{width:100%;min-width:640px;border-collapse:collapse;table-layout:fixed}
.rpf .duea .dp-t th{text-align:left;font-size:11px;color:var(--mute,#56645F);font-weight:600;padding:6px 8px;border-bottom:1px solid var(--edge,#DCD9CA);background:var(--ivory,#F6F2E8)}
.rpf .duea .dp-t td{padding:6px 8px;vertical-align:middle;overflow-wrap:anywhere} .rpf .duea .dp-t tr.f td{border-top:1px solid var(--edge,#DCD9CA)} .rpf .duea .dp-t tr.c td{border-top:1px dotted var(--edge,#DCD9CA)}
.rpf .duea .dp-t .n{text-align:right} .rpf .duea .dp-t .d{font-weight:700;font-size:15px;color:var(--maroon,#0F3B33)} .rpf .duea .dp-t .d small,.rpf .duea .dp-t .dp-c small{display:block;font-weight:400;font-size:11px;color:var(--mute,#56645F)}
.rpf .duea .dp-t .du,.rpf .duea .dp-t .lt{font-weight:700} .rpf .duea .dp-t tr.tt td{border-top:1.5px solid var(--maroon,#0F3B33);font-weight:700;background:var(--ivory,#F6F2E8)}
.rpf .duea .dp-p{font-size:11px;padding:2px 7px;border-radius:9px;white-space:nowrap;display:inline-block} .rpf .duea .dp-p.l{background:var(--red-soft,#F8E6E3);color:var(--red,#A8322A)} .rpf .duea .dp-p.s{background:var(--amber-soft,#FBE8D3);color:var(--amber,#9A4D08)} .rpf .duea .dp-p.x{background:var(--tint,#F1EDE2);color:var(--mute,#56645F)}
.rpf .duea .dp-ft{margin-top:10px;font-size:12px;color:var(--mute,#56645F)}
.rpf .nu{display:none}
@media (max-width:640px){.rpf .duea.prt .dp-t{font-size:12px} .rpf .duea.prt .dp-t td,.rpf .duea.prt .dp-t th{padding:5px 3px} .rpf .duea.prt .dp-t .d{font-size:13px} .rpf .duea .dp-t{min-width:0;table-layout:auto} .rpf .duea .dp-t td{overflow-wrap:break-word;word-break:normal} .rpf .duea .dp-t th{white-space:nowrap;font-size:10px} .rpf .duea .dp-p{white-space:nowrap;padding:2px 5px} .rpf .duea .nu{display:inline-block!important} .rpf .duea .x-u,.rpf .duea .x-o,.rpf .duea .x-l,.rpf .duea .x-e,.rpf .duea .x-h,.rpf .duea tr.tt{display:none} .rpf .duea .dp-t td,.rpf .duea .dp-t th{padding:6px 4px}}
@media print{.rpf .duea:not(.prt){display:none} .rpf .duea.prt .controls{display:none} .rpf .duea.prt .dpa{break-inside:auto;border:0;margin-top:8px} .rpf .duea.prt .dp-v{background:#fff;color:#000;border-top:1.5px solid var(--maroon,#0F3B33);padding:4px 0;min-height:0} .rpf .duea.prt .dp-t{min-width:0;font-size:9.5px;table-layout:auto} .rpf .duea.prt .dp-t td{overflow-wrap:break-word;word-break:normal} .rpf .duea.prt .dp-p{white-space:nowrap} .rpf .duea.prt .x-h{display:table-cell} .rpf .duea.prt .dp-t td,.rpf .duea.prt .dp-t th{padding:2px 4px}}
@page rpfdue{size:A4;margin:9mm 9mm 14mm}
@media print{
  @page{size:A4;margin:11mm}
  .rpf .xp{display:none!important}
  :root:has(.rpf section.on .dueprint),:root:has(.rpf section.on .dueprint) body{page:rpfdue}   /* the whole document is on the same named page, so the list starts on page 1 (it used to leave page 1 blank) */
  .rpf:has(section.on .dueprint) .hero{display:none!important}
  .rpf section.on:has(.dueprint)>*:not(.dueprint){display:none!important}
  .rpf .dueprint{display:block;page:rpfdue;font-family:Arial,Helvetica,sans-serif;color:var(--ink,#14211E);font-size:9.5px;line-height:1.25}
  .rpf .dp-top{display:flex;align-items:center;gap:9px;border-bottom:1.2px solid var(--maroon,#0F3B33);padding-bottom:5px}
  .rpf .dp-top img{height:28px;width:28px;object-fit:contain} .rpf .dp-top b{font-size:16px;color:var(--maroon,#0F3B33);flex:1} .rpf .dp-top small{font-size:9px;color:var(--mute,#56645F);text-align:right}
  .rpf .dp-kp{display:flex;gap:6px;margin:7px 0 4px} .rpf .dp-kp div{flex:1;border:1px solid var(--edge,#DCD9CA);border-radius:6px;padding:4px 7px;font-size:8.5px;color:var(--mute,#56645F)} .rpf .dp-kp b{display:block;font-size:13px;color:var(--ink,#14211E)} .rpf .dp-kp .r b{color:var(--red,#A8322A)}
  .rpf .dp-v{display:flex;align-items:baseline;gap:8px;background:var(--maroon,#0F3B33);color:#fff;padding:4px 7px;border-radius:5px 5px 0 0;margin-top:8px;font-size:10px;break-after:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .rpf .dp-v b{font-size:12.5px} .rpf .dp-v span{opacity:.88} .rpf .dp-v em{margin-left:auto;font-style:normal;font-weight:700;font-size:11px}
  .rpf .dp-t{width:100%;border-collapse:collapse;table-layout:fixed}
  .rpf .dp-t th{text-align:left;font-size:8px;color:var(--mute,#56645F);font-weight:600;padding:2.5px 5px;border-bottom:1px solid var(--edge,#DCD9CA);background:var(--ivory,#F6F2E8);-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .rpf .dp-t td{padding:2.2px 5px;vertical-align:middle;overflow:hidden;text-overflow:ellipsis} .rpf .dp-t tr{break-inside:avoid}
  .rpf .dp-t tr.f td{border-top:1px solid var(--edge,#DCD9CA)} .rpf .dp-t tr.c td{border-top:1px dotted var(--edge,#DCD9CA)}
  .rpf .dp-t .n{text-align:right} .rpf .dp-t .d{font-weight:700;font-size:12px;color:var(--maroon,#0F3B33)} .rpf .dp-t .d small,.rpf .dp-t .dp-c small{display:block;font-weight:400;font-size:7.5px;color:var(--mute,#56645F)}
  .rpf .dp-t .it{color:var(--mute,#56645F)} .rpf .dp-t .du{font-weight:700} .rpf .dp-t .lt{font-weight:700;font-size:11px}
  .rpf .dp-p{font-size:8px;padding:1px 5px;border-radius:8px;white-space:nowrap;-webkit-print-color-adjust:exact;print-color-adjust:exact} .rpf .dp-p.l{background:var(--red-soft,#F8E6E3);color:var(--red,#A8322A)} .rpf .dp-p.s{background:var(--amber-soft,#FBE8D3);color:var(--amber,#9A4D08)} .rpf .dp-p.x{background:var(--tint,#F1EDE2);color:var(--mute,#56645F)}
  .rpf .dp-t tr.tt td{border-top:1.2px solid var(--maroon,#0F3B33);font-weight:700;background:var(--ivory,#F6F2E8);-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .rpf .dp-ft{margin-top:8px;font-size:8px;color:var(--mute,#56645F)}
  .rpf .how{display:none!important}
  .rpf .bar,.rpf .tabs,.rpf .subtabs,.rpf #groups,.rpf #subtabs,.rpf #filterbar,.rpf .controls,.rpf .actions,.rpf .toast,.rpf .foot{display:none!important}
  .rpf section{display:none!important} .rpf section.on{display:block!important;break-inside:auto}
  .rpf .wrap{max-width:none;padding:0} .rpf .hero{margin:0 0 8px} .rpf .hero h1{font-size:20px}
  .rpf .scrollx{overflow:visible!important}
  .rpf .dcard{break-inside:avoid;box-shadow:none} .rpf .tbl,.rpf .card,.rpf .kpi,.rpf .hm{box-shadow:none}
  .rpf .sh{break-after:avoid;margin:16px 0 8px} .rpf .dcard summary::before{display:none}
}`;

// ---- static UI labels. DICT.en is an identity Proxy (returns the English key as-is);
//      hi/bn hold overrides keyed by that same English string. Missing -> English. ----
const DICT = {
  en: new Proxy({}, { get: (_, k) => (typeof k === 'string' ? k : '') }),
  hi: {
    "(no challan)": "(कोई चालान नहीं)",
    "16–30 days late": "16–30 दिन देर",
    "1–15 days late": "1–15 दिन देर",
    "A fabric with one vendor stops if that vendor fails. These are the first places to add a backup supplier or hold buffer stock.": "जिस फ़ैब्रिक का एक ही सप्लायर है, वह सप्लायर रुके तो काम रुक जाता है। यहीं सबसे पहले दूसरा सप्लायर जोड़ें या थोड़ा स्टॉक रखें।",
    "Activity": "गतिविधि",
    "All issues": "सभी गड़बड़ी",
    "All vendors": "सभी सप्लायर",
    "Basis": "आधार",
    "Best-source plan & overpayment": "सबसे सस्ता सप्लायर व ज़्यादा भुगतान",
    "Bill reconciliation + GST": "बिल मिलान + GST",
    "Billed vs expected (from goods received) difference, and GST per vendor. Waits on bills.": "बिल बनाम माल के हिसाब से होना चाहिए — का फ़र्क़, और हर सप्लायर का GST। बिल आने पर चलेगा।",
    "Breakdown": "ब्यौरा",
    "By": "किसने",
    "By challan": "चालान से",
    "By design": "डिज़ाइन से",
    "By receipt": "रसीद से",
    "By unit & lot": "यूनिट व लॉट से",
    "Challan": "चालान",
    "Challan register": "चालान रजिस्टर",
    "Chase list — overdue by vendor": "पीछा सूची — सप्लायर की देर",
    "Clear": "साफ़ करें",
    "Closed": "बंद",
    "Closures": "बंद किए",
    "Closures & disputes": "बंद किए व झगड़े",
    "Collapse all": "सब बंद करें",
    "Colour": "रंग",
    "Colour / item": "रंग / आइटम",
    "Colours": "रंग",
    "Complete": "पूरा",
    "Component vs Garment vs Metres": "कंपोनेंट बनाम गारमेंट बनाम मीटर",
    "Consolidated": "संक्षेप",
    "Cum.": "कुल तक",
    "Data gaps": "अधूरी जानकारी",
    "Date": "तारीख़",
    "Delivered": "जो आया",
    "Delivered — consolidated": "जो आया — संक्षेप",
    "Delivered — detailed": "जो आया — ब्यौरा",
    "Delivery": "डिलीवरी",
    "Design": "डिज़ाइन",
    "Design-wise": "डिज़ाइन के हिसाब से",
    "Designs": "डिज़ाइन",
    "Detail": "ब्यौरा",
    "Detailed": "ब्यौरा",
    "Detailed lines": "ब्यौरेवार लाइन",
    "Detailed — by design": "ब्यौरा — डिज़ाइन से",
    "Detailed — lot wise": "ब्यौरा — लॉट से",
    "Dispute": "झगड़ा",
    "Due": "बाकी",
    "Due next 14 days": "अगले 14 दिन में",
    "Due — consolidated": "बाकी — संक्षेप",
    "Due — detailed": "बाकी — ब्यौरा",
    "Excel": "Excel",
    "Excel (CSV) downloaded": "Excel (CSV) डाउनलोड हुआ",
    "Excess received": "ज़्यादा आया",
    "Exp": "देना था",
    "Expand all": "सब खोलें",
    "Expected": "देना था",
    "Export ready — saves as CSV (opens in Excel)": "तैयार — CSV में सेव होगा (Excel में खुलता है)",
    "Fabric": "फ़ैब्रिक",
    "Fabric / item": "फ़ैब्रिक / आइटम",
    "Fabric × Vendor": "फ़ैब्रिक × सप्लायर",
    "Fabric × Vendor cross": "फ़ैब्रिक × सप्लायर मिलान",
    "Fabrics only from them": "सिर्फ़ इन्हीं से फ़ैब्रिक",
    "Fill": "पूर्ति",
    "Fill rate": "पूर्ति दर",
    "Flat lines": "सीधी लाइन",
    "Garment lots by design": "डिज़ाइन के गारमेंट लॉट",
    "Grand total": "कुल जोड़",
    "High": "ज़्यादा",
    "Issue": "गड़बड़ी",
    "Issues": "गड़बड़ी",
    "Item": "आइटम",
    "Last entry": "आख़िरी एंट्री",
    "Last in": "आख़िरी आवक",
    "Late": "देर",
    "Lines": "लाइन",
    "Lines/lots": "लाइन/लॉट",
    "Lot": "लॉट",
    "Lot pcs": "लॉट पीस",
    "Lots": "लॉट",
    "Lots overdue": "देर वाले लॉट",
    "Low": "कम",
    "Max late": "सबसे ज़्यादा देर",
    "Metres": "मीटर",
    "Money": "पैसा",
    "Money to pay & overdue": "देने का पैसा व बकाया",
    "Month": "महीना",
    "Most designs come from a single vendor — see Single-source risk. The cross-analysis is richer at fabric level, where the same fabric goes to several vendors.": "ज़्यादातर डिज़ाइन एक ही सप्लायर से आते हैं — देखें ‘एक-सप्लायर जोखिम’। असली मिलान फ़ैब्रिक के स्तर पर दिखता है, जहाँ एक ही फ़ैब्रिक कई सप्लायर को जाता है।",
    "Mtr ordered": "मीटर ऑर्डर",
    "Multi-vendor fabrics": "कई सप्लायर वाले फ़ैब्रिक",
    "Name spellings are normalised (e.g. NUPUR / Nupur counted as one person).": "नामों की वर्तनी एक कर दी गई है (जैसे NUPUR / Nupur एक ही व्यक्ति गिने गए)।",
    "Needs bills": "बिल चाहिए",
    "Needs rates": "रेट चाहिए",
    "No colour": "रंग नहीं",
    "No dated receipts.": "तारीख़ वाली कोई रसीद नहीं।",
    "No expected date": "देने की तारीख़ नहीं",
    "No item / fabric": "आइटम / फ़ैब्रिक नहीं",
    "No rate": "रेट नहीं",
    "No receipt-rate rows yet": "अभी रसीद-रेट की कोई लाइन नहीं",
    "None": "कुछ नहीं",
    "None overdue.": "कोई देर नहीं।",
    "Not due yet": "अभी समय है",
    "Not due yet / no date": "अभी समय है / तारीख़ नहीं",
    "Not in use": "इस्तेमाल में नहीं",
    "Not received": "नहीं मिला",
    "Oldest expected": "सबसे पुरानी देय तारीख़",
    "On time": "समय पर",
    "On-time": "समय पर",
    "On-time %": "समय पर %",
    "On-time % is based on lines already received that had an expected date. Overdue counts pending lines past their expected date.": "समय-पर % उन लाइनों पर है जो देय तारीख़ के साथ आ चुकी हैं। देर = देय तारीख़ निकल चुकी बाकी लाइनें।",
    "Ord": "ऑर्डर",
    "Order qty": "ऑर्डर मात्रा",
    "Order trend": "ऑर्डर चलन",
    "Ordered": "ऑर्डर",
    "Ordered qty": "ऑर्डर मात्रा",
    "Outstanding to each vendor by age.": "हर सप्लायर का बकाया, कितने पुराने के हिसाब से।",
    "Over 30 days": "30 दिन से ज़्यादा",
    "Over 30 days late": "30 दिन से ज़्यादा देर",
    "Overdue": "देर",
    "Overdue lines": "देर वाली लाइन",
    "Overdue lot": "देर वाला लॉट",
    "Due lot": "देय लॉट",
    "Fabric cover": "कपड़े का स्टॉक कवर",
    "fabric in hand against how fast it is used": "हाथ का कपड़ा बनाम खपत",
    "Fabric stock could not be loaded.": "कपड़े का स्टॉक नहीं खुला।",
    "check entries": "एंट्री जाँचें",
    "Check entries": "एंट्री जाँचें",
    "low": "कम",
    "not used lately": "हाल में खपत नहीं",
    "enough": "काफ़ी",
    "In hand": "हाथ में",
    "On order": "ऑर्डर पर",
    "fabrics under 2 weeks": "कपड़े 2 हफ़्ते से कम",
    "given more than received": "मिले से ज़्यादा दिया",
    "Given out": "दिया",
    "Used per week": "हर हफ़्ते खपत",
    "Weeks of cover": "कितने हफ़्ते चलेगा",
    "Used per week = average since": "हर हफ़्ते खपत = औसत, इस तारीख़ से",
    "PO → production": "PO → प्रोडक्शन",
    "has the bought fabric gone into a lot": "ख़रीदा कपड़ा लॉट में गया या नहीं",
    "Needs Production access to show this.": "यह देखने के लिए प्रोडक्शन की पहुँच चाहिए।",
    "received, no lot yet": "मिला, लॉट नहीं",
    "Received, no lot yet": "मिला, लॉट नहीं",
    "fabric overdue": "कपड़ा लेट",
    "Fabric overdue": "कपड़ा लेट",
    "in production": "प्रोडक्शन में",
    "In production": "प्रोडक्शन में",
    "waiting for fabric": "कपड़े का इंतज़ार",
    "Waiting for fabric": "कपड़े का इंतज़ार",
    "Designs on PO": "PO पर डिज़ाइन",
    "First lot": "पहला लॉट",
    "Planning": "योजना",
    "Concentrated": "छोटा",
    "Save this view": "यह व्यू सेव करें",
    "Remove saved view": "सेव व्यू हटाएँ",
    "Name of this view": "इस व्यू का नाम",
    "Save": "सेव",
    "Share on WhatsApp": "व्हाट्सऐप पर भेजें",
    "Switch to Detailed for all.": "सब देखने के लिए पूरा चुनें।",
    "Could not open WhatsApp.": "व्हाट्सऐप नहीं खुला।",
    "Saved views": "सेव किए व्यू",
    "View saved": "व्यू सेव हुआ",
    "Saved view removed": "सेव व्यू हटाया",
    "Total": "कुल",
    "Nothing here for this filter.": "इस फ़िल्टर में कुछ नहीं।",
    "No date": "तारीख नहीं",
    "No receipt": "रसीद नहीं",
    "Rate changed": "रेट बदला",
    "nothing received": "कुछ नहीं मिला",
    "Needs attention": "ध्यान दें",
    "to act on": "काम बाकी",
    "design orders": "डिज़ाइन ऑर्डर",
    "Type": "प्रकार",
    "Details": "ब्योरा",
    "Already overdue": "पहले से देर",
    "Week": "हफ़्ता",
    "After 4 weeks": "4 हफ़्ते बाद",
    "Arrival forecast": "आने का अनुमान",
    "pending by expected date": "आने की तारीख अनुसार बाकी",
    "Vendor reliability": "सप्लायर भरोसा",
    "who keeps the promised date": "कौन तारीख पर माल देता है",
    "Lines judged": "जाँची लाइनें",
    "Avg days late": "औसत देर (दिन)",
    "Still overdue": "अब भी देर",
    "Worst": "सबसे ज़्यादा",
    "Grade": "ग्रेड",
    "dependable": "भरोसेमंद",
    "watch": "नज़र रखें",
    "chase hard": "पीछे लगें",
    "Vendor statement": "सप्लायर स्टेटमेंट",
    "one page per vendor": "हर सप्लायर का एक पन्ना",
    "Pending statement": "बाकी माल का स्टेटमेंट",
    "Design card": "डिज़ाइन कार्ड",
    "one design, all its buying": "एक डिज़ाइन, उसकी पूरी ख़रीद",
    "Missing entries": "छूटी एंट्री",
    "15+ days late, nothing received": "15+ दिन देर, कुछ नहीं मिला",
    "POs placed": "PO दिए",
    "Order lines": "ऑर्डर लाइनें",
    "Pieces ordered": "पीस ऑर्डर",
    "Metres ordered": "मीटर ऑर्डर",
    "Vendors used": "सप्लायर",
    "Receipt entries": "रसीद एंट्री",
    "Compare periods": "तुलना",
    "Last month": "पिछला महीना",
    "Measure": "माप",
    "Change": "बदलाव",
    "Rate trend": "रेट का रुझान",
    "items with a rate": "रेट वाले आइटम",
    "Lowest": "सबसे कम",
    "Highest": "सबसे ज़्यादा",
    "First": "पहला",
    "Latest": "ताज़ा",
    "PO date": "PO तारीख",
    "to": "से",
    "This month": "इस महीने",
    "Last 3 months": "पिछले 3 महीने",
    "How to read this": "इसे कैसे पढ़ें",
    "What it shows": "यह क्या दिखाता है",
    "How to read it": "कैसे पढ़ें",
    "What to do with it": "इससे क्या करें",
    "By status": "स्थिति अनुसार",
    "By vendor": "सप्लायर अनुसार",
    "due soon": "जल्द देय",
    "not due": "अभी देय नहीं",
    "pending": "बाकी",
    "by delivery status, or all designs under each vendor": "डिलीवरी स्थिति अनुसार, या हर सप्लायर के नीचे सभी डिज़ाइन",
    "Overview": "एक नज़र",
    "PDF": "PDF",
    "PO": "PO",
    "PO rate": "PO रेट",
    "PO rate vs rate entered at delivery": "PO रेट बनाम डिलीवरी पर भरा रेट",
    "PO(s)": "PO",
    "POs": "PO",
    "POs closed with a reason": "वजह के साथ बंद किए PO",
    "Part": "कुछ",
    "Part received": "कुछ मिला",
    "Pcs ordered": "पीस ऑर्डर",
    "Pend": "बाकी",
    "Pending": "बाकी",
    "Pending by age": "बाकी — कितने पुराने",
    "Pending lot (pcs)": "बाकी लॉट (पीस)",
    "Pending qty": "बाकी मात्रा",
    "Person": "व्यक्ति",
    "Pieces": "पीस",
    "Pieces ordered per month": "हर महीने ऑर्डर पीस",
    "Pieces — component": "पीस — कंपोनेंट",
    "Pieces — garment lots": "पीस — गारमेंट लॉट",
    "Promise reliability": "वादे की पक्की",
    "Purchase Reports": "परचेज़ रिपोर्ट",
    "Qty": "मात्रा",
    "Rate": "रेट",
    "Rate change at receipt": "रसीद पर रेट बदलाव",
    "Rates & money": "रेट व पैसा",
    "Re-promised date vs actual delivery.": "दोबारा दिया वादा बनाम असल डिलीवरी।",
    "Reason": "वजह",
    "Rec": "मिला",
    "Receipt no": "रसीद नं",
    "Receipt rate": "रसीद रेट",
    "Receipt register": "रसीद रजिस्टर",
    "Receipts": "रसीद",
    "Received": "मिला",
    "Received by vendor": "सप्लायर के हिसाब से मिला",
    "Received per month": "हर महीने मिला",
    "Reopened": "फिर खुला",
    "Reports": "रिपोर्ट",
    "Ruh · Purchase Order": "रूह · परचेज़ ऑर्डर",
    "Ruh · SHREE BALAJI — Purchase Reports.": "रूह · श्री बालाजी — परचेज़ रिपोर्ट।",
    "Same fabric, compared across its vendors": "एक ही फ़ैब्रिक, उसके सप्लायरों की तुलना",
    "Search design / colour / item / PO": "डिज़ाइन / रंग / आइटम / PO खोजें",
    "Share": "हिस्सा",
    "Short received": "कम आया",
    "Single-source designs": "एक-सप्लायर डिज़ाइन",
    "Single-source fabrics": "एक-सप्लायर फ़ैब्रिक",
    "Single-source risk": "एक-सप्लायर जोखिम",
    "Sort: Most late ↓": "क्रम: सबसे ज़्यादा देर ↓",
    "Sort: Ordered ↓": "क्रम: ऑर्डर ↓",
    "Sort: PO date ↓": "क्रम: PO तारीख़ ↓",
    "Sort: Pending ↓": "क्रम: बाकी ↓",
    "Sort: Vendor A–Z": "क्रम: सप्लायर A–Z",
    "Split sourcing": "बँटा सोर्सिंग",
    "Staff activity": "स्टाफ़ गतिविधि",
    "Status": "स्थिति",
    "Summary": "सारांश",
    "This is the real cross-analysis in your data: the same fabric going to several vendors. Darker = higher. Pick the measure to see who carries the load, who is slow, and where a fabric is split across too many vendors.": "आपके डेटा में असली मिलान यही है: एक ही फ़ैब्रिक कई सप्लायर को। गहरा = ज़्यादा। माप चुनें और देखें कौन कितना उठाता है, कौन धीमा है, और कौन सा फ़ैब्रिक बहुत सप्लायरों में बँटा है।",
    "This view has no table to export": "इस व्यू में निकालने के लिए कोई टेबल नहीं",
    "Timing": "समय",
    "Top designs — pending": "सबसे ज़्यादा बाकी डिज़ाइन",
    "Top vendors — pending": "सबसे ज़्यादा बाकी सप्लायर",
    "Total pending": "कुल बाकी",
    "Total pending lot — by vendor": "कुल बाकी लॉट — सप्लायर से",
    "UOM": "इकाई",
    "Unit": "यूनिट",
    "Use your browser’s print to save a PDF.": "PDF सेव करने के लिए ब्राउज़र का प्रिंट इस्तेमाल करें।",
    "Value (priced)": "मूल्य (रेट वाले)",
    "Vendor": "सप्लायर",
    "Vendor scorecard": "सप्लायर स्कोरकार्ड",
    "Vendor-wise": "सप्लायर के हिसाब से",
    "Vendors": "सप्लायर",
    "Vendors you depend on most": "जिन सप्लायरों पर सबसे ज़्यादा निर्भर",
    "Where only one vendor can supply": "जहाँ सिर्फ़ एक ही सप्लायर दे सकता है",
    "by design": "डिज़ाइन से",
    "by month": "महीने से",
    "by number of fabrics only they supply": "सिर्फ़ इन्हीं से मिलने वाले फ़ैब्रिक की गिनती से",
    "challans": "चालान",
    "colour": "रंग",
    "colours": "रंग",
    "component pcs": "कंपोनेंट पीस",
    "d": "दि",
    "d late": "दि देर",
    "d left": "दि बाकी",
    "designs": "डिज़ाइन",
    "designs · one card each, colours inside": "डिज़ाइन · हर एक का कार्ड, अंदर रंग",
    "designs, highest pending first": "डिज़ाइन, सबसे ज़्यादा बाकी पहले",
    "entered yet.": "अब तक भरे।",
    "every pending line": "हर बाकी लाइन",
    "fabrics": "फ़ैब्रिक",
    "fabrics bought from 2+ vendors": "2+ सप्लायर से लिए फ़ैब्रिक",
    "fields staff still need to fill": "जो जानकारी स्टाफ़ को अभी भरनी है",
    "fill rate": "पूर्ति दर",
    "flagged": "चिह्नित",
    "flat · every line": "सीधा · हर लाइन",
    "garment lots": "गारमेंट लॉट",
    "goods-in grouped by challan": "चालान के हिसाब से आया माल",
    "green = lowest rate": "हरा = सबसे कम रेट",
    "items": "आइटम",
    "late": "देर",
    "lines": "लाइन",
    "lines in": "लाइन आईं",
    "lines with goods in": "जिन लाइनों में माल आया",
    "lot": "लॉट",
    "lot pieces · received · pending": "लॉट पीस · मिला · बाकी",
    "lot pieces · updates with the filter": "लॉट पीस · फ़िल्टर के साथ बदलता है",
    "lots · each lot a row": "लॉट · हर लॉट एक लाइन",
    "max": "सबसे ज़्यादा",
    "metre": "मीटर",
    "metres": "मीटर",
    "months": "महीने",
    "mtr": "मी",
    "multiple": "कई",
    "never added across bases": "अलग-अलग आधार कभी जोड़े नहीं जाते",
    "newest first": "नया पहले",
    "no backup vendor": "कोई दूसरा सप्लायर नहीं",
    "no date": "तारीख़ नहीं",
    "of": "में से",
    "of lines": "लाइनों का",
    "of received lines": "मिली लाइनों का",
    "on time": "समय पर",
    "overdue": "देर",
    "pcs": "पीस",
    "pending only · lot totals in garments": "सिर्फ़ बाकी · लॉट जोड़ गारमेंट में",
    "phase 2 — switches on as rates & bills get entered": "चरण 2 — रेट व बिल भरते ही चालू होगा",
    "piece": "पीस",
    "promises": "वादे",
    "rate on": "रेट",
    "receipts": "रसीद",
    "received": "मिला",
    "received ÷ ordered": "मिला ÷ ऑर्डर",
    "recorded — the feature isn't being used.": "दर्ज — यह सुविधा इस्तेमाल नहीं हो रही।",
    "rows so far": "अब तक की लाइनें",
    "safely sourced": "सुरक्षित सोर्स",
    "share of buying included · tap a heading to sort": "ख़रीद का हिस्सा भी · क्रम के लिए शीर्षक दबाएँ",
    "the three counting bases together": "तीनों गिनती-आधार एक साथ",
    "tied to one vendor": "एक ही सप्लायर से बँधा",
    "vendor bills": "सप्लायर बिल",
    "vendors": "सप्लायर",
    "what has come in": "जो आ चुका है",
    "what's still owed to us": "जो हमें अभी मिलना है",
    "who entered the POs": "किसने PO भरे",
    "who to call first · lot pcs": "पहले किसे फ़ोन करें · लॉट पीस",
    "· = this vendor doesn't supply that fabric": "· = यह सप्लायर वह फ़ैब्रिक नहीं देता",
  },
  bn: {
    "(no challan)": "(চালান নেই)",
    "16–30 days late": "16–30 দিন দেরি",
    "1–15 days late": "1–15 দিন দেরি",
    "A fabric with one vendor stops if that vendor fails. These are the first places to add a backup supplier or hold buffer stock.": "যে ফ্যাব্রিকের একটাই সাপ্লায়ার, সেই সাপ্লায়ার আটকালে কাজ আটকায়। এখানেই আগে বিকল্প সাপ্লায়ার যোগ করুন বা কিছু স্টক রাখুন।",
    "Activity": "কার্যকলাপ",
    "All issues": "সব সমস্যা",
    "All vendors": "সব সাপ্লায়ার",
    "Basis": "ভিত্তি",
    "Best-source plan & overpayment": "সবচেয়ে সস্তা সাপ্লায়ার ও বেশি পেমেন্ট",
    "Bill reconciliation + GST": "বিল মিলান + GST",
    "Billed vs expected (from goods received) difference, and GST per vendor. Waits on bills.": "বিল বনাম মাল অনুযায়ী যত হওয়ার কথা — তার পার্থক্য, আর প্রতি সাপ্লায়ারের GST। বিল এলে চালু হবে।",
    "Breakdown": "বিশ্লেষণ",
    "By": "কে",
    "By challan": "চালান অনুযায়ী",
    "By design": "ডিজাইন অনুযায়ী",
    "By receipt": "রসিদ অনুযায়ী",
    "By unit & lot": "ইউনিট ও লট অনুযায়ী",
    "Challan": "চালান",
    "Challan register": "চালান রেজিস্টার",
    "Chase list — overdue by vendor": "তাগাদা তালিকা — সাপ্লায়ার অনুযায়ী দেরি",
    "Clear": "মুছুন",
    "Closed": "বন্ধ",
    "Closures": "বন্ধ করা",
    "Closures & disputes": "বন্ধ করা ও বিরোধ",
    "Collapse all": "সব বন্ধ করুন",
    "Colour": "রং",
    "Colour / item": "রং / আইটেম",
    "Colours": "রং",
    "Complete": "সম্পূর্ণ",
    "Component vs Garment vs Metres": "কম্পোনেন্ট বনাম গারমেন্ট বনাম মিটার",
    "Consolidated": "সংক্ষেপ",
    "Cum.": "মোট পর্যন্ত",
    "Data gaps": "অসম্পূর্ণ তথ্য",
    "Date": "তারিখ",
    "Delivered": "যা এসেছে",
    "Delivered — consolidated": "যা এসেছে — সংক্ষেপ",
    "Delivered — detailed": "যা এসেছে — বিস্তারিত",
    "Delivery": "ডেলিভারি",
    "Design": "ডিজাইন",
    "Design-wise": "ডিজাইন অনুযায়ী",
    "Designs": "ডিজাইন",
    "Detail": "বিস্তারিত",
    "Detailed": "বিস্তারিত",
    "Detailed lines": "বিস্তারিত লাইন",
    "Detailed — by design": "বিস্তারিত — ডিজাইন অনুযায়ী",
    "Detailed — lot wise": "বিস্তারিত — লট অনুযায়ী",
    "Dispute": "বিরোধ",
    "Due": "বাকি",
    "Due next 14 days": "আগামী 14 দিনে",
    "Due — consolidated": "বাকি — সংক্ষেপ",
    "Due — detailed": "বাকি — বিস্তারিত",
    "Excel": "Excel",
    "Excel (CSV) downloaded": "Excel (CSV) ডাউনলোড হয়েছে",
    "Excess received": "বেশি এসেছে",
    "Exp": "দেওয়ার কথা",
    "Expand all": "সব খুলুন",
    "Expected": "দেওয়ার কথা",
    "Export ready — saves as CSV (opens in Excel)": "তৈরি — CSV হিসেবে সেভ হবে (Excel-এ খোলে)",
    "Fabric": "ফ্যাব্রিক",
    "Fabric / item": "ফ্যাব্রিক / আইটেম",
    "Fabric × Vendor": "ফ্যাব্রিক × সাপ্লায়ার",
    "Fabric × Vendor cross": "ফ্যাব্রিক × সাপ্লায়ার মিলান",
    "Fabrics only from them": "শুধু এদের থেকে ফ্যাব্রিক",
    "Fill": "পূরণ",
    "Fill rate": "পূরণ হার",
    "Flat lines": "সরল লাইন",
    "Garment lots by design": "ডিজাইন অনুযায়ী গারমেন্ট লট",
    "Grand total": "সর্বমোট",
    "High": "বেশি",
    "Issue": "সমস্যা",
    "Issues": "সমস্যা",
    "Item": "আইটেম",
    "Last entry": "শেষ এন্ট্রি",
    "Last in": "শেষ আমদানি",
    "Late": "দেরি",
    "Lines": "লাইন",
    "Lines/lots": "লাইন/লট",
    "Lot": "লট",
    "Lot pcs": "লট পিস",
    "Lots": "লট",
    "Lots overdue": "দেরি লট",
    "Low": "কম",
    "Max late": "সর্বোচ্চ দেরি",
    "Metres": "মিটার",
    "Money": "টাকা",
    "Money to pay & overdue": "দেওয়ার টাকা ও বকেয়া",
    "Month": "মাস",
    "Most designs come from a single vendor — see Single-source risk. The cross-analysis is richer at fabric level, where the same fabric goes to several vendors.": "বেশিরভাগ ডিজাইন একটাই সাপ্লায়ার থেকে আসে — দেখুন ‘এক-সাপ্লায়ার ঝুঁকি’। আসল মিলান ফ্যাব্রিক স্তরে বোঝা যায়, যেখানে একই ফ্যাব্রিক কয়েকজন সাপ্লায়ারের কাছে যায়।",
    "Mtr ordered": "মিটার অর্ডার",
    "Multi-vendor fabrics": "একাধিক সাপ্লায়ারের ফ্যাব্রিক",
    "Name spellings are normalised (e.g. NUPUR / Nupur counted as one person).": "নামের বানান এক করা হয়েছে (যেমন NUPUR / Nupur একজন হিসেবে গোনা)।",
    "Needs bills": "বিল দরকার",
    "Needs rates": "রেট দরকার",
    "No colour": "রং নেই",
    "No dated receipts.": "তারিখসহ কোনো রসিদ নেই।",
    "No expected date": "দেওয়ার তারিখ নেই",
    "No item / fabric": "আইটেম / ফ্যাব্রিক নেই",
    "No rate": "রেট নেই",
    "No receipt-rate rows yet": "এখনো রসিদ-রেটের কোনো লাইন নেই",
    "None": "কিছু নেই",
    "None overdue.": "কোনো দেরি নেই।",
    "Not due yet": "এখনো সময় আছে",
    "Not due yet / no date": "এখনো সময় আছে / তারিখ নেই",
    "Not in use": "ব্যবহার হচ্ছে না",
    "Not received": "আসেনি",
    "Oldest expected": "সবচেয়ে পুরনো দেওয়ার তারিখ",
    "On time": "সময়মতো",
    "On-time": "সময়মতো",
    "On-time %": "সময়মতো %",
    "On-time % is based on lines already received that had an expected date. Overdue counts pending lines past their expected date.": "সময়মতো % সেই লাইনগুলোর উপর যা দেওয়ার তারিখসহ এসে গেছে। দেরি = দেওয়ার তারিখ পেরোনো বাকি লাইন।",
    "Ord": "অর্ডার",
    "Order qty": "অর্ডার পরিমাণ",
    "Order trend": "অর্ডার প্রবণতা",
    "Ordered": "অর্ডার",
    "Ordered qty": "অর্ডার পরিমাণ",
    "Outstanding to each vendor by age.": "প্রতি সাপ্লায়ারের বকেয়া, কত পুরনো অনুযায়ী।",
    "Over 30 days": "30 দিনের বেশি",
    "Over 30 days late": "30 দিনের বেশি দেরি",
    "Overdue": "দেরি",
    "Overdue lines": "দেরি লাইন",
    "Overdue lot": "দেরি লট",
    "Due lot": "দেয় লট",
    "Fabric cover": "কাপড়ের স্টক কভার",
    "fabric in hand against how fast it is used": "হাতের কাপড় বনাম খরচ",
    "Fabric stock could not be loaded.": "কাপড়ের স্টক খোলা যায়নি।",
    "check entries": "এন্ট্রি দেখুন",
    "Check entries": "এন্ট্রি দেখুন",
    "low": "কম",
    "not used lately": "সম্প্রতি খরচ নেই",
    "enough": "যথেষ্ট",
    "In hand": "হাতে",
    "On order": "অর্ডারে",
    "fabrics under 2 weeks": "কাপড় ২ সপ্তাহের কম",
    "given more than received": "আসার চেয়ে বেশি দেওয়া",
    "Given out": "দেওয়া",
    "Used per week": "প্রতি সপ্তাহে খরচ",
    "Weeks of cover": "কত সপ্তাহ চলবে",
    "Used per week = average since": "প্রতি সপ্তাহে খরচ = গড়, এই তারিখ থেকে",
    "PO → production": "PO → প্রোডাকশন",
    "has the bought fabric gone into a lot": "কেনা কাপড় লটে গেছে কি না",
    "Needs Production access to show this.": "এটা দেখতে প্রোডাকশনের অ্যাক্সেস লাগবে।",
    "received, no lot yet": "এসেছে, লট নেই",
    "Received, no lot yet": "এসেছে, লট নেই",
    "fabric overdue": "কাপড় দেরি",
    "Fabric overdue": "কাপড় দেরি",
    "in production": "প্রোডাকশনে",
    "In production": "প্রোডাকশনে",
    "waiting for fabric": "কাপড়ের অপেক্ষা",
    "Waiting for fabric": "কাপড়ের অপেক্ষা",
    "Designs on PO": "PO-তে ডিজাইন",
    "First lot": "প্রথম লট",
    "Planning": "পরিকল্পনা",
    "Concentrated": "সংক্ষিপ্ত",
    "Save this view": "এই ভিউ সেভ করুন",
    "Remove saved view": "সেভ করা ভিউ সরান",
    "Name of this view": "এই ভিউয়ের নাম",
    "Save": "সেভ",
    "Share on WhatsApp": "হোয়াটসঅ্যাপে পাঠান",
    "Switch to Detailed for all.": "সব দেখতে বিস্তারিত বাছুন।",
    "Could not open WhatsApp.": "হোয়াটসঅ্যাপ খোলেনি।",
    "Saved views": "সেভ করা ভিউ",
    "View saved": "ভিউ সেভ হয়েছে",
    "Saved view removed": "সেভ করা ভিউ সরানো হয়েছে",
    "Total": "মোট",
    "Nothing here for this filter.": "এই ফিল্টারে কিছু নেই।",
    "No date": "তারিখ নেই",
    "No receipt": "রসিদ নেই",
    "Rate changed": "রেট বদলেছে",
    "nothing received": "কিছু আসেনি",
    "Needs attention": "নজর দিন",
    "to act on": "কাজ বাকি",
    "design orders": "ডিজাইন অর্ডার",
    "Type": "ধরন",
    "Details": "বিবরণ",
    "Already overdue": "আগেই দেরি",
    "Week": "সপ্তাহ",
    "After 4 weeks": "৪ সপ্তাহ পরে",
    "Arrival forecast": "আসার পূর্বাভাস",
    "pending by expected date": "আসার তারিখ অনুযায়ী বাকি",
    "Vendor reliability": "সাপ্লায়ার ভরসা",
    "who keeps the promised date": "কে তারিখে মাল দেয়",
    "Lines judged": "যাচাই করা লাইন",
    "Avg days late": "গড় দেরি (দিন)",
    "Still overdue": "এখনও দেরি",
    "Worst": "সবচেয়ে বেশি",
    "Grade": "গ্রেড",
    "dependable": "ভরসাযোগ্য",
    "watch": "নজর রাখুন",
    "chase hard": "তাড়া দিন",
    "Vendor statement": "সাপ্লায়ার স্টেটমেন্ট",
    "one page per vendor": "প্রতি সাপ্লায়ারের এক পাতা",
    "Pending statement": "বাকি মালের স্টেটমেন্ট",
    "Design card": "ডিজাইন কার্ড",
    "one design, all its buying": "এক ডিজাইন, তার সব কেনা",
    "Missing entries": "বাদ পড়া এন্ট্রি",
    "15+ days late, nothing received": "১৫+ দিন দেরি, কিছু আসেনি",
    "POs placed": "PO দেওয়া",
    "Order lines": "অর্ডার লাইন",
    "Pieces ordered": "পিস অর্ডার",
    "Metres ordered": "মিটার অর্ডার",
    "Vendors used": "সাপ্লায়ার",
    "Receipt entries": "রসিদ এন্ট্রি",
    "Compare periods": "তুলনা",
    "Last month": "গত মাস",
    "Measure": "মাপ",
    "Change": "পরিবর্তন",
    "Rate trend": "রেটের ধারা",
    "items with a rate": "রেটসহ আইটেম",
    "Lowest": "সবচেয়ে কম",
    "Highest": "সবচেয়ে বেশি",
    "First": "প্রথম",
    "Latest": "সর্বশেষ",
    "PO date": "PO তারিখ",
    "to": "থেকে",
    "This month": "এই মাস",
    "Last 3 months": "গত ৩ মাস",
    "How to read this": "এটি কীভাবে পড়বেন",
    "What it shows": "এটি কী দেখায়",
    "How to read it": "কীভাবে পড়বেন",
    "What to do with it": "এটি দিয়ে কী করবেন",
    "By status": "অবস্থা অনুযায়ী",
    "By vendor": "সাপ্লায়ার অনুযায়ী",
    "due soon": "শীঘ্র দেয়",
    "not due": "এখনও দেয় নয়",
    "pending": "বাকি",
    "by delivery status, or all designs under each vendor": "ডেলিভারি অবস্থা অনুযায়ী, বা প্রতিটি সাপ্লায়ারের নিচে সব ডিজাইন",
    "Overview": "এক নজরে",
    "PDF": "PDF",
    "PO": "PO",
    "PO rate": "PO রেট",
    "PO rate vs rate entered at delivery": "PO রেট বনাম ডেলিভারিতে তোলা রেট",
    "PO(s)": "PO",
    "POs": "PO",
    "POs closed with a reason": "কারণসহ বন্ধ করা PO",
    "Part": "কিছুটা",
    "Part received": "কিছুটা এসেছে",
    "Pcs ordered": "পিস অর্ডার",
    "Pend": "বাকি",
    "Pending": "বাকি",
    "Pending by age": "বাকি — কত পুরনো",
    "Pending lot (pcs)": "বাকি লট (পিস)",
    "Pending qty": "বাকি পরিমাণ",
    "Person": "ব্যক্তি",
    "Pieces": "পিস",
    "Pieces ordered per month": "প্রতি মাসে অর্ডার পিস",
    "Pieces — component": "পিস — কম্পোনেন্ট",
    "Pieces — garment lots": "পিস — গারমেন্ট লট",
    "Promise reliability": "প্রতিশ্রুতির ভরসা",
    "Purchase Reports": "পারচেজ রিপোর্ট",
    "Qty": "পরিমাণ",
    "Rate": "রেট",
    "Rate change at receipt": "রসিদে রেট পরিবর্তন",
    "Rates & money": "রেট ও টাকা",
    "Re-promised date vs actual delivery.": "ফের দেওয়া কথা বনাম আসল ডেলিভারি।",
    "Reason": "কারণ",
    "Rec": "এসেছে",
    "Receipt no": "রসিদ নং",
    "Receipt rate": "রসিদ রেট",
    "Receipt register": "রসিদ রেজিস্টার",
    "Receipts": "রসিদ",
    "Received": "এসেছে",
    "Received by vendor": "সাপ্লায়ার অনুযায়ী এসেছে",
    "Received per month": "প্রতি মাসে এসেছে",
    "Reopened": "ফের খোলা",
    "Reports": "রিপোর্ট",
    "Ruh · Purchase Order": "রূহ · পারচেজ অর্ডার",
    "Ruh · SHREE BALAJI — Purchase Reports.": "রূহ · শ্রী বালাজি — পারচেজ রিপোর্ট।",
    "Same fabric, compared across its vendors": "একই ফ্যাব্রিক, তার সাপ্লায়ারদের তুলনা",
    "Search design / colour / item / PO": "ডিজাইন / রং / আইটেম / PO খুঁজুন",
    "Share": "ভাগ",
    "Short received": "কম এসেছে",
    "Single-source designs": "এক-সাপ্লায়ার ডিজাইন",
    "Single-source fabrics": "এক-সাপ্লায়ার ফ্যাব্রিক",
    "Single-source risk": "এক-সাপ্লায়ার ঝুঁকি",
    "Sort: Most late ↓": "সাজান: সবচেয়ে বেশি দেরি ↓",
    "Sort: Ordered ↓": "সাজান: অর্ডার ↓",
    "Sort: PO date ↓": "সাজান: PO তারিখ ↓",
    "Sort: Pending ↓": "সাজান: বাকি ↓",
    "Sort: Vendor A–Z": "সাজান: সাপ্লায়ার A–Z",
    "Split sourcing": "ভাগ করা সোর্সিং",
    "Staff activity": "স্টাফ কার্যকলাপ",
    "Status": "অবস্থা",
    "Summary": "সারসংক্ষেপ",
    "This is the real cross-analysis in your data: the same fabric going to several vendors. Darker = higher. Pick the measure to see who carries the load, who is slow, and where a fabric is split across too many vendors.": "আপনার ডেটায় আসল মিলান এটাই: একই ফ্যাব্রিক কয়েকজন সাপ্লায়ারের কাছে। গাঢ় = বেশি। মাপ বেছে দেখুন কে কতটা নেয়, কে ধীর, আর কোন ফ্যাব্রিক অনেক সাপ্লায়ারে ভাগ হয়ে আছে।",
    "This view has no table to export": "এই ভিউয়ে বের করার মতো কোনো টেবিল নেই",
    "Timing": "সময়",
    "Top designs — pending": "সবচেয়ে বেশি বাকি ডিজাইন",
    "Top vendors — pending": "সবচেয়ে বেশি বাকি সাপ্লায়ার",
    "Total pending": "মোট বাকি",
    "Total pending lot — by vendor": "মোট বাকি লট — সাপ্লায়ার অনুযায়ী",
    "UOM": "একক",
    "Unit": "ইউনিট",
    "Use your browser’s print to save a PDF.": "PDF সেভ করতে ব্রাউজারের প্রিন্ট ব্যবহার করুন।",
    "Value (priced)": "মূল্য (রেট সহ)",
    "Vendor": "সাপ্লায়ার",
    "Vendor scorecard": "সাপ্লায়ার স্কোরকার্ড",
    "Vendor-wise": "সাপ্লায়ার অনুযায়ী",
    "Vendors": "সাপ্লায়ার",
    "Vendors you depend on most": "যে সাপ্লায়ারদের উপর সবচেয়ে বেশি নির্ভর",
    "Where only one vendor can supply": "যেখানে শুধু একজন সাপ্লায়ার দিতে পারে",
    "by design": "ডিজাইন অনুযায়ী",
    "by month": "মাস অনুযায়ী",
    "by number of fabrics only they supply": "শুধু এদের থেকে আসা ফ্যাব্রিকের সংখ্যা অনুযায়ী",
    "challans": "চালান",
    "colour": "রং",
    "colours": "রং",
    "component pcs": "কম্পোনেন্ট পিস",
    "d": "দি",
    "d late": "দি দেরি",
    "d left": "দি বাকি",
    "designs": "ডিজাইন",
    "designs · one card each, colours inside": "ডিজাইন · প্রতিটির কার্ড, ভেতরে রং",
    "designs, highest pending first": "ডিজাইন, সবচেয়ে বেশি বাকি আগে",
    "entered yet.": "এখনো তোলা।",
    "every pending line": "প্রতিটি বাকি লাইন",
    "fabrics": "ফ্যাব্রিক",
    "fabrics bought from 2+ vendors": "2+ সাপ্লায়ার থেকে কেনা ফ্যাব্রিক",
    "fields staff still need to fill": "যে তথ্য স্টাফকে এখনো ভরতে হবে",
    "fill rate": "পূরণ হার",
    "flagged": "চিহ্নিত",
    "flat · every line": "সরল · প্রতিটি লাইন",
    "garment lots": "গারমেন্ট লট",
    "goods-in grouped by challan": "চালান অনুযায়ী আসা মাল",
    "green = lowest rate": "সবুজ = সবচেয়ে কম রেট",
    "items": "আইটেম",
    "late": "দেরি",
    "lines": "লাইন",
    "lines in": "লাইন এসেছে",
    "lines with goods in": "যে লাইনে মাল এসেছে",
    "lot": "লট",
    "lot pieces · received · pending": "লট পিস · এসেছে · বাকি",
    "lot pieces · updates with the filter": "লট পিস · ফিল্টার অনুযায়ী বদলায়",
    "lots · each lot a row": "লট · প্রতিটি লট এক সারি",
    "max": "সর্বোচ্চ",
    "metre": "মিটার",
    "metres": "মিটার",
    "months": "মাস",
    "mtr": "মি",
    "multiple": "একাধিক",
    "never added across bases": "আলাদা ভিত্তি কখনো যোগ করা হয় না",
    "newest first": "নতুন আগে",
    "no backup vendor": "বিকল্প সাপ্লায়ার নেই",
    "no date": "তারিখ নেই",
    "of": "-এর মধ্যে",
    "of lines": "লাইনের",
    "of received lines": "আসা লাইনের",
    "on time": "সময়মতো",
    "overdue": "দেরি",
    "pcs": "পিস",
    "pending only · lot totals in garments": "শুধু বাকি · লট মোট গারমেন্টে",
    "phase 2 — switches on as rates & bills get entered": "পর্যায় 2 — রেট ও বিল তুললেই চালু হবে",
    "piece": "পিস",
    "promises": "প্রতিশ্রুতি",
    "rate on": "রেট",
    "receipts": "রসিদ",
    "received": "এসেছে",
    "received ÷ ordered": "এসেছে ÷ অর্ডার",
    "recorded — the feature isn't being used.": "নথিভুক্ত — এই সুবিধা ব্যবহার হচ্ছে না।",
    "rows so far": "এ পর্যন্ত সারি",
    "safely sourced": "নিরাপদ সোর্স",
    "share of buying included · tap a heading to sort": "কেনার ভাগও · সাজাতে হেডিং চাপুন",
    "the three counting bases together": "তিনটি গণনা-ভিত্তি একসাথে",
    "tied to one vendor": "একটাই সাপ্লায়ারে বাঁধা",
    "vendor bills": "সাপ্লায়ার বিল",
    "vendors": "সাপ্লায়ার",
    "what has come in": "যা এসে গেছে",
    "what's still owed to us": "যা আমাদের এখনো পাওনা",
    "who entered the POs": "কে PO তুলেছে",
    "who to call first · lot pcs": "আগে কাকে ফোন করবেন · লট পিস",
    "· = this vendor doesn't supply that fabric": "· = এই সাপ্লায়ার সেই ফ্যাব্রিক দেয় না",
  }
};

let _cssDone = false;
function injectCss() {
  if (_cssDone) return;
  try {
    if (!document.getElementById('rpf-style')) {
      const s = document.createElement('style');
      s.id = 'rpf-style';
      s.textContent = CSS;
      document.head.appendChild(s);
    }
  } catch (e) { /* no-op */ }
  _cssDone = true;
}
export function injectRpfCss() { injectCss(); }
// One file name for every report, PDF and Excel alike: "Ruh <App> - <Report> - <filter> - <date>".
export function rpfFileName(app, report, filter, ext) {
  const clean = x => String(x || '').replace(/[×]/g, 'x').replace(/→/g, 'to').replace(/&/g, 'and').replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const d = fmtDate(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10), 'en');
  return ['Ruh ' + clean(app), clean(report), clean(filter), d].filter(Boolean).join(' - ') + (ext ? '.' + ext : '');
}
// Print the report on screen with the one print footer: printed by + time (left), report name (middle), Page 1 of 3 (right corner).
export function rpfPrint(app, report, user, filter, shown) {
  const pf = printFoot({ who: user || undefined, mid: `${app} — ${shown || report}`, margin: '11mm 11mm 14mm' });
  let st = document.getElementById('rpfFootCss'); if (!st) { st = document.createElement('style'); st.id = 'rpfFootCss'; document.head.appendChild(st); }
  st.textContent = `@media print{${pf.page}@page rpfdue{${pf.boxes}}}`;   // a browser that cannot draw the footer just leaves it out
  const old = document.title, back = () => { document.title = old; window.removeEventListener('afterprint', back); };
  document.title = rpfFileName(app, report, filter, '');
  window.addEventListener('afterprint', back);
  window.print();
  return { foot: pf.page, title: document.title };
}   // shared look for the Production reports screen

// 24 Dec 2026: the printed Due list (one compact table per vendor, every item on its own line with its unit)
Object.assign(DICT.hi, { "Purchase — Due list": "परचेज़ — बाकी माल की सूची", "Printed": "प्रिंट", "pieces pending": "पीस बाकी", "metres pending": "मीटर बाकी", "overdue now": "अभी लेट", "vendors · designs": "सप्लायर · डिज़ाइन", "oldest overdue": "सबसे पुराना लेट", "days late": "दिन लेट", "days left": "दिन बाकी", "Lot due": "लॉट बाकी", "Design / PO": "डिज़ाइन / PO", "days": "दिन", "oldest": "सबसे पुराना", "No date": "तारीख नहीं", "total": "जोड़", "Pcs": "पीस", "Mtr": "मीटर", "Every item shows its own ordered, received and due. Lot due = garments still to come.": "हर आइटम का अपना ऑर्डर, मिला और बाकी। लॉट बाकी = जो गारमेंट अभी आने हैं।" });
Object.assign(DICT.bn, { "Purchase — Due list": "পারচেজ — বাকি মালের তালিকা", "Printed": "প্রিন্ট", "pieces pending": "পিস বাকি", "metres pending": "মিটার বাকি", "overdue now": "এখন লেট", "vendors · designs": "সাপ্লায়ার · ডিজাইন", "oldest overdue": "সবচেয়ে পুরনো লেট", "days late": "দিন লেট", "days left": "দিন বাকি", "Lot due": "লট বাকি", "Design / PO": "ডিজাইন / PO", "days": "দিন", "oldest": "সবচেয়ে পুরনো", "No date": "তারিখ নেই", "total": "মোট", "Pcs": "পিস", "Mtr": "মিটার", "Every item shows its own ordered, received and due. Lot due = garments still to come.": "প্রতিটি আইটেমের নিজের অর্ডার, এসেছে ও বাকি। লট বাকি = যে গারমেন্ট এখনও আসবে।" });
Object.assign(DICT.hi, { "Lines judged": "जाँची लाइनें", "Avg days late": "औसत दिन लेट", "Worst, days": "सबसे ज़्यादा, दिन", "Grade": "ग्रेड", "to check": "जाँचना है", "not enough data": "डेटा कम है", "Due list": "बाकी की सूची", "By week": "हफ़्ते से", "15+ days, nothing received": "15+ दिन, कुछ नहीं आया", "List": "सूची", "Grid": "ग्रिड", "Tags": "टैग", "No lot yet": "अभी लॉट नहीं", "All designs": "सभी डिज़ाइन", "Production": "प्रोडक्शन", "Days late": "कितने दिन लेट", "Late = past the expected date on the PO.": "लेट = PO की आने की तारीख़ निकल गई।", "A rate is compared only with the same vendor and the same unit.": "रेट की तुलना सिर्फ़ उसी सप्लायर और उसी इकाई से होती है।", "Grade stays \"to check\" until the on-time rule is confirmed. Lines, Designs, Share, Cum. and Fill are on screen and in Excel, not on the print.": "ग्रेड \"जाँचना है\" रहेगा जब तक समय का नियम तय न हो। लाइन, डिज़ाइन, हिस्सा, जोड़ और भराव स्क्रीन और एक्सेल में हैं, प्रिंट में नहीं।" });
Object.assign(DICT.bn, { "Lines judged": "যাচাই করা লাইন", "Avg days late": "গড় দিন দেরি", "Worst, days": "সবচেয়ে বেশি, দিন", "Grade": "গ্রেড", "to check": "যাচাই করতে হবে", "not enough data": "ডেটা কম", "Due list": "বাকির তালিকা", "By week": "সপ্তাহ অনুযায়ী", "15+ days, nothing received": "১৫+ দিন, কিছু আসেনি", "List": "তালিকা", "Grid": "গ্রিড", "Tags": "ট্যাগ", "No lot yet": "এখনও লট নেই", "All designs": "সব ডিজাইন", "Production": "প্রোডাকশন", "Days late": "কত দিন দেরি", "Late = past the expected date on the PO.": "দেরি = PO-র আসার তারিখ পার।", "A rate is compared only with the same vendor and the same unit.": "রেটের তুলনা শুধু একই সাপ্লায়ার ও একই এককে হয়।", "Grade stays \"to check\" until the on-time rule is confirmed. Lines, Designs, Share, Cum. and Fill are on screen and in Excel, not on the print.": "সময়ের নিয়ম ঠিক না হওয়া পর্যন্ত গ্রেড \"যাচাই করতে হবে\" থাকবে। লাইন, ডিজাইন, ভাগ, মোট ও পূরণ স্ক্রিনে ও এক্সেলে আছে, প্রিন্টে নেই।" });
Object.assign(DICT.hi, { "PO ageing boxes": "PO कितने दिन से बाकी", "pending by days past the expected date": "आने की तारीख़ के बाद कितने दिन से बाकी", "Past the date": "तारीख़ निकल गई", "Over 30 days": "30 दिन से ऊपर", "Not due yet": "अभी समय है", "1–15 days": "1–15 दिन", "16–30 days": "16–30 दिन", "31–60 days": "31–60 दिन", "Over 60 days": "60 दिन से ऊपर", "Fabric lying idle": "पड़ा हुआ कपड़ा", "received and not yet given to production": "आ गया पर प्रोडक्शन को नहीं दिया", "Fabrics in hand": "हाथ में कपड़े", "Also on order": "ऑर्डर पर भी है", "fabrics": "कपड़े", "Last received": "आख़िरी बार आया", "Days lying": "कितने दिन से पड़ा", "fabrics in hand have no unit (pieces or metres) and are not listed. To fix in the item list.": "हाथ के कपड़ों में इकाई (पीस या मीटर) नहीं है, इसलिए सूची में नहीं हैं। आइटम लिस्ट में ठीक करें।", "Days lying = days since this fabric was last received. Fabric in hand with more on order is the first to question.": "कितने दिन से पड़ा = यह कपड़ा आख़िरी बार आने के बाद के दिन। जो कपड़ा हाथ में है और ऑर्डर पर भी है, पहले उसी पर सवाल करें।" });
Object.assign(DICT.bn, { "PO ageing boxes": "PO কত দিন ধরে বাকি", "pending by days past the expected date": "আসার তারিখের পরে কত দিন ধরে বাকি", "Past the date": "তারিখ পার", "Over 30 days": "৩০ দিনের বেশি", "Not due yet": "এখনও সময় আছে", "1–15 days": "১–১৫ দিন", "16–30 days": "১৬–৩০ দিন", "31–60 days": "৩১–৬০ দিন", "Over 60 days": "৬০ দিনের বেশি", "Fabric lying idle": "পড়ে থাকা কাপড়", "received and not yet given to production": "এসেছে কিন্তু প্রোডাকশনে দেওয়া হয়নি", "Fabrics in hand": "হাতে থাকা কাপড়", "Also on order": "অর্ডারেও আছে", "fabrics": "কাপড়", "Last received": "শেষ কবে এসেছে", "Days lying": "কত দিন পড়ে আছে", "fabrics in hand have no unit (pieces or metres) and are not listed. To fix in the item list.": "হাতে থাকা কাপড়ের একক (পিস বা মিটার) নেই, তাই তালিকায় নেই। আইটেম লিস্টে ঠিক করুন।", "Days lying = days since this fabric was last received. Fabric in hand with more on order is the first to question.": "কত দিন পড়ে আছে = এই কাপড় শেষ আসার পরের দিন। যে কাপড় হাতে আছে আবার অর্ডারেও আছে, আগে সেটা নিয়ে প্রশ্ন করুন।" });
Object.assign(DICT.hi, { "Staff work": "स्टाफ़ का काम", "where it is now": "अभी कहाँ है", "No lot entry yet.": "अभी लॉट की कोई एंट्री नहीं।", "No lot started yet.": "अभी कोई लॉट शुरू नहीं हुआ।", "who entered the slips": "स्लिप किसने चढ़ाई", "Give entries": "देने की एंट्री", "Receive entries": "वापसी की एंट्री", "Days worked": "काम के दिन", "Still out": "अभी बाहर", "Given": "दिया", "Back": "वापस", "Karigar": "कारीगर", "Stage": "स्टेज" });
Object.assign(DICT.bn, { "Staff work": "স্টাফের কাজ", "where it is now": "এখন কোথায়", "No lot entry yet.": "এখনও লটের কোনো এন্ট্রি নেই।", "No lot started yet.": "এখনও কোনো লট শুরু হয়নি।", "who entered the slips": "স্লিপ কে তুলেছে", "Give entries": "দেওয়ার এন্ট্রি", "Receive entries": "ফেরতের এন্ট্রি", "Days worked": "কাজের দিন", "Still out": "এখনও বাইরে", "Given": "দেওয়া", "Back": "ফেরত", "Karigar": "কারিগর", "Stage": "স্টেজ" });
Object.assign(DICT.hi, { "Nothing here in": "यहाँ कुछ नहीं है:", "This search has": "इस खोज में", "in": "में", "Show": "दिखाएँ" });
Object.assign(DICT.bn, { "Nothing here in": "এখানে কিছু নেই:", "This search has": "এই খোঁজে", "in": "-এ", "Show": "দেখান" });
Object.assign(DICT.hi, { "All pending goods": "सारा बाकी माल", "Pieces pending": "पीस बाकी", "Metres pending": "मीटर बाकी", "lines late": "लाइनें देर से", "Over 30 days late": "30 दिन से ज़्यादा देर", "lines have no unit set": "लाइनों में यूनिट नहीं है", "due in": "आने में", "days": "दिन", "days late": "दिन देर", "Most late first. Tap a heading to sort. Late = past the expected date on the PO.": "सबसे देर वाला सबसे ऊपर। क्रम बदलने के लिए शीर्षक दबाएँ। देर = PO की तारीख़ निकल गई।" });
Object.assign(DICT.bn, { "All pending goods": "সব বাকি মাল", "Pieces pending": "পিস বাকি", "Metres pending": "মিটার বাকি", "lines late": "লাইন দেরিতে", "Over 30 days late": "৩০ দিনের বেশি দেরি", "lines have no unit set": "লাইনে ইউনিট নেই", "due in": "আসতে বাকি", "days": "দিন", "days late": "দিন দেরি", "Most late first. Tap a heading to sort. Late = past the expected date on the PO.": "সবচেয়ে দেরি আগে। সাজাতে শিরোনামে চাপুন। দেরি = PO-র তারিখ পেরিয়ে গেছে।" });
Object.assign(DICT.hi, { "All goods received": "आया हुआ सारा माल", "every unit in one list": "सभी यूनिट एक ही सूची में", "Pieces received": "पीस आए", "Metres received": "मीटर आए", "With issue": "गड़बड़ी वाले", "waiting for acceptance": "मंज़ूरी के इंतज़ार में", "receipts have no unit set": "रसीदों में यूनिट नहीं है", "Unit": "यूनिट", "This receipt": "इस रसीद में", "Line received": "लाइन में कुल आया", "Entered by": "किसने भरा", "no unit": "यूनिट नहीं", "on time": "समय पर", "late": "देर से", "Mtr": "मीटर", "Pcs": "पीस", "Tap a heading to sort. On time = received on or before the expected date on the PO.": "क्रम बदलने के लिए शीर्षक दबाएँ। समय पर = PO की तारीख़ पर या उससे पहले आया।" });
Object.assign(DICT.bn, { "All goods received": "আসা সব মাল", "every unit in one list": "সব ইউনিট এক তালিকায়", "Pieces received": "পিস এসেছে", "Metres received": "মিটার এসেছে", "With issue": "সমস্যা সহ", "waiting for acceptance": "অনুমোদনের অপেক্ষায়", "receipts have no unit set": "রসিদে ইউনিট নেই", "Unit": "ইউনিট", "This receipt": "এই রসিদে", "Line received": "লাইনে মোট এসেছে", "Entered by": "কে তুলেছে", "no unit": "ইউনিট নেই", "on time": "সময়মতো", "late": "দেরিতে", "Mtr": "মিটার", "Pcs": "পিস", "Tap a heading to sort. On time = received on or before the expected date on the PO.": "সাজাতে শিরোনামে চাপুন। সময়মতো = PO-র তারিখে বা তার আগে এসেছে।" });
Object.assign(DICT.hi, { "Pending and overdue": "बाकी और देर वाला माल", "By vendor": "सप्लायर के अनुसार", "By design": "डिज़ाइन के अनुसार", "Sourcing": "माल कहाँ से आता है", "Closed POs": "बंद PO", "PO to complete": "अधूरे PO", "Rates and money": "रेट और पैसा" });
Object.assign(DICT.bn, { "Pending and overdue": "বাকি ও দেরি হওয়া মাল", "By vendor": "সাপ্লায়ার অনুযায়ী", "By design": "ডিজাইন অনুযায়ী", "Sourcing": "মাল কোথা থেকে আসে", "Closed POs": "বন্ধ PO", "PO to complete": "অসম্পূর্ণ PO", "Rates and money": "রেট ও টাকা" });
Object.assign(DICT.hi, { "Waiting for acceptance": "मंज़ूरी का इंतज़ार", "received, waiting for acceptance": "माल आ गया, मंज़ूरी का इंतज़ार" });
Object.assign(DICT.bn, { "Waiting for acceptance": "অনুমোদনের অপেক্ষায়", "received, waiting for acceptance": "মাল এসেছে, অনুমোদনের অপেক্ষায়" });
Object.assign(DICT.hi, { "Short": "कम", "Excess": "ज़्यादा", "All": "सभी", "Other": "अन्य", "Fabric stock": "कपड़े का स्टॉक", "Received = what came on that receipt. Short and Excess are the figures saved with the receipt.": "आया = उस रसीद पर जो माल आया। कम और ज़्यादा ऑर्डर के हिसाब से गिने हैं।" });
Object.assign(DICT.bn, { "Short": "কম", "Excess": "বেশি", "All": "সব", "Other": "অন্য", "Fabric stock": "কাপড়ের স্টক", "Received = what came on that receipt. Short and Excess are the figures saved with the receipt.": "এসেছে = ওই রসিদে যা মাল এসেছে। কম ও বেশি অর্ডারের হিসেবে গোনা।" });
Object.assign(DICT.hi, {"No unit set": "यूनिट नहीं भरी", "Set the unit on these PO lines": "इन PO लाइनों में यूनिट भरें", "Count pieces as garment lots": "पीस को गारमेंट लॉट में गिनें", "Pieces (garment lots)": "पीस (गारमेंट लॉट)", "units": "यूनिट"}); Object.assign(DICT.bn, {"No unit set": "ইউনিট দেওয়া নেই", "Set the unit on these PO lines": "এই PO লাইনগুলোতে ইউনিট দিন", "Count pieces as garment lots": "পিস গার্মেন্ট লট হিসেবে গুনুন", "Pieces (garment lots)": "পিস (গার্মেন্ট লট)", "units": "ইউনিট"});   // all units on one screen (26 Dec 2026)
Object.assign(DICT.hi, {"Only with issue": "सिर्फ़ गड़बड़ी वाले", "All colours": "सभी रंग", "All fabrics / items": "सभी कपड़े / आइटम", "All units": "सभी यूनिट", "Entered by: all": "किसने भरा: सभी", "Filters": "फ़िल्टर"}); Object.assign(DICT.bn, {"Only with issue": "শুধু সমস্যা থাকা", "All colours": "সব রং", "All fabrics / items": "সব কাপড় / আইটেম", "All units": "সব ইউনিট", "Entered by: all": "কে তুলেছে: সবাই", "Filters": "ফিল্টার"});   // more filters (26 Dec 2026)
Object.assign(DICT.hi, {"every unit together": "सभी यूनिट साथ", "Nothing pending for this search.": "इस खोज में कुछ बाकी नहीं।", "Open all": "सब खोलें", "Close all": "सब बंद करें", "tap a vendor to open": "वेंडर पर टैप करके खोलें"}); Object.assign(DICT.bn, {"every unit together": "সব ইউনিট একসাথে", "Nothing pending for this search.": "এই খোঁজে কিছু বাকি নেই।", "Open all": "সব খুলুন", "Close all": "সব বন্ধ করুন", "tap a vendor to open": "ভেন্ডরে ট্যাপ করে খুলুন"});   // format A on screen (27 Dec 2026)
Object.assign(DICT.hi, {"Pending — vendor-wise": "बाकी — वेंडर-वार"}); Object.assign(DICT.bn, {"Pending — vendor-wise": "বাকি — ভেন্ডর অনুযায়ী"});
Object.assign(DICT.hi, {"Vendor / status": "वेंडर / स्थिति", "View": "दृश्य", "tap to open or close": "खोलने या बंद करने के लिए टैप करें", "each": "प्रत्येक"}); Object.assign(DICT.bn, {"Vendor / status": "ভেন্ডর / অবস্থা", "View": "ভিউ", "tap to open or close": "খুলতে বা বন্ধ করতে ট্যাপ করুন", "each": "প্রতিটি"});   // tidy frame (27 Dec 2026)
Object.assign(DICT.hi, {"line": "लाइन"}); Object.assign(DICT.bn, {"line": "লাইন"});
Object.assign(DICT.hi, {"Send on WhatsApp": "WhatsApp पर भेजें", "Vendor / PO": "वेंडर / PO", "tap a line to open": "खोलने के लिए लाइन पर टैप करें"}); Object.assign(DICT.bn, {"Send on WhatsApp": "WhatsApp-এ পাঠান", "Vendor / PO": "ভেন্ডর / PO", "tap a line to open": "খুলতে লাইনে ট্যাপ করুন"});   // group by + WhatsApp per vendor (27 Dec 2026)
Object.assign(DICT.hi, {"vendor": "वेंडर", "Pending list": "बाकी सूची"}); Object.assign(DICT.bn, {"vendor": "ভেন্ডর", "Pending list": "বাকি তালিকা"});
Object.assign(DICT.hi, {"Purchase — Pending list": "परचेज़ — बाकी सूची"}); Object.assign(DICT.bn, {"Purchase — Pending list": "পারচেজ — বাকি তালিকা"});
Object.assign(DICT.hi, {"All status": "सभी स्थिति", "More filters": "और फ़िल्टर", "Expected date": "आने की तारीख", "Only late": "सिर्फ़ देर वाले", "Only waiting for acceptance": "सिर्फ़ मंज़ूरी के इंतज़ार वाले", "Search": "खोज"});   // filter bar words (26 Dec 2026)
Object.assign(DICT.bn, {"All status": "সব অবস্থা", "More filters": "আরও ফিল্টার", "Expected date": "আসার তারিখ", "Only late": "শুধু দেরি হওয়া", "Only waiting for acceptance": "শুধু অনুমোদনের অপেক্ষায়", "Search": "খোঁজ"});
const esc = s => (s == null ? '' : String(s)).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// Public entry — the PO app and Ruh Central call this.
export async function openPoReportsFull(root, opts) {
  opts = opts || {};
  const rpc = opts.rpc;
  injectCss();
  root.innerHTML = `<div class="rpf"><div class="rpf-load">${esc(tGlobal('Loading reports…'))}</div></div>`;
  if (!rpc) { root.innerHTML = `<div class="rpf"><div class="rpf-load">${esc(tGlobal('No data connection.'))}</div></div>`; return; }
  let ALL;
  try {
    ALL = await rpc('ruh_po_report_ops', { p_from: opts.from || null, p_to: opts.to || null });
  } catch (e) {
    root.innerHTML = `<div class="rpf"><div class="rpf-load">${esc(tGlobal('Could not load reports.'))} ${esc(String((e && e.message) || e || ''))}</div></div>`;
    return;
  }
  // extra read-only data for Fabric cover and PO -> production; a person without that access simply sees a note
  const soft = (fn, a) => Promise.resolve().then(() => rpc(fn, a)).catch(() => null);
  const ex = await Promise.all([soft('ruh_po_fabric_ledger', { p_item: null }), soft('ruh_po_fabric_use', { p_days: 60 }), soft('ruh_prod_report_ops')]);
  ALL = Object.assign({}, ALL, { fab: ex[0], fabuse: ex[1], prod: ex[2] });
  mount(root, ALL || {}, opts.today ? new Date(opts.today) : new Date(), opts.me || '');
}

// Node/jsdom test hook — pass data + a fixed "today" so the render is deterministic.
export function _mountForTest(root, ALL, today, me) {
  injectCss();
  mount(root, ALL || {}, today ? new Date(today) : new Date('2026-12-22'), me || '');
}

// tGlobal used before mount() (loading text) — same picker, module scope.
function tGlobal(s) { const l = lang(); const d = DICT[l]; return (l === 'en' || !d || d[s] == null) ? s : d[s]; }

// ---- "? How to read this" — one short explanation per report, in 3 languages (opens on tap) ----
const HELPTXT = {
  attn: { en: ["One list of everything to act on today.", "Each row is one problem with a coloured tag: overdue, no date, no receipt, or rate changed. Most late comes first.", "Work down from the top. Tap a design or a vendor to open it."],
    hi: ["आज जिन पर काम करना है उनकी एक सूची।", "हर लाइन एक समस्या है, रंगीन टैग के साथ: देर, तारीख नहीं, रसीद नहीं, या रेट बदला। सबसे देर वाला सबसे ऊपर।", "ऊपर से नीचे काम करें। डिज़ाइन या सप्लायर पर टैप करके खोलें।"],
    bn: ["আজ যা নিয়ে কাজ করতে হবে তার এক তালিকা।", "প্রতি সারি একটি সমস্যা, রঙিন ট্যাগসহ: দেরি, তারিখ নেই, রসিদ নেই, বা রেট বদলেছে। সবচেয়ে দেরি আগে।", "উপর থেকে নিচে কাজ করুন। ডিজাইন বা সাপ্লায়ারে ট্যাপ করে খুলুন।"] },
  vstmt: { en: ["A pending statement for one vendor.", "Choose the vendor on top. It lists every design he still has to deliver, with the expected date and how late.", "Press PDF to print it on A4, then send it or call from it."],
    hi: ["एक सप्लायर का बाकी माल का स्टेटमेंट।", "ऊपर सप्लायर चुनें। उसे जो-जो डिज़ाइन अभी देना है, आने की तारीख और देर के साथ।", "PDF दबाकर A4 पर छापें, फिर भेजें या इसे देखकर फ़ोन करें।"],
    bn: ["একজন সাপ্লায়ারের বাকি মালের স্টেটমেন্ট।", "উপরে সাপ্লায়ার বাছুন। তার যে যে ডিজাইন এখনও দেওয়া বাকি, তারিখ ও দেরিসহ।", "PDF টিপে A4-এ ছাপুন, তারপর পাঠান বা দেখে ফোন করুন।"] },
  dcard: { en: ["Everything bought for one design.", "Choose the design on top. You see its order lines with status, and below every receipt.", "Use it to answer what is still to come for this design."],
    hi: ["एक डिज़ाइन की पूरी ख़रीद।", "ऊपर डिज़ाइन चुनें। उसकी ऑर्डर लाइनें स्थिति के साथ, और नीचे हर रसीद।", "इससे पता चलता है कि इस डिज़ाइन का क्या आना बाकी है।"],
    bn: ["এক ডিজাইনের সব কেনাকাটা।", "উপরে ডিজাইন বাছুন। তার অর্ডার লাইন অবস্থাসহ, আর নিচে প্রতিটি রসিদ।", "এই ডিজাইনের কী আসা বাকি তা জানতে ব্যবহার করুন।"] },
  cmp: { en: ["This month's buying next to last month's.", "Each row is one measure with both months and the change in percent.", "Use it to see if buying is rising or falling."],
    hi: ["इस महीने की ख़रीद पिछले महीने के साथ।", "हर लाइन एक माप है: दोनों महीने और प्रतिशत में बदलाव।", "देखें ख़रीद बढ़ रही है या घट रही है।"],
    bn: ["এই মাসের কেনা গত মাসের পাশে।", "প্রতি সারি একটি মাপ: দুই মাস ও শতাংশে পরিবর্তন।", "কেনা বাড়ছে না কমছে তা দেখুন।"] },
  poage: { en: ["Pending quantity of each vendor, by how many days it is past the expected date.", "Each column is an age box. Orange is past the date, red is over 30 days.", "Call the vendors with the most in the red boxes first."], hi: ["हर सप्लायर का बाकी माल, आने की तारीख़ के बाद कितने दिन हुए उसके हिसाब से।", "हर कॉलम एक उम्र का डिब्बा है। नारंगी = तारीख़ निकल गई, लाल = 30 दिन से ऊपर।", "जिनके लाल डिब्बों में सबसे ज़्यादा है उन्हें पहले फ़ोन करें।"], bn: ["প্রতি সাপ্লায়ারের বাকি মাল, আসার তারিখের পরে কত দিন হয়েছে সেই হিসেবে।", "প্রতি কলাম একটা বয়সের বাক্স। কমলা = তারিখ পার, লাল = ৩০ দিনের বেশি।", "যাদের লাল বাক্সে সবচেয়ে বেশি তাদের আগে ফোন করুন।"] },
  idle: { en: ["Fabric that has been received and is still not given to production.", "In hand = received minus given out. Days lying counts from the last receipt.", "Start a lot for fabric lying long, and question fabric that is in hand and also on order."], hi: ["जो कपड़ा आ चुका है पर अभी प्रोडक्शन को नहीं दिया।", "हाथ में = आया − दिया। कितने दिन से पड़ा = आख़िरी बार आने से गिनती।", "जो कपड़ा ज़्यादा दिन से पड़ा है उसका लॉट शुरू करें; जो हाथ में भी है और ऑर्डर पर भी, उस पर सवाल करें।"], bn: ["যে কাপড় এসে গেছে কিন্তু এখনও প্রোডাকশনে দেওয়া হয়নি।", "হাতে = এসেছে − দেওয়া। কত দিন পড়ে আছে = শেষ আসার দিন থেকে গোনা।", "অনেক দিন পড়ে থাকা কাপড়ের লট শুরু করুন; হাতে আছে আবার অর্ডারেও আছে এমন কাপড় নিয়ে প্রশ্ন করুন।"] },
  fabcover: { en: ["For each fabric: how much is in hand, how much is on order, and how many weeks it will last.", "In hand = received minus given to production. Weeks of cover = in hand divided by the usual weekly use. Red ‘check entries’ means more was given out than was ever received.", "Order the ‘low’ fabrics now. For ‘check entries’, a receipt or a give slip is missing or wrong — get it corrected."],
    hi: ["हर कपड़े के लिए: कितना हाथ में है, कितना ऑर्डर पर है और कितने हफ़्ते चलेगा।", "हाथ में = मिला घटा प्रोडक्शन को दिया। कितने हफ़्ते = हाथ में भाग हफ़्ते की आम खपत। लाल ‘एंट्री जाँचें’ मतलब जितना मिला उससे ज़्यादा दे दिया गया।", "‘कम’ वाले कपड़े अभी ऑर्डर करें। ‘एंट्री जाँचें’ में कोई रसीद या पर्ची छूटी या ग़लत है — ठीक कराएँ।"],
    bn: ["প্রতি কাপড়ের জন্য: কত হাতে আছে, কত অর্ডারে আছে এবং কত সপ্তাহ চলবে।", "হাতে = এসেছে বিয়োগ প্রোডাকশনে দেওয়া। কত সপ্তাহ = হাতে ভাগ সপ্তাহের সাধারণ খরচ। লাল ‘এন্ট্রি দেখুন’ মানে যত এসেছে তার বেশি দেওয়া হয়েছে।", "‘কম’ কাপড়গুলো এখনই অর্ডার করুন। ‘এন্ট্রি দেখুন’ হলে কোনো রসিদ বা স্লিপ বাদ পড়েছে বা ভুল — ঠিক করান।"] },
  ratetrend: { en: ["How the rate of each item has moved.", "Lowest and highest rate paid, first and latest rate, and the change in percent. Red means the rate went up.", "Question every red change with the vendor, and compare vendors for the same item."],
    hi: ["हर आइटम का रेट कैसे बदला।", "सबसे कम और सबसे ज़्यादा रेट, पहला और ताज़ा रेट, और प्रतिशत में बदलाव। लाल = रेट बढ़ा।", "हर लाल बदलाव पर सप्लायर से पूछें, और एक ही आइटम के सप्लायरों की तुलना करें।"],
    bn: ["প্রতি আইটেমের রেট কীভাবে বদলেছে।", "সবচেয়ে কম ও বেশি রেট, প্রথম ও সর্বশেষ রেট, আর শতাংশে পরিবর্তন। লাল = রেট বেড়েছে।", "প্রতিটি লাল পরিবর্তন নিয়ে সাপ্লায়ারকে জিজ্ঞেস করুন, একই আইটেমের সাপ্লায়ারদের তুলনা করুন।"] },
  over: { en: ["All purchase orders in a few big numbers.", "Ordered, Received and Pending are for the unit chosen on top. Overdue means the expected date has passed.", "Look here first. If Overdue is large, open Delivery, then Due."],
    hi: ["सारे परचेज़ ऑर्डर कुछ बड़े आँकड़ों में।", "ऑर्डर, मिला और बाकी ऊपर चुनी इकाई में हैं। देर का मतलब: आने की तारीख निकल चुकी है।", "सबसे पहले यहाँ देखें। देर ज़्यादा हो तो डिलीवरी में बाकी सूची खोलें।"],
    bn: ["সব পারচেজ অর্ডার কয়েকটি বড় সংখ্যায়।", "অর্ডার, এসেছে ও বাকি উপরে বাছা এককে দেখানো। দেরি মানে আসার তারিখ পেরিয়ে গেছে।", "প্রথমে এখানে দেখুন। দেরি বেশি হলে ডেলিভারিতে বাকি তালিকা খুলুন।"] },
  unitlot: { en: ["The orders split by pieces, metres and garment lots.", "Pieces and metres are never added together. One lot is one design and one colour on one PO.", "Use it to answer how many pieces and how many metres are on order."],
    hi: ["ऑर्डर पीस, मीटर और लॉट में अलग-अलग।", "पीस और मीटर कभी जोड़े नहीं जाते। एक लॉट = एक PO पर एक डिज़ाइन का एक रंग।", "इससे पता चलता है कितने पीस और कितने मीटर ऑर्डर पर हैं।"],
    bn: ["অর্ডার পিস, মিটার ও লটে আলাদা করে।", "পিস ও মিটার কখনও যোগ হয় না। এক লট = এক PO-তে এক ডিজাইনের এক রং।", "কত পিস ও কত মিটার অর্ডারে আছে তা জানতে ব্যবহার করুন।"] },
  vendor: { en: ["One line for each vendor.", "It shows what was ordered, what came and what is pending. Late columns show how overdue he is.", "A vendor with much pending and much late is holding you up. Call him first."],
    hi: ["हर सप्लायर की एक लाइन।", "कितना ऑर्डर हुआ, कितना मिला और कितना बाकी है। देर वाले कॉलम बताते हैं वह कितना लेट है।", "जिस सप्लायर का बाकी और देर दोनों ज़्यादा हैं, उसे पहले फ़ोन करें।"],
    bn: ["প্রতি সাপ্লায়ারের এক লাইন।", "কত অর্ডার, কত এসেছে আর কত বাকি। দেরির কলাম দেখায় সে কতটা লেট।", "যার বাকি ও দেরি দুটোই বেশি, তাকে আগে ফোন করুন।"] },
  design: { en: ["One line for each design.", "It shows the vendors, what was ordered, what came and what is pending for that design.", "Use it to check if a design's material has fully arrived before starting production."],
    hi: ["हर डिज़ाइन की एक लाइन।", "उस डिज़ाइन के सप्लायर, ऑर्डर, मिला और बाकी दिखता है।", "प्रोडक्शन शुरू करने से पहले देखें कि डिज़ाइन का पूरा माल आ गया या नहीं।"],
    bn: ["প্রতি ডিজাইনের এক লাইন।", "সেই ডিজাইনের সাপ্লায়ার, অর্ডার, এসেছে ও বাকি দেখায়।", "প্রোডাকশন শুরুর আগে দেখুন ডিজাইনের সব মাল এসেছে কি না।"] },
  split: { en: ["Items bought from more than one vendor.", "Each card shows the vendors for one item with quantity and rate. The best one is marked.", "Use it to compare vendors and give more orders to the better one."],
    hi: ["वे आइटम जो एक से ज़्यादा सप्लायर से लिए जाते हैं।", "हर कार्ड में एक आइटम के सप्लायर, मात्रा और रेट। सबसे अच्छा चिह्नित है।", "सप्लायरों की तुलना करें और अच्छे वाले को ज़्यादा ऑर्डर दें।"],
    bn: ["যে আইটেম একাধিক সাপ্লায়ার থেকে কেনা হয়।", "প্রতি কার্ডে এক আইটেমের সাপ্লায়ার, পরিমাণ ও রেট। সেরাটি চিহ্নিত।", "সাপ্লায়ারদের তুলনা করে ভালোজনকে বেশি অর্ডার দিন।"] },
  risk: { en: ["Items that only one vendor supplies.", "Each row is an item with its only vendor and the quantity ordered and pending.", "If that vendor is late there is no second source. Find another supplier for the big ones."],
    hi: ["वे आइटम जो सिर्फ़ एक सप्लायर देता है।", "हर लाइन में आइटम, उसका अकेला सप्लायर, ऑर्डर और बाकी।", "वह सप्लायर लेट हुआ तो दूसरा रास्ता नहीं है। बड़े आइटम के लिए दूसरा सप्लायर खोजें।"],
    bn: ["যে আইটেম শুধু একজন সাপ্লায়ার দেয়।", "প্রতি সারিতে আইটেম, তার একমাত্র সাপ্লায়ার, অর্ডার ও বাকি।", "সে লেট করলে দ্বিতীয় উৎস নেই। বড় আইটেমের জন্য আরেকজন সাপ্লায়ার খুঁজুন।"] },
  due: { en: ["Everything still to come from vendors.", "Consolidated gives totals. Detailed lists each design. Choose By status or By vendor. Red means late.", "Chase the late ones first. Print the By vendor list to call from."],
    hi: ["सप्लायरों से जो माल अभी आना बाकी है।", "संक्षिप्त में जोड़ हैं, विस्तृत में हर डिज़ाइन। स्थिति अनुसार या सप्लायर अनुसार चुनें। लाल = देर।", "पहले देर वालों के पीछे लगें। फ़ोन करने के लिए सप्लायर अनुसार सूची छापें।"],
    bn: ["সাপ্লায়ারদের কাছ থেকে যা এখনও আসা বাকি।", "সংক্ষিপ্তে মোট, বিস্তারিতে প্রতি ডিজাইন। অবস্থা বা সাপ্লায়ার অনুযায়ী বাছুন। লাল = দেরি।", "আগে দেরিগুলো তাড়া দিন। ফোন করার জন্য সাপ্লায়ার অনুযায়ী তালিকা ছাপুন।"] },
  delivered: { en: ["What has been received against the orders.", "It shows lines fully received and part received, with the last receipt date.", "Check that part received lines are not forgotten."],
    hi: ["ऑर्डर के सामने जो माल मिल चुका है।", "पूरा मिला और आधा मिला, आख़िरी रसीद की तारीख के साथ।", "ध्यान रखें कि आधा मिला माल भूल न जाए।"],
    bn: ["অর্ডারের বিপরীতে যা এসে গেছে।", "পুরো এসেছে ও আংশিক এসেছে, শেষ রসিদের তারিখসহ।", "আংশিক আসা লাইন যেন ভুলে না যান।"] },
  receipts: { en: ["The register of goods received.", "Each row is one receipt with date, challan and quantity. You can also group by challan.", "Use it to match a vendor's bill or challan with what was entered."],
    hi: ["माल मिलने का रजिस्टर।", "हर लाइन एक रसीद: तारीख, चालान और मात्रा। चालान अनुसार भी देख सकते हैं।", "सप्लायर के बिल या चालान को एंट्री से मिलाने में काम आता है।"],
    bn: ["মাল আসার রেজিস্টার।", "প্রতি সারি একটি রসিদ: তারিখ, চালান ও পরিমাণ। চালান অনুযায়ীও দেখা যায়।", "সাপ্লায়ারের বিল বা চালান এন্ট্রির সঙ্গে মেলাতে ব্যবহার করুন।"] },
  quality: { en: ["Receipts where a quality problem was marked.", "Each row shows the receipt, the item and what was wrong.", "Settle each one with the vendor before paying his bill."],
    hi: ["वे रसीदें जिनमें क्वालिटी की समस्या दर्ज है।", "हर लाइन में रसीद, आइटम और क्या गड़बड़ थी।", "बिल चुकाने से पहले हर मामले को सप्लायर से निपटाएँ।"],
    bn: ["যে রসিদে মানের সমস্যা চিহ্নিত।", "প্রতি সারিতে রসিদ, আইটেম ও কী ভুল ছিল।", "বিল দেওয়ার আগে প্রতিটি সাপ্লায়ারের সঙ্গে মিটিয়ে নিন।"] },
  closures: { en: ["POs closed before everything was delivered.", "Each row shows the PO, the vendor, the reason and the date.", "Read the reasons. Many closures with one vendor are a warning."],
    hi: ["वे PO जो पूरा माल आने से पहले बंद किए गए।", "हर लाइन में PO, सप्लायर, कारण और तारीख।", "कारण पढ़ें। एक ही सप्लायर के कई PO बंद होना चेतावनी है।"],
    bn: ["যে PO সব মাল আসার আগেই বন্ধ করা হয়েছে।", "প্রতি সারিতে PO, সাপ্লায়ার, কারণ ও তারিখ।", "কারণগুলো পড়ুন। এক সাপ্লায়ারের অনেক PO বন্ধ হওয়া সতর্কবার্তা।"] },
  gaps: { en: ["Orders with something missing.", "It counts lines without an expected date, a rate or other details.", "Ask the person who made the PO to fill these. Reports are only as good as the entries."],
    hi: ["वे ऑर्डर जिनमें कुछ भरना बाकी है।", "बिना आने की तारीख, बिना रेट या अधूरी जानकारी वाली लाइनें गिनता है।", "PO बनाने वाले से ये भरवाएँ। रिपोर्ट उतनी ही सही है जितनी एंट्री।"],
    bn: ["যে অর্ডারে কিছু ভরা বাকি।", "আসার তারিখ, রেট বা অন্য তথ্য ছাড়া লাইন গোনে।", "যিনি PO করেছেন তাঁকে দিয়ে ভরান। এন্ট্রি যত ঠিক, রিপোর্ট তত ঠিক।"] },
  trend: { en: ["Orders placed month by month.", "Each row is a month with the POs, pieces and metres ordered.", "Use it to see your buying pattern through the season."],
    hi: ["महीने-दर-महीने दिए गए ऑर्डर।", "हर लाइन एक महीना: PO, पीस और मीटर।", "सीज़न में ख़रीद का ढर्रा देखने के लिए।"],
    bn: ["মাসে মাসে দেওয়া অর্ডার।", "প্রতি সারি এক মাস: PO, পিস ও মিটার।", "সিজনে কেনার ধারা দেখতে ব্যবহার করুন।"] },
  staff: { en: ["Who entered the purchase orders.", "Each row is a person with the POs, lines and designs entered and the last entry date.", "Use it to see who is doing the entries and how regularly."],
    hi: ["परचेज़ ऑर्डर किसने दर्ज किए।", "हर लाइन एक व्यक्ति: PO, लाइनें, डिज़ाइन और आख़िरी एंट्री की तारीख।", "देखें कौन एंट्री कर रहा है और कितनी नियमित।"],
    bn: ["পারচেজ অর্ডার কে এন্ট্রি করেছেন।", "প্রতি সারি একজন: PO, লাইন, ডিজাইন ও শেষ এন্ট্রির তারিখ।", "কে এন্ট্রি করছেন ও কতটা নিয়মিত তা দেখুন।"] },
  detailTab: { en: ["Every order line.", "View it by design, as a flat list or lot wise. Search and sort work here too.", "Use it to find anything, and download it to Excel for your own working."],
    hi: ["हर ऑर्डर लाइन।", "डिज़ाइन अनुसार, सीधी सूची या लॉट अनुसार देखें। खोज और क्रम यहाँ भी चलते हैं।", "कुछ भी खोजने के लिए, और अपने काम के लिए Excel में उतारें।"],
    bn: ["প্রতিটি অর্ডার লাইন।", "ডিজাইন অনুযায়ী, সোজা তালিকা বা লট অনুযায়ী দেখুন। খোঁজা ও সাজানো এখানেও চলে।", "যে কোনও কিছু খুঁজতে, আর নিজের কাজের জন্য Excel-এ নামান।"] },
  money: { en: ["Rates and order value.", "Value is quantity multiplied by rate. Lines without a rate are not counted.", "Use it to know how much money is committed to each vendor."],
    hi: ["रेट और ऑर्डर की रकम।", "रकम = मात्रा x रेट। बिना रेट वाली लाइनें नहीं गिनी जातीं।", "जानें कि हर सप्लायर के पास कितनी रकम फँसी है।"],
    bn: ["রেট ও অর্ডারের মূল্য।", "মূল্য = পরিমাণ x রেট। রেট ছাড়া লাইন গোনা হয় না।", "কোন সাপ্লায়ারের কাছে কত টাকা বাঁধা তা জানুন।"] },
};
// "How to read this" for a user WITHOUT the rates / vendors ticks: only the sentences that differ (by position); the rest come from HELPTXT.
const HELPNT = {
  attn: { en: [, "Each row is one problem with a coloured tag: overdue, no date or no receipt. Most late comes first.", "Work down from the top. Tap a design to open it."],
    hi: [, "हर लाइन एक समस्या है, रंगीन टैग के साथ: देर, तारीख नहीं या रसीद नहीं। सबसे देर वाला सबसे ऊपर।", "ऊपर से नीचे काम करें। डिज़ाइन पर टैप करके खोलें।"],
    bn: [, "প্রতি সারি একটি সমস্যা, রঙিন ট্যাগসহ: দেরি, তারিখ নেই বা রসিদ নেই। সবচেয়ে দেরি আগে।", "উপর থেকে নিচে কাজ করুন। ডিজাইনে ট্যাপ করে খুলুন।"] },
  due: { en: ["Everything still to come against the orders.", "Consolidated gives totals. Detailed lists each design. Red means late.", "Chase the late ones first."],
    hi: ["ऑर्डर का जो माल अभी आना बाकी है।", "संक्षिप्त में जोड़ हैं, विस्तृत में हर डिज़ाइन। लाल = देर।", "पहले देर वालों के पीछे लगें।"],
    bn: ["অর্ডারের যা এখনও আসা বাকি।", "সংক্ষিপ্তে মোট, বিস্তারিতে প্রতি ডিজাইন। লাল = দেরি।", "আগে দেরিগুলো তাড়া দিন।"] },
  receipts: { en: [, , "Use it to match a bill or challan with what was entered."], hi: [, , "बिल या चालान को एंट्री से मिलाने में काम आता है।"], bn: [, , "বিল বা চালান এন্ট্রির সঙ্গে মেলাতে ব্যবহার করুন।"] },
  design: { en: [, "It shows what was ordered, what came and what is pending for that design."], hi: [, "उस डिज़ाइन का ऑर्डर, मिला और बाकी दिखता है।"], bn: [, "সেই ডিজাইনের অর্ডার, এসেছে ও বাকি দেখায়।"] },
  quality: { en: [, , "Get each one settled before the bill is paid."], hi: [, , "बिल चुकाने से पहले हर मामला निपटवाएँ।"], bn: [, , "বিল দেওয়ার আগে প্রতিটি মিটিয়ে নিন।"] },
  closures: { en: [, "Each row shows the PO, the reason and the date.", "Read the reasons. Many closures are a warning."], hi: [, "हर लाइन में PO, कारण और तारीख।", "कारण पढ़ें। बहुत से PO बंद होना चेतावनी है।"], bn: [, "প্রতি সারিতে PO, কারণ ও তারিখ।", "কারণগুলো পড়ুন। অনেক PO বন্ধ হওয়া সতর্কবার্তা।"] },
  gaps: { en: [, "It counts lines without an expected date or other details."], hi: [, "बिना आने की तारीख या अधूरी जानकारी वाली लाइनें गिनता है।"], bn: [, "আসার তারিখ বা অন্য তথ্য ছাড়া লাইন গোনে।"] }
};


function mount(root, ALL, TODAY, ME) {
  const L = () => lang();
  const t = s => { const l = L(); const d = DICT[l]; return (l === 'en' || !d || d[s] == null) ? s : d[s]; };
  // dynamic sentence: pick the language variant, fall back to English
  const sent = fns => (fns[L()] || fns.en);

  const RAW = ALL.lines || [], REC = ALL.receipts || [], CLOS = ALL.closures || [], RATES = ALL.rates || [];
  const CAN = ALL.can || { rates: true, vendors: true };   // ticks, sent by the server (30 Dec 2026): no rates tick = no rate, amount or received price; no vendors tick = every name is '—'

  const INR = n => fmtMoney(n);
  const NUM = n => fmtNum(n);
  const days = (a, b) => Math.round((a - b) / 86400000);
  const D = s => s ? new Date(s) : null;
  const ym = s => { const x = D(s); return x ? x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') : '—'; };
  const fmtD = d => d ? fmtDate(d.toISOString().slice(0, 10)) : '—';

  // ---- state (was module-level in the mock) ----
  let UNIT = 'PCS', FILTV = '', FILTQ = '', SORTK = 'pend', FROM = '', TO = '', VIEW = 'con';
  let ALLU = true, LOTB = false;   // every unit on one screen (Ankit 26 Dec 2026): Pieces, Metres and lines with no unit one under the other, nothing hidden by a switch; LOTB = count pieces as garment lots
  let FST = '', EXA = '', EXB = '', FLATE = false, FWAIT = false;
  const MF = { des: '', col: '', itm: '', by: '', un: '', iss: false }, MFDEF = JSON.stringify(MF);   // more filters: design, colour, fabric / item, entered by, unit, only with issue   // more filters (26 Dec 2026): status, expected date from / to, only late, only waiting for acceptance
  const UNIT_ON = { poage: 1, idle: 1, fabcover: 1, attn: 1, vstmt: 1, over: 1, vendor: 1, design: 1, due: 1, delivered: 1, detailTab: 1 };   // the reports the Pieces / Metres / Lot switch really changes
  const SORT_ON = { received: 1, pendall: 1, poage: 1, idle: 1, fabcover: 1, delivered: 1, detailTab: 1 };   // the reports the Sort pick really changes; every other table sorts by a tap on its heading
  const CON_ROWS = 15, NOTRIM = { vstmt: 1, dcard: 1, cross: 1, cmp: 1 }, SVKEY = 'ruh_po_rep_views';
  let XMEAS = 'pend', DUETAB = 'list', SPLV = 'list', DESF = 'all', DUEMODE = 'consol', DUEVIEW = 'status', DELMODE = 'consol', DETMODE = 'design', RECMODE = 'reg';
  let CUR = 'over', GRP = 0;

  // ---- normalise ----
  RAW.forEach(r => {
    r.q = +r.qty || 0; r.hold = +r.hold || 0; r.wait = r.hold > 0; r.rec = (+r.received || 0) + r.hold;   /* goods in but waiting for acceptance (excess / issue) count as received and are marked */ r.pend = Math.max(0, +r.pending || 0); r.can = +r.cancelled || 0;
    r.u = (r.uom || '').toUpperCase().startsWith('M') ? 'MTR' : (r.uom || '').toUpperCase().startsWith('P') ? 'PCS' : (r.uom || '—');
    r.exp = D(r.expected_delivery); r.pod = D(r.po_date); r.lr = D(r.last_recv);
    r.priced = +r.rate > 0; r.val = +r.amount || 0;
    r.onTime = (r.rec > 0 && r.lr && r.exp) ? (r.lr <= r.exp ? 1 : 0) : null;
    r.lateDays = (r.pend > 0 && r.exp) ? days(TODAY, r.exp) : null;
  });
  const dmin = RAW.reduce((m, r) => r.pod && (!m || r.pod < m) ? r.pod : m, null);
  const dmax = RAW.reduce((m, r) => r.pod && (!m || r.pod > m) ? r.pod : m, null);

  // ---- helpers ----
  const stOk = l => !FST || (FST === 'pend' ? l.pend > 0 : FST === 'late' ? l.pend > 0 && l.lateDays > 0 : FST === 'part' ? l.rec > 0 && l.pend > 0 : FST === 'recd' ? l.rec > 0 && !(l.pend > 0) : FST === 'wait' ? !!l.wait : FST === 'closed' ? !!l.closed : true);
  const ISSL = new Set();   // PO lines that have a receipt with an issue (filled once the receipts are tied to their lines)
  const lineOk = l => { if (!stOk(l)) return false; if (MF.des && String(l.design) !== MF.des) return false; if (MF.col && (l.colour || '') !== MF.col) return false; if (MF.itm && (l.item || '') !== MF.itm) return false; if (MF.by && (l.creator || '') !== MF.by) return false; if (MF.un && (MF.un === 'NONE' ? (l.u === 'PCS' || l.u === 'MTR') : l.u !== MF.un)) return false; if (MF.iss && !ISSL.has(l)) return false; if (FLATE && !(l.pend > 0 && l.lateDays > 0)) return false; if (FWAIT && !l.wait) return false; if (EXA || EXB) { const e = String(l.expected_delivery || '').slice(0, 10); if (!e || (EXA && e < EXA) || (EXB && e > EXB)) return false; } return true; };
  const moreOn = () => !!(FST || FLATE || FWAIT || EXA || EXB || JSON.stringify(MF) !== MFDEF);
  const LID = {}, LKEY = {}, lkey = r => [r.po_no, r.design, r.colour || '', r.item || ''].join('|');
  const recLine = r => (r.line_id != null && LID[r.line_id]) || LKEY[lkey(r)] || null;   // a receipt's own PO line: by line id when the server sends it, else by PO + design + colour + item
  RAW.forEach(l => { if (l.line_id != null) LID[l.line_id] = l; LKEY[lkey(l)] = l; });
  REC.forEach(r => { if (r.issue_type || r.flag) { const l = recLine(r); if (l) ISSL.add(l); } });
  function fmatch(r) { if (moreOn()) { const l = ('pend' in r) ? r : recLine(r); if (l && !lineOk(l)) return false; if (!l && !('pend' in r)) return false; }
    if (FILTV && r.vendor !== FILTV) return false; if (FROM || TO) { const pd = String(r.po_date || '').slice(0, 10); if (FROM && pd < FROM) return false; if (TO && pd > TO) return false; } if (FILTQ) { const q = FILTQ.toLowerCase(); if (!(((r.design || '') + ' ' + (r.colour || '') + ' ' + (r.item || '') + ' ' + (r.po_no || '')).toLowerCase().includes(q))) return false; } return true; }
  function lotOf(ls) { return +ls[0].lot > 0 ? Math.max(0, ...ls.map(x => +x.lot || 0)) : Math.max(0, ...ls.map(x => +x.q || 0)); }
  function collapseLots(a) { const m = {}; a.forEach(r => { const k = r.design + '|' + (r.colour || '—') + '|' + r.po_no; (m[k] = m[k] || []).push(r); }); return Object.values(m).map(ls => { const lot = lotOf(ls); const recLot = ls.length ? Math.min(...ls.map(x => x.q ? x.rec * lot / x.q : 0)) : 0; const rec = Math.max(0, Math.min(lot, Math.round(recLot))); return Object.assign({}, ls[0], { q: lot, rec, pend: Math.max(0, lot - rec), cancelled: 0, u: 'PCS', lot, _comp: ls.length }); }); }
  function rows() { let a = RAW.filter(fmatch); if (UNIT === 'NONE') return a.filter(r => r.u !== 'PCS' && r.u !== 'MTR'); if (UNIT === 'MTR') return a.filter(r => r.u === 'MTR'); if (UNIT === 'LOT') return collapseLots(a.filter(r => r.u === 'PCS')); return a.filter(r => r.u === 'PCS'); }
  function recRows() { return REC.filter(fmatch); }
  function sortRows(a) { const by = { pend: (x, y) => y.pend - x.pend, ord: (x, y) => y.q - x.q, date: (x, y) => (y.pod || 0) - (x.pod || 0), vendor: (x, y) => ('' + x.vendor).localeCompare('' + y.vendor), late: (x, y) => ((y.lateDays == null ? -1e9 : y.lateDays) - (x.lateDays == null ? -1e9 : x.lateDays)) }; return a.slice().sort(by[SORTK] || by.pend); }
  function vendorLotTotals(lines) { const uniq = {}; lines.forEach(r => { const k = r.vendor + '|' + r.design + '|' + (r.colour || '—'); (uniq[k] = uniq[k] || { v: r.vendor, ls: [] }).ls.push(r); }); const vt = {}; Object.values(uniq).forEach(u => { vt[u.v] = (vt[u.v] || 0) + lotOf(u.ls); }); return vt; }
  function unitWord() { return UNIT === 'NONE' ? t('units') : UNIT === 'MTR' ? t('metres') : UNIT === 'LOT' ? t('garment lots') : t('component pcs'); }
  function sum(a, f) { return a.reduce((s, x) => s + f(x), 0); }
  function onTimePct(a) { const done = a.filter(x => x.onTime !== null); return done.length ? Math.round(100 * done.filter(x => x.onTime === 1).length / done.length) : null; }
  function fillPct(a) { const o = sum(a, x => x.q); return o ? Math.round(100 * sum(a, x => Math.min(x.rec, x.q)) / o) : 0; }

  /* ---------- OVERVIEW ---------- */
  function over() {
    const a = rows(), uName = unitWord();
    const ord = sum(a, x => x.q), rec = sum(a, x => x.rec), pend = sum(a, x => x.pend);
    const vendors = new Set(a.map(x => x.vendor)).size, designs = new Set(a.map(x => x.design)).size, items = new Set(a.map(x => x.item)).size;
    const ot = onTimePct(a), fl = fillPct(a);
    const overdue = a.filter(x => x.pend > 0 && x.lateDays > 0), late15 = overdue.filter(x => x.lateDays > 15);
    const buckets = [[t('Not due yet'), x => x.pend > 0 && (x.lateDays == null || x.lateDays <= 0), 'var(--good)'],
      [t('1–15 days late'), x => x.pend > 0 && x.lateDays > 0 && x.lateDays <= 15, 'var(--warn)'],
      [t('16–30 days late'), x => x.pend > 0 && x.lateDays > 15 && x.lateDays <= 30, 'var(--accent2)'],
      [t('Over 30 days'), x => x.pend > 0 && x.lateDays > 30, 'var(--bad)']];
    const bmax = Math.max(1, ...buckets.map(b => sum(a.filter(b[1]), x => x.pend)));
    const ageHtml = buckets.map(b => { const v = sum(a.filter(b[1]), x => x.pend); return `<div class="bar2"><span class="lab">${b[0]}</span><span class="track"><span class="fill" style="width:${100 * v / bmax}%;background:${b[2]}"></span></span><span class="num">${NUM(v)}</span></div>`; }).join('');
    const priced = a.filter(x => x.priced), val = sum(priced, x => x.val), cov = a.length ? Math.round(100 * priced.length / a.length) : 0;
    const waitL = a.filter(x => x.wait), waitNote = waitL.length ? `<p class="note" style="color:var(--warn);font-weight:600">${NUM(sum(waitL, x => x.hold))} ${uName} ${t('received, waiting for acceptance')} · ${waitL.length} ${t('lines')}</p>` : '';
    const lead = sent({
      en: () => `<b>${NUM(pend)} ${uName} still pending</b>${CAN.vendors ? ` across ${vendors} vendors` : ''}. ${overdue.length} lines are overdue${late15.length ? `, of which ${late15.length} are over 15 days late` : ''}. Goods received so far are <b>${ot == null ? '—' : ot + '%'}</b> on time.`,
      hi: () => `<b>${NUM(pend)} ${uName} अभी बाकी</b>${CAN.vendors ? ` — ${vendors} सप्लायरों में` : ''}। ${overdue.length} लाइनें देर से हैं${late15.length ? `, जिनमें ${late15.length} पंद्रह दिन से ज़्यादा देर` : ''}। अब तक आया माल <b>${ot == null ? '—' : ot + '%'}</b> समय पर।`,
      bn: () => `<b>${NUM(pend)} ${uName} এখনো বাকি</b>${CAN.vendors ? ` — ${vendors} সাপ্লায়ারে` : ''}। ${overdue.length} লাইন দেরিতে${late15.length ? `, যার মধ্যে ${late15.length}টি পনেরো দিনের বেশি দেরি` : ''}। এ পর্যন্ত আসা মাল <b>${ot == null ? '—' : ot + '%'}</b> সময়মতো।`
    })();
    return `<div class="lead">${lead}</div>${waitNote}
    <div class="kpis">
      <div class="kpi"><div class="k">${t('Ordered')}</div><div class="v">${NUM(ord)} <small>${uName}</small></div><div class="s">${a.length} ${t('lines')}</div></div>
      <div class="kpi"><div class="k">${t('Received')}</div><div class="v">${NUM(rec)}</div><div class="s">${fl}% ${t('fill rate')}</div></div>
      <div class="kpi"><div class="k">${t('Pending')}</div><div class="v" style="color:var(--accent)">${NUM(pend)}</div><div class="s">${overdue.length} ${t('overdue')}</div></div>
      <div class="kpi"><div class="k">${t('On time')}</div><div class="v">${ot == null ? '—' : ot + '%'}</div><div class="s">${t('of received lines')}</div></div>
      ${CAN.vendors ? `<div class="kpi"><div class="k">${t('Vendors')}</div><div class="v">${vendors}</div><div class="s">${designs} ${t('designs')} · ${items} ${t('fabrics')}</div></div>` : `<div class="kpi"><div class="k">${t('Designs')}</div><div class="v">${designs}</div><div class="s">${items} ${t('fabrics')}</div></div>`}
      ${CAN.rates ? `<div class="kpi"><div class="k">${t('Value (priced)')}</div><div class="v">${val ? INR(val) : '—'}</div><div class="s">${t('rate on')} ${cov}% ${t('of lines')}</div></div>` : ''}
    </div>
    <p class="note" style="margin-top:14px">${sent({ en: () => `Overview rolls up the chosen basis only — <b>component pcs, garment lots and metres are never added together</b> (switch at the top). Pending-by-age and due-date breakdowns live in the <b>Due</b> report.${CAN.rates ? ` Value shows only priced lines (${cov}% have a rate).` : ''}`, hi: () => `एक नज़र सिर्फ़ चुने आधार का जोड़ है — <b>कंपोनेंट पीस, गारमेंट लॉट और मीटर कभी एक साथ नहीं जोड़े जाते</b> (ऊपर से बदलें)। बाकी-की-उम्र और देय-तारीख़ का ब्यौरा <b>बाकी</b> रिपोर्ट में है।${CAN.rates ? ` मूल्य सिर्फ़ रेट वाली लाइनों का (${cov}% में रेट है)।` : ''}`, bn: () => `এক নজরে শুধু বেছে নেওয়া ভিত্তির যোগ — <b>কম্পোনেন্ট পিস, গারমেন্ট লট ও মিটার কখনো একসাথে যোগ হয় না</b> (উপর থেকে বদলান)। বাকির-বয়স ও দেওয়ার-তারিখের বিশ্লেষণ <b>বাকি</b> রিপোর্টে আছে।${CAN.rates ? ` মূল্য শুধু রেট থাকা লাইনের (${cov}%-এ রেট আছে)।` : ''}` })()}</p>`;
  }

  /* ---------- VENDOR ---------- */
  function byVendor() {
    const a = rows(); const m = {};
    a.forEach(r => { (m[r.vendor] = m[r.vendor] || []).push(r); });
    let arr = Object.entries(m).map(([v, ls]) => ({ v, lines: ls.length, ord: sum(ls, x => x.q), rec: sum(ls, x => x.rec), pend: sum(ls, x => x.pend), designs: new Set(ls.map(x => x.design)).size, ot: onTimePct(ls), fill: fillPct(ls), overdue: ls.filter(x => x.pend > 0 && x.lateDays > 0).length }));
    arr.sort((x, y) => y.ord - x.ord); const totOrd = sum(arr, x => x.ord) || 1; let cum = 0;
    // reliability (was its own report): lines that had an expected date and are either fully in, or still overdue
    const rel = {}; { const g = {}; a.filter(r => r.exp).forEach(r => { (g[r.vendor] = g[r.vendor] || []).push(r); }); Object.entries(g).forEach(([v, l]) => { const done = l.filter(r => r.pend <= 0 && r.lr), late = l.filter(odl), ld = done.map(r => Math.max(0, days(r.lr, r.exp))).concat(late.map(r => r.lateDays)); if (done.length + late.length) rel[v] = { judged: done.length + late.length, avg: ld.length ? Math.round(sum(ld, x => x) / ld.length) : 0, worst: Math.max(0, ...ld) }; }); }
    const relTd = v => { const x = rel[v]; return x ? `<td class="n">${x.judged}</td><td class="n">${x.avg}</td><td class="n">${x.worst}</td><td><span class="pill pn">${t('to check')}</span></td>` : `<td class="n"></td><td class="n"></td><td class="n"></td><td style="color:var(--mut)">${t('not enough data')}</td>`; };
    const body = arr.map(v => { cum += v.ord; return `<tr><td class="b">${esc(v.v)}</td><td class="n xp">${v.lines}</td><td class="n xp">${v.designs}</td><td class="n">${NUM(v.ord)}</td><td class="n xp">${Math.round(100 * v.ord / totOrd)}%</td><td class="n xp" style="color:var(--mut)">${Math.round(100 * cum / totOrd)}%</td><td class="n">${NUM(v.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(v.pend)}</td><td class="n xp">${v.fill}%</td><td class="n">${v.ot == null ? '—' : `<span class="pill ${v.ot >= 80 ? 'pg' : v.ot >= 50 ? 'pw' : 'pb'}">${v.ot}%</span>`}</td><td class="n">${v.overdue || ''}</td>${relTd(v.v)}</tr>`; }).join('');
    return `<div class="sh"><h2>${t('Vendor scorecard')}</h2><span>${arr.length} ${t('vendors')} · ${unitWord()} · ${t('share of buying included · tap a heading to sort')}</span></div>
    <div class="scrollx"><table class="tbl" id="vtbl"><thead><tr><th>${t('Vendor')}</th><th class="n xp">${t('Lines')}</th><th class="n xp">${t('Designs')}</th><th class="n">${t('Ordered')}</th><th class="n xp">${t('Share')}</th><th class="n xp">${t('Cum.')}</th><th class="n">${t('Received')}</th><th class="n">${t('Pending')}</th><th class="n xp">${t('Fill')}</th><th class="n">${t('On time')}</th><th class="n">${t('Overdue')}</th><th class="n">${t('Lines judged')}</th><th class="n">${t('Avg days late')}</th><th class="n">${t('Worst, days')}</th><th>${t('Grade')}</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="note">${t('On-time % is based on lines already received that had an expected date. Overdue counts pending lines past their expected date.')}</p><p class="note">${t('Grade stays "to check" until the on-time rule is confirmed. Lines, Designs, Share, Cum. and Fill are on screen and in Excel, not on the print.')}</p>`;
  }

  /* ---------- DESIGN ---------- */
  function byDesign() {
    const a = rows(); const m = {};
    a.forEach(r => { (m[r.design] = m[r.design] || []).push(r); });
    let arr = Object.entries(m).map(([d, ls]) => ({ d, vendors: new Set(ls.map(x => x.vendor)).size, ord: sum(ls, x => x.q), rec: sum(ls, x => x.rec), pend: sum(ls, x => x.pend), colours: new Set(ls.map(x => x.colour)).size, status: ls.some(x => x.wait) ? 'Waiting' : sum(ls, x => x.pend) <= 0 ? 'Complete' : sum(ls, x => x.rec) > 0 ? 'Part' : 'Not received' }));
    arr.sort((x, y) => y.pend - x.pend || y.ord - x.ord);
    // production side (was the report "PO -> production"): has the bought fabric gone into a lot
    const P = ALL.prod, lots = {}; if (P && P.lots) P.lots.filter(x => x.status !== 'Cancelled').forEach(x => { const d = String(x.design || ''); const o = (lots[d] = lots[d] || { jobs: {}, pcs: 0, first: '' }); o.jobs[x.job_no] = 1; o.pcs += +x.lot_pcs || 0; if (x.job_date && (!o.first || x.job_date < o.first)) o.first = x.job_date; });
    arr.forEach(v => { const L2 = lots[String(v.d)], late = m[v.d].some(odl); v.lots = L2 ? Object.keys(L2.jobs).length : 0; v.lpcs = L2 ? L2.pcs : 0; v.first = L2 ? L2.first : ''; v.ps = v.lots ? 2 : v.rec > 0 ? 0 : late ? 1 : 3; });
    const pp = v => !P || !P.lots ? '' : v.ps === 0 ? `<span class="pill pb">${t('received, no lot yet')}</span>` : v.ps === 1 ? `<span class="pill pw">${t('fabric overdue')}</span>` : v.ps === 2 ? `<span class="pill pg">${t('in production')}</span>` : `<span class="pill pn">${t('waiting for fabric')}</span>`;
    const cP = k => arr.filter(v => v.ps === k).length, nAll = arr.length;
    const chips = P && P.lots ? `<div class="controls" style="margin-top:0"><div class="seg" id="desf"><button data-k="all" class="${DESF === 'all' ? 'on' : ''}">${t('All designs')} · ${nAll}</button><button data-k="nolot" class="${DESF === 'nolot' ? 'on' : ''}">${t('No lot yet')} · ${cP(0)}</button></div></div><div class="kpis">${kpiB(t('Designs on PO'), nAll, '')}${kpiB(t('In production'), cP(2), t('designs'))}${kpiB(t('Received, no lot yet'), cP(0), t('designs'), cP(0) ? 'bad' : '')}${kpiB(t('Fabric overdue'), cP(1), t('designs'), cP(1) ? 'warn' : '')}${kpiB(t('Waiting for fabric'), cP(3), t('designs'))}</div>` : `<p class="note">${t('Needs Production access to show this.')}</p>`;
    if (P && P.lots && DESF === 'nolot') arr = arr.filter(v => v.ps === 0);
    const st = s => s === 'Waiting' ? `<span class="pill pw">${t('Waiting for acceptance')}</span>` : s === 'Complete' ? `<span class="pill pg">${t('Complete')}</span>` : s === 'Part' ? `<span class="pill pw">${t('Part received')}</span>` : `<span class="pill pn">${t('Not received')}</span>`;
    const body = arr.map(v => `<tr><td class="b">${esc(v.d)}</td><td class="n">${v.vendors}</td><td class="n">${v.colours}</td><td class="n">${NUM(v.ord)}</td><td class="n">${NUM(v.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(v.pend)}</td><td>${st(v.status)}</td><td class="n b">${v.lots || ''}</td><td class="n">${v.lpcs ? NUM(v.lpcs) : ''}</td><td>${v.first ? fmtD(new Date(v.first)) : ''}</td><td>${pp(v)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Design-wise')}</h2><span>${arr.length} ${t('designs')} · ${unitWord()}</span></div>${chips}
    <div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Design')}</th><th class="n">${t('Vendors')}</th><th class="n">${t('Colours')}</th><th class="n">${t('Ordered')}</th><th class="n">${t('Received')}</th><th class="n">${t('Pending')}</th><th>${t('Status')}</th><th class="n">${t('Lots')}</th><th class="n">${t('Lot pcs')}</th><th>${t('First lot')}</th><th>${t('Production')}</th></tr></thead><tbody>${body || none(11)}</tbody></table></div>
    <p class="note">${t('Most designs come from a single vendor — see Single-source risk. The cross-analysis is richer at fabric level, where the same fabric goes to several vendors.')}</p>`;
  }

  /* ---------- CROSS (Fabric x Vendor heatmap) ---------- */
  function cross() {
    const a = RAW;
    const items = {};
    a.forEach(r => { const k = r.item || '—'; (items[k] = items[k] || { ls: [], vs: new Set() }); items[k].ls.push(r); items[k].vs.add(r.vendor); });
    const shared = Object.entries(items).filter(([k, o]) => o.vs.size > 1).sort((x, y) => y[1].vs.size - x[1].vs.size);
    const vendorSet = [...new Set([].concat(...shared.map(([k, o]) => [...o.vs])))];
    const vfreq = {}; shared.forEach(([k, o]) => o.vs.forEach(v => vfreq[v] = (vfreq[v] || 0) + 1));
    vendorSet.sort((x, y) => vfreq[y] - vfreq[x]);
    const measLabel = { pend: t('Pending qty'), ord: t('Ordered qty'), ot: t('On-time %') }[XMEAS];
    const cellVal = (ls) => { if (!ls.length) return null; if (XMEAS === 'ot') return onTimePct(ls); return sum(ls, x => XMEAS === 'pend' ? x.pend : x.q); };
    let allvals = [];
    shared.forEach(([k, o]) => vendorSet.forEach(v => { const ls = o.ls.filter(r => r.vendor === v); const cv = cellVal(ls); if (cv != null && cv > 0) allvals.push(cv); }));
    const mx = Math.max(1, ...allvals);
    const shade = v => { if (v == null) return ''; if (XMEAS === 'ot') { const c = v >= 80 ? 'var(--h0)' : v >= 60 ? 'var(--h1)' : v >= 40 ? 'var(--h2)' : v >= 20 ? 'var(--h3)' : 'var(--h4)'; return `background:${c}`; } const tt = v / mx; const c = tt <= 0 ? '' : tt < .08 ? 'var(--h0)' : tt < .2 ? 'var(--h1)' : tt < .4 ? 'var(--h2)' : tt < .7 ? 'var(--h3)' : 'var(--h4)'; return c ? `background:${c}` : ''; };
    const head = `<tr><th style="text-align:left">${t('Fabric / item')}</th><th>${t('Unit')}</th>${vendorSet.map(v => `<th>${esc(v.split(' ')[0])}</th>`).join('')}</tr>`;
    const bodyR = shared.map(([k, o]) => {
      const unit = o.ls[0].u;
      const tds = vendorSet.map(v => { const ls = o.ls.filter(r => r.vendor === v); const cv = cellVal(ls); if (cv == null) return `<td class="z">·</td>`; const disp = XMEAS === 'ot' ? (cv == null ? '·' : cv + '%') : NUM(cv); return `<td style="${shade(cv)}">${disp}</td>`; }).join('');
      return `<tr><th title="${esc(k)}">${esc(k)}</th><td style="color:var(--mut)">${unit}</td>${tds}</tr>`;
    }).join('');
    return `<div class="sh"><h2>${t('Fabric × Vendor cross')}</h2><span>${shared.length} ${t('fabrics bought from 2+ vendors')} · ${vendorSet.length} ${t('vendors')}</span></div>
    <div class="lead">${t('This is the real cross-analysis in your data: the same fabric going to several vendors. Darker = higher. Pick the measure to see who carries the load, who is slow, and where a fabric is split across too many vendors.')}</div>
    <div class="controls" style="margin-top:0"><div class="seg" id="xmeas"><button data-m="pend" class="${XMEAS === 'pend' ? 'on' : ''}">${t('Pending')}</button><button data-m="ord" class="${XMEAS === 'ord' ? 'on' : ''}">${t('Ordered')}</button><button data-m="ot" class="${XMEAS === 'ot' ? 'on' : ''}">${t('On-time %')}</button></div><span class="cl">${measLabel}</span></div>
    <div class="scrollx"><table class="hm"><thead>${head}</thead><tbody>${bodyR}</tbody></table></div>
    <div class="legend">${t('Low')} <i style="background:var(--h0)"></i><i style="background:var(--h1)"></i><i style="background:var(--h2)"></i><i style="background:var(--h3)"></i><i style="background:var(--h4)"></i> ${t('High')} <span style="margin-left:8px">· &nbsp;${t('· = this vendor doesn\'t supply that fabric')}</span></div>`;
  }

  /* ---------- SPLIT SOURCING ---------- */
  function split() {
    const chips = `<div class="controls" style="margin-top:0"><div class="seg" id="splv"><button data-k="list" class="${SPLV === 'list' ? 'on' : ''}">${t('List')}</button><button data-k="grid" class="${SPLV === 'grid' ? 'on' : ''}">${t('Grid')}</button></div></div>`;
    return chips + (SPLV === 'grid' ? cross() : splitList());
  }
  function splitList() {
    const items = {};
    RAW.forEach(r => { const k = r.item || '—'; (items[k] = items[k] || { ls: [], vs: new Set() }); items[k].ls.push(r); items[k].vs.add(r.vendor); });
    const shared = Object.entries(items).filter(([k, o]) => o.vs.size > 1).sort((x, y) => y[1].vs.size - x[1].vs.size);
    const cards = shared.map(([k, o]) => {
      const unit = o.ls[0].u;
      let per = [...o.vs].map(v => { const ls = o.ls.filter(r => r.vendor === v); const priced = ls.filter(x => x.priced); return { v, ord: sum(ls, x => x.q), rec: sum(ls, x => x.rec), pend: sum(ls, x => x.pend), ot: onTimePct(ls), rate: priced.length ? sum(priced, x => x.rate * x.q) / sum(priced, x => x.q) : null }; });
      per.sort((x, y) => y.ord - x.ord);
      const rated = per.filter(p => p.rate != null);
      const lowRate = rated.length ? Math.min(...rated.map(p => p.rate)) : null;
      const rws = per.map(p => `<tr class="${p.rate != null && p.rate === lowRate ? 'best' : ''}"><td>${esc(p.v.split(' ').slice(0, 2).join(' '))}</td><td>${NUM(p.ord)}</td><td>${NUM(p.pend)}</td><td>${p.ot == null ? '—' : p.ot + '%'}</td><td>${p.rate == null ? '—' : '₹' + NUM(p.rate)}</td></tr>`).join('');
      return `<div class="card split"><h4>${esc(k)}</h4><div class="sub">${o.vs.size} ${t('vendors')} · ${unit}${rated.length > 1 ? ' · ' + t('green = lowest rate') : ''}</div>
        <table class="mini"><thead><tr><th>${t('Vendor')}</th><th>${t('Ord')}</th><th>${t('Pend')}</th><th>${t('On-time')}</th><th>${t('Rate')}</th></tr></thead><tbody>${rws}</tbody></table></div>`;
    }).join('');
    return `<div class="sh"><h2>${t('Split sourcing')}</h2><span>${t('Same fabric, compared across its vendors')}</span></div><div class="splits">${cards}</div>
    <p class="note">${sent({ en: () => `Rates show only where entered (${RAW.filter(x => x.priced).length} of ${RAW.length} lines priced), so some cells read “—”. As rate entry catches up, the lowest-rate pick becomes reliable and feeds the Best-source plan.`, hi: () => `रेट वहीं दिखते हैं जहाँ भरे गए (${RAW.length} में से ${RAW.filter(x => x.priced).length} लाइनों में रेट), इसलिए कुछ ख़ाने “—” दिखते हैं। जैसे-जैसे रेट भरते जाएँगे, सबसे कम रेट वाला चुनाव पक्का होगा और सबसे-सस्ता-सप्लायर योजना में जुड़ेगा।`, bn: () => `রেট শুধু সেখানেই দেখায় যেখানে তোলা হয়েছে (${RAW.length}-এর মধ্যে ${RAW.filter(x => x.priced).length} লাইনে রেট), তাই কিছু ঘর “—” দেখায়। রেট তোলা যত এগোবে, সবচেয়ে কম রেটের বাছাই তত পাকা হবে এবং সবচেয়ে-সস্তা-সাপ্লায়ার পরিকল্পনায় যোগ হবে।` })()}</p>`;
  }

  /* ---------- SINGLE-SOURCE RISK ---------- */
  function risk() {
    const fab = {}, des = {};
    RAW.forEach(r => { (fab[r.item || '—'] = fab[r.item || '—'] || new Set()).add(r.vendor); (des[r.design] = des[r.design] || new Set()).add(r.vendor); });
    const fabOne = Object.entries(fab).filter(([k, v]) => v.size === 1);
    const desOne = Object.entries(des).filter(([k, v]) => v.size === 1);
    const vendorOfFab = {}; RAW.forEach(r => { if (fab[r.item || '—'].size === 1) vendorOfFab[r.item || '—'] = r.vendor; });
    const vc = {}; Object.values(vendorOfFab).forEach(v => vc[v] = (vc[v] || 0) + 1);
    const topV = Object.entries(vc).sort((a, b) => b[1] - a[1]).slice(0, 6);
    return `<div class="sh"><h2>${t('Single-source risk')}</h2><span>${t('Where only one vendor can supply')}</span></div>
    <div class="kpis">
      <div class="kpi"><div class="k">${t('Single-source fabrics')}</div><div class="v" style="color:var(--accent)">${fabOne.length}<small> / ${Object.keys(fab).length}</small></div><div class="s">${t('no backup vendor')}</div></div>
      <div class="kpi"><div class="k">${t('Single-source designs')}</div><div class="v">${desOne.length}<small> / ${Object.keys(des).length}</small></div><div class="s">${t('tied to one vendor')}</div></div>
      <div class="kpi"><div class="k">${t('Multi-vendor fabrics')}</div><div class="v">${Object.keys(fab).length - fabOne.length}</div><div class="s">${t('safely sourced')}</div></div>
    </div>
    <div class="sh"><h2 style="font-size:16px">${t('Vendors you depend on most')}</h2><span>${t('by number of fabrics only they supply')}</span></div>
    <div class="scrollx"><table class="tbl"><thead><tr><th>${t('Vendor')}</th><th class="n">${t('Fabrics only from them')}</th></tr></thead><tbody>${topV.map(([v, c]) => `<tr><td class="b">${esc(v)}</td><td class="n">${c}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">${t('A fabric with one vendor stops if that vendor fails. These are the first places to add a backup supplier or hold buffer stock.')}</p>`;
  }

  /* ---------- DUE (pending / owed to us) ---------- */
  // The PRINTED Due list (Ankit 24 Dec 2026): on paper the screen's boxed cards ran to 24 pages. Print shows this block instead —
  // one table per vendor, the design and PO once, the colour once, every item on its own line with its unit, ordered, received and due.
  // Pieces and metres are both listed and never added together. Lot due = garments still to come (pieces lines only).
  // FORMAT A — the standard Ruh report format (Ankit 27 Dec 2026): one block per vendor, design and colour written once,
  // item rows under it, a total per block, number boxes on top. scr = the same thing on screen (blocks open and close).
  function duePrint(scr, ttl) {
    const all = RAW.filter(fmatch), pd = all.filter(r => r.pend > 0); if (!pd.length) return '';
    const UW = { PCS: 'Pcs', MTR: 'Mtr' }, uw = u => UW[u] ? t(UW[u]) : t('no unit');
    const byU = (ls, f) => { const m = {}; ls.forEach(r => { m[r.u] = (m[r.u] || 0) + f(r); }); return m; };
    const uq = (m, one) => { const k = Object.keys(m).filter(u => m[u]).sort((a, b) => (a === 'PCS' ? -1 : b === 'PCS' ? 1 : a.localeCompare(b))); return !k.length ? '0' : (one && k.length === 1) ? NUM(m[k[0]]) : k.map(u => `${NUM(m[u])} ${esc(uw(u))}`).join(' · '); };
    const lotKey = r => r.design + '|' + (r.colour || '—') + '|' + r.po_no;
    const lotAll = {}; all.forEach(r => { if (r.u === 'PCS') (lotAll[lotKey(r)] = lotAll[lotKey(r)] || []).push(r); });
    const lotDue = k => { const ls = lotAll[k]; if (!ls) return null; const cl = lotOf(ls); const rec = cl ? Math.max(0, Math.min(cl, Math.round(Math.min(...ls.map(x => x.q ? x.rec * cl / x.q : 0))))) : 0; return { lot: cl, due: Math.max(0, cl - rec) }; };
    const pill = m => m == null ? `<span class="dp-p x">${t('No date')}</span>` : m > 0 ? `<span class="dp-p l">${NUM(m)} ${t('days late')}</span>` : `<span class="dp-p ${m > -14 ? 's' : 'x'}">${NUM(-m)} ${t('days left')}</span>`;
    const mx = ls => { const d = ls.map(x => x.lateDays).filter(x => x != null); return d.length ? Math.max(...d) : null; };
    const head = `<thead><tr><th style="width:11%">${t(scr && GRPBY === 'design' ? (CAN.vendors ? 'Vendor / PO' : 'PO') : 'Design / PO')}</th><th style="width:12%">${t('Colour')}</th><th>${t('Item')}</th><th class="x-u" style="width:${scr ? 9 : 5}%">${t('UOM')}</th><th class="n x-o" style="width:8%">${t('Ordered')}</th><th class="n" style="width:8%">${t('Received')}</th><th class="n" style="width:8%">${t('Due')}</th><th class="n x-l" style="width:8%">${t('Lot due')}</th><th class="x-e" style="width:9%">${t('Expected')}</th><th style="width:${scr ? 14 : 11}%">${t('Status')}</th></tr></thead>`;
    const byDes = !!scr && GRPBY === 'design', gk = r => byDes ? String(r.design) : r.vendor;
    const byV = {}; pd.forEach(r => { (byV[gk(r)] = byV[gk(r)] || []).push(r); });
    const blocks = Object.keys(byV).map(v => {
      const vls = byV[v], byD = {}; vls.forEach(r => { const k = (byDes ? r.vendor : r.design) + '|' + r.po_no; (byD[k] = byD[k] || []).push(r); });
      const ds = Object.values(byD).map(ls => ({ ls, m: mx(ls) })).sort((a, b) => (b.m == null ? -1e9 : b.m) - (a.m == null ? -1e9 : a.m) || ('' + (byDes ? a.ls[0].vendor : a.ls[0].design)).localeCompare('' + (byDes ? b.ls[0].vendor : b.ls[0].design), undefined, { numeric: true }));
      let vLot = 0, vHasLot = false;
      const body = ds.map(({ ls, m }) => {
        const byC = {}; ls.forEach(r => { (byC[r.colour || '—'] = byC[r.colour || '—'] || []).push(r); });
        const cols = Object.keys(byC).sort(), n = ls.length;
        let dLot = 0, hasLot = false; cols.forEach(c => { const li = lotDue(lotKey(byC[c][0])); if (li) { hasLot = true; dLot += li.due; } });
        if (hasLot) { vHasLot = true; vLot += dLot; }
        const exps = [...new Set(ls.filter(x => x.exp).map(x => fmtD(x.exp)))], exp = exps.length === 1 ? exps[0] : exps.length > 1 ? t('multiple') : '—';
        let first = true;
        // on screen a colour whose items all carry the same unit and numbers is ONE line ("3 items · 240 each"); a tap shows the item names
        const fold = c0 => { const a = byC[c0], z = a[0]; return !!scr && a.length > 1 && a.every(x => x.u === z.u && x.q === z.q && x.rec === z.rec && x.pend === z.pend); };
        const n2 = cols.reduce((a, c0) => a + (fold(c0) ? 1 : byC[c0].length), 0);
        return cols.map(c => { const srt = byC[c].slice().sort((x, y) => ('' + x.item).localeCompare('' + y.item)), cls = fold(c) ? [Object.assign({}, srt[0], { _fold: srt })] : srt, li = lotDue(lotKey(srt[0]));
          return cls.map((r, k) => { const o = `<tr class="${first ? 'f' : k === 0 ? 'c' : ''}">${first ? `<td class="d" rowspan="${n2}"${byDes ? ' style="font-size:12px;font-weight:600;color:var(--ink,#14211E)"' : ''}>${esc(byDes ? (CAN.vendors ? r.vendor : '') : r.design)}<small>${esc(r.po_no)}</small></td>` : ''}${k === 0 ? `<td class="dp-c" rowspan="${cls.length}">${esc(c)}${li ? `<small>${t('lot')} ${NUM(li.lot)} ${t('pcs')}</small>` : ''}</td>` : ''}<td class="it">${r._fold ? `<details class="its"><summary>${r._fold.length} ${t('items')} · ${NUM(r.q)} ${t('each')}</summary>${r._fold.map(x => esc(x.item || '—')).join('<br>')}</details>` : esc(r.item || '—')}${r.u === 'PCS' || r.u === 'MTR' ? '' : ` <span class="dp-p l nu">${t('no unit')}</span>`}</td><td class="x-u">${r.u === 'PCS' || r.u === 'MTR' ? esc(uw(r.u)) : `<span class="dp-p l">${t('no unit')}</span>`}</td><td class="n x-o">${NUM(r.q)}</td><td class="n">${NUM(r.rec)}</td><td class="n du">${NUM(r.pend)}</td>${first ? `<td class="n lt x-l" rowspan="${n2}">${hasLot ? NUM(dLot) : '—'}</td><td class="x-e" rowspan="${n2}">${esc(exp)}</td><td rowspan="${n2}">${pill(m)}${ls.some(x => x.wait) ? ` <span class="dp-p s">${t('Waiting for acceptance')}</span>` : ''}</td>` : ''}</tr>`; first = false; return o; }).join(''); }).join('');
      }).join('');
      const nOver = ds.filter(x => x.m > 0).length, old = Math.max(0, ...ds.map(x => x.m || 0));
      const nvd = new Set(vls.map(r => r.vendor)).size, sub = [byDes ? (CAN.vendors ? `${NUM(nvd)} ${t(nvd === 1 ? 'vendor' : 'vendors')}` : '') : `${NUM(ds.length)} ${t('designs')}`, nOver ? `${NUM(nOver)} ${t('overdue')}` : '', old ? `${t('oldest')} ${NUM(old)} ${t('days late')}` : ''].filter(Boolean).join(' · ');
      const tot = `<tr class="tt"><td colspan="4">${esc(v)} ${t('total')}</td><td class="n">${uq(byU(vls, r => r.q), true)}</td><td class="n">${uq(byU(vls, r => r.rec), true)}</td><td class="n">${uq(byU(vls, r => r.pend), true)}</td><td class="n">${vHasLot ? NUM(vLot) : '—'}</td><td colspan="2"></td></tr>`;
      return { nOver, old, pend: sum(vls, r => r.pend), name: v, html: scr ? `<details class="dpa"${OPENV ? ' open' : ''}><summary class="dp-v"><b>${byDes ? '#' : ''}${esc(v)}</b><span>${sub}</span><em>${uq(byU(vls, r => r.pend))} ${t('pending')}</em></summary>${byDes ? '' : `<div class="noprint" style="padding:8px 10px 0;text-align:right"><button class="btn dpaWa" data-v="${esc(v)}">${t('Send on WhatsApp')}</button></div>`}<div class="scrollx"><table class="dp-t">${head}<tbody>${body}${tot}</tbody></table></div></details>`
        : `<div class="dp-v"><b>${esc(v)}</b><span>${sub}</span><em>${uq(byU(vls, r => r.pend))} ${t('pending')}</em></div><table class="dp-t">${head}<tbody>${body}${tot}</tbody></table>` };
    }).sort(scr && SORTK === 'vendor' ? (a, b) => a.name.localeCompare(b.name) : scr && SORTK === 'ord' ? (a, b) => b.pend - a.pend : (a, b) => b.nOver - a.nOver || b.old - a.old || b.pend - a.pend);
    const od = pd.filter(r => r.lateDays > 0), pm = byU(pd, r => r.pend), oldest = Math.max(0, ...od.map(r => r.lateDays));
    const flt = [FILTV, (FROM || TO) ? `${FROM ? fmtDate(FROM) : '…'} – ${TO ? fmtDate(TO) : '…'}` : '', FILTQ].filter(Boolean).map(esc).join(' · ');
    const kp = `<div class="dp-kp"><div><b>${NUM(pm.PCS || 0)}</b>${t('pieces pending')}</div><div><b>${NUM(pm.MTR || 0)}</b>${t('metres pending')}</div><div class="r"><b>${NUM(od.length)} ${t('lines')}</b>${t('overdue')} · ${t('oldest')} ${NUM(oldest)} ${t('days')}</div><div>${CAN.vendors ? `<b>${NUM(new Set(pd.map(r => r.vendor)).size)} · ${NUM(new Set(pd.map(r => r.design)).size)}</b>${t('vendors · designs')}` : `<b>${NUM(new Set(pd.map(r => r.design)).size)}</b>${t('designs')}`}</div></div>`;   // four boxes on screen
    if (scr) return `<div class="duea">${kp}<div class="controls" style="margin:10px 0 0">${CAN.vendors ? `<div class="seg" id="dpaGrp"><button data-g="vendor" class="${byDes ? '' : 'on'}">${t('By vendor')}</button><button data-g="design" class="${byDes ? 'on' : ''}">${t('By design')}</button></div>` : ''}<button class="btn" id="dpaAll">${t(OPENV ? 'Close all' : 'Open all')}</button><span class="cl">${NUM(blocks.length)} ${t(byDes ? 'designs' : 'vendors')} · ${t('tap a line to open')}</span></div>${blocks.map(b => b.html).join('')}<div class="dp-ft">${t('Every item shows its own ordered, received and due. Lot due = garments still to come.')}</div></div>`;
    return `<div class="dueprint"><div class="dp-top"><img src="./ruh-logo.png" alt="Ruh"><b>${t(ttl || 'Purchase — Due list')}${flt ? ` · ${flt}` : ''}</b><small>${t('Printed')} ${fmtDate(new Date().toISOString())}, ${fmtTime()}</small></div>
      <div class="dp-kp"><div><b>${NUM(pm.PCS || 0)}</b>${t('pieces pending')}</div><div><b>${NUM(pm.MTR || 0)}</b>${t('metres pending')}</div><div class="r"><b>${uq(byU(od, r => r.pend))}</b>${t('overdue now')}</div><div>${CAN.vendors ? `<b>${NUM(blocks.length)} · ${NUM(new Set(pd.map(r => r.design)).size)}</b>${t('vendors · designs')}` : `<b>${NUM(new Set(pd.map(r => r.design)).size)}</b>${t('designs')}`}</div><div class="r"><b>${NUM(oldest)} ${t('days')}</b>${t('oldest overdue')}</div></div>
      ${blocks.map(b => b.html).join('')}<div class="dp-ft">${t('Every item shows its own ordered, received and due. Lot due = garments still to come.')}</div></div>`;
  }
  function due() {
    const miss = rows().filter(r => r.pend > 0 && r.rec === 0 && r.lateDays > 15).length;
    const chips = `<div class="controls" style="margin-top:0"><div class="seg" id="duetab"><button data-k="list" class="${DUETAB === 'list' ? 'on' : ''}">${t('Due list')}</button><button data-k="week" class="${DUETAB === 'week' ? 'on' : ''}">${t('By week')}</button><button data-k="miss" class="${DUETAB === 'miss' ? 'on' : ''}">${t('15+ days, nothing received')} · ${miss}</button></div></div>`;
    return chips + (DUETAB === 'week' ? arrive() : DUETAB === 'miss' ? missingRep() : dueList()) + `<p class="note">${t('Late = past the expected date on the PO.')}</p>`;
  }
  function dueList() {
    const CU = UNIT === 'MTR' ? 'MTR' : 'PCS';
    const a = RAW.filter(fmatch).filter(r => r.u === CU);
    const toggle = `<div class="controls" style="margin-top:0"><div class="seg" id="duemode"><button data-u="consol" class="${DUEMODE === 'consol' ? 'on' : ''}">${t('Consolidated')}</button><button data-u="detail" class="${DUEMODE === 'detail' ? 'on' : ''}">${t('Detailed')}</button></div><span class="cl">${CU === 'MTR' ? t('metres') : t('component pcs')} · ${t('pending only · lot totals in garments')}</span></div>`;
    const pend = a.filter(x => x.pend > 0);
    if (DUEMODE === 'detail') {
      const od = pend.filter(x => x.lateDays > 0);
      const soon = pend.filter(x => x.lateDays != null && x.lateDays <= 0 && x.lateDays > -14);
      const nd = pend.filter(x => x.lateDays == null || x.lateDays <= -14);
      // ONE design-card format for all three sections (overdue, due-14, not-yet-due); grouped by vendor, then pending.
      // ONE design-card builder, reused by the status view and the vendor view.
      const cardFor = (d, ls, mode) => {
        const vns = [...new Set(ls.map(x => x.vendor))]; const vlab = vns.length === 1 ? vns[0] : vns[0].split(' ')[0] + ' +' + (vns.length - 1);
        const pos = [...new Set(ls.map(x => x.po_no))]; const polab = pos.length === 1 ? pos[0] : pos[0] + ' +' + (pos.length - 1);
        const expset = [...new Set(ls.filter(x => x.exp).map(x => fmtD(x.exp)))]; const explab = expset.length === 1 ? expset[0] : expset.length > 1 ? t('multiple') : '—';
        const byC = {}; ls.forEach(r => { (byC[r.colour || '—'] = byC[r.colour || '—'] || []).push(r); });
        const colLot = c => { const l = Math.max(0, ...byC[c].map(x => +x.lot || 0)); return l > 0 ? l : Math.max(0, ...byC[c].map(x => +x.q || 0)); };
        const lotTot = Object.keys(byC).reduce((s, c) => s + colLot(c), 0);
        const dls = ls.map(x => x.lateDays).filter(x => x != null); const mxl = dls.length ? Math.max(...dls) : null;  // closest-to-now lateDays
        const itTiming = r => mode === 'over'
          ? `<span class="pill ${r.lateDays > 30 ? 'pb' : r.lateDays > 15 ? 'pw' : 'pn'}">${r.lateDays}${t('d late')}</span>`
          : (r.exp == null || r.lateDays == null ? t('no date') : `${(-r.lateDays)}${t('d left')}`);
        const inner = Object.keys(byC).sort().map(c => {
          const cls = byC[c];
          const cl = colLot(c); const recG = cl ? Math.max(0, Math.min(cl, Math.round(Math.min(...cls.map(x => x.q ? x.rec * cl / x.q : 0))))) : 0;
          const chead = `<tr class="cg"><td class="cgname" colspan="7">${esc(c)}<span class="clot"> · ${t('lot')} ${cl ? NUM(cl) + ' ' + t('pcs') : '—'} · ${recG} ${t('of')} ${cl || 0} ${t('received')} · ${cls.length} ${t('items')}</span></td></tr>`;
          const irows = cls.slice().sort((x, y) => ('' + x.item).localeCompare('' + y.item)).map(r => `<tr><td class="it">${esc((r.item || '—').slice(0, 32))}</td><td class="n">${NUM(r.q)}</td><td>${esc(r.u)}</td><td class="n">${NUM(r.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(r.pend)}</td><td>${fmtD(r.exp)}</td><td class="n">${itTiming(r)}</td></tr>`).join('');
          return chead + irows;
        }).join('');
        const lotLabel = mode === 'over' ? t('Overdue lot') : t('Due lot');
        const badge = mode === 'over'
          ? `<span class="pill pb">${t('max')} ${mxl}${t('d late')}</span>`
          : (mxl != null ? `<span class="pill ${mode === 'soon' ? 'pw' : 'pn'}">${Math.max(0, -mxl)}${t('d left')}</span>` : `<span class="pill pn">${t('no date')}</span>`);
        return `<details class="dcard" open><summary><span class="dven">${esc(vlab)}</span><span class="dnum">#${esc(d)}</span><span class="dmeta">${t('PO')} ${esc(polab)} · ${t('Exp')} ${esc(explab)} · ${Object.keys(byC).length} ${Object.keys(byC).length > 1 ? t('colours') : t('colour')}</span><span class="dnums"><b class="pk">${lotLabel}</b> ${NUM(lotTot)} ${t('pcs')}</span>${badge}</summary><div class="scrollx"><table class="mini2"><thead><tr><th>${t('Item')}</th><th class="n">${t('Order qty')}</th><th>${t('UOM')}</th><th class="n">${t('Received')}</th><th class="n">${t('Due')}</th><th>${t('Expected')}</th><th class="n">${mode === 'over' ? t('Late') : t('Timing')}</th></tr></thead><tbody>${inner}</tbody></table></div></details>`;
      };
      // a design's own overall status, from its closest-to-now line
      const designMode = ls => { const dl = ls.map(x => x.lateDays).filter(x => x != null); const m = dl.length ? Math.max(...dl) : null; return m == null ? 'nd' : (m > 0 ? 'over' : (m > -14 ? 'soon' : 'nd')); };
      // status view: group a status list by design, grouped by vendor then pending
      const designCards = (list, mode) => {
        const byD = {}; list.forEach(r => { (byD[r.design] = byD[r.design] || []).push(r); });
        return Object.entries(byD).sort((a, b) => ('' + a[1][0].vendor).localeCompare('' + b[1][0].vendor) || (sum(b[1], x => x.pend) - sum(a[1], x => x.pend))).map(([d, ls]) => cardFor(d, ls, mode)).join('');
      };
      // vendor view: every pending design under its vendor, overdue-first, each with its own status
      const vendorView = () => {
        const vt2 = vendorLotTotals(pend);
        const byV = {}; pend.forEach(r => { (byV[r.vendor] = byV[r.vendor] || []).push(r); });
        const rank = { over: 0, soon: 1, nd: 2 };
        const blocks = Object.keys(byV).map(v => {
          const byD = {}; byV[v].forEach(r => { (byD[r.design] = byD[r.design] || []).push(r); });
          const designs = Object.entries(byD).map(([d, ls]) => { const dl = ls.map(x => x.lateDays).filter(x => x != null); return { d, ls, mode: designMode(ls), mxl: dl.length ? Math.max(...dl) : null }; });
          designs.sort((a, b) => rank[a.mode] - rank[b.mode] || (b.mxl == null ? -1e9 : b.mxl) - (a.mxl == null ? -1e9 : a.mxl));
          const nOver = designs.filter(x => x.mode === 'over').length, nSoon = designs.filter(x => x.mode === 'soon').length, nNd = designs.filter(x => x.mode === 'nd').length;
          const tags = [nOver ? `<span class="pill pb">${nOver} ${t('overdue')}</span>` : '', nSoon ? `<span class="pill pw">${nSoon} ${t('due soon')}</span>` : '', nNd ? `<span class="pill pn">${nNd} ${t('not due')}</span>` : ''].filter(Boolean).join(' ');
          const head = `<div class="sh" style="margin-top:18px;border-top:2px solid var(--line);padding-top:14px"><h2 style="font-size:17px;color:var(--accent)">${esc(v)}</h2><span>${designs.length} ${t('designs')} · ${tags}</span><span style="margin-left:auto;font-weight:700;color:var(--ink)">${NUM(vt2[v] || 0)} ${t('pcs')} ${t('pending')}</span></div>`;
          return { v, pend: vt2[v] || 0, nOver, html: head + `<div class="dwrap">${designs.map(x => cardFor(x.d, x.ls, x.mode)).join('')}</div>` };
        });
        blocks.sort((a, b) => b.nOver - a.nOver || b.pend - a.pend);
        return blocks.map(b => b.html).join('');
      };
      const nD = l => new Set(l.map(r => r.design)).size;
      const chaseV = {}; od.forEach(r => { const v = (chaseV[r.vendor] = chaseV[r.vendor] || { lots: new Set(), late: 0, oldest: null }); v.lots.add(r.design + '|' + (r.colour || '—') + '|' + r.po_no); if (r.lateDays > v.late) v.late = r.lateDays; if (r.exp && (!v.oldest || r.exp < v.oldest)) v.oldest = r.exp; });
      const vtotOd = vendorLotTotals(od);
      const chaseRows = Object.keys(chaseV).sort((a, b) => (vtotOd[b] || 0) - (vtotOd[a] || 0)).map(v => `<tr><td class="b">${esc(v)}</td><td class="n">${chaseV[v].lots.size}</td><td class="n b" style="color:var(--accent)">${NUM(vtotOd[v] || 0)}</td><td class="n"><span class="pill pb">${chaseV[v].late}${t('d')}</span></td><td>${fmtD(chaseV[v].oldest)}</td></tr>`).join('');
      const chaseSection = od.length ? `<div class="sh"><h2 style="font-size:16px">${t('Chase list — overdue by vendor')}</h2><span>${t('who to call first · lot pcs')}</span></div><div class="scrollx"><table class="tbl"><thead><tr><th>${t('Vendor')}</th><th class="n">${t('Lots overdue')}</th><th class="n">${t('Lot pcs')}</th><th class="n">${t('Max late')}</th><th>${t('Oldest expected')}</th></tr></thead><tbody>${chaseRows}</tbody></table></div>` : '';
      const odSection = `<div class="sh"><h2 style="font-size:16px;color:var(--bad)">${t('Overdue')} (${od.length}) — ${t('by design')}</h2><span>${nD(od)} ${t('designs')}</span></div><div class="dwrap">${designCards(od, 'over') || `<p class="note">${t('None overdue.')}</p>`}</div>`;
      const soonSection = `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px;color:var(--warn)">${t('Due next 14 days')} (${soon.length}) — ${t('by design')}</h2><span>${nD(soon)} ${t('designs')}</span></div><div class="dwrap">${designCards(soon, 'soon') || `<p class="note">${t('None')}</p>`}</div>`;
      const ndSection = `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${t('Not due yet / no date')} (${nd.length}) — ${t('by design')}</h2><span>${nD(nd)} ${t('designs')}</span></div><div class="dwrap">${designCards(nd, 'nd') || `<p class="note">${t('None')}</p>`}</div>`;
      const vt = vendorLotTotals(pend); const vk = Object.keys(vt).sort((a, b) => vt[b] - vt[a]); const gtot = vk.reduce((s, k) => s + vt[k], 0);
      const venLotSection = `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${t('Total pending lot — by vendor')}</h2><span>${t('lot pieces · updates with the filter')}</span></div><div class="scrollx"><table class="tbl"><thead><tr><th>${t('Vendor')}</th><th class="n">${t('Pending lot (pcs)')}</th></tr></thead><tbody>${vk.map(k => `<tr><td class="b">${esc(k)}</td><td class="n">${NUM(vt[k])}</td></tr>`).join('')}<tr style="background:var(--ivory,#F6F2E8)"><td class="b">${t('Grand total')}</td><td class="n b" style="color:var(--accent)">${NUM(gtot)} ${t('pcs')}</td></tr></tbody></table></div>`;
      const vtoggle = `<div class="controls" style="margin-top:6px"><div class="seg" id="dueview"><button data-v="status" class="${DUEVIEW === 'status' ? 'on' : ''}">${t('By status')}</button><button data-v="vendor" class="${DUEVIEW === 'vendor' ? 'on' : ''}">${t('By vendor')}</button></div><span class="cl">${t('by delivery status, or all designs under each vendor')}</span></div>`;
      const body = DUEVIEW === 'vendor' ? vendorView() : `${chaseSection}${odSection}${soonSection}${ndSection}${venLotSection}`;
      return `<div class="sh"><h2>${t('Due — detailed')}</h2><span>${t('every pending line')}</span></div>${toggle}${vtoggle}${body}${duePrint()}`;
    }
    const totPend = sum(pend, x => x.pend), od = pend.filter(x => x.lateDays > 0);
    const buckets = [[t('Not due yet'), x => x.lateDays == null || x.lateDays <= 0, 'var(--good)'], [t('1–15 days late'), x => x.lateDays > 0 && x.lateDays <= 15, 'var(--warn)'], [t('16–30 days late'), x => x.lateDays > 15 && x.lateDays <= 30, 'var(--accent2)'], [t('Over 30 days'), x => x.lateDays > 30, 'var(--bad)']];
    const bmax = Math.max(1, ...buckets.map(b => sum(pend.filter(b[1]), x => x.pend)));
    const age = buckets.map(b => `<div class="bar2"><span class="lab">${b[0]}</span><span class="track"><span class="fill" style="width:${100 * sum(pend.filter(b[1]), x => x.pend) / bmax}%;background:${b[2]}"></span></span><span class="num">${NUM(sum(pend.filter(b[1]), x => x.pend))}</span></div>`).join('');
    const mv = {}; pend.forEach(r => { mv[r.vendor] = (mv[r.vendor] || 0) + r.pend; });
    const vrows = Object.entries(mv).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([v, q]) => `<tr><td>${esc(v.split(' ').slice(0, 2).join(' '))}</td><td class="n b" style="color:var(--accent)">${NUM(q)}</td></tr>`).join('');
    const md = {}; pend.forEach(r => { md[r.design] = (md[r.design] || 0) + r.pend; });
    const drows = Object.entries(md).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([d, q]) => `<tr><td>${esc(d)}</td><td class="n b" style="color:var(--accent)">${NUM(q)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Due — consolidated')}</h2><span>${t("what's still owed to us")}</span></div>${toggle}
    <div class="kpis">
      <div class="kpi"><div class="k">${t('Total pending')}</div><div class="v" style="color:var(--accent)">${NUM(totPend)}</div><div class="s">${pend.length} ${t('lines')}</div></div>
      <div class="kpi"><div class="k">${t('Overdue lines')}</div><div class="v">${od.length}</div><div class="s">${NUM(sum(od, x => x.pend))} ${UNIT === 'MTR' ? t('mtr') : t('pcs')}</div></div>
      <div class="kpi"><div class="k">${t('Over 30 days late')}</div><div class="v" style="color:var(--bad)">${pend.filter(x => x.lateDays > 30).length}</div><div class="s">${t('lines')}</div></div>
    </div>
    <div class="grid3"><div class="card"><h3>${t('Pending by age')}</h3>${age}</div>
      <div class="card"><h3>${t('Top vendors — pending')}</h3><table class="mini"><thead><tr><th>${t('Vendor')}</th><th>${t('Pending')}</th></tr></thead><tbody>${vrows}</tbody></table></div>
      <div class="card"><h3>${t('Top designs — pending')}</h3><table class="mini"><thead><tr><th>${t('Design')}</th><th>${t('Pending')}</th></tr></thead><tbody>${drows}</tbody></table></div></div>`;
  }

  /* ---------- DELIVERED (received) ---------- */
  function delivered() {
    const a = rows();
    const toggle = `<div class="controls" style="margin-top:0"><div class="seg" id="delmode"><button data-u="consol" class="${DELMODE === 'consol' ? 'on' : ''}">${t('Consolidated')}</button><button data-u="detail" class="${DELMODE === 'detail' ? 'on' : ''}">${t('Detailed')}</button></div><span class="cl">${unitWord()} · ${t('received')}</span></div>`;
    const rec = a.filter(x => x.rec > 0);
    if (DELMODE === 'detail') {
      const body = sortRows(rec).map(r => { const fill = r.q ? Math.round(100 * Math.min(r.rec, r.q) / r.q) : 0; return `<tr><td class="b">${esc(r.po_no)}</td><td>${esc(r.vendor.split(' ')[0])}</td><td>${esc(r.design)}</td><td>${esc(r.colour || '')}</td><td>${esc((r.item || '').slice(0, 18))}</td><td class="n">${NUM(r.q)}</td><td class="n b" style="color:var(--good)">${NUM(r.rec)}</td><td class="n">${fill}%</td><td>${fmtD(r.lr)}</td><td class="n">${r.onTime === 1 ? `<span style="color:var(--good)">${t('on time')}</span>` : r.onTime === 0 ? `<span style="color:var(--bad)">${t('late')}</span>` : '—'}</td></tr>`; }).join('');
      return `<div class="sh"><h2>${t('Delivered — detailed')}</h2><span>${rec.length} ${t('lines with goods in')}</span></div>${toggle}<div class="scrollx"><table class="tbl" style="font-size:12.5px"><thead><tr><th>${t('PO')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th><th class="n">${t('Ordered')}</th><th class="n">${t('Received')}</th><th class="n">${t('Fill')}</th><th>${t('Last in')}</th><th class="n">${t('On time')}</th></tr></thead><tbody>${body}</tbody></table></div>`;
    }
    const totRec = sum(a, x => x.rec), fl = fillPct(a), ot = onTimePct(a);
    const mm = {}; rec.forEach(r => { const k = r.lr ? (r.lr.getFullYear() + '-' + String(r.lr.getMonth() + 1).padStart(2, '0')) : '—'; mm[k] = (mm[k] || 0) + r.rec; });
    const keys = Object.keys(mm).filter(k => k !== '—').sort(); const mx = Math.max(1, ...keys.map(k => mm[k]));
    const mbars = keys.map(k => `<div class="bar2"><span class="lab">${k}</span><span class="track"><span class="fill" style="width:${100 * mm[k] / mx}%;background:var(--good)"></span></span><span class="num">${NUM(mm[k])}</span></div>`).join('');
    const mv = {}; rec.forEach(r => { (mv[r.vendor] = mv[r.vendor] || { rec: 0, ord: 0, ls: [] }); mv[r.vendor].rec += r.rec; mv[r.vendor].ord += r.q; mv[r.vendor].ls.push(r); });
    const vrows = Object.entries(mv).sort((a, b) => b[1].rec - a[1].rec).map(([v, o]) => `<tr><td>${esc(v.split(' ').slice(0, 2).join(' '))}</td><td class="n">${NUM(o.rec)}</td><td class="n">${o.ord ? Math.round(100 * Math.min(o.rec, o.ord) / o.ord) : 0}%</td><td class="n">${onTimePct(o.ls) == null ? '—' : onTimePct(o.ls) + '%'}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Delivered — consolidated')}</h2><span>${t('what has come in')}</span></div>${toggle}
    <div class="kpis">
      <div class="kpi"><div class="k">${t('Received')}</div><div class="v" style="color:var(--good)">${NUM(totRec)}</div><div class="s">${rec.length} ${t('lines in')}</div></div>
      <div class="kpi"><div class="k">${t('Fill rate')}</div><div class="v">${fl}%</div><div class="s">${t('received ÷ ordered')}</div></div>
      <div class="kpi"><div class="k">${t('On time')}</div><div class="v">${ot == null ? '—' : ot + '%'}</div><div class="s">${t('of received lines')}</div></div>
    </div>
    <div class="grid3"><div class="card"><h3>${t('Received per month')}</h3>${mbars || `<p class="note">${t('No dated receipts.')}</p>`}</div>
      <div class="card" style="grid-column:span 2"><h3>${t('Received by vendor')}</h3><div class="scrollx"><table class="mini"><thead><tr><th>${t('Vendor')}</th><th>${t('Received')}</th><th>${t('Fill')}</th><th>${t('On time')}</th></tr></thead><tbody>${vrows}</tbody></table></div></div></div>`;
  }

  /* ---------- RECEIPTS / CHALLAN ---------- */
  // Tab 3 "Received" as ONE table (Ankit 26 Dec 2026): every receipt, every unit together, with the line's fill and timing beside it.
  // It follows the search / vendor / date filters (the old Receipt register did not) and never hides a unit.
  function received() {
    const uOf = r => { const u = String(r.uom || '').toUpperCase(); return u.startsWith('M') ? 'MTR' : u.startsWith('P') ? 'PCS' : '—'; };
    let a = recRows().map(r => { const l = recLine(r), d = D(r.date); return { r, l, d, u: uOf(r), q: +r.qty || 0, iss: r.issue_type || r.flag || '', fill: l && l.q ? Math.round(100 * Math.min(l.rec, l.q) / l.q) : null, ot: l && l.exp && d ? (d <= l.exp ? 1 : 0) : null }; });
    const by = { vendor: (x, y) => ('' + x.r.vendor).localeCompare('' + y.r.vendor), ord: (x, y) => y.q - x.q };
    a.sort(by[SORTK] || ((x, y) => (y.d || 0) - (x.d || 0)));
    const tot = u => sum(a.filter(x => x.u === u), x => x.q), nIss = a.filter(x => x.iss).length, nWait = a.filter(x => x.iss && x.l && x.l.wait).length, noU = a.filter(x => x.u === '—');
    const st = x => x.iss && x.l && x.l.wait ? `<span class="pill pw">${t('Waiting for acceptance')}</span>` : x.iss ? `<span class="pill ${/short|dispute/i.test(x.iss) ? 'pb' : /excess/i.test(x.iss) ? 'pw' : 'pn'}">${esc(x.iss)}</span>` : `<span class="pill pg">${t('received')}</span>`;
    const body = a.map(x => { const r = x.r, l = x.l; return `<tr><td>${fmtD(x.d)}</td><td class="b">${esc(r.challan_no || '—')}</td><td>${esc(r.grn_no || '—')}</td><td>${esc(r.po_no || '')}</td><td>${lk('ven', r.vendor, (r.vendor || '').split(' ')[0])}</td><td class="b">${lk('des', r.design, '#' + r.design)}</td><td>${esc(r.colour || '—')}</td><td>${esc((r.item || '—').slice(0, 30))}</td><td>${x.u === 'MTR' ? t('Mtr') : x.u === 'PCS' ? t('Pcs') : `<span class="pill pb">${t('no unit')}</span>`}</td><td class="n">${l ? NUM(l.q) : NUM(+r.ordered_qty || 0)}</td><td class="n b">${NUM(x.q)}</td><td class="n">${l ? NUM(l.rec) : '—'}</td><td class="n">${x.fill == null ? '—' : x.fill + '%'}</td><td>${x.ot == null ? '—' : x.ot ? `<span class="pill pg">${t('on time')}</span>` : `<span class="pill pb">${t('late')}</span>`}</td><td>${st(x)}</td><td>${esc(r.entered_by || '—')}</td></tr>`; }).join('');
    return `<div class="sh"><h2>${t('All goods received')}</h2><span>${a.length} ${t('receipts')} · ${t('every unit in one list')}</span></div>
    <div class="kpis">${kpiB(t('Pieces received'), NUM(tot('PCS')), a.filter(x => x.u === 'PCS').length + ' ' + t('receipts'))}${kpiB(t('Metres received'), NUM(tot('MTR')), a.filter(x => x.u === 'MTR').length + ' ' + t('receipts'))}${kpiB(t('Challans'), NUM(new Set(a.filter(x => x.r.challan_no).map(x => x.r.challan_no)).size), '')}${kpiB(t('With issue'), NUM(nIss), nWait ? nWait + ' ' + t('waiting for acceptance') : '', nIss ? 'warn' : '')}</div>
    ${noU.length ? `<p class="note" style="color:var(--bad);font-weight:600">${noU.length} ${t('receipts have no unit set')} · ${NUM(sum(noU, x => x.q))}</p>` : ''}
    <div class="scrollx" style="margin-top:14px"><table class="tbl" id="rcvtbl"><thead><tr><th>${t('Date')}</th><th>${t('Challan')}</th><th>${t('Receipt no')}</th><th>${t('PO')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th><th>${t('Unit')}</th><th class="n">${t('Ordered')}</th><th class="n">${t('This receipt')}</th><th class="n">${t('Line received')}</th><th class="n">${t('Fill')}</th><th>${t('On time')}</th><th>${t('Status')}</th><th>${t('Entered by')}</th></tr></thead><tbody>${body || none(16)}</tbody></table></div>
    <p class="note">${t('Tap a heading to sort. On time = received on or before the expected date on the PO.')}</p>`;
  }
  // Tab 2 "Pending and overdue" as ONE table (Ankit 26 Dec 2026): every line still to come, every unit together, most late first.
  function pendingAll() {
    const all = RAW.filter(fmatch), a = all.filter(r => r.pend > 0), noU = a.filter(r => r.u !== 'PCS' && r.u !== 'MTR'), wait = all.filter(r => r.wait);
    const nv = new Set(a.map(r => GRPBY === 'design' ? r.design : r.vendor)).size; 
    OPENV = OPENALL != null ? OPENALL : !!(FILTQ || FILTV || moreOn() || nv <= 3);
    return `${noU.length ? `<p class="note" style="color:var(--bad);font-weight:600">${noU.length} ${t('lines have no unit set')} · ${NUM(sum(noU, r => r.pend))} ${t('pending')}</p>` : ''}
    ${wait.length ? `<p class="note" style="color:var(--warn);font-weight:600">${wait.length} ${t(wait.length === 1 ? 'line' : 'lines')} · ${t('received, waiting for acceptance')}: ${wait.slice(0, 6).map(r => '#' + esc(r.design) + ' ' + esc((r.vendor || '').split(' ')[0]) + ' ' + NUM(r.hold)).join(', ')}</p>` : ''}
    ${a.length ? duePrint(true) + duePrint(false, 'Purchase — Pending list') : `<p class="note">${t('Nothing pending for this search.')}</p>`}`;
  }
  function receipts() {
    const toggle = `<div class="controls" style="margin-top:0"><div class="seg" id="recmode"><button data-r="reg" class="${RECMODE === 'reg' ? 'on' : ''}">${t('By receipt')}</button><button data-r="chalan" class="${RECMODE === 'chalan' ? 'on' : ''}">${t('By challan')}</button></div><span class="cl">${REC.length} ${t('receipts')} · ${new Set(REC.filter(r => r.challan_no).map(r => r.challan_no)).size} ${t('challans')}</span></div>`;
    const iss = r => { const v = r.issue_type || r.flag || ''; return v ? `<span class="pill ${/short|dispute/i.test(v) ? 'pb' : /excess/i.test(v) ? 'pw' : 'pn'}">${esc(v)}</span>` : '—'; };
    if (RECMODE === 'chalan') {
      const m = {}; recRows().forEach(r => { const k = r.challan_no || t('(no challan)'); (m[k] = m[k] || []).push(r); });
      const body = Object.entries(m).sort((a, b) => (D(b[1][0].challan_date || b[1][0].date) || 0) - (D(a[1][0].challan_date || a[1][0].date) || 0)).map(([c, ls]) => `<tr><td class="b">${esc(c)}</td><td>${fmtD(D(ls[0].challan_date))}</td><td>${esc((ls[0].vendor || '').split(' ')[0])}</td><td class="n">${ls.length}</td><td class="n">${NUM(sum(ls, x => +x.qty || 0))}</td><td>${esc([...new Set(ls.map(x => x.po_no))].join(', '))}</td></tr>`).join('');
      return `<div class="sh"><h2>${t('Challan register')}</h2><span>${t('goods-in grouped by challan')}</span></div>${toggle}<div class="scrollx"><table class="tbl"><thead><tr><th>${t('Challan')}</th><th>${t('Date')}</th><th>${t('Vendor')}</th><th class="n">${t('Lines')}</th><th class="n">${t('Qty')}</th><th>${t('PO(s)')}</th></tr></thead><tbody>${body}</tbody></table></div>`;
    }
    const body = recRows().sort((a, b) => (D(b.date) || 0) - (D(a.date) || 0)).map(r => `<tr><td>${fmtD(D(r.date))}</td><td class="b">${esc(r.po_no)}</td><td>${esc((r.vendor || '').split(' ')[0])}</td><td>${esc(r.design)}</td><td>${esc(r.colour || '')}</td><td>${esc((r.item || '').slice(0, 18))}</td><td class="n">${isShort(r) ? '' : NUM(+r.qty || 0)}</td><td>${esc(r.challan_no || '—')}</td><td>${esc(r.grn_no || '—')}</td><td>${iss(r)}</td><td>${esc(r.entered_by || '')}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Receipt register')}</h2><span>${REC.filter(r => !isShort(r)).length} ${t('receipts')} · ${t('newest first')}</span></div>${toggle}<div class="scrollx"><table class="tbl" style="font-size:12.5px"><thead><tr><th>${t('Date')}</th><th>${t('PO')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th><th class="n">${t('Qty')}</th><th>${t('Challan')}</th><th>${t('Receipt no')}</th><th>${t('Issue')}</th><th>${t('By')}</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }

  /* ---------- ISSUES (all / dispute / short / excess) ---------- */
  function issueKind(v) { return /short/i.test(v) ? 'Short' : /excess/i.test(v) ? 'Excess' : /dispute/i.test(v) ? 'Dispute' : 'Other'; }
  // A "SHORT n" row is not a receipt: it is the shortfall record that sits next to the real receipt of the same line (same receipt no).
  const isShort = r => /short/i.test(r.issue_type || r.flag || '');
  const lineKey = r => [r.grn_no, r.po_no, r.design, r.colour, r.item].join('|');
  let ISS = 'all';
  function quality() {
    const all = recRows().filter(r => (r.issue_type || r.flag));
    const fl = ISS === 'all' ? all : all.filter(r => issueKind(r.issue_type || r.flag) === ISS);
    const cnt = k => all.filter(r => issueKind(r.issue_type || r.flag) === k).length;
    const got = r => isShort(r) ? REC.filter(x => x !== r && !isShort(x) && lineKey(x) === lineKey(r)).reduce((a, x) => a + (+x.qty || 0), 0) : (+r.qty || 0);
    const hasU = all.some(r => r.uom), uo = r => !r.uom ? '' : String(r.uom).toUpperCase().startsWith('M') ? t('Mtr') : t('Pcs');
    const chips = `<div class="controls" style="margin-top:0"><div class="seg" id="issk">${[['all', t('All'), all.length], ['Dispute', t('Dispute'), cnt('Dispute')], ['Short', t('Short received'), cnt('Short')], ['Excess', t('Excess received'), cnt('Excess')]].map(x => `<button data-k="${x[0]}" class="${ISS === x[0] ? 'on' : ''}">${x[1]} · ${x[2]}</button>`).join('')}</div></div>`;
    const body = fl.sort((a, b) => (D(b.date) || 0) - (D(a.date) || 0)).map(r => { const k = issueKind(r.issue_type || r.flag), o = +r.ordered_qty || 0, g = got(r), sh = k === 'Short' ? (+r.qty || 0) : 0, fx = /([\d.]+)\s*$/.exec(String(r.flag || '')), ex = k === 'Excess' ? (fx ? +fx[1] : Math.max(0, Math.round((g - o) * 100) / 100)) : 0;   // the excess is the figure saved on the receipt (it counts earlier receipts of the same line too)
      return `<tr><td>${fmtD(D(r.date))}</td><td>${esc(r.vendor || '')}</td><td class="b">${esc(r.design)}</td><td>${esc(r.colour || '')}</td><td>${esc(r.item || '')}</td>${hasU ? `<td>${uo(r)}</td>` : ''}<td class="n">${NUM(o)}</td><td class="n">${NUM(g)}</td><td class="n b" style="color:var(--bad)">${sh ? NUM(sh) : ''}</td><td class="n b" style="color:var(--warn)">${ex ? NUM(ex) : ''}</td><td><span class="pill ${k === 'Excess' ? 'pw' : 'pb'}">${t(k === 'Short' ? 'Short' : k === 'Excess' ? 'Excess' : k === 'Dispute' ? 'Dispute' : 'Other')}</span></td><td>${esc(r.grn_no || '')}</td></tr>`; }).join('');
    return `<div class="sh"><h2>${t('Issues')}</h2><span>${fl.length} ${t('receipts')} ${t('flagged')}</span></div>${chips}
    <div class="kpis"><div class="kpi"><div class="k">${t('Short')}</div><div class="v" style="color:var(--bad)">${cnt('Short')}</div></div><div class="kpi"><div class="k">${t('Excess')}</div><div class="v" style="color:var(--warn)">${cnt('Excess')}</div></div><div class="kpi"><div class="k">${t('Dispute')}</div><div class="v">${cnt('Dispute')}</div></div><div class="kpi"><div class="k">${t('Vendors')}</div><div class="v">${new Set(fl.map(r => r.vendor)).size}</div></div></div>
    <div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Date')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th>${hasU ? `<th>${t('UOM')}</th>` : ''}<th class="n">${t('Ordered')}</th><th class="n">${t('Received')}</th><th class="n">${t('Short')}</th><th class="n">${t('Excess')}</th><th>${t('Issue')}</th><th>${t('Receipt no')}</th></tr></thead><tbody>${body || `<tr><td colspan=11>${t('None')}</td></tr>`}</tbody></table></div><p class="note">${t('Received = what came on that receipt. Short and Excess are the figures saved with the receipt.')}</p>`;
  }

  /* ---------- BY UNIT & LOT ---------- */
  function unitlot() {
    const uStat = arr => ({ lines: arr.length, ord: sum(arr, x => x.q), rec: sum(arr, x => x.rec), pend: sum(arr, x => x.pend), fill: fillPct(arr), ot: onTimePct(arr), vendors: new Set(arr.map(x => x.vendor)).size, designs: new Set(arr.map(x => x.design)).size });
    const pcs = RAW.filter(r => r.u === 'PCS'), mtr = RAW.filter(r => r.u === 'MTR');
    const P = uStat(pcs), Lt = uStat(collapseLots(pcs)), M = uStat(mtr);
    const col = s => `<td class="n">${s.lines}</td><td class="n">${NUM(s.ord)}</td><td class="n">${NUM(s.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(s.pend)}</td><td class="n">${s.fill}%</td><td class="n">${s.ot == null ? '—' : s.ot + '%'}</td><td class="n">${s.vendors}</td><td class="n">${s.designs}</td>`;
    const unitTbl = `<div class="scrollx"><table class="tbl"><thead><tr><th>${t('Basis')}</th><th class="n">${t('Lines/lots')}</th><th class="n">${t('Ordered')}</th><th class="n">${t('Received')}</th><th class="n">${t('Pending')}</th><th class="n">${t('Fill')}</th><th class="n">${t('On time')}</th><th class="n">${t('Vendors')}</th><th class="n">${t('Designs')}</th></tr></thead><tbody><tr><td class="b">${t('Pieces — component')}</td>${col(P)}</tr><tr><td class="b">${t('Pieces — garment lots')}</td>${col(Lt)}</tr><tr><td class="b">${t('Metres')}</td>${col(M)}</tr></tbody></table></div>`;
    const pcsLines = RAW.filter(r => r.u === 'PCS'); const byD = {}; pcsLines.forEach(r => { (byD[r.design] = byD[r.design] || []).push(r); });
    const lrows = Object.entries(byD).map(([d, ls]) => { const lots = collapseLots(ls); return { d, n: lots.length, lotpcs: sum(lots, x => x.q), rec: sum(lots, x => x.rec), pend: sum(lots, x => x.pend) }; }).sort((a, b) => b.pend - a.pend || b.lotpcs - a.lotpcs).map(v => `<tr><td class="b">${esc(v.d)}</td><td class="n">${v.n}</td><td class="n">${NUM(v.lotpcs)}</td><td class="n">${NUM(v.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(v.pend)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('By unit & lot')}</h2><span>${t('the three counting bases together')}</span></div>
    <div class="sh"><h2 style="font-size:16px">${t('Component vs Garment vs Metres')}</h2><span>${t('never added across bases')}</span></div>${unitTbl}
    <div class="sh" style="margin-top:16px"><h2 style="font-size:16px">${t('Garment lots by design')}</h2><span>${t('lot pieces · received · pending')}</span></div>
    <div class="scrollx"><table class="tbl"><thead><tr><th>${t('Design')}</th><th class="n">${t('Lots')}</th><th class="n">${t('Lot pcs')}</th><th class="n">${t('Received')}</th><th class="n">${t('Pending')}</th></tr></thead><tbody>${lrows}</tbody></table></div>`;
  }

  /* ---------- STAFF ACTIVITY ---------- */
  function staff() {
    const tc = s => (s || '—').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    const m = {}; RAW.forEach(r => { const k = tc(r.creator); (m[k] = m[k] || []).push(r); });
    const arr = Object.entries(m).map(([who, ls]) => ({ who, pos: new Set(ls.map(x => x.po_no)).size, lines: ls.length, designs: new Set(ls.map(x => x.design)).size, last: ls.reduce((mx, x) => { const d = D(x.po_date); return d && (!mx || d > mx) ? d : mx; }, null) })).sort((a, b) => b.lines - a.lines);
    const body = arr.map(v => `<tr><td class="b">${esc(v.who)}</td><td class="n">${v.pos}</td><td class="n">${v.lines}</td><td class="n">${v.designs}</td><td>${fmtD(v.last)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Staff work')}</h2><span>${t('who entered the POs')}</span></div>
    <div class="scrollx"><table class="tbl"><thead><tr><th>${t('Person')}</th><th class="n">${t('POs')}</th><th class="n">${t('Lines')}</th><th class="n">${t('Designs')}</th><th>${t('Last entry')}</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="note">${t('Name spellings are normalised (e.g. NUPUR / Nupur counted as one person).')}</p>${prodStaff()}`;
  }
  function prodStaff() {
    const P = ALL.prod; if (!P || !P.moves) return '';
    const m = {}; P.moves.forEach(x => { const d = String(x.date || x.slip_date || '').slice(0, 10); if (!d) return; const k = x.by || '—'; (m[k] = m[k] || []).push({ iss: x.type === 'Issue', d }); });
    const arr = Object.entries(m).sort((a, b) => b[1].length - a[1].length);
    return `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${t('Production')}</h2><span>${t('who entered the slips')}</span></div><div class="scrollx"><table class="tbl"><thead><tr><th>${t('Person')}</th><th class="n">${t('Give entries')}</th><th class="n">${t('Receive entries')}</th><th class="n">${t('Days worked')}</th><th>${t('Last entry')}</th></tr></thead><tbody>${arr.map(([k, l]) => `<tr><td class="b">${esc(k)}</td><td class="n">${l.filter(x => x.iss).length}</td><td class="n">${l.filter(x => !x.iss).length}</td><td class="n">${new Set(l.map(x => x.d)).size}</td><td>${fmtD(D(l.map(x => x.d).sort().pop()))}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /* ---------- DATA GAPS ---------- */
  function gaps() {
    const noExp = RAW.filter(r => !r.expected_delivery), noRate = CAN.rates ? RAW.filter(r => !(+r.rate > 0)) : [], noCol = RAW.filter(r => !r.colour), noItem = RAW.filter(r => !r.item);
    const pc = n => Math.round(100 * n / RAW.length);
    const list = noExp.slice(0, 40).map(r => `<tr><td class="b">${esc(r.po_no)}</td><td>${esc((r.vendor || '').split(' ')[0])}</td><td>${esc(r.design)}</td><td>${esc(r.colour || '')}</td><td class="n">${NUM(r.pend)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Data gaps')}</h2><span>${t('fields staff still need to fill')}</span></div>
    <div class="kpis">
      <div class="kpi"><div class="k">${t('No expected date')}</div><div class="v" style="color:var(--bad)">${noExp.length}</div><div class="s">${pc(noExp.length)}% ${t('of lines')}</div></div>
      ${CAN.rates ? `<div class="kpi"><div class="k">${t('No rate')}</div><div class="v" style="color:var(--warn)">${noRate.length}</div><div class="s">${pc(noRate.length)}% ${t('of lines')}</div></div>` : ''}
      <div class="kpi"><div class="k">${t('No colour')}</div><div class="v">${noCol.length}</div></div>
      <div class="kpi"><div class="k">${t('No item / fabric')}</div><div class="v">${noItem.length}</div></div>
    </div>
    <div class="lead" style="margin-top:14px">${sent({ en: () => `The biggest gap is <b>${noExp.length} lines with no expected-delivery date</b> — these can't appear in “Delivery &amp; due”. This is the fix-list for staff.`, hi: () => `सबसे बड़ी कमी है <b>${noExp.length} लाइनें जिनमें देने की तारीख़ नहीं</b> — ये “डिलीवरी व बाकी” में नहीं दिखतीं। यही स्टाफ़ के भरने की सूची है।`, bn: () => `সবচেয়ে বড় ঘাটতি হল <b>${noExp.length} লাইন যেখানে দেওয়ার তারিখ নেই</b> — এগুলো “ডেলিভারি ও বাকি”-তে দেখায় না। এটাই স্টাফের ভরার তালিকা।` })()}</div>
    <div class="scrollx"><table class="tbl"><thead><tr><th>${t('PO')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Colour')}</th><th class="n">${t('Pending')}</th></tr></thead><tbody>${list}</tbody></table></div>`;
  }

  /* ---------- ORDER TREND ---------- */
  function trend() {
    const m = {}; RAW.forEach(r => { const k = ym(r.po_date); (m[k] = m[k] || { pos: new Set(), pcs: 0, mtr: 0, lines: 0 }); m[k].pos.add(r.po_no); m[k].lines++; if (r.u === 'MTR') m[k].mtr += r.q; else m[k].pcs += r.q; });
    const keys = Object.keys(m).sort();
    const mxp = Math.max(1, ...keys.map(k => m[k].pcs));
    const barRow = k => `<div class="bar2"><span class="lab">${k}</span><span class="track"><span class="fill" style="width:${100 * m[k].pcs / mxp}%;background:var(--accent)"></span></span><span class="num">${NUM(m[k].pcs)}</span></div>`;
    const body = keys.map(k => `<tr><td class="b">${k}</td><td class="n">${m[k].pos.size}</td><td class="n">${m[k].lines}</td><td class="n">${NUM(m[k].pcs)}</td><td class="n">${NUM(m[k].mtr)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Order trend')}</h2><span>${t('by month')} · ${keys.length} ${t('months')}</span></div>
    <div class="card"><h3>${t('Pieces ordered per month')}</h3>${keys.map(barRow).join('')}</div>
    <div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Month')}</th><th class="n">${t('POs')}</th><th class="n">${t('Lines')}</th><th class="n">${t('Pcs ordered')}</th><th class="n">${t('Mtr ordered')}</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }

  /* ---------- CLOSURES ---------- */
  function closures() {
    const body = CLOS.map(c => `<tr><td class="b">${esc(c.po_no)}</td><td>${esc((c.supplier || '').split(' ')[0])}</td><td>${esc(c.reason || '')}</td><td><span class="pill ${/close/i.test(c.status) ? 'pb' : 'pn'}">${esc(c.status || '')}</span></td><td>${fmtD(D(c.closed_at))}</td><td>${c.reopened_at ? fmtD(D(c.reopened_at)) : '—'}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Closures & disputes')}</h2><span>${CLOS.length} ${t('POs closed with a reason')}</span></div>
    <div class="scrollx"><table class="tbl"><thead><tr><th>${t('PO')}</th><th>${t('Vendor')}</th><th>${t('Reason')}</th><th>${t('Status')}</th><th>${t('Closed')}</th><th>${t('Reopened')}</th></tr></thead><tbody>${body || `<tr><td colspan=6>${t('None')}</td></tr>`}</tbody></table></div>`;
  }

  /* ---------- RATES & MONEY ---------- */
  function money() {
    const priced = RAW.filter(x => +x.rate > 0);
    const rcRows = RATES.map(r => `<tr><td class="b">${esc(r.po_no)}</td><td>${esc((r.vendor || '').split(' ')[0])}</td><td>${esc(r.design)}</td><td>${esc((r.item || '').slice(0, 18))}</td><td class="n">${+r.ordered_rate > 0 ? '₹' + NUM(r.ordered_rate) : '—'}</td><td class="n">₹${NUM(r.rate)}</td></tr>`).join('');
    return `<div class="sh"><h2>${t('Rates & money')}</h2><span>${t('phase 2 — switches on as rates & bills get entered')}</span></div>
    <div class="grid3" style="grid-template-columns:1fr 1fr">
      <div class="ph2"><div class="tag">${t('Needs rates')}</div><h3>${t('Best-source plan & overpayment')}</h3><p>${sent({ en: () => `Cheapest vendor per fabric + the total saving from shifting to best rate. Needs rates on most lines — today only <b>${priced.length} of ${RAW.length}</b> priced.`, hi: () => `हर फ़ैब्रिक का सबसे सस्ता सप्लायर + सबसे कम रेट पर जाने से कुल बचत। ज़्यादातर लाइनों में रेट चाहिए — आज सिर्फ़ <b>${RAW.length} में से ${priced.length}</b> में रेट है।`, bn: () => `প্রতি ফ্যাব্রিকের সবচেয়ে সস্তা সাপ্লায়ার + সবচেয়ে কম রেটে গেলে মোট সাশ্রয়। বেশিরভাগ লাইনে রেট দরকার — আজ শুধু <b>${RAW.length}-এর মধ্যে ${priced.length}</b>-এ রেট আছে।` })()}</p></div>
      <div class="ph2"><div class="tag">${t('Needs bills')}</div><h3>${t('Money to pay & overdue')}</h3><p>${t('Outstanding to each vendor by age.')} <b>0 ${t('vendor bills')}</b> ${t('entered yet.')}</p></div>
      <div class="ph2"><div class="tag">${t('Needs bills')}</div><h3>${t('Bill reconciliation + GST')}</h3><p>${t('Billed vs expected (from goods received) difference, and GST per vendor. Waits on bills.')}</p></div>
      <div class="ph2"><div class="tag">${t('Not in use')}</div><h3>${t('Promise reliability')}</h3><p>${t('Re-promised date vs actual delivery.')} <b>0 ${t('promises')}</b> ${t('recorded — the feature isn\'t being used.')}</p></div>
    </div>
    <div class="sh" style="margin-top:10px"><h2 style="font-size:16px">${t('Rate change at receipt')}</h2><span>${t('PO rate vs rate entered at delivery')} · ${RATES.length} ${t('rows so far')}</span></div>
    <div class="scrollx"><table class="tbl"><thead><tr><th>${t('PO')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Item')}</th><th class="n">${t('PO rate')}</th><th class="n">${t('Receipt rate')}</th></tr></thead><tbody>${rcRows || `<tr><td colspan=6>${t('No receipt-rate rows yet')}</td></tr>`}</tbody></table></div>`;
  }

  /* ---------- DETAILED ---------- */
  function detail() {
    const a = rows();
    if (UNIT === 'LOT') {
      const gp = r => r.pend > 0 && r.lateDays > 0 ? `<span style="color:var(--bad)">${r.lateDays}${t('d late')}</span>` : (r.pend <= 0 && r.onTime === 1 ? `<span style="color:var(--good)">${t('on time')}</span>` : r.pend <= 0 && r.onTime === 0 ? `<span style="color:var(--bad)">${t('late')}</span>` : '—');
      const b = sortRows(a).map(r => `<tr><td class="b">${esc(r.design)}</td><td>${esc(r.colour || '')}</td><td>${esc((r.item || '').slice(0, 22))}</td><td class="n">${NUM(+r.lot || 0)}</td><td>${esc(r.po_no)}</td><td class="n">${NUM(r.q)}</td><td class="n">${NUM(r.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(r.pend)}</td><td>${esc(r.vendor.split(' ')[0])}</td><td class="n">${gp(r)}</td></tr>`).join('');
      return `<div class="sh"><h2>${t('Detailed — lot wise')}</h2><span>${a.length} ${t('lots · each lot a row')}</span></div><div class="scrollx"><table class="tbl" style="font-size:12.5px"><thead><tr><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th><th class="n">${t('Lot pcs')}</th><th>${t('PO')}</th><th class="n">${t('Ordered')}</th><th class="n">${t('Received')}</th><th class="n">${t('Pending')}</th><th>${t('Vendor')}</th><th class="n">${t('Timing')}</th></tr></thead><tbody>${b}</tbody></table></div>`;
    }
    const toggle = `<div class="controls" style="margin-top:2px"><div class="seg" id="detmode"><button data-d="design" class="${DETMODE === 'design' ? 'on' : ''}">${t('By design')}</button><button data-d="flat" class="${DETMODE === 'flat' ? 'on' : ''}">${t('Flat lines')}</button></div><span class="cl">${a.length} ${UNIT === 'MTR' ? t('metre') : t('piece')} ${t('lines')} · ${fmtD(dmin)} – ${fmtD(dmax)}</span></div>`;
    const stP = (p, r, w) => w ? `<span class="pill pw">${t('Waiting for acceptance')}</span>` : p <= 0 ? `<span class="pill pg">${t('Complete')}</span>` : r > 0 ? `<span class="pill pw">${t('Part')}</span>` : `<span class="pill pn">${t('Pending')}</span>`;
    const gap = r => { if (r.pend > 0 && r.lateDays > 0) return `<span style="color:var(--bad)">${r.lateDays}${t('d late')}</span>`; if (r.pend > 0 && r.lateDays != null) return `${-r.lateDays}${t('d left')}`; return r.onTime === 1 ? `<span style="color:var(--good)">${t('on time')}</span>` : r.onTime === 0 ? `<span style="color:var(--bad)">${t('late')}</span>` : '—'; };
    if (DETMODE === 'flat') {
      const b = sortRows(a).map(r => `<tr><td class="b">${esc(r.po_no)}</td><td>${fmtD(r.pod)}</td><td>${esc(r.vendor.split(' ').slice(0, 2).join(' '))}</td><td>${esc(r.design)}</td><td>${esc(r.colour || '')}</td><td>${esc((r.item || '').slice(0, 22))}</td><td class="n">${NUM(r.q)}</td><td class="n">${NUM(r.rec)}</td><td class="n b">${NUM(r.pend)}</td><td class="n">${r.priced ? '₹' + NUM(r.rate) : '—'}</td><td>${stP(r.pend, r.rec, r.wait)}</td><td class="n">${gap(r)}</td></tr>`).join('');
      return `<div class="sh"><h2>${t('Detailed lines')}</h2><span>${t('flat · every line')}</span></div>${toggle}<div class="scrollx"><table class="tbl" style="font-size:12.5px"><thead><tr><th>${t('PO')}</th><th>${t('Date')}</th><th>${t('Vendor')}</th><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Fabric')}</th><th class="n">${t('Ord')}</th><th class="n">${t('Rec')}</th><th class="n">${t('Pend')}</th><th class="n">${t('Rate')}</th><th>${t('Status')}</th><th class="n">${t('Timing')}</th></tr></thead><tbody>${b}</tbody></table></div>`;
    }
    const m = {}; a.forEach(r => { (m[r.design] = m[r.design] || []).push(r); });
    let groups = Object.entries(m).map(([d, ls]) => ({ d, ls, ord: sum(ls, x => x.q), rec: sum(ls, x => x.rec), pend: sum(ls, x => x.pend), vendors: [...new Set(ls.map(x => x.vendor))], colours: [...new Set(ls.map(x => x.colour))] }));
    groups.forEach(g => g.status = g.ls.some(x => x.wait) ? 'Waiting' : g.pend <= 0 ? 'Complete' : g.rec > 0 ? 'Part' : 'Not received');
    groups.sort((x, y) => y.pend - x.pend || y.ord - x.ord);
    const stPill = s => s === 'Waiting' ? `<span class="pill pw">${t('Waiting for acceptance')}</span>` : s === 'Complete' ? `<span class="pill pg">${t('Complete')}</span>` : s === 'Part' ? `<span class="pill pw">${t('Part received')}</span>` : `<span class="pill pn">${t('Not received')}</span>`;
    const cards = groups.map((g) => {
      const byC = {}; g.ls.forEach(r => { (byC[r.colour || '—'] = byC[r.colour || '—'] || []).push(r); });
      const inner = Object.keys(byC).sort().map(c => {
        const ls = byC[c]; const co = sum(ls, x => x.q), cr = sum(ls, x => x.rec), cp = sum(ls, x => x.pend);
        const head = `<tr class="cg"><td class="cgname">${esc(c)}</td><td></td><td></td><td class="n">${NUM(co)}</td><td class="n">${NUM(cr)}</td><td class="n b" style="color:var(--accent)">${NUM(cp)}</td><td>${stP(cp, cr, ls.some(x => x.wait))}</td><td></td></tr>`;
        const items = ls.slice().sort((x, y) => ('' + x.item).localeCompare('' + y.item)).map(r => `<tr><td class="it">${esc((r.item || '—').slice(0, 30))}</td><td>${esc(r.vendor.split(' ')[0])}</td><td>${esc(r.po_no)}</td><td class="n">${NUM(r.q)}</td><td class="n">${NUM(r.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(r.pend)}</td><td>${stP(r.pend, r.rec, r.wait)}</td><td class="n">${gap(r)}</td></tr>`).join('');
        return head + items;
      }).join('');
      const vlab = g.vendors.length === 1 ? g.vendors[0] : g.vendors[0].split(' ')[0] + ' +' + (g.vendors.length - 1);
      return `<details class="dcard"${FILTQ || FILTV || moreOn() ? ' open' : ''}><summary><span class="dven">${esc(vlab)}</span><span class="dnum">#${esc(g.d)}</span><span class="dmeta">${g.colours.length} ${g.colours.length > 1 ? t('colours') : t('colour')} · ${g.ls.length} ${t('lines')}</span><span class="dnums"><b>${t('Ord')}</b> ${NUM(g.ord)} <b>${t('Rec')}</b> ${NUM(g.rec)} <b class="pk">${t('Pend')}</b> ${NUM(g.pend)}</span>${stPill(g.status)}</summary><div class="scrollx"><table class="mini2"><thead><tr><th>${t('Colour / item')}</th><th>${t('Vendor')}</th><th>${t('PO')}</th><th class="n">${t('Ord')}</th><th class="n">${t('Rec')}</th><th class="n">${t('Pend')}</th><th>${t('Status')}</th><th class="n">${t('Timing')}</th></tr></thead><tbody>${inner}</tbody></table></div></details>`;
    }).join('');
    const xc = `<div class="controls" style="margin-top:0;margin-bottom:8px"><button class="btn" id="expAll">${t('Expand all')}</button><button class="btn" id="colAll">${t('Collapse all')}</button><span class="cl">${groups.length} ${t('designs, highest pending first')}</span></div>`;
    return `<div class="sh"><h2>${t('Detailed — by design')}</h2><span>${groups.length} ${t('designs · one card each, colours inside')}</span></div>${toggle}${xc}<div class="dwrap">${cards}</div>`;
  }

  // ===== v2 reports (23 Dec 2026): needs attention, arrival forecast, vendor reliability, vendor statement, design card, missing entries, compare, rate trend =====
  let SELV = '', SELD = '';
  const odl = r => r.pend > 0 && r.lateDays > 0;
  const kpiB = (k, v, s, c) => `<div class="kpi"><div class="k">${k}</div><div class="v"${c ? ` style="color:var(--${c})"` : ''}>${v}</div><div class="s">${s || ''}</div></div>`;
  const stPill = r => r.wait ? `<span class="pill pw">${t('Waiting for acceptance')}</span>` : r.pend <= 0 ? `<span class="pill pg">${t('received')}</span>` : r.lateDays == null ? `<span class="pill pn">${t('no date')}</span>` : r.lateDays > 0 ? `<span class="pill pb">${r.lateDays}${t('d late')}</span>` : `<span class="pill ${r.lateDays > -14 ? 'pw' : 'pn'}">${-r.lateDays}${t('d left')}</span>`;
  const lk = (kind, v, txt) => `<span class="lk" data-${kind}="${esc(v)}">${esc(txt == null ? v : txt)}</span>`;
  const none = n => `<tr><td colspan="${n}">${t('Nothing here for this filter.')}</td></tr>`;
  const lateKey = r => r.lateDays == null ? -1e9 : r.lateDays;
  const linesTbl = a => `<div class="scrollx"><table class="tbl"><thead><tr><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th><th>${t('PO')}</th><th>${t('Vendor')}</th><th class="n">${t('Ordered')}</th><th class="n">${t('Received')}</th><th class="n">${t('Pending')}</th><th>${t('Expected')}</th><th>${t('Status')}</th></tr></thead><tbody>${a.map(r => `<tr><td class="b">${lk('des', r.design, '#' + r.design)}</td><td>${esc(r.colour || '—')}</td><td>${esc((r.item || '—').slice(0, 34))}</td><td>${esc(r.po_no)}</td><td>${lk('ven', r.vendor)}</td><td class="n">${NUM(r.q)}</td><td class="n">${NUM(r.rec)}</td><td class="n b" style="color:var(--accent)">${NUM(r.pend)}</td><td>${fmtD(r.exp)}</td><td>${stPill(r)}</td></tr>`).join('') || none(10)}</tbody></table></div>`;

  function attn() {
    const a = rows(), M = {};
    const TY = { od: ['pb', t('Overdue')], nd: ['pn', t('No date')], nr: ['pw', t('No receipt')], rc: ['pa', t('Rate changed')] };
    const put = (po, design, vendor, tag, w, late, qty, extra) => { const k = po + '|' + design, o = (M[k] = M[k] || { po, design, vendor, tags: {}, w: 0, late: 0, qty: 0, extra: '' }); o.tags[tag] = 1; o.w = Math.max(o.w, w); o.late = Math.max(o.late, late || 0); if (qty) o.qty = qty; if (extra) o.extra = extra; };
    const g = {}; a.filter(odl).forEach(r => { (g[r.po_no + '|' + r.design] = g[r.po_no + '|' + r.design] || []).push(r); });
    Object.values(g).forEach(l => { const mx = Math.max(...l.map(r => r.lateDays)); put(l[0].po_no, l[0].design, l[0].vendor, 'od', mx, mx, sum(l, r => r.pend)); });
    const nd = {}; a.filter(r => r.pend > 0 && r.lateDays == null).forEach(r => { (nd[r.po_no] = nd[r.po_no] || []).push(r); });
    Object.values(nd).forEach(l => put(l[0].po_no, l[0].design, l[0].vendor, 'nd', 5, 0, sum(l, r => r.pend)));
    a.filter(r => r.pend > 0 && r.rec === 0 && r.lateDays > 20).forEach(r => put(r.po_no, r.design, r.vendor, 'nr', r.lateDays - 10, r.lateDays, 0));
    RATES.filter(x => +x.rate && +x.ordered_rate && +x.rate !== +x.ordered_rate && (!FILTV || x.vendor === FILTV)).forEach(x => put(x.po_no, x.design, x.vendor, 'rc', 50, 0, 0, `${INR(x.ordered_rate)} → ${INR(x.rate)}`));
    const items = Object.values(M).sort((x, y) => y.w - x.w);
    const c = k => items.filter(i => i.tags[k]).length;
    return `<div class="sh"><h2>${t('Needs attention')}</h2><span>${items.length} ${t('to act on')}</span></div><div class="kpis">${kpiB(TY.od[1], c('od'), t('design orders'), 'bad')}${kpiB(TY.nd[1], c('nd'), t('PO'), 'warn')}${kpiB(TY.nr[1], c('nr'), t('design orders'), 'warn')}${CAN.rates ? kpiB(TY.rc[1], c('rc'), t('lines')) : ''}</div><div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Design')}</th><th>${t('PO')}</th><th class="n">${t('Pending')}</th><th class="n">${t('Days late')}</th><th>${t('Vendor')}</th><th>${t('Tags')}</th></tr></thead><tbody>${items.map(r => `<tr><td class="b">${lk('des', r.design, '#' + r.design)}</td><td>${esc(r.po)}</td><td class="n">${r.qty ? NUM(r.qty) : ''}</td><td class="n b" style="color:var(--bad)">${r.late || ''}</td><td>${lk('ven', r.vendor)}</td><td>${['od', 'nr', 'nd', 'rc'].filter(k => r.tags[k]).map(k => `<span class="pill ${TY[k][0]}">${TY[k][1]}</span>`).join(' ')}${r.extra ? ' ' + r.extra : ''}</td></tr>`).join('') || none(6)}</tbody></table></div><p class="note">${t('Late = past the expected date on the PO.')}</p>`;
  }
  function arrive() {
    const p = rows().filter(r => r.pend > 0);
    const b = [[t('Already overdue'), p.filter(r => r.lateDays > 0), 'var(--bad)']];
    for (let w = 1; w <= 4; w++) b.push([t('Week') + ' ' + w, p.filter(r => r.lateDays != null && r.lateDays <= 0 && Math.floor(-r.lateDays / 7) + 1 === w), 'var(--good)']);
    b.push([t('After 4 weeks'), p.filter(r => r.lateDays != null && -r.lateDays >= 28), 'var(--accent2)'], [t('No date'), p.filter(r => r.lateDays == null), 'var(--mut)']);
    const mx = Math.max(1, ...b.map(x => sum(x[1], r => r.pend)));
    return `<div class="sh"><h2>${t('Arrival forecast')}</h2><span>${t('pending by expected date')} · ${unitWord()}</span></div><div class="card">${b.map(x => `<div class="bar2"><span class="lab">${x[0]}</span><div class="track"><div class="fill" style="width:${Math.max(2, sum(x[1], r => r.pend) / mx * 100)}%;background:${x[2]}"></div></div><span class="num" style="width:130px">${x[1].length} ${t('lines')} · ${NUM(sum(x[1], r => r.pend))}</span></div>`).join('')}</div>${[1, 2].map(i => b[i][1].length ? `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${b[i][0]}</h2><span>${b[i][1].length} ${t('lines')}</span></div>${linesTbl(b[i][1].slice().sort((x, y) => lateKey(y) - lateKey(x)))}` : '').join('')}`;
  }
  function vstmt() {
    const all = rows().filter(r => r.pend > 0); const cnt = {}; (ALLU ? RAW.filter(fmatch).filter(r => r.pend > 0) : all).forEach(r => { cnt[r.vendor] = (cnt[r.vendor] || 0) + (odl(r) ? 1000 : 1); });   // the vendor list covers every unit
    const vs = Object.keys(cnt).sort(); const v = (SELV && cnt[SELV]) ? SELV : vs.slice().sort((a, b) => cnt[b] - cnt[a])[0];
    const head = `<div class="sh"><h2>${t('Vendor statement')}</h2><span>${t('one page per vendor')}</span></div>`;
    if (!v) return head + `<p class="note">${t('Nothing here for this filter.')}</p>`;
    const l = all.filter(r => r.vendor === v).sort((a, b) => lateKey(b) - lateKey(a)), o = l.filter(odl);
    return head + `<div class="controls" style="margin-top:0"><select id="vsPick" class="sel">${vs.map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><button class="btn" id="vsWa">${t('Share on WhatsApp')}</button></div><div class="card"><div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:10px;flex-wrap:wrap"><img src="./ruh-logo.png" alt="Ruh" style="width:34px;height:34px;border-radius:8px;object-fit:cover"><div><b style="font-size:16px">${esc(v)}</b><div style="color:var(--mut);font-size:12px">${t('Pending statement')} · ${fmtD(new Date(TODAY))}</div></div><span style="margin-left:auto;text-align:right"><b>${NUM(sum(l, r => r.pend))} ${unitWord()} ${t('pending')}</b><div style="color:var(--bad);font-size:12px">${NUM(sum(o, r => r.pend))} ${t('overdue')}</div></span></div><div class="scrollx"><table class="tbl" style="box-shadow:none"><thead><tr><th>${t('Design')}</th><th>${t('Colour')}</th><th>${t('Item')}</th><th>${t('PO')}</th><th class="n">${t('Pending')}</th><th>${t('Expected')}</th><th>${t('Status')}</th></tr></thead><tbody>${l.map(r => `<tr><td class="b">${lk('des', r.design, '#' + r.design)}</td><td>${esc(r.colour || '—')}</td><td>${esc((r.item || '—').slice(0, 32))}</td><td>${esc(r.po_no)}</td><td class="n b">${NUM(r.pend)}</td><td>${fmtD(r.exp)}</td><td>${stPill(r)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
  function dcard() {
    const all = RAW.filter(r => !FILTV || r.vendor === FILTV); const cnt = {}; all.forEach(r => { cnt[r.design] = (cnt[r.design] || 0) + 1; });
    const ds = Object.keys(cnt).sort((a, b) => ('' + a).localeCompare('' + b, undefined, { numeric: true }));
    const head = `<div class="sh"><h2>${t('Design card')}</h2><span>${t('one design, all its buying')}</span></div>`;
    if (!ds.length) return head + `<p class="note">${t('Nothing here for this filter.')}</p>`;
    const d = (SELD && cnt[SELD]) ? SELD : ds.slice().sort((a, b) => cnt[b] - cnt[a])[0];
    const l = all.filter(r => String(r.design) === String(d)), rc = REC.filter(x => String(x.design) === String(d)).sort((a, b) => (D(b.date) || 0) - (D(a.date) || 0));
    const first = l.reduce((m, r) => r.pod && (!m || r.pod < m) ? r.pod : m, null);
    return head + `<div class="controls" style="margin-top:0"><select id="dcPick" class="sel">${ds.map(x => `<option value="${esc(x)}"${String(x) === String(d) ? ' selected' : ''}>#${esc(x)}</option>`).join('')}</select></div><div class="kpis">${kpiB(t('Design'), '#' + esc(d), [...new Set(l.map(r => esc(r.vendor)))].join(', '))}${kpiB(t('PO'), new Set(l.map(r => r.po_no)).size, fmtD(first))}${kpiB(t('Colours'), new Set(l.map(r => r.colour || '—')).size, l.length + ' ' + t('lines'))}${kpiB(t('Received'), l.filter(r => r.pend <= 0).length + ' / ' + l.length, t('lines'))}${kpiB(t('Overdue'), l.filter(odl).length, t('lines'), l.some(odl) ? 'bad' : '')}</div><div style="margin-top:14px">${linesTbl(l.slice().sort((a, b) => lateKey(b) - lateKey(a)))}</div><div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${t('Receipts')}</h2><span>${rc.length}</span></div><div class="scrollx"><table class="tbl"><thead><tr><th>${t('Date')}</th><th>${t('Challan')}</th><th>${t('Item')}</th><th class="n">${t('Qty')}</th><th>${t('Type')}</th></tr></thead><tbody>${rc.map(x => `<tr><td>${fmtD(D(x.date))}</td><td>${esc(x.challan_no || '—')}</td><td>${esc((x.item || '').slice(0, 32))}</td><td class="n">${NUM(x.qty)}</td><td>${esc(x.type || '')}</td></tr>`).join('') || none(5)}</tbody></table></div>${prodOf(d)}`;
  }
  function prodOf(d) {
    const head = `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${t('Production')}</h2><span>${t('where it is now')}</span></div>`;
    const P = ALL.prod; if (!P || !P.lots) return head + `<p class="note">${t('Needs Production access to show this.')}</p>`;
    const jobs = {}; P.lots.filter(x => x.status !== 'Cancelled' && String(x.design) === String(d)).forEach(x => { jobs[x.job_no] = 1; });
    const g = {}; (P.moves || []).filter(m => jobs[m.job_no]).forEach(m => { const u = String(m.uom || '').toUpperCase().startsWith('M') ? 'MTR' : 'PCS', k = [m.stage, m.karigar, u].join('|'), o = (g[k] = g[k] || { stage: m.stage || '—', kar: m.karigar || '—', u, given: 0, back: 0 }); if (m.type === 'Issue') o.given += +m.qty || 0; else o.back += +m.qty || 0; });
    const l = Object.values(g).sort((a, b) => (b.given - b.back) - (a.given - a.back));
    return head + `<div class="scrollx"><table class="tbl"><thead><tr><th>${t('Stage')}</th><th>${t('Karigar')}</th><th>${t('UOM')}</th><th class="n">${t('Given')}</th><th class="n">${t('Back')}</th><th class="n">${t('Still out')}</th></tr></thead><tbody>${l.map(o => `<tr><td>${esc(o.stage)}</td><td>${esc(o.kar)}</td><td>${o.u === 'MTR' ? t('Mtr') : t('Pcs')}</td><td class="n">${NUM(o.given)}</td><td class="n">${NUM(o.back)}</td><td class="n b" style="color:var(--accent)">${NUM(Math.max(0, Math.round((o.given - o.back) * 100) / 100))}</td></tr>`).join('') || `<tr><td colspan="6">${Object.keys(jobs).length ? t('No lot entry yet.') : t('No lot started yet.')}</td></tr>`}</tbody></table></div><p class="note">${Object.keys(jobs).length} ${t('lots')}</p>`;
  }
  function missingRep() {
    const a = rows().filter(r => r.pend > 0 && r.rec === 0 && r.lateDays > 15).sort((x, y) => y.lateDays - x.lateDays);
    return `<div class="sh"><h2>${t('Missing entries')}</h2><span>${a.length} ${t('lines')} · ${t('15+ days late, nothing received')}</span></div>${linesTbl(a)}`;
  }
  function cmpRep() {
    const n = new Date(TODAY), A = ym(n), B = ym(new Date(n.getFullYear(), n.getMonth() - 1, 1));
    const a = RAW.filter(r => !FILTV || r.vendor === FILTV), rc = REC.filter(x => !FILTV || x.vendor === FILTV);
    const f = m => { const l = a.filter(r => ym(r.po_date) === m), rr = rc.filter(x => ym(x.date) === m); return [new Set(l.map(r => r.po_no)).size, l.length, sum(l.filter(r => r.u === 'PCS'), r => r.q), sum(l.filter(r => r.u === 'MTR'), r => r.q), new Set(l.map(r => r.vendor)).size, rr.length]; };
    const x = f(A), y = f(B), lab = [t('POs placed'), t('Order lines'), t('Pieces ordered'), t('Metres ordered'), t('Vendors used'), t('Receipt entries')];
    const chg = (p, q) => { const d = q ? Math.round((p - q) / q * 100) : 0; return `<span class="pill ${d > 0 ? 'pg' : d < 0 ? 'pw' : 'pn'}">${d > 0 ? '+' : ''}${d}%</span>`; };
    return `<div class="sh"><h2>${t('Compare periods')}</h2><span>${t('This month')} / ${t('Last month')}</span></div><div class="scrollx"><table class="tbl"><thead><tr><th>${t('Measure')}</th><th class="n">${t('This month')}</th><th class="n">${t('Last month')}</th><th>${t('Change')}</th></tr></thead><tbody>${lab.map((l, i) => `<tr><td class="b">${l}</td><td class="n b">${NUM(x[i])}</td><td class="n">${NUM(y[i])}</td><td>${chg(x[i], y[i])}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function rateTrend() {
    const a = RAW.filter(fmatch).filter(r => r.priced); const g = {}; a.forEach(r => { const k = (r.item || '—') + '|' + r.vendor + '|' + r.u; (g[k] = g[k] || []).push(r); });
    const arr = Object.values(g).map(l => { const s2 = l.slice().sort((p, q) => (p.pod || 0) - (q.pod || 0)); const rs = l.map(r => +r.rate); return { it: l[0].item || '—', v: l[0].vendor, u: l[0].u, n: l.length, min: Math.min(...rs), max: Math.max(...rs), first: +s2[0].rate, last: +s2[s2.length - 1].rate }; }).map(x => { x.d = x.first ? Math.round((x.last - x.first) / x.first * 100) : 0; return x; }).sort((p, q) => Math.abs(q.d) - Math.abs(p.d) || ('' + p.it).localeCompare('' + q.it) || (p.min - q.min));
    return `<div class="sh"><h2>${t('Rate trend')}</h2><span>${arr.length} ${t('lines')} · ${new Set(arr.map(x => x.it)).size} ${t('items with a rate')}</span></div><div class="scrollx"><table class="tbl"><thead><tr><th>${t('Item')}</th><th>${t('Vendor')}</th><th>${t('UOM')}</th><th class="n">${t('Lines')}</th><th class="n">${t('Lowest')}</th><th class="n">${t('Highest')}</th><th class="n">${t('First')}</th><th class="n">${t('Latest')}</th><th>${t('Change')}</th></tr></thead><tbody>${arr.map(x => `<tr><td class="b">${esc(x.it)}</td><td>${esc(x.v)}</td><td>${x.u === 'MTR' ? t('Mtr') : t('Pcs')}</td><td class="n">${x.n}</td><td class="n">${INR(x.min)}</td><td class="n">${INR(x.max)}</td><td class="n">${INR(x.first)}</td><td class="n">${INR(x.last)}</td><td><span class="pill ${x.d > 0 ? 'pb' : x.d < 0 ? 'pg' : 'pn'}">${x.d > 0 ? '▲ +' : x.d < 0 ? '▼ ' : ''}${x.d}%</span></td></tr>`).join('') || none(9)}</tbody></table></div><p class="note">${t('A rate is compared only with the same vendor and the same unit.')}</p>`;
  }

  function fabcover() {
    const head = `<div class="sh"><h2>${t('Fabric cover')}</h2><span>${t('fabric in hand against how fast it is used')}</span></div>`;
    const F = ALL.fab, U = ALL.fabuse; if (!F || !F.items) return head + `<p class="note">${t('Fabric stock could not be loaded.')}</p>`;
    const want = UNIT === 'MTR' ? 'MTR' : 'PCS', use = {}; ((U && U.items) || []).forEach(x => { use[x.k + '|' + x.uom] = +x.q || 0; });
    const days = Math.max(7, Math.min(60, U && U.first ? Math.round((new Date(TODAY) - new Date(U.first)) / 86400000) : 60));
    const q = FILTQ.trim().toLowerCase();
    let l = F.items.filter(x => (x.uom === want || (want === 'PCS' && x.uom === 'SETS')) && (!q || ((x.code || '') + ' ' + x.name).toLowerCase().includes(q))).map(x => { const wk = (use[x.k + '|' + x.uom] || 0) / (days / 7); const cov = wk > 0 && x.left > 0 ? x.left / wk : null; return { x, wk, cov, st: x.left < 0 ? 0 : wk > 0 && x.left / wk < 2 ? 1 : wk <= 0 ? 3 : 2 }; });
    l.sort((a, b) => SORTK === 'vendor' ? a.x.name.localeCompare(b.x.name) : SORTK === 'ord' ? b.x.onOrder - a.x.onOrder : (a.st - b.st) || ((a.cov == null ? 1e9 : a.cov) - (b.cov == null ? 1e9 : b.cov)));
    const pill = r => r.st === 0 ? `<span class="pill pb">${t('check entries')}</span>` : r.st === 1 ? `<span class="pill pw">${t('low')}</span>` : r.st === 3 ? `<span class="pill pn">${t('not used lately')}</span>` : `<span class="pill pg">${t('enough')}</span>`;
    const uwd = want === 'MTR' ? t('metres') : t('pcs'); const c = k => l.filter(r => r.st === k).length;
    return head + `<div class="kpis">${kpiB(t('In hand'), NUM(sum(l.filter(r => r.x.left > 0), r => r.x.left)), uwd)}${kpiB(t('On order'), NUM(sum(l, r => r.x.onOrder)), uwd)}${kpiB(t('Low'), c(1), t('fabrics under 2 weeks'), c(1) ? 'warn' : '')}${kpiB(t('Check entries'), c(0), t('given more than received'), c(0) ? 'bad' : '')}</div><div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Fabric')}</th><th class="n">${t('Received')}</th><th class="n">${t('Given out')}</th><th class="n">${t('In hand')}</th><th class="n">${t('On order')}</th><th class="n">${t('Used per week')}</th><th class="n">${t('Weeks of cover')}</th><th>${t('Status')}</th></tr></thead><tbody>${l.map(r => `<tr><td class="b">${r.x.code ? esc(r.x.code) + ' · ' : ''}${esc(r.x.name)}</td><td class="n">${NUM(r.x.rec - r.x.ret)}</td><td class="n">${NUM(r.x.used)}</td><td class="n b"${r.x.left < 0 ? ' style="color:var(--bad)"' : ''}>${NUM(r.x.left)}</td><td class="n">${r.x.onOrder ? NUM(r.x.onOrder) : '—'}</td><td class="n">${r.wk ? NUM(Math.round(r.wk * 10) / 10) : '—'}</td><td class="n b">${r.cov == null ? '—' : NUM(Math.round(r.cov * 10) / 10)}</td><td>${pill(r)}</td></tr>`).join('') || none(8)}</tbody></table></div><p class="note">${t('Used per week = average since')} ${fmtD(new Date(new Date(TODAY) - days * 86400000))}.</p>`;
  }
  // ---- new reports (24 Dec) ----
  function poage() {
    const p = rows().filter(r => r.pend > 0), bk = r => r.lateDays == null ? 0 : r.lateDays <= 0 ? 1 : r.lateDays <= 15 ? 2 : r.lateDays <= 30 ? 3 : r.lateDays <= 60 ? 4 : 5, g = {};
    p.forEach(r => { const a = (g[r.vendor] = g[r.vendor] || [0, 0, 0, 0, 0, 0]); a[bk(r)] += r.pend; });
    const arr = Object.entries(g).map(([v, a]) => ({ v, a, tot: sum(a, x => x), past: a[2] + a[3] + a[4] + a[5] })).sort((x, y) => SORTK === 'vendor' ? x.v.localeCompare(y.v) : y.past - x.past || y.tot - x.tot), T = i => sum(arr, x => x.a[i]);
    const cell = (v, i) => `<td class="n"${v && i >= 2 ? ` style="color:var(--${i >= 4 ? 'bad' : 'warn'});font-weight:700"` : ''}>${v ? NUM(v) : ''}</td>`;
    return `<div class="sh"><h2>${t('PO ageing boxes')}</h2><span>${t('pending by days past the expected date')} · ${unitWord()}</span></div><div class="kpis">${kpiB(t('Pending'), NUM(sum(arr, x => x.tot)), unitWord())}${kpiB(t('Past the date'), NUM(sum(arr, x => x.past)), unitWord(), 'warn')}${kpiB(t('Over 30 days'), NUM(T(4) + T(5)), unitWord(), T(4) + T(5) ? 'bad' : '')}${kpiB(t('No date'), NUM(T(0)), unitWord())}</div><div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Vendor')}</th><th class="n">${t('No date')}</th><th class="n">${t('Not due yet')}</th><th class="n">${t('1–15 days')}</th><th class="n">${t('16–30 days')}</th><th class="n">${t('31–60 days')}</th><th class="n">${t('Over 60 days')}</th><th class="n">${t('Total')}</th></tr></thead><tbody>${arr.map(x => `<tr><td class="b">${lk('ven', x.v)}</td>${x.a.map(cell).join('')}<td class="n b">${NUM(x.tot)}</td></tr>`).join('') || none(8)}${arr.length ? `<tr style="background:var(--ivory,#F6F2E8)"><td class="b">${t('Total')}</td>${[0, 1, 2, 3, 4, 5].map(i => `<td class="n b">${T(i) ? NUM(T(i)) : ''}</td>`).join('')}<td class="n b">${NUM(sum(arr, x => x.tot))}</td></tr>` : ''}</tbody></table></div><p class="note">${t('Late = past the expected date on the PO.')}</p>`;
  }
  function idle() {
    const head = `<div class="sh"><h2>${t('Fabric lying idle')}</h2><span>${t('received and not yet given to production')}</span></div>`;
    const F = ALL.fab; if (!F || !F.items) return head + `<p class="note">${t('Fabric stock could not be loaded.')}</p>`;
    const want = UNIT === 'MTR' ? 'MTR' : 'PCS', q = FILTQ.trim().toLowerCase(), lastIn = {}; REC.forEach(r => { if (isShort(r)) return; const k = String(r.item || '').toUpperCase(), d = String(r.date || '').slice(0, 10); if (d && (!lastIn[k] || d > lastIn[k])) lastIn[k] = d; });
    const l = F.items.filter(x => x.left > 0 && (x.uom === want || (want === 'PCS' && x.uom === 'SETS')) && (!q || ((x.code || '') + ' ' + x.name).toLowerCase().includes(q))).map(x => { const d = [x.k].concat(x.names || []).map(n => lastIn[String(n || '').toUpperCase()]).filter(Boolean).sort().pop() || ''; return { x, d, days: d ? days(new Date(TODAY), new Date(d)) : null }; }).sort((a, b) => SORTK === 'vendor' ? a.x.name.localeCompare(b.x.name) : (b.days == null ? -1 : b.days) - (a.days == null ? -1 : a.days) || b.x.left - a.x.left);
    const uwd = want === 'MTR' ? t('metres') : t('pcs'), neg = F.items.filter(x => x.left < 0 && (x.uom === want || (want === 'PCS' && x.uom === 'SETS'))).length, noU = F.items.filter(x => x.left > 0 && !['MTR', 'PCS', 'SETS'].includes(x.uom)).length;
    return head + `<div class="kpis">${kpiB(t('Fabrics in hand'), l.length, '')}${kpiB(t('In hand'), NUM(sum(l, r => r.x.left)), uwd)}${kpiB(t('Also on order'), l.filter(r => r.x.onOrder > 0).length, t('fabrics'), l.some(r => r.x.onOrder > 0) ? 'warn' : '')}${kpiB(t('Check entries'), neg, t('given more than received'), neg ? 'bad' : '')}</div><div class="scrollx" style="margin-top:14px"><table class="tbl"><thead><tr><th>${t('Fabric')}</th><th class="n">${t('Received')}</th><th class="n">${t('Given out')}</th><th class="n">${t('In hand')}</th><th class="n">${t('On order')}</th><th>${t('Last received')}</th><th class="n">${t('Days lying')}</th></tr></thead><tbody>${l.map(r => `<tr><td class="b">${r.x.code ? esc(r.x.code) + ' · ' : ''}${esc(r.x.name)}</td><td class="n">${NUM(r.x.rec - r.x.ret)}</td><td class="n">${NUM(r.x.used)}</td><td class="n b" style="color:var(--accent)">${NUM(r.x.left)}</td><td class="n">${r.x.onOrder ? NUM(r.x.onOrder) : ''}</td><td>${r.d ? fmtD(new Date(r.d)) : ''}</td><td class="n b">${r.days == null ? '' : r.days}</td></tr>`).join('') || none(7)}</tbody></table></div><p class="note">${t('Days lying = days since this fabric was last received. Fabric in hand with more on order is the first to question.')}</p>${noU ? `<p class="note" style="color:var(--bad)">${noU} ${t('fabrics in hand have no unit (pieces or metres) and are not listed. To fix in the item list.')}</p>` : ''}`;
  }
  const R = { received, pendall: pendingAll, poage, idle, fabcover, attn, vstmt, dcard, cmp: cmpRep, ratetrend: rateTrend, over, vendor: byVendor, design: byDesign, split, risk, due, delivered, detailTab: detail, receipts, quality, unitlot, staff, gaps, trend, closures, money };

  // ---- grouped two-tier nav ----
  // 12 tabs, one subject each (Ankit 26 Dec 2026: one report, one tab). Stage 1: the old reports sit under their new tab; they are merged into one table tab by tab.
  const GROUPS = [[t('Overview'), ['over', 'unitlot', 'cmp']], [t('Pending and overdue'), ['pendall', 'due', 'poage', 'attn']], [t('Received'), ['received', 'delivered', 'receipts']], [t('By vendor'), ['vendor', 'vstmt']], [t('By design'), ['design', 'dcard', 'detailTab']], [t('Sourcing'), ['split', 'risk']], [t('Issues'), ['quality']], [t('Closed POs'), ['closures']], [t('PO to complete'), ['gaps']], [t('Fabric stock'), ['fabcover', 'idle']], [t('Rates and money'), ['money', 'ratetrend']], [t('Activity'), ['trend', 'staff']]]
    .filter(([, ids]) => (CAN.rates || !ids.includes('money')) && (CAN.vendors || (!ids.includes('vendor') && !ids.includes('split'))))
    .map(([n, ids]) => [n, CAN.vendors ? ids : ids.filter(k => k !== 'poage')]);   // a tab the user's ticks do not cover is not drawn
  const LBLEN = { received: 'All goods received', pendall: 'Pending list', poage: 'PO ageing boxes', idle: 'Fabric lying idle', fabcover: 'Fabric stock', attn: 'Needs attention', vstmt: 'Vendor statement', dcard: 'Design card', cmp: 'Compare periods', ratetrend: 'Rate trend', over: 'Overview', unitlot: 'By unit & lot', vendor: 'Vendor scorecard', design: 'Design-wise', split: 'Split sourcing', risk: 'Single-source risk', due: 'Due', delivered: 'Delivered', receipts: 'Receipts', quality: 'Issues', unitlot2: '', staff: 'Staff work', detailTab: 'Detailed', money: 'Rates & money', gaps: 'Data gaps', trend: 'Order trend', closures: 'Closures' };
  const LBL = Object.fromEntries(Object.entries(LBLEN).map(([k, v]) => [k, v ? t(v) : v]));

  // ---- scaffold (authored here; scoped in .rpf; Ruh logo + no mock wording) ----
  root.innerHTML = `<div class="rpf">
    <div class="bar"><div class="in">
      <div class="brand"><img src="./ruh-logo.png" alt="Ruh" style="width:30px;height:30px;border-radius:7px;object-fit:cover;display:block"><div><b>${t('Ruh · Purchase Order')}</b><small>${t('Reports')}</small></div></div>
      <div class="actions">
        <button class="btn" id="rpfExcel">⬇ <span class="lbl">${t('Excel')}</span></button>
        <button class="btn p" id="rpfPdf">⎙ <span class="lbl">${t('PDF')}</span></button>
      </div>
    </div></div>
    <div class="wrap">
      <div class="hero"><h1 class="rhead">${t('Purchase Reports')}</h1><p id="heroP"></p></div>
      <div class="controls">
        <label id="lotBw" class="cl" style="display:none;gap:6px;align-items:center;min-height:36px"><input type="checkbox" id="lotB"> ${t('Count pieces as garment lots')}</label>
        <div class="seg" id="segUnit" style="display:none"><button data-u="PCS" class="on">${t('Pieces')}</button><button data-u="MTR">${t('Metres')}</button><button data-u="LOT">${t('Lot')}</button></div>
        <div class="seg" id="segView"><button data-v="con" class="on">${t('Concentrated')}</button><button data-v="det">${t('Detailed')}</button></div>
        <span class="cl" id="dateLbl"></span>
      </div>
      <div class="tabs" id="groups"></div>
      <div class="subtabs" id="subtabs"></div>
      <div class="controls" id="filterbar">
        <select id="fVendor" class="sel"><option value="">${t('All vendors')}</option></select>
        <input id="fSearch" class="inp" placeholder="${t('Search design / colour / item / PO')}">
        <select id="fSort" class="sel"><option value="pend">${t('Sort: Pending ↓')}</option><option value="ord">${t('Sort: Ordered ↓')}</option><option value="date">${t('Sort: PO date ↓')}</option><option value="vendor">${t('Sort: Vendor A–Z')}</option><option value="late">${t('Sort: Most late ↓')}</option></select>
        <span class="cl">${t('PO date')}</span><input type="date" id="fFrom" class="sel dt"><span class="cl">${t('to')}</span><input type="date" id="fTo" class="sel dt">
        <button class="btn" id="fMonth">${t('This month')}</button><button class="btn" id="f3m">${t('Last 3 months')}</button>
        <select id="fStatus" class="sel"><option value="">${t('All status')}</option><option value="pend">${t('Pending')}</option><option value="late">${t('Late')}</option><option value="part">${t('Part received')}</option><option value="recd">${t('Received')}</option><option value="wait">${t('Waiting for acceptance')}</option><option value="closed">${t('Closed')}</option></select>
        <button class="btn" id="fMoreBtn">☰ ${t('Filters')}</button>
        <button class="btn" id="fClear">${t('Clear')}</button>
        <span id="fMore" style="display:none;flex-basis:100%;gap:8px;align-items:center;flex-wrap:wrap"><span class="cl">${t('Expected date')}</span><input type="date" id="fExA" class="sel dt"><span class="cl">${t('to')}</span><input type="date" id="fExB" class="sel dt"><label class="cl" style="display:inline-flex;gap:6px;align-items:center;min-height:36px"><input type="checkbox" id="fLate"> ${t('Only late')}</label><label class="cl" style="display:inline-flex;gap:6px;align-items:center;min-height:36px"><input type="checkbox" id="fWait"> ${t('Only waiting for acceptance')}</label><label class="cl" style="display:inline-flex;gap:6px;align-items:center;min-height:36px"><input type="checkbox" id="fIss"> ${t('Only with issue')}</label><select id="fDes" class="sel"><option value="">${t('All designs')}</option></select><select id="fCol" class="sel"><option value="">${t('All colours')}</option></select><select id="fItm" class="sel"><option value="">${t('All fabrics / items')}</option></select><select id="fUn" class="sel"><option value="">${t('All units')}</option><option value="PCS">${t('Pieces')}</option><option value="MTR">${t('Metres')}</option><option value="NONE">${t('No unit set')}</option></select><select id="fBy" class="sel"><option value="">${t('Entered by: all')}</option></select></span>
        <select id="svPick" class="sel"></select><button class="btn" id="svSave">★ ${t('Save this view')}</button><button class="btn" id="svDel" title="${t('Remove saved view')}">✕</button>
        <span id="svNew" style="display:none"><input id="svName" class="inp" maxlength="30" placeholder="${t('Name of this view')}"><button class="btn p" id="svOk">${t('Save')}</button></span>
      </div>
      <style>.rpf .fprint{display:none}@media print{.rpf .fprint{display:block;font-size:11px;color:var(--mute,#56645F);margin:0 0 8px;padding:4px 0;border-bottom:1px solid var(--edge,#DCD9CA)}.rpf .dueprint ~ .fprint,.rpf .fprint:has(~ .dueprint){display:none}}</style>
      <div id="fChips" class="noprint" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px;font-size:13px"></div>
      <section id="s_over" class="on"></section><section id="s_received"></section><section id="s_pendall"></section><section id="s_poage"></section><section id="s_idle"></section><section id="s_attn"></section><section id="s_vstmt"></section><section id="s_dcard"></section><section id="s_cmp"></section><section id="s_ratetrend"></section><section id="s_fabcover"></section><section id="s_vendor"></section><section id="s_design"></section><section id="s_split"></section><section id="s_risk"></section><section id="s_due"></section><section id="s_delivered"></section><section id="s_detailTab"></section><section id="s_receipts"></section><section id="s_quality"></section><section id="s_unitlot"></section><section id="s_staff"></section><section id="s_gaps"></section><section id="s_trend"></section><section id="s_closures"></section><section id="s_money"></section>
      <div class="foot"><span>${t('Ruh · SHREE BALAJI — Purchase Reports.')}</span></div>
    </div>
    <div class="toast" id="toast"></div>
  </div>`;

  const $ = sel => root.querySelector(sel);
  const $$ = sel => root.querySelectorAll(sel);

  // ---- render + binds ----
  let OPENALL = null;   // format A blocks: null = by itself (open when a search or filter is on, or 3 vendors or fewer), true / false = the person's choice
  let OPENV = false, OPENSIG = '';
  let GRPBY = CAN.vendors ? 'vendor' : 'design';   // format A on screen: blocks by vendor (default) or by design; print stays vendor-wise
  let FLINE = '';   // the filters now on, in words: printed under the title and written on top of the Excel file
  // TIDY FRAME: the same controls, moved so the report shows on the first screen. Ids stay, so every handler keeps working.
  function tidyFrame() {
    const fm = $('#fMore'), fb = $('#filterbar'), hero = $('.hero'), act = $('.bar .actions'); if (!fm || !fb) return;
    const row = (label, els) => { const e = els.filter(Boolean); if (!e.length) return; const d = document.createElement('div'); d.className = 'frow'; if (label) { const l = document.createElement('span'); l.className = 'cl flab'; l.textContent = label; d.appendChild(l); } e.forEach(x => d.appendChild(x)); return d; };
    const kids = [...fm.children], ctl = $('.wrap > .controls:not(#filterbar)');
    const lone = [...fb.children].filter(x => x !== fm && x.id !== 'fSearch' && x.id !== 'fMoreBtn' && x.id !== 'fClear');
    const pick = id => lone.find(x => x.id === id), dates = lone.filter(x => x.id === 'fFrom' || x.id === 'fTo' || x.id === 'fMonth' || x.id === 'f3m' || (x.classList.contains('cl') && !x.id));
    const used = new Set([pick('fVendor'), pick('fStatus'), pick('fSort'), ...dates]);
    const rows = [row(t('Vendor / status'), [pick('fVendor'), pick('fStatus'), pick('fSort')]), row('', dates), row('', kids), row(t('Saved views'), lone.filter(x => !used.has(x))), row(t('View'), ctl ? [...ctl.children] : [])].filter(Boolean);
    fm.textContent = ''; rows.forEach(r => fm.appendChild(r)); if (ctl) ctl.remove();
    const hp = $('#heroP'); if (hp) { hp.className = 'cl'; fm.appendChild(hp); }
    if (hero && act) { act.classList.add('noprint'); hero.appendChild(act); }
    if (hero && !hero.querySelector('.plogo')) { const im = document.createElement('img'); im.className = 'plogo'; im.src = './ruh-logo.png'; im.alt = 'Ruh'; hero.insertBefore(im, hero.firstChild); }   // Ruh logo on every printed report (the screen bar that carried it does not print)
    $('.rpf').classList.add('tidy');
  }
  // FORMAT A for the line reports (Ankit 27 Dec 2026 "make format A the standard format for every report where suitable"):
  // the report still makes its own flat table; this turns it into one block per vendor, with the leading columns written once.
  // n = columns the flat table must have · g = the Vendor column (null = one vendor only) · o = column order in the block ·
  // m = how many leading columns are written once · s = columns to total (only where one unit is on screen) · h = columns tucked away on a phone
  const FMTA = {
    attn: { n: 6, g: 4, o: [0, 1, 2, 3, 5], m: 1, s: [2] },
    received: { n: 16, g: 4, o: [1, 0, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 2, 15], m: 4, h: [0, 3, 8, 9, 11, 12, 13, 2, 15] },
    delivered: { n: 10, g: 1, o: [2, 0, 3, 4, 5, 6, 7, 8, 9], m: 3, s: [5, 6], h: [5, 8] },
    receipts: { n: 11, g: 2, o: [7, 0, 1, 3, 4, 5, 6, 9, 8, 10], m: 4, h: [0, 1, 8, 10] },
    vstmt: { n: 7, g: null, o: [0, 3, 1, 2, 4, 5, 6], m: 3, s: [4], h: [3, 5] },
    quality: { n: 12, g: 1, o: [2, 3, 4, 0, 5, 6, 7, 8, 9, 10, 11], m: 2, h: [0, 5, 6, 7, 11] },
    closures: { n: 6, g: 1, o: [0, 2, 3, 4, 5], m: 1 },
    gaps: { n: 5, g: 1, o: [2, 0, 3, 4], m: 2 },
    dcard: { n: 10, g: 4, o: [3, 1, 2, 5, 6, 7, 8, 9], m: 2, h: [8] },                       // Design card: one design, a block per vendor, PO and colour written once
    money: { n: 6, g: 1, o: [2, 0, 3, 4, 5], m: 2 },                                          // Rates and money: rate differences, a block per vendor
    // ratetrend is left as one flat table: 25 items, most with one vendor - blocks would hide the rates behind taps
  };
  function toFormatA(sec, cfg) {
    const txt = c => (c.textContent || '').replace(/\s+/g, ' ').trim(), num = c => { const m = txt(c).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : 0; };
    let made = 0;
    [...sec.querySelectorAll('table.tbl')].forEach(tb => {
      if (!tb.tHead || !tb.tBodies[0] || tb.closest('details:not(.ublock)')) return; const hc = [...tb.tHead.rows[0].cells]; if (hc.length !== cfg.n) return;
      if (cfg.g != null && txt(hc[cfg.g]) !== t(cfg.gh || 'Vendor')) return;
      const rows = [...tb.tBodies[0].rows].filter(r => r.cells.length === cfg.n); if (!rows.length) return;
      const groups = new Map(); rows.forEach(r => { const k = cfg.g != null ? txt(r.cells[cfg.g]) || '—' : ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
      const ord = cfg.o, M = cfg.m, hide = new Set(cfg.h || []), sums = new Set(cfg.s || []);
      const cls = i => ((hc[i].classList.contains('n') ? 'n ' : '') + (hide.has(i) ? 'x-h' : '')).trim();
      const head = '<thead><tr>' + ord.map(i => `<th class="${cls(i)}">${hc[i].innerHTML}</th>`).join('') + '</tr></thead>';
      const keyOf = (r, d) => ord.slice(0, d + 1).map(i => txt(r.cells[i])).join('\u0001');
      const open = OPENALL != null ? OPENALL : !!(FILTQ || FILTV || moreOn() || groups.size <= 3);
      const block = (name, rs) => {
        const first = new Map(); rs.forEach((r, x) => { for (let d = 0; d < M; d++) { const k = d + ':' + keyOf(r, d); if (!first.has(k)) first.set(k, x); } });
        const sorted = rs.slice().sort((a, b) => { for (let d = 0; d < M; d++) { const x = first.get(d + ':' + keyOf(a, d)), y = first.get(d + ':' + keyOf(b, d)); if (x !== y) return x - y; } return 0; });
        let body = ''; sorted.forEach((r, ri) => { let tds = '', top = false;
          ord.forEach((i, pos) => { const c = r.cells[i];
            if (pos < M) { const k = keyOf(r, pos); if (ri > 0 && keyOf(sorted[ri - 1], pos) === k) return; let span = 1; while (ri + span < sorted.length && keyOf(sorted[ri + span], pos) === k) span++; if (pos === 0) top = true; tds += `<td class="${((pos === 0 ? 'd ' : '') + cls(i)).trim()}" rowspan="${span}">${c.innerHTML}</td>`; }
            else tds += `<td class="${cls(i)}">${c.innerHTML}</td>`; });
          body += `<tr class="${top ? 'f' : 'c'}">${tds}</tr>`; });
        const fs = ord.findIndex(i => sums.has(i)), tot = sums.size && fs > 0 ? `<tr class="tt"><td colspan="${fs}">${name ? esc(name) + ' ' : ''}${t('total')}</td>` + ord.slice(fs).map(i => `<td class="${cls(i)}">${sums.has(i) ? NUM(Math.round(sum(rs, r => num(r.cells[i])) * 100) / 100) : ''}</td>`).join('') + '</tr>' : '';
        const right = [...sums].map(i => `${NUM(Math.round(sum(rs, r => num(r.cells[i])) * 100) / 100)} ${txt(hc[i]).toLowerCase()}`).join(' · ');
        const table = `<div class="scrollx"><table class="dp-t">${head}<tbody>${body}${tot}</tbody></table></div>`;
        return cfg.g == null ? `<div class="dpa">${table}</div>` : `<details class="dpa"${open ? ' open' : ''}><summary class="dp-v"><b>${esc(name)}</b><span>${rs.length} ${t(rs.length === 1 ? 'line' : 'lines')}</span>${right ? `<em>${right}</em>` : ''}</summary>${table}</details>`;
      };
      const w = document.createElement('div'); w.className = 'duea prt';
      w.innerHTML = (cfg.g != null && groups.size > 1 ? `<div class="controls" style="margin:6px 0 0"><button class="btn dpaAll">${t(open ? 'Close all' : 'Open all')}</button><span class="cl">${NUM(groups.size)} ${t(cfg.gw || 'vendors')} · ${t('tap a line to open')}</span></div>` : '') + [...groups].map(([k, rs]) => block(k, rs)).join('');
      w.querySelectorAll('.dpaAll').forEach(b => { b.onclick = () => { OPENALL = !open; render(); }; });
      (tb.parentElement && tb.parentElement.classList.contains('scrollx') && tb.parentElement.children.length === 1 ? tb.parentElement : tb).replaceWith(w); made++;
    });
    return made;
  }
  function drawChips() {
    const box = $('#fChips'); if (!box) return; const N = RAW.length, n = RAW.filter(fmatch).length, c = [];
    const stN = { pend: 'Pending', late: 'Late', part: 'Part received', recd: 'Received', wait: 'Waiting for acceptance', closed: 'Closed' };
    if (FILTQ) c.push(['q', `${t('Search')}: ${esc(FILTQ)}`]); if (FILTV) c.push(['v', esc(FILTV)]); if (FST) c.push(['st', t(stN[FST])]);
    if (FROM || TO) c.push(['pd', `${t('PO date')} ${FROM ? fmtD(D(FROM)) : '…'} – ${TO ? fmtD(D(TO)) : '…'}`]); if (EXA || EXB) c.push(['ex', `${t('Expected date')} ${EXA ? fmtD(D(EXA)) : '…'} – ${EXB ? fmtD(D(EXB)) : '…'}`]);
    if (FLATE) c.push(['late', t('Only late')]); if (FWAIT) c.push(['wait', t('Only waiting for acceptance')]);
    if (MF.iss) c.push(['iss', t('Only with issue')]); if (MF.des) c.push(['des', '#' + esc(MF.des)]); if (MF.col) c.push(['col', esc(MF.col)]); if (MF.itm) c.push(['itm', esc(MF.itm)]); if (MF.un) c.push(['un', t(MF.un === 'PCS' ? 'Pieces' : MF.un === 'MTR' ? 'Metres' : 'No unit set')]); if (MF.by) c.push(['by', `${t('By')}: ${esc(MF.by)}`]);
    FLINE = c.length ? c.map(x => String(x[1]).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")).join(' · ') + ` · ${n} / ${N} ${t('lines')}` : '';
    { const fc = $('#fClear'); if (fc && $('.rpf').classList.contains('tidy')) fc.style.display = c.length || SORTK !== 'pend' ? '' : 'none'; }   // Clear shows only when there is something to clear
    box.innerHTML = c.length ? `<b id="fCount">${L() === 'hi' ? `${N} में से ${n} लाइन` : L() === 'bn' ? `${N}-এর মধ্যে ${n} লাইন` : `${n} of ${N} lines`}</b>` + c.map(([k, x]) => `<button class="btn" data-chip="${k}" style="min-height:32px;padding:4px 10px;border-radius:16px">${x} ✕</button>`).join('') : '';
    box.querySelectorAll('[data-chip]').forEach(b => { b.onclick = () => { const k = b.dataset.chip, set = (id, v) => { const e = $(id); if (e) { if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };
      if (k === 'q') { FILTQ = ''; set('#fSearch', ''); } else if (k === 'v') { FILTV = ''; set('#fVendor', ''); } else if (k === 'st') { FST = ''; set('#fStatus', ''); } else if (k === 'pd') { FROM = ''; TO = ''; set('#fFrom', ''); set('#fTo', ''); } else if (k === 'ex') { EXA = ''; EXB = ''; set('#fExA', ''); set('#fExB', ''); } else if (k === 'late') { FLATE = false; set('#fLate', false); } else if (k === 'wait') { FWAIT = false; set('#fWait', false); } else if (k === 'iss') { MF.iss = false; set('#fIss', false); } else if (MF[k] !== undefined) { MF[k] = ''; set({ des: '#fDes', col: '#fCol', itm: '#fItm', un: '#fUn', by: '#fBy' }[k], ''); }
      render(); }; });
  }
  // A user without the vendors tick gets every name as '—' from the server: boxes, columns and rows that only count or list vendors are taken off the page.
  function tickTidy() {
    const sec = $('#s_' + CUR); if (!sec || CAN.vendors) return;
    const VW = [t('Vendor'), t('Vendors'), t('Vendors used')], VC = [t('Top vendors — pending'), t('Received by vendor')], is = (e, list) => !!e && list.includes(e.textContent.trim());
    sec.querySelectorAll('.card').forEach(c => { if (is(c.querySelector('h3'), VC)) c.remove(); });
    sec.querySelectorAll('.kpi').forEach(k => { if (is(k.querySelector('.k'), VW)) k.remove(); });
    sec.querySelectorAll('tbody tr').forEach(r => { if (is(r.children[0], VW)) r.remove(); });
    sec.querySelectorAll('p.note').forEach(n => { if (n.textContent.trim() === t('Most designs come from a single vendor — see Single-source risk. The cross-analysis is richer at fabric level, where the same fabric goes to several vendors.')) n.remove(); });
    sec.querySelectorAll('table').forEach(tb => { const hs = [...tb.querySelectorAll('thead tr:last-child th')], rows = [...tb.querySelectorAll('tbody tr, tfoot tr')];
      if (!rows.every(r => r.children.length === hs.length && [...r.children].every(c => c.colSpan === 1 && c.rowSpan === 1))) return;   // only plain tables: a merged cell would shift the columns
      for (let i = hs.length - 1; i > 0; i--) if (VW.includes(hs[i].textContent.trim())) { hs[i].remove(); rows.forEach(r => r.children[i].remove()); } });
  }
  function render() {
    linkSet();
    { const sig = [CUR, FILTQ, FILTV, FROM, TO, FST, EXA, EXB, FLATE, FWAIT, JSON.stringify(MF)].join('|'); if (sig !== OPENSIG) { OPENSIG = sig; OPENALL = null; } }   // a new report, search or filter: blocks go back to opening by themselves
    $$('section').forEach(x => { if (x.id !== 's_' + CUR && x.firstChild) x.innerHTML = ''; });   // only the report on screen is kept in the page (lighter, and nothing stale is printed or exported)
    if (ALLU && UNIT_ON[CUR]) {   // one block per unit that has lines for this search; a line with no unit gets its own red block
      let fa = RAW.filter(fmatch);
      if (CUR === 'vstmt') { const pa = fa.filter(r => r.pend > 0), c = {}; pa.forEach(r => { c[r.vendor] = (c[r.vendor] || 0) + (odl(r) ? 1000 : 1); }); if (!(SELV && c[SELV])) SELV = Object.keys(c).sort().sort((a, b) => c[b] - c[a])[0] || ''; fa = pa.filter(r => r.vendor === SELV); }   // one vendor's statement: only the units that vendor has
      const has = { PCS: fa.filter(r => r.u === 'PCS').length, MTR: fa.filter(r => r.u === 'MTR').length }; has.NONE = fa.length - has.PCS - has.MTR;
      const us = ['PCS', 'MTR', 'NONE'].filter(u => has[u] && !(u === 'NONE' && (CUR === 'fabcover' || CUR === 'idle'))),   // fabric stock is kept in pieces and metres only
      nm = { PCS: LOTB ? 'Pieces (garment lots)' : 'Pieces', MTR: 'Metres', NONE: 'No unit set' };
      if (!us.length) { UNIT = 'PCS'; $('#s_' + CUR).innerHTML = R[CUR](); }
      else { $('#s_' + CUR).innerHTML = us.map(u => { UNIT = u === 'PCS' && LOTB ? 'LOT' : u; return `<details class="ublock" data-un="${UNIT}"${u === us[0] || FILTQ || FILTV || moreOn() ? ' open' : ''}><summary class="uhead" style="cursor:pointer;list-style:none;display:flex;gap:8px;align-items:baseline;margin:${u === us[0] ? '0' : '10px'} 0 10px;padding:8px 12px;border-radius:10px;background:${u === 'NONE' ? '#F8E6E3' : '#F6F2E8'};border-left:4px solid ${u === 'NONE' ? '#A8322A' : '#0F3B33'}"><b style="font-size:16px">${t(nm[u])}</b><span style="opacity:.75;font-size:13px">${has[u]} ${t('lines')}</span>${u === 'NONE' ? `<span style="color:var(--red,#A8322A);font-size:13px">${t('Set the unit on these PO lines')}</span>` : ''}<span class="noprint" style="margin-left:auto;font-size:12px;opacity:.7">${t('tap to open or close')}</span></summary>${R[CUR]()}</details>`; }).join(''); UNIT = us[0] === 'PCS' && LOTB ? 'LOT' : us[0]; }
      { const dp = [...$$('#s_' + CUR + ' .ublock .dueprint')]; if (dp.length) { $('#s_' + CUR).prepend(dp[0]); dp.slice(1).forEach(e => e.remove()); } }   // the compact Due print already holds every unit: one copy, at the top of the tab
      const pw = $('#lotBw'); if (pw) pw.style.display = has.PCS ? 'inline-flex' : 'none';
    } else { $('#s_' + CUR).innerHTML = R[CUR](); const pw = $('#lotBw'); if (pw) pw.style.display = 'none'; }
    if (FMTA[CUR]) toFormatA($('#s_' + CUR), FMTA[CUR]);
    { const su = $('#segUnit'); if (su) su.style.display = !ALLU && UNIT_ON[CUR] ? '' : 'none'; const so = $('#fSort'); if (so) so.style.display = SORT_ON[CUR] ? '' : 'none'; }   // a control is on screen only where it changes the report
    { const oa = $('#s_' + CUR + ' #dpaAll'); if (oa) oa.onclick = () => { OPENALL = !OPENV; render(); }; }
    drawChips();
    if (FLINE) $('#s_' + CUR).insertAdjacentHTML('afterbegin', `<div class="fprint">${t('Filters')}: ${esc(FLINE)}</div>`);
    {   // the Pieces / Metres / Lot switch shows how many lines each holds for the current search, and an empty view says where the goods are
      const fa = RAW.filter(fmatch), nP = fa.filter(r => r.u === 'PCS'), nM = fa.filter(r => r.u === 'MTR'), cnt = { PCS: nP.length, MTR: nM.length, LOT: nP.length ? collapseLots(nP).length : 0 }, nmOf = k => t(k === 'PCS' ? 'Pieces' : k === 'MTR' ? 'Metres' : 'Lot');
      $$('#segUnit button').forEach(b => { b.innerHTML = `${nmOf(b.dataset.u)} <span class="ucnt" style="opacity:.75;font-size:11px">${cnt[b.dataset.u]}</span>`; });
      if (!ALLU && !cnt[UNIT] && (cnt.PCS || cnt.MTR) && UNIT_ON[CUR]) {
        const o = cnt.MTR && UNIT !== 'MTR' ? 'MTR' : 'PCS', ls = o === 'MTR' ? nM : nP;
        $('#s_' + CUR).insertAdjacentHTML('afterbegin', `<div class="unithint" style="background:var(--amber-soft,#FBE8D3);border:1px solid var(--gold-soft,#F3EADB);border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:14px;line-height:1.5"><b>${t('Nothing here in')} ${nmOf(UNIT)}.</b> ${t('This search has')} ${ls.length} ${t('lines')} ${t('in')} <b>${nmOf(o)}</b>: ${t('Ordered')} ${NUM(sum(ls, x => x.q))} · ${t('Received')} ${NUM(sum(ls, x => x.rec))} · ${t('Pending')} ${NUM(sum(ls, x => x.pend))}. <button class="btn p" id="unitGo" style="margin-left:8px">${t('Show')} ${nmOf(o)}</button></div>`);
        $('#unitGo').onclick = () => { UNIT = o; $$('#segUnit button').forEach(b => b.classList.toggle('on', b.dataset.u === UNIT)); render(); };
      }
    }
    { const h = HELPTXT[CUR]; if (h) { let x = h[L()] || h.en; const n = (!CAN.vendors || !CAN.rates) && HELPNT[CUR]; if (n) { const y = n[L()] || n.en; x = x.map((v, i) => y[i] || v); } $('#s_' + CUR).insertAdjacentHTML('beforeend', `<details class="how"><summary>? ${t('How to read this')}</summary><ul><li><b>${t('What it shows')}:</b> ${x[0]}</li><li><b>${t('How to read it')}:</b> ${x[1]}</li><li><b>${t('What to do with it')}:</b> ${x[2]}</li></ul></details>`); } }
    $('#heroP').textContent = sent({ en: () => `Live from the Purchase app · ${RAW.length} order lines · ${new Set(RAW.map(r => r.vendor)).size} vendors · ${new Set(RAW.map(r => r.design)).size} designs · ${new Set(RAW.map(r => r.item)).size} fabrics.`, hi: () => `परचेज़ ऐप से लाइव · ${RAW.length} ऑर्डर लाइन · ${new Set(RAW.map(r => r.vendor)).size} सप्लायर · ${new Set(RAW.map(r => r.design)).size} डिज़ाइन · ${new Set(RAW.map(r => r.item)).size} फ़ैब्रिक।`, bn: () => `পারচেজ অ্যাপ থেকে লাইভ · ${RAW.length} অর্ডার লাইন · ${new Set(RAW.map(r => r.vendor)).size} সাপ্লায়ার · ${new Set(RAW.map(r => r.design)).size} ডিজাইন · ${new Set(RAW.map(r => r.item)).size} ফ্যাব্রিক।` })();
    $('#dateLbl').textContent = `${fmtD(dmin)} – ${fmtD(dmax)}`;
    const xm = $('#xmeas'); if (xm) xm.querySelectorAll('button').forEach(b => b.onclick = () => { XMEAS = b.dataset.m; render(); });
    [['#duetab', v => { DUETAB = v; }], ['#splv', v => { SPLV = v; }], ['#desf', v => { DESF = v; }]].forEach(([id, set]) => { $$(id + ' button').forEach(b => b.onclick = () => { set(b.dataset.k); render(); }); });
    $$('#issk button').forEach(b => b.onclick = () => { ISS = b.dataset.k; render(); });
    $$('#recmode button').forEach(b => b.onclick = () => { RECMODE = b.dataset.r; render(); });
    $$('#duemode button').forEach(b => b.onclick = () => { DUEMODE = b.dataset.u; render(); });
    $$('#dueview button').forEach(b => b.onclick = () => { DUEVIEW = b.dataset.v; render(); });
    $$('#delmode button').forEach(b => b.onclick = () => { DELMODE = b.dataset.u; render(); });
    bindSort(); bindDet();
    const tx = c => (c.innerText != null ? c.innerText : c.textContent) || '';
    for (const tb0 of $$('#s_' + CUR + ' table')) { if (tb0 && tb0.id !== 'vtbl' && !tb0.classList.contains('dp-t') && tb0.tHead && tb0.tHead.rows.length === 1 && tb0.tBodies[0] && ![...tb0.tHead.rows[0].cells].some(c => c.colSpan > 1)) tb0.tHead.querySelectorAll('th').forEach((th, i) => { th.style.cursor = 'pointer'; th.onclick = () => { const tb = tb0.tBodies[0], rs = [...tb.rows].filter(x => x.cells.length > i && ![...x.cells].some(c => c.colSpan > 1)), num = th.classList.contains('n') || rs.every(x => /^[\s₹,.\d%+-]*$/.test(tx(x.cells[i])) || tx(x.cells[i]).trim() === '—'), dir = th.dataset.d === '1' ? -1 : 1; th.dataset.d = dir === 1 ? '1' : '0';
      const val = (row) => { const x = tx(row.cells[i]).trim(); if (num) return parseFloat(x.replace(/[^\d.-]/g, '')) || 0; if (/^\d{1,2} [A-Za-z]{3}/.test(x)) return (D(x) || new Date(x)).getTime() || 0; return x.toLowerCase(); };
      rs.sort((p, q) => { const x = val(p), y = val(q); return (x < y ? -1 : x > y ? 1 : 0) * dir; }).forEach(x => tb.appendChild(x)); }; }); }
    $$('#vsPick').forEach(vp => { vp.onchange = () => { SELV = vp.value; render(); }; });
    $$('#dcPick').forEach(dp => { dp.onchange = () => { SELD = dp.value; render(); }; });
    $('#s_' + CUR).querySelectorAll('td.b, .dven, .dnum').forEach(e => { if (e.querySelector('.lk') || e.children.length) return; const x = e.textContent.trim(); if (VFULL[x]) { e.classList.add('lk'); e.dataset.ven = VFULL[x]; } else if (DSETX[x.replace(/^#/, '')]) { e.classList.add('lk'); e.dataset.des = x.replace(/^#/, ''); } });
    tickTidy();
  }
  const VFULL = {}, DSETX = {}; { const fw = {}; RAW.forEach(r => { VFULL[r.vendor] = r.vendor; const w = String(r.vendor || '').split(' ')[0]; (fw[w] = fw[w] || new Set()).add(r.vendor); DSETX[String(r.design)] = 1; }); Object.entries(fw).forEach(([w, set]) => { if (set.size === 1 && !VFULL[w]) VFULL[w] = [...set][0]; }); }
  root.addEventListener('click', ev => { const ub = ALLU && ev.target.closest ? ev.target.closest('.ublock') : null; if (ub) UNIT = ub.dataset.un; }, true);
  root.addEventListener('click', ev => { const e = ev.target.closest('.lk'); if (!e || !root.contains(e)) return; if (e.dataset.des != null) { SELD = e.dataset.des; selectTab('dcard'); } else if (e.dataset.ven != null) { SELV = e.dataset.ven; if (FILTV && FILTV !== SELV) { FILTV = ''; const f = $('#fVendor'); if (f) f.value = ''; } selectTab('vstmt'); } });
  function bindDet() {
    $$('#detmode button').forEach(b => b.onclick = () => { DETMODE = b.dataset.d; render(); });
    if (VIEW === 'con' && !NOTRIM[CUR]) $$('#s_' + CUR + ' table.tbl').forEach(tb => { if (tb.closest('.dcard') || !tb.tBodies[0]) return; const rs = [...tb.tBodies[0].rows]; if (rs.length <= CON_ROWS) return; rs.slice(CON_ROWS).forEach(r => r.remove()); (tb.closest('.scrollx') || tb).insertAdjacentHTML('afterend', `<p class="note">${CON_ROWS} / ${rs.length} · ${t('Switch to Detailed for all.')}</p>`); });
    const sendWa = v => { const l = (ALLU ? RAW.filter(fmatch) : rows()).filter(r => r.pend > 0 && r.vendor === v).sort((a, b) => lateKey(b) - lateKey(a)), uw = r => !ALLU ? unitWord() : r.u === 'MTR' ? t('metres') : r.u === 'PCS' ? t('pcs') : '', tot = !ALLU ? `${NUM(sum(l, r => r.pend))} ${unitWord()}` : [['PCS', t('pcs')], ['MTR', t('metres')], ['', '']].map(([u, w]) => { const a = l.filter(r => u ? r.u === u : r.u !== 'PCS' && r.u !== 'MTR'); return a.length ? `${NUM(sum(a, r => r.pend))} ${w}`.trim() : ''; }).filter(Boolean).join(' + '); const txt = ['*Ruh · SHREE BALAJI*', `${t('Pending statement')} — ${v}`, fmtD(new Date(TODAY)), ''].concat(l.map(r => `#${r.design} ${r.colour || ''} · ${(r.item || '').slice(0, 28)} · PO ${r.po_no} · ${NUM(r.pend)} ${uw(r)} · ${r.exp ? fmtD(r.exp) : '—'}${odl(r) ? ' · ' + t('overdue') : ''}`)).concat(['', `${t('Total')}: ${tot} ${t('pending')}`]).join('\n'); try { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); } catch (e) { toast(t('Could not open WhatsApp.')); } };
    const wa = $('#vsWa'); if (wa) wa.onclick = () => sendWa($('#vsPick').value);
    $$('#s_' + CUR + ' .dpaWa').forEach(b => { b.onclick = () => sendWa(b.dataset.v); });
    $$('#s_' + CUR + ' #dpaGrp button').forEach(b => { b.onclick = () => { GRPBY = b.dataset.g; render(); }; });
    const ea = $('#expAll'), ca = $('#colAll');
    if (ea) ea.onclick = () => $$('#s_detailTab .dcard').forEach(d => d.open = true);
    if (ca) ca.onclick = () => $$('#s_detailTab .dcard').forEach(d => d.open = false);
    [['#vsWa', wa], ['#expAll', ea], ['#colAll', ca]].forEach(([id, first]) => { if (first) $$(id).forEach(x => { if (x !== first) x.onclick = first.onclick; }); });   // the same button in the other unit blocks
  }
  function bindSort() { $$('#vtbl').forEach(bindSort1); }
  function bindSort1(tb0) { tb0.querySelectorAll('th').forEach((th, i) => { th.onclick = () => { const tb = tb0.tBodies[0]; const rs = [...tb.rows]; const num = i > 0; const dir = th.dataset.d === '1' ? -1 : 1; rs.sort((a, b) => { let x = a.cells[i].innerText.replace(/[^\d.-]/g, ''), y = b.cells[i].innerText.replace(/[^\d.-]/g, ''); return num ? (parseFloat(y || 0) - parseFloat(x || 0)) * dir : x.localeCompare(y) * dir; }); th.dataset.d = dir === 1 ? '1' : ''; rs.forEach(r => tb.appendChild(r)); }; }); }

  function buildGroups() { const g = $('#groups'); g.innerHTML = GROUPS.map((x, i) => `<button data-g="${i}" class="${i === GRP ? 'on' : ''}">${x[0]}</button>`).join(''); g.querySelectorAll('button').forEach(b => b.onclick = () => { GRP = +b.dataset.g; buildGroups(); buildSub(); selectTab(GROUPS[GRP][1][0]); }); }
  function buildSub() { const s = $('#subtabs'); s.style.display = GROUPS[GRP][1].length > 1 ? '' : 'none'; s.innerHTML = GROUPS[GRP][1].map(k => `<button data-s="${k}" class="${k === CUR ? 'on' : ''}">${LBL[k]}</button>`).join(''); s.querySelectorAll('button').forEach(b => b.onclick = () => selectTab(b.dataset.s)); }
  function selectTab(key) { CUR = key; linkSet(); const gi = GROUPS.findIndex(x => x[1].includes(key)); if (gi >= 0) GRP = gi; buildGroups(); buildSub(); $$('section').forEach(s => s.classList.remove('on')); $('#s_' + key).classList.add('on'); render(); }

  // unit toggle
  $('#segUnit').querySelectorAll('button').forEach(b => b.onclick = () => { $$('#segUnit button').forEach(x => x.classList.remove('on')); b.classList.add('on'); ALLU = false; UNIT = b.dataset.u; render(); });   // old single-unit view (not on screen any more; kept one week for the old tests)
  { const lb = $('#lotB'); if (lb) lb.onchange = () => { LOTB = lb.checked; render(); }; }
  const setView = v => { VIEW = v; DUEMODE = DELMODE = (v === 'det' ? 'detail' : 'consol'); $$('#segView button').forEach(x => x.classList.toggle('on', x.dataset.v === v)); };
  $('#segView').querySelectorAll('button').forEach(b => b.onclick = () => { setView(b.dataset.v); render(); });
  // filter + sort bar
  const fv = $('#fVendor'); [...new Set(RAW.map(r => r.vendor))].sort().forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = v; fv.appendChild(o); });
  fv.onchange = () => { FILTV = fv.value; render(); };
  const fsE = $('#fSearch'); fsE.oninput = () => { FILTQ = fsE.value; render(); };
  const foE = $('#fSort'); foE.onchange = () => { SORTK = foE.value; render(); };
  const fF = $('#fFrom'), fT = $('#fTo');
  const isoD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const setRange = (a, b) => { FROM = a; TO = b; fF.value = a; fT.value = b; render(); };
  fF.onchange = () => { FROM = fF.value; render(); }; fT.onchange = () => { TO = fT.value; render(); };
  $('#fMonth').onclick = () => { const n = new Date(TODAY); setRange(isoD(new Date(n.getFullYear(), n.getMonth(), 1)), isoD(n)); };
  $('#f3m').onclick = () => { const n = new Date(TODAY); setRange(isoD(new Date(n.getFullYear(), n.getMonth() - 3, n.getDate())), isoD(n)); };
  const fSt = $('#fStatus'), fEA = $('#fExA'), fEB = $('#fExB'), fLa = $('#fLate'), fWa = $('#fWait'), fMo = $('#fMore');
  fSt.onchange = () => { FST = fSt.value; render(); }; fEA.onchange = () => { EXA = fEA.value; render(); }; fEB.onchange = () => { EXB = fEB.value; render(); };
  fLa.onchange = () => { FLATE = fLa.checked; render(); }; fWa.onchange = () => { FWAIT = fWa.checked; render(); };
  const fIs = $('#fIss'), MFSEL = { des: $('#fDes'), col: $('#fCol'), itm: $('#fItm'), un: $('#fUn'), by: $('#fBy') };
  { const fill = (el, vals) => { [...new Set(vals.filter(Boolean).map(String))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = v; el.appendChild(o); }); };
    fill(MFSEL.des, RAW.map(r => r.design)); fill(MFSEL.col, RAW.map(r => r.colour)); fill(MFSEL.itm, RAW.map(r => r.item)); fill(MFSEL.by, RAW.map(r => r.creator)); }
  fIs.onchange = () => { MF.iss = fIs.checked; render(); }; Object.entries(MFSEL).forEach(([k, el]) => { el.onchange = () => { MF[k] = el.value; render(); }; });
  const mfShow = () => { fIs.checked = MF.iss; Object.entries(MFSEL).forEach(([k, el]) => { el.value = MF[k]; }); };
  $('#fMoreBtn').onclick = () => { fMo.style.display = fMo.style.display === 'none' ? 'flex' : 'none'; };
  $('#fClear').onclick = () => { FILTV = ''; FILTQ = ''; SORTK = 'pend'; FROM = ''; TO = ''; FST = ''; EXA = ''; EXB = ''; FLATE = false; FWAIT = false; Object.assign(MF, JSON.parse(MFDEF)); mfShow(); fv.value = ''; fsE.value = ''; foE.value = 'pend'; fF.value = ''; fT.value = ''; fSt.value = ''; fEA.value = ''; fEB.value = ''; fLa.checked = false; fWa.checked = false; render(); };

  // saved views (this device only)
  const svRead = () => { try { return JSON.parse(window.localStorage.getItem(SVKEY) || '{}') || {}; } catch (e) { return {}; } };
  const svWrite = o => { try { window.localStorage.setItem(SVKEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const svP = $('#svPick'), svFill = sel => { const o = svRead(); svP.innerHTML = `<option value="">${t('Saved views')}</option>` + Object.keys(o).sort().map(k => `<option${k === sel ? ' selected' : ''}>${esc(k)}</option>`).join(''); };
  svFill('');
  $('#svSave').onclick = () => { const b = $('#svNew'); b.style.display = b.style.display === 'none' ? '' : 'none'; if (b.style.display === '') $('#svName').focus(); };
  $('#svOk').onclick = () => { const n = $('#svName').value.trim(); if (!n) return; const o = svRead(); o[n] = { lb: LOTB, v: VIEW, fv: FILTV, q: FILTQ, s: SORTK, a: FROM, b: TO, tab: CUR, st: FST, ea: EXA, eb: EXB, la: FLATE, wa: FWAIT, mf: { ...MF } }; if (svWrite(o)) { svFill(n); toast(t('View saved')); } $('#svName').value = ''; $('#svNew').style.display = 'none'; };
  $('#svDel').onclick = () => { const n = svP.value; if (!n) return; const o = svRead(); delete o[n]; svWrite(o); svFill(''); toast(t('Saved view removed')); };
  svP.onchange = () => { const x = svRead()[svP.value]; if (!x) return; LOTB = x.lb != null ? !!x.lb : x.u === 'LOT'; { const lb = $('#lotB'); if (lb) lb.checked = LOTB; } setView(x.v || 'con'); FILTV = x.fv || ''; FILTQ = x.q || ''; SORTK = x.s || 'pend'; FROM = x.a || ''; TO = x.b || ''; FST = x.st || ''; EXA = x.ea || ''; EXB = x.eb || ''; FLATE = !!x.la; FWAIT = !!x.wa; fSt.value = FST; fEA.value = EXA; fEB.value = EXB; fLa.checked = FLATE; fWa.checked = FWAIT; Object.assign(MF, JSON.parse(MFDEF), x.mf || {}); mfShow(); fv.value = FILTV; fsE.value = FILTQ; foE.value = SORTK; fF.value = FROM; fT.value = TO; selectTab(R[x.tab] ? x.tab : CUR); };

  // toast + exports
  function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2200); }
  $('#rpfPdf').onclick = () => { try { $$('#s_' + CUR + ' details.ublock, #s_' + CUR + ' .duea.prt details').forEach(d => { d.open = true; }); try { addEventListener('afterprint', () => render(), { once: true }); } catch (e) { /* no window */ }
    rpfPrint('Purchase', LBLEN[CUR] || CUR, ME, FILTV, LBL[CUR]);   /* the filters in words print under the title (.fprint) */ } catch (e) { toast(t('Use your browser’s print to save a PDF.')); } };
  $('#rpfExcel').onclick = () => {
    const sec = $('#s_' + CUR); const tbls = [...sec.querySelectorAll('table')].filter(tb => !(sec.querySelector('.duea') && tb.closest('.dueprint')));   // format A is on screen: its print copy is not written twice
    const cellTxt = c => [...c.childNodes].map(n => (n.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
    const gridA = tb => { const carry = {}; return [...tb.rows].map(tr => { const out = [], cells = [...tr.cells]; let ci = 0, k = 0; while (k < cells.length || carry[ci]) { if (carry[ci]) { out.push(carry[ci].v); if (--carry[ci].n === 0) delete carry[ci]; ci++; continue; } const c = cells[k++], v = cellTxt(c); for (let j = 0; j < (c.colSpan || 1); j++) { out.push(j ? '' : v); if (c.rowSpan > 1) carry[ci] = { v: j ? '' : v, n: c.rowSpan - 1 }; ci++; } } return out; }); };   // format A: a design / colour written once on screen is written on every row of the file
    if (!tbls.length) { toast(t('This view has no table to export')); return; }
    let csv = [['"Ruh · SHREE BALAJI — ' + String(LBL[CUR] || CUR).replace(/"/g, '""') + '"'], FLINE ? ['"' + t('Filters') + ': ' + FLINE.replace(/"/g, '""') + '"'] : null, ['']].filter(Boolean).map(x => x.join(',')); let lastUb = null;
    tbls.forEach(tb => { const ub = tb.closest('.ublock'); if (ub && ub !== lastUb) { lastUb = ub; const h = ub.querySelector('.uhead b'); if (h) csv.push('"' + h.textContent.trim() + '"'); } if (tb.classList.contains('dp-t')) { const dv = tb.closest('.dpa'), vb = dv && dv.querySelector('.dp-v b'); if (vb) csv.push('"' + vb.textContent.trim().replace(/"/g, '""') + '"'); gridA(tb).forEach(r => csv.push(r.map(v => '"' + v.replace(/"/g, '""') + '"').join(','))); } else tb.querySelectorAll('tr').forEach(tr => { csv.push([...tr.cells].map(c => '"' + c.innerText.replace(/"/g, '""').trim() + '"').join(',')); }); csv.push(''); });
    const dataStr = '\ufeff' + csv.join('\n'), filename = rpfFileName('Purchase', LBLEN[CUR] || CUR, FILTV, 'csv');
    try { const blob = new Blob([dataStr], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); toast(t('Excel (CSV) downloaded') + ' · ' + CUR); return; } catch (e) { }
    toast(t('Export ready — saves as CSV (opens in Excel)'));
  };

  // Own link for every report (Ankit 26 Dec 2026): the address carries the report (?rep=) and the search (?q=), so a link or a refresh opens the same report.
  function linkSet() { try { const u = new URL(location.href); u.searchParams.set('rep', CUR); if (FILTQ) u.searchParams.set('q', FILTQ); else u.searchParams.delete('q'); history.replaceState(history.state, '', u); } catch (e) { /* no address bar (print window) */ } }
  { let p0 = null; try { p0 = new URLSearchParams(location.search); } catch (e) { p0 = null; }
    const k0 = p0 && p0.get('rep'), q0 = p0 && p0.get('q');
    if (q0) { FILTQ = q0; const fs = $('#fSearch'); if (fs) fs.value = q0; }
    if (k0 && R[k0] && $('#s_' + k0)) { CUR = k0; const gi = GROUPS.findIndex(x => x[1].includes(k0)); if (gi >= 0) GRP = gi; $$('section').forEach(x => x.classList.remove('on')); $('#s_' + k0).classList.add('on'); } }
  tidyFrame();
  buildGroups(); buildSub(); render();
}
