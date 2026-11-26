-- ============================================================
-- Tradexa — Trading account management platform
-- Full schema for a FRESH Supabase project. Run top-to-bottom once
-- in the SQL editor, or use `supabase db push` with the migrations
-- folder.
--
-- Includes: platform core (profiles / site_settings / helpers),
-- 0004 (trading tables), 0005 (RLS), 0006 (reports storage),
-- 0007 (default data).
--
-- The legacy AI-store schema (services/orders/blog) is NOT created
-- here. Its definitions live in supabase/archive/; existing
-- databases can remove it with migrations/0008_drop_legacy_store.sql.
-- ============================================================

-- ---------- Extensions ----------
create extension if not exists pgcrypto with schema extensions;

-- ---------- Enums ----------
do $$ begin
  create type public.user_role as enum ('customer', 'admin');
exception when duplicate_object then null; end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  business_name text,
  role public.user_role not null default 'customer',
  preferred_locale text,
  created_at timestamptz not null default now()
);

-- ---------- Helper functions ----------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, preferred_locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'preferred_locale', 'ar')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent role escalation from clients (admins use service role or SQL).
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role and not public.is_admin() then
      raise exception 'Changing role is not allowed';
    end if;
    -- users cannot change their own id
    if new.id is distinct from old.id then
      raise exception 'Changing id is not allowed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Generic updated_at toucher (used by site_settings).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Row Level Security: profiles ----------
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and role = 'customer');

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- site_settings (key-value pairs for general settings) ----------
create table if not exists public.site_settings (
  key text primary key,
  value_ar text not null default '',
  value_en text not null default '',
  updated_at timestamptz not null default now()
);

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "site_settings_select_public" on public.site_settings;
create policy "site_settings_select_public" on public.site_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_all" on public.site_settings;
create policy "site_settings_admin_all" on public.site_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- First admin bootstrap (run once in the SQL editor, after
-- registering your account from the site). The escalation guard
-- trigger must be disabled because auth.uid() is null there.
--   alter table public.profiles disable trigger profiles_prevent_role_escalation;
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'you@example.com');
--   alter table public.profiles enable trigger profiles_prevent_role_escalation;
-- ============================================================

-- >>> BEGIN 0004_trading_platform.sql
-- ============================================================
-- 0004 — Trading account management platform: core schema
-- ADDITIVE ONLY: does not drop or alter legacy (AI-store) tables.
-- Currency convention: USD only for phase 1 (documented).
-- Storage uses UTC timestamps; numbers use numeric (no floats).
-- ============================================================

-- ---------- Extensions ----------
create extension if not exists pgcrypto with schema extensions;

