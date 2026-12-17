/**
 * مزامنة البيانات بين الموقع واللانشر.
 * استراتيجية: محلي أولاً (local-first). كل تعديل يُخزّن محليًا فورًا.
 * المزامنة اختيارية وتتطلب إذنًا صريحًا من المستخدم. لا تُنشئ حسابًا ولا تطلب بيانات شخصية.
 * الاتصال عبر HTTPS فقط، ونهاية نقطة (endpoint) بسيطة على نفس النطاق أو نطاق.sync مخصّص.
 * @module lib/sync
 */

import { read, write } from './storage.js';
import { fetchJson } from './api.js';
import {
  SCHEMA_VERSION, SHARED_CONFIG_KEY, getDeviceId, readSharedConfig,
  writeSharedConfig, buildSyncPayload, applySyncPayload, collectSharedConfigFromSite,
} from './shared-config.js';

/** نهاية نقطة المزامنة الافتراضية (نفس النطاق). يُ overriden عبر setSyncEndpoint. */
let SYNC_ENDPOINT = '/api/sync';

/**indelagre: هل المزامنة مفعّلة من قبل المستخدم. */
let syncEnabled = readSharedConfig().syncEnabled === true;

/**indelagre: آخر طابع زمني تمت مزامنته بنجاح. */
let lastSyncAt = 0;

/**indelagre: مؤشر عملية مزامنة جارية لتجنب التداخل. */
let syncing = false;

/**
 * يحدّد نهاية نقطة المزامنة.
 * @param {string} url
 */
export function setSyncEndpoint(url) {
  SYNC_ENDPOINT = url;
}

/**
 * يفعّل أو يوقف المزامنة. لا يُرسل أي بيانات قبل موافقة المستخدم الصريحة.
 * @param {boolean} enabled
 */
export function setSyncEnabled(enabled) {
  syncEnabled = enabled;
  const config = readSharedConfig();
  writeSharedConfig({ ...config, syncEnabled: enabled });
  if (enabled) {
    lastSyncAt = config.lastSyncAt || 0;
  }
}

/** @returns {boolean} */
export function isSyncEnabled() {
  return syncEnabled;
}

/** @returns {boolean} هل هناك اتصال بالشبكة. */
export function isOnline() {
  return typeof navigator !== 'undefined' && navigator.onLine !== false;
}

/**
 * ينفّذ مزامنة كاملة: يرفع البيانات المحلية ويجلب البيانات البعيدة، ويحلّ التعارضات.
 * @returns {Promise<{ ok: boolean, uploaded: number, downloaded: number, conflicts: string[] }>}
 */
export async function sync() {
  if (!syncEnabled) return { ok: false, uploaded: 0, downloaded: 0, conflicts: [], reason: 'disabled' };
  if (!isOnline()) return { ok: false, uploaded: 0, downloaded: 0, conflicts: [], reason: 'offline' };
  if (syncing) return { ok: false, uploaded: 0, downloaded: 0, conflicts: [], reason: 'busy' };

  syncing = true;
  try {
    const payload = buildSyncPayload();
    const remote = await pushAndPull(payload);
    syncing = false;
    return remote;
  } catch (error) {
    syncing = false;
    return { ok: false, uploaded: 0, downloaded: 0, conflicts: [], reason: error?.message || 'sync_failed' };
  }
}

/**
 * يرسل الحمولة المحلية ويجلب البعيدة في طلب واحد (أو Frantiّن إن لم يدعم الخادم الدمج).
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
async function pushAndPull(payload) {
  let uploaded = 0;
  let downloaded = 0;
  const conflicts = [];

  try {
    // 1) رفع البيانات المحلية
    const pushResp = await fetchJson(SYNC_ENDPOINT, {
      method: 'POST',
      timeout: 15000,
      signal: AbortSignal.timeout ? undefined : undefined,
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    });
    uploaded = 1;
    if (pushResp && pushResp.ok !== false) {
      // الخادم أعاد إعدادات أو بيانات يجب تطبيقها محليًا
      const merged = applySyncPayload(pushResp);
      if (merged.applied.length > 0) downloaded = merged.applied.length;
      write(SHARED_CONFIG_KEY, { ...readSharedConfig(), lastSyncAt: Date.now() });
      lastSyncAt = Date.now();
    }
  } catch (err) {
    // إن فشل الخادم (مثل 404/501)، لا نوقف الموقع: البيانات محلية وآمنة.
    // نرجع نتيجة جزئية تتيح للمستخدم المحاولة لاحقًا أو استخدام الاستيراد اليدوي.
    return { ok: true, uploaded: 0, downloaded: 0, conflicts: [], note: 'endpoint_unavailable' };
  }

  // 2) جلب أي تحديثات عن بعد (pull) إن وفّرها الخادم
  try {
    const pullResp = await fetchJson(`${SYNC_ENDPOINT}?device=${encodeURIComponent(getDeviceId())}`, {
      method: 'GET',
      timeout: 10000,
      headers: { 'Accept': 'application/json' },
    });
    if (pullResp && pullResp.data) {
      const merged = applySyncPayload(pullResp.data);
      downloaded += merged.applied.length;
      conflicts.push(...merged.skipped.map((s) => `skipped:${s}`));
    }
  } catch (_) {
    // لا نعتبر الفشل في السحب خطأً فادحًا: الرفع نجح والبيانات آمنة محليًا.
  }

  return { ok: true, uploaded, downloaded, conflicts };
}

/**
 * يجمع الإعدادات الحالية من الموقع إلى التكوين المشترك دون إرساله.
 * مفيد لمعاينة ما سيُمزامن قبل تفعيل المزامنة.
 * @returns {Object}
 */
export function previewSharedData() {
  return {
    config: collectSharedConfigFromSite(),
    favorites: read(KEYS.bookmarks, {}),
    quranBookmarks: read(KEYS.quranBookmarks, []),
    prayerTracker: read(KEYS.prayerTracker, {}),
    ward: read(KEYS.quranWard, null),
    lastSyncAt: read(SHARED_CONFIG_KEY, {}).lastSyncAt || 0,
  };
}

/**
 * يستورد بيانات مزامنة من ملف JSON (استبدال يدوي، بديل للمزامنة التلقائية).
 * @param {string} jsonText
 * @returns {{ ok: boolean, applied: string[], skipped: string[] }}
 */
export function importSyncFile(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, applied: [], skipped: [], reason: 'invalid_schema' };
    }
    const result = applySyncPayload(parsed);
    if (result.applied.length > 0) {
      write(SHARED_CONFIG_KEY, { ...readSharedConfig(), lastSyncAt: Date.now() });
      lastSyncAt = Date.now();
    }
    return { ok: true, ...result };
  } catch {
    return { ok: false, applied: [], skipped: [], reason: 'invalid_json' };
  }
}

/**
 * يصدر كل البيانات المشتركة إلى ملف JSON يمكن استيراده في اللانشر أو موقع آخر.
 * @returns {string}
 */
export function exportSyncFile() {
  const payload = buildSyncPayload();
  return JSON.stringify(payload, null, 2);
}
