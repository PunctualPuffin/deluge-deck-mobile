import test from 'node:test';
import assert from 'node:assert/strict';
import { rowOffsets, rowAt, windowSlots } from '../src/app/window-range.js';

test('windowing retains total geometry and a focused row without rendering skipped rows', () => {
  const items = Array.from({ length: 5000 }, (_, i) => ({ hash: String(i) }));
  const offsets = rowOffsets(items, new Map(), 40);
  const slots = windowSlots(offsets, 100000, 600, 0);
  assert.ok(slots.filter(slot => slot.type === 'row').length < 40);
  assert.ok(slots.some(slot => slot.index === 0));
  assert.equal(slots.reduce((sum, slot) => sum + (slot.type === 'spacer' ? slot.height : 40), 0), 200000);
  assert.equal(rowAt(offsets, 200000), 4999);
  assert.deepEqual(windowSlots(new Float64Array([0]), 0, 600), []);
});

test('variable mobile heights and shortened feeds preserve valid ranges and stripe parity', () => {
  const items = [{ hash: 'a' }, { hash: 'b' }, { hash: 'c' }];
  const offsets = rowOffsets(items, new Map([['b', 180]]), 120);
  assert.deepEqual([...offsets], [0, 120, 300, 420]);
  assert.equal(rowAt(offsets, 150), 1);
  const slots = windowSlots(offsets, 5000, 844, 9999, 0);
  assert.deepEqual(slots.filter(slot => slot.type === 'row').map(slot => slot.index), [2]);
  assert.equal(slots[0].parity, 0);
});

