# Islamic Library — تقرير الفحص المعماري والمرحلة الأولى

## نطاق الفحص

تم فحص ثلاثة مشاريع فعلية موجودة في بيئة العمل:

1. الموقع PWA: `islamic_library`
2. التطبيق المستقل: `islamic-library-app`
3. اللانشر: `sakina-launcher`

لم يتم افتراض وجود Backend أو Database أو حساب قبل التحقق من الشيفرة.

## نقاط Git والاسترجاع

- موقع الويب: فرع `feat/unified-islamic-library` وفرع نسخة الاحتياط `backup/pre-transformation-20261216`.
- تطبيق Android: تم إنشاء Git baseline بفرع `feat/unified-islamic-library` ونسخة `backup/pre-transformation-20261217` عند غياب Git سابق.
- اللانشر: تم إنشاء فرع عمل `feat/unified-islamic-library` وفرع نسخ احتياطي `backup/pre-transformation-20261217`.

## حالة الموقع قبل وبعد المرحلة

الموقع منشور ويستخدم PWA وHTML وES Modules. يعتمد localStorage وIndexedDB ويحتوي Service Worker وOffline وJSON corpora. محرك البحث محلي بدون API ذكاء اصطناعي خارجي.

الخدمات المشتركة الموجودة:

- نموذج SharedConfig.
- مزامنة اختيارية مع endpoint قابل للتهيئة.
- Deep Links وApp Links لمعظم الصفحات.
- البحث الموحد وBM25/TF-IDF/تصحيح إملائي.
- Service Worker caching وoffline shell.

نقطة `/api/sync` غير موجودة كخدمة Backend حقيقية، لذا لا ينبغي الادعاء بأن مزامنة خادم منشورة تعمل حاليًا.

## حالة التطبيق المستقل

التطبيق Android Compose-native مستقل ويحتوي بالفعل على:

- Room وDataStore.
- Firebase Authentication وFirestore.
- المزامنة السحابية الاختيارية للمسجلين.
- الوضع الضيف 100٪ من دون حساب.
- البحث المحلي مع BM25 وTF-IDF وتوسيع استعلام وعربية وعامية.
- Quran/Hadith/library/adhkar/academy/kids/audio/settings/admin screens.
- Notifications وأجزاء Widget.
- Custom scheme وHTTPS App Links.

تم الحفاظ على Package ID لتجنب كسر التثبيت والتحديثات:

- `com.aistudio.islamiclibrary.qmrkzx`

تم توحيد اسم المورد الظاهر إلى «المكتبة الإسلامية» وإزالة تعليمات مفاتيح Gemini غير المستخدمة. لا توجد External AI API في منطق البحث.

تمت إضافة التعامل مع روابط الإنتاج الحالية:

- `https://islamic-library-green.vercel.app/30-quran-full.html?s=18&a=2`

مصححًا إلى شاشة السورة في التطبيق.

## حالة اللانشر

اللانشر Kotlin/Compose مستقل ويعمل كـHOME launcher ويحتوي:

- المصحف والتفسير والحفظ والورد.
- مواقيت الصلاة والقبلة والأذان والأذكار.
- الإذاعات والتنزيل والقرّاء.
- المفضلة والودجات ووضع التركيز وKiosk.
- نسخ احتياطي واستعادة وSharedPreferences.
- SharedConfig وSyncManager وDeepLinkHandler جهوية للتحرير.

تم إصلاح أخطاء Kotlin الحرجة في الإعدادات والـDeep Link ومزامنة SharedConfig، ونقل ملف الاختبار من خادم JDK غير متاح إلى ServerSocket قياسي.

تمت إزالة كلمة مرور keystore المضمّنة؛ الإصدار يحتاج متغيرات البيئة:

- `SAKINA_RELEASE_STORE_PASSWORD`
- `SAKINA_RELEASE_KEY_ALIAS`
- `SAKINA_RELEASE_KEY_PASSWORD`

لا يُنشأ Release APK قبل توفيرها.

## التحقق المنفذ

تمثّل النتائج التثبيتية التالية:

- standalone app: `assembleDebug` ناجح.
- standalone app unit tests: ناجح في Robolectric SDK 35.
- launcher: `assembleDebug` ناجح.
- launcher unit tests: ناجح.
- Gradle JDK: JDK17 محلي داخل مشروع اللانشر.
- Android SDK: تم ربطه بالمشروعين بواسطة `local.properties`.

لم تُختبر الوحدة على جهاز فعلي بعد، لذلك لا يُعلن أن إشعارات واتصال الموقع والـLauncher في أجهزة حقيقية نجحت إلا بعد جهاز/CI.

## العمارة المقترحة الفعلية

لا تُدمج المشاريع في تطبيق واحد أو Monorepo تعسفيًا؛ تُحافظ على مستودعات منفصلة مع عقد مشتركة:

- Shared brand contract.
- Shared sync schema v1.
- Shared deep-link route contract.
- Shared content manifest.
- Firebase Firestore كسحابة اختيارية للتطبيق المستقل عند الحاجة.
- API بسيط لاحق للموقع واللانشر فقط عند رغبة المزامنة الموحدة غير Firebase.

لا تجمع كل المزامنة بين Firebase وصيغة Web sync مكررة دون اعتماد واضح. المصدر النهائي للمزامنة يجب أن يُختار واحدًا من الطريقين، لا اثنين بالتناقض.

## Deep Links

الحالة الحالية:

