-- ============================================================
-- 0006 — Private storage bucket for performance reports.
-- Path convention: performance-reports/{trading_account_id}/{filename}
-- Clients read their own account reports via signed URLs
-- (generated server-side); admins manage via service role.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'performance-reports', 'performance-reports', false, 10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

drop policy if exists "reports_owner_read" on storage.objects;
create policy "reports_owner_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'performance-reports'
    and exists (
      select 1 from public.trading_accounts ta
      where ta.id::text = (storage.foldername(name))[1]
        and ta.user_id = auth.uid()
    )
  );

drop policy if exists "reports_admin_all" on storage.objects;
create policy "reports_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'performance-reports' and public.is_admin())
  with check (bucket_id = 'performance-reports' and public.is_admin());
