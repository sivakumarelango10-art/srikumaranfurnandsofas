/**
 * Isolated IN-MEMORY development/test repository stub.
 * NEVER use in production! All sample entries are clearly marked "[DEV EXAMPLE]".
 * Zero fake testimonials, zero real customer names, zero real contact numbers.
 */

import type {
  CategoryRow,
  CustomerProjectRow,
  EnquiryRow,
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
import { conflictError } from '../utils/errors.ts';
import type {
  BackendRepository,
  EnquiryListFilter,
  PaginatedRows,
  ProductListFilter,
  ProjectListFilter,
} from './contracts.ts';

function nowIso(): string {
  return new Date().toISOString();
}

export function createInMemoryStubRepository(): BackendRepository {
  const ts = '2026-12-26T00:00:00.000Z';

  const profiles: ProfileRow[] = [];
  const categories: CategoryRow[] = [
    {
      id: '10000000-0000-4000-8000-000000000001',
      name: '[DEV EXAMPLE] L-Shaped Sofas',
      slug: 'dev-example-l-shaped-sofas',
      description: 'Placeholder category for isolated backend contract tests.',
      cover_image_bucket: null,
      cover_image_path: null,
      cover_image_alt: null,
      availability_status: 'available',
      status: 'published',
      is_featured: true,
      sort_order: 1,
      seo_title: null,
      seo_description: null,
      created_by: null,
      updated_by: null,
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      id: '10000000-0000-4000-8000-000000000004',
      name: '[DEV EXAMPLE] Draft Category',
      slug: 'dev-example-draft-category',
      description: 'Unpublished row for verifying visibility filtering.',
      cover_image_bucket: null,
      cover_image_path: null,
      cover_image_alt: null,
      availability_status: 'unavailable',
      status: 'draft',
      is_featured: false,
      sort_order: 2,
      seo_title: null,
      seo_description: null,
      created_by: null,
      updated_by: null,
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    },
  ];

  const products: ProductRow[] = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      category_id: '10000000-0000-4000-8000-000000000001',
      reference_code: 'DEV-L-001',
      name: '[DEV EXAMPLE] Modular L-Shape Model',
      slug: 'dev-example-modular-l-shape',
      short_description: 'Placeholder sofa product for contract testing.',
      description: null,
      dimensions: null,
      specifications: null,
      configuration_options: null,
      is_customizable: true,
      is_featured: true,
      featured_order: 1,
      availability_status: 'available',
      status: 'published',
      sort_order: 1,
      seo_title: null,
      seo_description: null,
      created_by: null,
      updated_by: null,
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      id: '20000000-0000-4000-8000-000000000003',
      category_id: '10000000-0000-4000-8000-000000000001',
      reference_code: 'DEV-DRAFT-001',
      name: '[DEV EXAMPLE] Unpublished Draft Model',
      slug: 'dev-example-unpublished-draft',
      short_description: 'Hidden from public API callers.',
      description: null,
      dimensions: null,
      specifications: null,
      configuration_options: null,
      is_customizable: true,
      is_featured: false,
      featured_order: 0,
      availability_status: 'unavailable',
      status: 'draft',
      sort_order: 2,
      seo_title: null,
      seo_description: null,
      created_by: null,
      updated_by: null,
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    },
  ];

  const productImages: ProductImageRow[] = [];
  const materials: MaterialRow[] = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      name: '[DEV EXAMPLE] Velvet',
      slug: 'dev-example-velvet',
      material_type: 'velvet',
      description: 'Placeholder velvet entry for contract tests.',
      care_instructions: null,
      pbr_tiling_scale: null,
      is_active: true,
      status: 'published',
      sort_order: 1,
      created_by: null,
      updated_by: null,
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      name: '[DEV EXAMPLE] Linen',
      slug: 'dev-example-linen',
      material_type: 'linen',
      description: 'Placeholder linen entry for contract tests.',
      care_instructions: null,
      pbr_tiling_scale: null,
      is_active: true,
      status: 'published',
      sort_order: 2,
      created_by: null,
      updated_by: null,
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    },
  ];

  const materialColors: MaterialColorRow[] = [
    {
      id: '40000000-0000-4000-8000-000000000001',
      material_id: '30000000-0000-4000-8000-000000000001',
      name: '[DEV] Warm Taupe',
      slug: 'warm-taupe',
      hex_code: '#8B7D6B',
      color_code: 'DEV-VLV-01',
      is_available: true,
      status: 'published',
      sort_order: 1,
      created_by: null,
      updated_by: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      id: '40000000-0000-4000-8000-000000000003',
      material_id: '30000000-0000-4000-8000-000000000002',
      name: '[DEV] Natural Sand',
      slug: 'natural-sand',
      hex_code: '#C9BFA8',
      color_code: 'DEV-LIN-01',
      is_available: true,
      status: 'published',
      sort_order: 1,
      created_by: null,
      updated_by: null,
      created_at: ts,
      updated_at: ts,
    },
  ];

  const materialImages: MaterialImageRow[] = [];
  const productMaterials: ProductMaterialRow[] = [
    {
      id: '50000000-0000-4000-8000-000000000001',
      product_id: '20000000-0000-4000-8000-000000000001',
      material_id: '30000000-0000-4000-8000-000000000001',
      material_color_id: '40000000-0000-4000-8000-000000000001',
      is_default: true,
      is_available: true,
      notes: null,
      sort_order: 1,
      created_at: ts,
      updated_at: ts,
    },
  ];

  const customerProjects: CustomerProjectRow[] = [];
  const projectImages: ProjectImageRow[] = [];
  const testimonials: TestimonialRow[] = [];
  const visualizerModels: VisualizerModelRow[] = [];
  const enquiries: EnquiryRow[] = [];

  const siteSettings: SiteSettingRow[] = [
    {
      key: 'business.name',
      value: 'Sri Kumaran Furn and Sofas',
      description: 'Confirmed official business name',
      is_public: true,
      updated_by: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      key: 'business.established_year',
      value: '[CONFIRM: 2000 OR 2018]',
      description: 'Pending owner confirmation between 2000 and 2018',
      is_public: false,
      updated_by: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      key: 'ui.colour_disclaimer',
      value:
        'On-screen fabric colours and 3D lighting previews are approximate. Actual upholstery appearance may vary slightly with lighting and display calibration.',
      description: 'Shown in Material Studio and 3D Visualiser',
      is_public: true,
      updated_by: null,
      created_at: ts,
      updated_at: ts,
    },
    {
      key: 'contact.whatsapp_number',
      value: null,
      description: 'Private placeholder until owner confirms verified WhatsApp number',
      is_public: false,
      updated_by: null,
      created_at: ts,
      updated_at: ts,
    },
  ];

  return {
    async getProfileById(id) {
      return profiles.find((p) => p.id === id) ?? null;
    },

    async listCategories(opts) {
      return categories
        .filter((c) => {
          if (c.deleted_at !== null) return false;
          if (!opts.includeUnpublished && c.status !== 'published') return false;
          if (!opts.includeUnavailable && c.availability_status === 'unavailable') return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    },

    async getCategoryById(id) {
      return categories.find((c) => c.id === id && c.deleted_at === null) ?? null;
    },

    async createCategory(data) {
      if (categories.some((c) => c.slug === data.slug && c.deleted_at === null)) {
        throw conflictError('A category with this slug already exists');
      }
      const row: CategoryRow = {
        ...data,
        id: crypto.randomUUID(),
        deleted_at: null,
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      categories.push(row);
      return row;
    },

    async updateCategory(id, patch) {
      const idx = categories.findIndex((c) => c.id === id && c.deleted_at === null);
      if (idx === -1) return null;
      const current = categories[idx]!;
      const updated: CategoryRow = { ...current, ...patch, id: current.id, updated_at: nowIso() };
      categories[idx] = updated;
      return updated;
    },

    async listProducts(filter: ProductListFilter): Promise<PaginatedRows<ProductRow>> {
      const pubCategoryIds = new Set(
        categories
          .filter((c) => c.deleted_at === null && (filter.includeUnpublished || c.status === 'published'))
          .map((c) => c.id),
      );

      let list = products.filter((p) => {
        if (p.deleted_at !== null) return false;
        if (!filter.includeUnpublished && p.status !== 'published') return false;
        if (!pubCategoryIds.has(p.category_id)) return false;
        if (filter.categorySlug) {
          const cat = categories.find((c) => c.id === p.category_id);
          if (!cat || cat.slug !== filter.categorySlug) return false;
        }
        if (filter.featured !== undefined && p.is_featured !== filter.featured) return false;
        if (filter.customizable !== undefined && p.is_customizable !== filter.customizable) {
          return false;
        }
        if (
          filter.availabilityStatus !== undefined &&
          p.availability_status !== filter.availabilityStatus
        ) {
          return false;
        }
        if (filter.search) {
          const needle = filter.search.toLowerCase();
          const hay = `${p.name} ${p.short_description ?? ''} ${p.reference_code}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      });

      if (filter.sort === 'name_asc') {
        list = list.sort((a, b) => a.name.localeCompare(b.name));
      } else if (filter.sort === 'newest') {
        list = list.sort((a, b) => b.created_at.localeCompare(a.created_at));
      } else {
        list = list.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
      }

      const start = (filter.page - 1) * filter.pageSize;
      return { rows: list.slice(start, start + filter.pageSize), total: list.length };
    },

    async getProductBySlug(slug, opts) {
      const p = products.find((row) => row.slug === slug && row.deleted_at === null);
      if (!p) return null;
      if (!opts?.includeUnpublished && p.status !== 'published') return null;
      const cat = categories.find((c) => c.id === p.category_id && c.deleted_at === null);
      if (!cat) return null;
      if (!opts?.includeUnpublished && cat.status !== 'published') return null;
      return p;
    },

    async getProductById(id) {
      return products.find((row) => row.id === id && row.deleted_at === null) ?? null;
    },

    async listProductImages(productId, opts) {
      return productImages
        .filter((img) => img.product_id === productId && (opts?.includeUnpublished || img.status === 'published'))
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async createProduct(data) {
      if (products.some((p) => p.slug === data.slug && p.deleted_at === null)) {
        throw conflictError('A product with this slug already exists');
      }
      if (products.some((p) => p.reference_code === data.reference_code && p.deleted_at === null)) {
        throw conflictError('A product with this reference_code already exists');
      }
      const row: ProductRow = {
        ...data,
        id: crypto.randomUUID(),
        deleted_at: null,
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      products.push(row);
      return row;
    },

    async updateProduct(id, patch) {
      const idx = products.findIndex((p) => p.id === id && p.deleted_at === null);
      if (idx === -1) return null;
      const current = products[idx]!;
      const updated: ProductRow = { ...current, ...patch, id: current.id, updated_at: nowIso() };
      products[idx] = updated;
      return updated;
    },

    async listMaterials(opts) {
      return materials
        .filter((m) => {
          if (m.deleted_at !== null) return false;
          if (!opts.includeUnpublished && (m.status !== 'published' || !m.is_active)) return false;
          if (opts.materialType && m.material_type !== opts.materialType) return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    },

    async getMaterialById(id) {
      return materials.find((m) => m.id === id && m.deleted_at === null) ?? null;
    },

    async listMaterialColors(materialId, opts) {
      return materialColors
        .filter((c) => {
          if (materialId && c.material_id !== materialId) return false;
          if (!opts?.includeUnpublished && (c.status !== 'published' || !c.is_available)) return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async getMaterialColorById(id) {
      return materialColors.find((c) => c.id === id) ?? null;
    },

    async listMaterialImages(materialId, opts) {
      return materialImages
        .filter((img) => {
          if (materialId && img.material_id !== materialId) return false;
          if (!opts?.includeUnpublished && img.status !== 'published') return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async listProductMaterials(productId, opts) {
      return productMaterials
        .filter((pm) => pm.product_id === productId && (opts?.includeUnavailable || pm.is_available))
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async createProductMaterial(data) {
      const row: ProductMaterialRow = {
        ...data,
        id: crypto.randomUUID(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      productMaterials.push(row);
      return row;
    },

    async listCustomerProjects(filter: ProjectListFilter): Promise<PaginatedRows<CustomerProjectRow>> {
      const list = customerProjects
        .filter((p) => {
          if (p.deleted_at !== null) return false;
          if (!filter.includeUnpublished && p.status !== 'published') return false;
          if (filter.categoryId && p.category_id !== filter.categoryId) return false;
          if (filter.materialId && p.material_id !== filter.materialId) return false;
          if (filter.featured !== undefined && p.is_featured !== filter.featured) return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order);
      const start = (filter.page - 1) * filter.pageSize;
      return { rows: list.slice(start, start + filter.pageSize), total: list.length };
    },

    async getCustomerProjectBySlug(slug, opts) {
      const row = customerProjects.find((p) => p.slug === slug && p.deleted_at === null);
      if (!row) return null;
      if (!opts?.includeUnpublished && row.status !== 'published') return null;
      return row;
    },

    async listProjectImages(projectId, opts) {
      return projectImages
        .filter((img) => img.project_id === projectId && (opts?.includeUnpublished || img.status === 'published'))
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async listTestimonials(opts) {
      return testimonials
        .filter((t) => {
          if (!opts.includeUnpublished && (t.status !== 'published' || !t.verified_consent)) {
            return false;
          }
          if (opts.featuredOnly && !t.is_featured) return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async createTestimonial(data) {
      const row: TestimonialRow = {
        ...data,
        id: crypto.randomUUID(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      testimonials.push(row);
      return row;
    },

    async updateTestimonial(id, patch) {
      const idx = testimonials.findIndex((t) => t.id === id);
      if (idx === -1) return null;
      const current = testimonials[idx]!;
      const updated: TestimonialRow = { ...current, ...patch, id: current.id, updated_at: nowIso() };
      testimonials[idx] = updated;
      return updated;
    },

    async listVisualizerModels(opts) {
      return visualizerModels
        .filter((v) => {
          if (opts.productId && v.product_id !== opts.productId) return false;
          if (!opts.includeUnpublished && (v.status !== 'published' || !v.is_active)) return false;
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order);
    },

    async getActiveVisualizerModelByProductId(productId) {
      return (
        visualizerModels.find(
          (v) => v.product_id === productId && v.is_active && v.status === 'published',
        ) ?? null
      );
    },

    async createEnquiry(data) {
      const row: EnquiryRow = {
        ...data,
        id: crypto.randomUUID(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      enquiries.unshift(row);
      return row;
    },

    async listEnquiries(filter: EnquiryListFilter): Promise<PaginatedRows<EnquiryRow>> {
      const filtered = enquiries.filter(
        (e) => filter.status === undefined || e.enquiry_status === filter.status,
      );
      const start = (filter.page - 1) * filter.pageSize;
      return { rows: filtered.slice(start, start + filter.pageSize), total: filtered.length };
    },

    async updateEnquiry(id, patch) {
      const idx = enquiries.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const current = enquiries[idx]!;
      const updated: EnquiryRow = { ...current, ...patch, id: current.id, updated_at: nowIso() };
      enquiries[idx] = updated;
      return updated;
    },

    async listSiteSettings(opts) {
      return siteSettings.filter((s) => {
        if (opts.publicOnly && !s.is_public) return false;
        if (opts.keys && opts.keys.length > 0 && !opts.keys.includes(s.key)) return false;
        return true;
      });
    },

    async getSiteSetting(key) {
      return siteSettings.find((s) => s.key === key) ?? null;
    },

    async upsertSiteSetting(data) {
      const idx = siteSettings.findIndex((s) => s.key === data.key);
      if (idx === -1) {
        const created: SiteSettingRow = {
          key: data.key,
          value: data.value,
          description: data.description ?? null,
          is_public: data.is_public,
          updated_by: data.updated_by,
          created_at: nowIso(),
          updated_at: nowIso(),
        };
        siteSettings.push(created);
        return created;
      }
      const current = siteSettings[idx]!;
      const updated: SiteSettingRow = {
        ...current,
        value: data.value,
        description: data.description !== undefined ? data.description : current.description,
        is_public: data.is_public,
        updated_by: data.updated_by,
        updated_at: nowIso(),
      };
      siteSettings[idx] = updated;
      return updated;
    },
  };
}
