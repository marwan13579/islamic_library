/**
 * الهوية الموحدة للمنصة والمنتجات الفرعية.
 * أسماء المشاريع القديمة تُحفظ لأغراض التوافق ولا تغيّر روابطها أو عناوينها التقنية.
 */
export const BRAND = Object.freeze({
  arName: 'المكتبة الإسلامية',
  enName: 'Islamic Library',
  fullArName: 'المكتبة الإسلامية | ISLAMIC LIBRARY',
  websiteSubtitle: 'منظومة المعرفة والخدمات الإسلامية',
  launcherLegacyName: 'سكينة',
  websiteLegacyName: 'نور الهدى',
});

export function brandedTitle(arTitle) {
  return `${arTitle ? `${arTitle} — ` : ''}${BRAND.arName}`;
}
