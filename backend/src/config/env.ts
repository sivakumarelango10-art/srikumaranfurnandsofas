/**
 * Typed environment configuration loader.
 * Never logs or exposes private credentials to browser clients.
 */

export type NodeEnv = 'development' | 'test' | 'production';
export type DataSourceMode = 'stub' | 'supabase';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface BackendEnv {
  nodeEnv: NodeEnv;
  host: string;
  port: number;
  logLevel: LogLevel;
  dataSource: DataSourceMode;
  corsAllowedOrigins: string[];
  publicSiteUrl: string;
  whatsappBusinessNumber: string | null;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  enquiryRateLimitMaxRequests: number;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  supabaseJwksUrl: string | null;
  supabaseSecretKey: string | null;
  databaseUrl: string | null;
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string): number {
  if (!raw || raw.trim() === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid environment variable ${name}: expected positive integer`);
  }
  return parsed;
}

function parseUrlOrNull(raw: string | undefined, name: string): string | null {
  if (!raw || raw.trim() === '') return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error(`Invalid environment variable ${name}: must be a valid URL`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Invalid environment variable ${name}: must use http or https`);
  }
  return url.toString().replace(/\/+$/, '');
}

export function loadEnv(source: Record<string, string | undefined> = process.env): BackendEnv {
  const rawEnv = source.NODE_ENV ?? 'development';
  if (rawEnv !== 'development' && rawEnv !== 'test' && rawEnv !== 'production') {
    throw new Error(`Invalid NODE_ENV: "${rawEnv}"`);
  }

  const rawSource = source.DATA_SOURCE ?? 'stub';
  if (rawSource !== 'stub' && rawSource !== 'supabase') {
    throw new Error(`Invalid DATA_SOURCE: "${rawSource}" (expected "stub" or "supabase")`);
  }

  const rawLevel = source.LOG_LEVEL ?? 'info';
  if (rawLevel !== 'debug' && rawLevel !== 'info' && rawLevel !== 'warn' && rawLevel !== 'error') {
    throw new Error(`Invalid LOG_LEVEL: "${rawLevel}"`);
  }

  const port = parsePositiveInt(source.PORT, 4000, 'PORT');
  const publicSiteUrl =
    parseUrlOrNull(source.PUBLIC_SITE_URL, 'PUBLIC_SITE_URL') ?? 'http://localhost:3000';

  const corsAllowedOrigins = (source.CORS_ALLOWED_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter((o) => o.length > 0);

  if (rawEnv === 'production' && corsAllowedOrigins.includes('*')) {
    throw new Error('CORS_ALLOWED_ORIGINS must not contain "*" in production');
  }

  const rawPhone = (source.WHATSAPP_BUSINESS_NUMBER ?? '').replace(/[^0-9]/g, '');
  const whatsappBusinessNumber = rawPhone.length >= 7 && rawPhone.length <= 15 ? rawPhone : null;

  const supabaseUrl = parseUrlOrNull(source.SUPABASE_URL, 'SUPABASE_URL');
  const supabasePublishableKey =
    source.SUPABASE_PUBLISHABLE_KEY && source.SUPABASE_PUBLISHABLE_KEY.trim().length > 0
      ? source.SUPABASE_PUBLISHABLE_KEY.trim()
      : null;
  const supabaseJwksUrl = parseUrlOrNull(source.SUPABASE_JWKS_URL, 'SUPABASE_JWKS_URL');
  const supabaseSecretKey =
    source.SUPABASE_SECRET_KEY && source.SUPABASE_SECRET_KEY.trim().length > 0
      ? source.SUPABASE_SECRET_KEY.trim()
      : null;
  const databaseUrl =
    source.DATABASE_URL && source.DATABASE_URL.trim().length > 0 ? source.DATABASE_URL.trim() : null;

  if (rawSource === 'supabase' && (!supabaseUrl || !supabaseSecretKey)) {
    throw new Error('DATA_SOURCE=supabase requires both SUPABASE_URL and SUPABASE_SECRET_KEY');
  }

  if (rawEnv === 'production' && rawSource === 'stub') {
    throw new Error('Refusing to start in production with DATA_SOURCE=stub');
  }

  return {
    nodeEnv: rawEnv,
    host: source.HOST?.trim() || '127.0.0.1',
    port,
    logLevel: rawLevel,
    dataSource: rawSource,
    corsAllowedOrigins,
    publicSiteUrl,
    whatsappBusinessNumber,
    rateLimitWindowMs: parsePositiveInt(source.RATE_LIMIT_WINDOW_MS, 60_000, 'RATE_LIMIT_WINDOW_MS'),
    rateLimitMaxRequests: parsePositiveInt(
      source.RATE_LIMIT_MAX_REQUESTS,
      60,
      'RATE_LIMIT_MAX_REQUESTS',
    ),
    enquiryRateLimitMaxRequests: parsePositiveInt(
      source.ENQUIRY_RATE_LIMIT_MAX_REQUESTS,
      10,
      'ENQUIRY_RATE_LIMIT_MAX_REQUESTS',
    ),
    supabaseUrl,
    supabasePublishableKey,
    supabaseJwksUrl,
    supabaseSecretKey,
    databaseUrl,
  };
}
