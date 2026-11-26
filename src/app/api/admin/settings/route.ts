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
} from '@/lib/api';
import { writeAudit } from '@/lib/audit';

const schemas = createAdminSchemas();

export async function POST(request: NextRequest) {
  try {
    if (!limitScope(request, 'admin-settings').ok) return jsonError('rate_limited', 429);
    const adminUser = await getApiAdmin();
    if (!adminUser) return jsonError('forbidden', 403);

    const input = await parseJson(request, schemas.settingsSchema);
    const admin = createAdminClient();

    const { error } = await admin.from('site_settings').upsert(
      input.entries.map((entry) => ({
        key: entry.key,
        value_ar: entry.valueAr,
        value_en: entry.valueEn,
      })),
      { onConflict: 'key' }
    );
    if (error) return jsonError(error.message, 500);

    await writeAudit({
      actor: adminUser,
      action: 'site_settings.update',
      entityType: 'site_settings',
      details: { keys: input.entries.map((e) => e.key) },
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
