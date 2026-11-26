/* Fetch wrapper with a hard timeout. When Supabase is unreachable
   (offline / ISP blocking), returns a synthetic non-retryable 400
   response so supabase-js surfaces `error` quickly instead of hanging
   for the default 10s connect timeout (or retrying). */
const TIMEOUT_MS = 10000;

export async function supabaseFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch {
    return new Response(
      JSON.stringify({
        message: 'Supabase unreachable (network timeout)',
        code: 'SUPABASE_UNREACHABLE',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  } finally {
    clearTimeout(timer);
  }
}
