/**
 * Domain service layer mapping snake_case database rows to camelCase API DTOs
 * and enforcing business invariants (consent rules, material-colour matching, etc.).
 */

import type {
  CategoryDto,
  CustomerProjectDto,
  MaterialColorDto,
  MaterialDto,
  MaterialImageDto,
  MediaAssetDto,
  PaginatedResponse,
  ProductDetailDto,
  ProductMaterialCompatibilityDto,
  ProductSummaryDto,
  PublicSiteSettingDto,
  TestimonialDto,
  VisualizerModelDto,
} from '../types/api.ts';
import type {
  CategoryRow,
  MaterialColorRow,
  MaterialImageRow,
  ProductImageRow,
  ProjectImageRow,
  TestimonialRow,
  VisualizerModelRow,
} from '../types/database.ts';
import type { BackendRepository, ProductListFilter, ProjectListFilter } from '../repositories/contracts.ts';
import { notFoundError, validationError } from '../utils/errors.ts';
import { isPlainObject, isSlug, isUuid } from '../utils/validation.ts';

function toCategoryDto(r: CategoryRow): CategoryDto {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    coverImageBucket: r.cover_image_bucket,
    coverImagePath: r.cover_image_path,
    coverImageAlt: r.cover_image_alt,
    availabilityStatus: r.availability_status,
    isFeatured: r.is_featured,
    sortOrder: r.sort_order,
  };
}

function toMediaAssetDto(
  r: ProductImageRow | ProjectImageRow | MaterialImageRow,
): MediaAssetDto {
  return {
    id: r.id,
    storageBucket: r.storage_bucket,
    storagePath: r.storage_path,
    optimizedPath: r.optimized_path,
    altText: r.alt_text,
    width: r.width,
    height: r.height,
    mimeType: r.mime_type,
    fileSizeBytes: r.file_size_bytes,
    isPrimary: r.is_primary,
    sortOrder: r.sort_order,
  };
}

function toColorDto(r: MaterialColorRow): MaterialColorDto {
  return {
    id: r.id,
    materialId: r.material_id,
    name: r.name,
    slug: r.slug,
    hexCode: r.hex_code,
    colorCode: r.color_code,
    isAvailable: r.is_available,
    sortOrder: r.sort_order,
  };
}

function toMaterialImageDto(r: MaterialImageRow): MaterialImageDto {
  return {
    ...toMediaAssetDto(r),
    materialId: r.material_id,
    materialColorId: r.material_color_id,
    imageRole: r.image_role,
  };
}

function toTestimonialDto(r: TestimonialRow): TestimonialDto {
  return {
    id: r.id,
    projectId: r.project_id,
    customerDisplayName: r.customer_display_name,
    quote: r.quote,
    verifiedConsent: r.verified_consent,
    recordedDate: r.recorded_date,
    isFeatured: r.is_featured,
    sortOrder: r.sort_order,
  };
}

