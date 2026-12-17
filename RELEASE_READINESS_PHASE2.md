# Release Readiness — المرحلة التالية

## نتيجة Android Standalone

- Package: `com.aistudio.islamiclibrary.qmrkzx`
- Debug build: ناجح.
- Unit/Robolectric tests: ناجحة.
- Firebase: متكامل في الشيفرة للاختبار والتسجيل اختياريًا.
- الهوية الظاهرة: «المكتبة الإسلامية».
- Deep links الإنتاجية: تم ربط المضيف `islamic-library-green.vercel.app` وروابط custom scheme.
- App Links المؤكد بالكامل يتطلب fingerprint للتوقيع Release من متجري Play أو ملف .jks موثق.

### Release blockers

- لا يمكن تجميع APK release قبل توفير `KEYSTORE_PATH` و`STORE_PASSWORD` و`KEY_PASSWORD` بشكل آمن خارج المصدر.
- بصمة release key غير معرفة للـassetlinks.
- Play Store signed bundle needs Play App Signing upload key confirmation.
- لم تُختبر الإشعارات والـGoogle sign-in على جهاز فعلي.

## نتيجة Sakina Launcher

- Package: `com.sakina.launcher`.
- Debug build: ناجح.
- Unit tests: ناجحة، تشمل روابط المصحف والأذكار والصلاة والقبلة والحديث والمكتبة.
- الهوية الظاهرة: «المكتبة الإسلامية».
- Release keystore password removed from Gradle source.
- المتغيرات المطلوبة:
  - `SAKINA_RELEASE_STORE_PASSWORD`
  - `SAKINA_RELEASE_KEY_ALIAS`
  - `SAKINA_RELEASE_KEY_PASSWORD`
- الوضع كـLauncher وDevice Admin يحتاج اختبارًا على أجهزة فعليّة وسياسة Play خاصة قبل Release.
- بصمة التوقيع الحالية لم تُصادق على App Links؛ assetlinks موجود للمضيف فقط بناءً على fingerprint سابق معروف.

## أسرار الفحص

- لا توجد Gemini API key في المشروع المستقل حاليًا.
- لا توجد كلمة مرور keystore سكينة داخل build.gradle بعد التنظيف.
- لا يجب رفع keystore أو google-services.json إلى مستودع عام إذا كان المشروع عامًا؛ google-services.json أحيانًا ليس سرًا لكنه مرتبط بالمشروع ويجب حمايته حسب السياسات.
- `local.properties` قد يشير إلى SDK ويجب أن يبقى خارج Git عبر .gitignore.

## اختبارات التوقيع وعدم التوقيع

لا تُختبر الأسرار الحقيقية في Unit tests. Release build يجب أن يفشل بوضوح إن كانت متغيرات البيئة مفقودة، بدلاً من استخدام كلمة مرور افتراضية أو مفتاح مجهول.

## قرار مزود المزامنة

التطبيق المستقل: Firebase عند تسجيل دخول؛ guest mode local-only.
الموقع واللانشر: contract JSON مشترك، Offline-first، Export/Import وsync endpoint اختياري غير منشور.

لا يُعلن أن المزامنة عبر الأجهزة الثلاثة تعمل حية حتى يُربط الموقع واللانشر بمزود موحد وحساب واحد.

## خطة Release الواقعية

1. توليد مفتاح release جديد أو تأكيد مفتاح موجود في Play Console.
2. تخزين متغيرات التوقيع في CI Secrets وليس في Gradle أو README.
3. تثبيت AssetLinks fingerprint للموقع في `.well-known/assetlinks.json`.
4. اختبار Google Sign-In وFirestore rules في Emulator أو sandbox.
5. اختبار App Links وHome launcher وBattery optimization فعليًا.
6. تشغيل Signed Release داخليًا قبل staging أو production.
