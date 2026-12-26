import type { MetadataRoute } from 'next';
import { designs } from '@/content/designs';
import { getCreations, getModels, getShapes } from '@/lib/api';
import { siteUrl } from '@/lib/config';
import { navigation } from '@/lib/navigation';

// Read when asked for, so newly published sofas appear without a new release.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [shapes, models, creations] = await Promise.all([getShapes(), getModels(), getCreations()]);
  const offered = shapes.map(({ slug }) => slug);
  const paths = [
    '/',
    ...navigation.map(({ href }) => href),
    ...offered.map((slug) => `/sofas/category/${slug}`),
    ...designs.filter(({ design }) => offered.includes(design.shape)).map(({ slug }) => `/sofas/${slug}`),
    ...models.map(({ slug }) => `/sofas/${slug}`),
    ...creations.map(({ slug }) => `/creations/${slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, siteUrl()).href }));
}
