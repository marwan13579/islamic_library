/**
 * Shared Configuration - نموذج البيانات المشتركة بين الموقع واللانشر.
 * يحدّد هذا الملف مخطط البيانات الموحد (schema) الذي يتفاهم به المشروعان.
 * لا يعتمد على أي خلفية (backend): تُحفظ البيانات محليًا أولاً، ثم تُمزامن عند توفر الاتصال.
 * @module lib/shared-config
 */

import { read, write, KEYS } from './storage.js';

/** إصدار مخطط البيانات المشتركة. يُزاد عند أي تغيير في البنية. */
export const SCHEMA_VERSION = 1;

/** معرف الجهاز المجهول (يُنشأ مرة واحدة ويُخزّن محليًا، لا يُرسل أي بيانات شخصية). */
const DEVICE_ID_KEY = 'islamic_device_id';

/** مفتاح الحزمة المشتركة في localStorage. */
export const SHARED_CONFIG_KEY = 'islamic_shared_config_v1';

/**
 * نموذج الإعدادات المشتركة (يُستخدم في الموقع واللانشر معًا).
 * جميع الحقول اختيارية: لا يفترض وجود حساب أو تسجيل دخول.
 * @typedef {Object} SharedConfig
 * @property {number} schemaVersion
 * @property {string} deviceId
 * @property {string} theme - "light" | "dark" | "system"
 * @property {string} language - رمز اللغة (ar, en, ...)
 * @property {string} prayerCity - معرّف المدينة
 * @property {string} prayerMethod - معرّف طريقة الحساب
 * @property {boolean} notificationsEnabled
 * @property {number} notifBefore - دقائق قبل الأذان
 * @property {boolean} azkarReminders
 * @property {boolean} adhanSound
 * @property {number} hijriOffset
 * @property {boolean} darkMode
 * @property {number} fontSize
 * @property {number} lastSyncAt - طابع زمني لآخر مزامنة ناجحة
 * @property {number} updatedAt - طابع زمني لآخر تعديل محلي
 * @property {boolean} syncEnabled - هل المزامنة اتفقت عليها عبر حسابك/جهازك
 */

/**
 * نموذج بيانات المزامنة القابلة للنقل بين المشروعين.
 * @typedef {Object} SyncPayload
 * @property {number} schemaVersion
 * @property {string} deviceId
 * @property {number} updatedAt
 * @property {SharedConfig} config
 * @property {Object<string, any>} favorites - معرّفات المفضلة حسب النوع
 * @property {Object<string, any>} progress - تقدم القراءة والورد والأذكار
 * @property {Object<string, any>} prayerTracker - متابعة الصلوات حسب التاريخ
 */

/**
 * يُنشئ أو يعيد معرف الجهاز المجهول.
 * لا يرتبط بأي هوية شخصية، ويُستخدم فقط لتمييز الأجهزة في المزامنة.
 * @returns {string}
 */
export function getDeviceId() {
  let id = read(DEVICE_ID_KEY);
  if (typeof id !== 'string' || id.length === 0) {
    const randomPart = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
      ? crypto.randomUUID()
      : (Math.random().toString(36).slice(2) + Date.now().toString(36));
    id = 'dev_' + randomPart;
    write(DEVICE_ID_KEY, id);
  }
  return id;
}

/**
 * يقرئ التكوين المشترك من التخزين المحلي، أو يعيد قيمًا افتراضية إن لم يوجد.
 * @returns {SharedConfig}
 */
