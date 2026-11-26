import type { NextRequest } from 'next/server';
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

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'admin-accounts').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, schemas.accountSchema);
    const admin = createAdminClient();

    // NEVER store trading passwords — the schema has no field for them by design.
    const { data, error } = await admin
      .from('trading_accounts')
      .insert({
        user_id: input.userId,
        subscription_id: input.subscriptionId ?? null,
        broker_name: input.brokerName,
        account_ref: input.accountRef,
        account_type: input.accountType,
        platform: input.platform,
        currency: input.currency,
        instruments: input.instruments,
        status: input.status,
        linked_at: input.linkedAt ?? new Date().toISOString(),
        activated_at: input.activatedAt ?? null,
        notes: input.notes || null,
        created_by: adminUser.id,
      })
      .select('id')
      .single();
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'trading_account.create',
      entityType: 'trading_account',
      entityId: data?.id,
      details: { user_id: input.userId, broker: input.brokerName, account_ref_masked: `***${input.accountRef.slice(-3)}` },
    });

    return jsonOk({ id: data?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
