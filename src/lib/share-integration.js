/**
 * مشاركة المحتوى بين الموقع واللانشر.
 * يوفّر دوال لمشاركة الآيات والأذكار والكتب والمقالات مع روابط ثابتة
 * يمكن فتحها في المشروع الآخر إذا كان مثبتًا.
 * يحافظ على النصوص الدينية والمراجع دون تعديل.
 * @module lib/share-integration
 */

import { shareLinks, copyText } from './share.js';
import { ayahLink, adhkarLink, prayerLink, qiblaLink, hijriLink, launcherLink, siteLink, shareContentLink } from './deep-links.js';
import { BRAND } from './brand.js';

/**
 * يبني حمولة مشاركة لآية من القرآن.
 * @param {number} surah
 * @param {number} ayah
 * @param {string} text نص الآية
 * @param {string} surahName اسم السورة
 * @returns {{ title: string, text: string, url: string }}
 */
export function shareAyah(surah, ayah, text, surahName) {
  const url = ayahLink(surah, ayah);
  return {
    title: `${BRAND.arName} — سورة ${surahName}، الآية ${ayah}`,
    text: `${text}\n\n[سورة ${surahName} — الآية ${ayah}]\n${url}`,
    url,
  };
}

/**
 * يبني حمولة مشاركة لذكر محدد.
 * @param {string} section قسم الأذكار (صباح، مساء، نوم، إلخ)
 * @param {string} text نص الذكر
 * @param {string} title عنوان الذكر
 * @returns {{ title: string, text: string, url: string }}
 */
export function shareDhikr(section, text, title) {
  const url = adhkarLink(section);
  return {
    title: `${BRAND.arName} — ${title}`,
    text: `${text}\n\n${url}`,
    url,
  };
}

/**
 * يبني حمولة مشاركة لدعاء.
 * @param {string} text نص الدعاء
 * @param {string} ref المرجع
 * @param {string} title العنوان
 * @returns {{ title: string, text: string, url: string }}
 */
export function shareDua(text, ref, title) {
  const url = siteLink(`/25-azkar-shamila.html`, { open_in: 'launcher', launcher_screen: 'azkar' });
  return {
    title: `${BRAND.arName} — ${title}`,
    text: `${text}\n[${ref}]\n${url}`,
    url,
  };
}

/**
 * يبني حمولة مشاركة لكتاب أو مقال.
 * @param {string} title عنوان الكتاب/المقال
 * @param {string} url رابط الصفحة
 * @param {string} [category] فئة المحتوى
 * @returns {{ title: string, text: string, url: string }}
 */
export function shareBookOrArticle(title, url, category) {
  const fullUrl = siteLink(url, { open_in: 'launcher', launcher_screen: 'library' });
  return {
    title: `${BRAND.arName} — ${title}`,
    text: `${title}\n${category ? `التصنيف: ${category}\n` : ''}${fullUrl}`,
    url: fullUrl,
  };
}

/**
 * يبني حمولة مشاركة لرابط صفحة عامة.
 * @param {string} path مسار الصفحة في الموقع
 * @param {string} [title]
 * @returns {{ title: string, text: string, url: string }}
 */
export function sharePage(path, title) {
  const fullUrl = launcherLink(path);
  return {
    title: title || `${BRAND.fullArName}`,
    text: fullUrl,
    url: fullUrl,
  };
}

/**
 * يشارك مواقيت الصلاة الحالية.
 * @returns {{ title: string, text: string, url: string }}
 */
export function sharePrayerTimes() {
  const url = prayerLink();
  return {
    title: `${BRAND.arName} — مواقيت الصلاة`,
    text: `مواقيت الصلاة ليومك — افتحها في تطبيق سكينة أو على الموقع:\n${url}`,
    url,
  };
}

/**
 * يشارك اتجاه القبلة.
 * @param {number} bearing زاوية القبلة
 * @param {string} city اسم المدينة
 * @returns {{ title: string, text: string, url: string }}
 */
export function shareQibla(bearing, city) {
  const url = qiblaLink();
  return {
    title: `${BRAND.arName} — اتجاه القبلة`,
    text: `اتجاه القبلة من ${city}: ${Math.round(bearing)}°\n${url}`,
    url,
  };
}

/**
 * يشارك التقويم الهجري.
 * @param {string} hijriDate التاريخ الهجري
 * @returns {{ title: string, text: string, url: string }}
 */
export function shareHijri(hijriDate) {
  const url = hijriLink();
  return {
    title: `${BRAND.arName} — التقويم الهجري`,
    text: `التاريخ الهجري اليوم: ${hijriDate}\n${url}`,
    url,
  };
}

/**
 * يشارك أي عنصر محتوى عبر روابط المشاركة الجاهزة (واتساب، تليجرام، تويتر، نسخ).
 * @param {{ title: string, text: string, url: string }} payload
 * @returns {Promise<string>}
 */
export async function shareVia(payload) {
  const links = shareLinks(payload.text, payload.url);
  const message = `${payload.title}\n\n${payload.text}\n${payload.url}`;
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: payload.title, text: message, url: payload.url });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyText(message)) ? 'copied' : 'cancelled';
}

/**
 * يفتتح رابط محتوى في اللانشر إذا كان مثبتًا، وإلا في موقع الويب.
 * @param {string} url رابط المحتوى
 * @param {string} [fallback]
 */
export function openSharedContent(url, fallback) {
  const launcherIntent = `intent://${new URL(url).host}${new URL(url).pathname}#Intent;scheme=https;package=com.sakina.launcher;S.browser_fallback_url=${encodeURIComponent(fallback || url)};end`;
  try {
    location.href = launcherIntent;
  } catch (_) {
    location.href = fallback || url;
  }
}
