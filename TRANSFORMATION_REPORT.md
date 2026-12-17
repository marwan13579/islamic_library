# تقرير تحول المنظومة الرقمية — المكتبة الإسلامية

## ملخص تنفيذي

تم إنشاء فرع عمل مستقل `feat/unified-islamic-library` وإنشاء فرع استرجاع آمن `backup/pre-transformation-20261216` قبل التعديلات. لم يتم النشر إلى Production ولم تُنفذ عمليات دفع إلى GitHub.

المشروع الحالي هو موقع PWA عربي إسلامي، يحتوي على محرك بحث موحد وطبقة مزامنة محلية وAPK لانشر موجود مسبقًا باسم سكينة. لم يُعثر داخل المستودع على مشروع Android مصدرًا (Gradle/Kotlin/Java) أو Backend أو قاعدة بيانات أو لوحة إدارة علمية كاملة؛ لذلك كان تنفيذ التكامل الكامل للتطبيق والـBackend دون هذه المصادر ادعاءً غير ممكن تقنيًا.

## حالة المشاريع قبل العمل

- الموقع: HTML/CSS/JavaScript وES Modules وPWA؛ يعمل ويحتوي Quran، Athkar، prayer, zakat, library, search، offline.
- التخزين: localStorage وIndexedDB مع fallback.
- البحث: بحث محلي موحد مع corpora وBM25/TF-IDF وتقويم إملائي وعربية وتعاطي فئات.
- المزامنة: نماذج shared-config وsync وملفات استيراد/تصدير، لكن نقطة `/api/sync` غير موجودة حاليًا كخدمة backend في المستودع.
- اللانشر: ملف APK `sakina-launcher.apk` موجود، لكنه بلا مصدر قابل للتعديل أو Gradle project.
- التطبيق المستقل: لا يوجد مشروع Android مستقل منفصل؛ يوجد واجهة PWA داخل `src/app/app.html` وليس تطبيق Native.
- الإدارة: صفحة إعدادات/manaagement للمستخدم موجودة؛ ليست لوحة RBAC لمحتوى وقراءة وصلاحيات.
- لغات: مجموعة واسعة من ملفات i18n موجودة، مع دعم RTL/LTR على مستوي المحتوى.

## العمارة النهائية المعتمدة

المستوى المنفذ هو `Local-first PWA` بدون خادم إلزامي:

- الواجهة: Static HTML/PWA تحت نفس النطاق.
- بيانات مشتركة: `src/lib/shared-config.js`.
- مزامنة اختيارية: `src/lib/sync.js` مع endpoint قابل للتهيئة وoffline fallback.
- Deep Linking: `src/lib/deep-links.js` مع روابط الموقع وحزمة intent للـlauncher الموجود.
- مشاركة موحدة: `src/lib/share-integration.js` ومرجع الهوية الموحد `src/lib/brand.js`.
- بحث موحد: unified registry/corpora ومصادر داخلية ومحلية.
- Offline: Service Worker وIndexedDB وlocalStorage fallback.
- مصادقة: غير موجودة؛ المزامنة الحالية جهازية واختيارية ولا تجمع هوية شخصية.

## التعديلات المنفذة في هذا التحول

