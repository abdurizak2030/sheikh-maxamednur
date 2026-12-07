import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextInQueue, previousInQueue } from '../src/lib/queue.ts';

const ids = ['a', 'b', 'c'];

test('next and previous follow the book order and respect repeat', () => {
  assert.equal(nextInQueue(ids, 0, { shuffle: false, repeat: 'off' }), 'b');
  assert.equal(nextInQueue(ids, 2, { shuffle: false, repeat: 'off' }), null);
  assert.equal(nextInQueue(ids, 2, { shuffle: false, repeat: 'all' }), 'a');
  assert.equal(previousInQueue(ids, 0, 'off'), null);
  assert.equal(previousInQueue(ids, 0, 'all'), 'c');
  assert.equal(previousInQueue(ids, 2, 'off'), 'b');
});

test('shuffle never picks the current lesson; a single lesson has no neighbours', () => {
  for (const r of [0, 0.49, 0.99]) {
    assert.notEqual(nextInQueue(ids, 1, { shuffle: true, repeat: 'off' }, () => r), 'b');
  }
  assert.equal(nextInQueue(['a'], 0, { shuffle: true, repeat: 'all' }), null);
});
