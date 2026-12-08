import { test, expect } from './fixtures.mjs';

test.describe('responsive canvas', () => {
  test.use({ deviceScaleFactor: 2 });

  test('fits the desktop hero and applies the responsive backing pixel caps', async ({ page }) => {
    const dimensions = () => page.locator('app-wind-ribbon canvas').evaluate(canvas => {
      const { width, height } = canvas.getBoundingClientRect();
      return { display: [width, height].map(Math.round), backing: [canvas.width, canvas.height] };
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('./');

    await expect.poll(dimensions).toEqual({ display: [1_240, 520], backing: [1_240, 520] });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(async () => {
      const canvas = page.locator('app-wind-ribbon canvas');
      return canvas.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const copy = document.querySelector('.hero-copy').getBoundingClientRect();
        return rect.top > copy.bottom
          && element.width === Math.round(rect.width * 2)
          && element.height === Math.round(rect.height * 2);
      });
    }).toBe(true);
    await page.getByRole('link', { name: 'Explore projects' }).click();
    await expect(page).toHaveURL(/\/zarestia\/projects$/);
  });
});

test('keeps flowing after a full cycle and follows changes to reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 960, height: 660 });
  await page.clock.install();
  await page.goto('./');
  const canvas = page.locator('app-wind-ribbon canvas');
  await expect(canvas).toBeInViewport();

  const frame = () => canvas.evaluate(element => element.toDataURL());
  await page.clock.fastForward(9_000);
  const afterFullCycle = await frame();
  await expect.poll(frame).not.toBe(afterFullCycle);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(frame).not.toBe(afterFullCycle);
  await page.clock.fastForward(500);
  const stillFrame = await frame();
  await page.clock.fastForward(1_000);
  expect(await frame()).toBe(stillFrame);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(frame).not.toBe(stillFrame);

  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(canvas).not.toBeInViewport();
  await page.clock.fastForward(500);
  const offscreen = await frame();
  await page.clock.fastForward(1_000);
  expect(await frame()).toBe(offscreen);
});
