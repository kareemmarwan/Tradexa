-- ============================================================
-- 0008 — Drop the retired AI-store schema (services/orders/blog)
--
-- For databases that still run the legacy store migrations
-- (0001-0003 in supabase/archive/). The trading platform never
-- reads these objects. Idempotent: safe to run more than once.
--
-- NOTE (storage): deleting the legacy bucket rows orphans any
-- files still uploaded under them. Export anything you need
-- from 'payment-proofs' and 'service-covers' BEFORE running.
-- ============================================================

-- ---------- Storage: legacy policies + buckets ----------
drop policy if exists "payment_proofs_owner_upload" on storage.objects;
drop policy if exists "payment_proofs_owner_read" on storage.objects;
drop policy if exists "service_covers_public_read" on storage.objects;
drop policy if exists "service_covers_admin_write" on storage.objects;

delete from storage.buckets where id in ('payment-proofs', 'service-covers');

-- ---------- Tables (FK-safe order) ----------
drop table if exists public.order_events cascade;
drop table if exists public.payment_proofs cascade;
drop table if exists public.order_items cascade;
drop table if exists public.orders cascade;
drop table if exists public.service_addons cascade;
drop table if exists public.services cascade;
drop table if exists public.categories cascade;
drop table if exists public.payment_methods cascade;
drop table if exists public.blog_posts cascade;
drop table if exists public.site_content cascade;

-- ---------- Sequences ----------
drop sequence if exists public.orders_seq;

-- ---------- Functions ----------
drop function if exists public.generate_order_number();

-- ---------- Enums ----------
drop type if exists public.price_type;
drop type if exists public.order_status;
drop type if exists public.payment_method_type;
drop type if exists public.payment_status;
drop type if exists public.proof_status;
