/**
 * Storage path planning & validation service.
 * Live signed-upload generation is disabled during the offline preparation phase
 * until Supabase Storage buckets (0004_storage_policies.sql) are connected.
 */

import type { SignedUploadPlan } from '../types/api.ts';
import { validateSignedUploadRequest } from '../utils/validation.ts';

function extractLowerExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.slice(dot).toLowerCase() : '';
}

export function planValidatedUpload(
  rawBody: unknown,
  liveSupabaseConnected: boolean,
): SignedUploadPlan {
  const req = validateSignedUploadRequest(rawBody);
  const ext = extractLowerExtension(req.filename);
  const uuid = crypto.randomUUID();
  const folder =
    req.variant ??
    (req.bucket === 'sofa-3d-models'
      ? 'models'
      : req.bucket === 'brand-assets'
        ? 'approved'
        : 'optimized');

  const objectPath = `${folder}/${req.entityId}/${uuid}${ext}`;

  return {
    bucket: req.bucket,
    objectPath,
    expiresInSeconds: 300,
    liveSigningEnabled: liveSupabaseConnected,
    note: liveSupabaseConnected
      ? 'Call Supabase Storage createSignedUploadUrl for this validated objectPath.'
      : 'Offline preparation mode: upload validated locally; live signing disabled until Supabase is connected.',
  };
}
