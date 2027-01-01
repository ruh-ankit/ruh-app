// Staff account (Ankit 12 Dec 2026, trial with Manoj): a person writes his hours, things bought for the company, advances, personal
// advances, the car's meter every night and every fuel fill. The Super Admin approves and settles; the app does the sums.
// 13 Dec 2026: receipt photos (never compulsory) on fuel, on every bought item and on parking; Parking — I have parked / I have left,
// several visits a day; the owner feeds each place's rate (an hour, a day, or both) and the server works out the money (ruh_sa_park / ruh_sa_place / ruh_sa_receipt).
// Server: ruh_sa_home / ruh_sa_add / ruh_sa_decide / ruh_sa_rule / ruh_sa_cut / ruh_sa_settle / ruh_sa_ask / ruh_sa_req (edit + delete of a purchase, by approval). Each person sees only his own account.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { setTitle } from '../../shared/title.js';
import { lang } from '../../shared/words.js';
import { toast, sure, printPaper } from '../../shared/ui.js';
import { fmtMoney, fmtNum, fmtDay, fmtName } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';
import { topBar } from '../../shared/clean.js';
import { pickPhoto, lightbox } from '../../shared/photo.js';
import { putFile, dataUrlBlob, signedUrl } from '../../shared/storage.js';
import { openReportViewer } from '../../shared/reports_panel.js';

