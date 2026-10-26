/* Temporary E2E test for admin service add/edit. Cleans up after itself. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

// Parse .env.local
const env = {};
for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const ref = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase/)[1];
const COOKIE_NAME = `sb-${ref}-auth-token`;

function log(...args) {
  console.log(...args);
}

async function supabaseFetch(url, options) {
  const res = await fetch(url, options);
  return res;
}

(async () => {
  const email = `e2e-admin-test-${Date.now()}@test.local`;
  const password = 'E2e-Test-Pass-2026!';

  // 1. Create test user
  let res = await supabaseFetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const created = await res.json();
  if (!res.ok) throw new Error('create user failed: ' + JSON.stringify(created));
  const userId = created.id;
  log('user created:', userId);

  // 2. Set profile role = admin (trigger blocks UPDATE of role, so replace the row)
  await supabaseFetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  res = await supabaseFetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ id: userId, role: 'admin', full_name: 'E2E Test Admin' }),
  });
  const prof = await res.json();
  log('profile role set:', res.ok && prof[0] && prof[0].role === 'admin', res.ok ? '' : JSON.stringify(prof));

  // 3. Sign in
  res = await supabaseFetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const session = await res.json();
  if (!res.ok) throw new Error('sign-in failed: ' + JSON.stringify(session));
  log('session obtained: yes, token length', session.access_token.length);

  // 4. Build the app cookie (chunked like @supabase/ssr does when > 3180 chars)
  const sessionJson = JSON.stringify(session);
  const cookieHeader = `sb-${ref}-auth-token=${encodeURIComponent(sessionJson)}`;

  const appBase = 'http://localhost:3000';

  // 5. GET /ar/admin/services/new — should render without MISSING_MESSAGE
  res = await fetch(`${appBase}/ar/admin/services/new`, { headers: { Cookie: cookieHeader }, redirect: 'manual' });
  const newHtml = await res.text();
  const intlErrors = (newHtml.match(/MISSING_MESSAGE/g) || []).length;
  log('GET /ar/admin/services/new ->', res.status, '| MISSING_MESSAGE occurrences:', intlErrors);

  // 6. POST create service (exact shape ServiceForm sends)
  const payload = {
    slug: 'e2e-test-service',
    categoryId: null,
    titleAr: 'خدمة اختبار',
    titleEn: 'E2E Test Service',
    shortDescAr: 'وصف قصير',
    shortDescEn: 'short desc',
    descriptionAr: '<p>وصف كامل</p>',
    descriptionEn: '<p>full desc</p>',
    price: 99.5,
    currency: 'USD',
    priceType: 'one_time',
    deliveryDays: 5,
    revisions: 2,
    featuresAr: ['ميزة 1', 'ميزة 2'],
    featuresEn: ['feature 1'],
    requirementsAr: ['متطلب 1'],
    requirementsEn: ['req 1'],
    faqs: [{ q_ar: 'سؤال؟', a_ar: 'جواب.', q_en: 'Q?', a_en: 'A.' }],
    coverImageUrl: null,
    isFeatured: false,
    isActive: true,
    sortOrder: 0,
    addons: [
      { titleAr: 'إضافة أ', titleEn: 'Addon A', price: 10, extraDays: 1, isActive: true },
    ],
  };

  res = await fetch(`${appBase}/api/admin/services`, {
    method: 'POST',
    headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const createdService = await res.json();
  log('POST /api/admin/services ->', res.status, JSON.stringify(createdService));
  const serviceId = createdService.id;
  if (!serviceId) throw new Error('create failed');

  // 7. GET edit page for created service
  res = await fetch(`${appBase}/ar/admin/services/${serviceId}`, { headers: { Cookie: cookieHeader }, redirect: 'manual' });
  const editHtml = await res.text();
  log('GET /ar/admin/services/[id] ->', res.status, '| MISSING_MESSAGE:', (editHtml.match(/MISSING_MESSAGE/g) || []).length);

  // 8. Fetch DB rows to get real addon id (simulating what edit page loads)
  res = await supabaseFetch(`${SUPABASE_URL}/rest/v1/service_addons?service_id=eq.${serviceId}`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  const addonRows = await res.json();
  log('addons in DB after create:', addonRows.length);

  // 9. PATCH: keep addon, edit it, and REMOVE it from payload entirely (tests my fix)
  const patchPayload = {
    ...payload,
    id: serviceId,
    titleAr: 'خدمة اختبار (معدلة)',
    price: 149,
    addons: [], // removed the existing addon -> must be deleted from DB
  };
  res = await fetch(`${appBase}/api/admin/services`, {
    method: 'PATCH',
    headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify(patchPayload),
  });
  const patchRes = await res.json();
  log('PATCH /api/admin/services ->', res.status, JSON.stringify(patchRes));

  // verify addon deleted from DB
  res = await supabaseFetch(`${SUPABASE_URL}/rest/v1/service_addons?service_id=eq.${serviceId}`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  log('addons in DB after PATCH (expect 0):', (await res.json()).length);

  // verify service updated
  res = await supabaseFetch(`${SUPABASE_URL}/rest/v1/services?id=eq.${serviceId}&select=title_ar,price`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  const svc = (await res.json())[0];
  log('service after PATCH:', JSON.stringify(svc), '(expect title_ar=خدمة اختبار (معدلة), price=149)');

  // 10. Unauthenticated guard check
  res = await fetch(`${appBase}/api/admin/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  log('POST unauthenticated ->', res.status, '(expect 403)');

  // 11. Cleanup: delete service (cascades addons), profile, user
  res = await supabaseFetch(`${SUPABASE_URL}/rest/v1/services?id=eq.${serviceId}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  log('cleanup service deleted:', res.ok);
  res = await supabaseFetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  log('cleanup test user deleted:', res.ok);
})().catch((e) => {
  console.error('E2E TEST FAILED:', e.message || e);
  process.exitCode = 1;
});
