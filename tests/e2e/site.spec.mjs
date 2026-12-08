import { test, expect } from './fixtures.mjs';

const pages = [
  ['./', 'home-heading'],
  ['projects', 'projects-heading'],
  ['about', 'about-heading'],
  ['profile', 'profile-heading'],
  ['support', 'support-page-heading'],
];

test('supports deep links, keyboard skipping and browser history under the production base URL', async ({ page }) => {
  await page.goto('about');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Good tools/);
  await expect(page.getByRole('navigation').getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');

  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/\/zarestia\/about$/);

  await page.getByRole('navigation').getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/zarestia\/projects$/);
  await expect(page.getByRole('main')).toBeFocused();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Good tools/);
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Project index.' })).toBeVisible();

  const logo = page.locator('header img');
  await expect(logo).toHaveJSProperty('complete', true);
  expect(await logo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('opens the mobile menu with focus, closes with Escape and follows navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.focus();
  await page.keyboard.press('Enter');

  const close = page.getByRole('button', { name: 'Close menu' });
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Projects' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await menu.click();
  await page.getByRole('navigation').getByRole('link', { name: 'Support' }).click();
  await expect(page.getByRole('heading', { name: 'Support open source.' })).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('link', { name: 'Sponsor on GitHub' }))
    .toHaveAttribute('href', 'https://github.com/sponsors/Hakanbaban53');
});

test('uses the system theme, then persists an explicit selection', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  const html = page.locator('html');
  await expect(html).toHaveClass(/\bdark\b/);
  await page.getByRole('button', { name: /Theme: System/ }).click();
  await expect(html).toHaveClass(/\blight\b/);
  await page.reload();
  await expect(html).toHaveClass(/\blight\b/);
  await page.getByRole('button', { name: /Theme: Light/ }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.getByRole('button', { name: /Theme: Dark/ }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveClass(/\blight\b/);
});

for (const locale of ['en', 'tr', 'ja', 'zh-Hans']) {
  test(`all five pages fit phone, tablet and desktop widths in ${locale}`, async ({ page }) => {
    await page.addInitScript(code => localStorage.setItem('zarestia-locale', code), locale);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    for (const width of [320, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, heading] of pages) {
        await test.step(`${path} at ${width}px`, async () => {
          await page.goto(path);
          await expect(page.locator('h1')).toHaveAttribute('id', heading);
          await expect(page.locator('html')).toHaveAttribute('lang', locale);
          await page.evaluate(() => document.fonts.ready);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow).toBeLessThanOrEqual(0);
        });
      }
    }
    expect(errors).toEqual([]);
  });
}