const W = {
  en: { askSet: 'Ask for settlement', askUpto: 'Settle up to which date?', askToday: 'Today', askYday: 'Yesterday', askSat: 'Last Saturday', askSend: 'Send for settlement', askWait: '%n entries still wait for approval. They are not counted.', askOn: 'Settlement asked up to %d · waiting', askBack: 'Take the request back', askSent: 'Sent', toGet: 'To get', toGive: 'To give back', cFull: 'Full tank?', needFull: 'Pick full tank: yes or no.', cPart: 'not full', cJump: '%n km more than the last reading. Is it right?', cTime: 'Time', cSub: 'Write the meter reading every night.', cLast: 'Last reading · %d', cThat: 'Driven that day', cMil: 'Mileage', cNext: 'after next fill', cTodayR: 'Meter reading', cType: 'Type the reading', cList: 'Readings', cPlus: '+%n km', cSince: '+%n km since %d', cFirst: 'first fill', cEditT: 'Change the reading', cSavedR: 'Saved reading', cRight: 'Correct reading', cMore: 'Must be more than %n (%d).', cLess: 'Must be less than %n (%d).', cSend: 'Send for approval', cKeep: 'The old reading is kept until it is approved.', cWait: 'Change sent · waiting', cToday: 'Today you drove %n km', cDrove: 'You drove %n km', cFromTo: 'From %a to %b', cDay: 'Today', cWeek: 'This week', cMilT: 'Mileage since the last fill', cKml: '%n km a litre', cMilSub: '%k km on %l L · fuel cost %c a km', cMilNo: 'Mileage shows after the next full tank.', cFuel: 'Add fuel', bNoItem: 'Item not written', bNoItemH: 'Tap Edit to write what was bought.', bDayN: '%n items', pkSub: 'Tap when you park and when you leave.', pkNot: 'The car is not parked', pkYes: 'The car is parked', pkSince: 'Since %t · %d so far', pkForgot2: 'I forgot to tap — add a visit', pkCancel2: 'Tapped by mistake — remove', pkVisits: 'This period · %n visits', pkAppr: '%v approved', pkDayOnce: 'day rate, paid once for the day', pkInDay: 'in day rate', today: 'Today', yday: 'Yesterday', heroShort: 'Taken more than earned', heroNext: 'It is carried to the next period.', earned: 'Earned', spent: 'Spent for company', addEntry: 'Add an entry', more: 'More', nEnt: '%n entries', fillsN: '%n fuel fills', noCut: 'Nothing is cut this time', cutN: 'Cut this time: %v', addN: 'Added this time: %v', afterS: 'After this settlement', takeP: 'Take a personal advance', myRule: 'Pay rule', ruleSum: 'First %x hours %a · then %r an hour', noneYet: 'None yet', whoPaid: 'Who paid?', iPaid: 'I paid', ownPaid: 'Owner paid', whichOwn: 'Which owner?', needOwn: 'Pick who paid.', paidBy: '%w paid', owner: 'Owner', parking: 'Parking', rcAdd: 'Add receipt photo', rcOn: 'Receipt photo added', rcSee: 'See receipt', rcOpt: 'A receipt photo is not compulsory.', rcFail: 'The photo could not be added. You can save without it.', rcRm: 'Remove photo', pkIn: 'I have parked', pkOut: 'I have left', pkWhere: 'Where did you park?', pkForgot: 'Add a visit I forgot', pkNoPl: 'No parking place yet. Ask the owner to add them.', pkNoPlA: 'Add the parking places and their rates first.', pkPlaces: 'Parking places and rates', pkName: 'Name of the place', pkPH: 'Rate for an hour ₹', pkPD: 'Rate for a day ₹', pkRateHint: 'Fill one rate or both. The day rate is the daily limit.', pkAddPl: 'Add a place', pkPerH: '%v an hour', pkPerD: '%v a day', pkNone: 'No parking yet in this period.', pkSaved: 'Saved · %v', pkMin: '%h h %m min', pkAuto: 'The app works out the money from the rate.', pkPick: 'Pick the parking place.', pkSure: 'Remove this parking? Nothing is saved for it.', pkOff: 'Not in use', pkChange: 'Change', title: 'Staff account', wait: 'Loading…', back: 'Back', people: 'People', addP: 'Add a person', pickP: 'Pick a person…', add: 'Add', none: 'Nobody added yet.',
    bItem: 'Item bought', bItemPh: 'Bhujia', bQty: 'Quantity', bCat: 'Category', bWhom: 'For whom', bAmt: 'Amount', bSub: 'Write what you bought. It goes for approval.', bGo: 'Goes for approval',
    bGoEdit: 'The change goes for approval. Until then the old amount counts.', bSoFar: 'Bought so far', bWaitAmt: '%v waiting', bPeriod: 'This period · %n entries', bAdd: 'Add a purchase', bEdit: 'Edit', bDel: 'Delete',
    bWait: 'Waiting for approval', bOk: 'Approved', bNo: 'Rejected', bChg: 'Change sent', bChgNote: 'Counts as %v until approved.', bDelSent: 'Delete sent · stays until approved', bBack: 'Take back',
    bSureDel: 'Delete this entry?', bSent: 'Sent for approval', bNeedItem: 'Write the item bought.', bNeedUnit: 'Pick pieces, packet, kg or gram.', bNeedCat: 'Pick the category.', bNeedWhom: 'Pick for whom it was bought.', bNeedAmt: 'Type the amount.',
    bMore: 'Add another item', bItemN: 'Item %n', bBill: 'Items added', bTotal: 'Total', bRm: 'Remove', bSentN: '%n items sent for approval', bSavedN: '%n items saved', bSaveN: 'Save %n items', bSubN: 'Add every item of the bill, then save once.',
    bNone: 'Nothing bought yet in this period.', bEditT: 'Change the entry', bFor: 'for %w',
    hours: 'Work hours', purchase: 'Bought for company', advance: 'Advance taken', personal: 'Personal advance', odo: 'Meter reading', fuel: 'Fuel',
    period: 'This period', pay: 'Pay for hours', bought: 'Bought for company', bBill: 'Paid a supplier bill', adv: 'Advances taken', cut: 'Cut from old personal advance', bal: 'Balance to pay', loan: 'Old personal advance', left: 'left after this',
    cutAsk: 'How much to cut this time', saveW: 'Save', saved: 'Saved', num: 'Type only numbers.', date: 'Date', hrs: 'Hours', amt: 'Amount ₹', cat: 'What for', newCat: 'New…', note: 'Note', km: 'Meter reading (km)', litres: 'Litres', rate: 'Rate per litre', twoOf: 'Type any two of amount, litres, rate.',
    setRep: 'Settlement report',
    self: 'I paid from my pocket', entries: 'Entries not settled yet', noEnt: 'No entries yet.', pending: 'Waiting', approved: 'Approved', rejected: 'Rejected', ok: 'Approve', no: 'Reject', takeBack: 'Delete', delSure: 'Delete this entry?', rcCam: 'Camera', rcGal: 'Gallery', why: 'Why? (optional)', rep: 'Expenses report', repShow: 'Show', repCat: 'By category', repWhom: 'For whom', repPerson: 'By person', repNone: 'Not written', repOk: 'Approved', repWait: 'Waiting', repOwn: 'Owner paid', repN: '%n entries', repFrom: 'From', repTo: 'To', repFlag: '%n entries have no category or no name', netPay: 'To pay now', netRecover: 'To recover now', clockForgot: 'Work from %d is still running — tap End work', milDrop: 'Mileage dropped — was %a, now %b km a litre. Check.', advOver: 'More than earned so far — extra adds to the advance (%v left).', amtBig: 'Bigger than usual for %i (was about %v).',
    car: 'Car', kmDay: 'km that day', mil: 'km per litre', rule: 'Pay rule', settle: 'Settle now', noRule: 'Pay rule not set yet — hours are counted but pay shows 0.',
    rX: 'First hours (X)', rAmt: 'Pay for the first X hours ₹', rExtra: 'Every hour after X ₹', rBasis: 'X is counted', perDay: 'each day', perPeriod: 'whole period', rFull: 'Fewer than X hours', rFullY: 'still the full amount', rFullN: 'in proportion', rFullR: 'at the hourly rate',
    rDays: 'Settle every (days)', rLoan: 'Old personal advance at start ₹', rHours: 'Paid by hours', rCar: 'Drives the car', yes: 'Yes', noW: 'No', active: 'Account on', sOnly: 'Approve at settlement only', sOnlyNote: 'Entries are approved at settlement, not every day.',
    upto: 'Settle up to', calc: 'Work it out', close: 'Approve and close this period', sureClose: 'Close this period? The entries cannot be changed after this.', waitN: '%n entries still wait for approval. They stay for next time.',
    past: 'Past settlements', slip: 'Slip', carried: 'Taken more than earned — carried to next period', hoursN: '%n hours', toYou: 'to pay', pendN: '%n waiting', fromTo: '%a to %b', share: 'Settlement',
    addL: 'Added to personal advance', addAsk: 'Add to personal advance', carryF: 'Carry forward', moveP: 'Move to personal advance', shortN: 'Taken more than earned: %v', ask: 'My request for this settlement',
    ruleSee: 'Pay rule', notSet: 'Not set yet', firstX: 'First %x hours', afterX: 'Every hour after', lessX: 'Fewer than %x hours', everyN: 'Settled every', daysN: '%n days', ruleBy: 'Only the owner can change this.', tFrom: 'Start time', tTo: 'End time', tPick: 'Pick the start time and the end time.', tNight: 'ends next day', hStart: 'Start work', hEnd: 'End work', hNot: 'Not working now', hOnLb: 'Working', hSince: 'Started %d · %t', hCancel: 'Tapped by mistake — remove', hForgot: 'Add hours I forgot', hSaved: 'Saved · %n hours', hStartSub: 'Tap when you start and when you finish.', hWorking: 'Working · since %t', hCancelQ: 'Remove the start? Nothing is saved for it.' },
  hi: { askSet: 'हिसाब माँगें', askUpto: 'किस तारीख तक का हिसाब?', askToday: 'आज', askYday: 'कल', askSat: 'पिछला शनिवार', askSend: 'हिसाब के लिए भेजें', askWait: '%n एंट्री की मंज़ूरी बाकी है। वे गिनी नहीं गईं।', askOn: '%d तक का हिसाब माँगा है · मंज़ूरी बाकी', askBack: 'माँग वापस लें', askSent: 'भेज दिया', toGet: 'मिलना है', toGive: 'लौटाना है', cFull: 'टंकी फुल?', needFull: 'चुनें: टंकी फुल, हाँ या नहीं।', cPart: 'फुल नहीं', cJump: 'पिछली रीडिंग से %n किमी ज़्यादा। क्या यह सही है?', cTime: 'समय', cSub: 'हर रात मीटर की रीडिंग लिखें।', cLast: 'पिछली रीडिंग · %d', cThat: 'उस दिन चली', cMil: 'माइलेज', cNext: 'अगली बार तेल के बाद', cTodayR: 'मीटर रीडिंग', cType: 'रीडिंग लिखें', cList: 'रीडिंग', cPlus: '+%n किमी', cSince: '%d से +%n किमी', cFirst: 'पहली बार तेल', cEditT: 'रीडिंग बदलें', cSavedR: 'सेव की हुई रीडिंग', cRight: 'सही रीडिंग', cMore: '%n (%d) से ज़्यादा होनी चाहिए।', cLess: '%n (%d) से कम होनी चाहिए।', cSend: 'मंज़ूरी के लिए भेजें', cKeep: 'मंज़ूरी तक पुरानी रीडिंग ही रहेगी।', cWait: 'बदलाव भेजा · इंतज़ार में', cToday: 'आज आपने %n किमी चलाई', cDrove: 'आपने %n किमी चलाई', cFromTo: '%a से %b तक', cDay: 'आज', cWeek: 'इस हफ़्ते', cMilT: 'पिछली बार तेल के बाद माइलेज', cKml: '%n किमी प्रति लीटर', cMilSub: '%l लीटर में %k किमी · तेल का खर्च %c प्रति किमी', cMilNo: 'माइलेज अगली बार टंकी फुल करने के बाद दिखेगा।', cFuel: 'तेल जोड़ें', bNoItem: 'चीज़ नहीं लिखी', bNoItemH: 'क्या खरीदा, लिखने के लिए बदलें दबाएँ।', bDayN: '%n चीज़ें', pkSub: 'पार्क करते समय और निकलते समय दबाएँ।', pkNot: 'गाड़ी पार्क नहीं है', pkYes: 'गाड़ी पार्क है', pkSince: '%t से · अब तक %d', pkForgot2: 'दबाना भूल गया — पार्किंग जोड़ें', pkCancel2: 'गलती से दब गया — हटाएँ', pkVisits: 'यह अवधि · %n बार', pkAppr: '%v मंज़ूर', pkDayOnce: 'दिन का रेट, दिन में एक बार', pkInDay: 'दिन के रेट में', today: 'आज', yday: 'कल', heroShort: 'कमाई से ज़्यादा लिया', heroNext: 'यह अगली अवधि में जुड़ेगा।', earned: 'कमाया', spent: 'कंपनी के लिए खर्च', addEntry: 'एंट्री जोड़ें', more: 'और', nEnt: '%n एंट्री', fillsN: '%n बार तेल', noCut: 'इस बार कुछ नहीं कटेगा', cutN: 'इस बार कटेगा: %v', addN: 'इस बार जुड़ेगा: %v', afterS: 'इस हिसाब के बाद', takeP: 'निजी एडवांस लें', myRule: 'पैसे का नियम', ruleSum: 'पहले %x घंटे %a · फिर %r प्रति घंटा', noneYet: 'अभी कोई नहीं', whoPaid: 'पैसे किसने दिए?', iPaid: 'मैंने दिए', ownPaid: 'मालिक ने दिए', whichOwn: 'किस मालिक ने?', needOwn: 'चुनें पैसे किसने दिए।', paidBy: '%w ने दिए', owner: 'मालिक', parking: 'पार्किंग', rcAdd: 'रसीद की फोटो जोड़ें', rcOn: 'रसीद की फोटो जुड़ गई', rcSee: 'रसीद देखें', rcOpt: 'रसीद की फोटो ज़रूरी नहीं है।', rcFail: 'फोटो नहीं जुड़ सकी। इसके बिना भी सेव कर सकते हैं।', rcRm: 'फोटो हटाएँ', pkIn: 'मैंने गाड़ी पार्क की', pkOut: 'मैं निकल गया', pkWhere: 'कहाँ पार्क किया?', pkForgot: 'भूली हुई पार्किंग जोड़ें', pkNoPl: 'अभी कोई पार्किंग की जगह नहीं। मालिक से जुड़वाएँ।', pkNoPlA: 'पहले पार्किंग की जगहें और उनके रेट जोड़ें।', pkPlaces: 'पार्किंग की जगहें और रेट', pkName: 'जगह का नाम', pkPH: 'एक घंटे का रेट ₹', pkPD: 'एक दिन का रेट ₹', pkRateHint: 'एक रेट या दोनों भरें। दिन का रेट एक दिन की सीमा है।', pkAddPl: 'जगह जोड़ें', pkPerH: '%v प्रति घंटा', pkPerD: '%v प्रति दिन', pkNone: 'इस अवधि में अभी कोई पार्किंग नहीं।', pkSaved: 'सेव हो गया · %v', pkMin: '%h घं %m मि', pkAuto: 'पैसा ऐप रेट से खुद निकालता है।', pkPick: 'पार्किंग की जगह चुनें।', pkSure: 'यह पार्किंग हटाएँ? इसका कुछ सेव नहीं होगा।', pkOff: 'बंद', pkChange: 'बदलें', title: 'स्टाफ खाता', wait: 'लोड हो रहा है…', back: 'वापस', people: 'लोग', addP: 'व्यक्ति जोड़ें', pickP: 'व्यक्ति चुनें…', add: 'जोड़ें', none: 'अभी कोई नहीं जोड़ा।',
    bItem: 'क्या खरीदा', bItemPh: 'भुजिया', bQty: 'मात्रा', bCat: 'श्रेणी', bWhom: 'किसके लिए', bAmt: 'रकम', bSub: 'जो खरीदा वह लिखें। यह मंज़ूरी के लिए जाएगा।', bGo: 'मंज़ूरी के लिए जाएगा',
    bGoEdit: 'बदलाव मंज़ूरी के लिए जाएगा। तब तक पुरानी रकम गिनी जाएगी।', bSoFar: 'अब तक खरीदा', bWaitAmt: '%v इंतज़ार में', bPeriod: 'यह अवधि · %n एंट्री', bAdd: 'खरीद जोड़ें', bEdit: 'बदलें', bDel: 'हटाएं',
    bWait: 'मंज़ूरी का इंतज़ार', bOk: 'मंज़ूर', bNo: 'नामंज़ूर', bChg: 'बदलाव भेजा', bChgNote: 'मंज़ूरी तक %v गिना जाएगा।', bDelSent: 'हटाने का अनुरोध भेजा · मंज़ूरी तक रहेगा', bBack: 'वापस लें',
    bSureDel: 'यह एंट्री हटाएं?', bSent: 'मंज़ूरी के लिए भेजा', bNeedItem: 'खरीदी हुई चीज़ लिखें।', bNeedUnit: 'पीस, पैकेट, किलो या ग्राम चुनें।', bNeedCat: 'श्रेणी चुनें।', bNeedWhom: 'किसके लिए खरीदा, चुनें।', bNeedAmt: 'रकम लिखें।',
    bMore: 'एक और चीज़ जोड़ें', bItemN: 'चीज़ %n', bBill: 'जोड़ी गई चीज़ें', bTotal: 'कुल', bRm: 'हटाएं', bSentN: '%n चीज़ें मंज़ूरी के लिए भेजीं', bSavedN: '%n चीज़ें सेव हुईं', bSaveN: '%n चीज़ें सेव करें', bSubN: 'बिल की हर चीज़ जोड़ें, फिर एक बार सेव करें।',
    bNone: 'इस अवधि में अभी कुछ नहीं खरीदा।', bEditT: 'एंट्री बदलें', bFor: '%w के लिए',
    hours: 'काम के घंटे', purchase: 'कंपनी के लिए खरीदा', advance: 'एडवांस लिया', personal: 'निजी एडवांस', odo: 'मीटर रीडिंग', fuel: 'तेल',
    period: 'इस बार', pay: 'घंटों का पैसा', bought: 'कंपनी के लिए खरीदा', bBill: 'सप्लायर का बिल चुकाया', adv: 'लिए गए एडवांस', cut: 'पुराने निजी एडवांस से कटौती', bal: 'देना बाकी', loan: 'पुराना निजी एडवांस', left: 'इसके बाद बचेगा',
    cutAsk: 'इस बार कितना काटें', saveW: 'सेव करें', saved: 'सेव हो गया', num: 'सिर्फ़ नंबर लिखें।', date: 'तारीख', hrs: 'घंटे', amt: 'रकम ₹', cat: 'किस काम का', newCat: 'नया…', note: 'नोट', km: 'मीटर रीडिंग (किमी)', litres: 'लीटर', rate: 'रेट प्रति लीटर', twoOf: 'रकम, लीटर, रेट में से कोई दो लिखें।',
    setRep: 'हिसाब की रिपोर्ट',
    self: 'मैंने अपनी जेब से दिया', entries: 'जो एंट्री अभी हिसाब में नहीं आईं', noEnt: 'अभी कोई एंट्री नहीं।', pending: 'बाकी', approved: 'मंज़ूर', rejected: 'नामंज़ूर', ok: 'मंज़ूर करें', no: 'नामंज़ूर', takeBack: 'हटाएँ', delSure: 'यह एंट्री हटाएँ?', rcCam: 'कैमरा', rcGal: 'गैलरी', why: 'क्यों? (ज़रूरी नहीं)', rep: 'खर्च की रिपोर्ट', repShow: 'दिखाएँ', repCat: 'श्रेणी के अनुसार', repWhom: 'किसके लिए', repPerson: 'व्यक्ति के अनुसार', repNone: 'नहीं लिखा', repOk: 'मंज़ूर', repWait: 'बाकी', repOwn: 'मालिक ने दिए', repN: '%n एंट्री', repFrom: 'से', repTo: 'तक', repFlag: '%n एंट्री में श्रेणी या नाम नहीं', netPay: 'अभी देना है', netRecover: 'अभी वसूलना है', clockForgot: '%d की ड्यूटी अब भी चल रही है — End work दबाएँ', milDrop: 'माइलेज गिरी — पहले %a, अब %b किमी/लीटर। देखें।', advOver: 'कमाई से ज़्यादा — बाकी एडवांस में जुड़ेगा (%v बचा).', amtBig: '%i के लिए सामान्य से ज़्यादा (पहले करीब %v).',
    car: 'गाड़ी', kmDay: 'उस दिन किमी', mil: 'किमी प्रति लीटर', rule: 'पैसे का नियम', settle: 'अभी हिसाब करें', noRule: 'पैसे का नियम अभी सेट नहीं — घंटे गिने जा रहे हैं पर पैसा 0 दिखेगा।',
    rX: 'पहले घंटे (X)', rAmt: 'पहले X घंटों का पैसा ₹', rExtra: 'X के बाद हर घंटा ₹', rBasis: 'X गिना जाएगा', perDay: 'हर दिन', perPeriod: 'पूरी अवधि', rFull: 'X से कम घंटे', rFullY: 'फिर भी पूरा पैसा', rFullN: 'अनुपात में', rFullR: 'हर घंटे के रेट से',
    rDays: 'हिसाब हर (दिन)', rLoan: 'शुरू में पुराना निजी एडवांस ₹', rHours: 'घंटों से पैसा', rCar: 'गाड़ी चलाता है', yes: 'हाँ', noW: 'नहीं', active: 'खाता चालू', sOnly: 'हिसाब के समय ही मंज़ूरी', sOnlyNote: 'एंट्री रोज़ नहीं, हिसाब के समय मंज़ूर होती हैं।',
    upto: 'कब तक का हिसाब', calc: 'हिसाब निकालें', close: 'मंज़ूर करें और यह अवधि बंद करें', sureClose: 'यह अवधि बंद करें? इसके बाद एंट्री नहीं बदलेंगी।', waitN: '%n एंट्री अभी मंज़ूरी के लिए बाकी हैं, अगली बार के लिए रहेंगी।',
    past: 'पुराने हिसाब', slip: 'पर्ची', carried: 'कमाई से ज़्यादा लिया — अगली अवधि में जोड़ा गया', hoursN: '%n घंटे', toYou: 'देना है', pendN: '%n बाकी', fromTo: '%a से %b', share: 'हिसाब',
    addL: 'निजी एडवांस में जोड़ा', addAsk: 'निजी एडवांस में जोड़ें', carryF: 'आगे ले जाएँ', moveP: 'निजी एडवांस में डालें', shortN: 'कमाई से ज़्यादा लिया: %v', ask: 'इस हिसाब के लिए मेरी माँग',
    ruleSee: 'पैसे का नियम', notSet: 'अभी सेट नहीं', firstX: 'पहले %x घंटे', afterX: 'उसके बाद हर घंटा', lessX: '%x से कम घंटे', everyN: 'हिसाब हर', daysN: '%n दिन', ruleBy: 'इसे सिर्फ़ मालिक बदल सकते हैं।', tFrom: 'शुरू का समय', tTo: 'खत्म का समय', tPick: 'शुरू और खत्म का समय चुनें।', tNight: 'अगले दिन खत्म', hStart: 'काम शुरू करें', hEnd: 'काम खत्म', hNot: 'अभी काम नहीं चल रहा', hOnLb: 'काम चल रहा है', hSince: '%d · %t को शुरू', hCancel: 'गलती से दब गया — हटाएँ', hForgot: 'छूटे घंटे जोड़ें', hSaved: 'सेव · %n घंटे', hStartSub: 'जब शुरू करें और जब खत्म करें तब दबाएँ।', hWorking: 'काम चल रहा है · %t से', hCancelQ: 'शुरुआत हटाएँ? इसका कुछ सेव नहीं होगा।' },
  bn: { askSet: 'হিসাব চান', askUpto: 'কোন তারিখ পর্যন্ত হিসাব?', askToday: 'আজ', askYday: 'গতকাল', askSat: 'গত শনিবার', askSend: 'হিসাবের জন্য পাঠান', askWait: '%n এন্ট্রির অনুমোদন বাকি। সেগুলি ধরা হয়নি।', askOn: '%d পর্যন্ত হিসাব চাওয়া হয়েছে · অনুমোদন বাকি', askBack: 'অনুরোধ ফিরিয়ে নিন', askSent: 'পাঠানো হয়েছে', toGet: 'পাবেন', toGive: 'ফেরত দিতে হবে', cFull: 'ট্যাঙ্ক ফুল?', needFull: 'বেছে নিন: ট্যাঙ্ক ফুল, হ্যাঁ বা না।', cPart: 'ফুল নয়', cJump: 'শেষ রিডিংয়ের চেয়ে %n কিমি বেশি। ঠিক আছে?', cTime: 'সময়', cSub: 'প্রতি রাতে মিটারের রিডিং লিখুন।', cLast: 'শেষ রিডিং · %d', cThat: 'সেদিন চলেছে', cMil: 'মাইলেজ', cNext: 'পরের বার তেলের পরে', cTodayR: 'মিটার রিডিং', cType: 'রিডিং লিখুন', cList: 'রিডিং', cPlus: '+%n কিমি', cSince: '%d থেকে +%n কিমি', cFirst: 'প্রথম বার তেল', cEditT: 'রিডিং বদলান', cSavedR: 'সেভ করা রিডিং', cRight: 'সঠিক রিডিং', cMore: '%n (%d)-এর বেশি হতে হবে।', cLess: '%n (%d)-এর কম হতে হবে।', cSend: 'অনুমোদনের জন্য পাঠান', cKeep: 'অনুমোদন পর্যন্ত পুরনো রিডিংই থাকবে।', cWait: 'পরিবর্তন পাঠানো হয়েছে · অপেক্ষায়', cToday: 'আজ আপনি %n কিমি চালিয়েছেন', cDrove: 'আপনি %n কিমি চালিয়েছেন', cFromTo: '%a থেকে %b', cDay: 'আজ', cWeek: 'এই সপ্তাহে', cMilT: 'শেষ বার তেলের পর থেকে মাইলেজ', cKml: 'প্রতি লিটারে %n কিমি', cMilSub: '%l লিটারে %k কিমি · তেলের খরচ প্রতি কিমি %c', cMilNo: 'পরের বার ট্যাঙ্ক ফুল করার পরে মাইলেজ দেখাবে।', cFuel: 'তেল যোগ করুন', bNoItem: 'জিনিস লেখা নেই', bNoItemH: 'কী কেনা হল লিখতে বদলান টিপুন।', bDayN: '%nটি জিনিস', pkSub: 'পার্ক করার সময় ও বেরোনোর সময় টিপুন।', pkNot: 'গাড়ি পার্ক করা নেই', pkYes: 'গাড়ি পার্ক করা আছে', pkSince: '%t থেকে · এখন পর্যন্ত %d', pkForgot2: 'টিপতে ভুলে গেছি — পার্কিং যোগ করুন', pkCancel2: 'ভুল করে টিপেছি — সরান', pkVisits: 'এই সময়কাল · %n বার', pkAppr: '%v মঞ্জুর', pkDayOnce: 'দিনের রেট, দিনে একবার', pkInDay: 'দিনের রেটে', today: 'আজ', yday: 'গতকাল', heroShort: 'আয়ের চেয়ে বেশি নেওয়া', heroNext: 'এটি পরের সময়ে যোগ হবে।', earned: 'আয়', spent: 'কোম্পানির জন্য খরচ', addEntry: 'এন্ট্রি যোগ করুন', more: 'আরও', nEnt: '%nটি এন্ট্রি', fillsN: '%n বার তেল', noCut: 'এবার কিছু কাটা হবে না', cutN: 'এবার কাটা হবে: %v', addN: 'এবার যোগ হবে: %v', afterS: 'এই হিসাবের পরে', takeP: 'ব্যক্তিগত অগ্রিম নিন', myRule: 'টাকার নিয়ম', ruleSum: 'প্রথম %x ঘণ্টা %a · তারপর ঘণ্টায় %r', noneYet: 'এখনও নেই', whoPaid: 'টাকা কে দিলেন?', iPaid: 'আমি দিয়েছি', ownPaid: 'মালিক দিয়েছেন', whichOwn: 'কোন মালিক?', needOwn: 'টাকা কে দিলেন বেছে নিন।', paidBy: '%w দিয়েছেন', owner: 'মালিক', parking: 'পার্কিং', rcAdd: 'রসিদের ছবি যোগ করুন', rcOn: 'রসিদের ছবি যোগ হয়েছে', rcSee: 'রসিদ দেখুন', rcOpt: 'রসিদের ছবি বাধ্যতামূলক নয়।', rcFail: 'ছবি যোগ করা যায়নি। ছবি ছাড়াই সেভ করা যাবে।', rcRm: 'ছবি সরান', pkIn: 'আমি গাড়ি পার্ক করেছি', pkOut: 'আমি বেরিয়েছি', pkWhere: 'কোথায় পার্ক করলেন?', pkForgot: 'ভুলে যাওয়া পার্কিং যোগ করুন', pkNoPl: 'এখনও পার্কিংয়ের জায়গা নেই। মালিককে যোগ করতে বলুন।', pkNoPlA: 'আগে পার্কিংয়ের জায়গা ও রেট যোগ করুন।', pkPlaces: 'পার্কিংয়ের জায়গা ও রেট', pkName: 'জায়গার নাম', pkPH: 'এক ঘণ্টার রেট ₹', pkPD: 'এক দিনের রেট ₹', pkRateHint: 'একটি রেট বা দুটোই লিখুন। দিনের রেটই এক দিনের সীমা।', pkAddPl: 'জায়গা যোগ করুন', pkPerH: 'ঘণ্টায় %v', pkPerD: 'দিনে %v', pkNone: 'এই সময়কালে এখনও কোনো পার্কিং নেই।', pkSaved: 'সেভ হয়েছে · %v', pkMin: '%h ঘ %m মি', pkAuto: 'টাকা অ্যাপ রেট থেকে নিজেই বের করে।', pkPick: 'পার্কিংয়ের জায়গা বেছে নিন।', pkSure: 'এই পার্কিং সরাবেন? এর কিছু সেভ হবে না।', pkOff: 'বন্ধ', pkChange: 'বদলান', title: 'স্টাফ খাতা', wait: 'লোড হচ্ছে…', back: 'ফিরে যান', people: 'লোকজন', addP: 'ব্যক্তি যোগ করুন', pickP: 'ব্যক্তি বেছে নিন…', add: 'যোগ করুন', none: 'এখনও কাউকে যোগ করা হয়নি।',
    bItem: 'কী কেনা হল', bItemPh: 'ভুজিয়া', bQty: 'পরিমাণ', bCat: 'শ্রেণি', bWhom: 'কার জন্য', bAmt: 'টাকা', bSub: 'যা কিনেছেন লিখুন। এটি অনুমোদনের জন্য যাবে।', bGo: 'অনুমোদনের জন্য যাবে',
    bGoEdit: 'পরিবর্তন অনুমোদনের জন্য যাবে। ততক্ষণ পুরনো টাকাই ধরা হবে।', bSoFar: 'এ পর্যন্ত কেনা', bWaitAmt: '%v অপেক্ষায়', bPeriod: 'এই সময়কাল · %n এন্ট্রি', bAdd: 'কেনা যোগ করুন', bEdit: 'বদলান', bDel: 'মুছুন',
    bWait: 'অনুমোদনের অপেক্ষায়', bOk: 'অনুমোদিত', bNo: 'বাতিল', bChg: 'পরিবর্তন পাঠানো হয়েছে', bChgNote: 'অনুমোদন পর্যন্ত %v ধরা হবে।', bDelSent: 'মোছার অনুরোধ পাঠানো হয়েছে · অনুমোদন পর্যন্ত থাকবে', bBack: 'ফিরিয়ে নিন',
    bSureDel: 'এই এন্ট্রি মুছবেন?', bSent: 'অনুমোদনের জন্য পাঠানো হয়েছে', bNeedItem: 'কেনা জিনিসটি লিখুন।', bNeedUnit: 'পিস, প্যাকেট, কেজি বা গ্রাম বেছে নিন।', bNeedCat: 'শ্রেণি বেছে নিন।', bNeedWhom: 'কার জন্য কেনা, বেছে নিন।', bNeedAmt: 'টাকার অঙ্ক লিখুন।',
    bMore: 'আরও একটি জিনিস যোগ করুন', bItemN: 'জিনিস %n', bBill: 'যোগ করা জিনিস', bTotal: 'মোট', bRm: 'সরান', bSentN: '%nটি জিনিস অনুমোদনের জন্য পাঠানো হয়েছে', bSavedN: '%nটি জিনিস সেভ হয়েছে', bSaveN: '%nটি জিনিস সেভ করুন', bSubN: 'বিলের প্রতিটি জিনিস যোগ করুন, তারপর একবার সেভ করুন।',
    bNone: 'এই সময়কালে এখনও কিছু কেনা হয়নি।', bEditT: 'এন্ট্রি বদলান', bFor: '%w-এর জন্য',
    hours: 'কাজের ঘণ্টা', purchase: 'কোম্পানির জন্য কেনা', advance: 'অগ্রিম নেওয়া', personal: 'ব্যক্তিগত অগ্রিম', odo: 'মিটার রিডিং', fuel: 'তেল',
    period: 'এই বার', pay: 'ঘণ্টার টাকা', bought: 'কোম্পানির জন্য কেনা', bBill: 'সাপ্লায়ারের বিল মেটানো হল', adv: 'নেওয়া অগ্রিম', cut: 'পুরনো ব্যক্তিগত অগ্রিম থেকে কাটা', bal: 'দিতে বাকি', loan: 'পুরনো ব্যক্তিগত অগ্রিম', left: 'এর পরে থাকবে',
    cutAsk: 'এবার কত কাটা হবে', saveW: 'সেভ করুন', saved: 'সেভ হয়েছে', num: 'শুধু সংখ্যা লিখুন।', date: 'তারিখ', hrs: 'ঘণ্টা', amt: 'টাকা ₹', cat: 'কীসের জন্য', newCat: 'নতুন…', note: 'নোট', km: 'মিটার রিডিং (কিমি)', litres: 'লিটার', rate: 'প্রতি লিটার রেট', twoOf: 'টাকা, লিটার, রেটের যেকোনো দুটি লিখুন।',
    setRep: 'হিসাবের রিপোর্ট',
    self: 'আমি নিজের পকেট থেকে দিয়েছি', entries: 'যে এন্ট্রি এখনও হিসাবে ধরা হয়নি', noEnt: 'এখনও কোনো এন্ট্রি নেই।', pending: 'বাকি', approved: 'মঞ্জুর', rejected: 'নামঞ্জুর', ok: 'মঞ্জুর করুন', no: 'নামঞ্জুর', takeBack: 'মুছুন', delSure: 'এই এন্ট্রি মুছবেন?', rcCam: 'ক্যামেরা', rcGal: 'গ্যালারি', why: 'কেন? (ঐচ্ছিক)', rep: 'খরচের রিপোর্ট', repShow: 'দেখান', repCat: 'শ্রেণি অনুযায়ী', repWhom: 'কার জন্য', repPerson: 'ব্যক্তি অনুযায়ী', repNone: 'লেখা নেই', repOk: 'মঞ্জুর', repWait: 'বাকি', repOwn: 'মালিক দিয়েছেন', repN: '%nটি এন্ট্রি', repFrom: 'থেকে', repTo: 'পর্যন্ত', repFlag: '%nটি এন্ট্রিতে শ্রেণি বা নাম নেই', netPay: 'এখন দিতে হবে', netRecover: 'এখন আদায় করতে হবে', clockForgot: '%d-এর ডিউটি এখনও চলছে — End work চাপুন', milDrop: 'মাইলেজ কমেছে — আগে %a, এখন %b কিমি/লিটার। দেখুন।', advOver: 'আয়ের চেয়ে বেশি — বাকি অগ্রিমে যোগ হবে (%v বাকি).', amtBig: '%i-এর জন্য স্বাভাবিকের চেয়ে বেশি (আগে প্রায় %v).',
    car: 'গাড়ি', kmDay: 'সেদিন কিমি', mil: 'প্রতি লিটারে কিমি', rule: 'টাকার নিয়ম', settle: 'এখন হিসাব করুন', noRule: 'টাকার নিয়ম এখনও সেট নয় — ঘণ্টা গোনা হচ্ছে কিন্তু টাকা ০ দেখাবে।',
    rX: 'প্রথম ঘণ্টা (X)', rAmt: 'প্রথম X ঘণ্টার টাকা ₹', rExtra: 'X-এর পরে প্রতি ঘণ্টা ₹', rBasis: 'X গোনা হবে', perDay: 'প্রতিদিন', perPeriod: 'পুরো সময়', rFull: 'X-এর কম ঘণ্টা', rFullY: 'তবুও পুরো টাকা', rFullN: 'অনুপাতে', rFullR: 'প্রতি ঘণ্টার রেটে',
    rDays: 'হিসাব প্রতি (দিন)', rLoan: 'শুরুতে পুরনো ব্যক্তিগত অগ্রিম ₹', rHours: 'ঘণ্টা ধরে টাকা', rCar: 'গাড়ি চালায়', yes: 'হ্যাঁ', noW: 'না', active: 'খাতা চালু', sOnly: 'শুধু হিসাবের সময় মঞ্জুর', sOnlyNote: 'এন্ট্রি রোজ নয়, হিসাবের সময় মঞ্জুর হয়।',
    upto: 'কত তারিখ পর্যন্ত', calc: 'হিসাব বের করুন', close: 'মঞ্জুর করে এই সময় বন্ধ করুন', sureClose: 'এই সময় বন্ধ করবেন? এর পরে এন্ট্রি বদলানো যাবে না।', waitN: '%nটি এন্ট্রি এখনও মঞ্জুরির অপেক্ষায়, পরের বারের জন্য থাকবে।',
    past: 'আগের হিসাব', slip: 'স্লিপ', carried: 'আয়ের চেয়ে বেশি নেওয়া — পরের সময়ে যোগ হয়েছে', hoursN: '%n ঘণ্টা', toYou: 'দিতে হবে', pendN: '%nটি বাকি', fromTo: '%a থেকে %b', share: 'হিসাব',
    addL: 'ব্যক্তিগত অগ্রিমে যোগ', addAsk: 'ব্যক্তিগত অগ্রিমে যোগ করুন', carryF: 'পরের বারে নিন', moveP: 'ব্যক্তিগত অগ্রিমে সরান', shortN: 'আয়ের চেয়ে বেশি নেওয়া: %v', ask: 'এই হিসাবের জন্য আমার অনুরোধ',
    ruleSee: 'টাকার নিয়ম', notSet: 'এখনও সেট নয়', firstX: 'প্রথম %x ঘণ্টা', afterX: 'তার পরে প্রতি ঘণ্টা', lessX: '%x ঘণ্টার কম', everyN: 'হিসাব প্রতি', daysN: '%n দিন', ruleBy: 'এটি শুধু মালিক বদলাতে পারেন।', tFrom: 'শুরুর সময়', tTo: 'শেষের সময়', tPick: 'শুরু ও শেষের সময় বেছে নিন।', tNight: 'পরের দিন শেষ', hStart: 'কাজ শুরু করুন', hEnd: 'কাজ শেষ', hNot: 'এখন কাজ চলছে না', hOnLb: 'কাজ চলছে', hSince: '%d · %t শুরু', hCancel: 'ভুল করে টিপেছি — সরান', hForgot: 'বাদ পড়া ঘণ্টা যোগ করুন', hSaved: 'সেভ · %n ঘণ্টা', hStartSub: 'শুরু করার সময় ও শেষ করার সময় টিপুন।', hWorking: 'কাজ চলছে · %t থেকে', hCancelQ: 'শুরুটা সরাবেন? এর কিছু সেভ হবে না।' },
};
// the owner's fixed lists come from the server in English; shown in the person's language (names of people stay as they are)
const TR = { hi: { Pieces: 'पीस', Packet: 'पैकेट', Kg: 'किलो', Gram: 'ग्राम', Medicine: 'दवा', Food: 'खाना', Fuel: 'ईंधन', Travel: 'यात्रा', Parking: 'पार्किंग', Home: 'घर', 'Shree Balaji': 'श्री बालाजी' },
  bn: { Pieces: 'পিস', Packet: 'প্যাকেট', Kg: 'কেজি', Gram: 'গ্রাম', Medicine: 'ওষুধ', Food: 'খাবার', Fuel: 'জ্বালানি', Travel: 'যাতায়াত', Parking: 'পার্কিং', Home: 'বাড়ি', 'Shree Balaji': 'শ্রী বালাজি' } };
