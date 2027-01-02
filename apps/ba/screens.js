// Business Analysis (rulebook "Rulebook – Business Analysis"; server build 30 Nov 2026 night, part 2 by H13). READ-ONLY: the Google app
// still reads the Ruh Reports folder; the sync copies what it read and ba.refresh() works everything out every 15 minutes.
// Tabs: Health (+ Expand-style dashboard), Sales (month × channel, channels, sizes, colours, returns), Customers, Designs,
// Grades (customer / vendor suggestions A+ / A / B / C, Super Admin approves — TEST saves), Buying (vendors, late PO lines,
// karigars), Agents, Marketplace, Money, Uploads. Money screens only for "Full View Only For" (Settings).
import { rpc } from '../../shared/auth.js';
import { pick, t as bookWord } from '../../shared/words.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml, icon, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtDay, fmtNum, fmtMoney, fmtName, fmtMonth, fmtStamp } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';
import { viewReal } from '../../shared/config.js';
import { readAny, guessReport } from '../../shared/smart_read.js';
import { pickReport } from '../../shared/expand_read.js';
import { annualHtml, wireAnnual, annualTitle } from './annual.js';
import { gridHtml, scoreHtml, wireGrid, gridReset, GRID_TITLE, SCORE_TITLE } from './tgrid.js';
import { teamHtml, wireTeam, teamReset, TEAM_TITLE } from './team.js';
import { seasonHtml, wireSeason, seasonReset, SEASON_TITLE } from './season.js';
// REAL VIEW (lead 01:05): no TEST row in any number — grade approvals and typed portal numbers are TEST saves, so they are hidden
const real = () => viewReal();

