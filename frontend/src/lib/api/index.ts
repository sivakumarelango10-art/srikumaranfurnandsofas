import { notFound, unstable_rethrow } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { ownMaterials } from '@/content/fabrics';
import { shapeStories } from '@/content/shapes';
import { isBackendOff, resolveBackendUrl } from '@/lib/config';
import type {
  CategoryDto,
  CustomerProjectDto,
  MaterialDto,
  PaginatedResponse,
  ProductDetailDto,
  ProductSummaryDto,
  PublicSiteSettingDto,
  SingleResponse,
  TestimonialDto,
} from '@/types/api';
import type { CustomerProject, Material, SiteContentPublic, SofaModel, SofaModelSummary, Testimonial } from '@/types/domain';
import { ApiError, request } from './client';
import { toCreations, toMaterial, toModel, toModelDetail, toSiteContent, toTestimonial } from './from-api';

const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;

/** Waits for a visitor first: the backend address does not exist while the site is being built. */
const answer = cache(async (path: string) => {
  await connection();
  return request<SingleResponse<unknown> | PaginatedResponse<unknown>>(resolveBackendUrl(process.env.BACKEND_URL), path);
});

const read = async <T>(path: string) => (await answer(path)).data as T;

/** Long lists arrive in pages of at most 48. */
async function readPages<T>(path: string): Promise<T[]> {
  const page = (number: number) => answer(`${path}&page=${number}`) as Promise<PaginatedResponse<T>>;
  const first = await page(1);
  const others = await Promise.all(Array.from({ length: first.meta.totalPages - 1 }, (_, i) => page(i + 2)));
  return [first, ...others].flatMap(({ data }) => data);
}

/**
 * Reads a list that adds to a page which is complete without it. If the backend is off or failing, the page
 * still appears with the site's own content, and the failure is logged.
 */
async function readExtra<T>(path: string, reader: (path: string) => Promise<T[]> = read): Promise<T[]> {
  if (isBackendOff()) return [];
  try {
    return await reader(path);
  } catch (error) {
    unstable_rethrow(error); // lets Next.js handle its own signals
    console.error(`${path} could not be loaded, so the page is shown without it.`, error);
    return [];
  }
}

/** Reads one thing that is the whole point of its page. */
async function readOne<T>(path: string): Promise<T> {
  if (isBackendOff()) notFound();
  try {
    return await read<T>(path);
  } catch (error) {
    if (error instanceof ApiError && (error.code === 'NOT_FOUND' || error.code === 'VALIDATION_ERROR')) notFound();
    throw error;
  }
}

export const getSiteContent = cache(
  async (): Promise<SiteContentPublic> => toSiteContent(await readExtra<PublicSiteSettingDto>('/site-settings')),
);

/** The shapes to offer. A category marked unavailable in the backend takes its shape off the site. */
export async function getShapes() {
  const closed = (await readExtra<CategoryDto>('/categories'))
    .filter(({ availabilityStatus }) => availabilityStatus === 'unavailable')
    .map(({ slug }) => slug);
  return shapeStories.filter(({ slug }) => !closed.includes(slug));
}

/** Finished models with photographs. The site's own drawn designs live in content/designs.ts. */
export async function getModels(category?: string): Promise<SofaModelSummary[]> {
  const query = category ? `&category=${encodeURIComponent(category)}` : '';
  return (await readExtra<ProductSummaryDto>(`/products?pageSize=48${query}`, readPages)).map((product) => toModel(product, storage));
}

export const getModel = cache(
  async (slug: string): Promise<SofaModel> =>
    toModelDetail(await readOne<ProductDetailDto>(`/products/${encodeURIComponent(slug)}`), storage),
);

/** The backend's list once it has one. A fabric without its own close-up borrows the site's picture of that cloth. */
export async function getMaterials(): Promise<Material[]> {
  const saved = (await readExtra<MaterialDto>('/materials')).map((material) => toMaterial(material, storage));
  if (saved.length === 0) return ownMaterials;
  return saved.map((material) => {
    const own = ownMaterials.find(({ slug }) => slug === material.slug);
    return { ...material, texture: material.texture ?? own?.texture ?? null, care: material.care ?? own?.care ?? null };
  });
}

export const getCreations = cache(async (): Promise<CustomerProject[]> => {
  const [projects, categories] = await Promise.all([
    readExtra<CustomerProjectDto>('/projects?pageSize=48', readPages),
    readExtra<CategoryDto>('/categories'),
  ]);
  return toCreations(projects, categories, storage);
});

export async function getTestimonials(): Promise<Testimonial[]> {
  return (await readExtra<TestimonialDto>('/testimonials?featured=true')).map(toTestimonial);
}