- توحيد اسم PWA الرسمي في Manifest إلى «المكتبة الإسلامية | Islamic Library» مع الحفاظ على أسماء الأداة القديمة لأغراض التوافق.
- إنشاء وحدة هوية مركزية `src/lib/brand.js` للاسم والهوية الموحدة.
- تحديث عناوين المشاركة لتستخدم الهوية الموحدة.
- إضافة وحدات المزامنة والـdeep-link والـshare إلى Service Worker shell وCache v47.
- إتاحة مشاركة آية المصحف عبر نموذج مشاركة موحد مع رابط ثابت إلى الآية.
- إضافة زر البحث ونافذة البحث الموحدة إلى `50-jannati.html`.
- إضافة زر رجوع إلى «المكتبة الإسلامية» في صفحة الإدارة.
- تحديث عنوان صفحة الإدارة ليستخدم الهوية الموحدة.
- إصلاح توليد معرّف الجهاز بحيث لا يُستدعى `crypto.randomUUID` بطريقة تفقد سياق الكائن.
- إصلاح حساب اتجاه بطاقة رفيق النور بإجبار RTL.
- رفع زر إعدادات رفيق النور فوق شريط التنقل لتجنب اعتراض النقر.
- إزالة مهلة البحث الداخلية التي كانت تلغي بحث المدوّدة البارد قبل اكتماله.
- جعل البحث ينتظر اكتمال تسجيل المصادر عند الصفحات غير الفهرس.
- تحسين توظيف الاستعلام الأولي في نافذة البحث عند فتحها.
- تطوير اختبارات الانحدار والتفاعلية للتعامل مع الاتصال البارد والبحث عبر الصفحات.

## ملفات رئيسية مضافة

- `src/lib/brand.js`
- `TRANSFORMATION_REPORT.md`

## ملفات رئيسية معدلة

- `manifest.webmanifest`
- `sw.js`
- `50-jannati.html`
- `manage.html`
- `30-quran-full.html`
- `src/lib/share-integration.js`
- `src/lib/shared-config.js`
- `src/components/search-modal.js`
- `noor-companion.js`
- `index.html`
- `scripts/search-check.mjs`
- `scripts/interaction-check.mjs`
- `tests/regression.test.js`
- `tests/search-coverage.test.js`

## التحقق والاختبارات

- `npm run check:all`: نجح بالكامل في مشروع الموقع.
- Standalone Android app: `assembleDebug` وUnit tests ناجحان.
- Sakina launcher: `assembleDebug` وUnit tests ناجحان بعد إصلاح أخطاء Kotlin وبيئة JDK17/SDK.
- Unit tests: 438 نجاحًا من 438.
- Syntax: 180 ملفًا JavaScript سليما.
- Service worker: تم التحقق من shell والـoffline.
- Browser smoke: نجح لجميع الصفحات التي يفحصها السكربت؛ Service Worker يتحكم في index وnoor وapp دون إنترنت.
- Live search: نجح لفظ الآية، سورة ورقم، معنى غريب، حصن المسلم، رقم الجزء، الأخطاء الإملائية والجمل الطويلة والفئات والفتح العميق.
- Noor companion: 59/59 نجاحًا.
- Interaction: نجح manifest وIndexedDB والتثبيت والإشعارات والتركيز وتبويبات التطبيق والبحث عبر الصفحات.
- Video library: نجحت مجموعة فحوص الصفحة والمفضلة والاتجاه والإتاحة.
- Daily hub: اجتازت جميع الفحوص، بما فيها دليل الجولة والأدوات الـ72 والتبديل للإنجليزية والاتجاه والوضع الليلي.
- Engage UI: اجتازت جميع الفحوص، بما فيها تنظيف القصاصات والتفاعلات والخلفية الليليّة.
- Build: نجح `npm run build` و`npm run build:pages`؛ وخرجت نسخة Preview في `dist/`.

## الأداء

لم توجد قياسات before/after موحدة قبل التحول حتى يمكن نسب تحسن رقمي موثوق. لا يُدعى تحسن Performance رقمي بهذا التقرير. الفحوص المحلية الحالية تراعي bundle، lazy loading، service worker caching وoffline. توجد موجة ملحوظة في حجم الصفحة `50-jannati.html` وبيانات Noor، لكنها خارج نطاق تعديل هذا التحول دون قياس شبكة حقيقية.

## الأمان والإتاحة وSEO

