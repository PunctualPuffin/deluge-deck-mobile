import test from 'node:test';
import assert from 'node:assert/strict';
import { addedDate } from '../src/app/added-date.js';

// Local wall-clock times, so the expectations hold in any time zone.
const now = new Date(2026, 11, 1, 14, 30).getTime(); // Tue 1 Dec 2026, 14:30
const at = (...parts) => new Date(...parts).getTime() / 1000;
const label = (seconds) => addedDate(seconds, now, 'en-US')?.label;

test('phone rows date torrents like a mail list', () => {
  assert.equal(label(at(2026, 11, 1, 9, 5)), '9:05 AM', 'today: the time');
  assert.equal(label(at(2026, 10, 30, 23, 59)), 'Yesterday');
  assert.equal(label(at(2026, 10, 27, 8, 0)), 'Fri', 'within a week: the weekday');
  assert.equal(label(at(2026, 9, 22, 12, 0)), 'Oct 22', 'this year: month and day');
  assert.equal(label(at(2025, 5, 11, 12, 0)), '6/11/25', 'older: a short numeric date');
});

test('the full date and ISO time are kept for the tooltip and <time>', () => {
  const added = addedDate(at(2026, 9, 22, 12, 0), now, 'en-US');
  assert.equal(added.full, 'Oct 22, 2026, 12:00 PM');
  assert.equal(new Date(added.iso).getTime(), at(2026, 9, 22, 12, 0) * 1000);
});

test('milliseconds are accepted and missing times give no label', () => {
  assert.equal(addedDate(at(2026, 11, 1, 9, 5) * 1000, now, 'en-US').label, '9:05 AM');
  for (const value of [0, -1, null, undefined, 'soon', NaN]) assert.equal(addedDate(value, now), null);
});