const sv = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = { hours: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), purchase: sv('<path d="M6 7h12l-1 12H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>'), advance: sv('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'),
  odo: sv('<path d="M5 16a7 7 0 1 1 14 0"/><path d="M12 16l3-5"/>'), car: sv('<path d="M5 16a7 7 0 1 1 14 0"/><path d="M12 16l3-5"/>'), fuel: sv('<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15"/><path d="M4 20h11M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3"/><path d="M8 8h3"/>'),
  parking: sv('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>') };
const T = (v) => ((TR[lang()] || {})[v]) || v || '';
const L = (k) => (W[lang()] || W.en)[k] || W.en[k] || k;
const M = (v) => (v == null || v === '' ? '–' : fmtMoney(Math.round(Number(v) || 0)));
const N = (v) => (v == null ? '–' : fmtNum(Math.round(Number(v) * 100) / 100));
const msgOf = (r) => ({ en: r.msg, hi: r.msg_hi, bn: r.msg_bn }[lang()] || r.msg || '');
const CSS = `<style id="sa-css">.sa{max-width:640px;margin:0 auto;padding:12px 12px 90px}
.sa-card{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;margin-bottom:10px}.sa-card h3{margin:0 0 8px;font-size:15px}
.sa-ln{display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:15px}.sa-ln b{white-space:nowrap}.sa-ln.t{border-top:1px solid var(--sand);margin-top:4px;padding-top:9px;font-size:17px;font-weight:700}
.sa-mu{color:var(--mute);font-size:12.5px}.sa-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px}
.sa-big{min-height:64px;border-radius:16px;border:1px solid var(--edge);background:var(--card);font-size:15px;font-weight:700;padding:8px;color:var(--ink)}
.sa-in{height:48px;border-radius:12px;border:1px solid var(--edge);padding:0 12px;font-size:17px;width:100%;background:var(--card);min-width:0;margin-top:4px}
.sa-f{display:block;font-size:13px;color:var(--ink-2);margin-bottom:10px}.sa-btn{width:100%;min-height:50px;border-radius:14px;font-weight:700;font-size:16px;margin-top:6px}
.sa-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.sa-row>*{flex:1;min-width:0;min-height:44px;border-radius:12px;font-weight:700;font-size:14px}
.sa-gh{border:1px solid var(--edge);background:var(--card);color:var(--ink)}.sa-chip{display:inline-block;font-size:11.5px;border-radius:99px;padding:2px 9px;margin-left:6px;background:var(--tint);color:var(--gold-ink);white-space:nowrap}
.sa-chip.g{background:var(--green-soft);color:var(--green)}.sa-chip.r{background:var(--red-soft);color:var(--red)}.sa-ent{border-top:1px solid var(--gold-soft);padding:9px 0}.sa-ent:first-of-type{border-top:0}
.sa-seg{display:flex;gap:6px;margin-top:4px}.sa-seg button{flex:1;min-height:44px;border-radius:12px;border:1px solid var(--edge);background:var(--card);font-size:14px}.sa-seg button.on{background:var(--ink);color:var(--on-brand);border-color:var(--ink)}
.sb{max-width:520px;margin:0 auto;padding:14px 16px 96px}
.sb-h{font-weight:700;font-size:26px;letter-spacing:-.01em;line-height:1.12;color:var(--maroon);margin:0}.sb-sub{font-size:13.5px;color:var(--mute);margin:4px 0 0}
.sb-card{background:var(--card);border:1px solid var(--sand);border-radius:22px;padding:18px;margin-top:16px}.sb-lb{font-size:12.5px;font-weight:600;color:var(--mute);margin:18px 0 8px}.sb-lb:first-child{margin-top:0}
.sb-in{border:1px solid var(--sand);border-radius:14px;height:50px;padding:0 16px;font-size:17px;background:var(--card);width:100%;min-width:0;color:var(--ink)}
.sb-hint{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.sb-hint button{font-size:12.5px;color:var(--mute);border:1px solid var(--sand);border-radius:999px;padding:0 11px;min-height:30px;height:30px;background:var(--card);font-weight:400}
.sb-seg{display:flex;background:var(--gold-tint);border-radius:14px;padding:4px;gap:2px;flex:1;min-width:0}.sb-seg button{flex:1;min-width:0;min-height:42px;height:42px;padding:0 2px;border-radius:11px;font-size:14px;color:var(--ink-2);background:transparent;border:0;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb-seg button.on{background:var(--card);color:var(--maroon);font-weight:600;box-shadow:0 1px 3px rgba(60,30,20,.12)}.sb-q{display:flex;gap:10px;flex-wrap:wrap}.sb-q .sb-seg{flex:1 1 230px}.sb-q .sb-in{width:88px;flex:none;text-align:center;font-weight:600;padding:0 6px}
.sb-pills{display:flex;flex-wrap:wrap;gap:8px}.sb-pills button{font-size:14px;padding:0 15px;min-height:42px;height:42px;border-radius:999px;border:1px solid var(--sand);color:var(--ink-2);background:var(--card);font-weight:400}
.sb-pills button.on{background:var(--maroon);border-color:var(--maroon);color:var(--on-brand);font-weight:500}.sb-amt{display:flex;align-items:baseline;gap:8px;border-bottom:1.5px solid var(--maroon);padding:2px 2px 6px}
.sb-amt i{font-style:normal;font-size:22px;color:var(--gold)}.sb-amt input{border:0;outline:0;background:transparent;font-size:36px;font-weight:700;width:100%;min-width:0;height:48px;padding:0;color:var(--ink);text-align:left;box-shadow:none;border-radius:0}
.sb-save{margin-top:20px;width:100%;min-height:56px;border-radius:999px;font-size:16.5px}.sb-note{font-size:12.5px;color:var(--mute);text-align:center;margin:10px 0 0}
.sb-tot{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-top:16px;padding:16px 18px;border-radius:22px;background:var(--maroon);color:var(--on-brand)}.sb-tot small{font-size:12.5px;opacity:.8;display:block;margin-bottom:4px}
.sb-tot b{font-size:28px;font-weight:700;line-height:1}.sb-tot span{font-size:12.5px;opacity:.85;text-align:right}
.sb-it{padding:16px 0;border-top:1px solid var(--sand)}.sb-it:first-child{border-top:0;padding-top:2px}.sb-it:last-child{padding-bottom:2px}.sb-r{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.sb-nm{font-size:16.5px;font-weight:600;min-width:0;overflow-wrap:anywhere}.sb-nm em{font-style:normal;font-weight:400;color:var(--mute);font-size:14px}.sb-rs{font-size:19px;font-weight:700;white-space:nowrap}
.sb-mt{font-size:13px;color:var(--mute);margin:3px 0 0}.sb-st{display:flex;align-items:center;gap:7px;font-size:12.5px;margin-top:9px;color:var(--ink-2)}.sb-dot{width:7px;height:7px;border-radius:50%;background:var(--gold);flex:none}.sb-dot.g{background:var(--live)}.sb-dot.r{background:var(--red)}
.sb-ac{display:flex;gap:6px;margin-top:6px}.sb-ac button{min-height:40px;height:40px;padding:0 12px 0 0;font-size:13.5px;color:var(--maroon);font-weight:500;background:transparent;border:0}.sb-ac button.bad{color:var(--red)}
.sb-chg{margin-top:10px;background:var(--ivory);border-radius:12px;padding:10px 12px;font-size:13.5px;color:var(--ink-2)}.sb-chg s{color:var(--mute)}.sb-chg b{color:var(--maroon)}
.sb-bt{display:flex;gap:10px;margin-top:12px}.sb-bt button{flex:1;min-height:46px;border-radius:999px;font-size:14.5px;font-weight:600}.sb-bt .no{border:1px solid var(--sand);background:var(--card);color:var(--ink-2)}
.sb-bl{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--sand)}.sb-bl:first-of-type{border-top:0}.sb-bl>div{flex:1;min-width:0}.sb-bl b{font-size:15.5px;overflow-wrap:anywhere}.sb-bl span{font-weight:700;white-space:nowrap}
.sb-bl button{width:36px;height:36px;min-height:36px;padding:0;border-radius:50%;border:1px solid var(--sand);background:var(--card);color:var(--red);font-size:16px;flex:none}.sb-bt2{display:flex;justify-content:space-between;border-top:1px solid var(--sand);margin-top:4px;padding-top:11px;font-weight:700;font-size:16px}
.sah-hero{background:var(--maroon);color:var(--on-brand);border-radius:24px;padding:20px;margin-top:16px}.sah-hero small{font-size:12.5px;opacity:.78;display:block}.sah-hero>b{display:block;font-size:36px;font-weight:700;line-height:1.15;margin:2px 0 4px}.sah-hero p{font-size:13px;opacity:.86;margin:0}
.sah-sum{display:flex;margin-top:16px;border-top:1px solid rgba(255,255,255,.18);padding-top:14px}.sah-sum div{flex:1;min-width:0}.sah-sum div+div{border-left:1px solid rgba(255,255,255,.18);padding-left:12px}.sah-sum span{display:block;font-size:11.5px;opacity:.72}.sah-sum i{font-style:normal;font-size:16px;font-weight:600}
.sah-hl{margin-top:8px !important}.sah-chip{display:inline-block;margin-top:14px;background:rgba(184,147,90,.3);color:var(--edge-soft);font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px}
.sah-lb{font-size:12.5px;font-weight:600;color:var(--mute);margin:22px 4px 10px}.sah-g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.sah-t{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px 6px 12px;min-height:86px;text-align:center;font-size:12.5px;font-weight:600;color:var(--ink);line-height:1.25}.sah-t svg{display:block;margin:0 auto 8px;width:26px;height:26px;stroke:var(--maroon);fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.sah-card{background:var(--card);border:1px solid var(--sand);border-radius:22px;overflow:hidden}.sah-row{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;padding:14px 16px;background:var(--card);border:0;border-radius:0;text-align:left;color:var(--ink);font-weight:400}
.sah-row+.sah-row,.sah-open+.sah-row{border-top:1px solid var(--gold-soft)}.sah-ic{width:38px;height:38px;border-radius:12px;background:var(--gold-tint);display:grid;place-items:center;flex:none}.sah-ic svg{width:20px;height:20px;stroke:var(--maroon);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.sah-n{flex:1;min-width:0}.sah-n b{display:block;font-size:15.5px;font-weight:600}.sah-n small{font-size:12.5px;color:var(--mute);display:block}.sah-v{font-size:16.5px;font-weight:700;white-space:nowrap}.sah-ch{color:var(--faint);font-size:18px;width:14px;text-align:center}
.sah-open{background:var(--ivory);border-top:1px solid var(--gold-soft);padding:6px 16px 12px}.sah-e{padding:11px 0}.sah-e+.sah-e{border-top:1px dashed var(--sand)}.sah-er{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.sah-er b{font-size:14.5px;font-weight:600;overflow-wrap:anywhere}.sah-er b+b{font-weight:700;white-space:nowrap}
.sah-es{font-size:12.5px;color:var(--mute);margin:3px 0 0;line-height:1.45}.sah-es .sb-dot{display:inline-block;margin-right:6px;vertical-align:middle}.sah-ea{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.sah-ea button{flex:0 1 auto;min-width:120px;min-height:44px;border-radius:999px;font-size:13.5px;font-weight:600;padding:0 14px}
.sap-now{background:var(--card);border:1px solid var(--sand);border-radius:24px;padding:18px;margin-top:16px}.sap-st{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mute);font-weight:600;margin:0}.sap-st i{width:9px;height:9px;border-radius:50%;background:var(--faint);flex:none}.sap-st.on{color:var(--green)}.sap-st.on i{background:var(--live)}
.sap-big{font-size:20px;font-weight:700;margin:8px 0 0;overflow-wrap:anywhere}.sap-ds{font-size:12.5px;color:var(--mute);margin:2px 0 0}
.sap-pls{display:grid;gap:8px;margin-top:14px}.sap-pls button{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;height:auto;padding:10px 14px;border-radius:16px;border:1px solid var(--sand);background:var(--card);text-align:left;color:var(--ink);font-weight:400}
.sap-pls button i{width:20px;height:20px;border-radius:50%;border:2px solid var(--faint);flex:none}.sap-pls button.on{border:1.5px solid var(--maroon);background:var(--ivory)}.sap-pls button.on i{border-color:var(--maroon);background:radial-gradient(var(--maroon) 45%,transparent 50%)}
.sap-pls b{display:block;font-size:15px;font-weight:600}.sap-pls small{font-size:12.5px;color:var(--mute)}
.sap-lnk{display:block;width:100%;min-height:44px;margin-top:8px;background:transparent;border:0;color:var(--maroon);font-weight:600;font-size:13.5px}
.sac-in{display:flex;align-items:center;gap:8px;border:1px solid var(--sand);border-radius:14px;padding:0 14px;background:var(--card)}.sac-in input{border:0;outline:0;box-shadow:none;background:transparent;height:54px;font-size:22px;font-weight:700;text-align:left;padding:0;min-width:0;width:100%;color:var(--ink)}.sac-in span{font-size:13px;color:var(--mute)}
.sac-dt{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.sac-dt label{display:block;min-width:0}.sac-dt .sb-lb{display:block;margin:0 0 8px}.sac-dt .sb-in{padding:0 10px;font-size:15.5px}
.sac-ok{background:var(--green-soft);color:var(--green);border-radius:14px;padding:11px 14px;font-size:14.5px;font-weight:600}.sac-ok small{display:block;font-weight:400;font-size:12.5px;margin-top:1px}.sac-old{display:flex;justify-content:space-between;gap:10px;background:var(--ivory);border-radius:14px;padding:12px 14px;font-size:14.5px}.sac-old s{color:var(--mute)}.sac-old b{color:var(--maroon)}
.sac-mil{background:var(--maroon);color:var(--on-brand);border-radius:22px;padding:18px;margin-top:16px}.sac-mil small{font-size:12.5px;opacity:.8;display:block}.sac-mil b{display:block;font-size:30px;font-weight:700;margin-top:2px;line-height:1.15}.sac-mil p{font-size:13px;opacity:.88;margin:6px 0 0}
.sac-r2{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:13px;color:var(--mute)}.sac-warn{background:var(--tint);color:var(--gold-ink);border-radius:12px;padding:9px 12px;font-size:12.5px;font-weight:500;margin-top:10px}
.sap-lb{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;font-weight:600;color:var(--mute);margin:24px 4px 10px}.sap-lb b{color:var(--ink);font-size:13.5px;text-align:right}
.sap-day{padding:16px}.sap-day+.sap-day{border-top:1px solid var(--gold-soft)}.sap-dh{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.sap-dh b{font-size:16px;font-weight:600;overflow-wrap:anywhere}.sap-dh span{font-size:18px;font-weight:700;white-space:nowrap}
.sap-vis{margin-top:12px;background:var(--ivory);border-radius:14px;padding:2px 12px}.sap-v{padding:8px 0}.sap-v+.sap-v{border-top:1px dashed var(--sand)}.sap-vr{display:flex;align-items:center;gap:10px}
.sap-t{flex:1;min-width:0;font-size:14px;display:flex;flex-wrap:wrap;align-items:baseline;column-gap:6px}.sap-t b{font-weight:600;white-space:nowrap}.sap-t small{color:var(--mute);font-size:12.5px;white-space:nowrap}.sap-a{font-weight:700;font-size:14px;white-space:nowrap}.sap-a.z{font-weight:500;color:var(--mute);font-size:12.5px}
.sap-ic{width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;border:1px solid var(--sand);background:var(--card);display:grid;place-items:center;flex:none}.sap-ic svg{width:18px;height:18px;stroke:var(--maroon);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.sap-ic.has{background:var(--gold-tint);border-color:var(--edge)}
.sap-vs{font-size:12.5px;color:var(--mute);margin:2px 0 0}.sap-vs .sb-dot{display:inline-block;margin-right:6px;vertical-align:middle}.sap-va{display:flex;gap:8px;margin-top:6px}.sap-va button{min-height:40px;height:40px;border-radius:999px;font-size:13px;font-weight:600;padding:0 14px}
.sap-ft{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap}.sap-chip{font-size:12px;font-weight:600;padding:5px 11px;border-radius:999px;background:var(--tint);color:var(--gold-ink)}.sap-chip.g{background:var(--green-soft);color:var(--green)}.sap-chip.r{background:var(--red-soft);color:var(--red)}
.sap-tb{min-height:40px;height:40px;padding:0 4px;background:transparent;border:0;color:var(--maroon);font-size:13px;font-weight:600}
.sbd-card{margin-top:0;padding:4px 18px}.sbd-card .sb-it{padding:16px 0}.sbd-no{color:var(--mute);font-weight:500}.sbd-h{font-size:12.5px;color:var(--mute);margin:2px 0 0}
.sbd-f{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px;background:var(--ivory);border-radius:14px;padding:11px 12px}.sbd-f small{display:block;font-size:11.5px;color:var(--mute)}.sbd-f b{display:block;font-size:14px;font-weight:600;margin-top:1px;overflow-wrap:anywhere}.sbd-f b.z{color:var(--faint)}
.sbd-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px}.sbd-ac{display:flex;align-items:center;gap:2px;flex-wrap:wrap}.sbd-ac button{min-height:40px;height:40px;padding:0 10px;font-size:13.5px;font-weight:600;color:var(--maroon);background:transparent;border:0}.sbd-ac button.bad{color:var(--red)}.sbd-ac .sb-rcb{border:1px solid var(--sand);background:var(--card);padding:0 13px;font-weight:500;margin-right:4px}
.sb-rc{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px}.sb-rc button,.sb-rcb{min-height:42px;height:42px;padding:0 14px;border-radius:999px;border:1px solid var(--sand);background:var(--card);color:var(--maroon);font-size:13.5px;font-weight:500}.sb-rc button.on{background:var(--gold-tint);border-color:var(--edge);font-weight:600}.sb-rc small{font-size:12.5px;color:var(--mute)}.sb-go{width:100%;min-height:60px;border-radius:999px;font-size:17px;margin-top:16px}.sb-plus{margin-top:16px;width:100%;min-height:54px;border-radius:999px;border:1.5px dashed var(--edge);color:var(--maroon);font-weight:600;font-size:15.5px;background:transparent}
.sa-warn{background:var(--tint);color:var(--gold-ink);border-radius:12px;padding:9px 12px;font-size:13.5px;margin-bottom:10px}.sa-neg{color:var(--red)}</style>`;

