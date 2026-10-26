/* Smoke-test all admin dashboard pages. Cleans up after itself. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

const env = {};
for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const ref = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase/)[1];

(async () => {
  const email = `e2e-page-test-${Date.now()}@test.local`;
  const password = 'E2e-Test-Pass-2026!';

  let res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const created = await res.json();
  if (!res.ok) throw new Error('create user failed: ' + JSON.stringify(created));
  const userId = created.id;

  await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: userId, role: 'admin', full_name: 'E2E Pages Test' }),
  });

  res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const session = await res.json();
  if (!res.ok) throw new Error('sign-in failed: ' + JSON.stringify(session));
  const cookieHeader = `sb-${ref}-auth-token=${encodeURIComponent(JSON.stringify(session))}`;

  const appBase = 'http://localhost:3000';
  const pages = [
    '/ar/admin', '/en/admin',
    '/ar/admin/services', '/en/admin/services',
    '/ar/admin/services/new', '/en/admin/services/new',
    '/ar/admin/categories', '/en/admin/categories',
    '/ar/admin/orders', '/en/admin/orders',
    '/ar/admin/customers', '/en/admin/customers',
    '/ar/admin/payment-methods', '/en/admin/payment-methods',
    '/ar/admin/blog', '/en/admin/blog',
    '/ar/admin/docs', '/en/admin/docs',
    '/ar/admin/content', '/en/admin/content',
    '/ar/admin/media', '/en/admin/media',
  ];

  let failures = 0;
  for (const p of pages) {
    try {
      res = await fetch(`${appBase}${p}`, { headers: { Cookie: cookieHeader }, redirect: 'manual' });
      const html = res.status === 200 ? await res.text() : '';
      const intl = (html.match(/MISSING_MESSAGE/g) || []).length;
      const ok = res.status === 200 && intl === 0;
      if (!ok) failures++;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${p} -> ${res.status}${intl ? ' | MISSING_MESSAGE x' + intl : ''}`);
    } catch (e) {
      failures++;
      console.log(`FAIL ${p} -> ERROR ${e.message}`);
    }
  }
  console.log(failures === 0 ? '\nALL ADMIN PAGES PASS' : `\n${failures} FAILURES`);

  // cleanup
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  console.log('cleanup done');
})().catch((e) => {
  console.error('TEST FAILED:', e.message || e);
  process.exitCode = 1;
});
