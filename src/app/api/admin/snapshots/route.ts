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
    if (!limitScope(request, 'admin-snapshots').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, schemas.snapshotSchema);
    const admin = createAdminClient();

    // Resolve the account owner for the RLS-visible ledger linkage.
    const { data: account } = await admin
      .from('trading_accounts')
      .select('id, user_id, subscription_id')
      .eq('id', input.tradingAccountId)
      .single();
    if (!account) return jsonError('account_not_found', 404);

    const { data, error } = await admin
      .from('account_snapshots')
      .insert({
        trading_account_id: input.tradingAccountId,
        snapshot_date: input.snapshotDate,
        balance: input.balance,
        equity: input.equity ?? null,
        floating_pnl: input.floatingPnl ?? null,
        source: 'manual',
        notes: input.notes || null,
        created_by: adminUser.id,
      })
      .select('id')
      .single();
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'snapshot.create',
      entityType: 'account_snapshot',
      entityId: data?.id,
      details: { account: input.tradingAccountId, date: input.snapshotDate, balance: input.balance },
    });

    return jsonOk({ id: data?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
