import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type {
  AccountWithSubscription,
  AccountSnapshot,
  FinancialEntry,
  Notification,
  PerformanceReport,
  Review,
  SubscriptionWithPlan,
  SupportMessage,
  SupportTicket,
  Trade,
  WithdrawalWithAccount,
} from '@/types/database';

/* ============================================================
   Client dashboard data loaders.
   All queries run through the SSR client — RLS guarantees the
   client only ever reads their own rows, even if a route is hit
   directly. No admin client is used here.
   ============================================================ */

export const getMySubscription = cache(async (): Promise<SubscriptionWithPlan | null> => {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('subscriptions')
    .select('*, management_plans(slug, name_ar, name_en)')
    .eq('user_id', user.id)
    .in('status', ['pending', 'active', 'paused'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ?? null;
});

export const getMySubscriptions = cache(async (): Promise<SubscriptionWithPlan[]> => {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('subscriptions')
    .select('*, management_plans(slug, name_ar, name_en)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  return data ?? [];
});

export const getMyTradingAccounts = cache(async (): Promise<AccountWithSubscription[]> => {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('trading_accounts')
    .select('*, subscriptions(id, status, plan_name_ar, plan_name_en)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  return data ?? [];
});

export async function getAccountSnapshots(
  accountId: string,
  fromDate?: string
): Promise<AccountSnapshot[]> {
  const supabase = createClient();
  let query = supabase
    .from('account_snapshots')
    .select('*')
    .eq('trading_account_id', accountId)
    .order('snapshot_date');
  if (fromDate) query = query.gte('snapshot_date', fromDate);
  const { data } = await query;
  return data ?? [];
}

export async function getAccountTrades(accountId: string, fromDate?: string): Promise<Trade[]> {
  const supabase = createClient();
  let query = supabase
    .from('trades')
    .select('*')
    .eq('trading_account_id', accountId)
    .order('closed_at', { ascending: false })
    .limit(500);
  if (fromDate) query = query.gte('closed_at', fromDate);
  const { data } = await query;
  return data ?? [];
}

export async function getAccountFinancialEntries(
  accountId: string
): Promise<FinancialEntry[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('financial_entries')
    .select('*')
    .eq('trading_account_id', accountId)
    .order('posted_at', { ascending: false })
    .limit(500);
  return data ?? [];
}

export async function getMyFinancialEntries(): Promise<FinancialEntry[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('financial_entries')
    .select('*')
    .eq('user_id', user.id)
    .order('posted_at', { ascending: false })
    .limit(500);
  return data ?? [];
}

export async function getMyWithdrawals(): Promise<WithdrawalWithAccount[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('withdrawal_requests')
    .select('*, trading_accounts(broker_name, account_ref, currency)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getMySubscriptionRequests() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('subscription_requests')
    .select('*, management_plans(name_ar, name_en, id)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function getMyReviews(): Promise<Review[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('reviews')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function getMyTickets(): Promise<SupportTicket[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(100);
  return data ?? [];
}

export async function getTicketMessages(ticketId: string): Promise<SupportMessage[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('support_messages')
    .select('*')
    .eq('ticket_id', ticketId)
    .order('created_at');
  return data ?? [];
}

export async function getMyNotifications(): Promise<Notification[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function getAccountReports(accountId: string): Promise<PerformanceReport[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('performance_reports')
    .select('*')
    .eq('trading_account_id', accountId)
    .order('period_start', { ascending: false });
  return data ?? [];
}
