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
const patchSchema = z.object(schemas.accountUpdateSchema.shape);

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-accounts').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, patchSchema);
    const admin = createAdminClient();

    const patch: Record<string, unknown> = {};
    if (input.subscriptionId !== undefined) patch.subscription_id = input.subscriptionId;
    if (input.brokerName !== undefined) patch.broker_name = input.brokerName;
    if (input.accountRef !== undefined) patch.account_ref = input.accountRef;
    if (input.accountType !== undefined) patch.account_type = input.accountType;
    if (input.platform !== undefined) patch.platform = input.platform;
    if (input.currency !== undefined) patch.currency = input.currency;
    if (input.instruments !== undefined) patch.instruments = input.instruments;
    if (input.status !== undefined) patch.status = input.status;
    if (input.linkedAt !== undefined) patch.linked_at = input.linkedAt;
    if (input.activatedAt !== undefined) patch.activated_at = input.activatedAt;
    if (input.notes !== undefined) patch.notes = input.notes || null;

    const { error } = await admin.from('trading_accounts').update(patch).eq('id', params.id);
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'trading_account.update',
      entityType: 'trading_account',
      entityId: params.id,
      details: patch as Record<string, never>,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
