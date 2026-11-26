import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createReviewSchema } from '@/lib/validation';
import { getApiUser, parseJson, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';

const bodySchema = z.object(createReviewSchema().shape);

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'review-create').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const input = await parseJson(request, bodySchema);

    const supabase = createClient();
    // Ownership of the subscription is enforced by RLS on insert.
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        user_id: user.id,
        subscription_id: input.subscriptionId,
        rating: input.rating,
        comment: input.comment,
      })
      .select('id')
      .single();
    if (error) {
      if (error.message.includes('duplicate key')) return jsonError('already_reviewed', 409);
      if (error.message.includes('violates row-level security')) return jsonError('not_eligible', 403);
      throw error;
    }

    return jsonOk({ id: data?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
