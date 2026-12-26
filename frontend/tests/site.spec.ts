import { expect, type Page, test } from '@playwright/test';
import { ALONE } from '../playwright.config';

const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>';

/** The stand-in backend names photos that do not exist, so the browser is given a blank one in their place. */
test.beforeEach(({ page }) => page.route(/_next\/image\?url=https/, (route) => route.fulfill({ contentType: 'image/svg+xml', body: PHOTO })));

const own = ['/', '/sofas', '/sofas/corner-sofa', '/sofas/category/l-shaped', '/visualiser', '/materials', '/creations', '/about', '/contact'];
const fromBackend = ['/sofas/test-model', '/creations/test-creation'];

function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  return problems;
}

/** Scrolls to the end, so that everything which loads late has been asked for. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((done) => setTimeout(done, 40));
    }
  });
}

test.describe('every page', () => {
  for (const path of [...own, ...fromBackend]) {
    test(`${path} is complete, honest and free of errors`, async ({ page }) => {
      const problems = collectProblems(page);
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await scrollThrough(page);
      await expect(async () => {
        const broken = await page.locator('img').evaluateAll((all) =>
          (all as HTMLImageElement[]).filter((img) => img.getClientRects().length > 0 && !(img.complete && img.naturalWidth)).map((img) => img.src));
        expect(broken).toEqual([]);
      }).toPass({ timeout: 15_000 });

      const text = await page.locator('body').innerText();
      expect(text).not.toMatch(/showroom|manufacturing process|lorem|placeholder|coming soon|being built|undefined|\[CONFIRM|₹|\bRs\b/i);
      expect(problems).toEqual([]);
    });

    test(`${path} fits every screen width`, async ({ page }) => {
      await page.goto(path);
      for (const width of [320, 375, 768, 1024, 1280, 1536, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  for (const path of own) {
    test(`${path} still appears when the backend does not answer`, async ({ page }) => {
      const response = await page.goto(ALONE + path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('footer')).toContainText('+91 99940 93379');
    });
  }
});

test('every link on the site leads somewhere', async ({ request }) => {
  const seen = new Set<string>();
  const queue = ['/'];
  while (queue.length > 0) {
    const path = queue.pop()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    if (path.includes('?')) continue; // the design tool reads the rest itself
    const html = await response.text();
    for (const [, href] of html.matchAll(/<a[^>]+href="(\/[^"#]*)"/g)) queue.push(href!.replaceAll('&amp;', '&'));
  }
  expect(seen.size).toBeGreaterThan(25);
});

test('the sitemap lists pages that exist, and leaves out a shape the backend has switched off', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!).pathname);
  expect(paths).toContain('/sofas/test-model');
  expect(paths).toContain('/creations/test-creation');
  expect(paths).not.toContain('/sofas/category/recliner');
  for (const path of paths) expect((await request.get(path)).status(), path).toBe(200);
});

test('unknown addresses explain themselves', async ({ page }) => {
  for (const path of ['/no-such-page', '/sofas/no-such-sofa', '/creations/nothing', '/sofas/category/round']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole('heading', { name: 'We could not find that page' })).toBeVisible();
  }
});

test('contact details are the confirmed ones', async ({ page }) => {
  await page.goto('/contact');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: '+91 99940 93379' })).toHaveAttribute('href', 'tel:+919994093379');
  await expect(main.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/919994093379\?text=/);
  await expect(main.getByText('4 377, Pannimadai Road')).toBeVisible();
  await expect(main.getByText(/^(Open|Closed) now/)).toBeVisible();

  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data).toMatchObject({ '@type': 'LocalBusiness', telephone: '+91 99940 93379', foundingDate: '1999' });
});

test('filters show matching sofas and survive a reload', async ({ page }) => {
  await page.goto('/sofas');
  const designs = page.getByRole('region', { name: 'Designs to start from' });
  await designs.getByText('Curved', { exact: true }).click();
  await expect(page).toHaveURL(/shape=designer/);
  await expect(designs.getByRole('listitem')).toHaveCount(2);
  await page.reload();
  await expect(designs.getByRole('radio', { name: 'Curved' })).toBeChecked();
  await expect(designs.getByRole('status')).toHaveText('2 designs');
});

test.describe('the design tool', () => {
  test('keeps the design in the address, and opens the same design from it', async ({ page }) => {
    await page.goto('/visualiser');
    await page.getByRole('radio', { name: 'U-shaped' }).check({ force: true });
    await page.getByRole('radio', { name: 'Leather', exact: true }).check({ force: true });
    await page.getByRole('slider', { name: 'Width' }).fill('400');
    await expect(page).toHaveURL(/shape=u-shaped.*width=400.*fabric=leather/);

    await page.reload();
    await expect(page.getByRole('radio', { name: 'U-shaped' })).toBeChecked();
    await expect(page.getByRole('slider', { name: 'Width' })).toHaveValue('400');
    await expect(page.locator('dl').getByText('400 cm')).toBeVisible();
  });

  test('ignores a damaged link', async ({ page }) => {
    const problems = collectProblems(page);
    await page.goto('/visualiser?shape=round&width=99999&fabric=%3Cscript%3E&colour=');
    await expect(page.getByRole('heading', { name: 'Design your sofa' })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('draws in 3D, or says that it cannot', async ({ page }) => {
    await page.goto('/visualiser');
    await expect(page.locator('[data-3d]')).toHaveAttribute('data-3d', /ready|failed|unable/, { timeout: 25_000 });
  });

  test('sizes can be changed with the arrow keys', async ({ page }) => {
    await page.goto('/visualiser');
    const width = page.getByRole('slider', { name: 'Width' });
    const before = Number(await width.inputValue());
    await width.focus();
    await page.keyboard.press('ArrowRight');
    await expect(width).toHaveValue(String(before + 1));
  });
});

test.describe('asking about a sofa', () => {
  test('writes the message, and tells the family which sofa without the name or note', async ({ page }) => {
    let recorded: unknown;
    await page.route('**/api/v1/enquiries', (route) => {
      recorded = route.request().postDataJSON();
      return route.fulfill({ status: 201, json: { data: {} } });
    });
    await page.context().route('https://wa.me/**', (route) => route.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));

    await page.goto('/sofas/corner-sofa');
    await page.getByRole('button', { name: 'Ask about this sofa' }).click();
    const dialog = page.getByRole('dialog', { name: 'Ask about this sofa' });
    await dialog.getByLabel('Your question').fill('Can it be 10 cm shorter?');
    await dialog.getByLabel('Your name').fill('Test Visitor');
    await expect(dialog.getByTestId('message')).toContainText('Can it be 10 cm shorter?');

    const link = dialog.getByRole('link', { name: /Open WhatsApp/ });
    const text = new URL((await link.getAttribute('href'))!).searchParams.get('text');
    expect(text).toBe(await dialog.getByTestId('message').innerText());
    expect(text).toContain('/sofas/corner-sofa');

    await link.click();
    await expect.poll(() => recorded).toMatchObject({ modelName: 'Corner sofa', enquiryChannel: 'whatsapp' });
    expect(JSON.stringify(recorded)).not.toMatch(/Test Visitor|shorter/);
  });

  test('works by keyboard and gives the focus back', async ({ page }) => {
    await page.goto('/sofas/corner-sofa');
    const open = page.getByRole('button', { name: 'Ask about this sofa' });
    await open.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Ask about this sofa' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Ask about this sofa' })).toBeHidden();
    await expect(open).toBeFocused();
  });
});

