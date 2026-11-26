import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createTicketSchema } from '@/lib/validation';
import { getApiUser, parseJson, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';

const bodySchema = z.object(createTicketSchema().shape);

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'ticket-create').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const input = await parseJson(request, bodySchema);

    const supabase = createClient();
    const { data: ticket, error } = await supabase
      .from('support_tickets')
      .insert({ user_id: user.id, subject: input.subject })
      .select('id, ticket_number')
      .single();
    if (error) throw error;

    const { error: msgError } = await supabase.from('support_messages').insert({
      ticket_id: ticket!.id,
      sender_id: user.id,
      is_admin: false,
      body: input.message,
    });
    if (msgError) throw msgError;

    return jsonOk({ id: ticket!.id, ticketNumber: ticket!.ticket_number }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
