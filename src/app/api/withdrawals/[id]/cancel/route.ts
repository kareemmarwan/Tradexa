import type { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getApiUser, jsonError, jsonOk, handleApiError, limitScope, pgError } from '@/lib/api';
import { writeAudit, notifyUser } from '@/lib/audit';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'withdrawal-cancel').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const admin = createAdminClient();
    const { data: row } = await admin
      .from('withdrawal_requests')
      .select('id, user_id, status, request_number')
      .eq('id', params.id)
      .single();

    if (!row || row.user_id !== user.id) return jsonError('not_found', 404);
    if (row.status !== 'pending') return jsonError('not_cancellable', 409);

    const { error } = await admin
      .from('withdrawal_requests')
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', params.id);
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: user,
      action: 'withdrawal.cancel_by_client',
      entityType: 'withdrawal_request',
      entityId: params.id,
      details: { request_number: row.request_number },
    });

    await notifyUser({
      userId: user.id,
      titleAr: 'أُلغي طلب السحب',
      titleEn: 'Withdrawal cancelled',
      bodyAr: `ألغيت طلب السحب ${row.request_number ?? ''}.`,
      bodyEn: `You cancelled withdrawal ${row.request_number ?? ''}.`,
      href: '/dashboard/withdrawals',
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
