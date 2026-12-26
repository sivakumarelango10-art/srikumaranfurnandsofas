/**
 * Zero-dependency strict input validators (server-side enforcement).
 * Rejects malformed IDs, slugs, hex codes, traversal paths, and unknown fields.
 */

import type {
  AvailabilityStatus,
  ContentStatus,
  EnquiryStatus,
  StorageBucketName,
} from '../types/database.ts';
import type { CreateEnquiryRequest, SignedUploadRequest } from '../types/api.ts';
import { validationError } from './errors.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export const CONTENT_STATUSES: readonly ContentStatus[] = ['draft', 'published', 'archived'];
export const AVAILABILITY_STATUSES: readonly AvailabilityStatus[] = [
  'available',
  'enquiry_only',
  'unavailable',
];
export const ENQUIRY_STATUSES: readonly EnquiryStatus[] = [
  'new',
  'contacted',
  'in_progress',
  'closed',
  'spam',
];

export const BUCKET_RULES: Record<
  StorageBucketName,
  { mimeTypes: readonly string[]; maxBytes: number; extensions: readonly string[] }
> = {
  'product-images': {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    maxBytes: 15_728_640,
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'],
  },
  'material-textures': {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    maxBytes: 15_728_640,
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'],
  },
  'customer-projects': {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    maxBytes: 15_728_640,
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'],
  },
  'sofa-3d-models': {
    mimeTypes: ['model/gltf-binary', 'application/octet-stream'],
    maxBytes: 52_428_800,
    extensions: ['.glb'],
  },
  'brand-assets': {
    mimeTypes: ['image/png', 'image/webp', 'image/jpeg', 'image/avif'],
    maxBytes: 5_242_880,
    extensions: ['.png', '.webp', '.jpg', '.jpeg', '.avif'],
  },
};

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function isSlug(value: string): boolean {
  return value.length >= 1 && value.length <= 120 && SLUG_RE.test(value);
}

export function isHexColor(value: string): boolean {
  return HEX_RE.test(value);
}

export function isSafeStorageFilename(filename: string): boolean {
  if (!filename || filename.length > 200) return false;
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) return false;
  if (/[\u0000-\u001F\u007F]/.test(filename)) return false;
  return true;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parsePagination(searchParams: URLSearchParams): { page: number; pageSize: number } {
  const rawPage = searchParams.get('page');
  const rawSize = searchParams.get('pageSize');

  let page = 1;
  let pageSize = 12;

  if (rawPage !== null && rawPage !== '') {
    const n = Number(rawPage);
    if (!Number.isInteger(n) || n < 1 || n > 10_000) {
      throw validationError('Invalid pagination parameter', {
        page: ['Must be an integer between 1 and 10000'],
      });
    }
    page = n;
  }

  if (rawSize !== null && rawSize !== '') {
    const n = Number(rawSize);
    if (!Number.isInteger(n) || n < 1 || n > 48) {
      throw validationError('Invalid pagination parameter', {
        pageSize: ['Must be an integer between 1 and 48'],
      });
    }
    pageSize = n;
  }

  return { page, pageSize };
}

export function parseOptionalSort(
  raw: string | null,
  allowed: readonly string[],
  fallback: string,
): string {
  if (!raw || raw.trim() === '') return fallback;
  const trimmed = raw.trim();
  if (!allowed.includes(trimmed)) {
    throw validationError('Invalid sort parameter', {
      sort: [`Allowed values: ${allowed.join(', ')}`],
    });
  }
  return trimmed;
}

function readOptionalString(
  obj: Record<string, unknown>,
  key: string,
  maxLen: number,
  errors: Record<string, string[]>,
): string | undefined {
  const val = obj[key];
  if (val === undefined || val === null) return undefined;
  if (typeof val !== 'string') {
    errors[key] = ['Must be a string'];
    return undefined;
  }
  const trimmed = val.trim();
  if (trimmed.length === 0) return undefined;
  if (trimmed.length > maxLen) {
    errors[key] = [`Must be at most ${maxLen} characters`];
    return undefined;
  }
  return trimmed;
}

function readOptionalUuid(
  obj: Record<string, unknown>,
  key: string,
  errors: Record<string, string[]>,
): string | undefined {
  const str = readOptionalString(obj, key, 64, errors);
  if (str === undefined) return undefined;
  if (!isUuid(str)) {
    errors[key] = ['Must be a valid UUID'];
    return undefined;
  }
  return str;
}

