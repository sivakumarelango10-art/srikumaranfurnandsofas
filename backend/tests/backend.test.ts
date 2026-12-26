/**
 * Isolated backend unit & integration tests (zero live Supabase dependency).
 * Run with: node --test tests/backend.test.ts
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { loadEnv } from '../src/config/env.ts';
import { createRateLimiter } from '../src/middleware/security.ts';
import { createInMemoryStubRepository } from '../src/repositories/inMemoryStub.ts';
import { createRequestHandler } from '../src/routes/router.ts';
import type { AuthUserContext } from '../src/types/api.ts';
import { createLogger, redactForLog } from '../src/utils/logger.ts';
import {
  isHexColor,
  isSafeStorageFilename,
  isSlug,
  isUuid,
  parsePagination,
  validateCreateEnquiryBody,
  validateSignedUploadRequest,
} from '../src/utils/validation.ts';
import {
  buildCanonicalProductUrl,
  buildWhatsAppEnquiry,
  normalizeWhatsAppNumber,
} from '../src/utils/whatsapp.ts';

function startTestServer(tokenMap: Record<string, AuthUserContext> = {}) {
  const env = loadEnv({
    NODE_ENV: 'test',
    DATA_SOURCE: 'stub',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    PUBLIC_SITE_URL: 'https://example-test.invalid',
    WHATSAPP_BUSINESS_NUMBER: '910000000000',
    RATE_LIMIT_MAX_REQUESTS: '200',
    ENQUIRY_RATE_LIMIT_MAX_REQUESTS: '3',
  });
  const repo = createInMemoryStubRepository();
  const logger = createLogger('error', () => {});
  const server = http.createServer(
    createRequestHandler({
      env,
      repo,
      logger,
      tokenVerifier: async (token) => tokenMap[token] ?? null,
    }),
  );

  return new Promise<{ baseUrl: string; close: () => Promise<void> }>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      assert.ok(addr && typeof addr === 'object');
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });
}

test('env loader refuses production stub mode and wildcard CORS', () => {
  assert.throws(
    () => loadEnv({ NODE_ENV: 'production', DATA_SOURCE: 'stub' }),
    /Refusing to start in production/,
  );
  assert.throws(
    () =>
      loadEnv({
        NODE_ENV: 'production',
        DATA_SOURCE: 'supabase',
        SUPABASE_URL: 'https://proj.supabase.co',
        SUPABASE_SECRET_KEY: 'secret-placeholder',
        CORS_ALLOWED_ORIGINS: '*',
      }),
    /must not contain "\*"/,
  );
  assert.throws(
    () => loadEnv({ DATA_SOURCE: 'supabase' }),
    /requires both SUPABASE_URL and SUPABASE_SECRET_KEY/,
  );
});

test('validators accept valid values and reject malformed/unsafe input', () => {
  assert.equal(isUuid('20000000-0000-4000-8000-000000000001'), true);
  assert.equal(isUuid('not-a-uuid'), false);
  assert.equal(isSlug('l-shaped-sofas'), true);
  assert.equal(isSlug('Invalid Slug!'), false);
  assert.equal(isHexColor('#8B7D6B'), true);
  assert.equal(isHexColor('red'), false);
  assert.equal(isSafeStorageFilename('sofa-front.webp'), true);
  assert.equal(isSafeStorageFilename('../secret.env'), false);
  assert.equal(isSafeStorageFilename('dir/file.webp'), false);

  assert.deepEqual(parsePagination(new URLSearchParams('page=2&pageSize=24')), {
    page: 2,
    pageSize: 24,
  });
  assert.throws(() => parsePagination(new URLSearchParams('pageSize=999')));
  assert.throws(() => parsePagination(new URLSearchParams('page=0')));

  assert.throws(() => validateCreateEnquiryBody({}));
  assert.throws(() =>
    validateCreateEnquiryBody({
      productPath: 'https://evil.invalid/phish',
      customerMessage: 'Hi',
    }),
  );

  // Storage upload checks: reject SVG XSS risk & oversized file
  assert.throws(() =>
    validateSignedUploadRequest({
      bucket: 'product-images',
      entityId: '20000000-0000-4000-8000-000000000001',
      filename: 'xss.svg',
      mimeType: 'image/svg+xml',
      fileSizeBytes: 1024,
    }),
  );
  assert.throws(() =>
    validateSignedUploadRequest({
      bucket: 'sofa-3d-models',
      entityId: '20000000-0000-4000-8000-000000000001',
      filename: 'huge.glb',
      mimeType: 'model/gltf-binary',
      fileSizeBytes: 99_999_999,
    }),
  );
  const validUpload = validateSignedUploadRequest({
    bucket: 'sofa-3d-models',
    entityId: '20000000-0000-4000-8000-000000000001',
    filename: 'sofa.glb',
    mimeType: 'model/gltf-binary',
    fileSizeBytes: 4_000_000,
  });
  assert.equal(validUpload.bucket, 'sofa-3d-models');
});

test('WhatsApp builder encodes safely, strips empty bullets & sanitises URLs', () => {
  assert.equal(normalizeWhatsAppNumber('+91 98765-43210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('123'), null);
  assert.equal(
    buildCanonicalProductUrl('https://site.invalid', '/sofas/l-shape?color=taupe'),
    'https://site.invalid/sofas/l-shape?color=taupe',
  );
  assert.equal(buildCanonicalProductUrl('https://site.invalid', '//evil.invalid'), null);

  const built = buildWhatsAppEnquiry('+91 (000) 000-0000', {
    categoryName: 'L-Shaped Sofas',
    modelName: 'Test Model',
    referenceCode: 'DEV-001',
    materialName: 'Velvet',
    colorName: undefined,
    customerMessage: 'Need custom width & soft cushions\u0000!',
  });

  assert.ok(built.whatsappUrl?.startsWith('https://wa.me/910000000000?text='));
  assert.ok(!built.previewMessage.includes('undefined'));
  assert.ok(!built.previewMessage.includes('Colour:'));
  assert.ok(!built.previewMessage.includes('\u0000'));
  assert.ok(built.whatsappUrl.includes('%26')); // '&' properly URL-encoded
});

test('logger redacts secrets, bearer tokens, postgres URLs and phone numbers', () => {
  const redacted = redactForLog({
    supabaseSecretKey: 'super-secret',
    authorization: 'Bearer abc.def.ghi',
    databaseUrl: 'postgres://user:pass@localhost:5432/db',
    customerPhone: '9999999999',
    safeField: 'hello',
  }) as Record<string, unknown>;

  assert.equal(redacted.supabaseSecretKey, '[REDACTED]');
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.databaseUrl, '[REDACTED]');
  assert.equal(redacted.customerPhone, '[REDACTED]');
  assert.equal(redacted.safeField, 'hello');
});

test('rate limiter blocks excess requests within window', () => {
  const limiter = createRateLimiter(60_000, 2);
  limiter.check('ip-1');
  limiter.check('ip-1');
  assert.throws(() => limiter.check('ip-1'), /Too many requests/);
  limiter.check('ip-2'); // independent IP
});

test('HTTP API: public isolation, enquiry submission, RBAC & admin invariants', async () => {
  const tokens: Record<string, AuthUserContext> = {
    'regular-token': {
      userId: '80000000-0000-4000-8000-000000000001',
      email: 'user@example.invalid',
      role: 'user',
      isActive: true,
    },
    'inactive-admin-token': {
      userId: '80000000-0000-4000-8000-000000000002',
      email: 'inactive@example.invalid',
      role: 'admin',
      isActive: false,
    },
    'admin-token': {
      userId: '80000000-0000-4000-8000-000000000003',
      email: 'admin@example.invalid',
      role: 'admin',
      isActive: true,
    },
  };

  const { baseUrl, close } = await startTestServer(tokens);
  try {
    // 1. Health & security headers
    const health = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://localhost:3000' },
    });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:3000');
    const healthBody = (await health.json()) as { data: { supabaseConnected: boolean } };
    assert.equal(healthBody.data.supabaseConnected, false);

    // 2. Public categories hide draft rows
    const catsRes = await fetch(`${baseUrl}/api/v1/categories`);
    const cats = (await catsRes.json()) as { data: Array<{ slug: string }> };
    assert.equal(cats.data.length, 1);
    assert.equal(cats.data[0]?.slug, 'dev-example-l-shaped-sofas');

    // 3. Public product detail denies draft product slug
    const draftProd = await fetch(`${baseUrl}/api/v1/products/dev-example-unpublished-draft`);
    assert.equal(draftProd.status, 404);

    // 4. Public site-settings hides non-public keys (e.g. unconfirmed year, whatsapp number)
    const settingsRes = await fetch(`${baseUrl}/api/v1/site-settings`);
    const settings = (await settingsRes.json()) as { data: Array<{ key: string }> };
    assert.ok(settings.data.some((s) => s.key === 'business.name'));
    assert.ok(!settings.data.some((s) => s.key === 'contact.whatsapp_number'));
    assert.ok(!settings.data.some((s) => s.key === 'business.established_year'));

    // 5. Public testimonials returns empty list (no fabricated reviews)
    const testRes = await fetch(`${baseUrl}/api/v1/testimonials`);
    const testBody = (await testRes.json()) as { data: unknown[] };
    assert.equal(testBody.data.length, 0);

    // 6. Admin endpoints enforce 401/403 strictly
    const unauth = await fetch(`${baseUrl}/api/v1/admin/enquiries`);
    assert.equal(unauth.status, 401);
    assert.equal(unauth.headers.get('cache-control'), 'no-store, max-age=0');

    const regular = await fetch(`${baseUrl}/api/v1/admin/enquiries`, {
      headers: { Authorization: 'Bearer regular-token' },
    });
    assert.equal(regular.status, 403);

    const inactive = await fetch(`${baseUrl}/api/v1/admin/enquiries`, {
      headers: { Authorization: 'Bearer inactive-admin-token' },
    });
    assert.equal(inactive.status, 403);

    // 7. Enquiry submission succeeds & returns encoded WhatsApp URL (enriched from productId)
    const badEnq = await fetch(`${baseUrl}/api/v1/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badEnq.status, 400);

    const goodEnq = await fetch(`${baseUrl}/api/v1/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: '20000000-0000-4000-8000-000000000001',
        materialId: '30000000-0000-4000-8000-000000000001',
        materialColorId: '40000000-0000-4000-8000-000000000001',
        productPath: '/sofas/dev-example-modular-l-shape',
        customerMessage: 'Interested in custom sizing',
      }),
    });
    assert.equal(goodEnq.status, 201);
    const enqBody = (await goodEnq.json()) as {
      data: { enquiryId: string; whatsappUrl: string | null; previewMessage: string };
    };
    assert.ok(enqBody.data.enquiryId);
    assert.ok(enqBody.data.whatsappUrl?.startsWith('https://wa.me/910000000000?text='));
    assert.ok(enqBody.data.previewMessage.includes('DEV-L-001'));

    // 8. Admin can read submitted enquiries
    const adminEnq = await fetch(`${baseUrl}/api/v1/admin/enquiries`, {
      headers: { Authorization: 'Bearer admin-token' },
    });
    assert.equal(adminEnq.status, 200);
    const adminEnqBody = (await adminEnq.json()) as { data: Array<{ id: string }> };
    assert.equal(adminEnqBody.data.length, 1);
    assert.equal(adminEnqBody.data[0]?.id, enqBody.data.enquiryId);

    // 9. Admin blocked from publishing unconsented testimonial
    const badTestimonial = await fetch(`${baseUrl}/api/v1/admin/testimonials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({
        quote: 'Unverified review should fail.',
        verifiedConsent: false,
        status: 'published',
      }),
    });
    assert.equal(badTestimonial.status, 400);

    // 10. Admin blocked from linking mismatched material/color pair
    const badLink = await fetch(`${baseUrl}/api/v1/admin/product-materials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({
        productId: '20000000-0000-4000-8000-000000000001',
        materialId: '30000000-0000-4000-8000-000000000002', // Linen
        materialColorId: '40000000-0000-4000-8000-000000000001', // Velvet colour
      }),
    });
    assert.equal(badLink.status, 400);

    // 11. Admin upload plan returns safe UUID objectPath (offline mode)
    const uploadRes = await fetch(`${baseUrl}/api/v1/admin/uploads/plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({
        bucket: 'product-images',
        entityId: '20000000-0000-4000-8000-000000000001',
        filename: 'front-angle.webp',
        mimeType: 'image/webp',
        fileSizeBytes: 512000,
      }),
    });
    assert.equal(uploadRes.status, 200);
    const uploadBody = (await uploadRes.json()) as {
      data: { objectPath: string; liveSigningEnabled: boolean };
    };
    assert.equal(uploadBody.data.liveSigningEnabled, false);
    assert.ok(uploadBody.data.objectPath.endsWith('.webp'));
    assert.ok(!uploadBody.data.objectPath.includes('front-angle'));
  } finally {
    await close();
  }
});
