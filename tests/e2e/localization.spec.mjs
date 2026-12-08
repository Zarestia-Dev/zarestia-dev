import { readdir } from 'node:fs/promises';
import { test, expect } from './fixtures.mjs';

const dictionaries = (await readdir(new URL('../../src/app/translations/', import.meta.url)))
  .filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)).sort();

for (const [preferences, locale] of [
  [['ja-JP', 'en-US'], 'ja'],
  [['zh-CN', 'en-US'], 'zh-Hans'],
  [['zh-SG'], 'zh-Hans'],
  [['zh-TW', 'ja-JP'], 'ja'],
  [['de-DE', 'tr-TR'], 'tr'],
  [['de-DE'], 'en'],
]) {
  test(`chooses ${locale} for browser preferences ${preferences.join(', ')}`, async ({ page }) => {
    await page.addInitScript((languages) => {
      Object.defineProperty(navigator, 'languages', { value: languages });
    }, preferences);
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('.language select')).toHaveValue(locale);
  });
}

test('lists every translated language and persists a selection across page loads', async ({ page }) => {
  await page.goto('./');
  const picker = page.getByRole('combobox', { name: 'Website language', exact: true });
  await expect(picker).toHaveValue('en');
  const options = await picker.locator('option').evaluateAll(elements =>
    elements.map(option => ({ value: option.value, lang: option.lang, label: option.textContent.trim() })));
  expect(options.map(option => option.value).sort()).toEqual(dictionaries);
  expect(options.every(option => option.lang === option.value && option.label)).toBe(true);

  await picker.selectOption({ label: '日本語' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/風を\s*かたちに。/);
  await expect(page).toHaveTitle(/風をかたちに/);
  await page.reload();
  const japanesePicker = page.getByRole('combobox', { name: 'サイトの言語' });
  await expect(japanesePicker).toHaveValue('ja');

  await japanesePicker.selectOption('zh-Hans');
  await page.goto('projects');
  await expect(page.getByRole('heading', { name: '项目目录' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: '网站语言' })).toHaveValue('zh-Hans');
});

test('searches translated descriptions across accents and full-width forms', async ({ page }) => {
  await page.goto('projects');
  const picker = page.locator('.language select');
  const cards = page.locator('app-project-card h3');

  await picker.selectOption('ja');
  await page.getByRole('searchbox', { name: 'プロジェクトを検索' }).fill('ﾗｲﾌﾞﾗﾘ');
  await expect(cards).toHaveText(['rcman']);

  await picker.selectOption('zh-Hans');
  await page.getByRole('searchbox', { name: '搜索项目' }).fill('云存储');
  await expect(cards).toHaveText(['rclone-manager']);

  await picker.selectOption('tr');
  await page.getByRole('searchbox', { name: 'Projelerde ara' }).fill('kutuphane');
  await expect(cards).toHaveText(['rcman']);
});
