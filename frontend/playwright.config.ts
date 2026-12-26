import { defineConfig, devices } from '@playwright/test';

const [SITE, SITE_ALONE, STUB, NOTHING] = [3210, 3211, 3212, 3213];

/** The same production build runs twice: once with a stand-in backend, once with a backend that never answers. */
export const ALONE = `http://localhost:${SITE_ALONE}`;

/**
 * Lets Chrome use the graphics chip, as it does for visitors. By default the processor draws the 3D in tests, and
 * leaving a page while its 3D starts then keeps the next one blank for seconds.
 */
const graphics = { channel: 'chromium', launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist'] } };

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 4,
  use: { baseURL: `http://localhost:${SITE}` },
  // Started one after another, so the build is ready before the second site needs it.
  webServer: [
    { command: `node tests/stub-backend.mjs ${STUB}`, url: `http://localhost:${STUB}/health`, reuseExistingServer: false },
    {
      command: `npx next build && npx next start -p ${SITE}`,
      port: SITE,
      timeout: 240_000,
      reuseExistingServer: false,
      env: { NEXT_PUBLIC_USE_SAMPLE_DATA: 'false', NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co', BACKEND_URL: `http://localhost:${STUB}` },
    },
    {
      command: `npx next start -p ${SITE_ALONE}`,
      port: SITE_ALONE,
      reuseExistingServer: false,
      env: { BACKEND_URL: `http://localhost:${NOTHING}` },
    },
  ],
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], ...graphics } },
    { name: 'android', use: { ...devices['Pixel 7'], ...graphics } },
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
  ],
});
