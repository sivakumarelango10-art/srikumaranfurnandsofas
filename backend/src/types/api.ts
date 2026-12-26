/**
 * Shared frontend ↔ backend API DTO contracts (camelCase).
 * Elango consumes these types strictly; coordinate breaking changes before editing.
 */

import type {
  AvailabilityStatus,
  CompressionType,
  ContentStatus,
  EnquiryChannel,
  EnquiryStatus,
  ImageMimeType,
  MaterialImageRole,
  StorageBucketName,
  UserRole,
} from './database.ts';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    fieldErrors?: Record<string, string[]>;
    requestId: string;
  };
}

export interface SingleResponse<T> {
  data: T;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  coverImageBucket: 'product-images' | 'brand-assets' | null;
  coverImagePath: string | null;
  coverImageAlt: string | null;
  availabilityStatus: AvailabilityStatus;
  isFeatured: boolean;
  sortOrder: number;
}

export interface MediaAssetDto {
  id: string;
  storageBucket: StorageBucketName;
  storagePath: string;
  optimizedPath: string | null;
  altText: string;
  width: number | null;
  height: number | null;
  mimeType: ImageMimeType;
  fileSizeBytes: number;
  isPrimary: boolean;
  sortOrder: number;
}

export interface MaterialColorDto {
  id: string;
  materialId: string;
  name: string;
  slug: string;
  hexCode: string;
  colorCode: string | null;
  isAvailable: boolean;
  sortOrder: number;
}

export interface MaterialImageDto extends MediaAssetDto {
  materialId: string;
  materialColorId: string | null;
  imageRole: MaterialImageRole;
}

export interface MaterialDto {
  id: string;
  name: string;
  slug: string;
  materialType: string;
  description: string | null;
  careInstructions: string | null;
  pbrTilingScale: Record<string, unknown> | null;
  isActive: boolean;
  sortOrder: number;
  colors: MaterialColorDto[];
  images: MaterialImageDto[];
}

export interface ProductMaterialCompatibilityDto {
  id: string;
  productId: string;
  materialId: string;
  materialName: string;
  materialSlug: string;
  materialColorId: string | null;
  colorName: string | null;
  hexCode: string | null;
  isDefault: boolean;
  isAvailable: boolean;
  notes: string | null;
}

export interface ProductSummaryDto {
  id: string;
  categoryId: string;
  categorySlug: string | null;
  categoryName: string | null;
  referenceCode: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  primaryImage: MediaAssetDto | null;
  isCustomizable: boolean;
  isFeatured: boolean;
  availabilityStatus: AvailabilityStatus;
  has3dModel: boolean;
  sortOrder: number;
}

export interface ProductDetailDto extends ProductSummaryDto {
  description: string | null;
  dimensions: Record<string, unknown> | null;
  specifications: Record<string, unknown> | null;
  configurationOptions: Record<string, unknown> | unknown[] | null;
  seoTitle: string | null;
  seoDescription: string | null;
  images: MediaAssetDto[];
  compatibleMaterials: ProductMaterialCompatibilityDto[];
  activeVisualizerModelId: string | null;
}

export interface CustomerProjectDto {
  id: string;
  title: string;
  slug: string;
  categoryId: string | null;
  productId: string | null;
  modelNameLabel: string | null;
  materialId: string | null;
  materialLabel: string | null;
  materialColorId: string | null;
  colorLabel: string | null;
  description: string | null;
  completionDate: string | null;
  isFeatured: boolean;
  sortOrder: number;
  images: MediaAssetDto[];
}

export interface TestimonialDto {
  id: string;
  projectId: string | null;
  customerDisplayName: string | null;
  quote: string;
  verifiedConsent: boolean;
  recordedDate: string | null;
  isFeatured: boolean;
  sortOrder: number;
}

export interface VisualizerModelDto {
  id: string;
  productId: string;
  productSlug: string | null;
  productName: string | null;
  referenceCode: string | null;
  version: string;
  storageBucket: 'sofa-3d-models';
  glbStoragePath: string;
  fallbackImageBucket: 'product-images' | 'brand-assets' | null;
  fallbackImagePath: string | null;
  fileSizeBytes: number;
  triangleCount: number | null;
  compressionType: CompressionType;
  cameraConfig: Record<string, unknown>;
  materialSlots: unknown[];
  isActive: boolean;
  sortOrder: number;
}

export interface CreateEnquiryRequest {
  productId?: string | undefined;
  materialId?: string | undefined;
  materialColorId?: string | undefined;
  categoryName?: string | undefined;
  modelName?: string | undefined;
  referenceCode?: string | undefined;
  materialName?: string | undefined;
  colorName?: string | undefined;
  configurationSummary?: string | undefined;
  productPath?: string | undefined;
  customerName?: string | undefined;
  customerPhone?: string | undefined;
  customerMessage?: string | undefined;
  sourcePath?: string | undefined;
  enquiryChannel?: EnquiryChannel | undefined;
}

export interface CreateEnquiryResponse {
  enquiryId: string;
  whatsappUrl: string | null;
  previewMessage: string;
  canonicalProductUrl: string | null;
  status: EnquiryStatus;
}

export interface AdminEnquiryDto {
  id: string;
  productId: string | null;
  materialId: string | null;
  materialColorId: string | null;
  referenceCode: string | null;
  categoryName: string | null;
  modelName: string | null;
  materialName: string | null;
  colorName: string | null;
  configurationSummary: string | null;
  productUrl: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerMessage: string | null;
  enquiryChannel: EnquiryChannel;
  enquiryStatus: EnquiryStatus;
  whatsappUrlGenerated: boolean;
  sourcePath: string | null;
  adminNotes: string | null;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSiteSettingDto {
  key: string;
  value: unknown;
}

export interface AuthUserContext {
  userId: string;
  email: string | null;
  role: UserRole;
  isActive: boolean;
}

export interface AdminMutationStatusInput {
  status?: ContentStatus | undefined;
  availabilityStatus?: AvailabilityStatus | undefined;
}

export interface SignedUploadRequest {
  bucket: StorageBucketName;
  entityId: string;
  filename: string;
  mimeType: string;
  fileSizeBytes: number;
  variant?: 'originals' | 'optimized' | 'models' | 'approved' | undefined;
}

export interface SignedUploadPlan {
  bucket: StorageBucketName;
  objectPath: string;
  expiresInSeconds: number;
  liveSigningEnabled: boolean;
  note: string;
}
