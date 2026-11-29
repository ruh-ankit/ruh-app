// Three languages for every Ruh app: English, Hindi, Bengali (Common Points §2). Each app adds its own words with addWords().
// Only the chosen language is shown. A missing word falls back to English, never to a blank.
import { LS } from './core.js';

const W = { en: {}, hi: {}, bn: {} };
export function addWords(dict) { for (const l of Object.keys(W)) Object.assign(W[l], dict[l] || {}); }
let cur = ['en', 'hi', 'bn'].includes(LS.get('ruh.lang')) ? LS.get('ruh.lang') : 'en';
export const lang = () => cur;
export function setLang(l) { cur = W[l] ? l : 'en'; LS.set('ruh.lang', cur); try { document.documentElement.lang = cur; } catch { } }
/** t('late', {n: 3}) -> "3 late"; {n} in the text is replaced. */
export function t(k, v) {
  let x = W[cur][k] ?? W.en[k] ?? k;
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
export const dayMonth = (isoDate) => { if (!isoDate) return ''; const [, m, d] = isoDate.split('-'); return `${+d} ${MONTHS[cur][+m - 1]}`; };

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