- الموقع يستخدم روابط green domain مع launcher_screen وscreen parameters.
- اللانشر يعلن host الإنتاج في AndroidManifest ويحلل هذه المسارات.
- التطبيق المستقل يعلن الآن host الإنتاج وislamiclibrary.app ويحلل صفحات المصحف وquery parameter `s`.
- Asset Links الحالي للموقع يعلن اللانشر فقط بالـSHA256 المعروف؛ لا يُعلن التطبيق المستقل لأنه لا توجد بصمة release موثقة له في البيئة.

## المزامنة

الحالة:

- Firebase sync موجود فعليًا للتطبيق المستقل وهو محمي بالصلاحيات وuser ID.
- المزامنة في الموقع واللانشر تتوقع endpoint ونموذج JSON مشترك، لكن لا يوجد Backend منشور يؤمنها حاليًا.
- لا يجوز إطلاق المزامنة كسماح افتراضي؛ موجودة كميزة اختيارية أو Offline/Manual Export.

## الأمان

تمت إزالة كلمة مرور الـkeystore المضمّنة من build.gradle لللانشر. لا يزال الحاجة لتوفير بيئة توقيع خارجية قبل Release.

البنود المتبقية:

- مراجعة التوقيع والـsigning key للتطبيق المستقل واللانشر.
- عدم رفع `google-services.json` كسر أو `release.keystore` إذا كان مستودعًا عامًا.
- مراجعة Firestore rules فعليًا ضد اختبارات Emulator إن وُجدت بيئة Firebase.
- إضافة Asset Links بصمة إصدار التطبيق المستقل بعد تثبيت release fingerprint.
- عدم استخدام External AI API في البحث.

## ما يعمل وما لا يعمل

يعمل:

- build app وlauncher Debug.
- unit tests app وlauncher.
- core local search implementations.
- local storage and offline in Android projects.
- Deep Link parsing in app and launcher code.

لا يعمل أو غير مثبت:

- لا يوجد `/api/sync` backend منشور.
- لا يوجد حساب موحد يقود الموقع والـLauncher والتطبيق.
- لم تُختبر علامات App Links على جهاز فعلي أو Play Console.
- لم تُختبر الإشعارات والـlauncher behavior عبر جهاز فعلي.
- لم تُجرَ مقارنة بين سجلات Firebase وSharedPreferences لحل التعارض.

## المرحلة التالية المنفذة جزئيًا

تم تثبيت مزود المزامنة النهائي حسب البنية الحالية:

- التطبيق المستقل: Firebase Authentication + Firestore للمستخدم المسجل.
- الموقع واللانشر: local-first مع Export/Import وsync endpoint اختياري؛ لا يُطلب حساب ولا يُرسل شيء افتراضيًا.
- عقد schema مشترك v1 يوزع على جميع المشاريع.
- عناصر المزامنة تتضمن المفضلة والعلامات وتقدم القراءة والورد والأذكار والصلاة والراديو والكتب والأكاديمية.
- تعارض البيانات يستعمل آخر تعديل يربح حيث تتوفر timestamps.

## المرحلة الخامسة: Deep Linking موحد

تم إنشاء عقد deep-link v1 مشترك يشمل:

- روابط الموقع المنشورة القديمة.
- custom scheme للتطبيق المستقل.
- App Links لمضيف الإنتاج.
- مسارات المصحف والآية والأذكار والصلاة والقبلة والحديث والمكتبة والحساب والإعدادات والإدارة.

تمت زيادة اختبارات التطبيق واللانشر لهذه المسارات وإصلاح تصنيف `/reader.html` كمكتبة في اللانشر.

## التحقق النهائي للمرحلة التالية

تمت المرحلة التالية المنفذة فعليًا:

- عقد المزامنة v1 متطابق بين الموقع والتطبيق واللانشر.
- مزود Firebase مسجّل للتطبيق المستقل فقط وفق البنية الموجودة.
- استمرار محلي اختياري للموقع واللانشر مع حفظ إعداد تفعيل المزامنة.
- توسيع أنواع البيانات المشتركة لتشمل القراءة والورد والأذكار والصلاة والإذاعة والكتب والأكاديمية.
- تنظيف فحص المتصفح لاستبعاد مجلدات Build الداخليّة.
- `npm run check:all` نجح بالكامل بعد العقد والتنظيف.
- بناء واختبارات التطبيق المستقل نجحا.
- بناء واختبارات اللانشر نجحا.

ما لم يتحقق بعد:

- مزامنة مباشرة حية عبر الموقع واللانشر إلى Firebase أو Backend مشترك.
- تجارب cross-device فعلية مع حساب واحد.
- Play Store / signed release واختبار الجهاز الفعلي.

## خطة المرحلة التالية

1. تثبيت Android contract JSON مشترك في المستودعات الثلاثة.
2. تحديد مزود المزامنة النهائي: Firebase فقط أم API موحد للموقع والـLauncher.
3. توحيد package names وحفظ package IDs القديمة لتجنب فقد التثبيت.
4. توحيد أسماء المنتجات والشريط اللوني والتايبوغرافي في كل Android screen.
5. توثيق Deep Link resolver لكل المسارات القديمة الجديدة.
6. إنشاء Staging/backend فقط بعد قرار مزود المزامنة.
7. تشغيل جهاز emulator وphysical-device smoke tests للإشعارات والـlauncher والويدجت.
8. مراجعة التوقيع والأسرار وإطلاق نسخة Release بشهادة موثقة.