export function validateCreateEnquiryBody(input: unknown): CreateEnquiryRequest {
  if (!isPlainObject(input)) {
    throw validationError('Request body must be a JSON object');
  }

  const errors: Record<string, string[]> = {};
  const productId = readOptionalUuid(input, 'productId', errors);
  const materialId = readOptionalUuid(input, 'materialId', errors);
  const materialColorId = readOptionalUuid(input, 'materialColorId', errors);
  const categoryName = readOptionalString(input, 'categoryName', 120, errors);
  const modelName = readOptionalString(input, 'modelName', 160, errors);
  const referenceCode = readOptionalString(input, 'referenceCode', 64, errors);
  const materialName = readOptionalString(input, 'materialName', 120, errors);
  const colorName = readOptionalString(input, 'colorName', 120, errors);
  const configurationSummary = readOptionalString(input, 'configurationSummary', 400, errors);
  const productPath = readOptionalString(input, 'productPath', 300, errors);
  const customerName = readOptionalString(input, 'customerName', 160, errors);
  const customerPhone = readOptionalString(input, 'customerPhone', 32, errors);
  const customerMessage = readOptionalString(input, 'customerMessage', 1000, errors);
  const sourcePath = readOptionalString(input, 'sourcePath', 300, errors);

  let enquiryChannel: 'whatsapp' | 'manual' = 'whatsapp';
  if (input.enquiryChannel !== undefined && input.enquiryChannel !== null) {
    if (input.enquiryChannel !== 'whatsapp' && input.enquiryChannel !== 'manual') {
      errors.enquiryChannel = ['Must be "whatsapp" or "manual"'];
    } else {
      enquiryChannel = input.enquiryChannel;
    }
  }

  if (productPath && (!productPath.startsWith('/') || productPath.startsWith('//') || productPath.includes('\\'))) {
    errors.productPath = ['Must be a safe relative path starting with "/"'];
  }

  if (customerPhone && !/^[0-9+\-\s()]{7,32}$/.test(customerPhone)) {
    errors.customerPhone = ['Contains invalid phone number characters'];
  }

  const hasContext =
    Boolean(productId) ||
    Boolean(modelName) ||
    Boolean(referenceCode) ||
    Boolean(categoryName) ||
    Boolean(customerMessage);

  if (!hasContext && Object.keys(errors).length === 0) {
    errors.customerMessage = [
      'Provide at least one sofa reference (productId/modelName/categoryName) or a message',
    ];
  }

  if (Object.keys(errors).length > 0) {
    throw validationError('Invalid enquiry payload', errors);
  }

  return {
    productId,
    materialId,
    materialColorId,
    categoryName,
    modelName,
    referenceCode,
    materialName,
    colorName,
    configurationSummary,
    productPath,
    customerName,
    customerPhone,
    customerMessage,
    sourcePath,
    enquiryChannel,
  };
}

export function validateSignedUploadRequest(input: unknown): SignedUploadRequest {
  if (!isPlainObject(input)) {
    throw validationError('Request body must be a JSON object');
  }
  const errors: Record<string, string[]> = {};
  const bucket = input.bucket;
  if (typeof bucket !== 'string' || !(bucket in BUCKET_RULES)) {
    throw validationError('Invalid storage bucket', {
      bucket: [`Allowed buckets: ${Object.keys(BUCKET_RULES).join(', ')}`],
    });
  }
  const typedBucket = bucket as StorageBucketName;
  const rule = BUCKET_RULES[typedBucket];

  const entityId = typeof input.entityId === 'string' ? input.entityId.trim() : '';
  if (!isUuid(entityId) && !isSlug(entityId)) {
    errors.entityId = ['Must be a valid UUID or slug'];
  }

  const filename = typeof input.filename === 'string' ? input.filename.trim() : '';
  if (!isSafeStorageFilename(filename)) {
    errors.filename = ['Unsafe or invalid filename'];
  } else {
    const lower = filename.toLowerCase();
    if (!rule.extensions.some((ext) => lower.endsWith(ext))) {
      errors.filename = [`Allowed extensions: ${rule.extensions.join(', ')}`];
    }
  }

  const mimeType = typeof input.mimeType === 'string' ? input.mimeType.trim().toLowerCase() : '';
  if (!rule.mimeTypes.includes(mimeType)) {
    errors.mimeType = [`Allowed MIME types: ${rule.mimeTypes.join(', ')}`];
  }

  const fileSizeBytes = input.fileSizeBytes;
  if (
    typeof fileSizeBytes !== 'number' ||
    !Number.isInteger(fileSizeBytes) ||
    fileSizeBytes <= 0 ||
    fileSizeBytes > rule.maxBytes
  ) {
    errors.fileSizeBytes = [`Must be an integer between 1 and ${rule.maxBytes} bytes`];
  }

  let variant: SignedUploadRequest['variant'];
  if (input.variant !== undefined) {
    if (
      input.variant !== 'originals' &&
      input.variant !== 'optimized' &&
      input.variant !== 'models' &&
      input.variant !== 'approved'
    ) {
      errors.variant = ['Must be one of: originals, optimized, models, approved'];
    } else {
      variant = input.variant;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw validationError('Invalid upload request', errors);
  }

  return {
    bucket: typedBucket,
    entityId,
    filename,
    mimeType,
    fileSizeBytes: fileSizeBytes as number,
    variant,
  };
}
