/**
 * Authentication & RBAC authorisation guards (server-side enforcement only).
 * Fails closed: missing tokens → 401, inactive or insufficient role → 403.
 */

import type { IncomingMessage } from 'node:http';
import type { AuthUserContext } from '../types/api.ts';
import type { ProfileRow } from '../types/database.ts';
import {
  forbiddenError,
  serviceUnavailableError,
  unauthenticatedError,
} from '../utils/errors.ts';

export type TokenVerifier = (accessToken: string) => Promise<AuthUserContext | null>;

export function extractBearerToken(req: IncomingMessage): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const token = match?.[1]?.trim();
  return token && token.length > 0 ? token : null;
}

export async function requireAuth(
  req: IncomingMessage,
  verifier: TokenVerifier | null,
): Promise<AuthUserContext> {
  if (!verifier) {
    throw serviceUnavailableError(
      'Authentication verifier is not configured (connect Supabase Auth before enabling admin access)',
    );
  }
  const token = extractBearerToken(req);
  if (!token) {
    throw unauthenticatedError('Missing Bearer access token');
  }
  const user = await verifier(token);
  if (!user) {
    throw unauthenticatedError('Invalid or expired access token');
  }
  if (!user.isActive) {
    throw forbiddenError('Account is deactivated');
  }
  return user;
}

export function assertAdmin(user: AuthUserContext): void {
  if (!user.isActive || (user.role !== 'admin' && user.role !== 'super_admin')) {
    throw forbiddenError('Administrator role required');
  }
}

export function assertSuperAdmin(user: AuthUserContext): void {
  if (!user.isActive || user.role !== 'super_admin') {
    throw forbiddenError('Super administrator role required');
  }
}

/**
 * Factory for Supabase Auth token verification (activated only when connected).
 * Fetches verified auth user via /auth/v1/user, then looks up role from public.profiles
 * (NEVER trusting user-editable user_metadata claims!).
 */
export function createSupabaseTokenVerifier(
  supabaseUrl: string,
  supabaseSecretKey: string,
  fetchProfile: (userId: string) => Promise<ProfileRow | null>,
): TokenVerifier {
  const baseUrl = supabaseUrl.replace(/\/+$/, '');

  return async (accessToken: string): Promise<AuthUserContext | null> => {
    const res = await fetch(`${baseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: supabaseSecretKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) return null;

    const authUser = (await res.json()) as { id?: unknown; email?: unknown };
    if (typeof authUser.id !== 'string' || authUser.id.length === 0) return null;

    const profile = await fetchProfile(authUser.id);
    if (!profile) {
      return {
        userId: authUser.id,
        email: typeof authUser.email === 'string' ? authUser.email : null,
        role: 'user',
        isActive: false,
      };
    }

    return {
      userId: profile.id,
      email: profile.email ?? (typeof authUser.email === 'string' ? authUser.email : null),
      role: profile.role,
      isActive: profile.is_active,
    };
  };
}