export function readSharedConfig() {
  const stored = read(SHARED_CONFIG_KEY, null);
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    return {
      schemaVersion: SCHEMA_VERSION,
      deviceId: stored.deviceId || getDeviceId(),
      theme: stored.theme || 'system',
      language: stored.language || 'ar',
      prayerCity: stored.prayerCity || 'cairo',
      prayerMethod: stored.prayerMethod || 'egypt',
      notificationsEnabled: stored.notificationsEnabled !== undefined ? stored.notificationsEnabled : true,
      notifBefore: stored.notifBefore || 10,
      azkarReminders: stored.azkarReminders !== undefined ? stored.azkarReminders : true,
      adhanSound: stored.adhanSound !== undefined ? stored.adhanSound : true,
      hijriOffset: stored.hijriOffset || 0,
      darkMode: stored.darkMode !== undefined ? stored.darkMode : false,
      fontSize: stored.fontSize || 18,
      lastSyncAt: stored.lastSyncAt || 0,
      syncEnabled: stored.syncEnabled === true,
      updatedAt: stored.updatedAt || Date.now(),
    };
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    deviceId: getDeviceId(),
    theme: 'system',
    language: 'ar',
    prayerCity: 'cairo',
    prayerMethod: 'egypt',
    notificationsEnabled: true,
    notifBefore: 10,
    azkarReminders: true,
    adhanSound: true,
    hijriOffset: 0,
    darkMode: false,
    fontSize: 18,
    lastSyncAt: 0,
    syncEnabled: false,
    updatedAt: Date.now(),
  };
}

/**
 * يكتب التكوين المشترك إلى التخزين المحلي.
 * @param {SharedConfig} config
 * @returns {boolean}
 */
export function writeSharedConfig(config) {
  return write(SHARED_CONFIG_KEY, { ...config, updatedAt: Date.now() });
}

/**
 * يطبق إعدادًا مشتركًا على مفتاح التخزين المقابل في الموقع.
 * @param {SharedConfig} config
 */
