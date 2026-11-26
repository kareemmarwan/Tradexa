import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminSchemas } from '@/lib/validation';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  getApiAdmin,
  parseJson,
  jsonError,
  jsonOk,
  handleApiError,
  limitScope,
  pgError,
} from '@/lib/api';
import { writeAudit, notifyUser } from '@/lib/audit';

const schemas = createAdminSchemas();
const bodySchema = z.discriminatedUnion('action', schemas.withdrawalTransitionSchema.options);

const NOTIFY = {
  approve: { ar: 'اعتُمد طلب السحب وسيبدأ التنفيذ', en: 'Withdrawal approved — processing will start' },
  reject: { ar: 'رُفض طلب السحب', en: 'Withdrawal rejected' },
  processing: { ar: 'طلب السحب قيد المعالجة الآن', en: 'Withdrawal is being processed' },
  complete: { ar: 'اكتمل طلب السحب وتم التحويل', en: 'Withdrawal completed' },
} satisfies Record<string, { ar: string; en: string }>;

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-withdrawals').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, bodySchema);
    const admin = createAdminClient();

    const { data: wd } = await admin
      .from('withdrawal_requests')
      .select('id, user_id, status, request_number, amount, currency, trading_account_id')
      .eq('id', params.id)
      .single();
    if (!wd) return jsonError('not_found', 404);

    const now = new Date().toISOString();

    if (input.action === 'approve') {
      if (wd.status !== 'pending') return jsonError('invalid_transition', 409);
      const { error } = await admin
        .from('withdrawal_requests')
        .update({
          status: 'approved',
          admin_notes: input.adminNotes || null,
          reviewed_by: adminUser.id,
          reviewed_at: now,
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);
    } else if (input.action === 'reject') {
      const { error } = await admin
        .from('withdrawal_requests')
        .update({
          status: 'rejected',
          status_reason: input.statusReason,
          reviewed_by: adminUser.id,
          reviewed_at: now,
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);
    } else if (input.action === 'processing') {
      if (wd.status !== 'approved') return jsonError('invalid_transition', 409);
      const { error } = await admin
        .from('withdrawal_requests')
        .update({ status: 'processing', processed_at: now })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);
    } else {
      // complete — REQUIRES the actual transfer reference; creates the ledger entry.
      if (wd.status !== 'processing') return jsonError('invalid_transition', 409);
      if (wd.currency !== 'USD') return jsonError('currency_mismatch', 400);

      // Ledger entry first (immutable), then link it to the request.
      const { data: entry, error: entryError } = await admin
        .from('financial_entries')
        .insert({
          user_id: wd.user_id,
          trading_account_id: wd.trading_account_id,
          type: 'withdrawal',
          direction: 'debit',
          amount: wd.amount,
          currency: 'USD',
          reference: input.completionRef,
          notes: `completed withdrawal ${wd.request_number ?? ''}`.trim(),
          withdrawal_request_id: wd.id,
          created_by: adminUser.id,
        })
        .select('id')
        .single();
      if (entryError) return jsonError(pgError(entryError).message, 409);

      const { error } = await admin
        .from('withdrawal_requests')
        .update({
          status: 'completed',
          completion_ref: input.completionRef,
          completed_at: now,
          financial_entry_id: entry?.id ?? null,
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);
    }

    await notifyUser({
      userId: wd.user_id,
      titleAr: NOTIFY[input.action].ar,
      titleEn: NOTIFY[input.action].en,
      bodyAr: `طلب السحب ${wd.request_number ?? ''}`,
      bodyEn: `Withdrawal ${wd.request_number ?? ''}`,
      href: '/dashboard/withdrawals',
    });
    await writeAudit({
      actor: adminUser,
      action: `withdrawal.${input.action}`,
      entityType: 'withdrawal_request',
      entityId: params.id,
      details: {
        request_number: wd.request_number,
        from: wd.status,
        ...(input.action === 'complete' ? { completion_ref: input.completionRef } : {}),
      },
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
