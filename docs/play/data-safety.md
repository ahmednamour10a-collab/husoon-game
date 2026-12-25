# نموذج Data safety (Google Play)

يخص النسخة التي فيها دخول Google. اللعب بلا حساب لا يرسل شيئاً.

## الأسئلة العامة
- Does your app collect or share any required user data types? **Yes**
- Is all user data encrypted in transit? **Yes**
- Account creation method: **OAuth** (Google)
- Delete account URL: https://ahmednamour10a-collab.github.io/thughur-al-mamalik/privacy.html#delete
- Can users request that some data be deleted without deleting the account? **No**
- Committed to Play Families Policy: **No** (not for children). Independent security review: **No**.

## أنواع البيانات
كلها: Collected = Yes · Shared = No · Ephemeral = No · Optional (المستخدم يختار).

| النوع | السبب |
|---|---|
| Personal info → Email address | App functionality, Account management |
| Personal info → Name | App functionality, Account management |
| Personal info → User IDs | App functionality, Account management |
| App activity → Other actions (تقدّم اللعبة) | App functionality |

غير مجموعة: الموقع، المال، الرسائل، الصور والملفات، الصوت، جهات الاتصال، التقويم، الصحة، تصفح الويب، أداء التطبيق والأعطال، معرّفات الجهاز أو الإعلانات.

لماذا Shared = No: Google (Firebase) مزوّد خدمة يعالج البيانات لحسابنا، وهذا مستثنى من تعريف المشاركة.

تقدير مني يُراجع عند التعبئة: عنوان IP ونوع الجهاز تجمعهما Firebase للأمان، وليس لهما نوع واضح في النموذج، فلم أعلنهما كنوع. هما مذكوران في سياسة الخصوصية.

## استبيانات مرتبطة
- Target audience: ١٣ سنة فأكثر.
- Ads: No. Purchases: No.
- Content rating: قتال استراتيجي بلا دم. صناديق عشوائية تُكسب باللعب ولا تُشترى. لا دردشة ولا تواصل بين اللاعبين.
