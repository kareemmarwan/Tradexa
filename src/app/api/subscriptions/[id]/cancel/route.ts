import type { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getApiUser, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';
import { writeAudit } from '@/lib/audit';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'subreq-cancel').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const admin = createAdminClient();
    const { data: row } = await admin
      .from('subscription_requests')
      .select('id, user_id, status')
      .eq('id', params.id)
      .single();

    if (!row || row.user_id !== user.id) return jsonError('not_found', 404);
    if (row.status !== 'pending') return jsonError('not_cancellable', 409);

    const { error } = await admin
      .from('subscription_requests')
      .update({ status: 'cancelled' })
      .eq('id', params.id);
    if (error) throw error;

    await writeAudit({
      actor: user,
      action: 'subscription_request.cancel',
      entityType: 'subscription_request',
      entityId: params.id,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
