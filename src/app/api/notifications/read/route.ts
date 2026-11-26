import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getApiUser, parseJson, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';

const bodySchema = z.object({ id: z.string().uuid() });

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'notif-read').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const input = await parseJson(request, bodySchema);
    const supabase = createClient();

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', input.id)
      .eq('user_id', user.id);
    if (error) throw error;

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