const W = {
  en: { title: 'Business Analysis', deskTitle: "Owner's Desk", newLook: 'New look', mTargets: 'Targets', mSeasonY: 'Seasons & year', mForecast: 'Forecast & grow', alsoW: 'Also', filter: 'Filter', more: 'More', total: 'Total', every: 'orders every ~%n days', checkStock: 'Check stock', cover: '~%n days of stock', tillDay: 'till %d', inJob: 'In a job card', dueIn30: 'due in 30 days', lateHalf: 'late, counted half', oldDues: 'Over 180 days late', toPayAll: 'To pay (all)', retReport: 'Returns report', listRep: 'Listings report', fileW: 'File', partiesW: 'parties', lateLots: 'Late lots', job: 'Lot', stage: 'Stage', sett: 'Settings', hSet: 'Settings change in the Google app during the parallel run.', h_growth: 'Sales growth', h_ret: 'Returns', h_paid: 'Dues = days of sales', h_stockdays: 'Days of stock', h_ontime: 'Made and bought on time', h_top5: 'Sales from top 5 shops', doThis: 'Do this', hlt: 'Portal health', typeMonth: 'Type this month', saveW: 'Save', m_tier: 'Tier', m_rating: 'Rating', m_ret: 'Return %', m_sellerRet: 'Seller returns %', m_regional: 'Regional %', m_buyerRet: 'Buyer returns %', m_rto: 'RTO %', m_cancel: 'Cancellations %', t_ret: 'Comes back a lot', t_restock: 'Restock', t_search: 'Searched size in stock', t_slow: 'Designs in stock, 0–1 sold online in 90 days', perMonth: 'a month', shipped: 'shipped', amtW: 'Amount', daysH: 'Days', books: 'Books', checks: 'Checks', fc3: 'Next 3 months', missing: 'Cost missing this month', cashHigh: 'Cash piling up', avg: 'usually', closing: 'Balance', inc: 'In', outW: 'Out', ledgers: 'Ledgers', openBills: 'Open bills', bought: 'Designs bought', pays: 'Payments', months12: '12 months', close: 'Close', siTop: 'is the top channel', siRet: 'returns at', siMoM: 'vs last month', siCalm: 'Sales are steady — keep the top channel well supplied.', miLever: 'Old dues over 180 days are the biggest drag — chase these first to free up cash.', miCalm: 'Collections look on track — keep the next 30 days moving.', in30lbl: 'set to come in (30 days)', pcsLeft: 'pieces in stock', stMakeW: 'to make', stClearW: 'dead to clear', stTurn: 'Make the fast movers and clear the dead designs — that turns stock into cash.', stCalm: 'Stock is balanced — keep the fast movers in supply.', hiCarry: 'is carrying the score', hiWeak: 'the weak spot is', hiLever: 'Your biggest lever right now', hiFix: 'Lift', hiUpto: 'up to', hiPts: 'points', hiMore: 'more than any other single move', bStrong: 'strong', bSteady: 'steady', bWeak: 'needs work', home: 'Health', cust: 'Customers', des: 'Designs', money: 'Money', mkt: 'Marketplace', up: 'Uploads',
    sal: 'Sales', gr: 'Grades', buy: 'Buying', ag: 'Agents', gStock: 'Stock', gOver: 'Overview',
    plan: 'Plan', pSales: 'Sales plan', pFc: 'Forecast', pMake: 'Make plan', pTarget: 'Target', pDone: 'Done', pGo: 'To go', pByNow: 'Should be by now',
    pCall: 'Call now', pCollect: 'Collect first', pDoneC: 'Target done', pWait: 'Not due yet', pNext: 'next order ~%d', pD30: '30 days', pD60: '60 days',
    pLasts: 'Stock lasts', pInProd: 'In production', pPre: 'Pre-orders', pMakeN: 'Make %n pcs', pNow: 'Start now', pBy: 'Start by %d', pMonth: 'sells ~%n a month',
    pEnds: 'stock ends %d', pAll: '%n designs · %q pcs · %v', pWorth: 'worth', pGrowth: 'growth %n%', pTyped: 'target typed by you',
    pSpeed: 'Speed', pSpShops: 'Shops: bill to sale', pSpNone: 'No shop sales file yet. Shops upload it in the Customer App.',
    pSpDays: 'Days to sell', pSp30: 'Sold in 30 days', pSpFast: 'Sells fastest at the shops', pSpSlow: 'Sells slowest at the shops', pSpShopsN: 'Shops', pSpNewFast: 'New designs that moved fastest', pSpNewSlow: 'New designs stuck in stock',
    pSpFirst: 'First bill', pSp30q: 'Sold in first 30 days', pSpHave: 'In stock', pSpWait: 'Waited before first bill', pSpDow: 'Which day we bill most (last 6 months)',
    pSpHelp: 'Days are counted from our bill to the shop’s own sale, oldest bill first. It is right only when the shop gives all its sales. New designs: first billed in the last 6 months.',
    ibMany: 'File %a of %b', ibNeed: 'Pick the report', ibBad: 'Could not read', ibNot: 'Not added', ibManyHelp: 'You can pick many files together.', ibRes: 'Files just given',
    ibUp: 'Upload any file', ibHelp: 'Excel, CSV or PDF, as it comes. The app finds the report.', ibRead: 'Reading the file…', ibKept: 'File read and kept', ibWait: 'Read · waiting to be added to the books',
    ibPhoto: 'Photos and scans cannot be read yet. Give Excel, CSV or PDF.', ibXls: 'Old Excel (.xls) cannot be read. Save as .xlsx or CSV.', ibEmpty: 'Nothing could be read from this file.',
    ibBox: 'Files given', k_sales: 'Sales', k_returns: 'Returns', k_outstanding: 'Dues', k_stock: 'Stock', k_purchase: 'Purchases', k_bank: 'Bank', k_ledger: 'Ledger', k_market: 'Marketplace', k_unknown: 'Not sure which report',
    ibAdd: 'Add to the books', ibKeep: 'Keep the file', ibCancel: 'Cancel', ibWhich: 'Which report is this?', ibNotThis: 'Not this report? Pick:', ibOnlyKept: 'This file is only kept for now. It changes no number.',
    ibAdding: 'Adding… %n%', ibDone: 'Added to the books', ibNew: 'new', ibChg: 'changed', ibSame: 'already there', ibLeft: 'lines left out (totals, blanks)', ibSoon: 'The numbers update in about a minute.', ibAdded: 'Added', ibHalf: 'Not finished · give the file again',
    ibKeptOnly: 'Kept · not added to the books', ibAsOn: 'as on',
    drAsk: 'A Google Drive reader wants to send reports from "Ruh Reports"', drAllow: 'Allow', drOn: 'The Drive folder "Ruh Reports" is read every hour. Last check', drFrom: 'from Drive', drUnsure: 'Not sure which report · upload it here and pick', drNotRead: 'Could not be read',
    pToday: 'Today', pBuyT: 'Buy', pStock: 'Stock', pCash: 'Cash', pProfit: 'Profit', pKar: 'Karigars', pGrow: 'Grow', pCheck: 'Self-check',
    gDo: 'Do today', gSell: 'Sell', gMake: 'Make & buy', gStk: 'Stock', gMon: 'Money', gChk: 'Check',
    do_collect: 'Collect', do_call: 'Call', do_make: 'Start making', do_buy: 'Order fabric', do_clear: 'Clear dead stock', do_ret: 'Cut returns', do_cash: 'Cash will be short', do_season: 'Push for',
    pWeek: 'Week of', pIn: 'Coming in', pInLate: 'Late bills (half)', pOutV: 'Vendors', pOutR: 'Running costs', pBal: 'Balance', pOpen: 'In bank now', pOldOut: 'Old dues left out',
    pWeekly: 'This week', pwThis: 'Sold this week', pwTgtW: 'Week target', pwMtd: 'Month so far', pwLast: 'Last week', pwPush: 'Who to push now', pwDo: 'Do this week', pwWork: 'Did last week work?', pwStale: 'Sales data only up to %d. Upload the latest sales to update.',
    pLow: 'Lowest point', pShort: 'short from %d', pVendAll: 'Vendor dues', sk_fast: 'Fast', sk_ok: 'Healthy', sk_slow: 'Slow', sk_dead: 'Dead', pAge: '%n days old', pOffer: 'Offer to', pAtCost: 'at cost',
    pNeed: 'Need', pOnPo: 'On PO', pOrderBy: 'Order by %d', pOrderNow: 'Order now', pNoRecipe: '%n designs have no fabric recipe yet', pItem: 'Item',
    pMargin: 'Margin', pCost: 'Cost', pPrice: 'Price', pBest: 'Best earners', pWorst: 'Lowest margin', pCredit: 'Cost of giving credit', pCreditOf: '%n% of their sales',
    pKnown: 'Cost is known for %n designs', pEarn: 'Earned 90 days', pWith: 'With them', pRec30: 'Back in 30 days', pClearIn: '%n days to clear', fl_stuck: 'Stuck', fl_over: 'Overloaded', fl_late: 'Late', fl_ok: 'OK',
    pDeepen: 'Cities to add more shops', pSeed: 'States to grow', pCities: 'Cities', pAvg: 'Per shop', pShare: 'Share', pPros: 'New shops found', pNoPros: 'No research saved yet.',
    pLearn0: 'The plan saves a copy daily. First check: 7 days, then 30.',
    pFcAcc: 'Forecast against actual', pErr: 'off by %n%', pCallRes: 'Last call list', pOrdered: '%a of %n ordered', pColRes: 'Last collection list', pPaidN: '%a of %n paid', pSince: 'Copies since',
    pSet: 'Settings', pSaveW: 'Save', pNewAl: 'Alerts', pAlerts: 'Phone alerts', pAlOn: 'Turn on alerts on this phone', pAlOff: 'Turn off on this phone', pAlTest: 'Send a test alert',
    pAlIsOn: 'Alerts are on for this phone.', pAlNo: 'This phone or browser cannot show alerts.', pAlDenied: 'Alerts are blocked. Allow notifications in phone settings, then try again.',
    pAlIphone: 'iPhone: Share › Add to Home Screen, open Ruh there, turn on.',
    pAlWhat: 'Morning list, low cash, festival buying, quiet customers. 8:30 am to 8:30 pm.', pAlSent: 'Test sent. It should arrive in a few seconds.',
    pSeason: 'Season', pPeak: 'Festival', pLagan: 'Wedding season', pDip: 'Slow season', pBuyNow: 'On now', pBuy: 'Shops buy', pAllIndia: 'All India',
    pCustN: '%n customers · %s% of sales', pMore: '%n% more', pLess: '%n% less', pNormal: 'normal', pNoData: 'No sales uploaded for this month yet', pStates: 'States',
    pRet: 'Returns', pRetT: 'target %n%', pRet90: 'last 90 days %n%', pRetCut: 'Returns to cut', pRetOver: '%n customers above the target · %v above it',
    hPlan: 'Sales plan: each customer\'s target = their usual monthly buying (last 6 months, recent months count more) plus the growth %. Call now = past their usual order gap. '
      + 'Collect first = grade D or a bill over 180 days late. Forecast: pieces for the next 30, 60 and 90 days from the last 30 and 90 days of sales, less returns. '
      + 'Make plan: pieces needed for the making days plus the cover days, less stock and lots in production; start date = the day stock ends less the making days. '
      + 'Season: festivals, wedding seasons and slow seasons are counted state by state (state = the customer\'s GST number), at the time shops buy, which is before the festival. '
      + 'The numbers used are in Uploads › Settings.',
    health: 'Business health', today: 'Do this today', growth: 'Growth', dues: 'Dues', returns: 'Returns', speed: 'Payment speed',
    collect: 'Collect', call: 'Call', make: 'Make again', clear: 'Clear stock', sales: 'Sales 90 days', prev: 'Before',
    o90: 'Over 90 days', payDays: 'Bill paid in (avg)', in30: 'Coming in · 30 days', out30: 'Going out · 30 days', forecast: 'Next month (forecast)',
    months: 'Sales by month', orders: 'Orders', ret: 'Returns', rto: 'RTO', stock: 'Stock', sold: 'Sold 90 days', last: 'Last order',
    Active: 'Active', Quiet: 'Quiet', Lost: 'Lost', search: 'Search', none: 'Nothing here', upto: 'Data up to', rows: 'rows', all: 'All',
    noMoney: 'Money screens are only for the owner.', h1: 'The Google app reads new reports. Here you see the results.',
    dash: 'This year', netSales: 'Net sales', thisMonth: 'This month', recv: 'To receive', pay: 'To pay', rcpt: 'Received this month',
    paid: 'Paid this month', pcs: 'pcs', topCust: 'Top customers', topDes: 'Top designs',
    byMonth: 'Months', byCh: 'Channels', bySize: 'Sizes', byCol: 'Colours', byRet: 'Returns', ch: 'Channel', month: 'Month', amt: 'Sales', qty: 'Pcs',
    retPct: 'Return %', size: 'Size', colour: 'Colour', design: 'Design', parties: 'Parties', d90: '90 days',
    cust1: 'Customers', vend1: 'Vendors', toApprove: 'To approve', approved: 'Approved', approve: 'Approve', approveAll: 'Approve all shown',
    score: 'Score', setTo: 'Set grade', saved: 'Saved', sureAll: 'Approve %n grades?', testOnly: 'TEST',
    why_black: 'black list', why_ret: 'high returns', why_slow: 'pays late', why_old: 'old dues', why_big: 'big buyer', why_steady: 'buys every month',
    why_small: 'small buyer', why_bigv: 'big supplier', why_none: 'no bills', Inactive: 'Inactive', New: 'New',
    why_new: 'new, few bills', why_fast: 'pays on time', why_fall: 'sales falling', why_grow: 'sales growing', why_disc: 'high discount', why_late: 'late delivery',
    why_ontime: 'on-time delivery', why_short: 'short supply', why_costly: 'costly', why_credit: 'long credit', why_cash: 'short credit', why_part: 'part data',
    lateBy: '%n days late', factsW: '%n of 5 facts',
    bills: 'Bills', toPay: 'To pay', late: 'Late', latePo: 'Late PO lines', lines: 'lines', pend: 'Pending', kar: 'Karigars', given: 'Given',
    back: 'Back', withThem: 'With them', holds: 'Quality holds', ven: 'Vendors', cSide: 'Customer side', vSide: 'Vendor side', due: 'Due',
    adv: 'Advance', black: 'Black list', net: 'Net', can: 'Cancelled',
    hGr: 'Score out of 100, last 12 months. A+ 90+, A 80–89, B+ 70–79, B 60–69, C+ 50–59, C 40–49, D below 40. '
      + 'Customers: payment speed 35, net sales 25, returns 15, regular buying 10, growth 10, discount 5. '
      + 'Vendors: on-time delivery 30, quality 30, full supply 10, rate 15, credit days 15. '
      + 'Agents: collections 35, sales 25, active customers 15, growth 10, returns 10, black list 5. '
      + 'A part with no data is left out. A bill over 180 days late: at most C. Black list: D. Fewer than 3 bills or first bill in the last 90 days: New. '
      + 'Approve keeps the grade; ⋯ changes it. During the parallel run approvals are TEST only.' },
  hi: { title: 'बिज़नेस एनालिसिस', deskTitle: 'ओनर्स डेस्क', newLook: 'नया रूप', mTargets: 'टारगेट', mSeasonY: 'सीज़न और साल', mForecast: 'फोरकास्ट और ग्रोथ', alsoW: 'साथ ही', filter: 'फ़िल्टर', more: 'और', total: 'कुल', every: 'हर ~%n दिन में ऑर्डर', checkStock: 'स्टॉक जाँचें', cover: '~%n दिन का स्टॉक', tillDay: '%d तक', inJob: 'जॉब कार्ड में', dueIn30: '30 दिन में देय', lateHalf: 'देर वाला, आधा गिना', oldDues: '180 दिन से ज़्यादा देर', toPayAll: 'देना है (सब)', retReport: 'रिटर्न रिपोर्ट', listRep: 'लिस्टिंग रिपोर्ट', fileW: 'फ़ाइल', partiesW: 'पार्टी', lateLots: 'देर वाले लॉट', job: 'लॉट', stage: 'स्टेज', sett: 'सेटिंग', hSet: 'पैरेलल रन में सेटिंग Google ऐप में बदलें।', h_growth: 'बिक्री में बढ़त', h_ret: 'रिटर्न', h_paid: 'बकाया = दिनों की बिक्री', h_stockdays: 'स्टॉक के दिन', h_ontime: 'समय पर बना और आया', h_top5: 'टॉप 5 दुकानों से बिक्री', doThis: 'यह करें', hlt: 'पोर्टल हेल्थ', typeMonth: 'इस महीने भरें', saveW: 'सेव', m_tier: 'टियर', m_rating: 'रेटिंग', m_ret: 'रिटर्न %', m_sellerRet: 'सेलर रिटर्न %', m_regional: 'रीजनल %', m_buyerRet: 'बायर रिटर्न %', m_rto: 'RTO %', m_cancel: 'कैंसल %', t_ret: 'बहुत वापस आता है', t_restock: 'फिर से स्टॉक करें', t_search: 'खोजा गया साइज़ स्टॉक में', t_slow: 'स्टॉक में डिज़ाइन, 90 दिन में ऑनलाइन 0–1 बिके', perMonth: 'महीने में', shipped: 'भेजे', amtW: 'रकम', daysH: 'दिन', books: 'खाते', checks: 'जाँच', fc3: 'अगले 3 महीने', missing: 'इस महीने खर्च नहीं आया', cashHigh: 'नकद बढ़ रहा है', avg: 'आमतौर पर', closing: 'बैलेंस', inc: 'आया', outW: 'गया', ledgers: 'खाते', openBills: 'खुले बिल', bought: 'ख़रीदे डिज़ाइन', pays: 'भुगतान', months12: '12 महीने', close: 'बंद करें', siTop: 'सबसे बड़ा चैनल है', siRet: 'रिटर्न', siMoM: 'पिछले महीने से', siCalm: 'बिक्री स्थिर है — सबसे बड़े चैनल में माल बनाए रखें।', miLever: '180 दिन से पुराना बकाया सबसे बड़ा बोझ है — पहले यही वसूलें, नकदी खुलेगी।', miCalm: 'वसूली ठीक चल रही है — अगले 30 दिन चालू रखें।', in30lbl: '30 दिन में आने वाला', pcsLeft: 'पीस स्टॉक में', stMakeW: 'बनाने हैं', stClearW: 'डेड हटाने हैं', stTurn: 'तेज़ बिकने वाले बनाएँ और डेड डिज़ाइन हटाएँ — स्टॉक नकद बनेगा।', stCalm: 'स्टॉक संतुलित है — तेज़ बिकने वाले बनाए रखें।', hiCarry: 'स्कोर को आगे ले जा रहा है', hiWeak: 'कमज़ोरी है', hiLever: 'अभी सबसे बड़ा मौका', hiFix: 'सुधारें', hiUpto: 'तक', hiPts: 'पॉइंट', hiMore: 'किसी भी और कदम से ज़्यादा', bStrong: 'मज़बूत', bSteady: 'ठीक-ठाक', bWeak: 'सुधार चाहिए', home: 'हेल्थ', cust: 'ग्राहक', des: 'डिज़ाइन', money: 'पैसा', mkt: 'मार्केटप्लेस', up: 'अपलोड',
    sal: 'बिक्री', gr: 'ग्रेड', buy: 'ख़रीद', ag: 'एजेंट', gStock: 'स्टॉक', gOver: 'सार',
    plan: 'प्लान', pSales: 'बिक्री प्लान', pFc: 'अनुमान', pMake: 'बनाने का प्लान', pTarget: 'टारगेट', pDone: 'हुआ', pGo: 'बाकी', pByNow: 'अब तक होना चाहिए',
    pCall: 'अभी फ़ोन करें', pCollect: 'पहले वसूली', pDoneC: 'टारगेट पूरा', pWait: 'अभी समय है', pNext: 'अगला ऑर्डर ~%d', pD30: '30 दिन', pD60: '60 दिन',
    pLasts: 'स्टॉक चलेगा', pInProd: 'बन रहा है', pPre: 'प्री-ऑर्डर', pMakeN: '%n पीस बनाएँ', pNow: 'अभी शुरू करें', pBy: '%d तक शुरू करें', pMonth: 'महीने में ~%n बिकता है',
    pEnds: 'स्टॉक ख़त्म %d', pAll: '%n डिज़ाइन · %q पीस · %v', pWorth: 'कीमत', pGrowth: 'बढ़त %n%', pTyped: 'टारगेट आपने लिखा है',
    pSpeed: 'रफ़्तार', pSpShops: 'दुकानें: बिल से बिक्री', pSpNone: 'अभी किसी दुकान ने अपनी बिक्री की फ़ाइल नहीं दी। जब दुकान ग्राहक ऐप में बिक्री डालेगी, यहाँ दिखेगा कि हमारा माल वहाँ कितने दिन में बिकता है।',
    pSpDays: 'बिकने के दिन', pSp30: '30 दिन में बिका', pSpFast: 'दुकानों पर सबसे जल्दी बिकते', pSpSlow: 'दुकानों पर सबसे धीमे', pSpShopsN: 'दुकानें', pSpNewFast: 'नए डिज़ाइन जो सबसे तेज़ निकले', pSpNewSlow: 'नए डिज़ाइन जो स्टॉक में अटके',
    pSpFirst: 'पहला बिल', pSp30q: 'पहले 30 दिन में बिके', pSpHave: 'स्टॉक में', pSpWait: 'पहले बिल से पहले पड़े रहे', pSpDow: 'किस दिन सबसे ज़्यादा बिल (पिछले 6 महीने)',
    pSpHelp: 'दिन हमारे बिल से दुकान की अपनी बिक्री तक गिने जाते हैं, सबसे पुराना बिल पहले। यह तभी सही है जब दुकान पूरी बिक्री दे। नए डिज़ाइन: पिछले 6 महीने में पहली बार बिल हुए।',
    ibMany: 'फ़ाइल %a / %b', ibNeed: 'रिपोर्ट चुनें', ibBad: 'पढ़ी नहीं गई', ibNot: 'नहीं जुड़ी', ibManyHelp: 'कई फ़ाइलें एक साथ चुन सकते हैं।', ibRes: 'अभी दी गई फ़ाइलें',
    ibUp: 'कोई भी फ़ाइल डालें', ibHelp: 'Excel, CSV या PDF, जैसी है वैसी। ऐप पढ़कर ख़ुद पहचानता है कि कौन सी रिपोर्ट है।', ibRead: 'फ़ाइल पढ़ रहे हैं…', ibKept: 'फ़ाइल पढ़कर रख ली', ibWait: 'पढ़ ली · खातों में जुड़ना बाकी',
    ibPhoto: 'फ़ोटो या स्कैन किया काग़ज़ अभी नहीं पढ़ा जा सकता। Excel, CSV या सॉफ़्टवेयर का PDF दें।', ibXls: 'यह पुरानी Excel (.xls) अभी नहीं पढ़ी जा सकती। .xlsx या CSV में सेव करें।', ibEmpty: 'इस फ़ाइल से कुछ नहीं पढ़ा जा सका।',
    ibBox: 'दी गई फ़ाइलें', k_sales: 'बिक्री', k_returns: 'वापसी', k_outstanding: 'बकाया', k_stock: 'स्टॉक', k_purchase: 'ख़रीद', k_bank: 'बैंक', k_ledger: 'खाता', k_market: 'मार्केटप्लेस', k_unknown: 'पता नहीं कौन सी रिपोर्ट',
    ibAdd: 'खातों में जोड़ें', ibKeep: 'फ़ाइल रख लें', ibCancel: 'रद्द', ibWhich: 'यह कौन सी रिपोर्ट है?', ibNotThis: 'यह रिपोर्ट नहीं? चुनें:', ibOnlyKept: 'इस तरह की फ़ाइल अभी सिर्फ़ रखी जाती है। इससे कोई आँकड़ा नहीं बदलता।',
    ibAdding: 'जोड़ रहे हैं… %n%', ibDone: 'खातों में जुड़ गई', ibNew: 'नई', ibChg: 'बदली', ibSame: 'पहले से थीं', ibLeft: 'लाइन छोड़ी (टोटल, ख़ाली)', ibSoon: 'आँकड़े लगभग एक मिनट में बदलेंगे।', ibAdded: 'जुड़ गई', ibHalf: 'अधूरी · फ़ाइल दोबारा दें',
    ibKeptOnly: 'रखी है · खातों में नहीं जुड़ी', ibAsOn: 'तारीख',
    drAsk: 'एक Google Drive रीडर "Ruh Reports" फोल्डर से रिपोर्ट भेजना चाहता है', drAllow: 'अनुमति दें', drOn: 'Drive फोल्डर "Ruh Reports" हर घंटे पढ़ा जाता है। पिछली जाँच', drFrom: 'Drive से', drUnsure: 'पता नहीं कौन सी रिपोर्ट · यहाँ डालकर चुनें', drNotRead: 'पढ़ी नहीं जा सकी',
    pToday: 'आज', pBuyT: 'ख़रीद', pStock: 'स्टॉक', pCash: 'कैश', pProfit: 'मुनाफ़ा', pKar: 'कारीगर', pGrow: 'बढ़ोतरी', pCheck: 'ख़ुद की जाँच',
    gDo: 'आज करें', gSell: 'बेचें', gMake: 'बनाएँ-ख़रीदें', gStk: 'स्टॉक', gMon: 'पैसा', gChk: 'जाँच',
    do_collect: 'वसूली', do_call: 'फ़ोन', do_make: 'बनाना शुरू करें', do_buy: 'कपड़ा ऑर्डर करें', do_clear: 'डेड स्टॉक निकालें', do_ret: 'रिटर्न घटाएँ', do_cash: 'कैश कम पड़ेगा', do_season: 'ज़ोर लगाएँ:',
    pWeek: 'हफ़्ता', pIn: 'आएगा', pInLate: 'देर वाले बिल (आधे)', pOutV: 'वेंडर', pOutR: 'चालू ख़र्च', pBal: 'बैलेंस', pOpen: 'अभी बैंक में', pOldOut: 'पुराना बकाया नहीं गिना',
    pWeekly: 'इस हफ़्ते', pwThis: 'इस हफ़्ते बिका', pwTgtW: 'हफ़्ते का टारगेट', pwMtd: 'इस महीने अब तक', pwLast: 'पिछला हफ़्ता', pwPush: 'अभी किन पर ज़ोर दें', pwDo: 'इस हफ़्ते करें', pwWork: 'पिछला हफ़्ता काम आया?', pwStale: 'बिक्री डेटा सिर्फ़ %d तक। ताज़ा बिक्री अपलोड करें।',
    pLow: 'सबसे कम', pShort: '%d से कमी', pVendAll: 'वेंडर का बकाया', sk_fast: 'तेज़', sk_ok: 'ठीक', sk_slow: 'धीमा', sk_dead: 'डेड', pAge: '%n दिन पुराना', pOffer: 'इन्हें दें', pAtCost: 'लागत पर',
    pNeed: 'चाहिए', pOnPo: 'PO में', pOrderBy: '%d तक ऑर्डर करें', pOrderNow: 'अभी ऑर्डर करें', pNoRecipe: '%n डिज़ाइन की कपड़े की रेसिपी अभी नहीं है', pItem: 'आइटम',
    pMargin: 'मार्जिन', pCost: 'लागत', pPrice: 'दाम', pBest: 'सबसे ज़्यादा कमाई', pWorst: 'सबसे कम मार्जिन', pCredit: 'उधार देने की लागत', pCreditOf: 'उनकी बिक्री का %n%',
    pKnown: '%n डिज़ाइन की लागत पता है', pEarn: '90 दिन की कमाई', pWith: 'उनके पास', pRec30: '30 दिन में वापस', pClearIn: '%n दिन में ख़त्म', fl_stuck: 'अटका', fl_over: 'ज़्यादा काम', fl_late: 'देर', fl_ok: 'ठीक',
    pDeepen: 'इन शहरों में और दुकानें जोड़ें', pSeed: 'इन राज्यों में बढ़ें', pCities: 'शहर', pAvg: 'प्रति दुकान', pShare: 'हिस्सा', pPros: 'नई दुकानें मिलीं', pNoPros: 'अभी कोई रिसर्च सेव नहीं है।',
    pLearn0: 'प्लान हर दिन अपनी एक कॉपी रखता है। पहली जाँच 7 दिन बाद (फ़ोन और वसूली) और 30 दिन बाद (अनुमान) दिखेगी।',
    pFcAcc: 'अनुमान बनाम असली', pErr: '%n% का फ़र्क', pCallRes: 'पिछली फ़ोन लिस्ट', pOrdered: '%n में से %a ने ऑर्डर दिया', pColRes: 'पिछली वसूली लिस्ट', pPaidN: '%n में से %a ने दिया', pSince: 'कॉपी कब से',
    pSet: 'सेटिंग', pSaveW: 'सेव', pNewAl: 'अलर्ट', pAlerts: 'फ़ोन अलर्ट', pAlOn: 'इस फ़ोन पर अलर्ट चालू करें', pAlOff: 'इस फ़ोन पर बंद करें', pAlTest: 'टेस्ट अलर्ट भेजें',
    pAlIsOn: 'इस फ़ोन पर अलर्ट चालू हैं।', pAlNo: 'यह फ़ोन या ब्राउज़र अलर्ट नहीं दिखा सकता।', pAlDenied: 'अलर्ट बंद हैं। फ़ोन सेटिंग में नोटिफ़िकेशन चालू करें, फिर कोशिश करें।',
    pAlIphone: 'iPhone: Share › Add to Home Screen, वहीं से रूह खोलें, चालू करें।',
    pAlWhat: 'सुबह की लिस्ट, कम कैश, त्योहार की ख़रीद, शांत ग्राहक। सुबह 8:30 से रात 8:30।', pAlSent: 'टेस्ट भेजा गया। कुछ सेकंड में आ जाएगा।',
    pSeason: 'सीज़न', pPeak: 'त्योहार', pLagan: 'लगन', pDip: 'मंदा सीज़न', pBuyNow: 'अभी चालू', pBuy: 'दुकानें ख़रीदती हैं', pAllIndia: 'पूरा भारत',
    pCustN: '%n ग्राहक · बिक्री का %s%', pMore: '%n% ज़्यादा', pLess: '%n% कम', pNormal: 'सामान्य', pNoData: 'इस महीने की बिक्री अभी अपलोड नहीं हुई', pStates: 'राज्य',
    pRet: 'रिटर्न', pRetT: 'टारगेट %n%', pRet90: 'पिछले 90 दिन %n%', pRetCut: 'रिटर्न घटाने हैं', pRetOver: '%n ग्राहक टारगेट से ऊपर · %v ज़्यादा',
    hPlan: 'बिक्री प्लान: हर ग्राहक का टारगेट = उसकी आम महीने की ख़रीद (पिछले 6 महीने, हाल के महीने ज़्यादा गिने जाते हैं) और ऊपर से बढ़त %। अभी फ़ोन करें = आम ऑर्डर का समय निकल गया। '
      + 'पहले वसूली = ग्रेड D या 180 दिन से ज़्यादा देर का बिल। अनुमान: पिछले 30 और 90 दिन की बिक्री से अगले 30, 60 और 90 दिन के पीस, रिटर्न घटाकर। '
      + 'बनाने का प्लान: बनाने के दिन और कवर के दिन के लिए ज़रूरी पीस, स्टॉक और बन रहे लॉट घटाकर; शुरू करने की तारीख़ = स्टॉक ख़त्म होने का दिन, बनाने के दिन घटाकर। '
      + 'सीज़न: त्योहार, लगन और मंदा सीज़न हर राज्य के हिसाब से गिने जाते हैं (राज्य = ग्राहक का GST नंबर), उस समय जब दुकानें ख़रीदती हैं, यानी त्योहार से पहले। '
      + 'इस्तेमाल हुए नंबर अपलोड › सेटिंग में हैं।',
    health: 'बिज़नेस हेल्थ', today: 'आज यह करें', growth: 'बढ़त', dues: 'बकाया', returns: 'रिटर्न', speed: 'भुगतान गति',
    collect: 'वसूली', call: 'फ़ोन', make: 'फिर बनाएँ', clear: 'स्टॉक निकालें', sales: 'बिक्री 90 दिन', prev: 'पहले',
    o90: '90 दिन से ऊपर', payDays: 'बिल भुगतान (औसत)', in30: 'आएगा · 30 दिन', out30: 'जाएगा · 30 दिन', forecast: 'अगला महीना (अनुमान)',
    months: 'महीने की बिक्री', orders: 'ऑर्डर', ret: 'रिटर्न', rto: 'RTO', stock: 'स्टॉक', sold: 'बिका 90 दिन', last: 'आख़िरी ऑर्डर',
    Active: 'चालू', Quiet: 'शांत', Lost: 'खोया', search: 'खोजें', none: 'कुछ नहीं', upto: 'डेटा तक', rows: 'लाइन', all: 'सभी',
    noMoney: 'पैसे की स्क्रीन केवल मालिक के लिए।', h1: 'Google ऐप नई रिपोर्ट पढ़ता है। यहाँ नतीजे दिखते हैं।',
    dash: 'इस साल', netSales: 'शुद्ध बिक्री', thisMonth: 'इस महीने', recv: 'लेना है', pay: 'देना है', rcpt: 'इस महीने मिला',
    paid: 'इस महीने दिया', pcs: 'पीस', topCust: 'बड़े ग्राहक', topDes: 'बड़े डिज़ाइन',
    byMonth: 'महीने', byCh: 'चैनल', bySize: 'साइज़', byCol: 'रंग', byRet: 'रिटर्न', ch: 'चैनल', month: 'महीना', amt: 'बिक्री', qty: 'पीस',
    retPct: 'रिटर्न %', size: 'साइज़', colour: 'रंग', design: 'डिज़ाइन', parties: 'पार्टी', d90: '90 दिन',
    cust1: 'ग्राहक', vend1: 'वेंडर', toApprove: 'मंज़ूरी बाकी', approved: 'मंज़ूर', approve: 'मंज़ूर', approveAll: 'सब मंज़ूर करें',
    score: 'स्कोर', setTo: 'ग्रेड बदलें', saved: 'सेव हुआ', sureAll: '%n ग्रेड मंज़ूर करें?', testOnly: 'TEST',
    why_black: 'ब्लैक लिस्ट', why_ret: 'ज़्यादा रिटर्न', why_slow: 'देर से भुगतान', why_old: 'पुराना बकाया', why_big: 'बड़ा ग्राहक', why_steady: 'हर महीने ख़रीद',
    why_small: 'छोटा ग्राहक', why_bigv: 'बड़ा सप्लायर', why_none: 'कोई बिल नहीं', Inactive: 'बंद', New: 'नया',
    why_new: 'नया, कम बिल', why_fast: 'समय पर भुगतान', why_fall: 'बिक्री घट रही', why_grow: 'बिक्री बढ़ रही', why_disc: 'ज़्यादा छूट', why_late: 'माल देर से',
    why_ontime: 'माल समय पर', why_short: 'कम माल', why_costly: 'महँगा', why_credit: 'लंबा उधार', why_cash: 'कम उधार', why_part: 'अधूरा डेटा',
    lateBy: '%n दिन देर', factsW: '5 में से %n बातें',
    bills: 'बिल', toPay: 'देना है', late: 'देर', latePo: 'देर वाली PO लाइन', lines: 'लाइन', pend: 'बाकी', kar: 'कारीगर', given: 'दिया',
    back: 'वापस', withThem: 'उनके पास', holds: 'क्वालिटी होल्ड', ven: 'वेंडर', cSide: 'ग्राहक की ओर', vSide: 'वेंडर की ओर', due: 'बकाया',
    adv: 'एडवांस', black: 'ब्लैक लिस्ट', net: 'शुद्ध', can: 'रद्द',
    hGr: '100 में स्कोर, पिछले 12 महीने। A+ 90+, A 80–89, B+ 70–79, B 60–69, C+ 50–59, C 40–49, D 40 से कम। '
      + 'ग्राहक: भुगतान की गति 35, शुद्ध बिक्री 25, रिटर्न 15, नियमित ख़रीद 10, बढ़त 10, छूट 5। '
      + 'वेंडर: समय पर माल 30, क्वालिटी 30, पूरा माल 10, रेट 15, उधार के दिन 15। '
      + 'एजेंट: वसूली 35, बिक्री 25, चालू ग्राहक 15, बढ़त 10, रिटर्न 10, ब्लैक लिस्ट 5। '
      + 'जिस हिस्से का डेटा नहीं है वह नहीं गिना जाता। 180 दिन से ज़्यादा देर का बिल: ज़्यादा से ज़्यादा C। ब्लैक लिस्ट: D। 3 से कम बिल या पहला बिल पिछले 90 दिन में: नया। '
      + 'मंज़ूर से ग्रेड रहता है; ⋯ से बदलें। पैरेलल रन में मंज़ूरी सिर्फ़ TEST है।' },
  bn: { title: 'ব্যবসা বিশ্লেষণ', deskTitle: 'ওনার্স ডেস্ক', newLook: 'নতুন রূপ', mTargets: 'টার্গেট', mSeasonY: 'সিজন ও বছর', mForecast: 'ফোরকাস্ট ও গ্রো', alsoW: 'আরও', filter: 'ফিল্টার', more: 'আরও', total: 'মোট', every: 'প্রতি ~%n দিনে অর্ডার', checkStock: 'স্টক দেখুন', cover: '~%n দিনের স্টক', tillDay: '%d পর্যন্ত', inJob: 'জব কার্ডে', dueIn30: '৩০ দিনে দেয়', lateHalf: 'দেরি, অর্ধেক ধরা', oldDues: '১৮০ দিনের বেশি দেরি', toPayAll: 'দেনা (সব)', retReport: 'রিটার্ন রিপোর্ট', listRep: 'লিস্টিং রিপোর্ট', fileW: 'ফাইল', partiesW: 'পার্টি', lateLots: 'দেরির লট', job: 'লট', stage: 'স্টেজ', sett: 'সেটিং', hSet: 'প্যারালাল রানে সেটিং Google অ্যাপে বদলান।', h_growth: 'বিক্রি বৃদ্ধি', h_ret: 'রিটার্ন', h_paid: 'বকেয়া = দিনের বিক্রি', h_stockdays: 'স্টকের দিন', h_ontime: 'সময়ে তৈরি ও কেনা', h_top5: 'সেরা ৫ দোকান থেকে বিক্রি', doThis: 'এটা করুন', hlt: 'পোর্টাল হেলথ', typeMonth: 'এই মাসে লিখুন', saveW: 'সেভ', m_tier: 'টিয়ার', m_rating: 'রেটিং', m_ret: 'রিটার্ন %', m_sellerRet: 'সেলার রিটার্ন %', m_regional: 'রিজিওনাল %', m_buyerRet: 'বায়ার রিটার্ন %', m_rto: 'RTO %', m_cancel: 'বাতিল %', t_ret: 'অনেক ফেরত আসে', t_restock: 'আবার স্টক করুন', t_search: 'খোঁজা সাইজ স্টকে', t_slow: 'স্টকে ডিজাইন, ৯০ দিনে অনলাইনে ০–১ বিক্রি', perMonth: 'মাসে', shipped: 'পাঠানো', amtW: 'টাকা', daysH: 'দিন', books: 'খাতা', checks: 'চেক', fc3: 'পরের ৩ মাস', missing: 'এই মাসে খরচ আসেনি', cashHigh: 'নগদ জমছে', avg: 'সাধারণত', closing: 'ব্যালান্স', inc: 'এল', outW: 'গেল', ledgers: 'খাতা', openBills: 'খোলা বিল', bought: 'কেনা ডিজাইন', pays: 'পেমেন্ট', months12: '১২ মাস', close: 'বন্ধ', siTop: 'শীর্ষ চ্যানেল', siRet: 'রিটার্ন', siMoM: 'গত মাসের তুলনায়', siCalm: 'বিক্রি স্থিতিশীল — শীর্ষ চ্যানেলে মাল রাখুন।', miLever: '১৮০ দিনের পুরনো বকেয়া সবচেয়ে বড় বোঝা — আগে এটাই আদায় করুন, নগদ খুলবে।', miCalm: 'আদায় ঠিক আছে — পরের ৩০ দিন সচল রাখুন।', in30lbl: '৩০ দিনে আসবে', pcsLeft: 'পিস স্টকে', stMakeW: 'বানাতে হবে', stClearW: 'ডেড সরাতে হবে', stTurn: 'দ্রুত বিক্রিরগুলো বানান ও ডেড ডিজাইন সরান — স্টক নগদ হবে।', stCalm: 'স্টক সুষম — দ্রুত বিক্রিরগুলো রাখুন।', hiCarry: 'স্কোর টেনে নিচ্ছে', hiWeak: 'দুর্বলতা হলো', hiLever: 'এখন সবচেয়ে বড় সুযোগ', hiFix: 'উন্নত করুন', hiUpto: 'পর্যন্ত', hiPts: 'পয়েন্ট', hiMore: 'অন্য যেকোনো পদক্ষেপের চেয়ে বেশি', bStrong: 'শক্তিশালী', bSteady: 'মোটামুটি', bWeak: 'উন্নতি দরকার', home: 'হেলথ', cust: 'গ্রাহক', des: 'ডিজাইন', money: 'টাকা', mkt: 'মার্কেটপ্লেস', up: 'আপলোড',
    sal: 'বিক্রি', gr: 'গ্রেড', buy: 'কেনা', ag: 'এজেন্ট', gStock: 'স্টক', gOver: 'সারাংশ',
    plan: 'প্ল্যান', pSales: 'বিক্রির প্ল্যান', pFc: 'অনুমান', pMake: 'তৈরির প্ল্যান', pTarget: 'টার্গেট', pDone: 'হয়েছে', pGo: 'বাকি', pByNow: 'এতদিনে হওয়া উচিত',
    pCall: 'এখনই ফোন করুন', pCollect: 'আগে আদায়', pDoneC: 'টার্গেট পূর্ণ', pWait: 'এখনও সময় আছে', pNext: 'পরের অর্ডার ~%d', pD30: '৩০ দিন', pD60: '৬০ দিন',
    pLasts: 'স্টক চলবে', pInProd: 'তৈরি হচ্ছে', pPre: 'প্রি-অর্ডার', pMakeN: '%n পিস বানান', pNow: 'এখনই শুরু করুন', pBy: '%d-এর মধ্যে শুরু করুন', pMonth: 'মাসে ~%n বিক্রি',
    pEnds: 'স্টক শেষ %d', pAll: '%nটি ডিজাইন · %q পিস · %v', pWorth: 'মূল্য', pGrowth: 'বৃদ্ধি %n%', pTyped: 'টার্গেট আপনি লিখেছেন',
    pSpeed: 'গতি', pSpShops: 'দোকান: বিল থেকে বিক্রি', pSpNone: 'এখনও কোনো দোকান তার বিক্রির ফাইল দেয়নি। দোকান গ্রাহক অ্যাপে বিক্রি দিলে এখানে দেখাবে আমাদের মাল সেখানে কত দিনে বিক্রি হয়।',
    pSpDays: 'বিক্রির দিন', pSp30: '৩০ দিনে বিক্রি', pSpFast: 'দোকানে সবচেয়ে তাড়াতাড়ি বিক্রি', pSpSlow: 'দোকানে সবচেয়ে ধীরে', pSpShopsN: 'দোকান', pSpNewFast: 'নতুন ডিজাইন যা সবচেয়ে দ্রুত গেছে', pSpNewSlow: 'নতুন ডিজাইন যা স্টকে আটকে',
    pSpFirst: 'প্রথম বিল', pSp30q: 'প্রথম ৩০ দিনে বিক্রি', pSpHave: 'স্টকে', pSpWait: 'প্রথম বিলের আগে পড়ে ছিল', pSpDow: 'কোন দিন সবচেয়ে বেশি বিল (গত ৬ মাস)',
    pSpHelp: 'দিন গোনা হয় আমাদের বিল থেকে দোকানের নিজের বিক্রি পর্যন্ত, পুরনো বিল আগে। দোকান সব বিক্রি দিলে তবেই এটা ঠিক। নতুন ডিজাইন: গত ৬ মাসে প্রথম বিল।',
    ibMany: 'ফাইল %a / %b', ibNeed: 'রিপোর্ট বাছুন', ibBad: 'পড়া যায়নি', ibNot: 'যোগ হয়নি', ibManyHelp: 'অনেক ফাইল একসাথে বাছতে পারেন।', ibRes: 'এইমাত্র দেওয়া ফাইল',
    ibUp: 'যেকোনো ফাইল দিন', ibHelp: 'Excel, CSV বা PDF, যেমন আছে তেমন। অ্যাপ পড়ে নিজেই বোঝে কোন রিপোর্ট।', ibRead: 'ফাইল পড়া হচ্ছে…', ibKept: 'ফাইল পড়ে রাখা হয়েছে', ibWait: 'পড়া হয়েছে · খাতায় যোগ বাকি',
    ibPhoto: 'ছবি বা স্ক্যান করা কাগজ এখনও পড়া যায় না। Excel, CSV বা সফটওয়্যারের PDF দিন।', ibXls: 'এই পুরনো Excel (.xls) এখনও পড়া যায় না। .xlsx বা CSV হিসেবে সেভ করুন।', ibEmpty: 'এই ফাইল থেকে কিছু পড়া যায়নি।',
    ibBox: 'দেওয়া ফাইল', k_sales: 'বিক্রি', k_returns: 'ফেরত', k_outstanding: 'বাকি', k_stock: 'স্টক', k_purchase: 'কেনা', k_bank: 'ব্যাংক', k_ledger: 'খাতা', k_market: 'মার্কেটপ্লেস', k_unknown: 'কোন রিপোর্ট বোঝা যায়নি',
    ibAdd: 'খাতায় যোগ করুন', ibKeep: 'ফাইল রেখে দিন', ibCancel: 'বাতিল', ibWhich: 'এটা কোন রিপোর্ট?', ibNotThis: 'এই রিপোর্ট নয়? বাছুন:', ibOnlyKept: 'এই ধরনের ফাইল এখন শুধু রাখা হয়। এতে কোনো সংখ্যা বদলায় না।',
    ibAdding: 'যোগ হচ্ছে… %n%', ibDone: 'খাতায় যোগ হয়েছে', ibNew: 'নতুন', ibChg: 'বদলেছে', ibSame: 'আগেই ছিল', ibLeft: 'লাইন বাদ (টোটাল, ফাঁকা)', ibSoon: 'সংখ্যা প্রায় এক মিনিটে বদলাবে।', ibAdded: 'যোগ হয়েছে', ibHalf: 'অসম্পূর্ণ · ফাইল আবার দিন',
    ibKeptOnly: 'রাখা আছে · খাতায় যোগ হয়নি', ibAsOn: 'তারিখ',
    drAsk: 'একটি Google Drive রিডার "Ruh Reports" ফোল্ডার থেকে রিপোর্ট পাঠাতে চায়', drAllow: 'অনুমতি দিন', drOn: 'Drive ফোল্ডার "Ruh Reports" প্রতি ঘণ্টায় পড়া হয়। শেষ দেখা', drFrom: 'Drive থেকে', drUnsure: 'কোন রিপোর্ট বোঝা যায়নি · এখানে দিয়ে বাছুন', drNotRead: 'পড়া যায়নি',
    pToday: 'আজ', pBuyT: 'কেনা', pStock: 'স্টক', pCash: 'ক্যাশ', pProfit: 'লাভ', pKar: 'কারিগর', pGrow: 'বৃদ্ধি', pCheck: 'নিজের যাচাই',
    gDo: 'আজ করুন', gSell: 'বিক্রি', gMake: 'বানান-কিনুন', gStk: 'স্টক', gMon: 'টাকা', gChk: 'যাচাই',
    do_collect: 'আদায়', do_call: 'ফোন', do_make: 'বানানো শুরু করুন', do_buy: 'কাপড় অর্ডার করুন', do_clear: 'অচল স্টক ছাড়ুন', do_ret: 'রিটার্ন কমান', do_cash: 'ক্যাশ কম পড়বে', do_season: 'জোর দিন:',
    pWeek: 'সপ্তাহ', pIn: 'আসবে', pInLate: 'দেরির বিল (অর্ধেক)', pOutV: 'ভেন্ডর', pOutR: 'চলতি খরচ', pBal: 'ব্যালেন্স', pOpen: 'এখন ব্যাংকে', pOldOut: 'পুরনো বকেয়া ধরা হয়নি',
    pWeekly: 'এই সপ্তাহ', pwThis: 'এই সপ্তাহে বিক্রি', pwTgtW: 'সপ্তাহের টার্গেট', pwMtd: 'এই মাসে এ পর্যন্ত', pwLast: 'গত সপ্তাহ', pwPush: 'এখন কাদের ওপর জোর', pwDo: 'এই সপ্তাহে করুন', pwWork: 'গত সপ্তাহ কাজে এল?', pwStale: 'বিক্রির ডেটা শুধু %d পর্যন্ত। সর্বশেষ বিক্রি আপলোড করুন।',
    pLow: 'সবচেয়ে কম', pShort: '%d থেকে ঘাটতি', pVendAll: 'ভেন্ডরের বকেয়া', sk_fast: 'দ্রুত', sk_ok: 'ঠিক', sk_slow: 'ধীর', sk_dead: 'অচল', pAge: '%n দিন পুরনো', pOffer: 'এদের দিন', pAtCost: 'খরচ দামে',
    pNeed: 'দরকার', pOnPo: 'PO-তে', pOrderBy: '%d-এর মধ্যে অর্ডার', pOrderNow: 'এখনই অর্ডার করুন', pNoRecipe: '%nটি ডিজাইনের কাপড়ের রেসিপি এখনও নেই', pItem: 'আইটেম',
    pMargin: 'মার্জিন', pCost: 'খরচ', pPrice: 'দাম', pBest: 'সবচেয়ে বেশি আয়', pWorst: 'সবচেয়ে কম মার্জিন', pCredit: 'বাকি দেওয়ার খরচ', pCreditOf: 'তাদের বিক্রির %n%',
    pKnown: '%nটি ডিজাইনের খরচ জানা', pEarn: '৯০ দিনের আয়', pWith: 'তাদের কাছে', pRec30: '৩০ দিনে ফেরত', pClearIn: '%n দিনে শেষ', fl_stuck: 'আটকে', fl_over: 'বেশি কাজ', fl_late: 'দেরি', fl_ok: 'ঠিক',
    pDeepen: 'এই শহরে আরও দোকান যোগ করুন', pSeed: 'এই রাজ্যে বাড়ুন', pCities: 'শহর', pAvg: 'প্রতি দোকান', pShare: 'অংশ', pPros: 'নতুন দোকান পাওয়া গেছে', pNoPros: 'এখনও কোনো রিসার্চ সেভ হয়নি।',
    pLearn0: 'প্ল্যান প্রতিদিন নিজের একটি কপি রাখে। প্রথম যাচাই ৭ দিন পরে (ফোন ও আদায়) এবং ৩০ দিন পরে (অনুমান) দেখা যাবে।',
    pFcAcc: 'অনুমান বনাম আসল', pErr: '%n% তফাত', pCallRes: 'গত ফোন তালিকা', pOrdered: '%n জনের মধ্যে %a জন অর্ডার দিয়েছে', pColRes: 'গত আদায় তালিকা', pPaidN: '%n জনের মধ্যে %a জন দিয়েছে', pSince: 'কপি কবে থেকে',
    pSet: 'সেটিংস', pSaveW: 'সেভ', pNewAl: 'অ্যালার্ট', pAlerts: 'ফোন অ্যালার্ট', pAlOn: 'এই ফোনে অ্যালার্ট চালু করুন', pAlOff: 'এই ফোনে বন্ধ করুন', pAlTest: 'টেস্ট অ্যালার্ট পাঠান',
    pAlIsOn: 'এই ফোনে অ্যালার্ট চালু আছে।', pAlNo: 'এই ফোন বা ব্রাউজার অ্যালার্ট দেখাতে পারে না।', pAlDenied: 'অ্যালার্ট বন্ধ। ফোন সেটিংসে নোটিফিকেশন চালু করে আবার চেষ্টা করুন।',
    pAlIphone: 'iPhone: Share › Add to Home Screen, সেখান থেকে রুহ খুলুন, চালু করুন।',
    pAlWhat: 'সকালের তালিকা, কম ক্যাশ, উৎসবের কেনা, চুপ গ্রাহক। সকাল ৮:৩০ থেকে রাত ৮:৩০।', pAlSent: 'টেস্ট পাঠানো হয়েছে। কয়েক সেকেন্ডে পৌঁছাবে।',
    pSeason: 'সিজন', pPeak: 'উৎসব', pLagan: 'বিয়ের মরসুম', pDip: 'মন্দা সিজন', pBuyNow: 'এখন চলছে', pBuy: 'দোকান কেনে', pAllIndia: 'সারা ভারত',
    pCustN: '%n জন গ্রাহক · বিক্রির %s%', pMore: '%n% বেশি', pLess: '%n% কম', pNormal: 'স্বাভাবিক', pNoData: 'এই মাসের বিক্রি এখনও আপলোড হয়নি', pStates: 'রাজ্য',
    pRet: 'রিটার্ন', pRetT: 'টার্গেট %n%', pRet90: 'গত ৯০ দিন %n%', pRetCut: 'যে রিটার্ন কমাতে হবে', pRetOver: '%n জন গ্রাহক টার্গেটের ওপরে · %v বেশি',
    hPlan: 'বিক্রির প্ল্যান: প্রতি গ্রাহকের টার্গেট = তার সাধারণ মাসিক কেনা (গত ৬ মাস, সাম্প্রতিক মাস বেশি ধরা হয়) আর তার ওপর বৃদ্ধি %। এখনই ফোন করুন = সাধারণ অর্ডারের সময় পেরিয়ে গেছে। '
      + 'আগে আদায় = গ্রেড D বা ১৮০ দিনের বেশি দেরির বিল। অনুমান: গত ৩০ ও ৯০ দিনের বিক্রি থেকে পরের ৩০, ৬০ ও ৯০ দিনের পিস, রিটার্ন বাদ দিয়ে। '
      + 'তৈরির প্ল্যান: তৈরির দিন ও কভারের দিনের জন্য দরকারি পিস, স্টক ও তৈরি হতে থাকা লট বাদ দিয়ে; শুরুর তারিখ = স্টক শেষ হওয়ার দিন থেকে তৈরির দিন বাদ। '
      + 'সিজন: উৎসব, বিয়ের মরসুম ও মন্দা সিজন রাজ্য ধরে গোনা হয় (রাজ্য = গ্রাহকের GST নম্বর), দোকান যখন কেনে তখন, অর্থাৎ উৎসবের আগে। '
      + 'ব্যবহৃত সংখ্যা আপলোড › সেটিংস-এ আছে।',
    health: 'ব্যবসার হেলথ', today: 'আজ এটা করুন', growth: 'বৃদ্ধি', dues: 'বকেয়া', returns: 'রিটার্ন', speed: 'পেমেন্টের গতি',
    collect: 'আদায়', call: 'ফোন', make: 'আবার বানান', clear: 'স্টক বের করুন', sales: 'বিক্রি ৯০ দিন', prev: 'আগে',
    o90: '৯০ দিনের বেশি', payDays: 'বিল শোধ (গড়)', in30: 'আসবে · ৩০ দিন', out30: 'যাবে · ৩০ দিন', forecast: 'পরের মাস (অনুমান)',
    months: 'মাসের বিক্রি', orders: 'অর্ডার', ret: 'রিটার্ন', rto: 'RTO', stock: 'স্টক', sold: 'বিক্রি ৯০ দিন', last: 'শেষ অর্ডার',
    Active: 'চালু', Quiet: 'চুপ', Lost: 'হারানো', search: 'খুঁজুন', none: 'কিছু নেই', upto: 'ডেটা পর্যন্ত', rows: 'লাইন', all: 'সব',
    noMoney: 'টাকার স্ক্রিন শুধু মালিকের জন্য।', h1: 'Google অ্যাপ নতুন রিপোর্ট পড়ে। এখানে ফল দেখা যায়।',
    dash: 'এই বছর', netSales: 'নেট বিক্রি', thisMonth: 'এই মাসে', recv: 'পাওনা', pay: 'দেনা', rcpt: 'এই মাসে পাওয়া',
    paid: 'এই মাসে দেওয়া', pcs: 'পিস', topCust: 'বড় গ্রাহক', topDes: 'বড় ডিজাইন',
    byMonth: 'মাস', byCh: 'চ্যানেল', bySize: 'সাইজ', byCol: 'রং', byRet: 'রিটার্ন', ch: 'চ্যানেল', month: 'মাস', amt: 'বিক্রি', qty: 'পিস',
    retPct: 'রিটার্ন %', size: 'সাইজ', colour: 'রং', design: 'ডিজাইন', parties: 'পার্টি', d90: '৯০ দিন',
    cust1: 'গ্রাহক', vend1: 'ভেন্ডর', toApprove: 'অনুমোদন বাকি', approved: 'অনুমোদিত', approve: 'অনুমোদন', approveAll: 'সব অনুমোদন',
    score: 'স্কোর', setTo: 'গ্রেড বদলান', saved: 'সেভ হয়েছে', sureAll: '%n গ্রেড অনুমোদন করবেন?', testOnly: 'TEST',
    why_black: 'ব্ল্যাক লিস্ট', why_ret: 'বেশি রিটার্ন', why_slow: 'দেরিতে পেমেন্ট', why_old: 'পুরনো বকেয়া', why_big: 'বড় ক্রেতা', why_steady: 'প্রতি মাসে কেনে',
    why_small: 'ছোট ক্রেতা', why_bigv: 'বড় সাপ্লায়ার', why_none: 'কোনো বিল নেই', Inactive: 'বন্ধ', New: 'নতুন',
    why_new: 'নতুন, কম বিল', why_fast: 'সময়মতো পেমেন্ট', why_fall: 'বিক্রি কমছে', why_grow: 'বিক্রি বাড়ছে', why_disc: 'বেশি ছাড়', why_late: 'মাল দেরিতে',
    why_ontime: 'মাল সময়মতো', why_short: 'কম মাল', why_costly: 'দামি', why_credit: 'লম্বা বাকি', why_cash: 'কম বাকি', why_part: 'আংশিক ডেটা',
    lateBy: '%n দিন দেরি', factsW: '৫টির মধ্যে %nটি তথ্য',
    bills: 'বিল', toPay: 'দেনা', late: 'দেরি', latePo: 'দেরির PO লাইন', lines: 'লাইন', pend: 'বাকি', kar: 'কারিগর', given: 'দেওয়া',
    back: 'ফেরত', withThem: 'ওদের কাছে', holds: 'কোয়ালিটি হোল্ড', ven: 'ভেন্ডর', cSide: 'গ্রাহকের দিক', vSide: 'ভেন্ডরের দিক', due: 'বকেয়া',
    adv: 'অ্যাডভান্স', black: 'ব্ল্যাক লিস্ট', net: 'নেট', can: 'বাতিল',
    hGr: '১০০-র মধ্যে স্কোর, গত ১২ মাস। A+ ৯০+, A ৮০–৮৯, B+ ৭০–৭৯, B ৬০–৬৯, C+ ৫০–৫৯, C ৪০–৪৯, D ৪০-এর কম। '
      + 'গ্রাহক: পেমেন্টের গতি ৩৫, নেট বিক্রি ২৫, রিটার্ন ১৫, নিয়মিত কেনা ১০, বৃদ্ধি ১০, ছাড় ৫। '
      + 'ভেন্ডর: সময়মতো মাল ৩০, কোয়ালিটি ৩০, পুরো মাল ১০, দাম ১৫, বাকির দিন ১৫। '
      + 'এজেন্ট: আদায় ৩৫, বিক্রি ২৫, চালু গ্রাহক ১৫, বৃদ্ধি ১০, রিটার্ন ১০, ব্ল্যাক লিস্ট ৫। '
      + 'যে অংশের ডেটা নেই তা ধরা হয় না। ১৮০ দিনের বেশি দেরির বিল: সর্বোচ্চ C। ব্ল্যাক লিস্ট: D। ৩টির কম বিল বা প্রথম বিল গত ৯০ দিনে: নতুন। '
      + 'অনুমোদনে গ্রেড থাকে; ⋯ দিয়ে বদলান। প্যারালাল রানে অনুমোদন শুধু TEST।' },
};
const L = pick(W);
const M = (v) => (v == null || v === '' ? '–' : fmtMoney(Math.round(Number(v) || 0), { short: true }));   // whole rupees (tester T4)
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const GRADES = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D'];   // 7 steps (Ankit 6 Dec 2026)
const STN = { '01': ['J&K', 'जम्मू-कश्मीर', 'জম্মু-কাশ্মীর'], '02': ['Himachal', 'हिमाचल', 'হিমাচল'], '03': ['Punjab', 'पंजाब', 'পাঞ্জাব'], '05': ['Uttarakhand', 'उत्तराखंड', 'উত্তরাখণ্ড'],
  '06': ['Haryana', 'हरियाणा', 'হরিয়ানা'], '07': ['Delhi', 'दिल्ली', 'দিল্লি'], '08': ['Rajasthan', 'राजस्थान', 'রাজস্থান'], '09': ['UP', 'उत्तर प्रदेश', 'উত্তর প্রদেশ'], 10: ['Bihar', 'बिहार', 'বিহার'],
  16: ['Tripura', 'त्रिपुरा', 'ত্রিপুরা'], 18: ['Assam', 'असम', 'আসাম'], 19: ['West Bengal', 'पश्चिम बंगाल', 'পশ্চিমবঙ্গ'], 20: ['Jharkhand', 'झारखंड', 'ঝাড়খণ্ড'], 21: ['Odisha', 'ओडिशा', 'ওড়িশা'],
  22: ['Chhattisgarh', 'छत्तीसगढ़', 'ছত্তিশগড়'], 23: ['MP', 'मध्य प्रदेश', 'মধ্যপ্রদেশ'], 24: ['Gujarat', 'गुजरात', 'গুজরাট'], 27: ['Maharashtra', 'महाराष्ट्र', 'মহারাষ্ট্র'], 29: ['Karnataka', 'कर्नाटक', 'কর্ণাটক'],
  30: ['Goa', 'गोवा', 'গোয়া'], 32: ['Kerala', 'केरल', 'কেরালা'], 33: ['Tamil Nadu', 'तमिलनाडु', 'তামিলনাড়ু'], 34: ['Puducherry', 'पुडुचेरी', 'পুদুচেরি'], 36: ['Telangana', 'तेलंगाना', 'তেলেঙ্গানা'],
  37: ['Andhra', 'आंध्र', 'অন্ধ্র'], '00': ['Other', 'अन्य', 'অন্যান্য'] };