export function openStaffAcc(root, goHome, me) {
  setTitle('Staff account');
  const S = { d: null, user: null, v: 'home', kind: null, edit: null, bill: [], keep: null, bdate: null, typing: null, calc: null, ask: null, askUp: '', go: null, err: '', busy: false, rc: '', pl: null, pkPlace: '', op: {}, cdone: null, cedit: null };
  const admin = () => !!(S.d && S.d.admin);
  async function load() {
    S.busy = true;
    try { S.d = await rpc('ruh_sa_home', { p_user: S.user }); S.err = ''; } catch (e) { S.err = String((e && e.message) || e); }
    // a staff person's own open settlement request (shown on his home); the Super Admin coming from Approvals lands on the settle screen with the asked date
    if (S.d && S.d.ok !== false && !S.d.admin && S.d.u) { try { const a = await rpc('ruh_sa_ask_settle', { p: {} }); S.ask = a && a.ok ? a : null; } catch { S.ask = null; } }
    if (S.go && S.d && S.d.admin && S.d.u) { const up = S.go.upto; S.go = null; LS.put('ruh.sa.gosettle', null); try { const r = await rpc('ruh_sa_settle', { p: { user: S.d.u, upto: up, save: false } }); if (r && r.ok !== false) { S.calc = r.calc; S.v = 'settle'; } } catch { /* the person's home shows instead */ } }
    S.busy = false; draw();
  }
  const head = (title, backTo) => `<div class="sa-hd"><button data-sab="${backTo}" aria-label="${esc(L('back'))}">←</button><b>${esc(title)}</b></div>`;
  // receipt photo (never compulsory): shrunk on the phone, kept in the private bucket under the person's own folder
  async function takeReceipt(camera) {
    const src = await pickPhoto(!!camera); if (!src) return '';
    let u = src; try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', 0.7); } catch { /* keep the picture as it is */ }
    const r = await putFile('accounts-files', `${S.d.me || S.d.u}/staff-account/${String(S.d.today).slice(0, 7)}/r-${Date.now()}.jpg`, dataUrlBlob(u));
    if (!r.ok) { toast(L('rcFail'), true); return ''; } S.rcPrev = u; return r.path;
  }
  const rcThumb = (u) => (u ? `<img src="${esc(u)}" alt="" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:0.5px solid var(--sand,var(--edge));flex:none">` : '');
  const rcPick = () => S.rc
    ? `<div class="sb-rc on">${rcThumb(S.rcPrev)}<span style="flex:1">✓ ${esc(L('rcOn'))}</span><button type="button" data-rcrm>${esc(L('rcRm'))}</button></div>`
    : `<div class="sb-rc"><small style="flex-basis:100%;margin-bottom:2px">${esc(L('rcAdd'))}</small><button type="button" data-rccam>${esc(L('rcCam'))}</button><button type="button" data-rcgal>${esc(L('rcGal'))}</button><small>${esc(L('rcOpt'))}</small></div>`;
  const rcOf = (e) => (e.rc ? `<button class="sb-rcb" type="button" data-rc="${esc(e.rc)}">${esc(L('rcSee'))}</button>` : e.s !== 'rejected' ? `<button class="sb-rcb" type="button" data-rcadd="${e.id}">${esc(L('rcAdd'))}</button>` : '');
  const dur = (m) => L('pkMin').replace('%h', fmtNum(Math.floor(Number(m || 0) / 60))).replace('%m', fmtNum(Number(m || 0) % 60));
  const rateTxt = (p) => [p.ph != null ? L('pkPerH').replace('%v', M(p.ph)) : '', p.pd != null ? L('pkPerD').replace('%v', M(p.pd)) : ''].filter(Boolean).join(' · ');
  const calcCard = (c, d) => { const neg = Number(c.balance) < 0;
    return `<div class="sa-card"><h3>${esc(L('period'))}${c.from ? ` <span class="sa-mu">· ${esc(L('fromTo').replace('%a', fmtDay(c.from)).replace('%b', fmtDay(c.to)))}</span>` : ''}</h3>
      <div class="sa-ln"><span>${esc(L('pay'))} <span class="sa-mu">(${esc(L('hoursN').replace('%n', N(c.hours)))})</span></span><b>${M(c.pay)}</b></div>
      <div class="sa-ln"><span>+ ${esc(L('bought'))}</span><b>${M((Number(c.purchases) || 0) - (Number(c.parking) || 0))}</b></div>
      ${Number(c.parking) > 0 ? `<div class="sa-ln"><span>+ ${esc(L('parking'))}</span><b>${M(c.parking)}</b></div>` : ''}
      <div class="sa-ln"><span>− ${esc(L('adv'))}</span><b>${M(c.advances)}</b></div>
      ${Number(c.cut) > 0 || !(Number(c.add) > 0) ? `<div class="sa-ln"><span>− ${esc(L('cut'))}</span><b>${M(c.cut)}</b></div>` : ''}
      ${Number(c.add) > 0 ? `<div class="sa-ln"><span>+ ${esc(L('addL'))}</span><b>${M(c.add)}</b></div>` : ''}
      <div class="sa-ln t"><span>${esc(L('bal'))}</span><b class="${neg ? 'sa-neg' : ''}">${M(c.balance)}</b></div>
      ${neg ? `<p class="sa-mu sa-neg">${esc(L('carried'))}</p>` : ''}
      <div class="sa-ln"><span>${esc(L('loan'))}</span><b>${M(c.loan_before)}</b></div><div class="sa-ln"><span class="sa-mu">${esc(L('left'))}</span><b>${M(c.loan_after)}</b></div>
      ${c.pending ? `<p class="sa-mu">${esc(L('waitN').replace('%n', fmtNum(c.pending)))}</p>` : ''}</div>`; };
  function carRows(d) {
    const rows = (d.car || []).slice().sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id)); let prev = null, lastFuel = null; const out = [];
    for (const r of rows) { const day = prev != null ? r.km - prev : null; let mil = null;
      if (r.k === 'fuel') { if (lastFuel && r.l > 0 && r.km > lastFuel.km) mil = (r.km - lastFuel.km) / r.l; lastFuel = r; }
      out.push(`<div class="sa-ent"><div class="sa-ln" style="padding:0"><span><b>${esc(L(r.k))}</b> <span class="sa-mu">${esc(fmtDay(r.d))}</span></span><b>${N(r.km)} km</b></div>
        <div class="sa-mu">${day != null ? `+${N(day)} km` : ''}${r.k === 'fuel' ? ` · ${M(r.a)} · ${N(r.l)} L · ₹${N(r.r)}/L${mil != null ? ` · ${N(mil)} ${esc(L('mil'))}` : ''}${r.self === false ? ` · ${esc(L('paidBy').replace('%w', r.w ? T(r.w) : L('owner')))}` : ''}` : ''}</div></div>`); prev = r.km; }
    return out.reverse().slice(0, 20).join('');
  }
  // the pay rule, to read only (the person sees his own rule; only the Super Admin changes it, from the Pay rule button)
  const ruleCard = (r) => `<div data-sarulesee>${!r.hours_on ? '' : r.base_hours == null || r.base_amount == null ? `<p class="sa-mu">${esc(L('notSet'))}</p>`
      : `<div class="sa-ln"><span>${esc(L('firstX').replace('%x', N(r.base_hours)))} <span class="sa-mu">(${esc(L(r.basis === 'period' ? 'perPeriod' : 'perDay'))})</span></span><b>${M(r.base_amount)}</b></div>
        <div class="sa-ln"><span>${esc(L('afterX'))}</span><b>${M(r.extra_rate || 0)}</b></div>
        <div class="sa-ln"><span>${esc(L('lessX').replace('%x', N(r.base_hours)))}</span><b>${esc(L(r.short_by_extra ? 'rFullR' : r.full_base ? 'rFullY' : 'rFullN'))}</b></div>`}
      <div class="sa-ln"><span>${esc(L('everyN'))}</span><b>${esc(L('daysN').replace('%n', fmtNum(r.period_days || 0)))}</b></div>${admin() ? '' : `<p class="sa-mu">${esc(L('ruleBy'))}</p>`}</div>`;
  function repHtml() {
    const r = S.rep, inp = (lab, key, v) => `<label class="sa-f" style="flex:1">${esc(lab)}<input class="sa-in" type="date" data-rep="${key}" value="${esc(v || '')}"></label>`;
    const bar = `<div class="sa-card"><div style="display:flex;gap:10px">${inp(L('repFrom'), 'from', S.repF)}${inp(L('repTo'), 'to', S.repT)}</div><button class="btn-main sa-btn" data-reprun>${esc(L('repShow'))}</button></div>`;
    if (!r) return head(L('rep'), 'people') + bar + `<p class="sa-mu">${esc(L('wait'))}</p>`;
    if (r.ok === false) return head(L('rep'), 'people') + bar + `<p class="sa-neg">${esc(msgOf(r))}</p>`;
    const sec = (k, title) => { const rows = (r.rows || []).filter((x) => x.k === k); if (!rows.length) return '';
      return `<p class="sah-lb">${esc(title)}</p><div class="sah-card">${rows.map((x) => `<div class="sa-ln"><span>${esc(x.v || L('repNone'))}<small class="sa-mu"> · ${esc(L('repN').replace('%n', fmtNum(x.n)))}</small></span><b>${M((x.ok || 0) + (x.wait || 0))}</b></div>${x.wait ? `<p class="sa-mu" style="padding:0 0 8px">${esc(L('repOk'))} ${M(x.ok)} · ${esc(L('repWait'))} ${M(x.wait)}</p>` : ''}`).join('')}</div>`; };
    const flag = (r.no_cat || r.no_whom) ? `<div class="sac-warn">${esc(L('repFlag').replace('%n', fmtNum((r.no_cat || 0) + (r.no_whom || 0))))}</div>` : '';
    return head(L('rep'), 'people') + bar
      + `<div class="sa-card"><div class="sa-ln"><span><b>${esc(L('repN').replace('%n', fmtNum(r.n || 0)))}</b></span><b>${M((r.approved || 0) + (r.waiting || 0))}</b></div>`
      + `<p class="sa-mu">${esc(L('repFrom'))} ${esc(fmtDay(r.from))} · ${esc(L('repTo'))} ${esc(fmtDay(r.to))}</p>`
      + `<p class="sa-mu">${esc(L('repOk'))} ${M(r.approved)} · ${esc(L('repWait'))} ${M(r.waiting)}${r.owner_paid ? ` · ${esc(L('repOwn'))} ${M(r.owner_paid)}` : ''}</p></div>`
      + flag + sec('cat', L('repCat')) + sec('whom', L('repWhom')) + sec('person', L('repPerson'));
  }
  function homeHtml() {
    const d = S.d;
    if (d.people) return `<div class="sa-hd"><button data-sab="app" aria-label="${esc(L('back'))}">←</button><b>${esc(L('title'))}</b></div>
      ${(d.people || []).length ? d.people.map((p) => `<button class="sa-card" data-sap="${esc(p.u)}" style="display:block;width:100%;text-align:left"><div class="sa-ln" style="padding:0"><span><b>${esc(fmtName(p.n))}</b>${p.pending ? `<span class="sa-chip r">${esc(L('pendN').replace('%n', fmtNum(p.pending)))}</span>` : ''}</span><b>${M(p.calc.balance)}</b></div>
        <div class="sa-mu">${esc(L('bal'))} · ${esc(L('loan'))} ${M(p.calc.loan_before)}</div></button>`).join('') : `<p class="sa-mu">${esc(L('none'))}</p>`}
      ${admin() ? `<button class="sb-plus" data-sarep>${esc(L('rep'))}</button>` : ''}
      <div class="sa-card"><h3>${esc(L('addP'))}</h3><select class="sa-in" data-sanew><option value="">${esc(L('pickP'))}</option>${(d.logins || []).map((q) => `<option value="${esc(q.u)}">${esc(fmtName(q.n))}</option>`).join('')}</select>
        <button class="btn-main sa-btn" data-saaddp>${esc(L('add'))}</button></div>`;
    // the person's home (13 Dec 2026, Ankit: neat, easy to read): one balance card, the entry buttons, "This period" as lines that open
    // to show their own entries, and the rest folded under More
    const r = d.rule || {}, c = d.calc, all = d.open || [], of = (k) => all.filter((e) => e.k === k), pend = (l) => l.some((e) => e.s === 'pending' || e.req);
    const kinds = ['hours', 'purchase', 'advance'].filter((k) => k !== 'hours' || r.hours_on).concat(r.vehicle_on ? ['odo', 'fuel', 'parking'] : []);
    const isOpen = (k, l) => (S.op[k] != null ? S.op[k] : pend(l || [])), neg = Number(c.balance) < 0, park = Number(c.parking) || 0, nWait = all.filter((e) => e.s === 'pending').length;
    const eRow = (e) => { const dot = e.s === 'approved' ? 'g' : e.s === 'rejected' ? 'r' : '';
      const ttl = e.k === 'purchase' ? (e.item || T(e.c) || L('purchase')) : e.k === 'parking' ? (e.pl || L('parking')) : e.k === 'hours' ? (e.tf && e.tt ? `${e.tf} – ${e.tt}` : `${N(e.h)} ${L('hrs')}`) : e.k === 'fuel' ? `${L('fuel')} · ${N(e.l)} L` : (e.note || L(e.k));
      const sub = [fmtDay(e.d), e.k === 'purchase' && e.q != null ? `${N(e.q)} ${T(e.un)}` : '', e.k === 'purchase' && e.w ? L('bFor').replace('%w', T(e.w)) : '', e.k === 'parking' ? [e.tf && e.tt ? `${e.tf} – ${e.tt}` : '', e.mn ? dur(e.mn) : ''].filter(Boolean).join(' · ') : '',
        e.k === 'hours' && e.tf ? `${N(e.h)} ${L('hrs')}` : '', e.k === 'fuel' ? `${N(e.km)} km` : '', e.k === 'fuel' && e.self === false ? L('paidBy').replace('%w', e.w ? T(e.w) : L('owner')) : '', e.k !== 'advance' && e.k !== 'personal' && e.k !== 'purchase' ? e.note : '',
        e.req ? (e.req.k === 'delete' ? L('bDelSent') : L('bChg')) : '', e.s === 'rejected' ? e.why : ''].filter(Boolean).join(' · ');
      return `<div class="sah-e"><div class="sah-er"><b>${esc(ttl)}</b><b>${esc(e.k === 'hours' ? '' : M(e.a))}</b></div><p class="sah-es"><i class="sb-dot ${dot}"></i>${esc(L(e.s))} · ${esc(sub)}</p>
        ${e.s === 'pending' ? `<div class="sah-ea">${admin() ? `<button class="btn-main" data-saok="${e.id}">${esc(L('ok'))}</button><button class="sa-gh" data-sano="${e.id}">${esc(L('no'))}</button>` : `<button class="sa-gh" data-saback="${e.id}">${esc(L('takeBack'))}</button>`}</div>` : ''}
        ${['purchase', 'fuel', 'parking'].includes(e.k) && rcOf(e) ? `<div class="sb-rc" style="margin-top:8px">${rcOf(e)}</div>` : ''}</div>`; };
    const line = (k, title, sub, val, body, cls = '') => { const o = isOpen(k, k === 'car' ? of('fuel') : k === 'loan' ? of('personal') : k === 'rule' || k === 'past' ? [] : of(k));
      return `<button class="sah-row" data-hmt="${k}" aria-expanded="${o}">${IC[k] ? `<span class="sah-ic">${IC[k]}</span>` : ''}<span class="sah-n"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="sah-v ${cls}">${esc(val)}</span><span class="sah-ch">${o ? '⌄' : '›'}</span></button>${o ? `<div class="sah-open" data-hmo="${k}">${body}</div>` : ''}`; };
    const list = (k) => (of(k).length ? of(k).map(eRow).join('') : `<p class="sah-es">${esc(L('noEnt'))}</p>`), nEnt = (k) => L('nEnt').replace('%n', fmtNum(of(k).length));
    const fuelSelf = of('fuel').filter((e) => e.s === 'approved' && e.self !== false).reduce((a, e) => a + (Number(e.a) || 0), 0), car = (d.car || []), lastKm = car.length ? Math.max(...car.map((x) => Number(x.km) || 0)) : null, fills = car.filter((x) => x.k === 'fuel').length;
    const loanSub = Number(c.add) > 0 ? L('addN').replace('%v', M(c.add)) : Number(c.cut) > 0 ? L('cutN').replace('%v', M(c.cut)) : L('noCut');
    const loanBody = `<div class="sah-er"><span class="sah-es" style="margin:0">${esc(L('afterS'))}</span><b>${M(c.loan_after)}</b></div>${of('personal').map(eRow).join('')}
      ${Number(c.short) > 0 ? `<p class="sah-es sa-neg">${esc(L('shortN').replace('%v', M(c.short)))}</p>` : ''}
      ${Number(c.loan_before) > 0 ? `<label class="sa-f" style="margin-top:10px">${esc(L('cutAsk'))} ₹<input class="sa-in" inputmode="numeric" autocomplete="off" data-sacut value="${c.proposed_cut != null ? esc(String(c.proposed_cut)) : ''}"></label>` : ''}
      <label class="sa-f" style="margin-top:10px">${esc(L('addAsk'))} ₹<input class="sa-in" inputmode="numeric" autocomplete="off" data-saaddp2 value="${c.proposed_add != null ? esc(String(c.proposed_add)) : ''}"></label>
      <div class="sah-ea"><button class="sa-gh" data-sacutsave>${esc(L('saveW'))}</button><button class="sa-gh" data-saadd="personal">+ ${esc(L('takeP'))}</button></div>`;
    const ruleSub = !r.hours_on || r.base_hours == null || r.base_amount == null ? L('notSet') : L('ruleSum').replace('%x', N(r.base_hours)).replace('%a', M(r.base_amount)).replace('%r', M(r.extra_rate || 0));
    const past = d.past || [], pastBody = past.map((s) => `<div class="sah-e"><div class="sah-er"><b>${esc(L('fromTo').replace('%a', s.d_from ? fmtDay(s.d_from) : '–').replace('%b', fmtDay(s.d_to)))}</b><b>${M(s.balance)}</b></div>
        <p class="sah-es">${esc(L('pay'))} ${M(s.pay)} · ${esc(L('bought'))} ${M(s.purchases)} · ${esc(L('adv'))} ${M(s.advances)} · ${Number(s.loan_add) > 0 ? `${esc(L('addL'))} ${M(s.loan_add)}` : `${esc(L('cut'))} ${M(s.loan_cut)}`} · ${esc(L('loan'))} ${M(s.loan_after)}</p>
        <div class="sah-ea"><button class="sa-gh" data-saslip="${s.id}">${esc(L('slip'))}</button></div></div>`).join('');
    return `<div class="sb">${sbTop(admin() ? 'people' : 'app')}<h1 class="sb-h">${esc(L('title'))}</h1><p class="sb-sub">${esc(fmtName(d.n))}${c.from ? ' · ' + esc(L('fromTo').replace('%a', fmtDay(c.from)).replace('%b', fmtDay(c.to))) : ''}</p>
      ${r.hours_on && !c.rule_set ? `<div class="sa-warn" style="margin-top:12px">${esc(L('noRule'))}</div>` : ''}
      <div class="sah-hero" data-hmhero><small>${esc(neg ? L('heroShort') : L('bal'))}</small><b>${M(neg ? -Number(c.balance) : c.balance)}</b>${neg ? `<p>${esc(L('heroNext'))}</p>` : ''}
        <div class="sah-sum"><div><span>${esc(L('earned'))}</span><i>${M(c.pay)}</i></div><div><span>${esc(L('spent'))}</span><i>${M(c.purchases)}</i></div><div><span>${esc(L('advance'))}</span><i>${M(c.advances)}</i></div></div>
        ${Number(c.cut) > 0 ? `<p class="sah-hl">− ${esc(L('cut'))} ${M(c.cut)}</p>` : ''}${Number(c.add) > 0 ? `<p class="sah-hl">+ ${esc(L('addL'))} ${M(c.add)}</p>` : ''}
        ${nWait ? `<span class="sah-chip">${esc(L('pendN').replace('%n', fmtNum(nWait)))}</span>` : ''}</div>
      ${d.clock && d.clock.d && d.clock.d < d.today ? `<div class="sa-warn" style="margin-top:12px">${esc(L('clockForgot').replace('%d', fmtDay(d.clock.d)))}</div>` : ''}
      ${admin() ? `<div class="sah-ea" style="margin-top:12px"><button class="btn-main" data-sasettle>${esc(L('settle'))}</button><button class="sa-gh" data-sarule>${esc(L('rule'))}</button></div>` : ''}
      ${admin() && r.settle_only ? `<p class="sah-es" style="margin-top:8px">${esc(L('sOnlyNote'))}</p>` : ''}
      ${!admin() ? `<button class="btn-main sa-btn" style="margin-top:12px" data-saask>${esc(L('askSet'))}</button>${S.ask && S.ask.ask ? `<p class="sah-es" data-askon style="margin-top:8px">${esc(L('askOn').replace('%d', fmtDay(S.ask.ask.upto)))}</p>` : ''}` : ''}
      <button class="sb-plus" style="margin-top:12px" data-sasetrep>📄 ${esc(L('setRep'))}</button>
      <p class="sah-lb">${esc(L('addEntry'))}</p><div class="sah-g">${kinds.map((k) => `<button class="sah-t" data-saadd="${k}">${IC[k] || ''}${esc(L(k))}</button>`).join('')}</div>
      <p class="sah-lb">${esc(L('period'))}</p><div class="sah-card">
        ${r.hours_on ? line('hours', L('hours'), d.clock ? L('hWorking').replace('%t', d.clock.tf) : L('hoursN').replace('%n', N(c.hours)), M(c.pay), list('hours')) : ''}
        ${line('purchase', L('purchase'), nEnt('purchase'), M((Number(c.purchases) || 0) - park - fuelSelf), list('purchase'))}
        ${r.vehicle_on ? line('parking', L('parking'), nEnt('parking'), M(park), list('parking')) : ''}
        ${line('advance', L('advance'), nEnt('advance'), Number(c.advances) > 0 ? '−' + M(c.advances) : M(0), list('advance'), Number(c.advances) > 0 ? 'sa-neg' : '')}
        ${r.vehicle_on ? line('car', L('car'), [lastKm != null ? `${N(lastKm)} km` : '', L('fillsN').replace('%n', fmtNum(fills))].filter(Boolean).join(' · '), fuelSelf > 0 ? M(fuelSelf) : '', (of('fuel').filter((e) => e.s === 'pending').map(eRow).join('')) + (carRows(d) || `<p class="sah-es">${esc(L('noEnt'))}</p>`)) : ''}</div>
      <p class="sah-lb">${esc(L('more'))}</p><div class="sah-card">
        ${line('loan', L('loan'), loanSub, M(c.loan_before), loanBody)}
        ${line('rule', L('myRule'), ruleSub, '', ruleCard(r))}
        ${line('past', L('past'), past.length ? fmtNum(past.length) : L('noneYet'), '', pastBody || `<p class="sah-es">${esc(L('noneYet'))}</p>`)}</div></div>`;
  }
  // ---- Bought for company (12 Dec 2026): its own two screens — the list (edit / delete) and the entry form ----
  const buys = () => ((S.d && S.d.open) || []).filter((e) => e.k === 'purchase');
  const qtyTxt = (q, un) => (q != null && q !== '' ? `${N(q)} ${T(un).toLowerCase()}` : '');
  const sbTop = (backTo) => `<div class="sb-top"><button data-sab="${backTo}" aria-label="${esc(L('back'))}">←</button><img src="./ruh-logo.png" alt="Ruh"></div>`;
  function buyRow(e) {
    const q = qtyTxt(e.q, e.un), rq = e.req, nw = rq && rq.now, cls = e.s === 'approved' ? 'g' : e.s === 'rejected' ? 'r' : '';
    const diff = nw ? [[e.item, nw.item], [qtyTxt(e.q, e.un), qtyTxt(nw.qty, nw.unit)], [T(e.c), T(nw.category)], [T(e.w), T(nw.whom)], [M(e.a), M(nw.amount)]].filter(([a, b]) => String(a || '') !== String(b || '')).map(([a, b]) => `<s>${esc(a || '–')}</s> → <b>${esc(b || '–')}</b>`).join(' · ') : '';
    const fact = (lab, v) => `<div><small>${esc(lab)}</small><b class="${v ? '' : 'z'}">${esc(v || '–')}</b></div>`, canFix = !rq && e.s !== 'rejected';
    return `<div class="sb-it" data-sbrow="${e.id}"><div class="sb-r"><span class="sb-nm ${e.item ? '' : 'sbd-no'}">${esc(e.item || L('bNoItem'))}</span><span class="sb-rs">${M(e.a)}</span></div>
      ${!e.item && canFix ? `<p class="sbd-h">${esc(L('bNoItemH'))}</p>` : ''}
      <div class="sbd-f">${fact(L('bQty'), q)}${fact(L('bCat'), T(e.c))}${fact(L('bWhom'), T(e.w))}</div>
      <div class="sbd-ft"><span class="sap-chip ${cls}">${esc(e.s === 'approved' ? L('bOk') : e.s === 'rejected' ? L('bNo') + (e.why ? ' · ' + e.why : '') : L('bWait'))}</span>
        <span class="sbd-ac">${rcOf(e)}${canFix ? `<button data-sbedit="${e.id}">${esc(L('bEdit'))}</button><button class="bad" data-sbdel="${e.id}">${esc(L('bDel'))}</button>` : ''}</span></div>
      ${rq && rq.k === 'edit' ? `<div class="sb-chg">${esc(L('bChg'))} · ${diff}<br>${esc(L('bChgNote').replace('%v', M(e.a)))}</div>` : ''}
      ${rq && rq.k === 'delete' ? `<div class="sb-st"><i class="sb-dot r"></i>${esc(L('bDelSent'))}</div>` : ''}
      ${rq ? (admin() ? `<div class="sb-bt"><button class="no" data-sbrno="${rq.id}">${esc(L('no'))}</button><button class="btn-main" data-sbrok="${rq.id}">${esc(L('ok'))}</button></div>` : `<div class="sb-ac"><button data-sbrback="${rq.id}">${esc(L('bBack'))}</button></div>`)
      : e.s === 'pending' && admin() ? `<div class="sb-bt"><button class="no" data-sano="${e.id}">${esc(L('no'))}</button><button class="btn-main" data-saok="${e.id}">${esc(L('ok'))}</button></div>` : ''}</div>`;
  }
  // the list (13 Dec 2026, Ankit: full detail, neat): one block for each day with the day's total; each item shows what, how much, category, for whom
  function buyHtml() {
    const l = buys(), sum = (x, f) => x.filter(f).reduce((a, e) => a + (Number(e.a) || 0), 0), wait = sum(l, (e) => e.s === 'pending');
    const days = [...new Set(l.map((e) => e.d))].sort().reverse();
    return `<div class="sb">${sbTop('home')}<h1 class="sb-h">${esc(L('purchase'))}</h1><p class="sb-sub">${esc((admin() ? fmtName(S.d.n) + ' · ' : '') + L('bPeriod').replace('%n', fmtNum(l.length)))}</p>
      <div class="sb-tot"><div><small>${esc(L('bSoFar'))}</small><b>${M(sum(l, (e) => e.s === 'approved'))}</b></div>${wait ? `<span>${esc(L('bWaitAmt').replace('%v', M(wait)))}</span>` : ''}</div>
      <button class="btn-main sa-btn" style="margin:12px 0 4px" data-sbnew>+ ${esc(L('bAdd'))}</button>
      <button class="btn sa-btn" style="margin:4px 0;width:100%;min-height:48px" data-sbbill>${esc(L('bBill'))}</button>
      ${l.length ? days.map((dt) => { const g = l.filter((e) => e.d === dt);
        return `<div class="sap-lb" data-sbday="${esc(dt)}"><span>${esc(dayTxt(dt))}${g.length > 1 ? ' · ' + esc(L('bDayN').replace('%n', fmtNum(g.length))) : ''}</span><b>${M(sum(g, (e) => e.s !== 'rejected'))}</b></div><div class="sb-card sbd-card">${g.map(buyRow).join('')}</div>`; }).join('')
        : `<p class="sb-note" style="margin-top:22px">${esc(L('bNone'))}</p>`}</div>`;
  }
  function buyFormHtml() {
    const d = S.d, e = S.edit, li = d.lists || { unit: [], cat: [], whom: [] }, has = (v, x) => String(v || '').toLowerCase() === String(x).toLowerCase();
    const seg = (key, arr, cur) => `<div class="sb-seg" data-sbg="${key}">${arr.map((x) => `<button type="button" data-v="${esc(x)}" class="${has(cur, x) ? 'on' : ''}">${esc(T(x))}</button>`).join('')}</div>`;
    const ty = e ? null : S.typing; S.typing = null;
    const bill = e ? [] : S.bill, k = e ? { c: e.c, w: e.w } : ty ? { c: ty.c, w: ty.w } : S.keep || {}, f0 = e ? { item: e.item || '', qty: e.q != null ? String(e.q) : '', amount: e.a != null ? String(e.a) : '', unit: e.un } : ty || { item: '', qty: '', amount: '', unit: '' };
    const billHtml = bill.length ? `<div class="sb-card"><p class="sb-lb">${esc(L('bBill'))}</p>${bill.map((x, i) => `<div class="sb-bl"><div><b>${esc(x.item)}</b>${x.qty ? ` <span class="sb-mt" style="font-weight:400">· ${esc(qtyTxt(x.qty, x.unit))}</span>` : ''}<p class="sb-mt">${esc(T(x.category))} · ${esc(L('bFor').replace('%w', T(x.whom)))}</p></div><span>${x.receipt ? '📷 ' : ''}${M(x.amount)}</span><button type="button" data-sbrm="${i}" aria-label="${esc(L('bRm'))}">×</button></div>`).join('')}
      <div class="sb-bt2"><span>${esc(L('bTotal'))}</span><span>${M(bill.reduce((a, x) => a + Number(x.amount), 0))}</span></div></div>` : '';
    return `<div class="sb">${sbTop('buy')}<h1 class="sb-h">${esc(e ? L('bEditT') : L('purchase'))}</h1><p class="sb-sub">${esc(e ? L('bSub') : L('bSubN'))}</p>${billHtml}
      <div class="sb-card">${e ? '' : `<p class="sb-lb" data-sbn>${esc(L('bItemN').replace('%n', fmtNum(bill.length + 1)))}</p>`}<p class="sb-lb">${esc(L('bItem'))}</p><input class="sb-in" data-b="item" autocomplete="off" maxlength="60" placeholder="${esc(L('bItemPh'))}" value="${esc(f0.item)}">
        ${(d.items || []).length ? `<div class="sb-hint">${d.items.slice(0, 6).map((x) => `<button type="button" data-sbit="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
        <p class="sb-lb">${esc(L('bQty'))}</p><div class="sb-q"><input class="sb-in" data-b="qty" inputmode="decimal" autocomplete="off" value="${esc(f0.qty)}">${seg('unit', li.unit, f0.unit)}</div>
        <p class="sb-lb">${esc(L('bCat'))}</p><div class="sb-pills" data-sbg="cat">${li.cat.map((x) => `<button type="button" data-v="${esc(x)}" class="${has(k.c, x) ? 'on' : ''}">${esc(T(x))}</button>`).join('')}</div>
        <p class="sb-lb">${esc(L('bWhom'))}</p><div class="sb-pills" data-sbg="whom">${li.whom.map((x) => `<button type="button" data-v="${esc(x)}" class="${has(k.w, x) ? 'on' : ''}">${esc(T(x))}</button>`).join('')}</div>
        <p class="sb-lb">${esc(L('bAmt'))}</p><div class="sb-amt"><i>₹</i><input data-b="amount" inputmode="decimal" autocomplete="off" aria-label="${esc(L('bAmt'))}" value="${esc(f0.amount)}"></div><p class="sb-note sa-neg" data-sbbig hidden style="text-align:left;margin-top:6px"></p>
        ${e ? '' : `<p class="sb-lb">${esc(L('date'))}</p><input class="sb-in" type="date" data-b="date" value="${esc(S.bdate || d.today)}" max="${esc(d.today)}">${rcPick()}`}</div>
      ${e ? '' : `<button class="sb-plus" type="button" data-sbmore>+ ${esc(L('bMore'))}</button>`}
      <button class="btn-main sb-save" data-sbsave>${esc(bill.length ? L('bSaveN').replace('%n', fmtNum(bill.length)) : L('saveW'))}</button>${admin() ? '' : `<p class="sb-note">${esc(e && e.s === 'approved' ? L('bGoEdit') : L('bGo'))}</p>`}</div>`;
  }
  function addHtml() {
    const k = S.kind, d = S.d, f = (lab, attr, mode, val = '') => `<label class="sa-f">${esc(lab)}<input class="sa-in" ${attr} inputmode="${mode}" autocomplete="off" value="${esc(val)}"></label>`;
    return head(L(k), 'home') + `<div class="sa-card"><label class="sa-f">${esc(L('date'))}<input class="sa-in" type="date" data-f="date" value="${esc(d.today)}" max="${esc(d.today)}"></label>
      ${k === 'hours' ? `<label class="sa-f">${esc(L('tFrom'))}<input class="sa-in" type="time" data-f="from"></label><label class="sa-f">${esc(L('tTo'))}<input class="sa-in" type="time" data-f="to"></label><p class="sa-ln t" style="margin:0 0 10px"><span>${esc(L('hrs'))}</span><b data-sahrs>–</b></p>` : ''}${k === 'odo' || k === 'fuel' ? f(L('km'), 'data-f="km"', 'decimal') : ''}
      ${['purchase', 'advance', 'personal', 'fuel'].includes(k) ? f(L('amt'), 'data-f="amount"', 'decimal') : ''}${['advance', 'personal'].includes(k) ? `<p class="sa-mu sa-neg" data-saguard hidden style="margin-top:-6px"></p>` : ''}
      ${k === 'fuel' ? f(L('litres'), 'data-f="litres"', 'decimal') + f(L('rate'), 'data-f="rate"', 'decimal') + `<p class="sa-mu">${esc(L('twoOf'))}</p><label class="sa-f">${esc(L('cFull'))}<div class="sa-seg" data-seg="full"><button data-v="true">${esc(L('yes'))}</button><button data-v="false">${esc(L('noW'))}</button></div></label><label class="sa-f">${esc(L('whoPaid'))}<div class="sa-seg" data-seg="self"><button data-v="true" class="on">${esc(admin() ? L('paidBy').replace('%w', fmtName(d.n).split(' ')[0]) : L('iPaid'))}</button><button data-v="false">${esc(L('ownPaid'))}</button></div></label>
        <label class="sa-f" data-fown hidden>${esc(L('whichOwn'))}<div class="sa-seg" data-seg="owner">${((d.lists || {}).owner || []).map((x) => `<button data-v="${esc(x)}">${esc(T(x))}</button>`).join('')}</div></label>` : ''}
      ${k === 'purchase' ? `<label class="sa-f">${esc(L('cat'))}<select class="sa-in" data-f="catsel"><option value=""></option>${(d.cats || []).map((c) => `<option>${esc(c)}</option>`).join('')}<option value="__new">${esc(L('newCat'))}</option></select></label>
        <label class="sa-f" data-newcat hidden>${esc(L('newCat'))}<input class="sa-in" data-f="catnew" autocomplete="off" maxlength="40"></label>` : ''}
      ${k !== 'odo' ? `<label class="sa-f">${esc(L('note'))}<input class="sa-in" data-f="note" autocomplete="off" maxlength="200"></label>` : ''}
      ${k === 'fuel' ? rcPick() : ''}
      <button class="btn-main sa-btn" data-sasave>${esc(L('saveW'))}</button></div>`;
  }
  // ---- Work hours (16 Dec 2026, Ankit): Start work / End work saved separately (an open session like parking), the time and date
  // auto-filled from the phone and editable; "add hours I forgot" is the old both-together form ----
  function hoursHtml() {
    const d = S.d, ck = d.clock, all = ((d.open || []).filter((e) => e.k === 'hours')), c = d.calc || {};
    const hRow = (e) => { const dot = e.s === 'approved' ? 'g' : e.s === 'rejected' ? 'r' : '';
      const ttl = e.tf && e.tt ? `${e.tf} – ${e.tt}` : `${N(e.h)} ${L('hrs')}`, sub = [fmtDay(e.d), e.tf ? `${N(e.h)} ${L('hrs')}` : '', e.s === 'rejected' ? e.why : ''].filter(Boolean).join(' · ');
      return `<div class="sah-e"><div class="sah-er"><b>${esc(ttl)}</b></div><p class="sah-es"><i class="sb-dot ${dot}"></i>${esc(L(e.s))} · ${esc(sub)}</p>
        ${e.s === 'pending' ? `<div class="sah-ea">${admin() ? `<button class="btn-main" data-saok="${e.id}">${esc(L('ok'))}</button><button class="sa-gh" data-sano="${e.id}">${esc(L('no'))}</button>` : `<button class="sa-gh" data-saback="${e.id}">${esc(L('takeBack'))}</button>`}</div>` : ''}</div>`; };
    const card = ck
      ? `<div class="sap-now" data-hnow><p class="sap-st on"><i></i>${esc(L('hOnLb'))}</p>
          <p class="sap-ds">${esc(L('hSince').replace('%d', ck.d === d.today ? L('today') : fmtDay(ck.d)).replace('%t', ck.tf))}</p>
          <label class="sa-f" style="margin-top:12px">${esc(L('tTo'))}<input class="sa-in" type="time" data-hto value="${esc(nowHM())}"></label>
          <button class="btn-main sb-go" data-hend>${esc(L('hEnd'))}</button><button class="sap-lnk" data-hcancel>${esc(L('hCancel'))}</button></div>`
      : `<div class="sap-now"><p class="sap-st"><i></i>${esc(L('hNot'))}</p>
          <label class="sa-f" style="margin-top:10px">${esc(L('date'))}<input class="sa-in" type="date" data-hdate value="${esc(d.today)}" max="${esc(d.today)}"></label>
          <label class="sa-f">${esc(L('tFrom'))}<input class="sa-in" type="time" data-hfrom value="${esc(nowHM())}"></label>
          <button class="btn-main sb-go" data-hstart>${esc(L('hStart'))}</button></div>`;
    return `<div class="sb">${sbTop('home')}<h1 class="sb-h">${esc(L('hours'))}</h1><p class="sb-sub">${esc((admin() ? fmtName(d.n) + ' · ' : '') + L('hStartSub'))}</p>
      ${card}
      <button class="sb-plus" data-hforgot>+ ${esc(L('hForgot'))}</button>
      ${all.length ? `<div class="sap-lb"><span>${esc(L('hours'))}</span><b>${esc(L('hoursN').replace('%n', N(c.hours || 0)))}</b></div><div class="sah-card">${all.map(hRow).join('')}</div>` : `<p class="sb-note" style="margin-top:6px">${esc(L('noEnt'))}</p>`}</div>`;
  }
  // ---- Parking (13 Dec 2026): I have parked / I have left, a visit I forgot, and (owner) the places with their rates ----
  const parks = () => ((S.d && S.d.open) || []).filter((e) => e.k === 'parking');
  const places = () => ((S.d && S.d.places) || []);
  const placePills = (cur) => `<div class="sb-pills" data-sbg="place">${places().filter((x) => x.on).map((x) => `<button type="button" data-v="${x.id}" class="${String(cur) === String(x.id) ? 'on' : ''}">${esc(x.n)}${rateTxt(x) ? ` · ${esc(rateTxt(x))}` : ''}</button>`).join('')}</div>`;
  // Parking screen (13 Dec, Ankit: neat, easy to read): one status card with ONE big button, then the visits grouped by day and
  // place — one amount for the day, each visit one short line, a visit already covered by the day rate says so instead of ₹0
  const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  const stTxt = (e) => (e.s === 'approved' ? L('bOk') : e.s === 'rejected' ? L('bNo') + (e.why ? ' · ' + e.why : '') : L('bWait'));
  const dayTxt = (dt) => { const t = S.d.today, y = new Date(Date.parse(t) - 864e5).toISOString().slice(0, 10); return (dt === t ? L('today') + ', ' : dt === y ? L('yday') + ', ' : '') + fmtDay(dt); };
  function parkDay(g) {
    const pl = places().find((x) => x.n === g.pl) || {}, live = g.l.filter((e) => e.s !== 'rejected'), amt = live.reduce((a, e) => a + (Number(e.a) || 0), 0), same = g.l.every((e) => e.s === g.l[0].s), pend = g.l.filter((e) => e.s === 'pending');
    const act = (e) => (e.s !== 'pending' ? '' : admin() ? `<div class="sap-va"><button class="sa-gh" data-sano="${e.id}">${esc(L('no'))}</button><button class="btn-main" data-saok="${e.id}">${esc(L('ok'))}</button></div>` : `<div class="sap-va"><button data-saback="${e.id}">${esc(L('bBack'))}</button></div>`);
    const visit = (e) => `<div class="sap-v" data-pkv="${e.id}"><div class="sap-vr"><span class="sap-t"><b>${esc(e.tf && e.tt ? `${e.tf} – ${e.tt}` : '')}</b>${e.mn ? `<small>${esc(dur(e.mn))}</small>` : ''}</span>
        <span class="sap-a ${Number(e.a) > 0 ? '' : 'z'}">${esc(Number(e.a) > 0 ? M(e.a) : pl.pd != null ? L('pkInDay') : M(0))}</span>
        ${e.rc ? `<button class="sap-ic has" type="button" data-rc="${esc(e.rc)}" aria-label="${esc(L('rcSee'))}">${TICK}</button>` : e.s !== 'rejected' ? `<button class="sap-ic" type="button" data-rcadd="${e.id}" aria-label="${esc(L('rcAdd'))}">${CAM}</button>` : ''}</div>
        ${same ? '' : `<p class="sap-vs"><i class="sb-dot ${e.s === 'approved' ? 'g' : e.s === 'rejected' ? 'r' : ''}"></i>${esc(stTxt(e))}</p>${act(e)}`}</div>`;
    const ids = pend.map((e) => e.id).join(',');
    return `<div class="sap-day" data-pkday><div class="sap-dh"><b>${esc(g.pl || L('parking'))}</b><span>${M(amt)}</span></div>
      <p class="sap-ds">${esc([dayTxt(g.d), pl.pd != null && pl.ph == null ? L('pkDayOnce') : rateTxt(pl)].filter(Boolean).join(' · '))}</p>
      <div class="sap-vis">${g.l.map(visit).join('')}</div>
      ${same ? `<div class="sap-ft"><span class="sap-chip ${g.l[0].s === 'approved' ? 'g' : g.l[0].s === 'rejected' ? 'r' : ''}">${esc(stTxt(g.l[0]))}</span>${pend.length ? (admin() ? `<span class="sap-va" style="margin:0"><button class="sa-gh" data-pkno="${ids}">${esc(L('no'))}</button><button class="btn-main" data-pkok="${ids}">${esc(L('ok'))}</button></span>` : `<button class="sap-tb" data-pkback="${ids}">${esc(L('bBack'))}</button>`) : ''}</div>` : ''}</div>`;
  }
  function parkHtml() {
    const d = S.d, l = parks(), pk = d.parked, act = places().filter((x) => x.on), sum = (f) => l.filter(f).reduce((a, e) => a + (Number(e.a) || 0), 0), wait = sum((e) => e.s === 'pending'), okA = sum((e) => e.s === 'approved');
    const groups = []; for (const e of l) { let g = groups.find((x) => x.d === e.d && x.pl === e.pl); if (!g) groups.push(g = { d: e.d, pl: e.pl, l: [] }); g.l.push(e); }
    const mins = pk ? Math.max(1, Math.round((Date.now() - Date.parse(pk.since)) / 60000)) : 0, cur = S.pkPlace || (act.length === 1 ? act[0].id : '');
    return `<div class="sb">${sbTop('home')}<h1 class="sb-h">${esc(L('parking'))}</h1><p class="sb-sub">${esc((admin() ? fmtName(d.n) + ' · ' : '') + L('pkSub'))}</p>
      ${pk ? `<div class="sap-now" data-pknow><p class="sap-st on"><i></i>${esc(L('pkYes'))}</p><p class="sap-big">${esc(pk.n)}</p>
          <p class="sap-ds">${esc([L('pkSince').replace('%t', (pk.d !== d.today ? fmtDay(pk.d) + ' ' : '') + pk.t).replace('%d', dur(mins)), rateTxt(pk)].filter(Boolean).join(' · '))}</p>${rcPick()}
          <button class="btn-main sb-go" data-pkout>${esc(L('pkOut'))}</button><button class="sap-lnk" data-pkcancel>${esc(L('pkCancel2'))}</button></div>`
      : act.length ? `<div class="sap-now"><p class="sap-st"><i></i>${esc(L('pkNot'))}</p>
          <div class="sap-pls" data-sbg="place">${act.map((x) => `<button type="button" data-v="${x.id}" class="${String(cur) === String(x.id) ? 'on' : ''}"><i></i><span><b>${esc(x.n)}</b><small>${esc(rateTxt(x))}</small></span></button>`).join('')}</div>
          <button class="btn-main sb-go" data-pkin>${esc(L('pkIn'))}</button><button class="sap-lnk" data-pkforgot>${esc(L('pkForgot2'))}</button></div>`
      : `<div class="sap-now" data-pknopl><p class="sap-st"><i></i>${esc(L(admin() ? 'pkNoPlA' : 'pkNoPl'))}</p></div>`}
      <div class="sap-lb" data-pksum><span>${esc(L('pkVisits').replace('%n', fmtNum(l.length)))}</span><b>${esc([okA ? L('pkAppr').replace('%v', M(okA)) : '', wait ? L('bWaitAmt').replace('%v', M(wait)) : ''].filter(Boolean).join(' · '))}</b></div>
      ${groups.length ? `<div class="sah-card">${groups.map(parkDay).join('')}</div>` : `<p class="sb-note" style="margin-top:6px">${esc(L('pkNone'))}</p>`}
      ${admin() ? `<button class="sb-plus" data-pkplaces>${esc(L('pkPlaces'))}</button>` : ''}</div>`;
  }
  function parkFormHtml() {
    const d = S.d;
    return `<div class="sb">${sbTop('park')}<h1 class="sb-h">${esc(L('pkForgot'))}</h1><p class="sb-sub">${esc(L('pkAuto'))}</p>
      <div class="sb-card"><p class="sb-lb" style="margin-top:0">${esc(L('date'))}</p><input class="sb-in" type="date" data-p="date" value="${esc(d.today)}" max="${esc(d.today)}">
        <p class="sb-lb">${esc(L('pkWhere'))}</p>${placePills(S.pkPlace)}
        <p class="sb-lb">${esc(L('tFrom'))}</p><input class="sb-in" type="time" data-p="from"><p class="sb-lb">${esc(L('tTo'))}</p><input class="sb-in" type="time" data-p="to">${rcPick()}</div>
      <button class="btn-main sb-save" data-pksave>${esc(L('saveW'))}</button>${admin() ? '' : `<p class="sb-note">${esc(L('bGo'))}</p>`}</div>`;
  }
  function placesHtml() {
    const e = S.pl, l = places();
    return `<div class="sb">${sbTop('park')}<h1 class="sb-h">${esc(L('pkPlaces'))}</h1><p class="sb-sub">${esc(L('pkRateHint'))}</p>
      ${l.length ? `<div class="sb-card">${l.map((x) => `<div class="sb-it"><div class="sb-r"><span class="sb-nm">${esc(x.n)}</span><span class="sb-mt">${esc(x.on ? rateTxt(x) : L('pkOff'))}</span></div><div class="sb-ac"><button data-pledit="${x.id}">${esc(L('pkChange'))}</button></div></div>`).join('')}</div>` : ''}
      <div class="sb-card" data-plform><p class="sb-lb" style="margin-top:0">${esc(e ? L('pkChange') : L('pkAddPl'))}</p><p class="sb-lb">${esc(L('pkName'))}</p><input class="sb-in" data-pl="name" autocomplete="off" maxlength="40" value="${esc(e ? e.n : '')}">
        <p class="sb-lb">${esc(L('pkPH'))}</p><input class="sb-in" data-pl="per_hour" inputmode="decimal" autocomplete="off" value="${e && e.ph != null ? esc(String(e.ph)) : ''}">
        <p class="sb-lb">${esc(L('pkPD'))}</p><input class="sb-in" data-pl="per_day" inputmode="decimal" autocomplete="off" value="${e && e.pd != null ? esc(String(e.pd)) : ''}">
        ${e ? `<p class="sb-lb">${esc(L('active'))}</p><div class="sb-seg" data-sbg="plon"><button type="button" data-v="true" class="${e.on ? 'on' : ''}">${esc(L('yes'))}</button><button type="button" data-v="false" class="${e.on ? '' : 'on'}">${esc(L('noW'))}</button></div>` : ''}</div>
      <button class="btn-main sb-save" data-plsave>${esc(L('saveW'))}</button></div>`;
  }
  // ---- Car (13 Dec 2026, Ankit): the nightly reading with the km driven, every reading with Edit (a change goes for approval), mileage after fuel ----
  const carAsc = () => ((S.d && S.d.car) || []).slice().sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id));
  // mileage: from one full tank to the next; the litres and money of the part fills in between are added (an old entry with no answer counts as full)
  const carInfo = () => { const l = carAsc(); let prev = null, lastFull = null, lit = 0, amt = 0;
    return l.map((r) => { const x = { ...r, add: prev ? Number(r.km) - Number(prev.km) : null, pd: prev ? prev.d : null, pkm: prev ? prev.km : null, mil: null, fkm: null, part: false };
      if (r.k === 'fuel') { lit += Number(r.l) || 0; amt += Number(r.a) || 0;
        if (r.ft === false) x.part = true;
        else { if (lastFull && lit > 0 && Number(r.km) > Number(lastFull.km)) { x.fkm = Number(r.km) - Number(lastFull.km); x.mil = x.fkm / lit; x.fl = lit; x.fa = amt; } lastFull = r; lit = 0; amt = 0; } }
      prev = r; return x; }); };
  const kmSince = (dt) => { const l = carAsc(); if (!l.length) return 0; const before = l.filter((r) => r.d < dt), base = before.length ? before[before.length - 1] : l.find((r) => r.d >= dt); return base ? Math.max(0, Number(l[l.length - 1].km) - Number(base.km)) : 0; };
  const weekStart = () => { const t = new Date(S.d.today + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
  const nextDay = (dt) => new Date(Date.parse(dt) + 864e5).toISOString().slice(0, 10);
  const kmTxt = (v) => `${N(v)} km`;
  const nowHM = () => { const t = new Date(); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); };   // the phone's clock now; the person can change it
  function carRow(x) {
    const rq = x.req, nw = rq && rq.now, add = x.add == null ? '' : x.pd && x.pd !== x.d && nextDay(x.pd) !== x.d ? L('cSince').replace('%n', N(x.add)).replace('%d', fmtDay(x.pd)) : L('cPlus').replace('%n', N(x.add));
    return `<div class="sb-it" data-crow="${x.id}"><div class="sb-r"><span class="sb-nm">${esc(fmtDay(x.d))}${x.tm ? ' · ' + esc(x.tm) : ''} · ${esc(L(x.k === 'fuel' ? 'fuel' : 'odo'))}</span><span class="sb-rs">${esc(kmTxt(x.km))}</span></div>
      ${x.k === 'fuel' ? `<div class="sbd-f"><div><small>${esc(L('litres'))}</small><b>${N(x.l)} L</b></div><div><small>${esc(L('bAmt'))}</small><b>${M(x.a)}</b></div><div><small>${esc(L('cMil'))}</small><b class="${x.mil == null ? 'z' : ''}" data-cmilc>${esc(x.part ? L('cPart') : x.mil == null ? L('cFirst') : N(x.mil))}</b></div></div>` : ''}
      <div class="sac-r2"><span>${add ? `<span class="sap-chip g">${esc(add)}</span>` : ''}${x.k === 'fuel' && x.self === false ? ` ${esc(L('paidBy').replace('%w', x.w ? T(x.w) : L('owner')))}` : ''}</span>
        ${rq ? '' : `<span class="sbd-ac"><button data-cedit="${x.id}">${esc(L('bEdit'))}</button><button class="bad" data-cdel="${x.id}">${esc(L('bDel'))}</button></span>`}</div>
      ${rq && rq.k === 'delete' ? `<div class="sb-st" data-cdelw><i class="sb-dot r"></i>${esc(L('bDelSent'))}</div>` : rq ? `<div class="sb-chg"><span class="sap-chip">${esc(L('cWait'))}</span><div class="sac-old" style="margin-top:8px;padding:0;background:transparent"><s>${esc(kmTxt(x.km))}</s><b>→ ${esc(kmTxt(nw.km))}</b></div>${x.k === 'fuel' ? `<p class="sb-mt">${N(nw.litres)} L · ${M(nw.amount)}</p>` : ''}</div>` : ''}
      ${rq ? `${admin() ? `<div class="sb-bt"><button class="no" data-sbrno="${rq.id}">${esc(L('no'))}</button><button class="btn-main" data-sbrok="${rq.id}">${esc(L('ok'))}</button></div>` : `<div class="sb-ac"><button data-sbrback="${rq.id}">${esc(L('bBack'))}</button></div>`}` : ''}</div>`;
  }
  function carHtml() {
    const d = S.d, l = carInfo(), last = l[l.length - 1], fills = l.filter((x) => x.mil != null), lm = fills.length ? fills[fills.length - 1] : null, milA = fills.length > 1 ? fills[fills.length - 2] : null, milDrop = !!(lm && milA && Number(lm.mil) < Number(milA.mil) * 0.7), c = d.calc || {};
    const per = last ? kmSince(c.from || l[0].d) : 0, dn = S.cdone && last ? (S.cdone === 'fuel' ? l.filter((x) => x.k === 'fuel').pop() : last) : null;
    const done = !dn ? '' : S.cdone === 'fuel'
      ? (dn.mil != null ? `<div class="sac-mil" data-cmil><small>${esc(L('cMilT'))}</small><b>${esc(L('cKml').replace('%n', N(dn.mil)))}</b><p>${esc(L('cMilSub').replace('%k', N(dn.fkm)).replace('%l', N(dn.fl)).replace('%c', '₹' + N(dn.fa / dn.fkm)))}</p></div>` : `<div class="sb-card" data-cmil><div class="sac-ok">${esc(L('cMilNo'))}</div></div>`)
      : dn.add != null ? `<div class="sb-card" data-cdone><div class="sac-ok">${esc(L(dn.d === d.today ? 'cToday' : 'cDrove').replace('%n', N(dn.add)))}<small>${esc(L('cFromTo').replace('%a', N(dn.pkm)).replace('%b', N(dn.km)))}</small></div>
          <div class="sbd-f"><div><small>${esc(L('cDay'))}</small><b>${esc(kmTxt(kmSince(d.today)))}</b></div><div><small>${esc(L('cWeek'))}</small><b>${esc(kmTxt(kmSince(weekStart())))}</b></div><div><small>${esc(L('period'))}</small><b>${esc(kmTxt(per))}</b></div></div></div>` : '';
    return `<div class="sb">${sbTop('home')}<h1 class="sb-h">${esc(L('car'))}</h1><p class="sb-sub">${esc((admin() ? fmtName(d.n) + ' · ' : '') + L('cSub'))}</p>
      ${last ? `<div class="sah-hero" data-chero><small>${esc(L('cLast').replace('%d', fmtDay(last.d)))}</small><b>${esc(kmTxt(last.km))}</b>
        <div class="sah-sum"><div><span>${esc(L('cThat'))}</span><i>${esc(last.add == null ? '–' : kmTxt(last.add))}</i></div><div><span>${esc(L('period'))}</span><i>${esc(kmTxt(per))}</i></div><div><span>${esc(L('cMil'))}</span><i>${esc(lm ? N(lm.mil) : L('cNext'))}</i></div></div></div>` : ''}
      ${done}
      ${milDrop ? `<div class="sa-warn" style="margin-top:12px">${esc(L('milDrop').replace('%a', N(milA.mil)).replace('%b', N(lm.mil)))}</div>` : ''}
      <div class="sb-card"><p class="sb-lb">${esc(L('cTodayR'))}</p><div class="sac-in"><input data-ckm inputmode="decimal" autocomplete="off" placeholder="${esc(L('cType'))}" aria-label="${esc(L('cTodayR'))}"><span>km</span></div>
        <div class="sac-dt"><label><span class="sb-lb">${esc(L('date'))}</span><input class="sb-in" type="date" data-cdate value="${esc(d.today)}" max="${esc(d.today)}"></label><label><span class="sb-lb">${esc(L('cTime'))}</span><input class="sb-in" type="time" data-ctime value="${esc(nowHM())}"></label></div>
        <button class="btn-main sb-save" data-csave>${esc(L('saveW'))}</button></div>
      <button class="sb-plus" data-saadd="fuel">+ ${esc(L('cFuel'))}</button>
      ${l.length ? `<div class="sap-lb"><span>${esc(L('cList'))}</span></div><div class="sb-card sbd-card">${l.slice().reverse().slice(0, 40).map(carRow).join('')}</div>` : ''}</div>`;
  }
  function carEditHtml() {
    const l = carInfo(), i = l.findIndex((x) => String(x.id) === String(S.cedit)), x = l[i], lo = i > 0 ? l[i - 1] : null, hi = i < l.length - 1 ? l[i + 1] : null;
    if (!x) return carHtml();
    const box = (lab, key, v) => `<p class="sb-lb">${esc(lab)}</p><input class="sb-in" data-ce="${key}" inputmode="decimal" autocomplete="off" value="${v != null ? esc(String(v)) : ''}">`;
    return `<div class="sb">${sbTop('car')}<h1 class="sb-h">${esc(L('cEditT'))}</h1><p class="sb-sub">${esc(fmtDay(x.d))} · ${esc(L(x.k === 'fuel' ? 'fuel' : 'odo'))}</p>
      <div class="sb-card"><p class="sb-lb">${esc(L('cSavedR'))}</p><div class="sac-old"><s>${esc(kmTxt(x.km))}</s><span>${esc(fmtDay(x.d))}</span></div>
        <p class="sb-lb">${esc(L('cRight'))}</p><div class="sac-in"><input data-ce="km" inputmode="decimal" autocomplete="off" value="${esc(String(x.km))}" aria-label="${esc(L('cRight'))}"><span>km</span></div>
        ${lo ? `<div class="sac-warn">${esc(L('cMore').replace('%n', N(lo.km)).replace('%d', fmtDay(lo.d)))}</div>` : ''}${hi ? `<div class="sac-warn">${esc(L('cLess').replace('%n', N(hi.km)).replace('%d', fmtDay(hi.d)))}</div>` : ''}
        ${x.k === 'fuel' ? box(L('amt'), 'amount', x.a) + box(L('litres'), 'litres', x.l) + box(L('rate'), 'rate', '') + `<p class="sb-note" style="text-align:left">${esc(L('twoOf'))}</p>` : ''}
        <button class="btn-main sb-save" data-cesave>${esc(admin() ? L('saveW') : L('cSend'))}</button>${admin() ? '' : `<p class="sb-note">${esc(L('cKeep'))}</p>`}</div></div>`;
  }
  function ruleHtml() {
    const r = S.d.rule || {}, f = (lab, key) => `<label class="sa-f">${esc(lab)}<input class="sa-in" data-r="${key}" inputmode="decimal" autocomplete="off" value="${r[key] != null ? esc(String(r[key])) : ''}"></label>`;
    const seg = (lab, key, a, b, cur) => `<label class="sa-f">${esc(lab)}<div class="sa-seg" data-seg="${key}"><button data-v="${a[0]}" class="${String(cur) === a[0] ? 'on' : ''}">${esc(a[1])}</button><button data-v="${b[0]}" class="${String(cur) === b[0] ? 'on' : ''}">${esc(b[1])}</button></div></label>`;
    return head(`${L('rule')} · ${fmtName(S.d.n)}`, 'home') + `<div class="sa-card">${seg(L('rHours'), 'hours_on', ['true', L('yes')], ['false', L('noW')], !!r.hours_on)}${f(L('rX'), 'base_hours')}${f(L('rAmt'), 'base_amount')}${f(L('rExtra'), 'extra_rate')}
      ${seg(L('rBasis'), 'basis', ['day', L('perDay')], ['period', L('perPeriod')], r.basis || 'day')}<label class="sa-f">${esc(L('rFull'))}<div class="sa-seg" data-seg="full_base">${[['rate', 'rFullR'], ['true', 'rFullY'], ['false', 'rFullN']].map(([v, k]) => `<button data-v="${v}" class="${(r.short_by_extra ? 'rate' : String(!!r.full_base)) === v ? 'on' : ''}">${esc(L(k))}</button>`).join('')}</div></label>
      ${f(L('rDays'), 'period_days')}${f(L('rLoan'), 'opening_loan')}${seg(L('rCar'), 'vehicle_on', ['true', L('yes')], ['false', L('noW')], !!r.vehicle_on)}${seg(L('active'), 'active', ['true', L('yes')], ['false', L('noW')], r.active !== false)}
      ${seg(L('sOnly'), 'settle_only', ['true', L('yes')], ['false', L('noW')], !!r.settle_only)}<p class="sa-mu">${esc(L('sOnlyNote'))}</p>
      <button class="btn-main sa-btn" data-sarsave>${esc(L('saveW'))}</button></div>`;
  }
  // Ask for settlement (24 Dec 2026): the person picks the date, sees the sum for it, and sends it to the Super Admin. No money changes here.
  function askHtml() {
    const a = S.ask || {}, c = a.calc || S.d.calc, nb = Number(c.balance) || 0, td = S.d.today, iso = (n) => { const x = new Date(td + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); };
    const sat = iso(((new Date(td + 'T00:00:00Z').getUTCDay() + 1) % 7) || 7), up = S.askUp || td;
    return head(L('askSet'), 'home') + `<div class="sa-card"><label class="sa-f">${esc(L('askUpto'))}<input class="sa-in" type="date" data-au value="${esc(up)}" max="${esc(td)}"></label>
      <div class="sa-row" style="flex-wrap:wrap;gap:6px">${[[td, 'askToday'], [iso(1), 'askYday'], [sat, 'askSat']].map(([v, k]) => `<button class="sa-gh" data-aq="${v}"${up === v ? ' style="background:var(--sand);font-weight:700"' : ''}>${esc(L(k))}</button>`).join('')}</div></div>
      ${calcCard(c, S.d)}<div class="sa-card" style="text-align:center"><small class="sa-mu">${esc(nb >= 0 ? L('toGet') : L('toGive'))}</small><b data-anet style="display:block;font-size:26px;margin-top:4px" class="${nb < 0 ? 'sa-neg' : ''}">${M(Math.abs(nb))}</b></div>
      ${Number(a.wait) > 0 ? `<div class="sa-warn" data-await>${esc(L('askWait').replace('%n', N(a.wait)))}</div>` : ''}
      <button class="btn-main sa-btn" data-asend>${esc(L('askSend'))}</button>
      ${a.ask ? `<p class="sah-es" style="margin-top:10px">${esc(L('askOn').replace('%d', fmtDay(a.ask.upto)))}</p><button class="sa-gh sa-btn" data-acancel>${esc(L('askBack'))}</button>` : ''}`;
  }
  function settleHtml() {
    const c = S.calc || S.d.calc, nb = Number(c.balance) || 0;
    return head(`${L('settle')} · ${fmtName(S.d.n)}`, 'home') + `<div class="sa-card"><label class="sa-f">${esc(L('upto'))}<input class="sa-in" type="date" data-su value="${esc(c.to || S.d.today)}" max="${esc(S.d.today)}"></label>
      <label class="sa-f">${esc(L('cut'))} ₹<input class="sa-in" inputmode="numeric" autocomplete="off" data-sc value="${Number(c.cut) > 0 ? esc(String(c.cut)) : ''}"></label>
      <label class="sa-f">${esc(L('addAsk'))} ₹<input class="sa-in" inputmode="numeric" autocomplete="off" data-sad value="${Number(c.add) > 0 ? esc(String(c.add)) : ''}"></label>
      ${Number(c.short) > 0 ? `<p class="sa-mu sa-neg">${esc(L('shortN').replace('%v', M(c.short)))}</p><div class="sa-row"><button class="sa-gh" data-scarry>${esc(L('carryF'))}</button><button class="sa-gh" data-smove="${esc(String(c.short))}">${esc(L('moveP'))}</button></div>` : ''}
      <button class="sa-gh sa-btn" data-scalc>${esc(L('calc'))}</button></div>${calcCard(c, S.d)}<div class="sa-card" style="text-align:center"><small class="sa-mu">${esc(nb >= 0 ? L('netPay') : L('netRecover'))}</small><b style="display:block;font-size:26px;margin-top:4px" class="${nb < 0 ? 'sa-neg' : ''}">${M(Math.abs(nb))}</b></div><button class="btn-main sa-btn" data-sclose>${esc(L('close'))}</button>`;
  }
  function slip(s) {
    const ln = (a, b, bold) => `<tr><td style="padding:5px 0">${esc(a)}</td><td style="text-align:right;padding:5px 0;${bold ? 'font-weight:700' : ''}">${esc(b)}</td></tr>`;
    printPaper(`${L('share')} · ${fmtName(S.d.n)}`, `<p style="margin:0 0 8px">${esc(L('fromTo').replace('%a', s.d_from ? fmtDay(s.d_from) : '–').replace('%b', fmtDay(s.d_to)))}</p><table style="width:100%;border-collapse:collapse;font-size:15px">
      ${ln(`${L('pay')} (${L('hoursN').replace('%n', N(s.hours))})`, M(s.pay))}${ln('+ ' + L('bought'), M(s.purchases))}${ln('− ' + L('adv'), M(s.advances))}${Number(s.loan_add) > 0 ? ln('+ ' + L('addL'), M(s.loan_add)) : ln('− ' + L('cut'), M(s.loan_cut))}
      <tr><td colspan="2" style="border-top:1px solid #000"></td></tr>${ln(L('bal'), M(s.balance), true)}${ln(L('loan') + ' · ' + L('left'), M(s.loan_after), true)}</table>`, `Ruh staff account ${S.d.n} ${s.d_to}`);
  }
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): /staffacc/-/u/<person>/<screen>. A form being filled keeps the address of the list it belongs to.
  const LINKV = { buy: 'buy', buyf: 'buy', bpay: 'buy', park: 'park', parkf: 'park', places: 'places', car: 'car', care: 'car', rule: 'rule', settle: 'settle', rep: 'rep' };
  const routeNow = () => [S.user ? 'u/' + encodeURIComponent(S.user) : '', LINKV[S.v] || ''].filter(Boolean).join('/');
  const onRoute = (e) => { const q = e.detail || {}, it = q.item || []; if (q.app !== 'staffacc' || !root.isConnected) return;
    const user = it[0] === 'u' ? it[1] || '' : '', v0 = it[0] === 'u' ? it[2] : it[0], v = ['buy', 'park', 'places', 'car', 'rule', 'settle', 'rep'].includes(v0) ? v0 : 'home';
    if ([user ? 'u/' + encodeURIComponent(user) : '', v === 'home' ? '' : v].filter(Boolean).join('/') === routeNow()) return;
    const rep = () => { let n = 0; const t = setInterval(() => { const b = root.querySelector('[data-sarep]'); if (b || ++n > 20 || !root.isConnected) { clearInterval(t); if (b && S.v === 'home') b.click(); } }, 300); };   // the report is asked for by its own button, once the list is drawn
    S.edit = null; S.cedit = null; S.cdone = null; S.calc = null; S.rc = ''; S.pl = null;
    S.kind = v === 'buy' ? 'purchase' : v === 'park' ? 'parking' : v === 'car' ? 'odo' : S.kind;
    S.v = v === 'rep' ? 'home' : v;
    if ((user || null) !== (S.user || null)) { S.user = user || null; S.d = null; draw(); load().then(() => { if (v === 'rep') rep(); }); return; }
    draw(); if (v === 'rep') rep(); };
  try { if (window.__ruhSaRoute) removeEventListener('ruh:route', window.__ruhSaRoute); window.__ruhSaRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  function draw() {
    if (!document.getElementById('sa-css')) document.head.insertAdjacentHTML('beforeend', CSS);
    const d = S.d;
    // the common top bar (1 Jan 2027): each view still says its own title and where its Back goes (data-sab); the bar draws them
    const view = `<div class="sa" data-sa><i hidden data-route-bare data-route="${esc(routeNow())}"></i>${S.err ? `<div class="sa-hd"><button data-sab="app">←</button><b>${esc(L('title'))}</b></div><p class="sa-neg">${esc(S.err)}</p>` : !d ? `<p class="sa-mu">${esc(L('wait'))}</p>`
      : d.ok === false ? head(L('title'), 'people') + `<p class="sa-neg">${esc(msgOf(d))}</p>` : S.v === 'ask' ? askHtml() : S.v === 'buy' ? buyHtml() : S.v === 'buyf' ? buyFormHtml() : S.v === 'bpay' ? `<div class="sb">${sbTop('buy')}<h1 class="sb-h">${esc(L('bBill'))}</h1><div id="sa-bpay"></div></div>` : S.v === 'park' ? parkHtml() : S.v === 'parkf' ? parkFormHtml() : S.v === 'places' ? placesHtml() : S.v === 'car' ? carHtml() : S.v === 'care' ? carEditHtml() : S.v === 'hours' ? hoursHtml() : S.v === 'add' ? addHtml() : S.v === 'rule' ? ruleHtml() : S.v === 'settle' ? settleHtml() : S.v === 'rep' ? repHtml() : homeHtml()}</div>`;
    const hd = /<div class="sa-hd"><button data-sab="([^"]*)"[^>]*>←<\/button><b>([\s\S]*?)<\/b><\/div>/.exec(view), sb = hd ? null : /<div class="sb-top"><button data-sab="([^"]*)"[^>]*>←<\/button><img[^>]*><\/div>/.exec(view), m = hd || sb;
    root.innerHTML = topBar({ titleHtml: hd ? hd[2] : esc(L('title')), back: `data-sab="${m ? m[1] : 'app'}"`, backLabel: L('back') }) + (m ? view.replace(m[0], '') : view);
    wire();
  }
  function wire() {
    const $$ = (s) => Array.from(root.querySelectorAll(s)), $ = (s) => root.querySelector(s), on = (s, f) => $$(s).forEach((b) => { b.onclick = (e) => f(e.currentTarget, e); });
    const val = (s) => { const i = $(s); return String((i && i.value) || '').trim().replace(/,/g, ''); }, numOk = (v) => v === '' || /^[0-9]+(\.[0-9]+)?$/.test(v);
    const call = async (fn, p, btn) => { try { const r = await save(fn, { p }, btn); if (r && r.ok === false) { toast(msgOf(r), true); return null; } return r || { ok: true }; } catch (e) { toast(String((e && e.message) || e), true); return null; } };
    on('[data-sab]', (b) => { const t = b.dataset.sab; if (t === 'app') return goHome(); if (t === 'people') { S.user = null; S.d = null; S.v = 'home'; draw(); return load(); } S.v = t === 'buy' ? 'buy' : t === 'park' ? 'park' : t === 'car' ? 'car' : 'home'; S.cedit = null; if (S.v !== 'car') S.cdone = null; S.edit = null; S.calc = null; S.rc = ''; S.pl = null; draw(); scrollTo(0, 0); });
    on('[data-hmt]', (b) => { const k = b.dataset.hmt; S.op[k] = b.getAttribute('aria-expanded') !== 'true'; draw(); });
    on('[data-sap]', (b) => { S.user = b.dataset.sap; S.d = null; draw(); load(); });
    on('[data-saaddp]', async (b) => { const u = val('[data-sanew]'); if (!u) return; const r = await call('ruh_sa_rule', { user: u }, b); if (r) { S.user = r.u || u; S.d = null; S.v = 'rule'; draw(); await load(); } });
    on('[data-saadd]', (b) => { S.kind = b.dataset.saadd; S.edit = null; S.rc = ''; S.cdone = null; S.v = S.kind === 'purchase' ? 'buy' : S.kind === 'parking' ? 'park' : S.kind === 'odo' ? 'car' : S.kind === 'hours' ? 'hours' : 'add'; draw(); scrollTo(0, 0); });
    on('[data-seg] button', (b) => { b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); const fo = $('[data-fown]'); if (fo) fo.hidden = segv('self') !== 'false'; });
    const cs = $('[data-f="catsel"]'); if (cs) cs.onchange = () => { const n = $('[data-newcat]'); if (n) n.hidden = cs.value !== '__new'; };
    const segv = (k) => { const b = $(`[data-seg="${k}"] button.on`); return b ? b.dataset.v : undefined; };
    const span = () => { const a = val('[data-f="from"]'), b2 = val('[data-f="to"]'); if (!/^\d\d:\d\d$/.test(a) || !/^\d\d:\d\d$/.test(b2) || a === b2) return null;
      let m = (Number(b2.slice(0, 2)) * 60 + Number(b2.slice(3))) - (Number(a.slice(0, 2)) * 60 + Number(a.slice(3))); const night = m <= 0; if (night) m += 1440; return { h: Math.round((m / 60) * 100) / 100, night }; };
    $$('[data-f="from"],[data-f="to"]').forEach((i) => { i.oninput = () => { const o = $('[data-sahrs]'), sp2 = span(); if (o) o.textContent = sp2 ? `${N(sp2.h)}${sp2.night ? ' · ' + L('tNight') : ''}` : '–'; }; });
    if (S.kind === 'advance' || S.kind === 'personal') { const am = $('[data-f="amount"]'), g = $('[data-saguard]'); if (am && g) { const upd = () => { const v = Number(val('[data-f="amount"]')) || 0, c = S.d.calc || {}, head = Math.max(0, (Number(c.pay) || 0) - (Number(c.advances) || 0)); if (v > head) { g.hidden = false; g.textContent = L('advOver').replace('%v', M(head)); } else { g.hidden = true; } }; am.oninput = upd; upd(); } }
    // "Are you sure?" when a reading jumps: the limit for a day comes from the server (200 km unless the owner sets another)
    const jumpOk = async (km, date) => { const l = carAsc(), last = l[l.length - 1]; if (!last || !(Number(km) > Number(last.km))) return true;
      const days = Math.max(1, Math.round((Date.parse(date || S.d.today) - Date.parse(last.d)) / 864e5)), more = Number(km) - Number(last.km);
      return more <= (Number(S.d.jump) || 200) * days || sure(L('cJump').replace('%n', N(more))); };
    on('[data-sasave]', async (b) => { const p = { kind: S.kind, user: S.d.u, date: val('[data-f="date"]') };
      if (S.kind === 'hours') { if (!span()) return toast(L('tPick'), true); p.from = val('[data-f="from"]'); p.to = val('[data-f="to"]'); }
      for (const k of ['hours', 'amount', 'km', 'litres', 'rate']) { const i = $(`[data-f="${k}"]`); if (i) { const v = val(`[data-f="${k}"]`); if (!numOk(v)) return toast(L('num'), true); p[k] = v; } }
      if (S.kind === 'purchase') { const c = val('[data-f="catsel"]'); p.category = c === '__new' ? val('[data-f="catnew"]') : c; }
      if (S.kind === 'fuel') { const ft = segv('full'); p.full = ft === 'true' ? true : ft === 'false' ? false : null; p.self = segv('self') !== 'false'; if (!p.self) { const o = segv('owner'); if (!o) return toast(L('needOwn'), true); p.paid_by = o; } if (S.rc) p.receipt = S.rc; }
      if ($('[data-f="note"]')) p.note = val('[data-f="note"]');
      if (S.kind === 'fuel' && p.km && !(await jumpOk(p.km, p.date))) return;
      if (await call('ruh_sa_add', p, b)) { toast(L('saved')); S.rc = ''; S.v = S.kind === 'fuel' ? 'car' : 'home'; S.cdone = S.kind === 'fuel' ? 'fuel' : null; await load(); scrollTo(0, 0); } });
    // Bought for company: list + form
    on('[data-sbbill]', () => { S.v = 'bpay'; draw(); scrollTo(0, 0); });
    if (S.v === 'bpay') import('../../shared/bill_pay.js').then((m) => { const el = root.querySelector('#sa-bpay'); if (el) m.mountBillPay(el, { door: 'ruh_billpay_staff', user: admin() ? S.d.u : '', onDone: () => { S.v = 'buy'; load(); } }); });
    on('[data-sbnew]', () => { S.edit = null; S.bill = []; S.keep = null; S.bdate = null; S.rc = ''; S.v = 'buyf'; draw(); scrollTo(0, 0); });
    on('[data-sbedit]', (b) => { S.edit = buys().find((e) => String(e.id) === b.dataset.sbedit) || null; if (S.edit) { S.v = 'buyf'; draw(); scrollTo(0, 0); } });
    on('[data-sbg] button', (b) => { const was = b.classList.contains('on'), g = b.parentElement; g.querySelectorAll('button').forEach((x) => x.classList.remove('on')); if (!was || g.dataset.sbg !== 'unit') b.classList.add('on'); sbLabel(); });
    on('[data-sbit]', (b) => { const i = $('[data-b="item"]'); if (i) { i.value = b.dataset.sbit; i.focus(); } });
    const pick = (k) => { const b = $(`[data-sbg="${k}"] button.on`); return b ? b.dataset.v : ''; };
    // a purchase needs its item (Ankit 24 Dec 2026): the box turns red with the message under it, until something is typed
    const sbBad = (k) => { if (k === 'bNeedItem') { const i = $('[data-b="item"]'); if (i) { i.style.border = '2px solid var(--red)'; i.style.background = 'var(--red-soft)';
        if (!$('[data-itemerr]')) i.insertAdjacentHTML('afterend', `<p class="sa-neg" data-itemerr style="font-weight:600;margin:6px 0 0">${esc(L('bNeedItem'))}</p>`);
        i.oninput = () => { i.style.border = ''; i.style.background = ''; const e = $('[data-itemerr]'); if (e) e.remove(); }; i.focus(); } } toast(L(k), true); };
    // one item read from the form: { ok, p } or a message; empty = nothing typed at all
    const readItem = () => { const item = String(($('[data-b="item"]') || {}).value || '').trim(), qty = val('[data-b="qty"]'), amount = val('[data-b="amount"]'), unit = pick('unit'), category = pick('cat'), whom = pick('whom');
      if (!item && !qty && !amount) return { empty: true };
      const bad = !item ? 'bNeedItem' : !numOk(qty) || !numOk(amount) ? 'num' : Number(qty) > 0 && !unit ? 'bNeedUnit' : !category ? 'bNeedCat' : !whom ? 'bNeedWhom' : !(Number(amount) > 0) ? 'bNeedAmt' : '';
      return bad ? { bad } : { p: { item, qty: Number(qty) > 0 ? qty : '', unit: Number(qty) > 0 ? unit : '', category, whom, amount } }; };
    const sbLabel = () => { const sb = $('[data-sbsave]'), r = S.edit ? null : readItem(), n = S.bill.length + (r && r.p ? 1 : 0); if (sb && !S.edit) sb.textContent = n > 1 ? L('bSaveN').replace('%n', fmtNum(n)) : L('saveW'); };
    const histB = {}; (((S.d && S.d.open) || [])).filter((e) => e.k === 'purchase' && e.s === 'approved' && e.item && e.a != null).forEach((e) => { const key = String(e.item).toLowerCase(); (histB[key] = histB[key] || []).push(Number(e.a)); });
    const medianB = (arr) => { const s = arr.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const sbBig = () => { const bb = $('[data-sbbig]'); if (!bb) return; const raw = val('[data-b="item"]'), it = String(raw || '').toLowerCase(), amt = Number(val('[data-b="amount"]')) || 0, h = histB[it]; if (it && amt > 200 && h && h.length >= 2 && amt > medianB(h) * 3) { bb.hidden = false; bb.textContent = L('amtBig').replace('%i', raw).replace('%v', M(medianB(h))); } else { bb.hidden = true; } };
    $$('[data-b]').forEach((i) => { i.addEventListener('input', () => { sbLabel(); sbBig(); }); }); sbLabel(); sbBig();
    on('[data-sbmore]', () => { const r = readItem(); if (r.empty) return sbBad('bNeedItem'); if (r.bad) return sbBad(r.bad);
      if (S.rc) r.p.receipt = S.rc; S.rc = '';
      S.bill.push(r.p); S.keep = { c: r.p.category, w: r.p.whom }; S.bdate = val('[data-b="date"]'); draw(); const i = $('[data-b="item"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } });
    on('[data-sbrm]', (b) => { S.typing = { item: String(($('[data-b="item"]') || {}).value || ''), qty: val('[data-b="qty"]'), amount: val('[data-b="amount"]'), unit: pick('unit'), c: pick('cat'), w: pick('whom') };   // the item being typed is kept
      S.bill.splice(Number(b.dataset.sbrm), 1); S.bdate = val('[data-b="date"]'); draw(); });
    on('[data-sbsave]', async (b) => { const r = readItem(); if (r.bad) return sbBad(r.bad);
      if (S.edit) { if (r.empty) return sbBad('bNeedItem'); const q = await call('ruh_sa_ask', { ...r.p, id: String(S.edit.id), act: 'edit' }, b);
        if (q) { toast(q.asked ? L('bSent') : L('saved')); S.edit = null; S.v = 'buy'; await load(); scrollTo(0, 0); } return; }
      if (r.p && S.rc) r.p.receipt = S.rc;
      const items = S.bill.concat(r.p ? [r.p] : []); if (!items.length) return sbBad('bNeedItem');
      const q = await call('ruh_sa_add', { kind: 'purchase', user: S.d.u, date: val('[data-b="date"]'), items }, b);
      if (q) { toast(items.length > 1 ? (admin() ? L('bSavedN') : L('bSentN')).replace('%n', fmtNum(items.length)) : admin() ? L('saved') : L('bSent')); S.bill = []; S.keep = null; S.bdate = null; S.rc = ''; S.v = 'buy'; await load(); scrollTo(0, 0); } });
    on('[data-sbdel]', async (b) => { if (!(await sure(L('bSureDel')))) return; const r = await call('ruh_sa_ask', { id: b.dataset.sbdel, act: 'delete' }, b); if (r) { toast(r.asked ? L('bSent') : L('saved')); await load(); } });
    // receipt photos: pick (kept until the entry is saved), see, add to a saved entry
    const reRc = () => { const o = $('.sb-rc'); if (!o) return; const t = document.createElement('div'); t.innerHTML = rcPick(); o.replaceWith(t.firstElementChild); wireRc(); };
    const wireRc = () => { const pk = (cam) => async (b) => { b.disabled = true; const p = await takeReceipt(cam); b.disabled = false; if (p) { S.rc = p; reRc(); } }; on('[data-rccam]', pk(true)); on('[data-rcgal]', pk(false)); on('[data-rcrm]', () => { S.rc = ''; S.rcPrev = ''; reRc(); }); };
    wireRc();
    on('[data-rc]', async (b) => { const u = await signedUrl('accounts-files', b.dataset.rc); if (u) lightbox(u); else toast(L('rcFail'), true); });
    on('[data-rcadd]', async (b) => { const p = await takeReceipt(); if (p && await call('ruh_sa_receipt', { id: b.dataset.rcadd, receipt: p }, b)) { toast(L('saved')); await load(); } });
    // Parking
    on('[data-pkin]', async (b) => { const pl = pick('place'); if (!pl) return toast(L('pkPick'), true); if (await call('ruh_sa_park', { act: 'in', user: S.d.u, place: pl }, b)) { toast(L('saved')); S.pkPlace = ''; S.rc = ''; await load(); } });
    on('[data-pkout]', async (b) => { const p = { act: 'out', user: S.d.u }; if (S.rc) p.receipt = S.rc; const r = await call('ruh_sa_park', p, b); if (r) { toast(L('pkSaved').replace('%v', M(r.amount))); S.rc = ''; await load(); } });
    on('[data-pkback]', async (b) => { for (const id of b.dataset.pkback.split(',')) { if (!(await call('ruh_sa_decide', { id, act: 'back' }, b))) break; } toast(L('saved')); await load(); });
    const pkAll = async (b, act, ids) => { if (await call('ruh_sa_bulk', { act, ids: ids.split(',').map((x) => 'e:' + x) }, b)) { toast(L('saved')); await load(); } };
    on('[data-pkok]', (b) => pkAll(b, 'ok', b.dataset.pkok)); on('[data-pkno]', (b) => pkAll(b, 'no', b.dataset.pkno));
    on('[data-pkcancel]', async (b) => { if (!(await sure(L('pkSure')))) return; if (await call('ruh_sa_park', { act: 'cancel', user: S.d.u }, b)) { S.rc = ''; await load(); } });
    on('[data-pkforgot]', () => { S.rc = ''; S.v = 'parkf'; draw(); scrollTo(0, 0); });
    // Work hours: start / end saved separately (an open session), the time auto-filled from the phone and editable
    on('[data-hstart]', async (b) => { if (await call('ruh_sa_clock', { act: 'in', user: S.d.u, date: val('[data-hdate]'), from: val('[data-hfrom]') }, b)) { toast(L('saved')); await load(); } });
    on('[data-hend]', async (b) => { const r = await call('ruh_sa_clock', { act: 'out', user: S.d.u, to: val('[data-hto]') }, b); if (r) { toast(r.hours != null ? L('hSaved').replace('%n', N(r.hours)) : L('saved')); await load(); } });
    on('[data-hcancel]', async (b) => { if (!(await sure(L('hCancelQ')))) return; if (await call('ruh_sa_clock', { act: 'cancel', user: S.d.u }, b)) { await load(); } });
    on('[data-hforgot]', () => { S.kind = 'hours'; S.edit = null; S.v = 'add'; draw(); scrollTo(0, 0); });
    on('[data-pksave]', async (b) => { const pl = pick('place'), f = val('[data-p="from"]'), t = val('[data-p="to"]'); if (!pl) return toast(L('pkPick'), true); if (!/^\d\d:\d\d$/.test(f) || !/^\d\d:\d\d$/.test(t) || f === t) return toast(L('tPick'), true);
      const p = { act: 'add', user: S.d.u, date: val('[data-p="date"]'), place: pl, from: f, to: t }; if (S.rc) p.receipt = S.rc; const r = await call('ruh_sa_park', p, b);
      if (r) { toast(L('pkSaved').replace('%v', M(r.amount))); S.rc = ''; S.pkPlace = ''; S.v = 'park'; await load(); scrollTo(0, 0); } });
    on('[data-pkplaces]', () => { S.pl = null; S.v = 'places'; draw(); scrollTo(0, 0); });
    on('[data-pledit]', (b) => { S.pl = places().find((x) => String(x.id) === b.dataset.pledit) || null; draw(); const i = $('[data-plform]'); if (i) i.scrollIntoView({ block: 'center' }); });
    on('[data-plsave]', async (b) => { const p = { name: String(($('[data-pl="name"]') || {}).value || '').trim(), per_hour: val('[data-pl="per_hour"]'), per_day: val('[data-pl="per_day"]') }; if (!numOk(p.per_hour) || !numOk(p.per_day)) return toast(L('num'), true);
      if (S.pl) { p.id = String(S.pl.id); p.active = pick('plon') !== 'false'; } if (await call('ruh_sa_place', p, b)) { toast(L('saved')); S.pl = null; await load(); } });
    // Car: the nightly reading, and a change to a saved reading
    on('[data-csave]', async (b) => { const km = val('[data-ckm]'); if (!km || !numOk(km)) return toast(L('num'), true); if (!(await jumpOk(km, val('[data-cdate]')))) return;
      if (await call('ruh_sa_add', { kind: 'odo', user: S.d.u, date: val('[data-cdate]'), from: val('[data-ctime]'), km }, b)) { toast(L('saved')); S.cdone = 'odo'; await load(); scrollTo(0, 0); } });
    on('[data-cdel]', async (b) => { if (!(await sure(L('bSureDel')))) return; const r = await call('ruh_sa_car_ask', { id: b.dataset.cdel, act: 'delete' }, b); if (r) { toast(r.asked ? L('bSent') : L('saved')); S.cdone = null; await load(); } });
    on('[data-cedit]', (b) => { S.cedit = b.dataset.cedit; S.v = 'care'; draw(); scrollTo(0, 0); });
    on('[data-cesave]', async (b) => { const p = { id: String(S.cedit) }; for (const k of ['km', 'amount', 'litres', 'rate']) { if ($(`[data-ce="${k}"]`)) { const v = val(`[data-ce="${k}"]`); if (!numOk(v)) return toast(L('num'), true); p[k] = v; } }
      if (!p.km) return toast(L('num'), true);
      const r = await call('ruh_sa_car_ask', p, b); if (r) { toast(r.asked ? L('bSent') : L('saved')); S.cedit = null; S.cdone = null; S.v = 'car'; await load(); scrollTo(0, 0); } });
    const reqDo = async (id, act, b) => { if (await call('ruh_sa_req', { id: String(id), act }, b)) { toast(L('saved')); await load(); } };
    on('[data-sbrok]', (b) => reqDo(b.dataset.sbrok, 'ok', b)); on('[data-sbrno]', (b) => reqDo(b.dataset.sbrno, 'no', b)); on('[data-sbrback]', (b) => reqDo(b.dataset.sbrback, 'back', b));
    const decide = async (id, act, b, reason) => { if (await call('ruh_sa_decide', { id: String(id), act, reason }, b)) { toast(L('saved')); await load(); } };
    on('[data-saok]', (b) => decide(b.dataset.saok, 'ok', b)); on('[data-saback]', async (b) => { if (!(await sure(L('delSure')))) return; decide(b.dataset.saback, 'back', b); });
    on('[data-sano]', (b) => { const r = window.prompt(L('why')); if (r === null) return; decide(b.dataset.sano, 'no', b, (r || '').trim()); });
    on('[data-sasetrep]', () => openReportViewer('sa-settle', rpc, { p_user: S.user || null }, 'con'));   // the settlement report: consolidated / detailed, actual and counted hours
    on('[data-sarep]', () => { S.v = 'rep'; S.rep = null; S.repF = ''; S.repT = ''; draw(); scrollTo(0, 0); loadRep(); });
    on('[data-reprun]', () => { S.repF = val('[data-rep="from"]'); S.repT = val('[data-rep="to"]'); loadRep(); });
    const loadRep = async () => { try { const r = await rpc('ruh_sa_report', { p: { from: S.repF || '', to: S.repT || '' } }); S.rep = r && r.ok !== false ? r : { ok: false, rows: [] }; if (r && r.ok === false) toast(msgOf(r), true); } catch (e) { S.rep = { ok: false, rows: [] }; toast(String((e && e.message) || e), true); } draw(); };
    on('[data-sacutsave]', async (b) => { const v = val('[data-sacut]'), a = val('[data-saaddp2]'); if (!numOk(v) || !numOk(a)) return toast(L('num'), true); if (await call('ruh_sa_cut', { user: S.d.u, value: v, add: a }, b)) { toast(L('saved')); await load(); } });
    on('[data-sarule]', () => { S.v = 'rule'; draw(); scrollTo(0, 0); });
    on('[data-sarsave]', async (b) => { const p = { user: S.d.u };
      for (const k of ['base_hours', 'base_amount', 'extra_rate', 'period_days', 'opening_loan']) { const v = val(`[data-r="${k}"]`); if (!numOk(v)) return toast(L('num'), true); p[k] = v; }
      for (const k of ['hours_on', 'basis', 'full_base', 'vehicle_on', 'active', 'settle_only']) p[k] = segv(k);
      p.short_by_extra = String(p.full_base === 'rate'); if (p.full_base === 'rate') p.full_base = 'false';   // a short day at the hourly rate (24 Dec 2026)
      if (await call('ruh_sa_rule', p, b)) { toast(L('saved')); S.v = 'home'; await load(); } });
    const askLook = async (extra, btn) => { const p = Object.assign({ upto: S.askUp }, extra || {}); try { const r = extra ? await save('ruh_sa_ask_settle', { p }, btn) : await rpc('ruh_sa_ask_settle', { p });
      if (r && r.ok === false) { toast(msgOf(r), true); return null; } S.ask = r; return r; } catch (e) { toast(String((e && e.message) || e), true); return null; } };
    on('[data-saask]', async () => { S.askUp = (S.ask && S.ask.ask && S.ask.ask.upto) || S.d.today; S.v = 'ask'; draw(); scrollTo(0, 0); if (await askLook()) draw(); });
    const au = $('[data-au]'); if (au) au.onchange = async () => { if (!au.value) return; S.askUp = au.value; if (await askLook()) draw(); };
    on('[data-aq]', async (b) => { S.askUp = b.dataset.aq; if (await askLook()) draw(); });
    on('[data-asend]', async (b) => { if (await askLook({ send: true }, b)) { toast(L('askSent')); S.v = 'home'; draw(); scrollTo(0, 0); } });
    on('[data-acancel]', async (b) => { if (await askLook({ cancel: true }, b)) { toast(L('saved')); S.v = 'home'; draw(); } });
    on('[data-sasettle]', () => { S.calc = null; S.v = 'settle'; draw(); scrollTo(0, 0); });
    const sp = (saveIt) => ({ user: S.d.u, upto: val('[data-su]'), cut: val('[data-sc]'), add: val('[data-sad]'), save: saveIt });
    const recalc = async () => { try { const r = await rpc('ruh_sa_settle', { p: sp(false) }); if (r && r.ok === false) return toast(msgOf(r), true); S.calc = r.calc; draw(); } catch (e) { toast(String((e && e.message) || e), true); } };
    on('[data-scarry]', () => { $('[data-sad]').value = ''; recalc(); }); on('[data-smove]', (b) => { $('[data-sad]').value = b.dataset.smove; $('[data-sc]').value = ''; recalc(); });
    on('[data-scalc]', () => { if (!numOk(val('[data-sc]')) || !numOk(val('[data-sad]'))) return toast(L('num'), true); recalc(); });
    on('[data-sclose]', async (b) => { if (!numOk(val('[data-sc]')) || !numOk(val('[data-sad]'))) return toast(L('num'), true); const p = sp(true); if (!(await sure(L('sureClose')))) return;
      const r = await call('ruh_sa_settle', p, b); if (r) { toast(L('saved')); S.v = 'home'; S.calc = null; await load(); const s = (S.d.past || [])[0]; if (s) slip(s); } });
    on('[data-saslip]', (b) => { const s = (S.d.past || []).find((x) => String(x.id) === b.dataset.saslip); if (s) slip(s); });
  }
  { const g = LS.json('ruh.sa.gosettle'); if (g && g.u && Date.now() - (Number(g.t) || 0) < 20000) { S.go = g; S.user = g.u; } }   // from Approvals: open this person's settle screen with the asked date
  draw(); load();
}
