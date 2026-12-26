import { expect, type Page, test } from '@playwright/test';

const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>';
test.beforeEach(({ page }) => page.route(/_next\/image\?url=https/, (route) => route.fulfill({ contentType: 'image/svg+xml', body: PHOTO })));

const PHONE = { width: 390, height: 844 };
const pages = ['/', '/sofas', '/sofas/corner-sofa', '/sofas/test-model', '/sofas/category/l-shaped', '/visualiser', '/materials', '/creations', '/creations/test-creation', '/about', '/contact', '/no-such-page'];

/** Holds back every script, as a slow connection does, until the returned function is called. */
async function holdScripts(page: Page) {
  let release = () => {};
  const released = new Promise<void>((done) => (release = done));
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

const noWebgl = () => {
  HTMLCanvasElement.prototype.getContext = () => null;
};

test.describe('choices made before the page has finished loading are kept', () => {
  test('the size of the wall', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const release = await holdScripts(page);
    await page.goto('/', { waitUntil: 'commit' });
    const section = page.getByRole('region', { name: 'How much wall do you have?' });
    await section.getByLabel('Your wall').fill('150');
    release();
    await expect(section.getByText('Two-seater', { exact: true })).toBeVisible();
    await expect(section.getByLabel('Your wall')).toHaveValue('150');
  });

  test('the shape and size in the design tool', async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto('/visualiser', { waitUntil: 'commit' });
    await page.getByText('U-shaped', { exact: true }).first().click();
    release();
    await expect(page.locator('dl')).toContainText('U-shaped');
    await expect(page).toHaveURL(/shape=u-shaped/);
  });
});

test.describe('fingers', () => {
  for (const path of pages) {
    test(`everything on ${path} is big enough to tap`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(path);
      const small = await page.locator('main, header, footer').locator('a, button, label:has(input), input:not(label input), textarea, summary').evaluateAll((all) =>
        all.flatMap((element) => {
          const { width, height } = element.getBoundingClientRect();
          if (width <= 1 || element.closest('dialog')) return [];
          return width < 43.5 || height < 43.5 ? [`${element.textContent?.trim().slice(0, 30)} ${Math.round(width)}x${Math.round(height)}`] : [];
        }));
      expect(small).toEqual([]);
    });
  }
});

test.describe('finding the way back', () => {
  test('from a kind of sofa to all of them, and from a sofa to its kind', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto('/sofas/corner-sofa');
    const kind = page.getByRole('link', { name: 'L-shaped sofas' });
    await expect(kind).toBeInViewport();
    await kind.click();
    await expect(page).toHaveURL('/sofas/category/l-shaped');
    await page.getByRole('main').getByRole('link', { name: 'All sofas' }).click();
    await expect(page).toHaveURL('/sofas');
  });

  test('from the design tool to the sofa it was opened from, even after changing the design', async ({ page }) => {
    await page.goto('/sofas/corner-sofa');
    await page.getByRole('link', { name: 'Change size and fabric' }).click();
    await expect(page).toHaveURL(/visualiser/);
    await page.getByText('Leather', { exact: true }).click();
    await expect(page).toHaveURL(/fabric=leather/);
    await page.getByRole('link', { name: 'Go back' }).click();
    await expect(page).toHaveURL('/sofas/corner-sofa');
  });

  test('from a shared link to the design tool, where there is nothing to go back to', async ({ page }) => {
    await page.goto('/visualiser?shape=u-shaped');
    await page.getByRole('link', { name: 'Go back' }).click();
    await expect(page).toHaveURL('/sofas');
  });

  test('to the design as it was left, after a quick look at another page', async ({ page }) => {
    await page.goto('/visualiser');
    await page.getByText('Leather', { exact: true }).click();
    await page.getByRole('contentinfo').getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL('/about');
    await page.goBack();
    await expect(page.getByRole('radio', { name: 'Leather', exact: true })).toBeChecked();
    await expect(page.locator('dl')).toContainText('Leather');
  });

  test('to a filtered list, with the filter still on', async ({ page }) => {
    await page.goto('/sofas');
    const designs = page.getByRole('region', { name: 'Designs to start from' });
    await designs.getByText('Curved', { exact: true }).click();
    await expect(page).toHaveURL(/shape=designer/);
    await designs.getByRole('listitem').first().getByRole('link').click();
    await expect(page).toHaveURL(/\/sofas\/[a-z-]+$/);
    await page.goBack();
    await expect(designs.getByRole('radio', { name: 'Curved' })).toBeChecked();
    await expect(designs.getByRole('listitem')).toHaveCount(2);
  });
});

