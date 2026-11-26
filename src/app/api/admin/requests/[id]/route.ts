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
const bodySchema = z.discriminatedUnion('decision', schemas.requestDecisionSchema.options);

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-request').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, bodySchema);
    const admin = createAdminClient();

    const { data: req } = await admin
      .from('subscription_requests')
      .select('id, user_id, status, plan_id, requested_capital, broker_name, account_platform')
      .eq('id', params.id)
      .single();
    if (!req) return jsonError('not_found', 404);

    if (input.decision === 'needs_info') {
      const { error } = await admin
        .from('subscription_requests')
        .update({
          status: 'needs_info',
          status_reason: input.statusReason,
          reviewed_by: adminUser.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);

      await notifyUser({
        userId: req.user_id,
        titleAr: 'معلومات إضافية مطلوبة',
        titleEn: 'More information required',
        bodyAr: input.statusReason,
        bodyEn: input.statusReason,
        href: '/dashboard/subscription',
      });
      await writeAudit({
        actor: adminUser,
        action: 'subscription_request.needs_info',
        entityType: 'subscription_request',
        entityId: params.id,
      });
      return jsonOk({ ok: true });
    }

    if (input.decision === 'reject') {
      const { error } = await admin
        .from('subscription_requests')
        .update({
          status: 'rejected',
          status_reason: input.statusReason,
          reviewed_by: adminUser.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', params.id);
      if (error) return jsonError(pgError(error).message, 409);

      await notifyUser({
        userId: req.user_id,
        titleAr: 'تم رفض طلب الاشتراك',
        titleEn: 'Subscription request rejected',
        bodyAr: input.statusReason,
        bodyEn: input.statusReason,
        href: '/dashboard/subscription',
      });
      await writeAudit({
        actor: adminUser,
        action: 'subscription_request.reject',
        entityType: 'subscription_request',
        entityId: params.id,
        details: { reason: input.statusReason },
      });
      return jsonOk({ ok: true });
    }

    // approve → create subscription (single transactional-ish flow)
    if (req.status === 'approved') return jsonError('already_approved', 409);

    const { data: plan } = await admin
      .from('management_plans')
      .select('id, name_ar, name_en, fee_mode, management_fee_amount, management_fee_period, performance_fee_pct')
      .eq('id', req.plan_id)
      .single();
    if (!plan) return jsonError('plan_missing', 400);

    const { data: subscription, error: subError } = await admin
      .from('subscriptions')
      .insert({
        user_id: req.user_id,
        plan_id: plan.id,
        request_id: req.id,
        status: 'pending',
        plan_name_ar: plan.name_ar,
        plan_name_en: plan.name_en,
        fee_mode: plan.fee_mode,
        management_fee_amount: plan.management_fee_amount,
        management_fee_period: plan.management_fee_period,
        performance_fee_pct: plan.performance_fee_pct,
        fee_terms_ar: input.feeTermsAr || null,
        fee_terms_en: input.feeTermsEn || null,
        agreed_capital: input.agreedCapital ?? req.requested_capital ?? null,
        start_date: input.startDate ?? null,
        created_by: adminUser.id,
      })
      .select('id')
      .single();
    if (subError) return jsonError(pgError(subError).message, 409);

    const { error: reqError } = await admin
      .from('subscription_requests')
      .update({
        status: 'approved',
        admin_notes: 'approved, subscription created',
        reviewed_by: adminUser.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', params.id);
    if (reqError) return jsonError(pgError(reqError).message, 409);

    await notifyUser({
      userId: req.user_id,
      titleAr: 'تمت الموافقة على طلبك',
      titleEn: 'Request approved',
      bodyAr: 'وافقت الإدارة على طلبك وسيتم تفعيل الاشتراك بعد ربط حسابك التداولي.',
      bodyEn: 'Management approved your request; the subscription activates after your trading account is linked.',
      href: '/dashboard/subscription',
    });
    await writeAudit({
      actor: adminUser,
      action: 'subscription_request.approve',
      entityType: 'subscription_request',
      entityId: params.id,
      details: { subscription_id: subscription?.id, plan_id: plan.id },
    });

    return jsonOk({ ok: true, subscriptionId: subscription?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
