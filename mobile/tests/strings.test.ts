import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { strings } from '../src/lib/strings.ts';

test('every language has every string, none blank', () => {
  const keys = Object.keys(strings.so).sort();
  for (const table of Object.values(strings)) {
    assert.deepEqual(Object.keys(table).sort(), keys);
    assert.ok(Object.values(table).every((v) => v.trim()));
  }
});

test('this app has a gallery and no poems or articles', () => {
  for (const table of Object.values(strings)) {
    assert.ok(table.gallery.trim());
    for (const gone of ['poems', 'articles', 'savedArticles']) assert.ok(!Object.keys(table).includes(gone), gone);
  }
  const tabs = readFileSync(new URL('../src/app/(tabs)/_layout.tsx', import.meta.url), 'utf8');
  assert.match(tabs, /\['gallery', 'gallery', 'images', false\]/);
  assert.doesNotMatch(tabs, /gabay/i);
});

test('the removed Quran section is gone', () => {
  for (const table of Object.values(strings)) assert.ok(!Object.keys(table).includes('quran'));
});

test('the daily reminder changes each day and repeats in a cycle', async () => {
  const { REMINDERS, reminderFor } = await import('../src/lib/reminders.ts');
  const a = reminderFor(new Date(2026, 0, 1));
  assert.notEqual(reminderFor(new Date(2026, 0, 2)).arabic, a.arabic);
  assert.equal(reminderFor(new Date(2026, 0, 1 + REMINDERS.length)).arabic, a.arabic);
  for (const r of REMINDERS) assert.ok(r.arabic.trim() && r.source.trim());
});
