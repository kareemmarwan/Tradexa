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
import { writeAudit } from '@/lib/audit';

const schemas = createAdminSchemas();
const patchSchema = z.object(schemas.planSchema.partial().shape);

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-plans').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, patchSchema);
    const admin = createAdminClient();

    const patch: Record<string, unknown> = {};
    if (input.slug !== undefined) patch.slug = input.slug;
    if (input.nameAr !== undefined) patch.name_ar = input.nameAr;
    if (input.nameEn !== undefined) patch.name_en = input.nameEn;
    if (input.descriptionAr !== undefined) patch.description_ar = input.descriptionAr || null;
    if (input.descriptionEn !== undefined) patch.description_en = input.descriptionEn || null;
    if (input.minCapital !== undefined) patch.min_capital = input.minCapital;
    if (input.feeMode !== undefined) patch.fee_mode = input.feeMode;
    if (input.managementFeeAmount !== undefined) patch.management_fee_amount = input.managementFeeAmount;
    if (input.managementFeePeriod !== undefined) patch.management_fee_period = input.managementFeePeriod;
    if (input.performanceFeePct !== undefined) patch.performance_fee_pct = input.performanceFeePct;
    if (input.reportFrequency !== undefined) patch.report_frequency = input.reportFrequency;
    if (input.featuresAr !== undefined) patch.features_ar = input.featuresAr;
    if (input.featuresEn !== undefined) patch.features_en = input.featuresEn;
    if (input.isActive !== undefined) patch.is_active = input.isActive;
    if (input.isFeatured !== undefined) patch.is_featured = input.isFeatured;
    if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;

    const { error } = await admin.from('management_plans').update(patch).eq('id', params.id);
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'plan.update',
      entityType: 'management_plan',
      entityId: params.id,
      details: patch as Record<string, never>,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'admin-plans').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const admin = createAdminClient();
    // Soft-delete: deactivate instead of hard delete (requests reference plans).
    const { error } = await admin
      .from('management_plans')
      .update({ is_active: false })
      .eq('id', params.id);
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'plan.deactivate',
      entityType: 'management_plan',
      entityId: params.id,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
