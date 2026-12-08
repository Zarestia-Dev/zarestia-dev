import { test, expect } from './fixtures.mjs';

for (const [locale, width] of [['tr-TR', 390], ['en-US', 1440]]) {
  test(`keeps ${locale} text positioned when fonts arrive after a hard reload`, async ({ page }) => {
    await page.addInitScript(language => {
      Object.defineProperty(navigator, 'languages', { value: [language] });
    }, locale);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');

    for (const font of ['dm-sans-latin', 'instrument-serif-latin', 'instrument-serif-italic-latin', 'symbols']) {
      await expect(page.locator(`link[rel="preload"][as="font"][crossorigin][href="fonts/${font}.woff2"]`)).toBeAttached();
    }
    const styles = page.locator('link[rel="stylesheet"][href^="styles-"]');
    await expect(styles).toBeAttached();
    await expect(styles).not.toHaveAttribute('media', 'print');

    let releaseFonts;
    const fontsHeld = new Promise(resolve => { releaseFonts = resolve; });
    await page.route('**/*.woff2', async route => {
      await fontsHeld;
      await route.continue();
    });

    const measure = () => page.locator('.hero-copy').evaluate(hero => {
      const title = document.createRange();
      title.selectNodeContents(hero.querySelector('h1 em'));
      const { width: titleWidth } = title.getBoundingClientRect();
      const { height: leadHeight } = hero.querySelector('.lead').getBoundingClientRect();
      const { x, y } = hero.querySelector('.button.secondary').getBoundingClientRect();
      return [titleWidth, leadHeight, x, y].map(Math.round);
    });

    let firstLayout;
    try {
      // Intercepting fonts disables the browser's HTTP cache for this reload.
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('#home-heading')).toBeVisible();
      // Hold the fonts past the short optional-font block period.
      await page.waitForTimeout(250);
      firstLayout = await measure();
    } finally {
      releaseFonts();
    }
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);
    expect(await measure()).toEqual(firstLayout);
  });
}