// our own reports the inbox knows (6 Dec 2026): [English, Hindi, Bengali]
const RN = { sales: ['Sales', 'बिक्री', 'বিক্রি'], returns: ['Sales returns', 'बिक्री वापसी', 'বিক্রি ফেরত'], purchase: ['Purchases', 'ख़रीद', 'কেনা'], expense: ['Expenses', 'ख़र्च', 'খরচ'],
  debtors: ['Customer dues', 'ग्राहक बकाया', 'গ্রাহকের বাকি'], creditors: ['Vendor dues', 'वेंडर बकाया', 'ভেন্ডরের বাকি'], debtorsLedger: ['Customer ledger (bill to receipt)', 'ग्राहक खाता (बिल से रसीद)', 'গ্রাহক খাতা (বিল থেকে রসিদ)'],
  ledgerLines: ['Ledger lines of every party', 'हर पार्टी के खाते की लाइनें', 'প্রতিটি পার্টির খাতার লাইন'],
  creditorsLedger: ['Vendor ledger (bill to payment)', 'वेंडर खाता (बिल से पेमेंट)', 'ভেন্ডর খাতা (বিল থেকে পেমেন্ট)'], books: ['Ledger accounts', 'लेजर खाते', 'লেজার খাতা'], stockAge: ['Stock ageing', 'स्टॉक की उम्र', 'স্টকের বয়স'],
  bank: ['Bank statement', 'बैंक स्टेटमेंट', 'ব্যাংক স্টেটমেন্ট'], salary: ['Salary sheet', 'सैलरी शीट', 'বেতন শিট'], ads: ['Ad spend', 'विज्ञापन ख़र्च', 'বিজ্ঞাপন খরচ'], market: ['Marketplace file', 'मार्केटप्लेस फ़ाइल', 'মার্কেটপ্লেস ফাইল'],
  contacts: ['Contact register', 'संपर्क रजिस्टर', 'যোগাযোগ রেজিস্টার'] };
const LGI = () => ({ hi: 1, bn: 2 }[LS.get ? LS.get('ruh.lang') : localStorage.getItem('ruh.lang')] || 0);
const stName = (c) => (STN[c] || [c])[LGI()] || (STN[c] || [c])[0];
// the planning numbers the owner may change himself (public.ruh_ba_setting_set): key -> [English, Hindi, Bengali, unit]
const SETS = { 'Sales Growth Target %': ['Sales growth target', 'बिक्री बढ़त का टारगेट', 'বিক্রি বৃদ্ধির টার্গেট', '%'], 'Return Rate Target %': ['Return rate target', 'रिटर्न का टारगेट', 'রিটার্নের টার্গেট', '%'],
  'Monthly Sales Target': ['This month\'s sales target (blank = worked out by itself)', 'इस महीने का बिक्री टारगेट (ख़ाली = अपने आप)', 'এই মাসের বিক্রির টার্গেট (ফাঁকা = নিজে থেকে)', '₹'],
  'Make Lead Days': ['Days to make a lot', 'लॉट बनाने के दिन', 'লট বানাতে দিন', 'd'], 'Stock Cover Days': ['Days of stock to keep', 'कितने दिन का स्टॉक रखें', 'কত দিনের স্টক রাখবেন', 'd'],
  'Minimum Lot Pcs': ['Smallest lot worth making', 'सबसे छोटा लॉट', 'সবচেয়ে ছোট লট', 'pcs'], 'Fabric Lead Days': ['Days to get fabric', 'कपड़ा आने के दिन', 'কাপড় আসতে দিন', 'd'],
  'Cost Of Money %': ['Cost of money in a year', 'पैसे की साल की लागत', 'টাকার বছরের খরচ', '%'], 'Cash In Bank': ['Cash in bank today (blank = from the ledgers)', 'आज बैंक में कैश (ख़ाली = लेजर से)', 'আজ ব্যাংকে ক্যাশ (ফাঁকা = লেজার থেকে)', '₹'],
  'Customer Credit Days': ['Customer credit days', 'ग्राहक के उधार के दिन', 'গ্রাহকের বাকির দিন', 'd'], 'Vendor Credit Days': ['Vendor credit days', 'वेंडर के उधार के दिन', 'ভেন্ডরের বাকির দিন', 'd'] };
const pushCan = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' && 'PushManager' in window && 'Notification' in window;
const keyBytes = (k) => { const t = String(k).replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)); };
const gName = (g) => (g === 'Inactive' || g === 'New' ? L(g) : g);
const HGO = { growth: 'sal', ret: 'sal', paid: 'money', stockdays: 'des', ontime: 'buy', top5: 'cust' };
const gTone = (g) => (g === 'A+' || g === 'A' ? 'green' : g === 'B+' || g === 'B' ? 'amber' : g === 'C+' || g === 'C' || g === 'D' ? 'red' : '');
const z = (v) => (Number(v) ? fmtNum(v) : '–');
const ym = (m) => `${fmtMonth(m)} '${String(m).slice(2, 4)}`;
// sizes on screen as the Ruh size chart (M–5XL = 38–50; T4 08:47); Free and others stay as they are
const RSZ = { M: '38', L: '40', XL: '42', XXL: '44', '2XL': '44', '3XL': '46', XXXL: '46', '4XL': '48', '5XL': '50' };
const sz = (v) => RSZ[String(v || '').toUpperCase()] || String(v ?? '');
const isPhone = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 899px)').matches;

