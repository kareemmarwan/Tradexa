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

function toDate(value: string): string {
  // Accept 'YYYY-MM-DD' or full ISO timestamps.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00Z`).toISOString();
  }
  return new Date(value).toISOString();
}

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'admin-trades').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, schemas.tradeSchema);
    const admin = createAdminClient();

    const { data: account } = await admin
      .from('trading_accounts')
      .select('id, user_id, currency')
      .eq('id', input.tradingAccountId)
      .single();
    if (!account) return jsonError('account_not_found', 404);
    if (account.currency !== 'USD') return jsonError('currency_mismatch', 400);

    const { data, error } = await admin
      .from('trades')
      .insert({
        trading_account_id: input.tradingAccountId,
        ticket_ref: input.ticketRef || null,
        symbol: input.symbol.toUpperCase(),
        side: input.side,
        volume: input.volume,
        opened_at: toDate(input.openedAt),
        closed_at: toDate(input.closedAt),
        open_price: input.openPrice ?? null,
        close_price: input.closePrice ?? null,
        pnl: input.pnl,
        commission: input.commission,
        swap: input.swap,
        source: 'manual',
        notes: input.notes || null,
        created_by: adminUser.id,
      })
      .select('id')
      .single();
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'trade.create',
      entityType: 'trade',
      entityId: data?.id,
      details: { account: input.tradingAccountId, symbol: input.symbol, pnl: input.pnl },
    });

    return jsonOk({ id: data?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
