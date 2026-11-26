-- ============================================================
-- seed_dev.sql — DEV/STAGING ONLY. Never run against production.
-- Creates one demo plan (inactive until admin activates) and a
-- demo client with sample trading data so the dashboards can be
-- verified locally.
--
-- How to use:
--   1) Register a user from the app (or auth.users directly) with
--      email demo@tradexa.test — replace the UUID lookup below.
--   2) Run this file in the SQL editor.
--   3) To view the admin dashboard, promote the user:
--        alter table public.profiles disable trigger profiles_prevent_role_escalation;
--        update public.profiles set role = 'admin'
--          where id = (select id from auth.users where email = 'YOUR_EMAIL');
--        alter table public.profiles enable trigger profiles_prevent_role_escalation;
-- ============================================================

-- ---------- Demo plan (inactive by default) ----------
insert into public.management_plans
  (slug, name_ar, name_en, description_ar, description_en, min_capital,
   fee_mode, management_fee_amount, management_fee_period, report_frequency, is_active, is_featured, sort_order)
values
  ('demo-silver', 'خطة تجريبية — فضة', 'Demo Plan — Silver',
   'خطة تجريبية لأغراض التطوير فقط.', 'Development-only demo plan.',
   1000, 'fixed_monthly', 49, 'monthly', 'monthly', false, false, 1)
on conflict (slug) do nothing;

-- ---------- Demo data bound to the FIRST registered non-admin user ----------
do $$
declare
  demo_user uuid;
  sub_id uuid;
  acc_id uuid;
begin
  select id into demo_user from public.profiles where role = 'customer' order by created_at limit 1;
  if demo_user is null then
    raise notice 'No customer profile found — register a user first, then re-run.';
    return;
  end if;

  select id into sub_id from public.subscriptions where user_id = demo_user limit 1;
  if sub_id is null then
    insert into public.subscriptions
      (user_id, plan_id, status, plan_name_ar, plan_name_en, fee_mode,
       management_fee_amount, management_fee_period, agreed_capital, start_date, activated_at)
    values
      (demo_user, (select id from public.management_plans where slug = 'demo-silver'),
       'active', 'خطة تجريبية — فضة', 'Demo Plan — Silver', 'fixed_monthly',
       49, 'monthly', 1000, current_date - 60, now());
    sub_id := (select id from public.subscriptions where user_id = demo_user limit 1);
  end if;

  select id into acc_id from public.trading_accounts where user_id = demo_user limit 1;
  if acc_id is null then
    insert into public.trading_accounts
      (user_id, subscription_id, broker_name, account_ref, account_type,
       platform, currency, instruments, status, linked_at, activated_at, created_by)
    values
      (demo_user, sub_id, 'Demo Broker', '88' || lpad((floor(random()*899999)+100000)::text, 6, '0'),
       'live', 'mt5', 'USD', '["XAUUSD","XAGUSD"]', 'managed', now() - interval '60 days', now() - interval '55 days', demo_user);
    acc_id := (select id from public.trading_accounts where user_id = demo_user limit 1);

    -- snapshots (last 30 days, small fluctuation around 1k)
    insert into public.account_snapshots (trading_account_id, snapshot_date, balance, equity, floating_pnl, source)
    select acc_id,
           (current_date - g)::date,
           1000 + round((g * 0.8)::numeric, 2),
           1000 + round((g * 0.8)::numeric, 2) + round((random() - 0.4) * 20, 2),
           0, 'manual'
    from generate_series(30, 0, -1) g;

    -- a few closed trades (gold/silver)
    insert into public.trades
      (trading_account_id, ticket_ref, symbol, side, volume, opened_at, closed_at, open_price, close_price, pnl, commission, swap, created_by)
    values
      (acc_id, '100001', 'XAUUSD', 'buy',  0.10, now() - interval '29 days', now() - interval '29 days' + interval '3 hours', 2350.00, 2361.40, 114.00, 7.00, 1.20, demo_user),
      (acc_id, '100002', 'XAGUSD', 'sell', 0.50, now() - interval '22 days', now() - interval '22 days' + interval '5 hours', 28.400, 27.950, 22.50, 5.00, 0.80, demo_user),
      (acc_id, '100003', 'XAUUSD', 'sell', 0.10, now() - interval '15 days', now() - interval '15 days' + interval '2 hours', 2370.50, 2378.90, -84.00, 7.00, 1.10, demo_user),
      (acc_id, '100004', 'XAUUSD', 'buy',  0.20, now() - interval '8 days',  now() - interval '8 days'  + interval '4 hours', 2340.00, 2355.20, 304.00, 14.00, 2.40, demo_user);

    -- ledger: one deposit, one monthly fee, one small withdrawal completed
    insert into public.financial_entries
      (user_id, trading_account_id, subscription_id, type, direction, amount, currency, reference, notes, created_by)
    values
      (demo_user, acc_id, sub_id, 'deposit', 'credit', 1000.00, 'USD', 'WIRE-0001', 'Initial deposit (demo)', demo_user),
      (demo_user, acc_id, sub_id, 'management_fee', 'debit', 49.00, 'USD', 'FEE-M1', 'Monthly management fee (demo)', demo_user);

    with wd as (
      insert into public.withdrawal_requests
        (user_id, trading_account_id, amount, currency, method, destination_details, status,
         completed_at, completion_ref, reviewed_by, processed_at)
      values
        (demo_user, acc_id, 50.00, 'USD', 'bank_transfer', 'DEMO ****1234', 'completed',
         now() - interval '5 days', 'TRX-DEMO-777', demo_user, now() - interval '6 days')
      returning id, request_number
    )
    insert into public.financial_entries
      (user_id, trading_account_id, subscription_id, type, direction, amount, currency, reference, notes, withdrawal_request_id, created_by)
    select demo_user, acc_id, sub_id, 'withdrawal', 'debit', 50.00, 'USD', 'TRX-DEMO-777', 'Completed withdrawal (demo)', wd.id, demo_user
    from wd;

    raise notice 'Demo data created for user %', demo_user;
  else
    raise notice 'Demo account already exists — skipped.';
  end if;
end;
$$;
