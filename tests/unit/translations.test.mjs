import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const translations = new URL('../../src/app/translations/', import.meta.url);
const files = (await readdir(translations)).filter((file) => file.endsWith('.json'));
const loadDictionary = async (file) => JSON.parse(await readFile(new URL(file, translations), 'utf8'));
const english = await loadDictionary('en.json');
const englishKeys = Object.keys(english).sort();
const placeholders = (text) => [...text.matchAll(/\{\{\w+\}\}/g)].map(([match]) => match).sort();

for (const file of files) {
  test(`${file} contains the English keys and interpolation placeholders`, async () => {
    const tag = file.slice(0, -5);
    assert.equal(Intl.getCanonicalLocales(tag)[0], tag, 'Use a canonical BCP 47 language tag');

    const dictionary = await loadDictionary(file);
    assert.deepEqual(Object.keys(dictionary).sort(), englishKeys);

    for (const [key, text] of Object.entries(dictionary)) {
      assert.equal(typeof text, 'string', key);
      assert.ok(text.trim(), `${key} is empty`);
      assert.deepEqual(placeholders(text), placeholders(english[key]), key);
    }
  });
}