export function createCatalogueService(repo: BackendRepository) {
  return {
    async listPublicCategories(includeUnavailable = false): Promise<CategoryDto[]> {
      const rows = await repo.listCategories({ includeUnpublished: false, includeUnavailable });
      return rows.map(toCategoryDto);
    },

    async createCategoryAdmin(input: unknown, actorId: string): Promise<CategoryDto> {
      if (!isPlainObject(input)) throw validationError('Request body must be a JSON object');
      const name = typeof input.name === 'string' ? input.name.trim() : '';
      const slug = typeof input.slug === 'string' ? input.slug.trim() : '';
      if (!name) throw validationError('Category name is required', { name: ['Required'] });
      if (!isSlug(slug)) {
        throw validationError('Invalid category slug', {
          slug: ['Must be lowercase alphanumeric separated by single hyphens'],
        });
      }
      const status =
        input.status === 'published' || input.status === 'archived' ? input.status : 'draft';
      const availabilityStatus =
        input.availabilityStatus === 'enquiry_only' || input.availabilityStatus === 'unavailable'
          ? input.availabilityStatus
          : 'available';

      const created = await repo.createCategory({
        name,
        slug,
        description: typeof input.description === 'string' ? input.description.trim() || null : null,
        cover_image_bucket: null,
        cover_image_path: null,
        cover_image_alt: null,
        availability_status: availabilityStatus,
        status,
        is_featured: Boolean(input.isFeatured),
        sort_order:
          typeof input.sortOrder === 'number' && Number.isInteger(input.sortOrder) && input.sortOrder >= 0
            ? input.sortOrder
            : 0,
        seo_title: typeof input.seoTitle === 'string' ? input.seoTitle.trim() || null : null,
        seo_description:
          typeof input.seoDescription === 'string' ? input.seoDescription.trim() || null : null,
        created_by: actorId,
        updated_by: actorId,
      });
      return toCategoryDto(created);
    },

    async listPublicProducts(filter: ProductListFilter): Promise<PaginatedResponse<ProductSummaryDto>> {
      const { rows, total } = await repo.listProducts({ ...filter, includeUnpublished: false });
      const cats = await repo.listCategories({ includeUnpublished: false, includeUnavailable: true });
      const catById = new Map(cats.map((c) => [c.id, c]));

      const data: ProductSummaryDto[] = [];
      for (const p of rows) {
        const imgs = await repo.listProductImages(p.id, { includeUnpublished: false });
        const primary = imgs.find((i) => i.is_primary) ?? imgs[0] ?? null;
        const active3d = await repo.getActiveVisualizerModelByProductId(p.id);
        const cat = catById.get(p.category_id) ?? null;

        data.push({
          id: p.id,
          categoryId: p.category_id,
          categorySlug: cat?.slug ?? null,
          categoryName: cat?.name ?? null,
          referenceCode: p.reference_code,
          name: p.name,
          slug: p.slug,
          shortDescription: p.short_description,
          primaryImage: primary ? toMediaAssetDto(primary) : null,
          isCustomizable: p.is_customizable,
          isFeatured: p.is_featured,
          availabilityStatus: p.availability_status,
          has3dModel: active3d !== null,
          sortOrder: p.sort_order,
        });
      }

      return {
        data,
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / filter.pageSize)),
        },
      };
    },

    async getPublicProductDetail(slug: string): Promise<ProductDetailDto> {
      if (!isSlug(slug)) throw validationError('Invalid product slug');
      const p = await repo.getProductBySlug(slug, { includeUnpublished: false });
      if (!p) throw notFoundError('Product not found');

      const [cat, imgs, links, active3d] = await Promise.all([
        repo.getCategoryById(p.category_id),
        repo.listProductImages(p.id, { includeUnpublished: false }),
        repo.listProductMaterials(p.id, { includeUnavailable: false }),
        repo.getActiveVisualizerModelByProductId(p.id),
      ]);

      const compatibleMaterials: ProductMaterialCompatibilityDto[] = [];
      for (const link of links) {
        const mat = await repo.getMaterialById(link.material_id);
        if (!mat || mat.status !== 'published' || !mat.is_active) continue;
        const color = link.material_color_id
          ? await repo.getMaterialColorById(link.material_color_id)
          : null;
        if (color && (color.status !== 'published' || !color.is_available)) continue;

        compatibleMaterials.push({
          id: link.id,
          productId: link.product_id,
          materialId: link.material_id,
          materialName: mat.name,
          materialSlug: mat.slug,
          materialColorId: link.material_color_id,
          colorName: color?.name ?? null,
          hexCode: color?.hex_code ?? null,
          isDefault: link.is_default,
          isAvailable: link.is_available,
          notes: link.notes,
        });
      }

      const primary = imgs.find((i) => i.is_primary) ?? imgs[0] ?? null;

      return {
        id: p.id,
        categoryId: p.category_id,
        categorySlug: cat?.slug ?? null,
        categoryName: cat?.name ?? null,
        referenceCode: p.reference_code,
        name: p.name,
        slug: p.slug,
        shortDescription: p.short_description,
        description: p.description,
        dimensions: p.dimensions,
        specifications: p.specifications,
        configurationOptions: p.configuration_options,
        seoTitle: p.seo_title,
        seoDescription: p.seo_description,
        primaryImage: primary ? toMediaAssetDto(primary) : null,
        images: imgs.map(toMediaAssetDto),
        isCustomizable: p.is_customizable,
        isFeatured: p.is_featured,
        availabilityStatus: p.availability_status,
        has3dModel: active3d !== null,
        activeVisualizerModelId: active3d?.id ?? null,
        compatibleMaterials,
        sortOrder: p.sort_order,
      };
    },

    async listPublicMaterials(materialType?: string): Promise<MaterialDto[]> {
      const mats = await repo.listMaterials({
        includeUnpublished: false,
        ...(materialType ? { materialType } : {}),
      });
      const result: MaterialDto[] = [];
      for (const m of mats) {
        const [colors, imgs] = await Promise.all([
          repo.listMaterialColors(m.id, { includeUnpublished: false }),
          repo.listMaterialImages(m.id, { includeUnpublished: false }),
        ]);
        result.push({
          id: m.id,
          name: m.name,
          slug: m.slug,
          materialType: m.material_type,
          description: m.description,
          careInstructions: m.care_instructions,
          pbrTilingScale: m.pbr_tiling_scale,
          isActive: m.is_active,
          sortOrder: m.sort_order,
          colors: colors.map(toColorDto),
          images: imgs.map(toMaterialImageDto),
        });
      }
      return result;
    },

    async linkProductMaterialAdmin(input: unknown) {
      if (!isPlainObject(input)) throw validationError('Request body must be a JSON object');
      const productId = typeof input.productId === 'string' ? input.productId : '';
      const materialId = typeof input.materialId === 'string' ? input.materialId : '';
      const materialColorId =
        typeof input.materialColorId === 'string' && input.materialColorId.trim() !== ''
          ? input.materialColorId.trim()
          : null;

      if (!isUuid(productId) || !isUuid(materialId)) {
        throw validationError('productId and materialId must be valid UUIDs');
      }
      if (materialColorId && !isUuid(materialColorId)) {
        throw validationError('materialColorId must be a valid UUID');
      }

      const product = await repo.getProductById(productId);
      if (!product) throw notFoundError('Product not found');
      const material = await repo.getMaterialById(materialId);
      if (!material) throw notFoundError('Material not found');

      if (materialColorId) {
        const color = await repo.getMaterialColorById(materialColorId);
        if (!color) throw notFoundError('Material colour not found');
        if (color.material_id !== materialId) {
          throw validationError('materialColorId does not belong to the specified materialId');
        }
      }

      return repo.createProductMaterial({
        product_id: productId,
        material_id: materialId,
        material_color_id: materialColorId,
        is_default: Boolean(input.isDefault),
        is_available: input.isAvailable === undefined ? true : Boolean(input.isAvailable),
        notes: typeof input.notes === 'string' ? input.notes.trim() || null : null,
        sort_order:
          typeof input.sortOrder === 'number' && Number.isInteger(input.sortOrder) && input.sortOrder >= 0
            ? input.sortOrder
            : 0,
      });
    },

    async listPublicProjects(filter: ProjectListFilter): Promise<PaginatedResponse<CustomerProjectDto>> {
      const { rows, total } = await repo.listCustomerProjects({
        ...filter,
        includeUnpublished: false,
      });
      const data: CustomerProjectDto[] = [];
      for (const proj of rows) {
        const imgs = await repo.listProjectImages(proj.id, { includeUnpublished: false });
        data.push({
          id: proj.id,
          title: proj.title,
          slug: proj.slug,
          categoryId: proj.category_id,
          productId: proj.product_id,
          modelNameLabel: proj.model_name_label,
          materialId: proj.material_id,
          materialLabel: proj.material_label,
          materialColorId: proj.material_color_id,
          colorLabel: proj.color_label,
          description: proj.description,
          completionDate: proj.completion_date,
          isFeatured: proj.is_featured,
          sortOrder: proj.sort_order,
          images: imgs.map(toMediaAssetDto),
        });
      }
      return {
        data,
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / filter.pageSize)),
        },
      };
    },

    async listPublicTestimonials(featuredOnly = false): Promise<TestimonialDto[]> {
      const rows = await repo.listTestimonials({ includeUnpublished: false, featuredOnly });
      return rows.map(toTestimonialDto);
    },

    async createTestimonialAdmin(input: unknown, actorId: string): Promise<TestimonialDto> {
      if (!isPlainObject(input)) throw validationError('Request body must be a JSON object');
      const quote = typeof input.quote === 'string' ? input.quote.trim() : '';
      if (quote.length < 5 || quote.length > 2000) {
        throw validationError('Testimonial quote must be between 5 and 2000 characters', {
          quote: ['Must be 5–2000 characters'],
        });
      }
      const verifiedConsent = Boolean(input.verifiedConsent);
      const status =
        input.status === 'published' || input.status === 'archived' ? input.status : 'draft';
      if (status === 'published' && !verifiedConsent) {
        throw validationError('Cannot publish a testimonial without verified customer consent', {
          verifiedConsent: ['Must be true before publishing'],
        });
      }

      const row = await repo.createTestimonial({
        project_id:
          typeof input.projectId === 'string' && isUuid(input.projectId) ? input.projectId : null,
        customer_display_name:
          typeof input.customerDisplayName === 'string'
            ? input.customerDisplayName.trim() || null
            : null,
        quote,
        verified_consent: verifiedConsent,
        recorded_date:
          typeof input.recordedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.recordedDate)
            ? input.recordedDate
            : null,
        is_featured: Boolean(input.isFeatured),
        status,
        sort_order:
          typeof input.sortOrder === 'number' && Number.isInteger(input.sortOrder) && input.sortOrder >= 0
            ? input.sortOrder
            : 0,
        created_by: actorId,
        updated_by: actorId,
      });
      return toTestimonialDto(row);
    },

    async listPublicVisualizerModels(): Promise<VisualizerModelDto[]> {
      const rows = await repo.listVisualizerModels({ includeUnpublished: false });
      const result: VisualizerModelDto[] = [];
      for (const v of rows) {
        const prod = await repo.getProductById(v.product_id);
        if (!prod || prod.status !== 'published') continue;
        result.push(toVisualizerDto(v, prod.slug, prod.name, prod.reference_code));
      }
      return result;
    },

    async listPublicSiteSettings(keys?: string[]): Promise<PublicSiteSettingDto[]> {
      const rows = await repo.listSiteSettings({ publicOnly: true, ...(keys ? { keys } : {}) });
      return rows.map((r) => ({ key: r.key, value: r.value }));
    },
  };
}

function toVisualizerDto(
  v: VisualizerModelRow,
  productSlug: string | null,
  productName: string | null,
  referenceCode: string | null,
): VisualizerModelDto {
  return {
    id: v.id,
    productId: v.product_id,
    productSlug,
    productName,
    referenceCode,
    version: v.version,
    storageBucket: v.storage_bucket,
    glbStoragePath: v.glb_storage_path,
    fallbackImageBucket: v.fallback_image_bucket,
    fallbackImagePath: v.fallback_image_path,
    fileSizeBytes: v.file_size_bytes,
    triangleCount: v.triangle_count,
    compressionType: v.compression_type,
    cameraConfig: v.camera_config,
    materialSlots: v.material_slots,
    isActive: v.is_active,
    sortOrder: v.sort_order,
  };
}
