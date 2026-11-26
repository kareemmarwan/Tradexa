# supabase/archive — مخطط المتجر القديم

تعريفات المتجر القديم (NEXORA AI-store) التي سبقت منصة Tradexa:
التطبيق الحالي لا يقرأ أي كائن منها.

| الملف | المحتوى |
|---|---|
| `0001_init.sql` | الأساس القديم: profiles + is_admin() (أُدمجت نواته في `ALL-IN-ONE.sql`) + جداول المتجر (categories/services/orders/payment_proofs/…) و buckets القديمة |
| `0002_cms.sql` | site_settings (أُدمجت في `ALL-IN-ONE.sql`) + site_content القديمة ببيانات NEXORA التجريبية |
| `0003_blog.sql` | `blog_posts` — مدونة المشروع السابق |

## إزالتها من قاعدة بيانات قائمة

نفّذ `supabase/migrations/0008_drop_legacy_store.sql` من SQL Editor.
السكربت idempotent وآمن للتكرار.

قبل التنفيذ: صدّر أي ملفات ما زالت في buckets القديمة
(`payment-proofs`, `service-covers`) — حذف الـ bucket يتيم الملفات.

## للمرجع التاريخي فقط

هذه الملفات غير مسموكة في أي مسار تثبيت. لا تُنفَّذ في المشاريع الجديدة.
