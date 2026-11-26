import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';
import type { ManagementPlan, Review } from '@/types/database';

/** Public, active plans for the landing page. Cached 60s. */
export const getActivePlans = unstable_cache(
  async (): Promise<ManagementPlan[]> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('management_plans')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    return data ?? [];
  },
  ['active-plans-v1'],
  { revalidate: 60 }
);

/** Approved reviews for the landing page. Cached 60s. */
export const getApprovedReviews = unstable_cache(
  async (): Promise<Review[]> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('reviews')
      .select('*')
      .eq('status', 'approved')
      .order('published_at', { ascending: false })
      .limit(12);
    return data ?? [];
  },
  ['approved-reviews-v1'],
  { revalidate: 60 }
);
