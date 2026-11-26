import { NextResponse, type NextRequest } from 'next/server';
import { ZodError, type ZodType, type ZodTypeDef, z } from 'zod';
import { rateLimit, rateLimits } from '@/lib/utils/rate-limit';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { User } from '@supabase/supabase-js';

export function jsonOk<T>(data: T, init?: number) {
  return NextResponse.json(data as object, { status: init ?? 200 });
}

export function jsonError(code: string, status = 400) {
  return NextResponse.json({ error: code }, { status });
}

export function clientIp(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
}

export function limitScope(request: NextRequest, scope: string) {
  return rateLimit(`${scope}:${clientIp(request)}`, rateLimits.general.limit, rateLimits.general.windowMs);
}

/** Parse and validate a JSON body with a zod schema. */
export async function parseJson<S extends ZodType<unknown, ZodTypeDef, unknown>>(
  request: NextRequest,
  schema: S
): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError('invalid_json');
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(result.error.issues[0]?.message ?? 'invalid_input', 400);
  }
  return result.data;
}

export class ApiError extends Error {
  status: number;
  constructor(code: string, status = 400) {
    super(code);
    this.status = status;
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return jsonError(error.message, error.status);
  }
  if (error instanceof ZodError) {
    return jsonError(error.issues[0]?.message ?? 'invalid_input', 400);
  }
  console.error('[api] unexpected error', error);
  return jsonError('server_error', 500);
}

/** Authenticated user for API routes (null when not signed in). */
export async function getApiUser(): Promise<User | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ?? null;
}

/** Admin (role from profiles via server, never metadata) for API routes. */
export async function getApiAdmin(): Promise<User | null> {
  const user = await getApiUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  return profile?.role === 'admin' ? user : null;
}

/** Map a Postgres/Supabase error to a safe API error code. */
export function pgError(error: { message?: string } | null, fallback = 'db_error'): ApiError {
  const message = error?.message ?? '';
  if (message.includes('invalid withdrawal transition')) return new ApiError('invalid_transition', 409);
  if (message.includes('invalid subscription')) return new ApiError('invalid_transition', 409);
  if (message.includes('completion requires')) return new ApiError('completion_ref_required', 400);
  if (message.includes('financial_entries are immutable')) return new ApiError('ledger_immutable', 409);
  if (message.includes('review content is immutable')) return new ApiError('review_immutable', 409);
  if (message.includes('duplicate key')) return new ApiError('duplicate', 409);
  return new ApiError(fallback, 500);
}