test.describe('the design tool on a phone', () => {
  test.beforeEach(({ page }) => page.setViewportSize(PHONE));

  test('has the views, sizes and zoom, clear of each other', async ({ page }) => {
    await page.goto('/visualiser');
    const names = ['Corner', 'Front', 'Side', 'Back', 'Top', 'Show sizes', 'Move closer', 'Move back'];
    const boxes = await Promise.all(names.map(async (name) => {
      const button = page.getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      return (await button.boundingBox())!;
    }));
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        expect(a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5).toBe(true);
      }
    }
  });

  test('can start again, and undo that', async ({ page }) => {
    await page.goto('/visualiser?shape=u-shaped&width=400&fabric=leather');
    await page.getByRole('button', { name: 'Start again' }).click();
    await expect(page.locator('dl')).not.toContainText('Leather');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('dl')).toContainText('Leather');
    await expect(page.getByRole('slider', { name: 'Width' })).toHaveValue('400');
  });

  test('sets a size to the centimetre', async ({ page }) => {
    await page.goto('/visualiser?shape=u-shaped&width=400');
    await page.getByRole('button', { name: 'Width: 1 cm more' }).click();
    await expect(page.getByRole('slider', { name: 'Width' })).toHaveValue('401');
    await page.getByRole('button', { name: 'Width: 1 cm less' }).click();
    await expect(page.getByRole('slider', { name: 'Width' })).toHaveValue('400');
  });

  test('says so when the link cannot be copied', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto('/visualiser');
    await page.getByRole('button', { name: 'Copy a link to this design' }).click();
    await expect(page.getByText(/did not allow copying/)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('when 3D does not work', () => {
  test('the design tool explains it where it can be read, and hides the buttons that would do nothing', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.addInitScript(noWebgl);
    await page.goto('/visualiser');
    const note = page.getByText(/3D (cannot|did not)/);
    await expect(note).toBeVisible();
    // What is really on top in the middle of the note must be the note itself.
    expect(await note.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    })).toBe(true);
    await expect(page.getByRole('button', { name: 'Front', exact: true })).toBeHidden();
    await page.getByText('Leather', { exact: true }).click();
    await expect(page.locator('dl')).toContainText('Leather');
  });

  test('it can be tried again after a lost connection', async ({ page }) => {
    await page.goto('/sofas/corner-sofa');
    await page.waitForLoadState('networkidle');
    await page.route(/\/_next\/static\/.*\.js/, (route) => route.abort());
    await page.getByRole('button', { name: 'Turn it in 3D' }).click();
    const again = page.getByRole('button', { name: 'Try 3D again' });
    await expect(again).toBeVisible();
    await page.unroute(/\/_next\/static\/.*\.js/);
    await again.click();
    await expect(page.locator('[data-3d]')).toHaveAttribute('data-3d', 'ready', { timeout: 25_000 });
  });
});

