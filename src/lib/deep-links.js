/**
 * الروابط العميقة (Deep Links) بين الموقع واللانشر.
 * يتيح فتح محتوى الموقع داخل اللانشر إذا كان مثبتًا، مع fallback إلى صفحة الموقع المناسبة.
 * لا يعتمد على WebView: يستخدم روابط http/https وAndroid App Links.
 * @module lib/deep-links
 */

import { copyText } from './share.js';

/** نطاق الموقع الحالي (يُستدعى من خلال location). */
const SELF_ORIGIN = typeof location !== 'undefined' ? location.origin : '';

/** مسارات الموقع المقابلة لشاشات اللانشر. */
const SCREEN_MAP = {
  quran: 'quran',
  mushaf: 'quran',
  surah: 'quran',
  azkar: 'azkar',
  dhikr: 'azkar',
  prayer: 'prayer',
  "prayer-times": 'prayer',
  athan: 'prayer',
  qibla: 'qibla',
  hijri: 'calendar',
  calendar: 'calendar',
  radio: 'radio',
  reciters: 'radio',
  zakat: 'zakat',
  hadith: 'hadith',
  dua: 'dua',
  library: 'library',
  books: 'library',
};

/**
 * يستخرج اسم الشاشة المستهدفة من مسار الرابط.
 * @param {string} path
 * @returns {string | null}
 */
export function screenForPath(path) {
  const lower = path.toLowerCase();
  for (const [key, screen] of Object.entries(SCREEN_MAP)) {
    if (lower.includes(key)) return screen;
  }
  return null;
}

/**
 * يبني رابطًا لللانشر يفتح شاشة محددة.
 * الصيغة: https://islamic-library-green.vercel.app/{path}#launcher-screen={screen}
 * عندما يفتح اللانشر هذا الرابط عبر App Links، يقرئه MainActivity ويوجه إلى الشاشة المقابلة.
 * @param {string} path مسار الصفحة في الموقع
 * @param {string} [screen] اسم الشاشة في اللانشر (يُستخرج تلقائيًا إن لم يُعطى)
 * @returns {string}
 */
export function launcherLink(path, screen) {
  const url = path.startsWith('http') ? path : `${SELF_ORIGIN}${path}`;
  const s = screen || screenForPath(path) || 'home';
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}open_in=launcher&launcher_screen=${encodeURIComponent(s)}`;
}

/**
 * يبني رابطًا للموقع يُستخدم كنقطة دخول للمحتوى المشارك.
 * @param {string} path
 * @param {Object} [params]
 * @returns {string}
 */
export function siteLink(path, params) {
  const url = path.startsWith('http') ? path : `${SELF_ORIGIN}${path}`;
  if (!params || Object.keys(params).length === 0) return url;
  const qs = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return url.includes('?') ? `${url}&${qs}` : `${url}?${qs}`;
}

/**
 * يفتتح رابطًا في اللانشر إذا كان مثبتًا، وإلا يفتح صفحة الموقع في المتصفح.
 * يستخدم intent scheme لأندرويد مع fallback إلى الرابط العادي.
 * @param {string} url رابط المحتوى
 * @param {string} [fallback] رابط احتياطي (الموقع)
 */
export function openInLauncherOrSite(url, fallback) {
  const target = fallback || url;
  const launcherIntent = `intent://${new URL(url).host}${new URL(url).pathname}#Intent;scheme=https;package=com.sakina.launcher;S.browser_fallback_url=${encodeURIComponent(target)};end`;
  try {
    location.href = launcherIntent;
  } catch (_) {
    location.href = target;
  }
}

/**
 * ينسخ رابط محتوى مع إسناد مرجعي يحافظ على النص والمرجع الأصلي.
 * @param {string} title
 * @param {string} text
 * @param {string} url
 */
export async function shareContentLink(title, text, url) {
  const fullText = `${title}\n\n${text}\n${url}`;
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title, text: fullText, url });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyText(fullText)) ? 'copied' : 'cancelled';
}

/**
 * يعيد رابطًا ثابتًا (canonical) لآية محددة للتشارك بين الموقع واللانشر.
 * @param {number} surah
 * @param {number} ayah
 * @returns {string}
 */
export function ayahLink(surah, ayah) {
  return siteLink(`/30-quran-full.html`, { s: surah, a: ayah, open_in: 'launcher', launcher_screen: 'quran' });
}

/**
 * يعيد رابطًا ثابتًا لذكر محدد.
 * @param {string} section
 * @returns {string}
 */
export function adhkarLink(section) {
  return siteLink(`/25-azkar-shamila.html`, { section, open_in: 'launcher', launcher_screen: 'azkar' });
}

/**
 * يعيد رابطًا ثابتًا لمواقيت الصلاة.
 * @returns {string}
 */
export function prayerLink() {
  return siteLink(`/29-prayer-times.html`, { open_in: 'launcher', launcher_screen: 'prayer' });
}

/**
 * يعيد رابطًا ثابتًا لاتجاه القبلة.
 * @returns {string}
 */
export function qiblaLink() {
  return siteLink(`/22-qibla.html`, { open_in: 'launcher', launcher_screen: 'qibla' });
}

/**
 * يعيد رابطًا ثابتًا للتقويم الهجري.
 * @returns {string}
 */
export function hijriLink() {
  return siteLink(`/28-hijri.html`, { open_in: 'launcher', launcher_screen: 'calendar' });
}
