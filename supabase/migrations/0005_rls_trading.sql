-- ============================================================
-- 0005 — Row Level Security for the trading platform tables
-- Principles:
--   * Clients see only their own data (RLS, not app logic).
--   * Clients can NEVER write financial facts (balances, trades,
--     fees) or their subscription status.
--   * Admin checks come from server-side is_admin() (profiles.role),
--     never from user_metadata.
--   * Public tables expose published plans & approved reviews only.
-- ============================================================

alter table public.management_plans enable row level security;
alter table public.subscription_requests enable row level security;
alter table public.subscriptions enable row level security;
alter table public.trading_accounts enable row level security;
alter table public.instruments enable row level security;
alter table public.trades enable row level security;
alter table public.account_snapshots enable row level security;
alter table public.financial_entries enable row level security;
alter table public.withdrawal_requests enable row level security;
alter table public.performance_reports enable row level security;
alter table public.reviews enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- ---------- management_plans ----------
drop policy if exists "plans_select_active" on public.management_plans;
create policy "plans_select_active" on public.management_plans
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists "plans_admin_all" on public.management_plans;
create policy "plans_admin_all" on public.management_plans
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- subscription_requests ----------
drop policy if exists "subreq_select_own" on public.subscription_requests;
create policy "subreq_select_own" on public.subscription_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "subreq_insert_own" on public.subscription_requests;
create policy "subreq_insert_own" on public.subscription_requests
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "subreq_client_cancel" on public.subscription_requests;
create policy "subreq_client_cancel" on public.subscription_requests
  for update to authenticated
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status = 'cancelled');

drop policy if exists "subreq_admin_all" on public.subscription_requests;
create policy "subreq_admin_all" on public.subscription_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- subscriptions (client read-only) ----------
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "subscriptions_admin_all" on public.subscriptions;
create policy "subscriptions_admin_all" on public.subscriptions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- trading_accounts (client read-only) ----------
drop policy if exists "trading_accounts_select_own" on public.trading_accounts;
create policy "trading_accounts_select_own" on public.trading_accounts
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "trading_accounts_admin_all" on public.trading_accounts;
create policy "trading_accounts_admin_all" on public.trading_accounts
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- instruments ----------
drop policy if exists "instruments_select_active" on public.instruments;
create policy "instruments_select_active" on public.instruments
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists "instruments_admin_all" on public.instruments;
create policy "instruments_admin_all" on public.instruments
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- trades (client read-only via account ownership) ----------
drop policy if exists "trades_select_own" on public.trades;
create policy "trades_select_own" on public.trades
  for select to authenticated
  using (
    exists (
      select 1 from public.trading_accounts ta
      where ta.id = trades.trading_account_id and ta.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "trades_admin_all" on public.trades;
create policy "trades_admin_all" on public.trades
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- account_snapshots (client read-only) ----------
drop policy if exists "snapshots_select_own" on public.account_snapshots;
create policy "snapshots_select_own" on public.account_snapshots
  for select to authenticated
  using (
    exists (
      select 1 from public.trading_accounts ta
      where ta.id = account_snapshots.trading_account_id and ta.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "snapshots_admin_all" on public.account_snapshots;
create policy "snapshots_admin_all" on public.account_snapshots
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- financial_entries (client read-only; table fully immutable) ----------
drop policy if exists "financial_entries_select_own" on public.financial_entries;
create policy "financial_entries_select_own" on public.financial_entries
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- No insert policy: writes happen exclusively through the server
-- (service role) after admin authorization.

-- ---------- withdrawal_requests ----------
drop policy if exists "withdrawals_select_own" on public.withdrawal_requests;
create policy "withdrawals_select_own" on public.withdrawal_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "withdrawals_insert_own" on public.withdrawal_requests;
create policy "withdrawals_insert_own" on public.withdrawal_requests
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and financial_entry_id is null
  );

-- Client cancellation goes through the server (service role) so the
-- guard trigger and audit trail stay authoritative.

drop policy if exists "withdrawals_admin_all" on public.withdrawal_requests;
create policy "withdrawals_admin_all" on public.withdrawal_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- performance_reports (client read-only) ----------
drop policy if exists "reports_select_own" on public.performance_reports;
create policy "reports_select_own" on public.performance_reports
  for select to authenticated
  using (
    exists (
      select 1 from public.trading_accounts ta
      where ta.id = performance_reports.trading_account_id and ta.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "reports_admin_all" on public.performance_reports;
create policy "reports_admin_all" on public.performance_reports
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- reviews ----------
-- Owner reads own; public reads approved only; owner inserts while a real
-- engagement exists; only admins change status (content locked by trigger).
drop policy if exists "reviews_select_own" on public.reviews;
create policy "reviews_select_own" on public.reviews
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or status = 'approved');

drop policy if exists "reviews_select_approved_public" on public.reviews;
create policy "reviews_select_approved_public" on public.reviews
  for select to anon
  using (status = 'approved');

drop policy if exists "reviews_insert_own" on public.reviews;
create policy "reviews_insert_own" on public.reviews
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.subscriptions s
      where s.id = reviews.subscription_id
        and s.user_id = auth.uid()
        and s.status in ('active', 'paused', 'ended')
    )
  );

drop policy if exists "reviews_admin_all" on public.reviews;
create policy "reviews_admin_all" on public.reviews
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- support ----------
drop policy if exists "tickets_select_own" on public.support_tickets;
create policy "tickets_select_own" on public.support_tickets
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "tickets_insert_own" on public.support_tickets;
create policy "tickets_insert_own" on public.support_tickets
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'open');

drop policy if exists "tickets_admin_all" on public.support_tickets;
create policy "tickets_admin_all" on public.support_tickets
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "messages_select_participant" on public.support_messages;
create policy "messages_select_participant" on public.support_messages
  for select to authenticated
  using (
    sender_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.support_tickets st
      where st.id = support_messages.ticket_id and st.user_id = auth.uid()
    )
  );

drop policy if exists "messages_insert_own" on public.support_messages;
create policy "messages_insert_own" on public.support_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and is_admin = false
    and exists (
      select 1 from public.support_tickets st
      where st.id = support_messages.ticket_id
        and st.user_id = auth.uid()
        and st.status in ('open', 'pending', 'answered')
    )
  );

drop policy if exists "messages_insert_admin" on public.support_messages;
create policy "messages_insert_admin" on public.support_messages
  for insert to authenticated
  with check (
    public.is_admin()
    and sender_id = auth.uid()
    and is_admin = true
  );

-- ---------- notifications ----------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notifications_admin_all" on public.notifications;
create policy "notifications_admin_all" on public.notifications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- audit_logs ----------
drop policy if exists "audit_logs_select_admin" on public.audit_logs;
create policy "audit_logs_select_admin" on public.audit_logs
  for select to authenticated
  using (public.is_admin());

-- Writes go through service role only (no insert/update/delete policies).
