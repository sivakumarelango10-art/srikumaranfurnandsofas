/**
 * NEXT_PUBLIC_USE_SAMPLE_DATA=true runs the site on its own content, without calling the backend: for previews
 * made before Supabase is connected. Products, photographs of finished work and testimonials are then absent.
 */
export const isBackendOff = () => process.env.NEXT_PUBLIC_USE_SAMPLE_DATA === 'true';

/** Vercel says which address the site will have. Locally there is only this computer. */
export const siteUrl = () => {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return new URL(host ? `https://${host}` : 'http://localhost:3000');
};

export function resolveBackendUrl(address: string | undefined): string {
  if (!address) {
    throw new Error(
      'BACKEND_URL is not set. On Vercel the service binding provides it. For local work without `vercel dev`, ' +
        'set it in .env.local, or set NEXT_PUBLIC_USE_SAMPLE_DATA=true to run without the backend.',
    );
  }
  if (!/^https?:\/\/./.test(address)) {
    throw new Error(`BACKEND_URL must start with http:// or https://, but it is "${address}".`);
  }
  return address.replace(/\/+$/, '');
}
