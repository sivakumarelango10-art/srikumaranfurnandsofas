/**
 * Framework-light HTTP router handling /api/v1/* endpoints.
 * Keeps route parsing, validation, auth, rate limiting, and error shaping unified.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { BackendEnv } from '../config/env.ts';
import type { BackendRepository } from '../repositories/contracts.ts';
import type { TokenVerifier } from '../middleware/auth.ts';
import { assertAdmin, requireAuth } from '../middleware/auth.ts';
import {
  applySecurityHeaders,
  createRateLimiter,
  getRequestId,
  readJsonBody,
  type RateLimiter,
} from '../middleware/security.ts';
import { createCatalogueService } from '../services/catalogueService.ts';
import { createEnquiryService } from '../services/enquiryService.ts';
import { planValidatedUpload } from '../services/storageService.ts';
import { notFoundError, toErrorResponse, validationError } from '../utils/errors.ts';
import type { Logger } from '../utils/logger.ts';
import {
  AVAILABILITY_STATUSES,
  ENQUIRY_STATUSES,
  parseOptionalSort,
  parsePagination,
} from '../utils/validation.ts';
import type { AvailabilityStatus, EnquiryStatus } from '../types/database.ts';

export interface RouterDeps {
  env: BackendEnv;
  repo: BackendRepository;
  logger: Logger;
  tokenVerifier: TokenVerifier | null;
  globalLimiter?: RateLimiter;
  enquiryLimiter?: RateLimiter;
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(payload));
  res.end(payload);
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0]!.trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

export function createRequestHandler(deps: RouterDeps) {
  const catalogue = createCatalogueService(deps.repo);
  const enquiries = createEnquiryService(deps.repo, {
    publicSiteUrl: deps.env.publicSiteUrl,
    envWhatsAppBusinessNumber: deps.env.whatsappBusinessNumber,
  });
  const globalLimiter =
    deps.globalLimiter ??
    createRateLimiter(deps.env.rateLimitWindowMs, deps.env.rateLimitMaxRequests);
  const enquiryLimiter =
    deps.enquiryLimiter ??
    createRateLimiter(deps.env.rateLimitWindowMs, deps.env.enquiryRateLimitMaxRequests);

  return async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const requestId = getRequestId(req);
    const method = (req.method ?? 'GET').toUpperCase();
    const parsedUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    const isAdminRoute = pathname.startsWith('/api/v1/admin');
    const clientIp = getClientIp(req);

    applySecurityHeaders(req, res, requestId, deps.env.corsAllowedOrigins, isAdminRoute);

    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    try {
      globalLimiter.check(clientIp);

      // Health & readiness probe (never leaks secrets or DB connection strings)
      if (method === 'GET' && pathname === '/api/v1/health') {
        sendJson(res, 200, {
          data: {
            status: 'ok',
            service: 'sri-kumaran-furn-sofas-backend',
            dataSource: deps.env.dataSource,
            supabaseConnected: deps.env.dataSource === 'supabase',
            environment: deps.env.nodeEnv,
          },
        });
        return;
      }

      // ------------------------------------------------------------------
      // Public read endpoints (published/active/consented rows only)
      // ------------------------------------------------------------------
      if (method === 'GET' && pathname === '/api/v1/categories') {
        const includeUnavailable = parsedUrl.searchParams.get('includeUnavailable') === 'true';
        const data = await catalogue.listPublicCategories(includeUnavailable);
        sendJson(res, 200, { data });
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/products') {
        const { page, pageSize } = parsePagination(parsedUrl.searchParams);
        const sort = parseOptionalSort(
          parsedUrl.searchParams.get('sort'),
          ['sort_order', 'newest', 'name_asc'],
          'sort_order',
        ) as 'sort_order' | 'newest' | 'name_asc';
        const rawAvail = parsedUrl.searchParams.get('availability');
        let availabilityStatus: AvailabilityStatus | undefined;
        if (rawAvail) {
          if (!AVAILABILITY_STATUSES.includes(rawAvail as AvailabilityStatus)) {
            throw validationError('Invalid availability filter');
          }
          availabilityStatus = rawAvail as AvailabilityStatus;
        }
        const featuredRaw = parsedUrl.searchParams.get('featured');
        const customRaw = parsedUrl.searchParams.get('customizable');
        const result = await catalogue.listPublicProducts({
          categorySlug: parsedUrl.searchParams.get('category') ?? undefined,
          featured: featuredRaw === null ? undefined : featuredRaw === 'true',
          customizable: customRaw === null ? undefined : customRaw === 'true',
          availabilityStatus,
          search: parsedUrl.searchParams.get('q') ?? undefined,
          page,
          pageSize,
          sort,
        });
        sendJson(res, 200, result);
        return;
      }

      const productSlugMatch = /^\/api\/v1\/products\/([^/]+)$/.exec(pathname);
      if (method === 'GET' && productSlugMatch) {
        const data = await catalogue.getPublicProductDetail(decodeURIComponent(productSlugMatch[1]!));
        sendJson(res, 200, { data });
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/materials') {
        const materialType = parsedUrl.searchParams.get('type') ?? undefined;
        const data = await catalogue.listPublicMaterials(materialType);
        sendJson(res, 200, { data });
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/projects') {
        const { page, pageSize } = parsePagination(parsedUrl.searchParams);
        const featuredRaw = parsedUrl.searchParams.get('featured');
        const result = await catalogue.listPublicProjects({
          categoryId: parsedUrl.searchParams.get('categoryId') ?? undefined,
          materialId: parsedUrl.searchParams.get('materialId') ?? undefined,
          featured: featuredRaw === null ? undefined : featuredRaw === 'true',
          page,
          pageSize,
        });
        sendJson(res, 200, result);
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/testimonials') {
        const featuredOnly = parsedUrl.searchParams.get('featured') === 'true';
        const data = await catalogue.listPublicTestimonials(featuredOnly);
        sendJson(res, 200, { data });
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/visualizer-models') {
        const data = await catalogue.listPublicVisualizerModels();
        sendJson(res, 200, { data });
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/site-settings') {
        const keysRaw = parsedUrl.searchParams.get('keys');
        const keys = keysRaw
          ? keysRaw
              .split(',')
              .map((k) => k.trim())
              .filter(Boolean)
          : undefined;
        const data = await catalogue.listPublicSiteSettings(keys);
        sendJson(res, 200, { data });
        return;
      }

      // ------------------------------------------------------------------
      // Controlled enquiry submission (POST only; stricter rate limit)
      // ------------------------------------------------------------------
      if (method === 'POST' && pathname === '/api/v1/enquiries') {
        enquiryLimiter.check(clientIp);
        const body = await readJsonBody(req, 32_000);
        const data = await enquiries.submitEnquiry(body);
        deps.logger.info('Enquiry submitted', { requestId, enquiryId: data.enquiryId });
        sendJson(res, 201, { data });
        return;
      }

      // ------------------------------------------------------------------
      // Protected admin routes (strict Auth + RBAC enforced server-side)
      // ------------------------------------------------------------------
      if (isAdminRoute) {
        const user = await requireAuth(req, deps.tokenVerifier);
        assertAdmin(user);

        if (method === 'GET' && pathname === '/api/v1/admin/me') {
          sendJson(res, 200, { data: user });
          return;
        }

        if (method === 'POST' && pathname === '/api/v1/admin/categories') {
          const body = await readJsonBody(req);
          const data = await catalogue.createCategoryAdmin(body, user.userId);
          sendJson(res, 201, { data });
          return;
        }

        if (method === 'POST' && pathname === '/api/v1/admin/product-materials') {
          const body = await readJsonBody(req);
          const data = await catalogue.linkProductMaterialAdmin(body);
          sendJson(res, 201, { data });
          return;
        }

        if (method === 'POST' && pathname === '/api/v1/admin/testimonials') {
          const body = await readJsonBody(req);
          const data = await catalogue.createTestimonialAdmin(body, user.userId);
          sendJson(res, 201, { data });
          return;
        }

        if (method === 'GET' && pathname === '/api/v1/admin/enquiries') {
          const { page, pageSize } = parsePagination(parsedUrl.searchParams);
          const rawStatus = parsedUrl.searchParams.get('status');
          let status: EnquiryStatus | undefined;
          if (rawStatus) {
            if (!ENQUIRY_STATUSES.includes(rawStatus as EnquiryStatus)) {
              throw validationError('Invalid enquiry status filter');
            }
            status = rawStatus as EnquiryStatus;
          }
          const result = await enquiries.listAdminEnquiries({ status, page, pageSize });
          sendJson(res, 200, result);
          return;
        }

        const adminEnquiryMatch = /^\/api\/v1\/admin\/enquiries\/([^/]+)$/.exec(pathname);
        if (method === 'PATCH' && adminEnquiryMatch) {
          const body = await readJsonBody(req);
          const data = await enquiries.updateAdminEnquiry(
            decodeURIComponent(adminEnquiryMatch[1]!),
            body,
          );
          sendJson(res, 200, { data });
          return;
        }

        if (method === 'POST' && pathname === '/api/v1/admin/uploads/plan') {
          const body = await readJsonBody(req);
          const data = planValidatedUpload(body, deps.env.dataSource === 'supabase');
          sendJson(res, 200, { data });
          return;
        }
      }

      throw notFoundError(`Route not found: ${method} ${pathname}`);
    } catch (err) {
      const { statusCode, body } = toErrorResponse(err, requestId);
      if (statusCode >= 500) {
        deps.logger.error('Unhandled request error', {
          requestId,
          method,
          pathname,
          statusCode,
          errorName: err instanceof Error ? err.name : 'UnknownError',
        });
      } else {
        deps.logger.warn('Request rejected', {
          requestId,
          method,
          pathname,
          statusCode,
          code: body.error.code,
        });
      }
      sendJson(res, statusCode, body);
    }
  };
}