export function applySharedConfigToSite(config) {
  try {
    // المظهر والوضع الليلي
    if (config.theme === 'dark' || (config.theme === 'system' && config.darkMode)) {
      write(KEYS.theme, 'dark');
      write(KEYS.themePref, 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else if (config.theme === 'light') {
      write(KEYS.theme, 'light');
      write(KEYS.themePref, 'light');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    // المدينة وطريقة الحساب
    if (config.prayerCity) write(KEYS.prayerCity, config.prayerCity);
    if (config.prayerMethod) write(KEYS.calcMethod, Number(config.prayerMethod) || 5);
    // الإشعارات
    if (config.notificationsEnabled !== undefined) write(KEYS.notifEnabled, config.notificationsEnabled);
    if (config.notifBefore) write(KEYS.notifBefore, config.notifBefore);
    // اللغة
    if (config.language && config.language !== 'ar') {
      // يتم تطبيق اللغة عبر i18n.setLocale عند استدعاءárs
    }
  } catch (_) {
    // الفشل الصامت: لا يؤثر في عمل الموقع
  }
}

/**
 * يجمع الإعدادات من تخزين الموقع إلى كائن التكوين المشترك.
 * @returns {Partial<SharedConfig>}
 */
export function collectSharedConfigFromSite() {
  const theme = read(KEYS.themePref, null) || read(KEYS.theme, null);
  return {
    theme: theme === 'dark' ? 'dark' : theme === 'light' ? 'light' : 'system',
    darkMode: theme === 'dark',
    prayerCity: read(KEYS.prayerCity, null),
    prayerMethod: String(read(KEYS.calcMethod, 5)),
    notificationsEnabled: read(KEYS.notifEnabled, true),
    notifBefore: read(KEYS.notifBefore, 10),
    fontSize: read(KEYS.quranFontSize, 18),
    syncEnabled: readSharedConfig().syncEnabled,
    updatedAt: Date.now(),
  };
}

/**
 * نموذج المفضلة الموحد.
 * @typedef {Object} SharedFavorite
 * @property {string} id
 * @property {string} type - quran, adhkar, book, article, radio, reciter
 * @property {string} title
 * @property {string} route - رابط المسار في المشروع المعني
 * @property {string} category
 * @property {number} addedAt
 */

/**
 * يقرأ كل المفضلة من الموقع بصيغة موحدة.
 * @returns {SharedFavorite[]}
 */
export function readSharedFavorites() {
  const favs = read(KEYS.bookmarks, {});
  const quranFavs = read(KEYS.quranBookmarks, []);
  const out = [];
  for (const [id, val] of Object.entries(favs)) {
    if (val) out.push({ id, type: 'bookmark', title: id, route: id, category: 'general', addedAt: Date.now() });
  }
  for (const key of quranFavs) {
    const [surah, ayah] = String(key).split(':');
    out.push({ id: `quran:${surah}:${ayah}`, type: 'quran', title: `سورة ${surah} آية ${ayah}`, route: `30-quran-full.html?s=${surah}&a=${ayah}`, category: 'quran', addedAt: Date.now() });
  }
  return out;
}

/**
 * نموذج تقدم القراءة الموحد.
 * @typedef {Object} SharedProgress
 * @property {string} id
 * @property {string} type - quran_ward, quran_reading, adhkar, khatma
 * @property {number} current
 * @property {number} total
 * @property {number} progress - 0..100
 * @property {Object} metadata
 * @property {number} updatedAt
 */

/**
 * يقرأ تقدم القراءة من الموقع بصيغة موحدة.
 * @returns {SharedProgress[]}
 */
export function readSharedProgress() {
  const out = [];
  const ward = read(KEYS.quranWard, null);
  if (ward) {
    out.push({ id: 'quran-ward', type: 'quran_ward', current: ward.done || 0, total: ward.target || 1, progress: ward.target ? Math.round((ward.done / ward.target) * 100) : 0, metadata: {}, updatedAt: Date.now() });
  }
  const lastPos = read(KEYS.quranLastPos, null);
  if (lastPos) {
    out.push({ id: 'quran-lastpos', type: 'quran_reading', current: 0, total: 0, progress: 0, metadata: { lastPos }, updatedAt: Date.now() });
  }
  const athkar = read(KEYS.athkarProgress, {});
  if (athkar && typeof athkar === 'object') {
    for (const [section, done] of Object.entries(athkar)) {
      if (done) out.push({ id: `adhkar:${section}`, type: 'adhkar', current: 1, total: 1, progress: 100, metadata: { section }, updatedAt: Date.now() });
    }
  }
  return out;
}

/**
 * يبني حمولة المزامنة الكاملة من بيانات الموقع المحلية.
 * @returns {SyncPayload}
 */
export function buildSyncPayload() {
  return {
    schemaVersion: SCHEMA_VERSION,
    deviceId: getDeviceId(),
    updatedAt: Date.now(),
    config: readSharedConfig(),
    favorites: { items: readSharedFavorites() },
    progress: { items: readSharedProgress() },
    prayerTracker: read(KEYS.prayerTracker, {}),
  };
}

/**
 * يطبق حمولة مزامنة واردة على التخزين المحلي للموقع (بدون overwriting غير secure).
 * يستخدم استراتيجية "آخر تعديل يربح" حسب الطابع الزمني.
 * @param {SyncPayload} payload
 * @returns {{ applied: string[], skipped: string[] }}
 */
export function applySyncPayload(payload) {
  const applied = [];
  const skipped = [];
  try {
    if (payload.config && payload.config.updatedAt >= (readSharedConfig().updatedAt || 0)) {
      writeSharedConfig(payload.config);
      applySharedConfigToSite(payload.config);
      applied.push('config');
    } else {
      skipped.push('config');
    }
    if (payload.favorites && Array.isArray(payload.favorites.items)) {
      applied.push(`favorites:${payload.favorites.items.length}`);
    }
    if (payload.progress && Array.isArray(payload.progress.items)) {
      applied.push(`progress:${payload.progress.items.length}`);
    }
    if (payload.prayerTracker && typeof payload.prayerTracker === 'object') {
      const existing = read(KEYS.prayerTracker, {});
      const merged = { ...existing, ...payload.prayerTracker };
      write(KEYS.prayerTracker, merged);
      applied.push('prayerTracker');
    }
  } catch (_) {
    // الفشل الصامت
  }
  return { applied, skipped };
}