// ---------- look (L9, 1 Dec 2026): Ruh Look Spec — cream page, white 12 px cards, maroon only for the one main action and the charts,
// soft greys, one number per card, one row of tabs, filters closed behind one button. Screen only: no data or save changes. ----------
const CSS = `<style>
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500;9..144,600&family=Jost:wght@300;400;500&display=swap');
.ba-main{padding:16px 12px 24px;max-width:1100px;margin:0 auto;display:grid;gap:16px;align-content:start;min-width:0}
@media(min-width:900px){.ba-main{max-width:1100px;padding:20px 24px 40px}}
.ba-h{display:flex;align-items:center;gap:12px;min-height:40px;flex-wrap:wrap}
.ba-h h2{font-family:Lora,serif;font-size:23px;font-weight:600;flex:1;min-width:0;margin:0;color:var(--maroon-deep);letter-spacing:.01em}
.ba-h h2::after{content:'';display:block;width:32px;height:3px;border-radius:3px;background:linear-gradient(90deg,var(--gold-2),var(--gold));margin-top:8px}
.ba-ic{width:34px;height:34px;border-radius:11px;background:linear-gradient(160deg,var(--maroon-soft),var(--edge-soft));color:var(--maroon);display:inline-grid;place-items:center;flex:none;font:600 14px var(--sans)}
.ba-ic .ic{color:var(--maroon)}
.ba-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
.ba-tile{border-radius:18px;padding:14px 15px;display:grid;gap:3px;text-align:left;min-height:0;height:auto;color:var(--ink);align-content:start;min-width:0;background:var(--card);border:1px solid var(--edge-soft);box-shadow:0 2px 12px rgba(70,30,25,.045)}
.ba-tile b{font:600 23px/1.1 Lora,serif;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink)}
.ba-tile span{font-size:12px;color:var(--mute);font-weight:600;overflow-wrap:anywhere;display:flex;align-items:center;gap:6px}
.ba-tile span::before{content:'';width:7px;height:7px;border-radius:2px;background:var(--gold-2);flex:none}
.ba-tile i{font-style:normal;font-size:11px;color:var(--mute);margin-top:1px}
.ba-tile.rose b{color:var(--red)}.ba-tile.rose span::before{background:var(--red)}
.ba-tile.sage b{color:var(--green)}.ba-tile.sage span::before{background:var(--green)}
.ba-tile.sand span::before{background:#9A4D08}.ba-tile.mist span::before{background:var(--info)}
.ba-tile.gold{background:linear-gradient(160deg,var(--maroon),var(--maroon-deep));border-color:var(--maroon)}
.ba-tile.gold b{color:var(--edge)}.ba-tile.gold span{color:var(--red-soft)}.ba-tile.gold span::before{background:var(--gold-2)}.ba-tile.gold i{color:var(--red-soft)}
/* premium hero + lever */
.ba-hero{background:linear-gradient(145deg,var(--card),var(--tint));border:1px solid var(--edge-soft);border-radius:22px;padding:16px 18px;position:relative;overflow:hidden;box-shadow:0 2px 14px rgba(70,30,25,.05)}
.ba-hero::after{content:'';position:absolute;right:-34px;top:-34px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(201,160,80,.13),transparent 70%)}
.ba-hero .k{font-size:11px;letter-spacing:.13em;color:var(--mute);font-weight:700;text-transform:uppercase}
.ba-hero .v{font-family:Lora,serif;font-size:26px;font-weight:600;color:var(--maroon-deep);margin-top:3px;line-height:1.12}
.ba-hero .v small{font-family:var(--sans);font-size:15px;color:var(--mute);font-weight:500}
.ba-hero p{font-size:13px;color:var(--ink-2);margin:9px 0 0;line-height:1.45;position:relative}
.ba-hero p b{color:var(--maroon)}
.ba-lever{background:linear-gradient(135deg,var(--card),var(--gold-tint));border:1px solid var(--edge);border-radius:18px;padding:14px 16px;display:flex;gap:12px;align-items:flex-start}
.ba-lever .lic{width:34px;height:34px;border-radius:11px;background:linear-gradient(180deg,var(--gold-2),var(--gold));color:var(--on-brand);display:grid;place-items:center;font-size:17px;flex:none;box-shadow:0 4px 10px rgba(176,141,87,.3)}
.ba-lever b{color:var(--maroon-deep);font-size:14px}.ba-lever p{font-size:12.5px;color:var(--ink-2);line-height:1.5;margin:2px 0 0}.ba-lever p b{color:var(--maroon)}
.ba-pic{width:40px;height:40px;border-radius:10px;object-fit:cover;flex:none;background:var(--ivory)}
.ba-lead{display:flex;align-items:center;gap:12px;min-width:0}
.ba-lead>.ba-bar{flex:1;min-width:0}
.ba-t .ba-lead{gap:10px}.ba-t .ba-pic{width:32px;height:32px;border-radius:8px}
.ba-h .ba-up{font-size:13px;color:var(--mute);white-space:nowrap}
.ba-seg{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--sand)}
.ba-seg::-webkit-scrollbar{display:none}
.ba-seg button{min-height:40px;padding:0 14px;border-radius:0;color:var(--mute);font-size:14px;white-space:nowrap;flex:none;background:transparent}
.ba-seg button.on{color:var(--maroon);box-shadow:inset 0 -2px 0 var(--maroon);font-weight:600}
.ba-tools{display:flex;gap:8px;align-items:center;min-width:0}
.ba-tools input[type=search]{flex:1;min-width:0;width:auto}
.ba-filter{position:relative;flex:none}
.ba-filter>summary{list-style:none;display:inline-flex;align-items:center;gap:6px;min-height:var(--h);padding:0 14px;border-radius:999px;background:var(--card);box-shadow:var(--shadow);color:var(--ink);cursor:pointer;white-space:nowrap;font-size:14px}
.ba-filter>summary::-webkit-details-marker{display:none}
.ba-filter>summary b{color:var(--maroon);font-weight:600}
.ba-filter>div{position:absolute;right:0;top:calc(100% + 6px);z-index:5;background:var(--card);border-radius:12px;box-shadow:0 8px 30px rgba(43,36,33,.14);padding:12px;display:flex;flex-wrap:wrap;gap:8px;width:max-content;max-width:min(320px,88vw)}
.ba-filter .chip{flex:none;min-height:36px}
.ba-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
@media(max-width:640px){.ba-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
.ba-kpi{background:var(--card);border-radius:18px;border:1px solid var(--edge-soft);box-shadow:0 2px 12px rgba(70,30,25,.045);padding:14px 16px;display:grid;gap:4px;align-content:start;text-align:left;min-height:0;height:auto;color:var(--ink);min-width:0}
button.ba-kpi:hover{box-shadow:0 0 0 1px var(--sand),var(--shadow)}
.ba-kpi span{font-size:13px;color:var(--mute);overflow-wrap:anywhere;display:flex;align-items:center;gap:10px}
.ba-kpi b{margin-top:6px}
.ba-kpi b{font:600 23px/1.15 Lora,serif;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink)}
.ba-kpi b small{font:500 13px var(--sans);color:var(--mute)}
.ba-kpi i{font-style:normal;font-size:12px;color:var(--mute)}
.ba-kpi.bad b{color:var(--red)}
@media(max-width:640px){.ba-kpi{padding:12px 14px}.ba-kpi b{font-size:19px}}
.ba-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px;align-items:start}
.ba-grid>*{grid-column:span 12}
@media(min-width:1000px){.ba-grid>.s4{grid-column:span 4}.ba-grid>.s5{grid-column:span 5}.ba-grid>.s6{grid-column:span 6}.ba-grid>.s7{grid-column:span 7}.ba-grid>.s8{grid-column:span 8}}
@media(min-width:700px) and (max-width:999px){.ba-grid>.s4,.ba-grid>.s5,.ba-grid>.s6,.ba-grid>.s7{grid-column:span 6}}
.ba-card{background:var(--card);border-radius:20px;border:1px solid var(--edge-soft);box-shadow:0 2px 14px rgba(70,30,25,.05);padding:18px;display:grid;gap:12px;min-width:0;align-content:start}
.ba-card>h3{font-family:Lora,serif;font-size:16px;font-weight:600;color:var(--maroon-deep);display:flex;align-items:center;gap:10px;margin:0;min-width:0}
.ba-card>h3 em{margin-left:auto;font-style:normal;font-weight:400;font-size:13px;color:var(--mute);white-space:nowrap}
@media(max-width:640px){.ba-card{padding:16px}}
.ba-hl{display:flex;gap:20px;align-items:center}
@media(max-width:520px){.ba-hl{flex-direction:column;align-items:stretch}}
.ba-ring{width:116px;height:116px;border-radius:50%;display:grid;place-items:center;flex:none;align-self:center}
.ba-ring>div{width:92px;height:92px;border-radius:50%;background:var(--card);display:grid;place-items:center;align-content:center;gap:2px}
.ba-ring b{font:600 34px/1 Lora,serif;font-variant-numeric:tabular-nums;color:var(--maroon-deep)}
.ba-ring small{font-size:12px;color:var(--mute)}
.ba-bars{display:grid;gap:12px;flex:1;min-width:0}
.ba-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 12px;align-items:baseline;text-align:left;padding:0;min-height:0;height:auto;border-radius:0;color:var(--ink);background:none;width:100%}
.ba-bar>span{font-size:13px;min-width:0;overflow-wrap:anywhere}
.ba-bar>span small{color:var(--mute);font-size:12px}
.ba-bar>b{font:600 14px var(--sans);font-variant-numeric:tabular-nums;white-space:nowrap}
.ba-bar>b small{font:400 12px var(--sans);color:var(--mute)}
.ba-bar>em{grid-column:1/-1;display:block;height:6px;border-radius:3px;background:var(--green-soft);overflow:hidden;font-style:normal}
.ba-bar>em>i{display:block;height:100%;background:linear-gradient(90deg,var(--gold-2),var(--maroon));border-radius:3px}
.ba-bar.soft>em>i{background:var(--faint)}
.ba-cols{display:flex;align-items:stretch;gap:6px;height:190px;padding-top:4px}
.ba-col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px}
.ba-col>i{display:block;width:100%;max-width:38px;min-height:2px;background:linear-gradient(180deg,var(--maroon-2),var(--maroon-deep));border-radius:5px 5px 0 0}
.ba-col.part>i{background:linear-gradient(180deg,var(--edge),var(--edge))}
.ba-col>b{font:600 11px var(--sans);color:var(--ink);white-space:nowrap;font-variant-numeric:tabular-nums}
.ba-col>span{font-size:11px;color:var(--mute);white-space:nowrap}
@media(max-width:700px){.ba-col>b{display:none}.ba-cols{gap:3px;height:150px}}
.ba-tw{overflow-x:auto;margin:0 -18px;padding:0 18px}
.ba-t{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
.ba-t th{font-weight:500;color:var(--mute);font-size:12px;text-align:left;padding:0 10px 8px;border-bottom:1px solid var(--sand);white-space:nowrap}
.ba-t td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}
.ba-t tr:last-child td{border-bottom:0}
.ba-t th:first-child,.ba-t td:first-child{padding-left:0}.ba-t th:last-child,.ba-t td:last-child{padding-right:0}
.ba-t .n{text-align:right;white-space:nowrap}
.ba-t td:first-child{font-weight:500;min-width:96px}
.ba-t td small{display:block;font-weight:400;color:var(--mute);font-size:12px}
.ba-rows{display:grid}
.ba-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--line);align-items:center}
.ba-row:first-child{padding-top:0}.ba-row:last-child{border-bottom:0;padding-bottom:0}
.ba-row>div{min-width:0;font-size:14px;overflow-wrap:anywhere;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ba-row>b{font:600 14px var(--sans);text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.ba-row>p{grid-column:1/-1;margin:0;font-size:12px;color:var(--mute)}
.ba-main .lc{border-radius:12px;padding:14px 16px}
.ba-main .lc-1{gap:10px}
.ba-tt{flex:1;min-width:0;display:flex;align-items:center;gap:10px;overflow-wrap:anywhere}
.ba-tt b{font-weight:600}
.ba-amt{font:600 14px var(--sans);white-space:nowrap;font-variant-numeric:tabular-nums}
.ba-ok{min-height:34px;padding:0 14px;border:1px solid var(--maroon);color:var(--maroon);background:var(--card);white-space:nowrap;font-size:13px}
.ba-mainbtn{white-space:nowrap}
@media(max-width:899px){.ba-h .ba-mainbtn{display:none}.ba-foot{position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));z-index:4}.ba-foot .ba-mainbtn{width:100%;box-shadow:0 6px 20px rgba(107,30,50,.25)}}
@media(min-width:900px){.ba-foot{display:none}}
.ba-empty{display:flex;align-items:center;justify-content:center;gap:10px;color:var(--mute);font-size:14px;padding:28px 12px;text-align:center}
.ba-empty .ic{color:var(--faint);flex:none}
.ba-sk{display:grid;gap:12px}
.ba-sk i{display:block;height:84px;border-radius:12px;background:linear-gradient(90deg,var(--tint) 0,var(--ivory) 50%,var(--tint) 100%);background-size:200% 100%;animation:ba-sh 1.2s linear infinite}
.ba-sk i:first-child{height:40px;width:40%}
@keyframes ba-sh{from{background-position:200% 0}to{background-position:-200% 0}}
.ba-back{min-height:36px;padding:0 12px 0 6px;color:var(--ink);display:inline-flex;align-items:center;gap:4px;justify-self:start}
.ba-type>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;min-height:38px;color:var(--maroon);font-size:14px}
.ba-type>summary::-webkit-details-marker{display:none}
.ba-type .ba-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;align-items:end;padding-top:8px}
.ba-type label{display:grid;gap:4px;font-size:12px;color:var(--mute)}
.ba-more{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.ba-more button{display:grid;place-items:center;gap:4px;min-height:76px;border-radius:12px;background:var(--ivory);color:var(--ink);font-size:13px;padding:8px}
.ba-more button.on{color:var(--maroon);background:var(--gold-soft)}
.ba-note{font-size:12px;color:var(--mute)}
.ba-set{display:flex;gap:10px;align-items:center;margin-top:8px}.ba-set input{flex:1;min-width:0;height:48px;font-size:18px;border:1px solid var(--edge);border-radius:12px;padding:0 12px;background:var(--card)}.ba-set button{height:48px;padding:0 18px;white-space:nowrap}.ba-set small{color:var(--mute);min-width:34px}
.ba-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.ba-scroll::-webkit-scrollbar{display:none}.ba-scroll .ba-seg{width:max-content;min-width:100%;flex-wrap:nowrap}.ba-scroll .ba-seg button{white-space:nowrap;flex:0 0 auto}
/* Owner's Desk — premium "new look" skin (owner-only toggle; off by default, changes nothing until on) */
.ba-look{max-width:980px;margin:7px auto 0;padding:0 14px;display:flex;justify-content:flex-end}
.ba-look button{font:600 12px/1 var(--sans);letter-spacing:.04em;color:var(--gold-ink);background:linear-gradient(180deg,var(--card),var(--gold-tint));border:1px solid var(--edge);padding:7px 13px;border-radius:999px;cursor:pointer;display:inline-flex;gap:6px;align-items:center;box-shadow:0 1px 4px rgba(90,27,46,.06)}
.ba-look button.on{color:var(--gold-soft);background:linear-gradient(180deg,var(--maroon),var(--maroon-deep));border-color:var(--maroon-deep);box-shadow:0 2px 10px rgba(90,27,46,.22)}
.ba-newlook{--mute:var(--mute)}
.ba-newlook .ba-main{background:var(--tint);font-family:'Jost',var(--sans)}
.ba-newlook .ba-hero{background:linear-gradient(150deg,var(--card),var(--gold-tint));border-color:var(--edge);border-radius:24px;box-shadow:0 6px 26px rgba(90,27,46,.08)}
.ba-newlook .ba-hero .k{color:var(--gold-ink);letter-spacing:.16em}
.ba-newlook .ba-hero .v{font-family:'Fraunces',Lora,serif;font-size:40px;font-weight:600;color:var(--maroon-deep);letter-spacing:-.01em}
.ba-newlook .ba-hero .v small{color:var(--gold-ink)}
.ba-newlook .ba-hero p{color:var(--maroon-deep)}
.ba-newlook .ba-kpi{background:var(--card);border:1px solid var(--edge);border-radius:18px;position:relative;overflow:hidden}
.ba-newlook .ba-kpi::before{content:'';position:absolute;left:0;top:13px;bottom:13px;width:2px;border-radius:2px;background:var(--edge)}
.ba-newlook .ba-kpi[data-go="money"]::before{background:var(--green)}
.ba-newlook .ba-kpi[data-go="buy"]::before{background:var(--maroon-deep)}
.ba-newlook .ba-kpi b{font-family:'Fraunces',Lora,serif;color:var(--maroon-deep);font-weight:600}
.ba-newlook .ba-kpi[data-go="money"] b{color:var(--green)}
.ba-newlook .ba-lever{background:linear-gradient(135deg,var(--maroon-deep),var(--ink));border:none;border-radius:20px;color:var(--gold-soft)}
.ba-newlook .ba-lever .lic{color:var(--gold-2)}
.ba-newlook .ba-lever b{color:var(--on-brand)}
.ba-newlook .ba-lever p{color:var(--gold-soft)}   /* body line light on the dark maroon lever (was dark #56645F, unreadable) */
.ba-newlook .ba-card{background:var(--card);border:1px solid var(--edge-soft);border-radius:20px;box-shadow:0 2px 14px rgba(90,27,46,.05)}
.ba-newlook .ba-tile{border-radius:14px}
.ba-newlook .ba-tile b,.ba-newlook .ba-row b{font-family:'Fraunces',Lora,serif;font-weight:600}
.ba-newlook .ba-sib{display:flex;flex-wrap:wrap;gap:7px;align-items:center;padding:8px 4px 0;font-size:12.5px;color:var(--mute)}
.ba-newlook .ba-sib button{background:none;border:none;color:var(--gold-ink);font:inherit;font-weight:600;cursor:pointer;padding:2px}
.ba-newlook .ba-sib span{color:var(--faint)}
</style>`;

/** one row of tabs (never two rows of pills) */
const seg = (list, on, attr = 'data-sub') => `<div class="ba-seg" role="tablist">${list.map(([k, w]) => `<button class="${on === k ? 'on' : ''}" ${attr}="${esc(k)}" role="tab" aria-selected="${on === k}">${esc(w)}</button>`).join('')}</div>`;
/** filters closed by default: one "Filter" button; shows the picked one */
const filt = (list, on, attr = 'data-st') => { const cur = list.find(([k]) => k === on);
  return `<details class="ba-filter"><summary>${icon('list', 16)}${esc(L('filter'))}${cur && on !== 'all' ? ` · <b>${esc(cur[1])}</b>` : ''}</summary>
  <div>${list.map(([k, w]) => `<button class="chip${on === k ? ' on' : ''}" ${attr}="${esc(k)}">${esc(w)}</button>`).join('')}</div></details>`; };
const ibox = (k, sz = 18) => `<span class="ba-ic">${icon(k, sz)}</span>`;   // maroon-tinted rounded icon (Ankit 02:43)
const av = (name) => `<span class="ba-ic">${esc(String(fmtName(name || '?')).trim().slice(0, 1).toUpperCase())}</span>`;
/** soft tinted number tile (like PO Overview): tone = rose | sand | sage | mist */
const tile = (label, val, tone = 'mist', o = {}) => `<${o.go ? `button data-go="${esc(o.go)}"` : 'div'} class="ba-tile ${tone}"><b>${val}</b><span>${esc(label)}</span>${o.i ? `<i>${o.i}</i>` : ''}</${o.go ? 'button' : 'div'}>`;
const empty = (t = L('none')) => `<div class="ba-empty">${ibox('inbox', 20)}<span>${esc(t)}</span></div>`;
const emptyCard = (t) => `<section class="ba-card">${empty(t)}</section>`;
const skel = () => '<div class="ba-sk"><i></i><i></i><i></i><i></i></div>';
const head = (title, right = '') => `<div class="ba-h"><h2>${esc(title)}</h2>${right}</div>`;
// premium hero (headline + a plain-language insight) and the "biggest lever" card
const hero = (kLabel, bigHtml, insightHtml, asof = '') => `<div class="ba-hero"><div class="k">${esc(kLabel)}</div><div class="v">${bigHtml}</div>${insightHtml ? `<p>${insightHtml}</p>` : ''}${asof ? `<div class="k" style="position:absolute;right:16px;bottom:13px;letter-spacing:0;text-transform:none;color:var(--mute);font-weight:400;font-size:10.5px">${esc(asof)}</div>` : ''}</div>`;
const lever = (bodyHtml) => `<div class="ba-lever"><div class="lic">✦</div><div>${bodyHtml}</div></div>`;
/** card: line icon + title (+ small grey note on the right) */
const box = (ic, title, body, cls = '', note = '') => `<section class="ba-card ${cls}"><h3>${ibox(ic)}<span>${esc(title)}</span>${note ? `<em>${note}</em>` : ''}</h3>${body}</section>`;
/** summary card: one number + one unit */
const kpi = (label, val, o = {}) => `<${o.go ? `button data-go="${esc(o.go)}"` : 'div'} class="ba-kpi${o.bad ? ' bad' : ''}"><span>${o.ic ? ibox(o.ic, 16) : ''}${esc(label)}</span><b>${val}</b>${o.i ? `<i class="keepcase">${o.i}</i>` : ''}</${o.go ? 'button' : 'div'}>`;
/** labelled bar: label (+grey), value on the right, thin maroon bar under it */
const hbar = (label, val, v, mx, o = {}) => `<${o.go ? `button data-go="${esc(o.go)}"` : 'div'} class="ba-bar${o.soft ? ' soft' : ''}"><span>${label}</span><b>${val}</b>
  <em><i style="width:${Math.max(0, Math.min(100, Math.round((Number(v) || 0) / Math.max(Number(mx) || 0, 1) * 100)))}%"></i></em></${o.go ? 'button' : 'div'}>`;
/** column chart, oldest on the left; pts = [{ k (label), v, t (value text), part }] */
const cols = (pts) => { const mx = Math.max(1, ...pts.map((p) => Number(p.v) || 0));
  return pts.length ? `<div class="ba-cols">${pts.map((p) => `<div class="ba-col${p.part ? ' part' : ''}" title="${esc(p.k)} · ${esc(p.t)}"><b>${esc(p.t)}</b>
    <i style="height:${Math.max(1, Math.round((Math.max(0, Number(p.v) || 0) / mx) * 100))}%"></i><span>${esc(p.k)}</span></div>`).join('')}</div>` : empty(); };
