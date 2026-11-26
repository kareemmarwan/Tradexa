import 'server-only';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { supabaseFetch } from './timeout-fetch';

/**
 * Service-role client. Bypasses RLS — only for trusted server code
 * (order creation, webhook handling, admin maintenance).
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      global: { fetch: supabaseFetch },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