test.describe('the enquiry form on a phone', () => {
  const open = async (page: Page) => {
    await page.goto('/sofas/corner-sofa');
    await page.getByRole('button', { name: 'Ask about this sofa' }).click();
    return page.getByRole('dialog', { name: 'Ask about this sofa' });
  };

  test('counts one enquiry, however often the button is pressed', async ({ page }) => {
    let counted = 0;
    await page.route('**/api/v1/enquiries', (route) => {
      counted += 1;
      return route.fulfill({ status: 201, json: { data: {} } });
    });
    await page.context().route('https://wa.me/**', (route) => route.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
    const dialog = await open(page);
    for (let i = 0; i < 3; i++) await dialog.getByRole('link', { name: /Open WhatsApp/ }).click();
    await expect.poll(() => page.context().pages().length).toBe(4);
    expect(counted).toBe(1);
  });

  // The last two are what is left of a phone's screen once its keyboard is open.
  for (const [width, height] of [[390, 844], [320, 568], [667, 375], [390, 480], [360, 340]] as const) {
    test(`a field being typed in is never behind the button at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const dialog = await open(page);
      const button = dialog.getByRole('link', { name: /Open WhatsApp/ });
      for (const label of ['Your name', 'Your question']) {
        const field = dialog.getByLabel(label);
        await field.focus();
        await page.waitForTimeout(500);
        await expect(field).toBeInViewport({ ratio: 0.95 });
        const [a, b] = [(await field.boundingBox())!, (await button.boundingBox())!];
        expect(a.y + a.height, `${label} ends above the button`).toBeLessThanOrEqual(b.y + 0.5);
      }
    });
  }

  // Real iPhone keyboards are not available here, so the browser is told that part of the page is covered.
  test('stays in the part of the screen that an iPhone keyboard leaves free', async ({ page }) => {
    await page.setViewportSize(PHONE);
    const dialog = await open(page);
    const button = dialog.getByRole('link', { name: /Open WhatsApp/ });
    const cover = (height: number | undefined) =>
      page.evaluate((visible) => {
        if (visible) Object.defineProperty(window.visualViewport, 'height', { value: visible, configurable: true });
        else delete (window.visualViewport as { height?: number }).height;
        window.visualViewport!.dispatchEvent(new Event('resize'));
      }, height);
    await dialog.getByLabel('Your name').focus();
    await cover(470);
    await expect.poll(async () => { const box = (await button.boundingBox())!; return box.y + box.height; }).toBeLessThanOrEqual(470);
    await cover(undefined);
    await expect.poll(async () => (await dialog.boundingBox())!.height).toBe(PHONE.height);
  });

  test('keeps what was typed when it is closed and opened', async ({ page }) => {
    const dialog = await open(page);
    await dialog.getByLabel('Your question').fill('Is teak possible?');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Ask about this sofa' }).click();
    await expect(dialog.getByLabel('Your question')).toHaveValue('Is teak possible?');
  });
});

test('a slow page shows that it is on its way', async ({ page }) => {
  await page.goto('/about');
  await page.waitForLoadState('networkidle');
  await page.route(/contact.*_rsc|_rsc.*contact|\/contact\b/, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  await page.getByRole('contentinfo').getByRole('link', { name: 'Contact' }).click();
  await expect(page.getByTestId('on-its-way')).toBeVisible();
  await expect(page).toHaveURL('/contact');
  await expect(page.getByTestId('on-its-way')).toBeHidden();
});

test('a model without photographs still says what to do', async ({ page }) => {
  await page.goto('/sofas/bare-model');
  await expect(page.getByRole('main')).toContainText('We have not photographed this sofa yet');
  await expect(page.getByRole('button', { name: 'Ask about this sofa' })).toBeVisible();
});

test('creations beyond the first page of the backend have their place too', async ({ page }) => {
  await page.goto('/creations');
  await expect(page.getByRole('link', { name: /Later creation/ })).toBeVisible();
  expect((await page.goto('/creations/later-creation'))?.status()).toBe(200);
});

test('the site cannot be framed by another, or have its files misread', async ({ request }) => {
  const headers = (await request.get('/')).headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['x-powered-by']).toBeUndefined();
});

test('nothing sits under a notch or the home bar', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chrome can pretend to have a notch.');
  await page.setViewportSize({ width: 844, height: 390 });
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21 } });
  await page.goto('/sofas/corner-sofa');
  const outside = (selector: string) =>
    page.locator(selector).evaluateAll((all) =>
      all.flatMap((element) => {
        const { left, right, bottom, width } = element.getBoundingClientRect();
        const fixed = element.closest('dialog') && bottom > window.innerHeight - 21 && getComputedStyle(element.parentElement!).position === 'sticky';
        return width > 1 && (left < 59 || right > window.innerWidth - 59 || fixed) ? [element.textContent] : [];
      }));
  expect(await outside('header a, header button, main a, main button, footer a')).toEqual([]);
  await page.getByRole('button', { name: 'Ask about this sofa' }).click();
  await page.waitForTimeout(600);
  expect(await outside('dialog[open] :is(button, a, input, textarea)')).toEqual([]);
});

test('the home page does not load 3D until the visitor reaches it', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const view = page.locator('[data-3d]').first();
  await expect(view).toHaveAttribute('data-3d', 'waiting');
  await view.scrollIntoViewIfNeeded();
  await expect(view).not.toHaveAttribute('data-3d', 'waiting');
});
