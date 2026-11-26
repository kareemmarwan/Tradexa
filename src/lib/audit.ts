import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import type { User } from '@supabase/supabase-js';
import type { Json } from '@/types/database';

/**
 * Append-only audit trail for sensitive admin operations.
 * Never log passwords, tokens or secrets — only entity ids and
 * non-sensitive details.
 */
export async function writeAudit(opts: {
  actor?: User | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, Json | undefined> | null;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from('audit_logs').insert({
      actor_id: opts.actor?.id ?? null,
      actor_email: opts.actor?.email ?? null,
      action: opts.action,
      entity_type: opts.entityType,
      entity_id: opts.entityId ?? null,
      details: (opts.details ?? null) as Json | null,
    } as never);
  } catch (error) {
    // Audit failures must never break the business operation.
    console.error('[audit] failed to write entry', error);
  }
}

/** In-platform notification helper (server-side). */
export async function notifyUser(opts: {
  userId: string;
  titleAr: string;
  titleEn?: string;
  bodyAr?: string;
  bodyEn?: string;
  href?: string;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from('notifications').insert({
      user_id: opts.userId,
      title_ar: opts.titleAr,
      title_en: opts.titleEn ?? opts.titleAr,
      body_ar: opts.bodyAr ?? null,
      body_en: opts.bodyEn ?? opts.bodyAr ?? null,
      href: opts.href ?? null,
    });
  } catch (error) {
    console.error('[notify] failed', error);
  }
}
