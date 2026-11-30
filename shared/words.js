// Three languages for every Ruh app: English, Hindi, Bengali (Common Points §2). Each app adds its own words with addWords().
// Only the chosen language is shown. A missing word falls back to English, never to a blank.
import { LS } from './core.js';

const W = { en: {}, hi: {}, bn: {}, gu: {} }; // gu: Gujarati, for vendors
export function addWords(dict) { for (const l of Object.keys(W)) Object.assign(W[l], dict[l] || {}); }
let cur = ['en', 'hi', 'bn', 'gu'].includes(LS.get('ruh.lang')) ? LS.get('ruh.lang') : 'en';
export const lang = () => cur;
export function setLang(l) { cur = W[l] ? l : 'en'; LS.set('ruh.lang', cur); try { document.documentElement.lang = cur; } catch { } }
// Layer 3: words the Super Admin changed (core.words via ruh_app_config) win over the built-in ones.
let OVR = {};
export function setOverrides(o) { OVR = o || {}; }
export const over = (k) => (OVR[k] && (OVR[k][cur] ?? OVR[k].en)) ?? undefined;
/** one word lookup for every screen: L = pick(W) → L('save'); changed word first, then this screen's word, then English */
export const pick = (dict) => (k) => over(k) ?? (dict[cur] || dict.en)[k] ?? dict.en[k];
/** t('late', {n: 3}) -> "3 late"; {n} in the text is replaced. */
export function t(k, v) {
  let x = over(k) ?? W[cur][k] ?? W.en[k] ?? k;
  if (v) x = x.replace(/\{(\w+)\}/g, (m, n) => (v[n] ?? m));
  return x;
}
export const LANGS = [['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা']];
const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  bn: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
};
/** "29 Nov" in the person's language. */
export const dayMonth = (isoDate) => { if (!isoDate) return ''; const [, m, d] = isoDate.split('-'); return `${+d} ${(MONTHS[cur] || MONTHS.en)[+m - 1]}`; };

addWords({
  en: { home: 'Home', more: 'More', signOut: 'Sign out', language: 'Language', back: 'Back', search: 'Search', all: 'All', none: 'Nothing here.',
    live: 'Live', offline: 'No connection — showing saved data', updated: 'Updated', test: 'TEST — practice only. Nothing here changes the real app.',
    loading: 'Loading…', print: 'Print / PDF', close: 'Close', sure: 'Sure?', yes: 'Yes', no: 'No', pcs: 'pcs', days: 'days', building: 'This screen is being built.' },
  hi: { home: 'होम', more: 'और', signOut: 'साइन आउट', language: 'भाषा', back: 'वापस', search: 'खोजें', all: 'सब', none: 'यहाँ कुछ नहीं।',
    live: 'लाइव', offline: 'कनेक्शन नहीं — सेव डेटा दिख रहा है', updated: 'अपडेट', test: 'टेस्ट — सिर्फ़ अभ्यास। असली ऐप में कुछ नहीं बदलता।',
    loading: 'लोड हो रहा है…', print: 'प्रिंट / PDF', close: 'बंद करें', sure: 'पक्का?', yes: 'हाँ', no: 'नहीं', pcs: 'पीस', days: 'दिन', building: 'यह स्क्रीन बन रही है।' },
  bn: { home: 'হোম', more: 'আরও', signOut: 'সাইন আউট', language: 'ভাষা', back: 'ফিরে যান', search: 'খুঁজুন', all: 'সব', none: 'এখানে কিছু নেই।',
    live: 'লাইভ', offline: 'সংযোগ নেই — সেভ করা ডেটা দেখাচ্ছে', updated: 'আপডেট', test: 'টেস্ট — শুধু অনুশীলন। আসল অ্যাপে কিছু বদলায় না।',
    loading: 'লোড হচ্ছে…', print: 'প্রিন্ট / PDF', close: 'বন্ধ করুন', sure: 'নিশ্চিত?', yes: 'হ্যাঁ', no: 'না', pcs: 'পিস', days: 'দিন', building: 'এই স্ক্রিন তৈরি হচ্ছে।' },
});