/** a small table: heads = [[label, numeric?]], body = rows of cells (strings already escaped / formatted) */
const tbl = (heads, body, title = '', ic = 'list') => { const t = body.length ? `<div class="ba-tw"><table class="ba-t"><thead class="keepcase"><tr>${heads.map(([h, n]) => `<th${n ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${body.map((r) => `<tr>${r.map((c, i) => `<td${heads[i] && heads[i][1] ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty();
  return title ? box(ic, title, t) : `<section class="ba-card">${t}</section>`; };
const tt = (inner) => `<span class="ba-tt">${inner}</span>`;
const amt = (v) => `<b class="ba-amt">${v}</b>`;
const listOrEmpty = (html) => html || emptyCard();

export function openBA(root, goHome, me, deep) {
  // deep (from a Home shortcut): open straight at a section / sub-screen, e.g. { tab: 'plan', sub: 'tg' } = Customer targets
  const S = { d: LS.json('ruh.ba'), tab: (deep && deep.tab) || 'home', q: '', st: 'all', sub: (deep && deep.sub) || '', side: 'Customer', card: null, grp: '', more: false };
  const pic = (d) => { const u = (D().photos || {})[d]; return u ? `<img class="photo ba-pic" loading="lazy" src="${esc(u)}" alt="">` : `<img class="photo ba-pic" src="./ruh-logo.png" alt="" style="object-fit:contain;padding:7px">`; };
  // the month the data stops in is a part month: "Nov '26 · till 24 Nov" (tester T4)
  const part = (m) => { const l = String(D().last || ''); return l.slice(0, 7) === m && +l.slice(8, 10) < new Date(+l.slice(0, 4), +l.slice(5, 7), 0).getDate() ? ' · ' + L('tillDay').replace('%d', fmtDay(l)) : ''; };
  // one row per party in "Do this today" (the first = biggest money wins), also for data built before the server fix
  const oneEach = (list) => { const seen = new Set(); return (list || []).filter((t) => { const k = t.k === 'make' ? 'd:' + t.p : String(t.key || fmtName(t.p)).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const D = () => S.d || { me: {}, parts: {}, today: [], customers: [], designs: [], uploads: [], market: [] };
  const upto = () => (D().last ? `<span class="ba-up">${esc(L('upto'))} ${esc(fmtDate(D().last))}</span>` : '');

  // ---------- Health (home) ----------
  const homeHtml = () => {
    const d = D(), n = d.nums || {}, k = d.dash;
    const hs = d.health6 && d.health6_score != null ? d.health6_score : d.health;   // the total always matches the parts shown under it
    const ring = `<div class="ba-ring" style="background:conic-gradient(var(--maroon) ${Math.max(0, Math.min(100, Number(hs) || 0))}%,#F1EDE2 0)"><div><b>${fmtNum(hs)}</b><small>/100</small></div></div>`;
    const parts = d.health6 ? d.health6.map((x) => hbar(`${esc(L('h_' + x.k))}${x.v == null ? '' : ` <small>· ${fmtNum(x.v)}${x.u === '%' ? '%' : ' ' + esc(bookWord('days'))}</small>`}`,
      `${x.got == null ? '–' : fmtNum(Math.round(x.got))}<small> / ${fmtNum(x.max)}</small>`, x.got, x.max, { go: HGO[x.k] }))
      : [['growth', 'sal'], ['dues', 'money'], ['returns', 'sal'], ['speed', 'gr']].map(([p, go]) => hbar(esc(L(p)), `${fmtNum(d.parts[p])}<small> / 25</small>`, d.parts[p], 25, { go }));
    const health = box('chart', L('health'), `<div class="ba-hl">${ring}<div class="ba-bars">${parts.join('')}</div></div>`, d.me.money ? 's7' : '');
    if (!d.me.money) return `${head(L('home'), upto())}<div class="ba-grid">${health}</div><section class="ba-card">${empty(L('noMoney'))}</section>${howTo(esc(L('h1')))}`;
    const kpis = k ? `<div class="ba-kpis">${kpi(L('netSales') + ' · ' + L('dash'), M(k.sales_fy), { ic: 'chart', i: `${esc(L('returns'))} ${fmtNum(pct(k.ret_fy, k.gross_fy))}%` })}
      ${kpi(L('thisMonth'), M(k.month), { ic: 'clock', i: k.month_prev != null ? `${esc(L('prev'))} ${M(k.month_prev)}` : '' })}
      ${kpi(L('recv'), M(k.receivable), { go: 'money', ic: 'receive', i: n.over90 ? `${esc(L('o90'))} ${M(n.over90)}` : '' })}
      ${kpi(L('pay'), M(k.payable), { go: 'buy', ic: 'give', i: `${esc(L('paid'))} ${M(k.payments_month)}` })}</div>` : '';
    const s90 = box('rupee', L('sales'), `<div class="ba-tiles">${tile(L('amt'), M(n.sales), 'mist', { i: `${esc(L('prev'))} ${M(n.sales_prev)}`, go: 'sal' })}
      ${tile(L('o90'), M(n.over90), 'rose', { go: 'money' })}${tile(L('returns'), `${fmtNum(n.returns_pct)}%`, 'sand', { go: 'sal' })}
      ${tile(L('h_paid'), `${fmtNum(n.pay_days)} ${esc(bookWord('days'))}`, 'sage', { go: 'money' })}</div>`, 's5');
    const year = k ? box('archive', L('dash'), `<div class="ba-tiles">${tile(L('rcpt'), M(k.receipts_month), 'sage')}${tile(L('paid'), M(k.payments_month), 'sand')}
      ${tile(L('stock'), `${fmtNum(k.stock_pcs)} <small style="font-size:12px;font-weight:500">${esc(L('pcs'))}</small>`, 'mist', { go: 'des' })}${tile(L('returns'), `${fmtNum(pct(k.ret_fy, k.gross_fy))}%`, 'rose')}</div>`, 's4') : '';
    const tc = (k && k.top_cust) || [], mc = Math.max(1, ...tc.map((c) => c.amt));
    const td = k ? (k.top_des || []) : [], md = Math.max(1, ...td.map((x) => x.amt));
    const topC = k ? box('users', L('topCust'), tc.length ? `<div class="ba-bars">${tc.map((c) => `<div class="ba-lead">${av(c.p)}${hbar(esc(fmtName(c.p)), M(c.amt), c.amt, mc)}</div>`).join('')}</div>` : empty(), 's6') : '';
    const topD = k ? box('box', L('topDes'), td.length ? `<div class="ba-bars">${td.map((x) => `<div class="ba-lead">${x.d ? pic(x.d) : ibox('box')}${hbar(`${esc(x.d || '–')} <small>· ${fmtNum(x.qty)} ${esc(L('pcs'))}</small>`, M(x.amt), x.amt, md)}</div>`).join('')}</div>` : empty(), 's6') : '';
    const todo = oneEach(d.today), TI = { collect: 'rupee', call: 'user', make: 'scissors', clear: 'archive' }, TT = { collect: 'red', make: 'green', clear: 'amber' };
    const today = box('check', L('today'), todo.length ? `<div class="ba-rows">${todo.map((t) => `<div class="ba-row"><div class="ba-lead">${t.k === 'make' || t.k === 'clear' ? pic(t.p) : ibox(TI[t.k] || 'list')}
        <span style="min-width:0"><b>${esc(t.k === 'make' || t.k === 'clear' ? t.p : fmtName(t.p))}</b><br><span class="ba-note">${statusChip(L(t.k), TT[t.k] || '')} ${esc(dots(t.days ? `${fmtNum(t.days)} ${bookWord('days')}` : '', t.k === 'make' ? `${L('stock')} ${fmtNum(t.stock)}` : '', t.k === 'make' && t.cover != null ? L('cover').replace('%n', fmtNum(t.cover)) : ''))}</span></span></div>
        <b>${M(t.amt)}</b></div>`).join('')}</div>` : empty(), 's7');
    let heroEl = head(L('home'), upto()), leverEl = '';
    const comps = d.health6 || [];
    if (comps.length) {
      const named = comps.map((x) => ({ k: x.k, v: x.v, u: x.u, got: x.got, max: x.max, name: L('h_' + x.k), r: x.max > 0 ? (x.got || 0) / x.max : 1 }));
      const best = named.slice().sort((a, b) => (b.got || 0) - (a.got || 0))[0];
      const weak = named.filter((x) => x.max > 0).sort((a, b) => a.r - b.r)[0];
      const band = hs >= 70 ? L('bStrong') : hs >= 45 ? L('bSteady') : L('bWeak');
      const vtxt = (x) => (x.v == null ? '' : ` ${fmtNum(x.v)}${x.u === '%' ? '%' : ' ' + bookWord('days')}`);
      const insight = `<b>${esc(best.name)}</b> ${esc(L('hiCarry'))} — ${esc(L('hiWeak'))} <b>${esc(weak.name)}${esc(vtxt(weak))}</b>.`;
      heroEl = hero(L('home'), `${fmtNum(hs)}<small>/100 · ${esc(band)}</small>`, insight, D().last ? `${L('upto')} ${fmtDate(D().last)}` : '');
      const gap = Math.round((weak.max || 0) - (weak.got || 0));
      leverEl = gap > 0 ? lever(`<b>${esc(L('hiLever'))}</b><p>${esc(L('hiFix'))} <b>${esc(weak.name)}</b> — ${esc(L('hiUpto'))} <b>+${fmtNum(gap)} ${esc(L('hiPts'))}</b>, ${esc(L('hiMore'))}.</p>`) : '';
    }
    return `${heroEl}${kpis}${leverEl}<div class="ba-grid">${health}${s90}${today}${year ? year.replace('ba-card s4', 'ba-card s5') : ''}${topC}${topD}</div>${howTo(esc(L('h1')))}`;
  };

  // premium insight heroes (one clear number + the one move that matters)
  const salHero = (s) => {
    const by = {}; (s.months || []).forEach((x) => { const o = by[x.m] = by[x.m] || { a: 0, ra: 0 }; o.a += x.amt; o.ra += x.ramt; });
    const ms = Object.keys(by).sort(); if (!ms.length) return '';
    const cur = by[ms[ms.length - 1]], prev = ms.length > 1 ? by[ms[ms.length - 2]] : null;
    const topCh = (s.channels || []).slice().sort((a, b) => b.amt - a.amt)[0];
    const retPct = cur.a ? pct(cur.ra, cur.a) : 0;
    const dd = prev && prev.a ? Math.round((cur.a - prev.a) / prev.a * 100) : null;
    const trend = dd == null ? '' : ` <small>${dd >= 0 ? '▲' : '▼'} ${fmtNum(Math.abs(dd))}% ${esc(L('siMoM'))}</small>`;
    const ins = topCh ? `<b>${esc(fmtName(topCh.ch))}</b> ${esc(L('siTop'))}. ${esc(L('siRet'))} <b>${fmtNum(retPct)}%</b>.` : esc(L('siCalm'));
    return hero(L('sal'), `${M(cur.a)}${trend}`, ins, D().last ? `${L('upto')} ${fmtDate(D().last)}` : '');
  };
  const moneyHero = (m) => {
    if (!m || m.in30 == null) return '';
    const ins = m.old_dues ? esc(L('miLever')) : esc(L('miCalm'));
    return hero(L('money'), `${M(m.in30)} <small>${esc(L('in30lbl'))}</small>`, ins, '');
  };
  const stockHero = () => {
    const all = (D().designs || []).filter((x) => x.d); if (!all.length) return '';
    const pcs = all.reduce((t, x) => t + Math.max(0, x.stock || 0), 0);
    const nMake = all.filter((x) => x.act === 'make').length, nClear = all.filter((x) => x.act === 'clear').length;
    const ins = (nMake || nClear) ? `<b>${fmtNum(nMake)}</b> ${esc(L('stMakeW'))} · <b>${fmtNum(nClear)}</b> ${esc(L('stClearW'))}. ${esc(L('stTurn'))}` : esc(L('stCalm'));
    return hero(L('des'), `${fmtNum(pcs)} <small>${esc(L('pcsLeft'))}</small>`, ins, D().last ? `${L('upto')} ${fmtDate(D().last)}` : '');
  };

  // ---------- Sales: months × channel, channels, sizes, colours, returns ----------
  const salHtml = () => {
    const s = D().sales || {}, sub = S.sub || 'm';
    const top = salHero(s) + head(L('sal'), upto()) + seg([['m', L('byMonth')], ['c', L('byCh')], ['s', L('bySize')], ['o', L('byCol')], ['r', L('byRet')]], sub);
    if (sub === 'm') {
      const by = {}; (s.months || []).forEach((x) => { const o = by[x.m] = by[x.m] || { m: x.m, a: 0, ra: 0, ch: {} }; o.a += x.amt; o.ra += x.ramt; o.ch[x.ch] = (o.ch[x.ch] || 0) + x.amt; });
      const list = Object.values(by).sort((a, b) => (a.m < b.m ? 1 : -1)), chs = [...new Set((s.months || []).map((x) => x.ch))];
      if (!list.length) return top + emptyCard();
      const chart = box('chart', L('months'), cols(list.slice(0, 12).reverse().map((x) => ({ k: fmtMonth(x.m), v: x.a, t: M(x.a), part: !!part(x.m) }))));
      return top + chart + tbl([[L('month')], ...chs.map((c) => [c, 1]), [L('retPct'), 1], [L('total'), 1]],
        list.map((x) => [`${esc(ym(x.m))}${part(x.m) ? `<small>${esc(part(x.m).slice(3))}</small>` : ''}`, ...chs.map((c) => (x.ch[c] ? M(x.ch[c]) : '–')),
          x.ra ? `${fmtNum(pct(x.ra, x.a))}%` : '–', `<b>${M(x.a)}</b>`]), L('byCh'), 'truck');
    }
    if (sub === 'c') return top + tbl([[L('ch')], [L('amt'), 1], [L('qty'), 1], [L('ret'), 1], [L('retPct'), 1], [L('parties'), 1]],
      (s.channels || []).map((x) => [esc(x.ch), M(x.amt), z(x.qty), z(x.rqty), `${fmtNum(pct(x.ramt, x.amt))}%`, z(x.parties)]), L('byCh'), 'truck');
    if (sub === 's') return top + tbl([[L('size')], [L('qty'), 1], [L('d90'), 1], [L('ret'), 1], [L('retPct'), 1], [L('amt'), 1]],
      (s.sizes || []).map((x) => [esc(sz(x.sz)), z(x.qty), z(x.q90), z(x.rqty), `${fmtNum(pct(x.rqty, x.qty))}%`, M(x.amt)]), L('bySize'), 'chart');
    if (sub === 'o') return top + tbl([[L('colour')], [L('qty'), 1], [L('d90'), 1], [L('ret'), 1], [L('retPct'), 1], [L('amt'), 1]],
      (s.colours || []).map((x) => [esc(x.co), z(x.qty), z(x.q90), z(x.rqty), `${fmtNum(pct(x.rqty, x.qty))}%`, M(x.amt)]), L('byCol'), 'box');
    return top + tbl([[L('design')], [L('qty'), 1], [L('ret'), 1], [L('retPct'), 1], [L('amt'), 1]],
      (s.ret_designs || []).map((x) => [`<span class="ba-lead">${pic(x.d)}<span>${esc(x.d)}</span></span>`, z(x.qty), z(x.rqty), `${fmtNum(pct(x.rqty, x.qty))}%`, M(x.ramt)]), L('byRet'), 'receive');
  };

  const custHtml = () => {
    const k = S.q.trim().toLowerCase();
    const list = (D().customers || []).filter((c) => (S.st === 'all' || c.state === S.st) && (!k || `${c.p} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k)));
    return `${head(L('cust'), upto())}<div class="ba-tools"><input id="bq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${filt([['all', L('all')], ['Active', L('Active')], ['Quiet', L('Quiet')], ['Lost', L('Lost')]], S.st)}</div>
      <div data-blist style="display:grid;gap:10px">${listOrEmpty(list.slice(0, 100).map((c) => { const g = gradeOf('Customer', c.key) || calcG(c.key) || c.grade;
        return listCard({ title: tt(`${av(c.p)}<b>${esc(fmtName(c.p))}</b>`), attr: ` data-cust="${esc(c.key)}" style="cursor:pointer"`,
          status: amt(M(c.s12)) + statusChip(L(c.state), c.state === 'Active' ? 'green' : c.state === 'Lost' ? 'red' : 'amber'),
          sub: dots(g ? `<b>${esc(g)}</b>` : '', esc(fmtName(c.city || '')), esc(c.agent || ''), c.o90 ? `<span class="bad">${esc(L('o90'))} ${M(c.o90)}</span>` : '',
            `${esc(L('last'))} ${esc(fmtDate(c.last))}`, c.gap ? esc(L('every').replace('%n', fmtNum(c.gap))) : '', c.credit ? esc(c.credit + ' ' + bookWord('days')) : '') }); }).join(''))}</div>`;
  };
  const desHtml = () => {
    const k = S.q.trim().toUpperCase();
    const list = (D().designs || []).filter((x) => x.d).map((x) => (x.stock < 0 ? { ...x, neg: true, act: x.act === 'make' ? 'check' : x.act } : x)).filter((x) => (S.st === 'all' || x.act === S.st) && (!k || String(x.d).includes(k)));
    return `${stockHero()}${head(L('des'), upto())}<div class="ba-tools"><input id="bq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${filt([['all', L('all')], ['make', L('make')], ['check', L('checkStock')], ['clear', L('clear')]], S.st)}</div>
      <div data-blist style="display:grid;gap:10px">${listOrEmpty(list.slice(0, 120).map((x) => listCard({ title: tt(`${pic(x.d)}<b>${esc(x.d)}</b>${x.in_job ? statusChip(L('inJob')) : ''}`),
      status: (x.amt ? amt(M(x.amt)) : '') + (x.neg ? statusChip(L('checkStock'), 'amber') : x.act === 'make' ? statusChip(L('make'), 'green') : x.act === 'clear' ? statusChip(L('clear'), 'red') : ''),
      sub: dots(`${esc(L('sold'))} <b>${fmtNum(x.qty)}</b>`, `${esc(L('stock'))} <b>${fmtNum(Math.max(0, x.stock || 0))}</b>`, x.cover != null && x.qty ? esc(L('cover').replace('%n', fmtNum(x.cover))) : '', x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}` : ''),
      extra: x.sizes ? `<div class="lc-2">${esc(Object.entries(x.sizes).sort((a, b) => b[1] - a[1]).slice(0, 7)
        .map(([s, q]) => `${sz(s)} ${fmtNum(q)}`).join(' · '))}${x.colours ? ' | ' + esc(Object.entries(x.colours).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s, q]) => `${s} ${fmtNum(q)}`).join(' · ')) : ''}</div>` : '' })).join(''))}</div>`;
  };

  // ---------- Grades: suggestions, Super Admin approves (TEST saves) ----------
  const dec = (side, key) => (real() ? undefined : (D().decided || {})[side + '|' + key]);
  const gradeOf = (side, key) => { const x = dec(side, key); return x ? x.g : ''; };
  const calcG = (key) => { const x = ((D().grades || {}).cust || []).find((y) => y.key === key); return x ? gName(x.g) : ''; };
  const grList = () => {
    const g = D().grades || {}, list = (S.side === 'Customer' ? g.cust : g.vend) || [], k = S.q.trim().toLowerCase();
    return list.filter((x) => {
      const done = dec(S.side, x.key);
      if (S.st === 'todo' && (done || x.g === 'Inactive')) return false;
      if (S.st === 'done' && !done) return false;
      if ((GRADES.includes(S.st) || S.st === 'New') && (done ? done.g : x.g) !== S.st) return false;
      return !k || `${x.p} ${x.city || ''} ${x.agent || ''}`.toLowerCase().includes(k);
    });
  };
  const grHtml = () => {
    const list = grList(), can = D().me.approve && !real(), cust = S.side === 'Customer';
    const todo = list.filter((x) => !dec(S.side, x.key) && GRADES.includes(x.g));
    const all = can && todo.length ? `<button class="btn-main ba-mainbtn" data-gall>${esc(L('approveAll'))} (${fmtNum(todo.length)})</button>` : '';
    return `${head(L('gr'), all)}${seg([['Customer', L('cust1')], ['Vendor', L('vend1')]], S.side, 'data-side')}
      <div class="ba-tools"><input id="bq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${filt([['all', L('all')], ['todo', L('toApprove')], ['done', L('approved')], ...GRADES.map((g) => [g, g]), ['New', L('New')]], S.st)}</div>
      <div data-blist style="display:grid;gap:10px">${listOrEmpty(list.slice(0, 150).map((x) => {
        const d = dec(S.side, x.key), why = (x.why || []).filter((w) => !(w === 'slow' && x.late > 0)).map((w) => L('why_' + w)).join(', ');
        return listCard({ title: tt(`${av(x.p)}<b>${esc(fmtName(x.p))}</b>`),
          status: (d ? statusChip('✓ ' + d.g, gTone(d.g)) : statusChip(gName(x.g), gTone(x.g))),
          main: can && !d && GRADES.includes(x.g) ? `<button class="ba-ok" data-ok="${esc(x.key)}">${esc(L('approve'))}</button>` : '',
          menu: can ? menu('g:' + x.key, GRADES.map((g) => ({ label: `${L('setTo')} ${g}`, attr: `data-set="${esc(g)}" data-key="${esc(x.key)}"` }))) : '',
          sub: dots(d && d.g !== x.g ? esc(gName(x.g)) : '', `${esc(L('score'))} <b>${fmtNum(x.score)}</b>/100`, cust ? `<b>${M(x.net)}</b>` : `${esc(L('bills'))} <b>${M(x.bills)}</b>`,
            x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}%` : '', cust && x.days != null ? `${esc(L('payDays'))} ${fmtNum(x.days)} ${esc(bookWord('days'))}` : '',
            cust && x.late > 0 ? `<span class="bad">${esc(L('lateBy').replace('%n', fmtNum(x.late)))}</span>` : '', !cust && x.facts > 0 && x.facts < 5 ? esc(L('factsW').replace('%n', fmtNum(x.facts))) : '',
            cust && x.o90 ? `<span class="bad">${esc(L('o90'))} ${M(x.o90)}</span>` : '', !cust && x.to_pay ? `${esc(L('toPay'))} ${M(x.to_pay)}` : '',
            esc(fmtName(x.city || '')), esc(x.agent || ''), esc(why), d ? esc(`${d.by || ''} ${fmtDate(String(d.at || '').slice(0, 10))} · ${L('testOnly')}`) : '') });
      }).join(''))}</div>${all ? `<div class="ba-foot">${all}</div>` : ''}${howTo(esc(L('hGr')))}`;
  };

  // ---------- Buying: vendors, late PO lines, karigars ----------
  const buyHtml = () => {
    const d = D(), sub = S.sub || 'v';
    const top = head(L('buy'), upto()) + seg([['v', L('ven')], ['p', L('latePo')], ['k', L('kar')], ['l', L('lateLots')]], sub);
    if (sub === 'l') return top + tbl([[L('job')], [L('design')], [L('stage')], [L('kar')], [L('pend'), 1], [L('late'), 1]],
      (d.late_lots || []).map((x) => [esc(x.job), x.design ? `<span class="ba-lead">${pic(x.design)}<span>${esc(x.design)}</span></span>` : '', esc(fmtName(x.stage || '')), esc(fmtName(x.k || '')), z(x.pend), `<span class="bad">${fmtNum(x.late)} ${esc(bookWord('days'))}</span>`]), L('lateLots'), 'clock');
    if (sub === 'p') return top + tbl([[L('ven')], [L('lines'), 1], [L('pend'), 1], [L('late'), 1]],
      (d.po_late || []).map((x) => [esc(fmtName(x.v)), z(x.lines), z(x.pend), x.days ? `${fmtNum(x.days)} ${esc(bookWord('days'))}` : '–']), L('latePo'), 'alert');
    if (sub === 'k') return top + `<div style="display:grid;gap:10px">${listOrEmpty((d.karigars || []).map((x) => listCard({ title: tt(`${ibox('scissors')}<b>${esc(fmtName(x.k))}</b>`),
      status: amt(`${fmtNum(x.pend)} <small class="muted" style="font-weight:400">${esc(L('withThem'))}</small>`) + (x.late ? statusChip(`${L('late')} ${fmtNum(x.late)}`, 'red') : ''),
      sub: dots(`${esc(L('given'))} ${fmtNum(x.given)}`, `${esc(L('back'))} ${fmtNum(x.back)}`, x.late_days ? `${fmtNum(x.late_days)} ${esc(bookWord('days'))}` : '',
        x.holds ? `${esc(L('holds'))} ${fmtNum(x.holds)}` : '', esc(fmtName(x.stages || '')), x.last ? esc(fmtDate(x.last)) : '') })).join(''))}</div>`;
    const v = ((d.grades || {}).vend || []).slice().sort((a, b) => b.bills - a.bills);
    return top + tbl([[L('ven')], [L('bills'), 1], [L('ret'), 1], [L('retPct'), 1], [L('toPay'), 1], [L('gr')]],
      v.map((x) => { const g = gradeOf('Vendor', x.key) || gName(x.g);
        return [esc(fmtName(x.p)), M(x.bills), x.ret_amt ? M(x.ret_amt) : '–', x.ret ? `${fmtNum(x.ret)}%` : '–', x.to_pay ? M(x.to_pay) : '–', g ? statusChip(g, gTone(g)) : '']; }), L('ven'), 'truck');
  };

  // ---------- Agents (agent.party_map) ----------
  const agHtml = () => {
    const a = D().agents || {}, sub = S.sub || 'c';
    const top = head(L('ag'), upto()) + seg([['c', L('cSide')], ['v', L('vSide')]], sub);
    if (sub === 'v') return top + tbl([[L('ag')], [L('parties'), 1], [L('toPay'), 1], [L('bills'), 1], [L('score'), 1], [L('gr')]],
      (a.vend || []).map((x) => [esc(fmtName(x.a)), z(x.parties), x.to_pay ? M(x.to_pay) : '–', x.bills ? M(x.bills) : '–', x.score != null ? fmtNum(x.score) : '–',
        x.g ? statusChip(gName(x.g), gTone(x.g)) : '']), L('vSide'), 'user');
    return top + `<div style="display:grid;gap:10px">${listOrEmpty((a.cust || []).map((x) => listCard({ title: tt(`${av(x.a)}<b>${esc(fmtName(x.a))}</b>`),
      status: amt(M(x.due)) + (x.g ? statusChip(gName(x.g), gTone(x.g)) : '') + (x.black ? statusChip(`${L('black')} ${fmtNum(x.black)}`, 'red') : ''),
      sub: dots(x.score != null ? `${esc(L('score'))} <b>${fmtNum(x.score)}</b>/100` : '', `${fmtNum(x.parties)} ${esc(L('parties'))}`, x.o90 ? `<span class="bad">${esc(L('o90'))} ${M(x.o90)}</span>` : '', x.sales ? `${esc(L('netSales'))} ${M(x.sales)}` : '',
        x.ret ? `${esc(L('ret'))} ${fmtNum(x.ret)}%` : '', ...GRADES.filter((g) => x.grades && x.grades[g]).map((g) => `${g} ${fmtNum(x.grades[g])}`), x.adv ? `${esc(L('adv'))} ${M(x.adv)}` : '') })).join(''))}</div>`;
  };

  // ---------- Marketplace ----------
  const mktHtml = () => {
    const d = D(), k = d.mkt || {}, sub = S.sub || 'c';
    const top = head(L('mkt'), upto()) + seg([['c', L('byCh')], ['t', L('doThis')], ['m', L('byMonth')], ['s', L('bySize')], ['d', L('des')], ['h', L('hlt')]], sub);
    if (sub === 't') { const t = d.mkt_todo || {};
      return top + `<div style="display:grid;gap:10px">${listOrEmpty([...(t.ret || []).map((x) => listCard({ title: tt(`${pic(x.d)}<b>${esc(x.d)}</b>`), status: statusChip(L('t_ret'), 'red'),
          sub: dots(`${esc(L('ret'))} + ${esc(L('rto'))} <b>${fmtNum(x.pct)}%</b>`, `${fmtNum(x.back)} / ${fmtNum(x.shipped)} ${esc(L('shipped'))}`) })),
        ...(t.restock || []).map((x) => listCard({ title: tt(`${pic(x.d)}<b>${esc(x.d)}</b>`), status: statusChip(L('t_restock'), 'amber'),
          sub: dots(`${esc(L('stock'))} <b>${fmtNum(x.stock)}</b>`, `~${fmtNum(x.per_month)} ${esc(L('perMonth'))}`) })),
        ...(t.search || []).map((x) => listCard({ title: tt(`${ibox('search')}<b>${esc(x.w)}</b>`), status: statusChip(L('t_search'), x.have ? 'green' : 'red'), sub: `${esc(L('stock'))} <b>${fmtNum(x.have)}</b> ${esc(L('pcs'))}` })),
        t.slow ? listCard({ title: tt(`${ibox('box')}<b>${fmtNum(t.slow)}</b>`), status: statusChip(L('t_slow'), 'amber') }) : ''].join(''))}</div>`; }
    if (sub === 'h') { const F = d.hfields || {}, H = real() ? [] : d.chealth || [], mon = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 7);
      return top + (Object.keys(F).map((ch) => {
        const ms = [...new Set(H.filter((h) => h.ch === ch).map((h) => h.m))].sort().reverse().slice(0, 3), val = (m, k) => (H.find((h) => h.ch === ch && h.m === m && h.k === k) || {}).v;
        const t = ms.length ? `<div class="ba-tw"><table class="ba-t"><thead class="keepcase"><tr><th>${esc(L('month'))}</th>${F[ch].map(([k]) => `<th class="n">${esc(L('m_' + k))}</th>`).join('')}</tr></thead>
          <tbody>${ms.map((m) => `<tr><td>${esc(ym(m))}</td>${F[ch].map(([k]) => `<td class="n">${esc(val(m, k) ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty();
        return box('truck', ch, `${t}${d.me.approve && !real() ? `<details class="ba-type"><summary>+ ${esc(L('typeMonth'))} · ${esc(ym(mon))}</summary><div class="ba-form" data-hform="${esc(ch)}">${F[ch].map(([k, kind]) => `<label>
            <span>${esc(L('m_' + k))}</span>${kind === 't' ? `<select data-hk="${k}"><option value=""></option>${['Platinum', 'Gold', 'Silver', 'Bronze', 'Basic'].map((o) => `<option${val(mon, k) === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`
              : `<input data-hk="${k}" inputmode="decimal" value="${esc(val(mon, k) ?? '')}">`}</label>`).join('')}
            <button class="btn-main" data-hsave="${esc(ch)}" data-hm="${mon}">${esc(L('saveW'))}</button></div></details>` : ''}`); }).join('') || emptyCard()); }
    if (sub === 'm') return top + tbl([[L('month')], [L('ch')], [L('orders'), 1], [L('ret'), 1], [L('rto'), 1], [L('can'), 1], [L('amt'), 1]],
      (k.months || []).slice().reverse().map((x) => [`${esc(ym(x.m))}${part(x.m) ? `<small>${esc(part(x.m).slice(3))}</small>` : ''}`, esc(x.ch), z(x.n), z(x.ret), z(x.rto), z(x.can), x.amt ? M(x.amt) : '–']), L('byMonth'), 'clock');
    if (sub === 's') { const sz = k.sizes || [], mx = Math.max(1, ...sz.map((x) => x.n));
      return top + (sz.length ? box('chart', L('bySize'), `<div class="ba-bars">${sz.map((x) => hbar(`<b>${esc(sz(x.sz))}</b> <small>· ${esc(L('ret'))} ${fmtNum(x.ret)} · ${esc(L('rto'))} ${fmtNum(x.rto)} · ${fmtNum(pct(x.ret + x.rto, x.n))}%</small>`,
        `${fmtNum(x.n)} <small>${esc(L('orders'))}</small>`, x.n, mx)).join('')}</div>`) : emptyCard()); }
    if (sub === 'd') return top + tbl([[L('design')], [L('orders'), 1], [L('ret'), 1], [L('rto'), 1], [L('amt'), 1]],
      (k.designs || []).map((x) => [`<span class="ba-lead">${pic(x.d)}<span>${esc(x.d)}</span></span>`, z(x.n), z(x.ret), z(x.rto), x.amt ? M(x.amt) : '–']), L('des'), 'box');
    const mk = d.market || [];
    return top + (mk.length ? `<div class="ba-kpis">${mk.map((c) => kpi(c.ch, c.amt ? M(c.amt) : '₹ –', { ic: 'truck', i: esc(dots(`${L('orders')} ${fmtNum(c.orders)}`,
      `${L('ret')} ${fmtNum(c.ret)} (${fmtNum(pct(c.ret, c.orders))}%)`, `${L('rto')} ${fmtNum(c.rto)} (${fmtNum(pct(c.rto, c.orders))}%)`)) })).join('')}</div>` : emptyCard());
  };
  const moneyHtml = () => {
    const d = D(), m = d.money || {}, sub = S.sub || 'm';
    const top = moneyHero(m) + head(L('money'), upto()) + seg([['m', L('money')], ['b', L('books')], ['k', L('checks')]], sub);
    if (sub === 'b') return top + `<div style="display:grid;gap:10px">${listOrEmpty((d.books || []).map((g) => listCard({ title: tt(`${ibox('archive')}<b>${esc(g.g)}</b>`), attr: ` data-grp="${esc(g.g)}" style="cursor:pointer"`,
      status: g.close ? amt(M(g.close)) : '',
      sub: dots(`${esc(L('inc'))} ${M(g.cr)}`, `${esc(L('outW'))} ${M(g.dr)}`, g.close ? esc(L('closing')) : ''),
      extra: S.grp === g.g ? `<div class="ba-tw" style="margin:0;padding:0"><table class="ba-t"><thead class="keepcase"><tr><th>${esc(L('month'))}</th><th class="n">${esc(L('inc'))}</th><th class="n">${esc(L('outW'))}</th></tr></thead><tbody>
        ${(g.months || []).map((x) => `<tr><td>${esc(ym(x.m))}</td><td class="n">${x.cr ? M(x.cr) : '–'}</td><td class="n">${x.dr ? M(x.dr) : '–'}</td></tr>`).join('')}
        ${(g.top || []).map((x) => `<tr><td>${esc(fmtName(x.l))}</td><td class="n">${x.cr ? M(x.cr) : '–'}</td><td class="n">${x.dr ? M(x.dr) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '' })).join(''))}</div>`;
    if (sub === 'k') return top + `<div style="display:grid;gap:10px">${listOrEmpty((d.checks || []).map((c) => listCard({ title: tt(`${ibox(c.k === 'cash' ? 'rupee' : 'alert')}<b>${esc(fmtName(c.l))}</b>`),
      status: amt(M(c.k === 'cash' ? c.amt : c.avg)) + statusChip(c.k === 'cash' ? L('cashHigh') : L('missing'), c.k === 'cash' ? 'amber' : 'red'),
      sub: esc(c.k === 'cash' ? L('closing') : L('avg')) })).join(''))}</div>`;
    const ms = m.months || [];
    return top + `<div class="ba-kpis">${kpi(L('in30'), M(m.in30), { ic: 'receive', i: m.in30_due != null ? `${M(m.in30_due)} ${esc(L('dueIn30'))} + ${M(m.in30_late)} ${esc(L('lateHalf'))}` : '' })}
      ${kpi(L(m.out_all ? 'toPayAll' : 'out30'), M(m.out30), { ic: 'give' })}${m.old_dues ? kpi(L('oldDues'), M(m.old_dues), { bad: true, ic: 'alert' }) : ''}${kpi(L('forecast'), M(m.forecast), { ic: 'chart' })}</div>
      <div class="ba-grid">${box('chart', L('months'), cols(ms.slice().sort((a, b) => (a.m < b.m ? -1 : 1)).slice(-12).map((x) => ({ k: fmtMonth(x.m), v: x.sales, t: M(x.sales), part: !!part(x.m) }))), d.forecast3 ? 's8' : '')}
      ${d.forecast3 ? box('clock', L('fc3'), `<div class="ba-rows">${d.forecast3.map((x) => `<div class="ba-row"><div>${esc(ym(x.m))}</div><b>${M(x.amt)}</b></div>`).join('')}</div>`, 's4') : ''}</div>`;
  };
  // one customer's card (live from the server)
  const cardHtml = () => {
    const c = S.card, p = c.data;
    const top = `<button class="ba-back" id="b-close">← ${esc(L('close'))}</button>${head(fmtName(c.p))}`;
    if (!p) return top + skel();
    if (p.ok === false) return top + emptyCard(p.msg || L('none'));
    return top + box('chart', L('months12'), cols(p.months.slice().sort((a, b) => (a.m < b.m ? -1 : 1)).map((x) => ({ k: fmtMonth(x.m), v: x.amt, t: M(x.amt) }))))
      + `<div class="ba-grid">${[tbl([[L('openBills')], [L('daysH'), 1], [L('amtW'), 1]], p.bills.map((b) => [esc(dots(b.no || '', fmtDate(b.date))), z(b.days), M(b.amt)]), L('openBills'), 'file'),
        tbl([[L('design')], [L('qty'), 1], [L('amt'), 1]], p.designs.map((x) => [`<span class="ba-lead">${pic(x.d)}<span>${esc(x.d)}</span></span>`, z(x.qty), M(x.amt)]), L('bought'), 'box'),
        tbl([[L('design')], [L('qty'), 1], [L('amtW'), 1]], p.returns.map((x) => [esc(dots(x.d, x.why || '')), z(x.qty), M(x.amt)]), L('ret'), 'receive'),
        tbl([[L('month')], [L('daysH'), 1], [L('amtW'), 1]], p.payments.map((x) => [esc(fmtDate(x.date)), z(x.days), M(x.amt)]), L('pays'), 'rupee')].map((h) => h.replace('class="ba-card ', 'class="ba-card s6 ')).join('')}</div>`;
  };
  const upHtml = () => { const d = D(), sub = S.sub || 'u';
    const top = head(L('up'), upto()) + (d.settings ? seg([['u', L('up')], ['s', L('sett')]], sub) : '');
    if (sub === 's' && d.settings) return top + tbl([[L('sett')], ['']], d.settings.map((x) => [esc(x.k), esc(x.v ?? '–')]), L('sett'), 'gear') + howTo(esc(L('hSet')));
    const tidy = (t) => [...new Set(String(t || '').replace(/party\(ies\)/g, L('partiesW')).replace(/agent\(s\)/g, L('ag'))
      .split(/(?<=\.)\s+/).map((x) => x.trim()).filter((x) => x && !/^Moved to /i.test(x) && !/\.(csv|xlsx?)\b/i.test(x)))].join(' ');   // no folder moves, no file names, no repeats
    const repName = (u) => (/seller_returns/i.test(u.file || '') ? L('retReport') : u.report ? String(u.report).replace(/\b[a-z]/g, (c) => c.toUpperCase())
      : /listing/i.test(u.file || '') ? L('listRep') : L('fileW'));
    const tone = (st) => (/fail|error/i.test(st) ? 'red' : /empty|not read/i.test(st) ? 'amber' : /not needed/i.test(st) ? '' : 'green');
    const kN = (k) => L('k_' + (['sales', 'returns', 'outstanding', 'stock', 'purchase', 'bank', 'ledger', 'market'].includes(k) ? k : 'unknown'));
    const rN = (k) => (RN[k] ? RN[k][LGI()] : kN(k)), P = S.ibPend, pc = P && P.report ? (P.pick.cands || []).find((c) => c.report === P.report) : null, pr = pc && pc.parsed;
    const spanOf = (rows) => { const ds = rows.map((r) => r.date || r.paid_date || (r.month ? r.month + '-01' : '')).filter(Boolean).sort(); return ds.length ? (ds[0] === ds[ds.length - 1] ? fmtDate(ds[0]) : `${fmtDate(ds[0])} – ${fmtDate(ds[ds.length - 1])}`) : ''; };
    const others = P ? (P.pick.cands || []).filter((c) => c.report !== P.report) : [];
    const pend = !P ? '' : box('file', P.name, (pr
        ? `<p style="margin:0 0 6px"><b>${esc(rN(P.report))}</b></p><p class="ba-note">${esc(dots(`${fmtNum(pr.rows.length)} ${L('rows')}`, spanOf(pr.rows), pr.asOn ? `${L('ibAsOn')} ${fmtDate(pr.asOn)}` : '', pr.skipped ? `${fmtNum(pr.skipped)} ${L('ibLeft')}` : ''))}</p>
           <div class="rp-row" style="margin-top:8px"><button class="btn-main" data-ibadd ${S.ibBusy ? 'disabled' : ''}>${esc(S.ibBusy ? L('ibAdding').replace('%n', S.ibPct || 0) : L('ibAdd'))}</button><button data-ibcancel ${S.ibBusy ? 'disabled' : ''}>${esc(L('ibCancel'))}</button></div>`
        : `<p class="ba-note">${esc(others.length ? L('ibWhich') : L('ibOnlyKept'))}${P.pick.report && RN[P.pick.report] ? ` (${esc(rN(P.pick.report))})` : ''}</p>
           ${others.length ? '' : `<div class="rp-row" style="margin-top:8px"><button class="btn-main" data-ibkeep ${S.ibBusy ? 'disabled' : ''}>${esc(L('ibKeep'))}</button><button data-ibcancel>${esc(L('ibCancel'))}</button></div>`}`)
      + (others.length ? `${pr ? `<p class="ba-note" style="margin-top:10px">${esc(L('ibNotThis'))}</p>` : ''}<div class="rp-row" style="flex-wrap:wrap;margin-top:6px">${others.map((c) => `<button class="chip" data-ibpick="${esc(c.report)}">${esc(rN(c.report))}</button>`).join('')}${pr ? '' : `<button data-ibcancel>${esc(L('ibCancel'))}</button>`}</div>` : ''), '', '').replace('<section class="ba-card ', '<section data-ibpend class="ba-card ');
    const DR = S.drive || {}, drive = (DR.ask || []).map((k) => box('file', L('drAsk'), `<p class="ba-note">${esc(dots(k.label || '', fmtDate(k.at)))}</p>
        <div class="rp-row" style="margin-top:8px"><button class="btn-main" data-drok="${esc(k.id)}">${esc(L('drAllow'))}</button><button data-drno="${esc(k.id)}">${esc(bookWord('no'))}</button></div>`).replace('<section class="ba-card ', '<section data-drask class="ba-card ')).join('')
      + (DR.on ? `<p class="ba-note" data-dron style="margin:8px 2px">${esc(L('drOn'))}: ${esc(DR.seen ? fmtStamp(DR.seen) : '–')}</p>` : '');
    const inbox = !d.me.approve ? '' : drive + (P ? pend : box('file', L('ibUp'), `<p class="ba-note">${esc(L('ibHelp'))}</p><label class="btn-main" style="display:inline-flex;cursor:pointer;margin-top:8px" data-iblabel>${icon('plus', 20)}<span>${esc(S.ibBusy ? (S.ibMany ? `${L('ibMany').replace('%a', S.ibMany.i).replace('%b', S.ibMany.n)} · ${S.ibPct || 0}%` : L('ibRead')) : L('ibUp'))}</span>
        <input type="file" data-ibfile multiple accept=".xlsx,.xls,.csv,.txt,.tsv,.pdf,.htm,.html,image/*" hidden ${S.ibBusy ? 'disabled' : ''}></label><p class="ba-note">${esc(S.ibBusy && S.ibMany ? S.ibMany.name : L('ibManyHelp'))}</p>`))
      + ((S.ibRes || []).length ? box('list', L('ibRes'), `<div data-ibres>${S.ibRes.map((x) => `<p style="margin:6px 0;display:flex;justify-content:space-between;gap:10px"><span style="overflow-wrap:anywhere">${esc(x.name)}${x.report ? ` · <b>${esc(rN(x.report))}</b>` : ''}${x.msg ? `<br><small class="bad">${esc(x.msg)}</small>` : ''}</span>${statusChip(L({ added: 'ibAdded', pick: 'ibNeed', unread: 'ibBad', fail: 'ibNot' }[x.st]), x.st === 'added' ? 'green' : x.st === 'pick' ? 'amber' : 'red')}</p>`).join('')}</div>`) : '')
      + ((S.inbox || []).length ? `<div style="display:grid;gap:10px;margin:10px 0" data-iblist>${S.inbox.map((f) => listCard({ title: tt(`${ibox('file')}<b>${esc(rN(f.report || f.kind))}</b>`),
          status: f.status === 'Archived' || f.status === 'Not added' ? statusChip(L('ibNot'), 'red') : f.done ? statusChip(L('ibAdded'), 'green') : f.report ? statusChip(L('ibHalf'), 'red') : f.status === 'Not sure' ? statusChip(L('drUnsure'), 'red') : f.status === 'Not read' ? statusChip(L('drNotRead'), 'red') : statusChip(L('ibKeptOnly'), 'amber'),
          sub: dots(esc(f.file || ''), esc(fmtDate(f.at)), f.by === 'drive' ? esc(L('drFrom')) : '', f.report ? esc(dots(`${fmtNum(f.new || 0)} ${L('ibNew')}`, f.changed ? `${fmtNum(f.changed)} ${L('ibChg')}` : '', `${fmtNum(f.same || 0)} ${L('ibSame')}`)) : `${fmtNum(f.rows != null ? f.rows : f.kept || 0)} ${esc(L("rows"))}`) })).join('')}</div>` : '');
    return top + inbox + `<div style="display:grid;gap:10px">${listOrEmpty((d.uploads || []).map((u) => listCard({ title: tt(`${ibox('file')}<b>${esc(repName(u))}</b>`),
      status: u.status ? statusChip(u.status, tone(u.status)) : '',
      sub: dots(u.at ? esc(fmtDate(u.at)) : '', u.rows != null ? `${fmtNum(u.rows)} ${esc(L('rows'))}` : '',
        u.note && tidy(u.note) && tidy(u.note) !== u.status && !String(u.status || '').includes(u.note) ? esc(tidy(u.note)) : '') })).join(''))}</div>`; };

  // ---------- Plan: sales plan, demand forecast, make plan (ba.build_plan, 6 Dec 2026) ----------
  const planHtml = () => {
    const pl = D().plan || {}; let sub = S.sub || (pl.do ? 't' : 'tg'); if (sub === 's') sub = 'tg'; const sp = pl.sales || {};
    // 12 sub-tabs -> 6 clear groups (8 Dec 2026). Each group button opens its first screen; a second row shows that group's screens.
    const GROUPS = [
      ['do', L('gDo'), [pl.do ? ['t', L('pToday')] : null, pl.week ? ['e', L('pWeekly')] : null]],
      ['sell', L('gSell'), [['tg', GRID_TITLE(LGI())], ['sc', SCORE_TITLE(LGI())], ['tm', TEAM_TITLE(LGI())], ['y', annualTitle(LGI())], ['sn', SEASON_TITLE(LGI())], ['z', L('pSeason')], ['f', L('pFc')], pl.expand ? ['g', L('pGrow')] : null]],
      ['make', L('gMake'), [['m', L('pMake')], pl.buy ? ['b', L('pBuyT')] : null, pl.cap ? ['w', L('pKar')] : null]],
      ['stk', L('gStk'), [pl.stock ? ['k', L('pStock')] : null, pl.speed ? ['v', L('pSpeed')] : null]],
      ['mon', L('gMon'), [pl.cash ? ['c', L('pCash')] : null, pl.profit ? ['p', L('pProfit')] : null]],
      ['chk', L('gChk'), [pl.learn ? ['r', L('pCheck')] : null, D().me.approve && D().settings ? ['x', L('pSet')] : null]],
    ].map(([k, n, subs]) => [k, n, subs.filter(Boolean)]).filter(([, , subs]) => subs.length);
    const curG = GROUPS.find((gp) => gp[2].some((s) => s[0] === sub)) || GROUPS[0];
    const newlook = D().me.money && LS.get('ruh.home.newlook') === '1';
    let subBar = curG[2].length > 1 ? `<div class="ba-scroll">${seg(curG[2], sub)}</div>` : '';
    let sibs = '';
    if (newlook && curG[0] === 'sell') {   // new look: the 8 Sell screens show as 4 merged tabs; siblings reached by a small link, each screen still renders alone
      const have = (k) => curG[2].some((s) => s[0] === k), nm = Object.fromEntries(curG[2]);
      const MERGE = [[L('mTargets'), ['tg', 'sc']], [TEAM_TITLE(LGI()), ['tm']], [L('mSeasonY'), ['sn', 'y', 'z']], [L('mForecast'), ['f', 'g']]]
        .map(([lbl, mem]) => [lbl, mem.filter(have)]).filter(([, mem]) => mem.length);
      const grp = MERGE.find((m) => m[1].includes(sub)) || MERGE[0];
      subBar = `<div class="ba-scroll">${seg(MERGE.map((m) => [m[1][0], m[0]]), grp[1][0])}</div>`;
      const sib = grp[1].filter((k) => k !== sub);
      if (sib.length) sibs = `<div class="ba-sib">${esc(L('alsoW'))}: ${sib.map((k) => `<button data-sub="${esc(k)}">${esc(nm[k] || k)}</button>`).join(' <span>·</span> ')}</div>`;
    }
    const top = head(L('plan'), upto()) + `<div class="ba-scroll">${seg(GROUPS.map((gp) => [gp === curG ? sub : gp[2][0][0], gp[1]]), sub)}</div>` + subBar + sibs;
    if (sub === 'tg') return top + gridHtml(LGI());    // Customer targets: one full list, year → quarter → month (tgrid.js, 13 Dec)
    if (sub === 'sc') return top + scoreHtml(LGI());   // Scoreboard: app target, my target, done — year, quarters, months (tgrid.js, 13 Dec)
    if (sub === 'tm') return top + teamHtml(LGI());     // Sales team: scoreboard, territories, auto-map (team.js, 8 Dec)
    if (sub === 'sn') return top + seasonHtml(LGI());  // Season plan: 5 seasons, app target + my target, customers, stock (season.js, 12 Dec)
    if (sub === 'y') return top + annualHtml(LGI());   // Annual sales (annual.js, lead 6 Dec)
    // ---- This week: the weekly rhythm — are we on track this week, who to push, what to do, did last week work ----
    if (sub === 'e') { const wk = pl.week || {}, le = pl.learn || {};
      const stale = wk.sales_as_on && wk.w0 && (new Date(wk.w0) - new Date(wk.sales_as_on)) / 864e5 > 3;
      const twOk = (wk.this_week || 0) >= (wk.by_now_week || 0), mtdOk = (wk.mtd_done || 0) >= (wk.mtd_by_now || 0);
      const tiles = `<div class="ba-tiles">${tile(L('pwThis'), M(wk.this_week), twOk ? 'sage' : 'sand', { i: `${esc(L('pwTgtW'))} ${M(wk.week_target)}` })}
        ${tile(L('pwMtd'), M(wk.mtd_done), mtdOk ? 'sage' : 'sand', { i: `${esc(L('pByNow'))} ${M(wk.mtd_by_now)}` })}
        ${tile(L('pGo'), M(wk.to_go), 'mist', { i: `${esc(L('pTarget'))} ${M(wk.month_target)}` })}
        ${tile(L('pwLast'), M(wk.last_week), 'mist')}</div>`;
      const note = stale ? `<p class="ba-note bad">${esc(L('pwStale').replace('%d', fmtDate(String(wk.sales_as_on))))}</p>` : '';
      const AW = { call: ['pCall', 'amber'], collect: ['pCollect', 'red'] };
      const push = (sp.cust || []).filter((c) => c.act === 'call' || c.act === 'collect').slice(0, 6);
      const pushBox = push.length ? box('user', L('pwPush'), `<div style="display:grid;gap:10px">${push.map((c) => { const w = AW[c.act];
        return listCard({ title: tt(`${av(c.p)}<b>${esc(fmtName(c.p || ''))}</b>`), attr: ` data-cust="${esc(c.key)}" style="cursor:pointer"`,
          status: amt(M(Math.max(0, (c.t || 0) - (c.done || 0)))) + (w ? statusChip(L(w[0]), w[1]) : ''),
          sub: dots(c.g ? `<b>${esc(gName(c.g))}</b>` : '', esc(fmtName(c.city || '')), esc(c.agent || '')) }); }).join('')}</div>`) : '';
      const GO = { collect: '', call: 'tg', make: 'm', buy: 'b', clear: 'k', ret: 'tg', cash: 'c', season: 'z' };
      const doList = (pl.do || []).filter((t) => t.amt > 0).slice(0, 6);
      const doBox = doList.length ? box('flag', L('pwDo'), `<div style="display:grid;gap:10px">${doList.map((t) => listCard({
        title: tt(`${t.d ? pic(t.d) : ibox('check')}<b>${esc(L('do_' + t.k))}${t.d ? ' · ' + esc(t.d) : (t.p ? ' · ' + esc(fmtName(t.p)) : '')}</b>`),
        attr: t.key && (t.k === 'collect' || t.k === 'call' || t.k === 'ret') ? ` data-cust="${esc(t.key)}" style="cursor:pointer"` : ` data-sub="${GO[t.k] || 'tg'}" style="cursor:pointer"`,
        status: amt(M(t.amt)) })).join('')}</div>`) : '';
      const f = le.forecast, c = le.calls, co = le.collect;
      const work = (f || c || co) ? box('check', L('pwWork'), `<div class="ba-tiles">${f ? tile(L('pFcAcc'), esc(L('pErr').replace('%n', fmtNum(f.err))), f.err <= 30 ? 'sage' : 'sand', { i: `${fmtNum(f.f)} → ${fmtNum(f.a)} ${esc(L('pcs'))} · ${esc(fmtDay(f.on))}` }) : ''}${c ? tile(L('pCallRes'), esc(L('pOrdered').replace('%a', fmtNum(c.ordered)).replace('%n', fmtNum(c.n))), 'mist', { i: `${M(c.amt)} · ${esc(fmtDay(c.on))}` }) : ''}${co ? tile(L('pColRes'), esc(L('pPaidN').replace('%a', fmtNum(co.paid)).replace('%n', fmtNum(co.n))), 'mist', { i: `${M(co.amt)} / ${M(co.due)}` }) : ''}</div>`) : '';
      return top + note + tiles + pushBox + doBox + work + howTo(esc(L('hPlan'))); }
    const sea = pl.season || {}, evs = sea.events || [], evName = (e) => (e ? [e.n, e.n_hi, e.n_bn][LGI()] || e.n : '');
    const sxTxt = (v) => (v == null ? '' : v >= 1.05 ? `<span style="color:var(--green)">▲ ${esc(L('pMore').replace('%n', fmtNum(Math.round((v - 1) * 100))))}</span>`
      : v <= 0.95 ? `<span class="bad">▼ ${esc(L('pLess').replace('%n', fmtNum(Math.round((1 - v) * 100))))}</span>` : esc(L('pNormal')));
    if (sub === 'z') { const KW = { peak: ['pPeak', 'green'], season: ['pLagan', 'green'], dip: ['pDip', 'red'] };
      const mt = (sea.months || []).length ? `<div class="ba-tiles">${sea.months.slice(0, 4).map((m) => tile(ym(m.m), sxTxt(m.sx), m.sx >= 1.05 ? 'sage' : m.sx <= 0.95 ? 'sand' : 'mist')).join('')}</div>` : '';
      return top + mt + `<div style="display:grid;gap:10px">${listOrEmpty(evs.map((e) => { const w = KW[e.kind] || KW.peak, pc = Math.round(Math.abs(e.f - 1) * 100);
        return listCard({ title: tt(`${ibox(e.kind === 'dip' ? 'clock' : 'flag')}<b>${esc(evName(e))}</b>`),
          status: statusChip(`${L(w[0])} · ${e.f >= 1 ? '+' : '−'}${fmtNum(pc)}%`, w[1]),
          sub: dots(e.now ? `<b style="color:var(--maroon)">● ${esc(L('pBuyNow'))}</b>` : '', `<b>${esc(fmtDay(e.day))}${e.day_to ? ' – ' + esc(fmtDay(e.day_to)) : ''}</b>`,
            e.kind === 'dip' ? '' : `${esc(L('pBuy'))} ${esc(fmtDay(e.from))} – ${esc(fmtDay(e.to))}`,
            esc(L('pCustN').replace('%n', fmtNum(e.cust)).replace('%s', fmtNum(e.share))))
            + `<br>${esc(e.states ? e.states.filter((c) => (sp.states || []).some((x) => x.st === c)).map(stName).join(', ') || e.states.map(stName).slice(0, 6).join(', ') : L('pAllIndia'))}` }); }).join(''))}</div>`
        + howTo(esc(L('hPlan'))); }
    const arrow = (t) => (t === 'up' ? '<span style="color:var(--green)">▲</span>' : t === 'down' ? '<span class="bad">▼</span>' : '');
    if (sub === 'f') return top + tbl([[L('design')], [L('pD30'), 1], [L('pD60'), 1], [L('d90'), 1], [L('stock'), 1], [L('pLasts'), 1]],
      (pl.demand || []).map((x) => [`<span class="ba-lead">${pic(x.d)}<span>${esc(x.d)} ${arrow(x.trend)}</span></span>`, z(x.f30), z(x.f60), z(x.f90),
        z(x.stock) + (x.wip ? ` <small class="muted">+${fmtNum(x.wip)}</small>` : ''), x.cover == null ? '–' : `<span class="${x.cover < 30 ? 'bad' : ''}">${fmtNum(x.cover)} ${esc(bookWord('days'))}</span>`]), L('pFc'), 'chart')
      + howTo(esc(L('hPlan')));
    if (sub === 'm') { const a = pl.make_all || {};
      const pairs = (list) => (list || []).map(([k, v]) => `${esc(sz(k))} <b>${fmtNum(v)}</b>`).join(' · ');
      return top + (a.n ? `<p class="ba-note">${esc(L('pAll').replace('%n', fmtNum(a.n)).replace('%q', fmtNum(a.qty)).replace('%v', M(a.val)))}</p>` : '')
        + `<div data-blist style="display:grid;gap:10px">${listOrEmpty((pl.make || []).map((x) => listCard({ title: tt(`${pic(x.d)}<b>${esc(x.d)}</b>`),
          status: amt(esc(L('pMakeN').replace('%n', fmtNum(x.qty)))) + statusChip(x.late ? L('pNow') : L('pBy').replace('%d', fmtDay(x.start)), x.late ? 'red' : 'amber'),
          sub: dots(`${esc(L('stock'))} <b>${fmtNum(x.stock)}</b>`, x.wip ? `${esc(L('pInProd'))} ${fmtNum(x.wip)}` : '', x.pre ? `${esc(L('pPre'))} ${fmtNum(x.pre)}` : '',
            esc(L('pMonth').replace('%n', fmtNum(x.month))), x.out ? esc(L('pEnds').replace('%d', fmtDay(x.out))) : '', x.val ? `${esc(L('pWorth'))} ${M(x.val)}` : '')
            + (x.sizes ? `<br>${pairs(x.sizes)}` : '') + (x.colours ? `<br>${(x.colours || []).map(([k, v]) => `${esc(k)} <b>${fmtNum(v)}</b>`).join(' · ')}` : '') })).join(''))}</div>`
        + howTo(esc(L('hPlan'))); }
    // ---- Settings: the owner changes the planning numbers himself; phone alerts for this phone ----
    if (sub === 'x') { const cur = {}; (D().settings || []).forEach((x) => { cur[x.k] = x.v; });
      const ps = S.push || {}, on = !!ps.on, can = pushCan();
      const alerts = box('bell', L('pAlerts'), `<p class="ba-note">${esc(L('pAlWhat'))}</p>` + (!can ? `<p class="ba-note bad">${esc(L('pAlNo'))}</p><p class="ba-note">${esc(L('pAlIphone'))}</p>`
        : on ? `<p><b style="color:var(--green)">● ${esc(L('pAlIsOn'))}</b></p><div class="ba-set"><button class="btn-main" data-ptest>${esc(L('pAlTest'))}</button><button class="ba-ok" data-poff>${esc(L('pAlOff'))}</button></div>`
          : `<div class="ba-set"><button class="btn-main" data-pon style="flex:1">${esc(L('pAlOn'))}</button></div><p class="ba-note">${esc(L('pAlIphone'))}</p>`));
      return top + alerts + Object.keys(SETS).filter((k) => k in cur).map((k) => `<section class="ba-card"><label for="set-${esc(k)}"><b>${esc(SETS[k][LGI()] || SETS[k][0])}</b></label>
        <div class="ba-set"><input id="set-${esc(k)}" type="text" inputmode="decimal" autocomplete="off" data-setin="${esc(k)}" value="${esc(cur[k] ?? '')}"><small>${esc(SETS[k][3] === 'd' ? bookWord('days') : SETS[k][3] === 'pcs' ? L('pcs') : SETS[k][3])}</small>
        <button class="btn-main" data-setsave="${esc(k)}">${esc(L('pSaveW'))}</button></div></section>`).join(''); }
    // ---- Today: the biggest actions from every planner, in rupees ----
    if (sub === 't') { const evN = (t) => [t.n, t.n_hi, t.n_bn][LGI()] || t.n || '';
      const GO = { collect: '', call: 'tg', make: 'm', buy: 'b', clear: 'k', ret: 'tg', cash: 'c', season: 'z' }, IC = { collect: 'rupee', call: 'user', make: 'scissors', buy: 'truck', clear: 'box', ret: 'receive', cash: 'alert', season: 'flag' };
      const al = (pl.alerts || []).filter((a) => !/^brief\|/.test(a.tag)).slice(0, 4), lgk = ['en', 'hi', 'bn'][LGI()];
      const alH = al.length ? box('bell', L('pNewAl'), al.map((a) => `<p style="margin:6px 0"><b>${esc((a.t || {})[lgk] || (a.t || {}).en || '')}</b><br><span class="ba-note">${esc((a.b || {})[lgk] || (a.b || {}).en || '')} · ${esc(fmtDay(a.ts))}</span></p>`).join('')) : '';
      return top + alH + `<div style="display:grid;gap:10px">${listOrEmpty((pl.do || []).filter((t) => t.amt > 0).slice(0, 12).map((t) => listCard({
        title: tt(`${t.d ? pic(t.d) : ibox(IC[t.k] || 'check')}<b>${esc(L('do_' + t.k))}${t.k === 'cash' ? '' : ' · ' + esc(t.d || (t.k === 'season' ? evN(t) : fmtName(t.p || '')))}</b>`),
        attr: t.key && (t.k === 'collect' || t.k === 'call' || t.k === 'ret') ? ` data-cust="${esc(t.key)}" style="cursor:pointer"` : ` data-sub="${GO[t.k] || 'tg'}" style="cursor:pointer"`,
        status: amt(M(t.amt)),
        sub: dots(t.k === 'collect' && t.days ? `${fmtNum(t.days)} ${esc(bookWord('days'))}` : '', t.k === 'call' && t.g ? `<b>${esc(gName(t.g))}</b>` : '', (t.k === 'make' || t.k === 'clear') && t.qty ? `${fmtNum(t.qty)} ${esc(L('pcs'))}` : '',
          t.k === 'ret' && t.pct ? `${esc(L('pRet'))} ${fmtNum(t.pct)}%` : '', t.k === 'cash' && t.w ? esc(L('pShort').replace('%d', fmtDay(t.w))) : '',
          t.k === 'season' ? `${esc(fmtDay(t.day))} · ${fmtNum(t.cust)} ${esc(L('partiesW'))}` : '') })).join(''))}</div>` + howTo(esc(L('hPlan'))); }
    // ---- Buy: fabric and items for the make plan ----
    if (sub === 'b') { const b = pl.buy || {};
      return top + (b.no_recipe ? `<p class="ba-note">${esc(L('pNoRecipe').replace('%n', fmtNum(b.no_recipe)))}</p>` : '')
        + `<div style="display:grid;gap:10px">${listOrEmpty((b.list || []).map((x) => listCard({ title: tt(`${pic(x.d)}<b>${esc(x.d)}</b>`),
          status: (x.amt ? amt(M(x.amt)) : '') + statusChip(x.late ? L('pOrderNow') : L('pOrderBy').replace('%d', fmtDay(x.by)), x.late ? 'red' : 'amber'),
          sub: `${esc(L('pMakeN').replace('%n', fmtNum(x.qty)))}` + (x.items || []).map(([it, need, uom, pend, vn, rate]) => `<br>${esc(fmtName(it || ''))} · ${esc(L('pNeed'))} <b>${fmtNum(need)}</b> ${esc(uom || '')}`
            + (pend ? ` · ${esc(L('pOnPo'))} ${fmtNum(pend)}` : '') + (vn ? ` · ${esc(fmtName(vn))}` : '') + (rate ? ` · ₹${fmtNum(rate)}` : '')).join('') })).join(''))}</div>` + howTo(esc(L('hPlan'))); }
    // ---- Stock: fast / healthy / slow / dead ----
    if (sub === 'k') { const st = pl.stock || {}, T = { fast: 'sage', ok: 'mist', slow: 'sand', dead: 'sand' }, ord = ['fast', 'ok', 'slow', 'dead'];
      const tl = `<div class="ba-tiles">${ord.map((k) => (st.sum || []).find((x) => x.k === k)).filter(Boolean).map((x) => tile(`${L('sk_' + x.k)} · ${fmtNum(x.n)}`, M(x.val), T[x.k], { i: `${fmtNum(x.pcs)} ${esc(L('pcs'))} · ${esc(L('pAtCost'))}` })).join('')}</div>`;
      return top + tl + `<div style="display:grid;gap:10px">${listOrEmpty((st.list || []).map((x) => listCard({ title: tt(`${pic(x.d)}<b>${esc(x.d)}</b>`),
        status: amt(M(x.val)) + statusChip(L('sk_' + x.k), x.k === 'dead' ? 'red' : 'amber'),
        sub: dots(`${esc(L('stock'))} <b>${fmtNum(x.stock)}</b>`, x.sold ? `${esc(L('sold'))} ${fmtNum(x.sold)}` : '', x.cover != null ? `${esc(L('pLasts'))} ${fmtNum(x.cover)} ${esc(bookWord('days'))}` : '',
          x.age != null ? esc(L('pAge').replace('%n', fmtNum(x.age))) : '') + ((x.offer || []).length ? `<br>${esc(L('pOffer'))}: ${x.offer.map((o) => esc(fmtName(o))).join(', ')}` : '') })).join(''))}</div>` + howTo(esc(L('hPlan'))); }
    // ---- Cash: next 8 weeks ----
    if (sub === 'c') { const c = pl.cash || {};
      const tl = `<div class="ba-tiles">${tile(L('pOpen'), M(c.open), 'mist')}${tile(L('pLow'), `<span class="${c.low < 0 ? 'bad' : ''}">${M(c.low)}</span>`, c.low < 0 ? 'sand' : 'sage', { i: c.short ? esc(L('pShort').replace('%d', fmtDay(c.short))) : '' })}
        ${tile(L('pVendAll'), M(c.vend), 'sand')}${tile(L('pOldOut'), M(c.old), 'mist')}</div>`;
      return top + tl + tbl([[L('pWeek')], [L('pIn'), 1], [L('pInLate'), 1], [L('pOutV'), 1], [L('pOutR'), 1], [L('pBal'), 1]],
        (c.weeks || []).map((w) => [esc(fmtDay(w.w)), M(w.in_due), M(w.in_late), M(w.out_v), M(w.out_r), `<b class="${w.bal < 0 ? 'bad' : ''}">${M(w.bal)}</b>`]), L('pCash'), 'rupee') + howTo(esc(L('hPlan'))); }
    // ---- Profit: designs and the cost of credit ----
    if (sub === 'p') { const pr = pl.profit || {}, co = pr.company || {};
      const drow = (x) => [`<span class="ba-lead">${pic(x.d)}<span>${esc(x.d)}</span></span>`, `₹${fmtNum(x.price)}`, `₹${fmtNum(x.cost)}`, `<b class="${x.mg < 20 ? 'bad' : ''}">${fmtNum(x.mg)}%</b>`, M(x.profit)];
      const dh = [[L('design')], [L('pPrice'), 1], [L('pCost'), 1], [L('pMargin'), 1], [L('pEarn'), 1]];
      return top + `<div class="ba-tiles">${co.margin != null ? tile(L('pMargin'), `${fmtNum(co.margin)}%`, 'sage', { i: `${esc(ym(co.from))} – ${esc(ym(co.to))}` }) : ''}${tile(L('pCredit'), M(pr.credit_cost), 'sand', { i: `${fmtNum(pr.com)}%` })}</div>`
        + `<p class="ba-note">${esc(L('pKnown').replace('%n', fmtNum(pr.known || 0)))}</p>`
        + tbl(dh, (pr.best || []).map(drow), L('pBest'), 'chart') + tbl(dh, (pr.worst || []).map(drow), L('pWorst'), 'alert')
        + tbl([[L('cust1')], [L('amt'), 1], [L('payDays'), 1], [L('pCredit'), 1], ['%', 1]], (pr.cust || []).map((x) => [esc(fmtName(x.p || '')), M(x.net), z(x.days), M(x.cc), `${fmtNum(x.pct)}%`]), L('pCredit'), 'rupee')
        + howTo(esc(L('hPlan'))); }
    // ---- Karigars: load against speed ----
    if (sub === 'w') { const FT = { stuck: 'red', over: 'red', late: 'amber', ok: 'green' };
      return top + `<div style="display:grid;gap:10px">${listOrEmpty(((pl.cap || {}).list || []).map((x) => listCard({ title: tt(`${ibox('scissors')}<b>${esc(fmtName(x.k || ''))}</b>`),
        status: amt(`${fmtNum(x.pend)} <small class="muted" style="font-weight:400">${esc(L('pWith'))}</small>`) + statusChip(L('fl_' + x.flag), FT[x.flag] || ''),
        sub: dots(`${esc(L('pRec30'))} ${fmtNum(x.rec30)}`, x.days != null ? esc(L('pClearIn').replace('%n', fmtNum(x.days))) : '', x.late ? `${esc(L('late'))} ${fmtNum(x.late)}` : '',
          esc(fmtName(x.stages || '')), x.last ? esc(fmtDate(x.last)) : '') })).join(''))}</div>` + howTo(esc(L('hPlan'))); }
    // ---- Grow: states, cities, new shops ----
    if (sub === 'g') { const ex = pl.expand || {}, pp = ex.prospects || {};
      const crow = (x) => [esc(fmtName(x.c)) + ` <small class="muted">${esc(stName(x.st))}</small>`, z(x.n), M(x.net), M(x.avg), x.ret != null ? `${fmtNum(x.ret)}%` : '–'];
      const ch = [[L('pCities')], [L('parties'), 1], [L('amt'), 1], [L('pAvg'), 1], [L('retPct'), 1]];
      return top + tbl(ch, (ex.deepen || []).map(crow), L('pDeepen'), 'flag')
        + tbl([[L('pStates')], [L('parties'), 1], [L('amt'), 1], [L('pAvg'), 1], [L('retPct'), 1]], (ex.seed || []).map((x) => [esc(stName(x.st)), z(x.n), M(x.net), M(x.avg), `${fmtNum(x.ret)}%`]), L('pSeed'), 'flag')
        + tbl([[L('pStates')], [L('parties'), 1], [L('amt'), 1], [L('pShare'), 1], [L('pAvg'), 1], [L('retPct'), 1], [L('score'), 1]],
            (ex.states || []).map((x) => [esc(stName(x.st)), z(x.n), M(x.net), `${fmtNum(x.share)}%`, M(x.avg), `${fmtNum(x.ret)}%`, z(x.score)]), L('pStates'), 'chart')
        + tbl(ch, (ex.cities || []).map(crow), L('pCities'), 'chart')
        + ((pp.list || []).length ? tbl([[L('pPros')], [L('pCities')], [L('score'), 1]], pp.list.map((x) => [esc(x.name) + (x.note ? `<br><small class="muted">${esc(x.note)}</small>` : ''), esc(dots(x.city || '', x.st || '')), z(x.score)]), L('pPros'), 'users')
            : box('users', L('pPros'), `<p class="ba-note">${esc(L('pNoPros'))}</p>`)) + howTo(esc(L('hPlan'))); }
    // ---- Self-check: the plan against what really happened ----
    if (sub === 'v') { const sv = pl.speed || {}, DN = [['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'], ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি']][LGI()];
      const dz = (x) => `<span class="ba-lead">${pic(x.d)}<span>${esc(x.d)}</span></span>`, s6 = (h) => h.replace('class="ba-card ', 'class="ba-card s6 ');
      const shopT = (rows, t) => tbl([[L('design')], [L('pSpDays'), 1], [L('qty'), 1], [L('pSpShopsN'), 1]], rows.map((x) => [dz(x), z(x.days), z(x.pcs), z(x.shops)]), t, 'clock');
      return top + ((sv.shops || []).length ? tbl([[L('cust')], [L('pSpDays'), 1], [L('pSp30'), 1], [L('qty'), 1]], sv.shops.map((x) => [esc(fmtName(x.n)), z(x.days), x.d30 == null ? '–' : `${fmtNum(x.d30)}%`, z(x.pcs)]), L('pSpShops'), 'clock')
          + `<div class="ba-grid">${[shopT(sv.fast || [], L('pSpFast')), shopT(sv.slow || [], L('pSpSlow'))].map(s6).join('')}</div>`
        : box('clock', L('pSpShops'), `<p class="ba-note">${esc(L('pSpNone'))}</p>`))
        + `<div class="ba-grid">${[tbl([[L('design')], [L('pSpFirst'), 1], [L('pSp30q'), 1], [L('total'), 1]], (sv.new_fast || []).map((x) => [dz(x), esc(fmtDate(x.f)), z(x.q30), z(x.tot)]), L('pSpNewFast'), 'chart'),
          tbl([[L('design')], [L('pSp30q'), 1], [L('pSpHave'), 1], [L('pSpWait'), 1]], (sv.new_slow || []).map((x) => [dz(x), z(x.q30), z(x.have), x.wait == null ? '–' : `${fmtNum(x.wait)} ${esc(L('daysH')).toLowerCase()}`]), L('pSpNewSlow'), 'box')].map(s6).join('')}</div>`
        + ((sv.dow || []).some((q) => q > 0) ? box('chart', L('pSpDow'), cols(sv.dow.map((q, i) => ({ k: DN[i], v: q, t: fmtNum(q) })))) : '') + howTo(esc(L('pSpHelp'))); }
    if (sub === 'r') { const le = pl.learn || {}, f = le.forecast, c = le.calls, co = le.collect;
      return top + (!f && !c && !co ? box('check', L('pCheck'), `<p class="ba-note">${esc(L('pLearn0'))}${le.since ? ` ${esc(L('pSince'))}: ${esc(fmtDate(le.since))}` : ''}</p>`) : '')
        + `<div class="ba-tiles">${f ? tile(L('pFcAcc'), esc(L('pErr').replace('%n', fmtNum(f.err))), f.err <= 30 ? 'sage' : 'sand', { i: `${fmtNum(f.f)} → ${fmtNum(f.a)} ${esc(L('pcs'))} · ${esc(fmtDay(f.on))}` }) : ''}
          ${c ? tile(L('pCallRes'), esc(L('pOrdered').replace('%a', fmtNum(c.ordered)).replace('%n', fmtNum(c.n))), 'mist', { i: `${M(c.amt)} · ${esc(fmtDay(c.on))}` }) : ''}
          ${co ? tile(L('pColRes'), esc(L('pPaidN').replace('%a', fmtNum(co.paid)).replace('%n', fmtNum(co.n))), 'mist', { i: `${M(co.amt)} / ${M(co.due)}` }) : ''}</div>` + howTo(esc(L('hPlan'))); }
    const AW = { call: ['pCall', 'amber'], collect: ['pCollect', 'red'], done: ['pDoneC', 'green'], wait: ['pWait', ''] };
    const k = S.q.trim().toLowerCase(), go = Math.max(0, (sp.target || 0) - (sp.done || 0));
    const list = (sp.cust || []).filter((c) => (S.st === 'all' || c.act === S.st) && (!k || `${c.p} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(k)));
    const rr = pl.returns || {};
    const tiles = `<div class="ba-tiles">${tile(`${L('pTarget')} · ${sp.month ? ym(sp.month) : ''}`, M(sp.target), 'mist', { i: esc(sp.typed ? L('pTyped') : L('pGrowth').replace('%n', fmtNum(sp.growth))) })}
      ${tile(L('pDone'), M(sp.done), 'sage', { i: sp.has_data === false ? esc(L('pNoData')) : `${esc(L('pByNow'))} ${M(sp.by_now)}` })}${tile(L('pGo'), M(go), 'sand')}
      ${rr.now != null ? tile(L('pRet'), `<span class="${rr.now > rr.target ? 'bad' : ''}">${fmtNum(rr.now)}%</span>`, 'sand', { i: `${esc(L('pRetT').replace('%n', fmtNum(rr.target)))} · ${esc(L('pRet90').replace('%n', fmtNum(rr.d90)))}` }) : ''}</div>`;
    const evOf = (id) => evs.find((e) => e.id === id);
    const ag = (sp.agents || []).filter((x) => x.a);
    return top + tiles + `<div class="ba-tools"><input id="bq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${filt([['all', L('all')], ['call', L('pCall')], ['collect', L('pCollect')], ['wait', L('pWait')], ['done', L('pDoneC')]], S.st)}</div>
      <div data-blist style="display:grid;gap:10px">${listOrEmpty(list.slice(0, 100).map((c) => { const w = AW[c.act];
        return listCard({ title: tt(`${av(c.p)}<b>${esc(fmtName(c.p || ''))}</b>`), attr: ` data-cust="${esc(c.key)}" style="cursor:pointer"`,
          status: amt(M(Math.max(0, (c.t || 0) - (c.done || 0)))) + (w ? statusChip(L(w[0]), w[1]) : ''),
          sub: dots(c.g ? `<b>${esc(gName(c.g))}</b>` : '', `${esc(L('pTarget'))} ${M(c.t)}`, `${esc(L('pDone'))} ${M(c.done)}`, c.last ? `${esc(L('last'))} ${esc(fmtDay(c.last))}` : '',
            c.every ? esc(L('every').replace('%n', fmtNum(c.every))) : '', c.sx != null && Math.abs(c.sx - 1) >= 0.05 ? sxTxt(c.sx) + (c.ev && evOf(c.ev) ? ' ' + esc(evName(evOf(c.ev))) : '') : '',
            esc(fmtName(c.city || '')), esc(c.agent || '')) }); }).join(''))}</div>`
      + (ag.length ? tbl([[L('ag')], [L('pTarget'), 1], [L('pDone'), 1], [L('pGo'), 1], [L('pCall'), 1]],
          ag.map((x) => [esc(fmtName(x.a)), M(x.t), M(x.done), M(Math.max(0, x.t - x.done)), z(x.call)]), L('ag'), 'user') : '')
      + ((sp.states || []).length ? tbl([[L('pStates')], [L('parties'), 1], [L('pTarget'), 1], [L('pDone'), 1], [L('pSeason')]],
          sp.states.map((x) => [esc(stName(x.st)), z(x.n), M(x.t), M(x.done), sxTxt(x.sx)]), L('pStates'), 'chart') : '')
      + ((rr.cust || []).length ? tbl([[L('cust1')], [L('retPct'), 1], [L('pRet'), 1], [L('amt'), 1]],
          rr.cust.map((x) => [esc(fmtName(x.p || '')), `<span class="bad">${fmtNum(x.pct)}%</span>`, M(x.ret), M(x.sales)]), L('pRetCut'), 'receive')
          .replace('</h3>', `</h3><p class="ba-note">${esc(L('pRetOver').replace('%n', fmtNum(rr.over)).replace('%v', M(rr.extra)))}</p>`) : '') + howTo(esc(L('hPlan')));
  };

  const VIEW = { home: homeHtml, plan: planHtml, sal: salHtml, cust: custHtml, des: desHtml, gr: grHtml, buy: buyHtml, ag: agHtml, mkt: mktHtml, money: moneyHtml, up: upHtml };
  const draw = () => {
    const d = D(), money = d.me.money;
    const newlook = money && LS.get('ruh.home.newlook') === '1';
    // Grouped nav (restructure 7 Dec 2026): 11 screens → 5 clear tabs; uploads live only in the Accounts app.
    const G = money ? [
      { key: 'home', name: L('home'), ic: 'chart', mem: [['home', L('home')]] },
      { key: 'sales', name: L('sal'), ic: 'rupee', mem: [['sal', L('gOver')], ['cust', L('cust')], d.agents ? ['ag', L('ag')] : null, ['mkt', L('mkt')], d.grades ? ['gr', L('gr')] : null].filter(Boolean) },
      { key: 'stock', name: L('gStock'), ic: 'box', mem: [['des', L('des')], ['buy', L('buy')]] },
      { key: 'money', name: L('money'), ic: 'archive', mem: [['money', L('money')]] },
      d.plan ? { key: 'plan', name: L('plan'), ic: 'flag', mem: [['plan', L('plan')]] } : null,
    ].filter(Boolean) : [
      { key: 'home', name: L('home'), ic: 'chart', mem: [['home', L('home')]] },
      { key: 'stock', name: L('gStock'), ic: 'box', mem: [['des', L('des')]] },
    ];
    let g = G.find((gr) => gr.mem.some((m) => m[0] === S.tab));
    if (!g) { g = G[0]; S.tab = g.mem[0][0]; }
    const nav = G.map((gr) => ({ key: gr.key, name: gr.name, ic: gr.ic }));
    const subrow = g.mem.length > 1 ? `<div class="ba-scroll">${seg(g.mem, S.tab, 'data-screen')}</div>` : '';
    const lookBar = money ? `<div class="ba-look"><button data-newlook class="${newlook ? 'on' : ''}">\u2726 ${esc(L('newLook'))}</button></div>` : '';
    root.innerHTML = CSS + topBar({ title: newlook ? L('deskTitle') : L('title'), me: me && me.name, homeId: 'bah' }) + navHtml(nav, g.key) + lookBar +
      `<main class="rh-enter ag ba-main"><i hidden data-route="${esc(S.tab)}${S.card && S.card.key ? '/card/' + esc(encodeURIComponent(S.card.key)) : (S.sub ? '/' + esc(S.sub) : '') + (S.st && S.st !== 'all' ? '/flt/' + esc(S.st) : '')}"></i>${!S.d ? skel() : S.card ? cardHtml() : subrow + VIEW[S.tab]()}</main>`;
    setTitle(newlook ? L('deskTitle') : 'Business Analysis', S.tab);
    root.classList.toggle('ba-newlook', !!newlook);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    on('#bah', () => goHome());
    on('[data-newlook]', () => { LS.set('ruh.home.newlook', newlook ? '0' : '1'); draw(); scrollTo(0, 0); });
    on('[data-tab]', (b) => { const gr = G.find((x) => x.key === b.dataset.tab); S.tab = gr ? gr.mem[0][0] : b.dataset.tab; S.q = ''; S.st = 'all'; S.sub = ''; S.card = null; draw(); scrollTo(0, 0); });
    on('[data-screen]', (b) => { S.tab = b.dataset.screen; S.q = ''; S.st = 'all'; S.sub = ''; S.card = null; draw(); scrollTo(0, 0); });
    on('[data-go]', (b) => { S.tab = b.dataset.go; S.sub = ''; S.st = 'all'; S.card = null; draw(); scrollTo(0, 0); });
    on('#b-close', () => { S.card = null; draw(); });
    on('[data-grp]', (b) => { S.grp = S.grp === b.dataset.grp ? '' : b.dataset.grp; draw(); });
    on('[data-cust]', (b) => openCard(b.dataset.cust));
    on('[data-hsave]', async (b) => { const box = root.querySelector(`[data-hform="${b.dataset.hsave}"]`), vals = {};
      box.querySelectorAll('[data-hk]').forEach((i) => { if (String(i.value).trim()) vals[i.dataset.hk] = String(i.value).trim(); });
      try { const r = await save('ruh_ba_health_save', { p_month: b.dataset.hm, p_ch: b.dataset.hsave, p_vals: vals }, b);
        if (r && r.ok === false) return toast(r.msg, true); toast(L('saved')); load(); } catch (e) { toast(e.message || String(e), true); } });
    on('[data-st]', (b) => { S.st = b.dataset.st; draw(); });
    on('[data-sub]', (b) => { S.sub = b.dataset.sub; draw(); if (S.sub === 'x') pushLook(); });
    on('[data-setsave]', async (b) => { const k = b.dataset.setsave, inp = [...root.querySelectorAll('[data-setin]')].find((i) => i.dataset.setin === k); if (!inp) return;
      try { const r = await save('ruh_ba_setting_set', { p_key: k, p_value: inp.value.trim() }, b); if (r && r.ok === false) return toast(pick3(r), true); toast(L('saved')); inp.blur(); load(); } catch (e) { toast(String(e.message || e), true); } });
    on('[data-pon]', (b) => pushOn(b)); on('[data-poff]', (b) => pushOff(b));
    root.querySelectorAll('[data-ibfile]').forEach((inp) => inp.onchange = async () => { const fs = [...(inp.files || [])], f = fs[0]; if (!f || S.ibBusy) return;
      if (fs.length > 1) return void addMany(fs);   // many files together (Ankit 6 Dec): sure reports are added one after another, unsure ones wait for a pick
      S.ibBusy = true; S.ibRes = null; draw();
      try { const rd = await readAny(f); if (!rd.ok) toast(L(rd.need === 'photo' ? 'ibPhoto' : rd.need === 'xls' ? 'ibXls' : 'ibEmpty'), true);
        else { const pk = pickReport(f.name, rd.tables); S.ibPend = { name: f.name, type: rd.type, tables: rd.tables, pick: pk, report: pk.parsed ? pk.report : '' }; } }   // shown first; nothing is saved until the owner taps
      catch (e) { toast(String((e && e.message) || e), true); }
      S.ibBusy = false; draw(); });
    on('[data-ibcancel]', () => { S.ibPend = (S.ibQueue || []).shift() || null; draw(); });
    on('[data-drok],[data-drno]', async (b) => { const r = await rpc('ruh_ba_drive_ok', { p_id: b.dataset.drok || b.dataset.drno, p_ok: !!b.dataset.drok }).catch(() => null); toast(pick3(r) || '', !(r && r.ok)); loadInbox(); });
    on('[data-ibpick]', (b) => { if (S.ibPend) { S.ibPend.report = b.dataset.ibpick; draw(); } });
    on('[data-ibkeep]', async () => { const P = S.ibPend; if (!P || S.ibBusy) return; S.ibBusy = true; draw();
      try { const g = guessReport(P.tables, P.name), id = newId(), all = [g.head, ...g.data].slice(0, 400000); let bad = null;
        for (let c = 0; c * 2000 < all.length && !bad; c++) { const r = await rpc('ruh_ba_inbox_add', { p: { id, file: P.name, type: P.type, kind: P.pick.report || g.kind, sheet: g.sheet, n: g.rows, head: g.head, chunk: c, rows: all.slice(c * 2000, c * 2000 + 2000) } }); if (!r || r.ok === false) bad = r || {}; }
        if (bad) toast(pick3(bad) || L('ibEmpty'), true); else { toast(`${L('ibKept')} · ${fmtNum(g.rows)} ${L('rows')}`); S.ibPend = (S.ibQueue || []).shift() || null; } }
      catch (e) { toast(String((e && e.message) || e), true); }
      S.ibBusy = false; await loadInbox(); });
    on('[data-ibadd]', async () => { const P = S.ibPend, c0 = P && (P.pick.cands || []).find((c) => c.report === P.report), pr = c0 && c0.parsed; if (!pr || S.ibBusy) return;
      S.ibBusy = true; S.ibPct = 0; draw();
      try { const r = await addRows(P.name, P.type, P.report, pr);
        if (!r || r.ok === false) toast(pick3(r) || L('ibEmpty'), true);
        else { toast(`${L('ibDone')} · ${fmtNum(r.new || 0)} ${L('ibNew')} · ${fmtNum(r.changed || 0)} ${L('ibChg')} · ${fmtNum(r.same || 0)} ${L('ibSame')}. ${L('ibSoon')}`); S.ibPend = (S.ibQueue || []).shift() || null; setTimeout(load, 80000); setTimeout(load, 150000); } }
      catch (e) { toast(String((e && e.message) || e), true); }
      S.ibBusy = false; await loadInbox(); });
    on('[data-ptest]', async (b) => { try { const r = await save('ruh_push_test', {}, b); toast(r && r.ok === false ? pick3(r) : L('pAlSent'), r && r.ok === false); } catch (e) { toast(String(e.message || e), true); } });
    on('[data-side]', (b) => { S.side = b.dataset.side; S.st = 'all'; draw(); });
    on('[data-ok]', (b) => setGrade(b.dataset.ok, null, b));
    on('[data-set]', (b) => setGrade(b.dataset.key, b.dataset.set, b));
    on('[data-gall]', async (b) => {
      const keys = grList().filter((x) => !dec(S.side, x.key) && GRADES.includes(x.g)).map((x) => x.key);
      if (!keys.length || !(await sure(L('sureAll').replace('%n', fmtNum(keys.length))))) return;
      try { const r = await save('ruh_ba_grade_accept', { p_side: S.side, p_keys: keys }, b); if (r && r.ok === false) return toast(r.msg, true); toast(L('saved')); load(); }
      catch (e) { toast(e.message || String(e), true); }
    });
    const bq = root.querySelector('#bq');
    if (bq) bq.oninput = () => { S.q = bq.value; const tmp = document.createElement('div'); tmp.innerHTML = VIEW[S.tab]();
      const nb = tmp.querySelector('[data-blist]'), ob = root.querySelector('[data-blist]'); if (nb && ob) { ob.replaceWith(nb); wireMenus(root, draw);
        root.querySelectorAll('[data-blist] [data-ok]').forEach((x) => x.onclick = () => setGrade(x.dataset.ok, null, x));
        root.querySelectorAll('[data-blist] [data-set]').forEach((x) => x.onclick = () => setGrade(x.dataset.key, x.dataset.set, x));
        root.querySelectorAll('[data-blist] [data-cust]').forEach((x) => x.onclick = () => openCard(x.dataset.cust)); } };
    const so = root.querySelector('.ba-scroll .on'); if (so && so.scrollIntoView) so.scrollIntoView({ inline: 'center', block: 'nearest' });   // keep the open Plan view in sight
    wireDash(root, (go) => { S.tab = go; S.sub = ''; S.st = 'all'; draw(); });
    if (S.tab === 'plan' && S.sub === 'y' && !S.card) wireAnnual(root, draw);
    if (S.tab === 'plan' && (S.sub === 'tg' || S.sub === 's' || S.sub === 'sc') && !S.card) wireGrid(root, draw, (sub) => { S.sub = sub; draw(); scrollTo(0, 0); });
    if (S.tab === 'plan' && S.sub === 'tm' && !S.card) wireTeam(root, draw);
    if (S.tab === 'plan' && S.sub === 'sn' && !S.card) wireSeason(root, draw);
  };
  // redraw when the screen crosses the phone / PC width (bottom bar ↔ side rail)
  if (typeof matchMedia !== 'undefined') { const mq = matchMedia('(max-width: 899px)'), f = () => { if (!root.querySelector('#bah')) return mq.removeEventListener('change', f); S.more = false; draw(); }; mq.addEventListener('change', f); }
  async function openCard(key) {
    const c = (D().customers || []).find((x) => x.key === key) || { p: key };
    S.card = { key, p: c.p, data: null }; draw(); scrollTo(0, 0);
    try { const r = await rpc('ruh_ba_party', { p_key: key }); if (S.card && S.card.key === key) { S.card.data = r; draw(); } }
    catch (e) { if (S.card) { S.card.data = { ok: false, msg: e.message || String(e) }; draw(); } }
  }
  // approve the suggestion (grade = null) or set another grade; one save per tap (shared/save.js)
  // ---------- phone alerts for this phone (core.push_subs; the sending key never leaves the server) ----------
  const newId = () => 'F' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  // one read report → the books, piece by piece (2,000 rows a call). Ledger Details also carries every voucher line: sent as a second report
  // so each customer's statement is the Expand ledger itself (lead 7 Dec).
  // one piece may fail on a slow line or a busy server: it is sent again (same id and keys, so nothing is added twice)
  const loadPiece = async (p) => { let r = null; for (let k = 0; k < 3; k++) { try { r = await rpc('ruh_ba_load', { p }); } catch (e) { r = null; } if (r) return r; await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); } return r; };
  async function addRows(name, type, report, pr) {
    const id = newId(), rows = pr.rows, n = Math.max(1, Math.ceil(rows.length / 2000)), ds = rows.map((r) => r.date || r.paid_date || '').filter(Boolean).sort(); let r = null;
    for (let c = 0; c < n; c++) { r = await loadPiece({ id, report, file: name, type, n: rows.length, head: (pr.head || []).filter(Boolean).slice(0, 60), chunk: c, rows: rows.slice(c * 2000, c * 2000 + 2000),
        last: c === n - 1, skipped: pr.skipped || 0, as_on: pr.asOn || undefined, from: ds[0], to: ds[ds.length - 1] });
      if (!r || r.ok === false) return r; S.ibPct = Math.round(100 * (c + 1) / n); draw(); }
    if (pr.also && pr.also.rows.length) { const id2 = newId(), rw = pr.also.rows, n2 = Math.ceil(rw.length / 2000), d2 = rw.map((x) => x.date).filter(Boolean).sort(); S.ibPct = 0; draw();
      for (let c = 0; c < n2; c++) { const r2 = await loadPiece({ id: id2, report: pr.also.report, file: name, type, n: rw.length, head: [], chunk: c, rows: rw.slice(c * 2000, c * 2000 + 2000), last: c === n2 - 1, skipped: 0, from: d2[0], to: d2[d2.length - 1] });
        if (!r2 || r2.ok === false) return r2; S.ibPct = Math.round(100 * (c + 1) / n2); draw(); } }
    return r; }
  async function addMany(files) {
    S.ibBusy = true; S.ibRes = []; S.ibQueue = []; S.ibPend = null; let added = 0;
    for (let k = 0; k < files.length; k++) { const f = files[k]; S.ibMany = { i: k + 1, n: files.length, name: f.name }; S.ibPct = 0; draw();
      try { const rd = await readAny(f);
        if (!rd.ok) { S.ibRes.push({ name: f.name, st: 'unread', msg: L(rd.need === 'photo' ? 'ibPhoto' : rd.need === 'xls' ? 'ibXls' : 'ibEmpty') }); continue; }
        const pk = pickReport(f.name, rd.tables);
        if (!pk.parsed) { S.ibQueue.push({ name: f.name, type: rd.type, tables: rd.tables, pick: pk, report: '' }); S.ibRes.push({ name: f.name, st: 'pick' }); continue; }
        const r = await addRows(f.name, rd.type, pk.report, pk.parsed);
        if (!r || r.ok === false) S.ibRes.push({ name: f.name, st: 'fail', report: pk.report, msg: pick3(r) || L('ibEmpty') }); else { added++; S.ibRes.push({ name: f.name, st: 'added', report: pk.report }); } }
      catch (e) { S.ibRes.push({ name: f.name, st: 'fail', msg: String((e && e.message) || e) }); } }
    S.ibMany = null; S.ibBusy = false; S.ibPend = S.ibQueue.shift() || null;
    if (added) { toast(`${L('ibDone')} · ${fmtNum(added)} / ${fmtNum(files.length)}. ${L('ibSoon')}`); setTimeout(load, 80000); setTimeout(load, 150000); }
    await loadInbox(); }
  const loadInbox = async () => { try { [S.inbox, S.drive] = await Promise.all([rpc('ruh_ba_inbox'), rpc('ruh_ba_drive_state').catch(() => ({}))]); } catch { S.inbox = S.inbox || []; } draw(); };
  const pick3 = (r) => (r && ([r.msg, r.msg_hi, r.msg_bn][LGI()] || r.msg)) || '';
  async function pushLook() { if (!pushCan()) return;
    try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(), st = await rpc('ruh_push_state');
      S.push = { key: st && st.key, on: !!(sub && st && (st.phones || []).includes(sub.endpoint)), ep: sub && sub.endpoint }; if (S.tab === 'plan' && S.sub === 'x' && !root.querySelector('[data-setin]:focus')) draw(); } catch (e) { /* stays off */ } }
  async function pushOn(btn) {
    try { const st = await rpc('ruh_push_state'); if (!st || !st.key) return toast(L('pAlNo'), true);
      if ((await Notification.requestPermission()) !== 'granted') return toast(L('pAlDenied'), true);
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(st.key) }));
      const j = sub.toJSON(), r = await save('ruh_push_on', { p: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: LS.get('ruh.lang') || 'en', ua: navigator.userAgent } }, btn);
      if (r && r.ok === false) return toast(pick3(r), true);
      S.push = { key: st.key, on: true, ep: j.endpoint }; toast(L('saved')); draw();
    } catch (e) { toast(L('pAlDenied'), true); } }
  async function pushOff(btn) {
    try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      if (sub) { await save('ruh_push_off', { p_endpoint: sub.endpoint }, btn); await sub.unsubscribe().catch(() => {}); }
      S.push = { ...(S.push || {}), on: false }; toast(L('saved')); draw(); } catch (e) { toast(String(e.message || e), true); } }
  async function setGrade(key, grade, btn) {
    const g = D().grades || {}, x = ((S.side === 'Customer' ? g.cust : g.vend) || []).find((y) => y.key === key);
    if (!x) return;
    try {
      const r = await save('ruh_ba_grade_set', { p_side: S.side, p_key: key, p_grade: grade || x.g }, btn);
      if (r && r.ok === false) return toast(r.msg, true);
      S.d.decided = { ...(S.d.decided || {}), [S.side + '|' + key]: { g: grade || x.g, by: me && me.username, at: new Date().toISOString() } };
      toast(L('saved')); draw(); load();
    } catch (e) { toast(e.message || String(e), true); }
  }
  const load = async () => {
    try { S.d = await rpc('ruh_ba_home'); LS.put('ruh.ba', S.d); gridReset(); teamReset(); seasonReset(); } catch (e) { /* keep saved data */ }
    if (!document.activeElement || (document.activeElement.id !== 'bq' && !(document.activeElement.dataset && document.activeElement.dataset.setin))) draw();
  };
  // deep links: restore the exact screen + inner sub-tab from the URL (cold load + Back/forward) — Ankit 22 Dec "every tab its own link"
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): /owner/<group>/<screen>/<part>, …/card/<party key> for one customer's card, …/flt/<filter> for a list filter
  const onRoute = (e) => { if (!e.detail || e.detail.app !== 'ba') return; const it = e.detail.item || []; if (!it[0]) return;
    const fi = it.indexOf('flt'), card = it[1] === 'card' && it[2] ? it[2] : '';
    S.tab = it[0]; S.sub = card || it[1] === 'flt' ? '' : (it[1] || ''); S.q = ''; S.st = fi > 0 && /^[a-z0-9_-]{1,20}$/i.test(it[fi + 1] || '') ? it[fi + 1] : 'all';
    if (card) { if (!S.card || S.card.key !== card) openCard(card); else draw(); } else { S.card = null; draw(); } };
  try { if (window.__ruhBaRoute) removeEventListener('ruh:route', window.__ruhBaRoute); window.__ruhBaRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#bah')) return clearInterval(timer); if (!document.body.dataset.saving && !root.querySelector('details.rmenu[open], details[open] [data-hform], [data-setin]:focus')) load(); }, 60000);   // never while a form is open
}
