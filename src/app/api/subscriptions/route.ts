import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createSubscriptionRequestSchema } from '@/lib/validation';
import { getApiUser, parseJson, jsonError, jsonOk, handleApiError, limitScope } from '@/lib/api';
import { notifyUser } from '@/lib/audit';

const bodySchema = z.object(createSubscriptionRequestSchema().shape);

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'subreq-create').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const input = await parseJson(request, bodySchema);

    const supabase = createClient();
    // Verify the plan is active (RLS would hide inactive ones anyway).
    const { data: plan } = await supabase
      .from('management_plans')
      .select('id, is_active')
      .eq('id', input.planId)
      .single();
    if (!plan?.is_active) return jsonError('plan_unavailable', 400);

    // Prevent duplicate open requests for the same user.
    const { data: existing } = await supabase
      .from('subscription_requests')
      .select('id')
      .eq('user_id', user.id)
      .in('status', ['pending', 'needs_info'])
      .maybeSingle();
    if (existing) return jsonError('request_already_open', 409);

    const { data, error } = await supabase
      .from('subscription_requests')
      .insert({
        user_id: user.id,
        plan_id: input.planId,
        requested_capital: input.requestedCapital ?? null,
        broker_name: input.brokerName || null,
        account_platform: input.accountPlatform,
        contact_phone: input.contactPhone || null,
        contact_whatsapp: input.contactWhatsapp || null,
        notes: input.notes || null,
      })
      .select('id, request_number')
      .single();

    if (error) throw error;

    // Notify admins via their notifications? Admins read from the admin
    // dashboard; the audit trail records creation implicitly. Notify the
    // client for confirmation:
    await notifyUser({
      userId: user.id,
      titleAr: 'استُلم طلب الاشتراك',
      titleEn: 'Subscription request received',
      bodyAr: `طلبك ${data?.request_number ?? ''} قيد المراجعة الآن.`,
      bodyEn: `Your request ${data?.request_number ?? ''} is under review.`,
      href: '/dashboard/subscription',
    });

    return jsonOk({ id: data?.id, requestNumber: data?.request_number }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
