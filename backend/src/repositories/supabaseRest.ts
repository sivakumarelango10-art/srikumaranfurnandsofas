/**
 * Supabase PostgREST adapter (server-only, uses SUPABASE_URL + SUPABASE_SECRET_KEY).
 *
 * IMPORTANT:
 * - NOT instantiated during the offline preparation phase (DATA_SOURCE=stub by default).
 * - Uses parameterised PostgREST query strings via URLSearchParams — zero raw SQL concatenation.
 * - Never pass secrets to frontend code or log Authorization/apikey headers.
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
import { conflictError, serviceUnavailableError } from '../utils/errors.ts';
import type {
  BackendRepository,
  EnquiryListFilter,
  PaginatedRows,
  ProductListFilter,
  ProjectListFilter,
} from './contracts.ts';

function parseTotalFromContentRange(header: string | null, fallbackLen: number): number {
  if (!header) return fallbackLen;
  const slashIdx = header.indexOf('/');
  if (slashIdx === -1) return fallbackLen;
  const rawTotal = header.slice(slashIdx + 1).trim();
  const parsed = Number.parseInt(rawTotal, 10);
  return Number.isFinite(parsed) ? parsed : fallbackLen;
}

export function createSupabaseRestRepository(
  supabaseUrl: string,
  supabaseSecretKey: string,
): BackendRepository {
  const restBase = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1`;

  async function request<T>(
    table: string,
    opts: {
      method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
      query?: URLSearchParams;
      body?: unknown;
      prefer?: string;
    } = {},
  ): Promise<{ data: T; contentRange: string | null }> {
    const url = opts.query ? `${restBase}/${table}?${opts.query.toString()}` : `${restBase}/${table}`;
    const headers: Record<string, string> = {
      apikey: supabaseSecretKey,
      Authorization: `Bearer ${supabaseSecretKey}`,
      Accept: 'application/json',
    };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (opts.prefer) {
      headers.Prefer = opts.prefer;
    }

    const res = await fetch(url, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });

    if (res.status === 409) {
      throw conflictError('Database uniqueness or integrity conflict');
    }
    if (!res.ok) {
      // Never propagate raw PostgREST/Postgres error details to clients
      throw serviceUnavailableError(`Database request failed (${res.status})`);
    }

    const data = (await res.json()) as T;
    return { data, contentRange: res.headers.get('content-range') };
  }

  return {
    async getProfileById(id) {
      const q = new URLSearchParams({ select: '*', id: `eq.${id}`, limit: '1' });
      const { data } = await request<ProfileRow[]>('profiles', { query: q });
      return data[0] ?? null;
    },

    async listCategories(opts) {
      const q = new URLSearchParams({
        select: '*',
        deleted_at: 'is.null',
        order: 'sort_order.asc,name.asc',
      });
      if (!opts.includeUnpublished) q.set('status', 'eq.published');
      if (!opts.includeUnavailable) q.set('availability_status', 'neq.unavailable');
      const { data } = await request<CategoryRow[]>('categories', { query: q });
      return data;
    },

    async getCategoryById(id) {
      const q = new URLSearchParams({ select: '*', id: `eq.${id}`, deleted_at: 'is.null', limit: '1' });
      const { data } = await request<CategoryRow[]>('categories', { query: q });
      return data[0] ?? null;
    },

    async createCategory(payload) {
      const { data } = await request<CategoryRow[]>('categories', {
        method: 'POST',
        body: payload,
        prefer: 'return=representation',
      });
      return data[0]!;
    },

    async updateCategory(id, patch) {
      const q = new URLSearchParams({ id: `eq.${id}`, deleted_at: 'is.null' });
      const { data } = await request<CategoryRow[]>('categories', {
        method: 'PATCH',
        query: q,
        body: patch,
        prefer: 'return=representation',
      });
      return data[0] ?? null;
    },

    async listProducts(filter: ProductListFilter): Promise<PaginatedRows<ProductRow>> {
      const start = (filter.page - 1) * filter.pageSize;
      const orderMap = {
        sort_order: 'sort_order.asc,name.asc',
        newest: 'created_at.desc',
        name_asc: 'name.asc',
      };
      const q = new URLSearchParams({
        select: '*',
        deleted_at: 'is.null',
        order: orderMap[filter.sort],
        offset: String(start),
        limit: String(filter.pageSize),
      });
      if (!filter.includeUnpublished) q.set('status', 'eq.published');
      if (filter.featured !== undefined) q.set('is_featured', `eq.${filter.featured}`);
      if (filter.customizable !== undefined) q.set('is_customizable', `eq.${filter.customizable}`);
      if (filter.availabilityStatus !== undefined) {
        q.set('availability_status', `eq.${filter.availabilityStatus}`);
      }
      if (filter.categorySlug) {
        const catQ = new URLSearchParams({
          select: 'id',
          slug: `eq.${filter.categorySlug}`,
          deleted_at: 'is.null',
          limit: '1',
        });
        if (!filter.includeUnpublished) catQ.set('status', 'eq.published');
        const { data: catRows } = await request<Array<{ id: string }>>('categories', { query: catQ });
        if (!catRows[0]) return { rows: [], total: 0 };
        q.set('category_id', `eq.${catRows[0].id}`);
      }
      if (filter.search) {
        const safe = filter.search.replace(/[,()*]/g, ' ').trim();
        if (safe.length > 0) {
          q.set('or', `(name.ilike.*${safe}*,reference_code.ilike.*${safe}*)`);
        }
      }
      const { data, contentRange } = await request<ProductRow[]>('products', {
        query: q,
        prefer: 'count=exact',
      });
      return { rows: data, total: parseTotalFromContentRange(contentRange, data.length) };
    },

    async getProductBySlug(slug, opts) {
      const q = new URLSearchParams({ select: '*', slug: `eq.${slug}`, deleted_at: 'is.null', limit: '1' });
      if (!opts?.includeUnpublished) q.set('status', 'eq.published');
      const { data } = await request<ProductRow[]>('products', { query: q });
      return data[0] ?? null;
    },

    async getProductById(id) {
      const q = new URLSearchParams({ select: '*', id: `eq.${id}`, deleted_at: 'is.null', limit: '1' });
      const { data } = await request<ProductRow[]>('products', { query: q });
      return data[0] ?? null;
    },

    async listProductImages(productId, opts) {
      const q = new URLSearchParams({
        select: '*',
        product_id: `eq.${productId}`,
        order: 'sort_order.asc',
      });
      if (!opts?.includeUnpublished) q.set('status', 'eq.published');
      const { data } = await request<ProductImageRow[]>('product_images', { query: q });
      return data;
    },

    async createProduct(payload) {
      const { data } = await request<ProductRow[]>('products', {
        method: 'POST',
        body: payload,
        prefer: 'return=representation',
      });
      return data[0]!;
    },

    async updateProduct(id, patch) {
      const q = new URLSearchParams({ id: `eq.${id}`, deleted_at: 'is.null' });
      const { data } = await request<ProductRow[]>('products', {
        method: 'PATCH',
        query: q,
        body: patch,
        prefer: 'return=representation',
      });
      return data[0] ?? null;
    },

    async listMaterials(opts) {
      const q = new URLSearchParams({
        select: '*',
        deleted_at: 'is.null',
        order: 'sort_order.asc,name.asc',
      });
      if (!opts.includeUnpublished) {
        q.set('status', 'eq.published');
        q.set('is_active', 'eq.true');
      }
      if (opts.materialType) q.set('material_type', `eq.${opts.materialType}`);
      const { data } = await request<MaterialRow[]>('materials', { query: q });
      return data;
    },

    async getMaterialById(id) {
      const q = new URLSearchParams({ select: '*', id: `eq.${id}`, deleted_at: 'is.null', limit: '1' });
      const { data } = await request<MaterialRow[]>('materials', { query: q });
      return data[0] ?? null;
    },

    async listMaterialColors(materialId, opts) {
      const q = new URLSearchParams({ select: '*', order: 'sort_order.asc' });
      if (materialId) q.set('material_id', `eq.${materialId}`);
      if (!opts?.includeUnpublished) {
        q.set('status', 'eq.published');
        q.set('is_available', 'eq.true');
      }
      const { data } = await request<MaterialColorRow[]>('material_colors', { query: q });
      return data;
    },

    async getMaterialColorById(id) {
      const q = new URLSearchParams({ select: '*', id: `eq.${id}`, limit: '1' });
      const { data } = await request<MaterialColorRow[]>('material_colors', { query: q });
      return data[0] ?? null;
    },

    async listMaterialImages(materialId, opts) {
      const q = new URLSearchParams({ select: '*', order: 'sort_order.asc' });
      if (materialId) q.set('material_id', `eq.${materialId}`);
      if (!opts?.includeUnpublished) q.set('status', 'eq.published');
      const { data } = await request<MaterialImageRow[]>('material_images', { query: q });
      return data;
    },

    async listProductMaterials(productId, opts) {
      const q = new URLSearchParams({
        select: '*',
        product_id: `eq.${productId}`,
        order: 'sort_order.asc',
      });
      if (!opts?.includeUnavailable) q.set('is_available', 'eq.true');
      const { data } = await request<ProductMaterialRow[]>('product_materials', { query: q });
      return data;
    },

    async createProductMaterial(payload) {
      const { data } = await request<ProductMaterialRow[]>('product_materials', {
        method: 'POST',
        body: payload,
        prefer: 'return=representation',
      });
      return data[0]!;
    },

    async listCustomerProjects(filter: ProjectListFilter): Promise<PaginatedRows<CustomerProjectRow>> {
      const start = (filter.page - 1) * filter.pageSize;
      const q = new URLSearchParams({
        select: '*',
        deleted_at: 'is.null',
        order: 'sort_order.asc,completion_date.desc.nullslast',
        offset: String(start),
        limit: String(filter.pageSize),
      });
      if (!filter.includeUnpublished) q.set('status', 'eq.published');
      if (filter.categoryId) q.set('category_id', `eq.${filter.categoryId}`);
      if (filter.materialId) q.set('material_id', `eq.${filter.materialId}`);
      if (filter.featured !== undefined) q.set('is_featured', `eq.${filter.featured}`);
      const { data, contentRange } = await request<CustomerProjectRow[]>('customer_projects', {
        query: q,
        prefer: 'count=exact',
      });
      return { rows: data, total: parseTotalFromContentRange(contentRange, data.length) };
    },

    async getCustomerProjectBySlug(slug, opts) {
      const q = new URLSearchParams({ select: '*', slug: `eq.${slug}`, deleted_at: 'is.null', limit: '1' });
      if (!opts?.includeUnpublished) q.set('status', 'eq.published');
      const { data } = await request<CustomerProjectRow[]>('customer_projects', { query: q });
      return data[0] ?? null;
    },

    async listProjectImages(projectId, opts) {
      const q = new URLSearchParams({
        select: '*',
        project_id: `eq.${projectId}`,
        order: 'sort_order.asc',
      });
      if (!opts?.includeUnpublished) q.set('status', 'eq.published');
      const { data } = await request<ProjectImageRow[]>('project_images', { query: q });
      return data;
    },

    async listTestimonials(opts) {
      const q = new URLSearchParams({ select: '*', order: 'sort_order.asc' });
      if (!opts.includeUnpublished) {
        q.set('status', 'eq.published');
        q.set('verified_consent', 'eq.true');
      }
      if (opts.featuredOnly) q.set('is_featured', 'eq.true');
      const { data } = await request<TestimonialRow[]>('testimonials', { query: q });
      return data;
    },

    async createTestimonial(payload) {
      const { data } = await request<TestimonialRow[]>('testimonials', {
        method: 'POST',
        body: payload,
        prefer: 'return=representation',
      });
      return data[0]!;
    },

    async updateTestimonial(id, patch) {
      const q = new URLSearchParams({ id: `eq.${id}` });
      const { data } = await request<TestimonialRow[]>('testimonials', {
        method: 'PATCH',
        query: q,
        body: patch,
        prefer: 'return=representation',
      });
      return data[0] ?? null;
    },

    async listVisualizerModels(opts) {
      const q = new URLSearchParams({ select: '*', order: 'sort_order.asc' });
      if (opts.productId) q.set('product_id', `eq.${opts.productId}`);
      if (!opts.includeUnpublished) {
        q.set('status', 'eq.published');
        q.set('is_active', 'eq.true');
      }
      const { data } = await request<VisualizerModelRow[]>('visualizer_models', { query: q });
      return data;
    },

    async getActiveVisualizerModelByProductId(productId) {
      const q = new URLSearchParams({
        select: '*',
        product_id: `eq.${productId}`,
        is_active: 'eq.true',
        status: 'eq.published',
        limit: '1',
      });
      const { data } = await request<VisualizerModelRow[]>('visualizer_models', { query: q });
      return data[0] ?? null;
    },

    async createEnquiry(payload) {
      const { data } = await request<EnquiryRow[]>('enquiries', {
        method: 'POST',
        body: payload,
        prefer: 'return=representation',
      });
      return data[0]!;
    },

    async listEnquiries(filter: EnquiryListFilter): Promise<PaginatedRows<EnquiryRow>> {
      const start = (filter.page - 1) * filter.pageSize;
      const q = new URLSearchParams({
        select: '*',
        order: 'created_at.desc',
        offset: String(start),
        limit: String(filter.pageSize),
      });
      if (filter.status) q.set('enquiry_status', `eq.${filter.status}`);
      const { data, contentRange } = await request<EnquiryRow[]>('enquiries', {
        query: q,
        prefer: 'count=exact',
      });
      return { rows: data, total: parseTotalFromContentRange(contentRange, data.length) };
    },

    async updateEnquiry(id, patch) {
      const q = new URLSearchParams({ id: `eq.${id}` });
      const { data } = await request<EnquiryRow[]>('enquiries', {
        method: 'PATCH',
        query: q,
        body: patch,
        prefer: 'return=representation',
      });
      return data[0] ?? null;
    },

    async listSiteSettings(opts) {
      const q = new URLSearchParams({ select: '*' });
      if (opts.publicOnly) q.set('is_public', 'eq.true');
      if (opts.keys && opts.keys.length > 0) {
        q.set('key', `in.(${opts.keys.join(',')})`);
      }
      const { data } = await request<SiteSettingRow[]>('site_settings', { query: q });
      return data;
    },

    async getSiteSetting(key) {
      const q = new URLSearchParams({ select: '*', key: `eq.${key}`, limit: '1' });
      const { data } = await request<SiteSettingRow[]>('site_settings', { query: q });
      return data[0] ?? null;
    },

    async upsertSiteSetting(payload) {
      const { data } = await request<SiteSettingRow[]>('site_settings', {
        method: 'POST',
        body: payload,
        prefer: 'resolution=merge-duplicates,return=representation',
      });
      return data[0]!;
    },
  };
}
