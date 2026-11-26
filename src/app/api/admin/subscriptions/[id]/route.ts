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
const bodySchema = z.object(schemas.subscriptionActionSchema.shape);

const ACTIVATE_MAP: Record<string, string> = {
  activate: 'active',
  pause: 'paused',
  resume: 'active',
  end: 'ended',
};

const NOTIFY = {
  activate: {
    ar: 'تم تفعيل اشتراكك بنجاح',
    en: 'Your subscription is now active',
  },
  pause: { ar: 'تم إيقاف اشتراكك مؤقتًا', en: 'Your subscription was paused' },
  resume: { ar: 'تم استئناف اشتراكك', en: 'Your subscription resumed' },
  end: { ar: 'انتهى اشتراكك', en: 'Your subscription ended' },
} satisfies Record<string, { ar: string; en: string }>;

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-subscription').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, bodySchema);
    const admin = createAdminClient();

    const { data: sub } = await admin
      .from('subscriptions')
      .select('id, user_id, status, plan_name_ar')
      .eq('id', params.id)
      .single();
    if (!sub) return jsonError('not_found', 404);

    // Activation requires at least one linked trading account.
    if (input.action === 'activate') {
      const { count } = await admin
        .from('trading_accounts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', sub.user_id)
        .neq('status', 'closed');
      if (!count || count === 0) return jsonError('account_required', 409);
    }

    const nextStatus = ACTIVATE_MAP[input.action];
    const patch: Record<string, unknown> = { status: nextStatus };
    if (input.action === 'activate') patch.activated_at = new Date().toISOString();
    if (input.action === 'activate' && !sub) patch.created_by = adminUser.id;

    const { error } = await admin
      .from('subscriptions')
      .update(patch)
      .eq('id', params.id);
    if (error) return jsonError(pgError(error).message, 409);

    await notifyUser({
      userId: sub.user_id,
      titleAr: NOTIFY[input.action].ar,
      titleEn: NOTIFY[input.action].en,
      bodyAr: sub.plan_name_ar,
      bodyEn: sub.plan_name_ar,
      href: '/dashboard/subscription',
    });
    await writeAudit({
      actor: adminUser,
      action: `subscription.${input.action}`,
      entityType: 'subscription',
      entityId: params.id,
      details: { from: sub.status, to: nextStatus },
    });

    return jsonOk({ ok: true, status: nextStatus });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
