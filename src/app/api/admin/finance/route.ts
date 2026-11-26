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
import { writeAudit } from '@/lib/audit';

const schemas = createAdminSchemas();

const TYPE_DIRECTION = {
  deposit: 'credit',
  withdrawal: 'debit',
  management_fee: 'debit',
  performance_fee: 'debit',
  subscription_fee: 'debit',
  adjustment_credit: 'credit',
  adjustment_debit: 'debit',
  trade_result: 'credit',
} satisfies Record<string, 'credit' | 'debit'>;

const bodySchema = z.union([schemas.financialEntrySchema, schemas.reversalSchema]);

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'admin-finance').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, bodySchema);
    const admin = createAdminClient();

    /* ---------- Reversal entry ---------- */
    if ('originalEntryId' in input) {
      const { data: original } = await admin
        .from('financial_entries')
        .select('id, user_id, trading_account_id, subscription_id, type, direction, amount, currency, related_entry_id')
        .eq('id', input.originalEntryId)
        .single();
      if (!original) return jsonError('not_found', 404);
      if (original.related_entry_id) return jsonError('already_reversed', 409);

      const { data, error } = await admin
        .from('financial_entries')
        .insert({
          user_id: original.user_id,
          trading_account_id: original.trading_account_id,
          subscription_id: original.subscription_id,
          type: original.type,
          direction: original.direction === 'credit' ? 'debit' : 'credit',
          amount: original.amount,
          currency: original.currency,
          reference: 'REVERSAL',
          notes: input.notes || 'reversal of original entry',
          related_entry_id: original.id,
          created_by: adminUser.id,
        })
        .select('id')
        .single();
      if (error) return jsonError(pgError(error).message, 409);

      await writeAudit({
        actor: adminUser,
        action: 'financial_entry.reverse',
        entityType: 'financial_entry',
        entityId: data?.id,
        details: { original: original.id, amount: original.amount },
      });
      return jsonOk({ id: data?.id }, 201);
    }

    /* ---------- New entry ---------- */
    const { data, error } = await admin
      .from('financial_entries')
      .insert({
        user_id: input.userId,
        trading_account_id: input.tradingAccountId ?? null,
        subscription_id: input.subscriptionId ?? null,
        withdrawal_request_id: 'withdrawalRequestId' in input ? (input.withdrawalRequestId ?? null) : null,
        type: input.type,
        direction: TYPE_DIRECTION[input.type],
        amount: input.amount,
        currency: 'USD',
        reference: input.reference || null,
        notes: input.notes || null,
        created_by: adminUser.id,
      })
      .select('id')
      .single();
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'financial_entry.create',
      entityType: 'financial_entry',
      entityId: data?.id,
      details: { type: input.type, amount: input.amount, user: input.userId },
    });

    return jsonOk({ id: data?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
