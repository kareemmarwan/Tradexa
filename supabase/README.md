# Supabase — Tradexa

## المخطط (Schema)

| الملف | المحتوى |
|---|---|
| `migrations/0004_trading_platform.sql` | جداول الخدمة + enums + أرقام تسلسلية + حواجز الحالة + ثبات السجل المالي |
| `migrations/0005_rls_trading.sql` | سياسات RLS لكل جداول الخدمة |
| `migrations/0006_storage_reports.sql` | bucket خاص `performance-reports` + سياساته |
| `migrations/0007_seed_defaults.sql` | أدوات (ذهب/فضة) + مفاتيح الإعدادات الافتراضية |
| `migrations/0008_drop_legacy_store.sql` | **إسقاط مخطط المتجر القديم** من قواعد البيانات القائمة (idempotent) |
| `ALL-IN-ONE.sql` | كل ما يلزم لمشروع Supabase **جديد** — نواة المنصة (profiles/site_settings) + 0004–0007، بلا أي كائنات المتجر/المدونة القديمة |
| `seed_dev.sql` | **للتطوير فقط** — بيانات تجريبية لعميل عرضية |
| `archive/` | **أرشيف تاريخي** — ترحيلات المتجر القديم (0001–0003) قبل التقاعد؛ لا تُنفَّذ في المشاريع الجديدة |

## التطبيق على قاعدة بيانات جديدة

1. أنشئ مشروع Supabase جديد (أو استخدم قاعدة staging).
2. من SQL Editor نفّذ `ALL-IN-ONE.sql` مرة واحدة (أو `supabase link && supabase db push`).
3. التسجيل من التطبيق يعمل فورًا؛ عيّن أول مدير كما في الأسفل.

## التطبيق على قاعدة موجودة (تحويل)

نفّذ بالترتيب: `0004` ثم `0005` ثم `0006` ثم `0007` ثم `0008`.
`0008` يسقط جداول المتجر القديم (services/orders/blog) — صدّر أي ملفات
ما زالت في buckets القديمة قبل تنفيذه.

## إنشاء أول مدير (بأمان)

بعد تسجيل حسابك من التطبيق، في SQL Editor:

```sql
alter table public.profiles disable trigger profiles_prevent_role_escalation;
update public.profiles set role = 'admin'
  where id = (select id from auth.users where email = 'you@example.com');
alter table public.profiles enable trigger profiles_prevent_role_escalation;
```

لا توجد أي طريقة لمنح صلاحية مدير من الواجهة أو عبر user_metadata.

## قواعد أساسية مثبتة في القاعدة

- **السجل المالي `financial_entries` غير قابل للتعديل أو الحذف** (trigger يمسك حتى الـ service role) — التصحيح يتم بقييد عكسي `related_entry_id`.
- **انتقالات الحالة محمية** (طلب اشتراك / اشتراك / سحب) — أي انتقال غير معرف يُرفض.
- **إتمام السحب يتطلب `completion_ref`** (مرجع التحويل الفعلي).
- **نص التقييم مقفل** بعد إنشائه — الإدارة ترفض أو تخفي فقط.
- **RLS مفعل على كل الجداول**؛ العميل يرى بياناته فقط، والكتابة المالية للخادم حصرًا.
- `SUPABASE_SERVICE_ROLE_KEY` يُستخدم على الخادم فقط ولا يُرسل للمتصفح مطلقًا.
