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
} from '@/lib/api';
import { writeAudit } from '@/lib/audit';

const schemas = createAdminSchemas();
const bodySchema = z.object(schemas.ticketStatusSchema.shape);

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-tickets').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, bodySchema);
    const admin = createAdminClient();

    const { error } = await admin
      .from('support_tickets')
      .update({ status: input.status })
      .eq('id', params.id);
    if (error) return jsonError(error.message, 500);

    await writeAudit({
      actor: adminUser,
      action: 'ticket.status',
      entityType: 'support_ticket',
      entityId: params.id,
      details: { status: input.status },
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
