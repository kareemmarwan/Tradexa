import type { NextRequest } from 'next/server';
import { createAdminSchemas } from '@/lib/validation';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  getApiAdmin,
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
    if (!limitScope(request, 'admin-reports').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const admin = createAdminClient();
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return jsonError('file_required', 400);

    const input = schemas.reportSchema.safeParse({
      tradingAccountId: form.get('tradingAccountId'),
      periodType: form.get('periodType'),
      periodStart: form.get('periodStart'),
      periodEnd: form.get('periodEnd'),
      titleAr: form.get('titleAr') || undefined,
      titleEn: form.get('titleEn') || undefined,
      summaryAr: form.get('summaryAr') || undefined,
      summaryEn: form.get('summaryEn') || undefined,
      realizedPnl: form.get('realizedPnl') || '',
    });
    if (!input.success) return jsonError(input.error.issues[0]?.message ?? 'invalid_input', 400);
    const data = input.data;

    const { data: account } = await admin
      .from('trading_accounts')
      .select('id, user_id')
      .eq('id', data.tradingAccountId)
      .single();
    if (!account) return jsonError('account_not_found', 404);

    // Upload to the private bucket: performance-reports/{account_id}/{filename}
    const ext = (file.name.split('.').pop() ?? 'pdf').toLowerCase().slice(0, 8);
    const path = `${data.tradingAccountId}/${data.periodStart}_${data.periodEnd}_${Date.now()}.${ext}`;
    const { error: uploadError } = await admin.storage
      .from('performance-reports')
      .upload(path, file, { upsert: false });
    if (uploadError) return jsonError('upload_failed', 500);

    const { data: report, error: insertError } = await admin
      .from('performance_reports')
      .insert({
        trading_account_id: data.tradingAccountId,
        period_type: data.periodType,
        period_start: data.periodStart,
        period_end: data.periodEnd,
        title_ar: data.titleAr || null,
        title_en: data.titleEn || null,
        summary_ar: data.summaryAr || null,
        summary_en: data.summaryEn || null,
        metrics: data.realizedPnl === null ? null : { realized_pnl: data.realizedPnl },
        file_path: path,
        created_by: adminUser.id,
      })
      .select('id')
      .single();
    if (insertError) return jsonError(pgError(insertError).message, 409);

    await writeAudit({
      actor: adminUser,
      action: 'report.create',
      entityType: 'performance_report',
      entityId: report?.id,
      details: { account: data.tradingAccountId, period: `${data.periodStart}..${data.periodEnd}` },
    });

    return jsonOk({ id: report?.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
