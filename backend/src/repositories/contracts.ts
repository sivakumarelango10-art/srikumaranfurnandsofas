/**
 * Data access contract separating business services from PostgreSQL / Supabase.
 * Enables isolated testing with inMemoryStub.ts and seamless Supabase hookup via supabaseRest.ts.
 */

import type {
  AvailabilityStatus,
  CategoryRow,
  ContentStatus,
  CustomerProjectRow,
  EnquiryRow,
  EnquiryStatus,
  MaterialColorRow,
  MaterialImageRow,
  MaterialRow,
  ProductImageRow,
  ProductMaterialRow,
  ProductRow,
  ProfileRow,
  ProjectImageRow,
  SiteSettingRow,
  TestimonialRow,
  VisualizerModelRow,
} from '../types/database.ts';

export interface ProductListFilter {
  categorySlug?: string | undefined;
  featured?: boolean | undefined;
  customizable?: boolean | undefined;
  availabilityStatus?: AvailabilityStatus | undefined;
  search?: string | undefined;
  includeUnpublished?: boolean | undefined;
  page: number;
  pageSize: number;
  sort: 'sort_order' | 'newest' | 'name_asc';
}

export interface ProjectListFilter {
  categoryId?: string | undefined;
  materialId?: string | undefined;
  featured?: boolean | undefined;
  includeUnpublished?: boolean | undefined;
  page: number;
  pageSize: number;
}

export interface EnquiryListFilter {
  status?: EnquiryStatus | undefined;
  page: number;
  pageSize: number;
}

export interface PaginatedRows<T> {
  rows: T[];
  total: number;
}

export interface BackendRepository {
  getProfileById(id: string): Promise<ProfileRow | null>;

  // Categories
  listCategories(opts: { includeUnpublished?: boolean; includeUnavailable?: boolean }): Promise<CategoryRow[]>;
  getCategoryById(id: string): Promise<CategoryRow | null>;
  createCategory(data: Omit<CategoryRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>): Promise<CategoryRow>;
  updateCategory(id: string, patch: Partial<CategoryRow>): Promise<CategoryRow | null>;

  // Products & images
  listProducts(filter: ProductListFilter): Promise<PaginatedRows<ProductRow>>;
  getProductBySlug(slug: string, opts?: { includeUnpublished?: boolean }): Promise<ProductRow | null>;
  getProductById(id: string): Promise<ProductRow | null>;
  listProductImages(productId: string, opts?: { includeUnpublished?: boolean }): Promise<ProductImageRow[]>;
  createProduct(data: Omit<ProductRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>): Promise<ProductRow>;
  updateProduct(id: string, patch: Partial<ProductRow>): Promise<ProductRow | null>;

  // Materials, colours & images
  listMaterials(opts: { includeUnpublished?: boolean; materialType?: string }): Promise<MaterialRow[]>;
  getMaterialById(id: string): Promise<MaterialRow | null>;
  listMaterialColors(materialId?: string, opts?: { includeUnpublished?: boolean }): Promise<MaterialColorRow[]>;
  getMaterialColorById(id: string): Promise<MaterialColorRow | null>;
  listMaterialImages(materialId?: string, opts?: { includeUnpublished?: boolean }): Promise<MaterialImageRow[]>;
  listProductMaterials(productId: string, opts?: { includeUnavailable?: boolean }): Promise<ProductMaterialRow[]>;
  createProductMaterial(data: Omit<ProductMaterialRow, 'id' | 'created_at' | 'updated_at'>): Promise<ProductMaterialRow>;

  // Customer projects & images
  listCustomerProjects(filter: ProjectListFilter): Promise<PaginatedRows<CustomerProjectRow>>;
  getCustomerProjectBySlug(slug: string, opts?: { includeUnpublished?: boolean }): Promise<CustomerProjectRow | null>;
  listProjectImages(projectId: string, opts?: { includeUnpublished?: boolean }): Promise<ProjectImageRow[]>;

  // Testimonials
  listTestimonials(opts: { includeUnpublished?: boolean; featuredOnly?: boolean }): Promise<TestimonialRow[]>;
  createTestimonial(data: Omit<TestimonialRow, 'id' | 'created_at' | 'updated_at'>): Promise<TestimonialRow>;
  updateTestimonial(id: string, patch: Partial<TestimonialRow>): Promise<TestimonialRow | null>;

  // 3D Visualizer models
  listVisualizerModels(opts: { includeUnpublished?: boolean; productId?: string }): Promise<VisualizerModelRow[]>;
  getActiveVisualizerModelByProductId(productId: string): Promise<VisualizerModelRow | null>;

  // Enquiries (private — server-side insert, admin-only read/update)
  createEnquiry(data: Omit<EnquiryRow, 'id' | 'created_at' | 'updated_at'>): Promise<EnquiryRow>;
  listEnquiries(filter: EnquiryListFilter): Promise<PaginatedRows<EnquiryRow>>;
  updateEnquiry(
    id: string,
    patch: Partial<Pick<EnquiryRow, 'enquiry_status' | 'admin_notes' | 'assigned_to'>>,
  ): Promise<EnquiryRow | null>;

  // Site settings
  listSiteSettings(opts: { publicOnly: boolean; keys?: string[] }): Promise<SiteSettingRow[]>;
  getSiteSetting(key: string): Promise<SiteSettingRow | null>;
  upsertSiteSetting(data: {
    key: string;
    value: unknown;
    description?: string | null;
    is_public: boolean;
    updated_by: string | null;
  }): Promise<SiteSettingRow>;

  // Utility
  setCategoryStatus?(id: string, status: ContentStatus): Promise<CategoryRow | null>;
}
