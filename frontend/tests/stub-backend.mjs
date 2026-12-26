/**
 * Stands in for the backend during browser tests, with one item of each kind. Everything in it is made up:
 * it is only served on this computer, by Playwright.
 */
import { createServer } from 'node:http';

const photo = (id, storageBucket, isPrimary = true) => ({
  id, storageBucket, storagePath: `test/${id}.jpg`, optimizedPath: null, altText: `Test photo ${id}`,
  width: 1600, height: 1200, mimeType: 'image/jpeg', fileSizeBytes: 1, isPrimary, sortOrder: 0,
});
const product = {
  id: '11111111-1111-4111-8111-111111111111', categoryId: 'c1', categorySlug: 'l-shaped', categoryName: 'L-shaped', referenceCode: 'TEST-1',
  name: 'Test model', slug: 'test-model', shortDescription: 'A model that only exists in tests.', primaryImage: photo('model', 'product-images'),
  isCustomizable: true, isFeatured: true, availabilityStatus: 'available', has3dModel: false, sortOrder: 0,
};
const project = {
  id: 'p1', title: 'Test creation', slug: 'test-creation', categoryId: 'c1', productId: null, modelNameLabel: null, materialId: null,
  materialLabel: 'Velvet', materialColorId: null, colorLabel: 'Rust', description: 'A creation that only exists in tests.', completionDate: null,
  isFeatured: true, sortOrder: 0, images: [photo('finished', 'customer-projects'), photo('side', 'customer-projects', false)],
};
const later = { ...project, id: 'p2', title: 'Later creation', slug: 'later-creation', isFeatured: false };
const bare = { ...product, id: '22222222-2222-4222-8222-222222222222', name: 'Bare model', slug: 'bare-model', referenceCode: 'TEST-2', primaryImage: null };
const details = { description: null, dimensions: { width_cm: 250 }, specifications: null };
const answers = {
  '/categories': [{ id: 'c1', name: 'L-shaped', slug: 'l-shaped', availabilityStatus: 'available' }, { id: 'c2', name: 'Recliner', slug: 'recliner', availabilityStatus: 'unavailable' }],
  '/products': [product, bare],
  '/products/bare-model': { ...bare, ...details, images: [], compatibleMaterials: [] },
  '/products/test-model': {
    ...product, ...details, images: [product.primaryImage, photo('back', 'product-images', false)],
    compatibleMaterials: [{ id: 'm1', materialName: 'Linen', colorName: 'Sand', hexCode: '#c9b48c', isAvailable: true }],
  },
  '/materials': [],
  '/projects': [project, later],
  '/testimonials': [{ id: 't1', projectId: null, customerDisplayName: 'Test customer', quote: 'A sentence that only exists in tests.' }],
  '/site-settings': [{ key: 'contact.phone', value: '[CONFIRM]' }],
};

createServer((request, response) => {
  const url = new URL(request.url, 'http://stub');
  const path = url.pathname.replace('/api/v1', '');
  const send = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (path === '/health') return send(200, { data: 'ok' });
  if (path === '/projects') {
    // One to a page, whatever is asked for, so that the site has to turn the page.
    const page = Number(url.searchParams.get('page') ?? 1);
    const all = answers[path];
    return send(200, { data: all.slice(page - 1, page), meta: { page, pageSize: 1, total: all.length, totalPages: all.length } });
  }
  if (path === '/products') return send(200, { data: answers[path], meta: { page: 1, pageSize: 48, total: 2, totalPages: 1 } });
  if (path in answers) return send(200, { data: answers[path] });
  return send(404, { error: { code: 'NOT_FOUND', message: 'Not found', requestId: 'test' } });
}).listen(Number(process.argv[2]));
