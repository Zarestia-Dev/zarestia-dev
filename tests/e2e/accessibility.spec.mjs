import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures.mjs';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

for (const [theme, width] of [['light', 1440], ['dark', 390]]) {
  test(`finds no axe violations on each public page in the ${theme} theme`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme });

    for (const path of ['./', 'projects', 'about', 'profile', 'support']) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator('html')).toHaveClass(theme);
        if (path === 'projects') await expect(page.getByText('Checking GitHub for updates…')).toBeHidden();
        if (path === 'profile') await expect(page.getByText('TypeScript', { exact: true })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);

        const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
        expect(violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(node => node.target),
        }))).toEqual([]);
      });
    }
  });
}
