/**
 * Shared PostgreSQL row types matching database/migrations/0001_initial_schema.sql.
 * Keep in sync with generated Supabase types once connected to a local/dev instance.
 */

export type UserRole = 'user' | 'admin' | 'super_admin';
export type ContentStatus = 'draft' | 'published' | 'archived';
export type AvailabilityStatus = 'available' | 'enquiry_only' | 'unavailable';
export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';
export type MaterialImageRole =
  | 'swatch'
  | 'closeup'
  | 'pbr_albedo'
  | 'pbr_normal'
  | 'pbr_roughness'
  | 'pbr_ao'
  | 'pbr_sheen';
export type EnquiryChannel = 'whatsapp' | 'manual';
export type EnquiryStatus = 'new' | 'contacted' | 'in_progress' | 'closed' | 'spam';
export type CompressionType = 'none' | 'draco' | 'meshopt';
export type StorageBucketName =
  | 'product-images'
  | 'material-textures'
  | 'customer-projects'
  | 'sofa-3d-models'
  | 'brand-assets';

export interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_image_bucket: 'product-images' | 'brand-assets' | null;
  cover_image_path: string | null;
  cover_image_alt: string | null;
  availability_status: AvailabilityStatus;
  status: ContentStatus;
  is_featured: boolean;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  category_id: string;
  reference_code: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  dimensions: Record<string, unknown> | null;
  specifications: Record<string, unknown> | null;
  configuration_options: Record<string, unknown> | unknown[] | null;
  is_customizable: boolean;
  is_featured: boolean;
  featured_order: number;
  availability_status: AvailabilityStatus;
  status: ContentStatus;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  storage_bucket: 'product-images';
  storage_path: string;
  optimized_path: string | null;
  alt_text: string;
  width: number | null;
  height: number | null;
  mime_type: ImageMimeType;
  file_size_bytes: number;
  is_primary: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialRow {
  id: string;
  name: string;
  slug: string;
  material_type: string;
  description: string | null;
  care_instructions: string | null;
  pbr_tiling_scale: Record<string, unknown> | null;
  is_active: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialColorRow {
  id: string;
  material_id: string;
  name: string;
  slug: string;
  hex_code: string;
  color_code: string | null;
  is_available: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialImageRow {
  id: string;
  material_id: string;
  material_color_id: string | null;
  storage_bucket: 'material-textures';
  storage_path: string;
  optimized_path: string | null;
  image_role: MaterialImageRole;
  alt_text: string;
  width: number | null;
  height: number | null;
  mime_type: ImageMimeType;
  file_size_bytes: number;
  is_primary: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductMaterialRow {
  id: string;
  product_id: string;
  material_id: string;
  material_color_id: string | null;
  is_default: boolean;
  is_available: boolean;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerProjectRow {
  id: string;
  title: string;
  slug: string;
  category_id: string | null;
  product_id: string | null;
  model_name_label: string | null;
  material_id: string | null;
  material_label: string | null;
  material_color_id: string | null;
  color_label: string | null;
  description: string | null;
  completion_date: string | null;
  is_featured: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectImageRow {
  id: string;
  project_id: string;
  storage_bucket: 'customer-projects';
  storage_path: string;
  optimized_path: string | null;
  alt_text: string;
  width: number | null;
  height: number | null;
  mime_type: ImageMimeType;
  file_size_bytes: number;
  is_primary: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestimonialRow {
  id: string;
  project_id: string | null;
  customer_display_name: string | null;
  quote: string;
  verified_consent: boolean;
  recorded_date: string | null;
  is_featured: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EnquiryRow {
  id: string;
  product_id: string | null;
  material_id: string | null;
  material_color_id: string | null;
  reference_code: string | null;
  category_name: string | null;
  model_name: string | null;
  material_name: string | null;
  color_name: string | null;
  configuration_summary: string | null;
  product_url: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_message: string | null;
  enquiry_channel: EnquiryChannel;
  enquiry_status: EnquiryStatus;
  whatsapp_url_generated: boolean;
  source_path: string | null;
  admin_notes: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisualizerModelRow {
  id: string;
  product_id: string;
  version: string;
  storage_bucket: 'sofa-3d-models';
  glb_storage_path: string;
  fallback_image_bucket: 'product-images' | 'brand-assets' | null;
  fallback_image_path: string | null;
  file_size_bytes: number;
  triangle_count: number | null;
  compression_type: CompressionType;
  camera_config: Record<string, unknown>;
  material_slots: unknown[];
  is_active: boolean;
  status: ContentStatus;
  sort_order: number;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettingRow {
  key: string;
  value: unknown;
  description: string | null;
  is_public: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
