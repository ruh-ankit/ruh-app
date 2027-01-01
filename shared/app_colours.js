// APP COLOURS — the one list of Ruh's colours (Ankit 1 Jan 2027: "I want these to be fixed so that there is no discrepancy …
// Everybody fetches from there itself"). Each row names a value in shared/look.css; the shade itself is written ONLY there.
// This file holds what a colour is called, what it means and where it is used (with the link to that place).
// Shown in Ruh Central › App settings › App colours. No imports, so papers, tests and any app can read it.
// Row: [name in the values file, { en, hi, bn } name, { en, hi, bn } meaning, [[{ en, hi, bn } place, link or ''], …]]
const P = {
  every: { en: 'Every app', hi: 'हर ऐप', bn: 'সব অ্যাপ' }, first: { en: 'First page', hi: 'पहला पेज', bn: 'প্রথম পাতা' },
  papers: { en: 'All papers', hi: 'सभी काग़ज़', bn: 'সব কাগজ' }, screens: { en: 'Every screen', hi: 'हर स्क्रीन', bn: 'সব স্ক্রিন' },
  due: { en: 'Production · Due list', hi: 'प्रोडक्शन · ड्यू लिस्ट', bn: 'প্রোডাকশন · ডিউ লিস্ট' },
  pos: { en: 'Purchase · All POs', hi: 'परचेज़ · सभी PO', bn: 'পারচেজ · সব PO' },
  tasks: { en: 'Tasks · My day', hi: 'काम · मेरा दिन', bn: 'কাজ · আমার দিন' },
  appr: { en: 'Ruh Central · Approvals', hi: 'रूह सेंट्रल · मंज़ूरी', bn: 'রুহ সেন্ট্রাল · অনুমোদন' },
  parcels: { en: 'Parcels', hi: 'पार्सल', bn: 'পার্সেল' },
  slips: { en: 'Production · slips', hi: 'प्रोडक्शन · स्लिप', bn: 'প্রোডাকশন · স্লিপ' },
  slipPaper: { en: 'Printed slip', hi: 'छपी स्लिप', bn: 'ছাপা স্লিপ' },
  rcv: { en: 'Purchase · Receive', hi: 'परचेज़ · माल आया', bn: 'পারচেজ · মাল এল' },
  grnPaper: { en: 'Goods-received paper', hi: 'माल-प्राप्ति काग़ज़', bn: 'মাল-প্রাপ্তি কাগজ' },
};
export const APP_COLOURS = [
  { g: { en: 'Brand', hi: 'ब्रांड', bn: 'ব্র্যান্ড' }, rows: [
    ['--maroon', { en: 'Ruh green', hi: 'रूह हरा', bn: 'রুহ সবুজ' }, { en: 'Top bar, main buttons, headings', hi: 'ऊपर की पट्टी, मुख्य बटन, शीर्षक', bn: 'উপরের বার, প্রধান বোতাম, শিরোনাম' }, [[P.first, ''], [P.every, ''], [P.papers, '']]],
    ['--maroon-soft', { en: 'Soft Ruh green', hi: 'हल्का रूह हरा', bn: 'হালকা রুহ সবুজ' }, { en: 'The fill behind a Ruh green chip', hi: 'रूह हरे चिप के पीछे का रंग', bn: 'রুহ সবুজ চিপের পিছনের রং' }, [[P.every, '']]],
    ['--gold', { en: 'Gold', hi: 'सुनहरा', bn: 'সোনালি' }, { en: 'Lines, rings and counts. Never a signal.', hi: 'लाइन, घेरा और गिनती। कभी संकेत नहीं।', bn: 'লাইন, রিং ও গণনা। কখনও সংকেত নয়।' }, [[P.first, ''], [P.every, '']]],
    ['--gold-soft', { en: 'Soft gold', hi: 'हल्का सुनहरा', bn: 'হালকা সোনালি' }, { en: 'A plain chip or quiet button', hi: 'सादा चिप या हल्का बटन', bn: 'সাধারণ চিপ বা হালকা বোতাম' }, [[P.every, '']]],
  ] },
  { g: { en: 'Signals', hi: 'संकेत', bn: 'সংকেত' }, rows: [
    ['--red', { en: 'Red', hi: 'लाल', bn: 'লাল' }, { en: 'Late, wrong, delete', hi: 'लेट, ग़लत, हटाना', bn: 'দেরি, ভুল, মুছুন' }, [[P.due, 'production/due'], [P.pos, 'purchase/all'], [P.tasks, 'tasks']]],
    ['--red-soft', { en: 'Soft red', hi: 'हल्का लाल', bn: 'হালকা লাল' }, { en: 'The fill behind a red chip', hi: 'लाल चिप के पीछे का रंग', bn: 'লাল চিপের পিছনের রং' }, [[P.pos, 'purchase/all']]],
    ['--amber', { en: 'Amber', hi: 'एम्बर', bn: 'অ্যাম্বার' }, { en: 'Waiting, on hold, needs you', hi: 'इंतज़ार, रुका हुआ, आपका काम', bn: 'অপেক্ষা, আটকে, আপনার কাজ' }, [[P.appr, 'central/appr'], [P.pos, 'purchase/all']]],
    ['--amber-soft', { en: 'Soft amber', hi: 'हल्का एम्बर', bn: 'হালকা অ্যাম্বার' }, { en: 'The fill behind an amber chip', hi: 'एम्बर चिप के पीछे का रंग', bn: 'অ্যাম্বার চিপের পিছনের রং' }, [[P.pos, 'purchase/all']]],
    ['--green', { en: 'Green', hi: 'हरा', bn: 'সবুজ' }, { en: 'Done, received, all well', hi: 'हो गया, मिल गया, सब ठीक', bn: 'হয়েছে, পাওয়া গেছে, সব ঠিক' }, [[P.pos, 'purchase/all'], [P.parcels, 'parcels']]],
    ['--green-soft', { en: 'Soft green', hi: 'हल्का हरा', bn: 'হালকা সবুজ' }, { en: 'The fill behind a green chip', hi: 'हरे चिप के पीछे का रंग', bn: 'সবুজ চিপের পিছনের রং' }, [[P.pos, 'purchase/all']]],
  ] },
  { g: { en: 'Slips and goods papers', hi: 'स्लिप और माल के काग़ज़', bn: 'স্লিপ ও মালের কাগজ' }, rows: [
    ['--slip-bkc-give', { en: 'BKC give', hi: 'BKC देना', bn: 'BKC দেওয়া' }, { en: 'Band of the BKC give slip', hi: 'BKC देने की स्लिप की पट्टी', bn: 'BKC দেওয়ার স্লিপের ব্যান্ড' }, [[P.slips, 'production'], [P.slipPaper, '']]],
    ['--slip-skc-give', { en: 'SKC give', hi: 'SKC देना', bn: 'SKC দেওয়া' }, { en: 'Band of the SKC give slip', hi: 'SKC देने की स्लिप की पट्टी', bn: 'SKC দেওয়ার স্লিপের ব্যান্ড' }, [[P.slips, 'production'], [P.slipPaper, '']]],
    ['--slip-skc-give-soft', { en: 'Soft SKC give', hi: 'हल्का SKC देना', bn: 'হালকা SKC দেওয়া' }, { en: 'Total and size bands on the SKC give slip', hi: 'SKC देने की स्लिप पर टोटल और साइज़ की पट्टी', bn: 'SKC দেওয়ার স্লিপে মোট ও সাইজের ব্যান্ড' }, [[P.slipPaper, '']]],
    ['--slip-skc-recv', { en: 'SKC receive', hi: 'SKC वापसी', bn: 'SKC ফেরত' }, { en: 'Band of the SKC receive slip', hi: 'SKC वापसी की स्लिप की पट्टी', bn: 'SKC ফেরতের স্লিপের ব্যান্ড' }, [[P.slips, 'production'], [P.slipPaper, '']]],
    ['--slip-skc-recv-soft', { en: 'Soft SKC receive', hi: 'हल्का SKC वापसी', bn: 'হালকা SKC ফেরত' }, { en: 'Total and size bands on the SKC receive slip', hi: 'SKC वापसी की स्लिप पर टोटल और साइज़ की पट्टी', bn: 'SKC ফেরতের স্লিপে মোট ও সাইজের ব্যান্ড' }, [[P.slipPaper, '']]],
    ['--slip-grn', { en: 'Goods received (GRN)', hi: 'माल आया (GRN)', bn: 'মাল এল (GRN)' }, { en: 'Top line, title and table heading of the goods-received paper', hi: 'माल-प्राप्ति काग़ज़ की ऊपरी लाइन, शीर्षक और टेबल का सिर', bn: 'মাল-প্রাপ্তি কাগজের উপরের লাইন, শিরোনাম ও টেবিলের মাথা' }, [[P.rcv, 'purchase/rcv'], [P.grnPaper, '']]],
    ['--slip-grn-soft', { en: 'Soft goods received', hi: 'हल्का माल आया', bn: 'হালকা মাল এল' }, { en: 'Kept for soft bands on the goods-received paper', hi: 'माल-प्राप्ति काग़ज़ की हल्की पट्टी के लिए', bn: 'মাল-প্রাপ্তি কাগজের হালকা ব্যান্ডের জন্য' }, [[P.grnPaper, '']]],
  ] },
  { g: { en: 'Page', hi: 'पेज', bn: 'পাতা' }, rows: [
    ['--ivory', { en: 'Cream', hi: 'क्रीम', bn: 'ক্রিম' }, { en: 'The page. Words on Ruh green.', hi: 'पेज। रूह हरे पर लिखावट।', bn: 'পাতা। রুহ সবুজের উপর লেখা।' }, [[P.screens, '']]],
    ['--card', { en: 'White', hi: 'सफ़ेद', bn: 'সাদা' }, { en: 'Cards, boxes, paper', hi: 'कार्ड, बॉक्स, काग़ज़', bn: 'কার্ড, বক্স, কাগজ' }, [[P.screens, ''], [P.papers, '']]],
    ['--tint', { en: 'Sand', hi: 'रेत', bn: 'বালি' }, { en: 'A quiet band or an empty picture', hi: 'हल्की पट्टी या ख़ाली फोटो', bn: 'হালকা ব্যান্ড বা খালি ছবি' }, [[P.screens, '']]],
    ['--edge', { en: 'Line', hi: 'लाइन', bn: 'লাইন' }, { en: 'Every border, divider and table line', hi: 'हर बॉर्डर, डिवाइडर और टेबल लाइन', bn: 'সব বর্ডার, ডিভাইডার ও টেবিল লাইন' }, [[P.screens, ''], [P.papers, '']]],
  ] },
  { g: { en: 'Words', hi: 'लिखावट', bn: 'লেখা' }, rows: [
    ['--ink', { en: 'Ink', hi: 'स्याही', bn: 'কালি' }, { en: 'All main words and numbers', hi: 'सभी मुख्य शब्द और अंक', bn: 'সব প্রধান শব্দ ও সংখ্যা' }, [[P.screens, ''], [P.papers, '']]],
    ['--mute', { en: 'Grey', hi: 'स्लेटी', bn: 'ধূসর' }, { en: 'Second lines and labels', hi: 'दूसरी लाइन और लेबल', bn: 'দ্বিতীয় লাইন ও লেবেল' }, [[P.screens, ''], [P.papers, '']]],
    ['--faint', { en: 'Faint grey', hi: 'हल्का स्लेटी', bn: 'হালকা ধূসর' }, { en: 'Hints and zero values only', hi: 'सिर्फ़ संकेत और शून्य', bn: 'শুধু ইঙ্গিত ও শূন্য' }, [[P.screens, '']]],
  ] },
  { g: { en: 'Tags', hi: 'टैग', bn: 'ট্যাগ' }, rows: [
    ['--info', { en: 'Blue-grey', hi: 'नीला-स्लेटी', bn: 'নীল-ধূসর' }, { en: 'A plain information tag', hi: 'सादा जानकारी टैग', bn: 'সাধারণ তথ্য ট্যাগ' }, [[P.every, '']]],
    ['--info-soft', { en: 'Soft blue-grey', hi: 'हल्का नीला-स्लेटी', bn: 'হালকা নীল-ধূসর' }, { en: 'The fill behind a blue-grey tag', hi: 'नीले-स्लेटी टैग के पीछे का रंग', bn: 'নীল-ধূসর ট্যাগের পিছনের রং' }, [[P.every, '']]],
    ['--violet', { en: 'Violet', hi: 'बैंगनी', bn: 'বেগুনি' }, { en: 'A credit-note tag', hi: 'क्रेडिट नोट टैग', bn: 'ক্রেডিট নোট ট্যাগ' }, [[P.every, '']]],
    ['--violet-soft', { en: 'Soft violet', hi: 'हल्का बैंगनी', bn: 'হালকা বেগুনি' }, { en: 'The fill behind a violet tag', hi: 'बैंगनी टैग के पीछे का रंग', bn: 'বেগুনি ট্যাগের পিছনের রং' }, [[P.every, '']]],
  ] },
];