test('content from the backend appears where it belongs', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('A sentence that only exists in tests.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Test creation/ })).toHaveAttribute('href', '/creations/test-creation');
  await page.goto('/sofas/test-model');
  await expect(page.getByText('250 cm')).toBeVisible();
  await expect(page.getByText('Linen, sand')).toBeVisible();
});

test('the wall slider changes the sofa', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const section = page.getByRole('region', { name: 'How much wall do you have?' });
  await section.getByLabel('Your wall').fill('150');
  await expect(section.getByText('Two-seater', { exact: true })).toBeVisible();
  await section.getByLabel('Your wall').fill('420');
  await expect(section.getByText('U-shaped', { exact: true })).toBeVisible();
  await expect(section.getByRole('link', { name: 'Design this one' })).toHaveAttribute('href', /shape=u-shaped.*width=420/);
});

test('choosing a fabric changes the band and its description', async ({ page }) => {
  await page.goto('/');
  const band = page.getByRole('region', { name: 'Then choose how it feels' });
  await band.getByText('Leather', { exact: true }).click();
  await expect(band.getByRole('radio', { name: 'Leather', exact: true })).toBeChecked();
  await expect(band.getByText('Tan', { exact: true })).toBeVisible();
});

test('the menu works by keyboard and closes after choosing a page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Menu' });
  const menu = page.getByRole('dialog', { name: 'Menu' });

  await open.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await menu.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL('/about');
  await expect(menu).toBeHidden();
});

test('with reduced motion the page is complete and still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
});
