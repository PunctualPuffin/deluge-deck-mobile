import test from 'node:test';
import assert from 'node:assert/strict';
import { fileTableRows, priorityChoice } from '../src/app/file-table.js';

const files = [
  { path: 'Show/extras/making-of.mkv', size: 300, progress: 0, priority: 0 },
  { path: 'Show/episode.mkv', size: 600, progress: 0.5, priority: 7 },
  { path: 'Show/subs/en.srt', size: 100, progress: 1, priority: 4 },
  { path: 'readme.txt', size: 10, progress: 1, priority: 4 },
];

test('rows follow the folder tree, each folder before its contents', () => {
  const rows = fileTableRows(files);
  assert.deepEqual(rows.map((row) => `${'  '.repeat(row.depth)}${row.type === 'folder' ? `${row.name}/` : row.name}`), [
    'Show/', '  episode.mkv', '  extras/', '    making-of.mkv', '  subs/', '    en.srt', 'readme.txt',
  ]);
  const making = rows.find((row) => row.name === 'making-of.mkv');
  assert.deepEqual(making.ancestors, ['Show', 'Show/extras'], 'collapsing either folder hides it');
  assert.equal(making.position, 0, 'keeps its position in the list Deluge sent');
});

test('folders add up size and progress, and show mixed priorities', () => {
  const rows = fileTableRows(files);
  const show = rows.find((row) => row.path === 'Show');
  assert.equal(show.size, 1000);
  assert.equal(show.percent, 40, '(600 × 50% + 100 × 100%) of 1000');
  assert.equal(show.priority, null, 'files inside differ');
  assert.deepEqual(show.positions.sort(), [0, 1, 2]);
  const subs = rows.find((row) => row.path === 'Show/subs');
  assert.equal(subs.priority, 4);
  assert.equal(rows.find((row) => row.name === 'episode.mkv').percent, 50, 'from Deluge\'s 0–1 progress');
});

test('priorities map onto Skip, Low, Normal and High', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, undefined].map(priorityChoice), [0, 1, 1, 1, 4, 7, 7, 7, 4]);
});
