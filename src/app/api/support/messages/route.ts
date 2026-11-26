import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { replySchema } from '@/lib/validation';
import { getApiUser, parseJson, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';

const bodySchema = z.object(replySchema.shape);

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'ticket-reply').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const input = await parseJson(request, bodySchema);

    const supabase = createClient();
    // Is the caller an admin? (checked server-side via profiles, not metadata)
    const adminClient = createAdminClient();
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    const isAdmin = profile?.role === 'admin';

    // Ticket access check
    const { data: ticket } = await supabase
      .from('support_tickets')
      .select('id, user_id, status')
      .eq('id', input.ticketId)
      .single();
    if (!ticket) return jsonError('not_found', 404);
    if (ticket.user_id !== user.id && !isAdmin) return jsonError('forbidden', 403);
    if (ticket.status === 'closed') return jsonError('ticket_closed', 409);

    const { error } = await supabase.from('support_messages').insert({
      ticket_id: input.ticketId,
      sender_id: user.id,
      is_admin: isAdmin,
      body: input.body,
    });
    if (error) throw error;

    // Ticket status: admin reply → answered; client reply on answered ticket → pending
    const nextStatus = isAdmin ? 'answered' : ticket.status === 'answered' ? 'pending' : ticket.status;
    const { error: statusError } = await adminClient
      .from('support_tickets')
      .update({ status: nextStatus })
      .eq('id', input.ticketId);
    if (statusError) throw statusError;

    return jsonOk({ ok: true }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