- تم اختبار تهريب XSS في حقل البحث ومنع التنفيذ.
- الروابط والمحتوى الإسلامي محفوظ بلا تعديل نصوص شرعية.
- لا توجد مفاتيح API أو أسرار في Frontend ضمن التغييرات المنفذة.
- لا توجد حسابات أو بيانات شخصية تُرسل افتراضيًا.
- رُفع RTL صراحةً في بطاقات Noor.
- تم الحفاظ على الروابط القديمة وSitemap وRobots.
- لم تُنفذ مراجعة أمنية احترافية مستقلة من مستوى Pentest؛ ولا يُمثل تمرير الاختبارات الدليل على خلو المنظومة بالكامل.

## نقاط غير المنفذة بسبب البنية الحالية

- لا يوجد Android source قابل للتعديل؛ بقي APK موجودًا فقط ولا أستطيع الادعاء بتجميع أو اختبار Native application جديد منه.
- لا يوجد Unified Account/Backend حقيقي حاليًا؛ المزامنة المحلية الأولية جاهزة ولكن نقطة API الحقيقية غير متوفرة.
- لا يوجد RBAC Admin Dashboard حقيقي، بل إدارة إعدادات المستخدم ومزامنته.
- لا يوجد نظام Deep Link صادر من مشروع Android؛ تم ربط الروابط عبر intent scheme وApp Links formatting قدر الإمكان مع APK package المعروف.
- لا توجد ترجمات شرعية آلية؛ ليس ضمن النطاق تغيير نصوص شرعية دون مراجعة بشرية.
- لم تتم مراجعة Copyright لكل المصادر الخارجية بشكل حوكمي كامل.
- لم يُنفذ نشر أو دفع Production.

## حالة المشكلات الإضافية

- تم إصلاح تنظيف عناصر القصاصات في Engage.
- تم إصلاح العرض الافتراضي العربي واتجاه RTL وحفظ Theme في الرفيق اليومي.
- تم إصلاح تغطية الأدوات والأقسام الـ72/6 في الجولة وتعتمد الآن على DOM الحقيقي.
- تم إصلاح تبديل اللغة أثناء فتح الجولة.

## التشغيل المحلي

```sh
npm ci
npm run build
npm run serve
```

افتح `http://localhost:8765/index.html`.

## توليد Preview

```sh
npm run build:pages
python3 -m http.server 8765 --directory dist
```

## النشر الآمن

لا تنشر مباشرةً من فرع التطوير. استخدم Preview أو Vercel preview deployment، ثم تحقق من:

1. الروابط القديمة وcanonical.
2. Service Worker CACHE_VERSION.
3. Offline loading.
4. البحث والـdeep links.
5. النوافذ وملفات i18n.
6. عدم إرسال بيانات حساب أو مزامنة بدون موافقة المستخدم.

تمت ترقية نسخة الإنتاج التالية بواسطة Vercel في 17 ديسمبر 2026:

- Production alias: https://islamic-library-green.vercel.app
- Deployment URL: https://islamic-library-2t7vvolib-abokhaled.vercel.app
- Homepage: HTTP 200
- Service Worker: HTTP 200
- Manifest: HTTP 200

لم تُنشأ تعليمات إنتاجية جديدة ولم تُغيّر روابط الصفحات القديمة.

## خطة المرحلة التالية الواقعية

1. استخراج أو استعادة مشروع Android المصدر لللانشر ومعرفتك بصلاحياته وWidget/Activity.
2. إنشاء نسخة Native Android مستقلة إذا رغب مالك المشروع، اعتمادًا على shared JSON/contracts لا WebView حصري.
3. إنشاء Backend بسيط موحد فقط عند وجود حاجة حقيقية للمزامنة/الحساب؛ استخدم HTTPS وvalidation وrate limits وaudit logs.
4. إضافة App Links assetlinks.json وملكية النطاقات بعد تأكيد package signing.
5. إضافة لوحة إدارة مركزية حقيقية مع RBAC ومراجعة محتوى وسجلات تدقيق وbackup.
6. توثيق الأدلة والحقوق لكل مصادر القرآن والحديث والتفسير والكتب قبل توسيع الفهرسة.
7. تشغيل قياس أداء before/after حقيقي على Production preview قبل الإصدار.
