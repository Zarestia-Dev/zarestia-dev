import { test, expect } from './fixtures.mjs';

test('lists original repositories by default and switches between repository statuses', async ({ page }) => {
  await page.goto('projects');
  await expect(page.getByText('Checking GitHub for updates…')).toBeHidden();
  const cards = page.locator('app-project-card h3');

  await expect(page.getByRole('button', { name: 'Originals', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(cards).toHaveText(['rclone-manager', 'rcman', 'rclone-manager-website', 'amber-kit']);
  await expect(page.getByRole('status')).toHaveText('4 repositories');

  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(cards).toHaveCount(6);
  await page.getByRole('button', { name: 'Forks', exact: true }).click();
  await expect(cards).toHaveText(['upstream-fork']);
  await expect(page.getByRole('status')).toHaveText('1 repository');
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await expect(cards).toHaveText(['old-tool']);

  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(cards).toHaveCount(4);
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page).toHaveURL(/\/zarestia\/projects$/);
});

test('composes search, category, language and sorting in a shareable URL', async ({ page }) => {
  await page.goto('projects');
  const cards = page.locator('app-project-card h3');
  const search = page.getByRole('searchbox', { name: 'Search projects' });

  await page.getByLabel('Sort by').selectOption('recent');
  await expect(cards).toHaveText(['amber-kit', 'rclone-manager', 'rcman', 'rclone-manager-website']);
  await search.fill('settings rust');
  await page.getByLabel('Category').selectOption('tools');
  await page.getByLabel('Language', { exact: true }).selectOption('Rust');
  await page.getByLabel('Sort by').selectOption('name');
  await expect(cards).toHaveText(['rcman']);
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual({
    q: 'settings rust', kind: 'tools', language: 'Rust', sort: 'name',
  });

  await page.reload();
  await expect(search).toHaveValue('settings rust');
  await expect(page.getByLabel('Category')).toHaveValue('tools');
  await expect(page.getByLabel('Language', { exact: true })).toHaveValue('Rust');
  await expect(page.getByLabel('Sort by')).toHaveValue('name');
  await expect(cards).toHaveText(['rcman']);

  await page.getByRole('link', { name: 'Zarestia.', exact: true }).click();
  await page.goBack();
  await expect(search).toHaveValue('settings rust');
  await expect(cards).toHaveText(['rcman']);

  await search.fill('no matching repo');
  await expect(page.getByRole('heading', { name: 'No matching projects' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('0 repositories');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(cards).toHaveCount(4);
});

test('links to source and website for projects that have both', async ({ page }) => {
  await page.goto('projects?q=rclone-manager+cloud');
  const card = page.locator('app-project-card').filter({ has: page.getByRole('link', { name: 'rclone-manager', exact: true }) });
  await expect(card.getByRole('link', { name: 'rclone-manager', exact: true })).toHaveAttribute('href', 'https://github.com/Zarestia-Dev/rclone-manager');
  await expect(card.getByRole('link', { name: 'Visit the rclone-manager website' })).toHaveAttribute('href', 'https://example.com/rclone-manager/');
});
