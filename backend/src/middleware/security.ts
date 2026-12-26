/**
 * Security middleware: headers, strict CORS allowlist, body size limit,
 * request correlation ID, and sliding-window rate limiter.
 *
 * NOTE: In-memory rate limiting protects single-instance development/staging.
 * For multi-instance production, swap for a shared store (e.g., Redis/Upstash).
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import { payloadTooLargeError, rateLimitedError, validationError } from '../utils/errors.ts';

export function getRequestId(req: IncomingMessage): string {
  const header = req.headers['x-request-id'];
  if (typeof header === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(header)) {
    return header;
  }
  return crypto.randomUUID();
}

export function applySecurityHeaders(
  req: IncomingMessage,
  res: ServerResponse,
  requestId: string,
  corsAllowedOrigins: readonly string[],
  isAdminOrPrivate: boolean,
): boolean {
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  if (isAdminOrPrivate) {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('Pragma', 'no-cache');
  }

  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.length > 0) {
    const normalized = origin.replace(/\/+$/, '');
    if (corsAllowedOrigins.includes(normalized)) {
      res.setHeader('Access-Control-Allow-Origin', normalized);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Request-Id',
      );
      res.setHeader('Access-Control-Max-Age', '600');
      return true;
    }
    return false;
  }
  return true;
}

export async function readJsonBody(
  req: IncomingMessage,
  maxBytes = 100_000,
): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw payloadTooLargeError(`JSON body exceeds maximum size of ${maxBytes} bytes`);
    }
    chunks.push(buf);
  }

  if (total === 0) return {};
  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(raw);
  } catch {
    throw validationError('Malformed JSON request body');
  }
}

export interface RateLimiter {
  check(key: string): void;
  reset(): void;
}

export function createRateLimiter(windowMs: number, maxRequests: number): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key: string) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const existing = hits.get(key);
      const recent = existing ? existing.filter((ts) => ts > cutoff) : [];

      if (recent.length >= maxRequests) {
        hits.set(key, recent);
        throw rateLimitedError();
      }

      recent.push(now);
      hits.set(key, recent);

      // Periodic prune to avoid unbounded growth in long-running processes
      if (hits.size > 5_000) {
        for (const [k, timestamps] of hits) {
          const filtered = timestamps.filter((ts) => ts > cutoff);
          if (filtered.length === 0) hits.delete(k);
          else hits.set(k, filtered);
        }
      }
    },
    reset() {
      hits.clear();
    },
  };
}
