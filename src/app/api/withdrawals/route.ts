import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createWithdrawalSchema } from '@/lib/validation';
import { getApiUser, parseJson, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';
import { notifyUser } from '@/lib/audit';

const bodySchema = z.object(createWithdrawalSchema().shape);

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'withdrawal-create').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const input = await parseJson(request, bodySchema);

    const supabase = createClient();
    // The account must belong to the user (RLS also enforces this).
    const { data: account } = await supabase
      .from('trading_accounts')
      .select('id, status, currency')
      .eq('id', input.tradingAccountId)
      .single();
    if (!account || account.status === 'closed') return jsonError('account_not_available', 400);

    // One open request per account at a time.
    const { data: open } = await supabase
      .from('withdrawal_requests')
      .select('id')
      .eq('trading_account_id', input.tradingAccountId)
      .in('status', ['pending', 'approved', 'processing'])
      .maybeSingle();
    if (open) return jsonError('withdrawal_already_open', 409);

    // No reliable "available balance" source in phase 1 — the admin
    // verifies amounts during review. We do NOT auto-approve.

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('withdrawal_requests')
      .insert({
        user_id: user.id,
        trading_account_id: input.tradingAccountId,
        amount: input.amount,
        currency: account.currency ?? 'USD',
        method: input.method,
        destination_details: input.destinationDetails,
        client_notes: input.clientNotes || null,
      })
      .select('id, request_number')
      .single();
    if (error) throw error;

    await notifyUser({
      userId: user.id,
      titleAr: 'استُلم طلب السحب',
      titleEn: 'Withdrawal request received',
      bodyAr: `طلب السحب ${data?.request_number ?? ''} قيد المراجعة.`,
      bodyEn: `Withdrawal ${data?.request_number ?? ''} is under review.`,
      href: '/dashboard/withdrawals',
    });

    return jsonOk({ id: data?.id, requestNumber: data?.request_number }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
