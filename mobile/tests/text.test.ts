import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatDuration, isArabic, matches, newestFirst, normalize, pickTitle } from '../src/lib/text.ts';

test('Arabic search ignores hamza forms, harakat and tatweel', () => {
  assert.ok(matches({ title: 'ألفية ابن مالك' }, 'الفية'));
  assert.ok(matches({ title: 'العَقِيدَة' }, 'العقيده'));
  assert.equal(normalize('الـــفقه'), 'الفقه');
});

test('search covers every language field and ignores case', () => {
  const subject = { name: 'Naxwo', name_ar: 'النحو', name_so: 'Naxwo' };
  assert.ok(matches(subject, 'NAX'));
  assert.ok(matches(subject, 'نحو'));
  assert.ok(!matches(subject, 'fiqh'));
  assert.ok(!matches(subject, '   '));
});

test('titles follow the language and fall back', () => {
  const s = { name: 'Nahw', name_ar: 'النحو', name_so: '' };
  assert.equal(pickTitle(s, 'ar'), 'النحو');
  assert.equal(pickTitle(s, 'so'), 'Nahw');
  assert.equal(pickTitle(s, 'en'), 'Nahw');
});

test('duration, direction and ordering', () => {
  assert.equal(formatDuration(3659), '1:00:59');
  assert.equal(formatDuration(50), '0:50');
  assert.equal(formatDuration(null), '0:00');
  assert.ok(isArabic('كتاب'));
  assert.ok(!isArabic('Kitaab'));
  assert.deepEqual(
    newestFirst([{ published_at: '2026-01-01' }, { published_at: null }, { published_at: '2026-02-01' }]).map(
      (x) => x.published_at,
    ),
    ['2026-02-01', '2026-01-01', null],
  );
});
