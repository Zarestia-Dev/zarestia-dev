import { test, expect, repository } from './fixtures.mjs';

test('falls back to the public API when the proxy is unavailable', async ({ page, github }) => {
  github.proxyDown = true;
  github.pages = [[repository('api-fallback')]];
  await page.goto('projects');

  await expect(page.locator('app-project-card h3')).toHaveText(['api-fallback']);
  expect(github.requests.filter(request => request.path.endsWith('/repos')).map(request => request.proxy))
    .toEqual([true, false]);
});

test('reads public repository pages beyond the first 100 results', async ({ page, github }) => {
  github.pages = [
    Array.from({ length: 100 }, (_, index) => repository(`page-one-${index}`)),
    [repository('page-two-target')],
  ];
  await page.goto('projects?q=page-two-target');

  await expect(page.locator('app-project-card h3')).toHaveText(['page-two-target']);
  expect(github.requests.filter(request => request.path.endsWith('/repos')).map(request => request.page))
    .toEqual([1, 2]);
});

test('shows the bundled project list when both APIs fail and recovers when retried', async ({ page, github }) => {
  github.proxyDown = true;
  github.apiDown = true;
  github.pages = [[repository('recovered-project')]];
  await page.goto('projects');

  await expect(page.getByText('GitHub is unavailable. Showing the last available repository list.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'rclone-manager', exact: true })).toBeVisible();
  github.proxyDown = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('app-project-card h3')).toHaveText(['recovered-project']);
  await expect(page.getByText('GitHub is unavailable.', { exact: false })).toBeHidden();
});

test('retains the last successful API response across an offline reload', async ({ page, github }) => {
  github.pages = [[repository('cached-project')]];
  await page.goto('projects');
  await expect(page.locator('app-project-card h3')).toHaveText(['cached-project']);

  github.proxyDown = true;
  github.apiDown = true;
  await page.reload();
  await expect(page.getByText('GitHub is unavailable.', { exact: false })).toBeVisible();
  await expect(page.locator('app-project-card h3')).toHaveText(['cached-project']);
});

test('loads the maintainer and aggregates language data across selected projects', async ({ page }) => {
  await page.goto('profile');
  const card = page.getByRole('article', { name: 'Hakan İSMAİL' });
  await expect(card.getByRole('link', { name: '@Hakanbaban53' })).toHaveAttribute('href', 'https://github.com/Hakanbaban53');
  await expect(card.getByRole('link', { name: 'Visit website' })).toHaveAttribute('href', 'https://hakanismail.info/');
  await expect(card.getByText('1,234')).toBeVisible();

  const languages = page.getByRole('article', { name: 'Languages we use' }).getByRole('listitem');
  await expect(languages).toHaveText([/TypeScript.*60%/, /Rust.*40%/]);
});

test('preserves language data when the profile fails and retries the profile', async ({ page, github }) => {
  github.profileDown = true;
  await page.goto('profile');
  await expect(page.getByText('GitHub data is currently unavailable.')).toBeVisible();
  await expect(page.getByRole('article', { name: 'Languages we use' }).getByText('TypeScript')).toBeVisible();

  github.profileDown = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('link', { name: '@Hakanbaban53' })).toBeVisible();
});