// shell words (sign-in, home) — were in src/i18n until 30 Nov 2026
addWords({
  en: { app_pl: 'Price List', app_po: 'Purchase Order', app_production: 'Production', appName: 'Ruh', comingSoon: 'The new fast Ruh app is being built.', signIn: 'Sign in', username: 'Username', password: 'Password', keepSignedIn: 'Keep me signed in', save: 'Save', saved: 'Saved', live: 'Live', signOut: 'Sign out', teamPhone: 'Team phone (PIN)', back: 'Back', typePin: 'Type your PIN', hello: 'Hello', notYet: 'Your screens come here soon.', e_empty: 'Please type your username and password.', e_wrong: 'Wrong password.', e_wrongPin: 'Wrong PIN.', e_left: 'tries left', e_locked: 'Too many wrong tries. Please wait.', e_nouser: 'Name not found. Ask Ankit.', e_off: 'This name is switched off. Ask Ankit.', e_nopin: 'No PIN yet. Make it in the Production app.', e_server: 'No connection. Try again.' },
  hi: { app_pl: 'प्राइस लिस्ट', app_po: 'परचेज़ ऑर्डर', app_production: 'प्रोडक्शन', appName: 'रूह', comingSoon: 'नया तेज़ रूह ऐप बन रहा है।', signIn: 'साइन इन', username: 'यूज़रनेम', password: 'पासवर्ड', keepSignedIn: 'मुझे साइन इन रखें', save: 'सेव करें', saved: 'सेव हो गया', live: 'लाइव', signOut: 'साइन आउट', teamPhone: 'टीम फ़ोन (पिन)', back: 'वापस', typePin: 'अपना पिन लिखें', hello: 'नमस्ते', notYet: 'आपकी स्क्रीन जल्द यहाँ आएँगी।', e_empty: 'यूज़रनेम और पासवर्ड लिखें।', e_wrong: 'गलत पासवर्ड।', e_wrongPin: 'गलत पिन।', e_left: 'बार और', e_locked: 'बहुत बार गलत। थोड़ा रुकें।', e_nouser: 'नाम नहीं मिला। अंकित से पूछें।', e_off: 'यह नाम बंद है। अंकित से पूछें।', e_nopin: 'अभी पिन नहीं है। प्रोडक्शन ऐप में बनाएँ।', e_server: 'कनेक्शन नहीं है। फिर कोशिश करें।' },
  bn: { app_pl: 'প্রাইস লিস্ট', app_po: 'পারচেজ অর্ডার', app_production: 'প্রোডাকশন', appName: 'রুহ', comingSoon: 'নতুন দ্রুত রুহ অ্যাপ তৈরি হচ্ছে।', signIn: 'সাইন ইন', username: 'ইউজারনেম', password: 'পাসওয়ার্ড', keepSignedIn: 'আমাকে সাইন ইন রাখুন', save: 'সেভ করুন', saved: 'সেভ হয়েছে', live: 'লাইভ', signOut: 'সাইন আউট', teamPhone: 'টিম ফোন (পিন)', back: 'ফিরে যান', typePin: 'আপনার পিন লিখুন', hello: 'নমস্কার', notYet: 'আপনার স্ক্রিন শিগগির এখানে আসবে।', e_empty: 'ইউজারনেম আর পাসওয়ার্ড লিখুন।', e_wrong: 'ভুল পাসওয়ার্ড।', e_wrongPin: 'ভুল পিন।', e_left: 'বার বাকি', e_locked: 'অনেকবার ভুল। একটু অপেক্ষা করুন।', e_nouser: 'নাম পাওয়া যায়নি। অঙ্কিতকে জিজ্ঞেস করুন।', e_off: 'এই নাম বন্ধ আছে। অঙ্কিতকে জিজ্ঞেস করুন।', e_nopin: 'এখনও পিন নেই। প্রোডাকশন অ্যাপে বানান।', e_server: 'সংযোগ নেই। আবার চেষ্টা করুন।' },
  gu: { app_pl: 'પ્રાઇસ લિસ્ટ', app_po: 'પરચેઝ ઓર્ડર', app_production: 'પ્રોડક્શન', appName: 'રૂહ', comingSoon: 'નવી ઝડપી રૂહ ઍપ બની રહી છે.', signIn: 'સાઇન ઇન', username: 'યુઝરનેમ', password: 'પાસવર્ડ', keepSignedIn: 'મને સાઇન ઇન રાખો', save: 'સેવ કરો', saved: 'સેવ થયું', live: 'લાઇવ' }
});
