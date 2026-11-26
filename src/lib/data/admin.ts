import 'server-only';
import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  AccountSnapshot,
  AccountWithSubscription,
  AuditLog,
  FinancialEntry,
  ManagementPlan,
  Notification,
  PerformanceReport,
  Profile,
  ReportRequestDetails,
  Review,
  SubscriptionWithPlan,
  SupportTicket,
  Trade,
  WithdrawalWithAccount,
} from '@/types/database';

/* ============================================================
   Admin data loaders.
   Every caller must be behind requireAdmin(locale) — these use
   the service-role client which bypasses RLS.
   ============================================================ */

export async function getAdminOverview() {
  const admin = createAdminClient();
  const now = new Date();

  const [requests, subs, withdrawals, accounts, reviews, tickets, clients] = await Promise.all([
    admin.from('subscription_requests').select('id').eq('status', 'pending'),
    admin.from('subscriptions').select('id').eq('status', 'active'),
    admin
      .from('withdrawal_requests')
      .select('id')
      .in('status', ['pending', 'approved', 'processing']),
    admin.from('trading_accounts').select('id').in('status', ['managed']),
    admin.from('reviews').select('id').eq('status', 'pending'),
    admin.from('support_tickets').select('id').in('status', ['open', 'pending']),
    admin.from('profiles').select('id').eq('role', 'customer'),
  ]);

  return {
    pendingRequests: requests.count ?? requests.data?.length ?? 0,
    activeSubscriptions: subs.count ?? subs.data?.length ?? 0,
    pendingWithdrawals: withdrawals.count ?? withdrawals.data?.length ?? 0,
    managedAccounts: accounts.count ?? accounts.data?.length ?? 0,
    pendingReviews: reviews.count ?? reviews.data?.length ?? 0,
    openTickets: tickets.count ?? tickets.data?.length ?? 0,
    clients: clients.count ?? clients.data?.length ?? 0,
    generatedAt: now.toISOString(),
  };
}

export async function getAdminRequests(): Promise<ReportRequestDetails[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('subscription_requests')
    .select(
      '*, management_plans(id, name_ar, name_en, fee_mode, management_fee_amount, management_fee_period, performance_fee_pct, min_capital), profiles(id, full_name, phone, role)'
    )
    .order('created_at', { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getAdminSubscriptions(): Promise<SubscriptionWithPlan[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('subscriptions')
    .select('*, management_plans(slug, name_ar, name_en)')
    .order('created_at', { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function getAdminPlans(): Promise<ManagementPlan[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('management_plans')
    .select('*')
    .order('sort_order');
  return data ?? [];
}

export type AdminClient = Profile & { email: string | null };

export async function getAdminClients(): Promise<AdminClient[]> {
  const admin = createAdminClient();
  const [profiles, users] = await Promise.all([
    admin
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500),
    admin.auth.admin.listUsers({ perPage: 500 }),
  ]);
  const emails = new Map<string, string>();
  for (const user of users.data?.users ?? []) {
    if (user.email) emails.set(user.id, user.email);
  }
  return (profiles.data ?? []).map((p) => ({ ...p, email: emails.get(p.id) ?? null }));
}

export async function getAdminClientDetail(clientId: string) {
  const admin = createAdminClient();
  const [profile, authUser, subs, accounts, requests, entries] = await Promise.all([
    admin.from('profiles').select('*').eq('id', clientId).maybeSingle(),
    admin.auth.admin.getUserById(clientId),
    admin
      .from('subscriptions')
      .select('*, management_plans(name_ar, name_en)')
      .eq('user_id', clientId)
      .order('created_at', { ascending: false }),
    admin
      .from('trading_accounts')
      .select('*, subscriptions(plan_name_ar, plan_name_en, status)')
      .eq('user_id', clientId)
      .order('created_at', { ascending: false }),
    admin
      .from('subscription_requests')
      .select('*, management_plans(name_ar, name_en)')
      .eq('user_id', clientId)
      .order('created_at', { ascending: false })
      .limit(50),
    admin
      .from('financial_entries')
      .select('*')
      .eq('user_id', clientId)
      .order('posted_at', { ascending: false })
      .limit(100),
  ]);
  return {
    profile: profile.data
      ? ({ ...profile.data, email: authUser.data.user?.email ?? null } as AdminClient)
      : null,
    subscriptions: subs.data ?? [],
    accounts: accounts.data ?? [],
    requests: requests.data ?? [],
    entries: entries.data ?? [],
  };
}

export async function getAdminAccounts(): Promise<
  (AccountWithSubscription & { profiles: { full_name: string | null } | null })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('trading_accounts')
    .select(
      '*, subscriptions(id, status, plan_name_ar, plan_name_en), profiles(full_name)'
    )
    .order('created_at', { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function getAdminSnapshots(): Promise<
  (AccountSnapshot & { trading_accounts: { broker_name: string; account_ref: string } | null })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('account_snapshots')
    .select('*, trading_accounts(broker_name, account_ref)')
    .order('snapshot_date', { ascending: false })
    .limit(500);
  return data ?? [];
}

export async function getAdminTrades(): Promise<
  (Trade & { trading_accounts: { broker_name: string; account_ref: string } | null })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('trades')
    .select('*, trading_accounts(broker_name, account_ref)')
    .order('closed_at', { ascending: false })
    .limit(500);
  return data ?? [];
}

export async function getAdminEntries(): Promise<
  (FinancialEntry & { profiles: { full_name: string | null } | null })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('financial_entries')
    .select('*, profiles(full_name)')
    .order('posted_at', { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function getAdminWithdrawals(): Promise<WithdrawalWithAccount[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('withdrawal_requests')
    .select('*, trading_accounts(broker_name, account_ref, currency)')
    .order('created_at', { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function getAdminReports(): Promise<
  (PerformanceReport & {
    trading_accounts: { broker_name: string; account_ref: string; user_id: string } | null;
  })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('performance_reports')
    .select('*, trading_accounts(broker_name, account_ref, user_id)')
    .order('period_start', { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getAdminReviews(): Promise<
  (Review & {
    profiles: { full_name: string | null } | null;
    subscriptions: { plan_name_ar: string; plan_name_en: string } | null;
  })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('reviews')
    .select('*, profiles(full_name), subscriptions(plan_name_ar, plan_name_en)')
    .order('created_at', { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getAdminTickets(): Promise<
  (SupportTicket & { profiles: { full_name: string | null } | null })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('support_tickets')
    .select('*, profiles(full_name)')
    .order('updated_at', { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getAdminTicketDetail(ticketId: string) {
  const admin = createAdminClient();
  const [ticket, messages] = await Promise.all([
    admin
      .from('support_tickets')
      .select('*, profiles(full_name)')
      .eq('id', ticketId)
      .maybeSingle(),
    admin
      .from('support_messages')
      .select('*, profiles(full_name)')
      .eq('ticket_id', ticketId)
      .order('created_at'),
  ]);
  return { ticket: ticket.data ?? null, messages: messages.data ?? [] };
}

export async function getAdminNotifications(): Promise<
  (Notification & { profiles: { full_name: string | null } | null })[]
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('notifications')
    .select('*, profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(200);
  return data ?? [];
}

export const getAdminAuditLogs = cache(async (): Promise<AuditLog[]> => {
  const admin = createAdminClient();
  const { data } = await admin
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300);
  return data ?? [];
});
