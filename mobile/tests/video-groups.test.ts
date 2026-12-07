import assert from 'node:assert/strict';
import { test } from 'node:test';

import { OTHER, groupVideos } from '../src/lib/video-groups.ts';

test('every video appears once, under its category and playlist', () => {
  const groups = groupVideos(
    [{ id: 'c1' }, { id: 'empty' }],
    [{ id: 'p1', category_id: 'c1' }],
    [
      { id: 'in-list', playlist_id: 'p1' },
      { id: 'loose', category_id: 'c1' },
      { id: 'none' },
      { id: 'deleted-category', category_id: 'gone' },
    ],
  );
  assert.deepEqual(groups.map((g) => g.id), ['c1', OTHER]);
  assert.deepEqual(groups[0].playlists[0].videos.map((v) => v.id), ['in-list']);
  assert.deepEqual(groups[0].loose.map((v) => v.id), ['loose']);
  assert.deepEqual(groups[1].loose.map((v) => v.id), ['none', 'deleted-category']);
  assert.equal(groups.reduce((n, g) => n + g.count, 0), 4);
});
