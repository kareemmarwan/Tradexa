# Tradexa — منصة إدارة حسابات التداول

منصة ثنائية اللغة (عربي/إنجليزي) لإدارة حسابات التداول المُدارة: العميل يطلب خطة إدارة، ويُنشئ له حساب تداول، ويتابع الأداء (اللقطات اليومية، الصفقات، السجل المالي) ويطلب السحوبات — مع لوحة إدارة كاملة تعمل من دون لمس الكود.

## التقنيات

- **Next.js 14** (App Router) + TypeScript (strict)
- **TailwindCSS** مع خصائص CSS منطقية (RTL/LTR)
- **Supabase** — Postgres + Auth + Storage + RLS
- **next-intl** — ترجمة مع `ar` (الافتراضية) و`en`
- **react-hook-form + zod** — التحقق من النماذج (مشترك بين العميل والخادم)
- **Playwright / Vitest** — اختبارات e2e / وحدات

## البنية

```
src/
  app/[locale]/
    (public)/        الصفحة الرئيسية + الصفحات القانونية
    (auth)/          تسجيل الدخول/الإنشاء/استعادة كلمة المرور
    (customer)/      لوحة العميل (الحسابات، الأداء، المالية، السحوبات، الدعم…)
    admin/           لوحة الإدارة الكاملة (14 صفحة)
  app/api/           26 مسار API (zod + rate-limit + حماية أدمن + audit)
  components/        مكونات الواجهة (ui / admin / dashboard / landing…)
  lib/
    data/            طبقة قراءة البيانات (Supabase)
    finance/         دوال مالية مركزية (المصدر الوحيد للحقيقة)
    validation/      مخططات zod (auth + منصة التداول + admin)
    supabase/        عملاء Supabase (server / public / admin service-role)
    auth/            جلسة المستخدم (requireUser / requireAdmin)
  messages/          ترجمات ar/en (تحقق: node scripts/check-msg-keys.js)
supabase/
  ALL-IN-ONE.sql     كل الجداول + RLS + التخزين في ملف واحد (نواة المنصة + 0004–0007)
  migrations/        ترحيلات مرقّمة (0004–0008 — 0008 يسقط مخطط المتجر القديم)
  archive/           أرشيف تاريخي لترحيلات المتجر القديم (0001–0003)
```

## التشغيل

### 1. قاعدة البيانات (Supabase)

1. أنشئ مشروع Supabase جديد.
2. من SQL Editor شغّل `supabase/ALL-IN-ONE.sql` (أو الترحيلات بالترتيب `0004` → `0008` للمشاريع الجديدة؛ ترحيلات المتجر القديم `0001–0003` محفوظة في `supabase/archive/`).
3. لبيانات تجريبية: `supabase/seed_dev.sql`.

### 2. متغيرات البيئة

انسخ `.env.example` إلى `.env.local` واملأ القيم:

```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

### 3. أول مدير

بعد تسجيل أول مستخدم من التطبيق، من SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

### 4. أوامر التطوير

```bash
npm run dev          # خادم التطوير (يستخدم .next-dev)
npm run build        # بناء الإنتاج
npm run start        # تشغيل الإنتاج
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # اختبارات vitest
npm run test:e2e     # اختبارات Playwright (يتطلب خادماً على :3000)
```

## ملاحظات معمارية

- **السجل المالي ثابت (append-only)**: التصحيح بقيود عكسية فقط — محمي في DB وفي الـ API.
- **آلات الحالة** (السحوبات/الاشتراكات) منعكسة في `src/lib/finance/index.ts` ومحمية بـ triggers في قاعدة البيانات.
- **كل كتابات الإدارة** تمر عبر `getApiAdmin()` (الدور من `profiles`، لا من metadata) وتُسجَّل في `audit_logs`.
- **بيانات الأداء يدوية**: اللقطات والصفقات يدخلها فريق الإدارة؛ لا يوجد اتصال بوسيط تداول.
- **لا بوابة دفع**: الرسوم والسحوبات تُدار خارج المنصة وتُسجَّل يدوياً في السجل المالي.
- **صفحات قانونية (الخصوصية/الشروط/المخاطر)** مسودات تحتاج مراجعة قانونية قبل الإطلاق.

## التوثيق المرتبط

- `supabase/README.md` — مخطط قاعدة البيانات والترحيلات.
- `DECISIONS.md` — القرارات المعمارية والافتراضات.
- `NEW_REPO_SETUP.md` — إعداد مستودع Git جديد بعد إغلاق المشروع القديم.
