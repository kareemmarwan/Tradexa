import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getApiUser, jsonError, handleApiError, limitScope } from '@/lib/api';

/**
 * Issues a short-lived signed URL for the client's own performance
 * report and redirects to it. Access is checked server-side; the
 * storage bucket itself is private.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!limitScope(request, 'report-download').ok) return jsonError('rate_limited', 429);

    const user = await getApiUser();
    if (!user) return jsonError('unauthorized', 401);

    const supabase = createClient();
    // RLS ensures the client can only select their own account's reports.
    const { data: report } = await supabase
      .from('performance_reports')
      .select('id, file_path')
      .eq('id', params.id)
      .single();

    if (!report?.file_path) return jsonError('not_found', 404);

    // Double-check ownership explicitly (defense in depth):
    const pathParts = report.file_path.split('/');
    const accountId = pathParts[1]; // performance-reports/{account_id}/{file}
    if (accountId) {
      const { data: account } = await supabase
        .from('trading_accounts')
        .select('id, user_id')
        .eq('id', accountId)
        .single();
      if (!account || account.user_id !== user.id) return jsonError('forbidden', 403);
    }

    const admin = createAdminClient();
    const { data: signed, error } = await admin.storage
      .from('performance-reports')
      .createSignedUrl(report.file_path, 120); // 2 minutes
    if (error || !signed) return jsonError('sign_failed', 500);

    return new Response(null, {
      status: 302,
      headers: { Location: signed.signedUrl },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const dynamic = 'force-dynamic';
