import type { NextRequest } from 'next/server';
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

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'admin-plans').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, schemas.planSchema);
    const admin = createAdminClient();

    const { data, error } = await admin
      .from('management_plans')
      .insert({
        slug: input.slug,
        name_ar: input.nameAr,
        name_en: input.nameEn,
        description_ar: input.descriptionAr || null,
        description_en: input.descriptionEn || null,
        min_capital: input.minCapital ?? null,
        fee_mode: input.feeMode,
        management_fee_amount: input.managementFeeAmount ?? null,
        management_fee_period: input.managementFeePeriod ?? null,
        performance_fee_pct: input.performanceFeePct ?? null,
        report_frequency: input.reportFrequency ?? null,
        features_ar: input.featuresAr,
        features_en: input.featuresEn,
        is_active: input.isActive,
        is_featured: input.isFeatured,
        sort_order: input.sortOrder,
      })
      .select('id')
      .single();
    if (error) return jsonError(pgError(error).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'plan.create',
      entityType: 'management_plan',
      entityId: data?.id,
      details: { slug: input.slug, is_active: input.isActive },
    });

    return jsonOk({ id: data?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