-- ---------- Enums ----------
do $$ begin
  create type public.management_fee_mode as enum ('fixed_monthly', 'performance', 'hybrid', 'custom');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.fee_period as enum ('monthly', 'quarterly', 'yearly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_frequency as enum ('weekly', 'biweekly', 'monthly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_request_status as enum ('pending', 'needs_info', 'approved', 'rejected', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('pending', 'active', 'paused', 'ended', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.trading_account_status as enum ('pending_setup', 'managed', 'paused', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_platform as enum ('mt4', 'mt5', 'ctrader', 'other', 'unknown');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.trade_side as enum ('buy', 'sell');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.instrument_category as enum ('metal', 'index', 'futures', 'forex', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.financial_entry_type as enum (
    'deposit', 'withdrawal', 'management_fee', 'performance_fee',
    'subscription_fee', 'adjustment_credit', 'adjustment_debit', 'trade_result'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.withdrawal_status as enum (
    'pending', 'approved', 'processing', 'completed', 'rejected', 'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_period_type as enum ('weekly', 'monthly', 'quarterly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.review_status as enum ('pending', 'approved', 'hidden', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum ('open', 'pending', 'answered', 'closed');
exception when duplicate_object then null; end $$;

-- ---------- Human-readable number sequences ----------
create sequence if not exists public.subreq_seq start 1;
create sequence if not exists public.withdrawal_seq start 1;
create sequence if not exists public.ticket_seq start 1;

create or replace function public.next_seq_number(prefix text, seq regclass)
returns text
language sql
volatile
as $$
  select prefix || to_char(now(), 'YYYY') || '-' ||
         lpad(nextval(seq)::text, 6, '0')
$$;

create or replace function public.assign_request_number()
returns trigger
language plpgsql
as $$
begin
  new.request_number := public.next_seq_number('SR', 'public.subreq_seq');
  return new;
end;
$$;

create or replace function public.assign_withdrawal_number()
returns trigger
language plpgsql
as $$
begin
  new.request_number := public.next_seq_number('WD', 'public.withdrawal_seq');
  return new;
end;
$$;

create or replace function public.assign_ticket_number()
returns trigger
language plpgsql
as $$
begin
  new.ticket_number := public.next_seq_number('TK', 'public.ticket_seq');
  return new;
end;
$$;

-- ============================================================
-- management_plans — tiers of the single service
-- ============================================================
create table if not exists public.management_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text not null,
  description_ar text,
  description_en text,
  min_capital numeric(14,2) check (min_capital >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  fee_mode public.management_fee_mode not null default 'custom',
  management_fee_amount numeric(14,2) check (management_fee_amount is null or management_fee_amount >= 0),
  management_fee_period public.fee_period,
  performance_fee_pct numeric(5,2) check (performance_fee_pct is null or (performance_fee_pct >= 0 and performance_fee_pct <= 100)),
  report_frequency public.report_frequency,
  features_ar jsonb not null default '[]'::jsonb,
  features_en jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger management_plans_set_updated_at
  before update on public.management_plans
  for each row execute function public.set_updated_at();

-- ============================================================
-- subscription_requests — client asks, admin reviews
-- ============================================================
create table if not exists public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.management_plans (id),
  status public.subscription_request_status not null default 'pending',
  requested_capital numeric(14,2) check (requested_capital is null or requested_capital >= 0),
  capital_currency text not null default 'USD' check (capital_currency = 'USD'),
  broker_name text,
  account_platform public.account_platform,
  contact_phone text,
  contact_whatsapp text,
  notes text,
  admin_notes text,
  status_reason text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscription_requests_set_updated_at
  before update on public.subscription_requests
  for each row execute function public.set_updated_at();

drop trigger if exists subscription_requests_gen_number on public.subscription_requests;
create trigger subscription_requests_gen_number
  before insert on public.subscription_requests
  for each row
  when (new.request_number is null)
  execute function public.assign_request_number();

-- ============================================================
-- subscriptions — the activated engagement (snapshot of fees)
-- ============================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.management_plans (id),
  request_id uuid references public.subscription_requests (id) on delete set null,
  status public.subscription_status not null default 'pending',
  plan_name_ar text not null,
  plan_name_en text not null,
  fee_mode public.management_fee_mode not null default 'custom',
  management_fee_amount numeric(14,2) check (management_fee_amount is null or management_fee_amount >= 0),
  management_fee_period public.fee_period,
  performance_fee_pct numeric(5,2) check (performance_fee_pct is null or (performance_fee_pct >= 0 and performance_fee_pct <= 100)),
  fee_terms_ar text,
  fee_terms_en text,
  agreed_capital numeric(14,2) check (agreed_capital is null or agreed_capital >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  start_date date,
  end_date date,
  activated_at timestamptz,
  ended_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ============================================================
-- trading_accounts — broker account refs (NEVER trading passwords)
-- ============================================================
create table if not exists public.trading_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  broker_name text not null,
  account_ref text not null,
  account_type text not null default 'live' check (account_type in ('live', 'demo')),
  platform public.account_platform not null default 'unknown',
  currency text not null default 'USD' check (currency = 'USD'),
  instruments jsonb not null default '["XAUUSD","XAGUSD"]'::jsonb,
  status public.trading_account_status not null default 'pending_setup',
  linked_at timestamptz,
  activated_at timestamptz,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, account_ref)
);

create trigger trading_accounts_set_updated_at
  before update on public.trading_accounts
  for each row execute function public.set_updated_at();

-- ============================================================
-- instruments — informational catalog (specs vary per broker)
-- ============================================================
create table if not exists public.instruments (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique,
  name_ar text,
  name_en text,
  category public.instrument_category not null default 'metal',
  contract_specs jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================
-- trades — closed deals, admin-entered (manual source for phase 1)
-- ============================================================
create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  trading_account_id uuid not null references public.trading_accounts (id) on delete cascade,
  ticket_ref text,
  symbol text not null,
  side public.trade_side not null,
  volume numeric(12,2) not null check (volume > 0),
  opened_at timestamptz not null,
  closed_at timestamptz not null,
  open_price numeric(18,5),
  close_price numeric(18,5),
  pnl numeric(14,2) not null default 0,
  commission numeric(14,2) not null default 0,
  swap numeric(14,2) not null default 0,
  source text not null default 'manual',
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists trades_account_ticket_unique
  on public.trades (trading_account_id, ticket_ref)
  where ticket_ref is not null;

-- ============================================================
-- account_snapshots — daily balance/equity, admin-entered
-- ============================================================
create table if not exists public.account_snapshots (
  id uuid primary key default gen_random_uuid(),
  trading_account_id uuid not null references public.trading_accounts (id) on delete cascade,
  snapshot_date date not null,
  balance numeric(14,2) not null,
  equity numeric(14,2),
  floating_pnl numeric(14,2),
  source text not null default 'manual',
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (trading_account_id, snapshot_date)
);

-- ============================================================
-- financial_entries — immutable ledger (corrections = reversal entry)
-- No UPDATE / no DELETE ever (enforced by trigger, even for service role).
-- amount is always positive; direction carries the sign.
-- ============================================================
create table if not exists public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  trading_account_id uuid references public.trading_accounts (id) on delete set null,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  type public.financial_entry_type not null,
  direction text not null check (direction in ('credit', 'debit')),
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'USD' check (currency = 'USD'),
  reference text,
  notes text,
  related_entry_id uuid references public.financial_entries (id) on delete set null,
  withdrawal_request_id uuid references public.withdrawal_requests (id) on delete set null,
  trade_id uuid references public.trades (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  posted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists financial_entries_user_posted_idx
  on public.financial_entries (user_id, posted_at desc);
create index if not exists financial_entries_account_idx
  on public.financial_entries (trading_account_id, posted_at desc);

-- Immutability guard (applies to service role too):
create or replace function public.financial_entries_immutable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'financial_entries are immutable: insert a reversal entry instead of modifying history';
end;
$$;

drop trigger if exists financial_entries_no_update on public.financial_entries;
create trigger financial_entries_no_update
  before update on public.financial_entries
  for each row execute function public.financial_entries_immutable();

drop trigger if exists financial_entries_no_delete on public.financial_entries;
create trigger financial_entries_no_delete
  before delete on public.financial_entries
  for each row execute function public.financial_entries_immutable();

-- ============================================================
-- withdrawal_requests — coordination record; NOT an actual transfer
-- ============================================================
create table if not exists public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  trading_account_id uuid not null references public.trading_accounts (id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'USD' check (currency = 'USD'),
  method text not null default 'bank_transfer',
  destination_details text,
  status public.withdrawal_status not null default 'pending',
  status_reason text,
  client_notes text,
  admin_notes text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  processed_at timestamptz,
  completed_at timestamptz,
  completion_ref text,
  cancelled_at timestamptz,
  financial_entry_id uuid references public.financial_entries (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists withdrawal_requests_user_idx
  on public.withdrawal_requests (user_id, created_at desc);
create index if not exists withdrawal_requests_status_idx
  on public.withdrawal_requests (status);

drop trigger if exists withdrawal_requests_gen_number on public.withdrawal_requests;
create trigger withdrawal_requests_gen_number
  before insert on public.withdrawal_requests
  for each row
  when (new.request_number is null)
  execute function public.assign_withdrawal_number();

create trigger withdrawal_requests_set_updated_at
  before update on public.withdrawal_requests
  for each row execute function public.set_updated_at();

-- ============================================================
-- performance_reports — stored in private storage (signed URLs)
-- ============================================================
create table if not exists public.performance_reports (
  id uuid primary key default gen_random_uuid(),
  trading_account_id uuid not null references public.trading_accounts (id) on delete cascade,
  period_type public.report_period_type not null,
  period_start date not null,
  period_end date not null,
  title_ar text,
  title_en text,
  summary_ar text,
  summary_en text,
  metrics jsonb,
  file_path text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (trading_account_id, period_type, period_start)
);

-- ============================================================
-- reviews — approved-only public display; content locked after insert
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 5 and 1000),
  status public.review_status not null default 'pending',
  display_name text,
  admin_notes text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subscription_id)
);

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- Lock review content: nobody (incl. admins) may rewrite a published or
-- submitted review text; admins may only change status / display_name / notes.
create or replace function public.reviews_protect_content()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id is distinct from old.user_id
     or new.subscription_id is distinct from old.subscription_id
     or new.rating is distinct from old.rating
     or new.comment is distinct from old.comment then
    raise exception 'review content is immutable: reject or hide instead of editing';
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_protect_content_trigger on public.reviews;
create trigger reviews_protect_content_trigger
  before update on public.reviews
  for each row execute function public.reviews_protect_content();

-- ============================================================
-- support_tickets / support_messages
-- ============================================================
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null check (char_length(subject) between 3 and 200),
  status public.ticket_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger support_tickets_set_updated_at
  before update on public.support_tickets
  for each row execute function public.set_updated_at();

drop trigger if exists support_tickets_gen_number on public.support_tickets;
create trigger support_tickets_gen_number
  before insert on public.support_tickets
  for each row
  when (new.ticket_number is null)
  execute function public.assign_ticket_number();

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  is_admin boolean not null default false,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists support_messages_ticket_idx
  on public.support_messages (ticket_id, created_at);

-- ============================================================
-- notifications
-- ============================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_ar text not null,
  title_en text,
  body_ar text,
  body_en text,
  href text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);

-- ============================================================
-- audit_logs — append-only, service-role writes, admin reads
-- ============================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx
  on public.audit_logs (created_at desc);
create index if not exists audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id);

-- ============================================================
-- State-machine guards (DB level, applies to service role too)
-- ============================================================

-- subscription_requests: pending -> needs_info|approved|rejected|cancelled
--                        needs_info -> approved|rejected|cancelled
create or replace function public.subscription_requests_guard()
returns trigger
language plpgsql
as $$
declare
  allowed boolean;
begin
  if new.status = old.status then
    return new;
  end if;
  select (old.status = 'pending' and new.status in ('needs_info','approved','rejected','cancelled'))
      or (old.status = 'needs_info' and new.status in ('approved','rejected','cancelled'))
    into allowed;
  if not allowed then
    raise exception 'invalid subscription request transition: % -> %', old.status, new.status;
  end if;
  return new;
end;
$$;

drop trigger if exists subscription_requests_guard_trigger on public.subscription_requests;
create trigger subscription_requests_guard_trigger
  before update on public.subscription_requests
  for each row execute function public.subscription_requests_guard();

-- subscriptions: pending -> active|ended|cancelled ; active -> paused|ended ;
--                paused -> active|ended
create or replace function public.subscriptions_guard()
returns trigger
language plpgsql
as $$
declare
  allowed boolean;
begin
  if new.status = old.status then
    return new;
  end if;
  select (old.status = 'pending' and new.status in ('active','ended','cancelled'))
      or (old.status = 'active'  and new.status in ('paused','ended'))
      or (old.status = 'paused'  and new.status in ('active','ended'))
    into allowed;
  if not allowed then
    raise exception 'invalid subscription transition: % -> %', old.status, new.status;
  end if;
  -- terminal states timestamps
  if new.status in ('ended', 'cancelled') and new.ended_at is null then
    new.ended_at := now();
  end if;
  if new.status = 'active' and new.activated_at is null then
    new.activated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists subscriptions_guard_trigger on public.subscriptions;
create trigger subscriptions_guard_trigger
  before update on public.subscriptions
  for each row execute function public.subscriptions_guard();

-- withdrawal_requests:
--   pending    -> approved|rejected|cancelled
--   approved   -> processing|rejected
--   processing -> completed|rejected
--   terminal: completed|rejected|cancelled
create or replace function public.withdrawal_requests_guard()
returns trigger
language plpgsql
as $$
declare
  allowed boolean;
begin
  if new.status = old.status then
    return new;
  end if;
  select (old.status = 'pending'    and new.status in ('approved','rejected','cancelled'))
      or (old.status = 'approved'   and new.status in ('processing','rejected'))
      or (old.status = 'processing' and new.status in ('completed','rejected'))
    into allowed;
  if not allowed then
    raise exception 'invalid withdrawal transition: % -> %', old.status, new.status;
  end if;
  if new.status = 'completed' and coalesce(new.completion_ref, '') = '' then
    raise exception 'completion requires a real transfer reference (completion_ref)';
  end if;
  return new;
end;
$$;

drop trigger if exists withdrawal_requests_guard_trigger on public.withdrawal_requests;
create trigger withdrawal_requests_guard_trigger
  before update on public.withdrawal_requests
  for each row execute function public.withdrawal_requests_guard();

-- >>> END 0004_trading_platform.sql


-- >>> BEGIN 0005_rls_trading.sql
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

-- >>> END 0005_rls_trading.sql


-- >>> BEGIN 0006_storage_reports.sql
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

-- >>> END 0006_storage_reports.sql


-- >>> BEGIN 0007_seed_defaults.sql
-- ============================================================
-- 0007 — Default data (production-safe)
--  * Instruments: gold, silver + a few index CFDs (informational only;
--    contract specs vary per broker and are NOT used for estimation).
--  * site_settings: contact keys (blank until admin fills them).
--  * Plans are NOT seeded: fees/terms must be entered by the admin.
--    The landing page shows a "contact us" fallback while no plan
--    is active, instead of inventing numbers.
-- ============================================================

insert into public.instruments (symbol, name_ar, name_en, category, is_active)
values
  ('XAUUSD', 'الذهب / الدولار', 'Gold / US Dollar', 'metal', true),
  ('XAGUSD', 'الفضة / الدولار', 'Silver / US Dollar', 'metal', true),
  ('XAU',    'الذهب (سبوت)',    'Gold Spot', 'metal', true),
  ('XAG',    'الفضة (سبوت)',    'Silver Spot', 'metal', true)
on conflict (symbol) do nothing;

insert into public.site_settings (key, value_ar, value_en) values
  ('contact_email', '', ''),
  ('contact_phone', '', ''),
  ('contact_whatsapp', '', ''),
  ('footer_description', '', ''),
  ('brand_name', 'Tradexa', 'Tradexa')
on conflict (key) do nothing;

-- Remove legacy NEXORA-flavored defaults from older migration seeds so the
-- new platform does not display them (rows stay if already customized).
update public.site_settings
set value_ar = '', value_en = ''
where key = 'site_name' and value_ar = 'NEXORA';

-- >>> END 0007_seed_defaults.sql

