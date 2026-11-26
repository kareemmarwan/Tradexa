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
import { writeAudit, notifyUser } from '@/lib/audit';

const schemas = createAdminSchemas();
const bodySchema = z.discriminatedUnion('action', schemas.reviewModerationSchema.options);

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-reviews').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, bodySchema);
    const admin = createAdminClient();

    const { data: review } = await admin
      .from('reviews')
      .select('id, user_id, status')
      .eq('id', params.id)
      .single();
    if (!review) return jsonError('not_found', 404);

    // Content (rating/comment) can never be edited — enforced by a DB trigger.
    const now = new Date().toISOString();
    if (input.action === 'approve') {
      const { error } = await admin
        .from('reviews')
        .update({
          status: 'approved',
          display_name: input.displayName,
          reviewed_by: adminUser.id,
          reviewed_at: now,
          published_at: now,
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);
    } else {
      const { error } = await admin
        .from('reviews')
        .update({
          status: input.action === 'hide' ? 'hidden' : 'rejected',
          reviewed_by: adminUser.id,
          reviewed_at: now,
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);
    }

    await notifyUser({
      userId: review.user_id,
      titleAr: input.action === 'approve' ? 'تم نشر تقييمك' : 'تم تحديث حالة تقييمك',
      titleEn: input.action === 'approve' ? 'Review published' : 'Review status updated',
      href: '/dashboard/reviews',
    });
    await writeAudit({
      actor: adminUser,
      action: `review.${input.action}`,
      entityType: 'review',
      entityId: params.id,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
