import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ICON_SIZE, iconDataUrl, trackerIconKey, trackerIconsApi } from '../src/app/tracker-icons.js';

test('tracker icon keys match the Python store (trimmed, lower case)', async () => {
  assert.equal(trackerIconKey('  Tracker.Example.ORG '), 'tracker.example.org');
  const python = await readFile(new URL('../plugin/deluge_deck/tracker_icons.py', import.meta.url), 'utf8');
  assert.match(python, /str\(host or ''\)\.strip\(\)\.lower\(\)/);
});

test('icons are drawn centred and contained in a transparent square PNG', () => {
  const draws = [];
  const canvas = {
    getContext: () => ({ drawImage: (...args) => draws.push(args.slice(1)) }),
    toDataURL: (type) => `data:${type};base64,AAAA`,
  };
  const doc = { createElement: (tag) => { assert.equal(tag, 'canvas'); return canvas; } };
  assert.equal(iconDataUrl({ naturalWidth: 200, naturalHeight: 100 }, ICON_SIZE, doc), 'data:image/png;base64,AAAA');
  assert.equal(canvas.width, 64);
  assert.equal(canvas.height, 64);
  assert.deepEqual(draws[0], [0, 16, 64, 32]);
  assert.throws(() => iconDataUrl({ naturalWidth: 0, naturalHeight: 0 }, ICON_SIZE, doc), /empty/);
});

test('the icon API calls the Deck core plugin with normalised hosts', async (t) => {
  const calls = [];
  const replies = [{ 'a.example': 'data:image/png;base64,AA==' }, true, true, null];
  globalThis.window = {};
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ result: replies.shift(), error: null }), { status: 200 });
  });
  t.after(() => { delete globalThis.window; });
  assert.deepEqual(await trackerIconsApi.all(), { 'a.example': 'data:image/png;base64,AA==' });
  assert.equal(await trackerIconsApi.set(' A.Example ', 'data:image/png;base64,AA=='), true);
  assert.equal(await trackerIconsApi.remove('A.EXAMPLE'), true);
  assert.deepEqual(await trackerIconsApi.all(), {}, 'a missing reply becomes an empty map');
  assert.deepEqual(calls.map(({ method, params }) => [method, params]), [
    ['delugedeck.get_tracker_icons', []],
    ['delugedeck.set_tracker_icon', ['a.example', 'data:image/png;base64,AA==']],
    ['delugedeck.remove_tracker_icon', ['a.example']],
    ['delugedeck.get_tracker_icons', []],
  ]);
});

test('manual icons win over online lookups and are managed in Preferences', async () => {
  const main = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');
  const favicon = main.slice(main.indexOf('function TrackerFavicon('), main.indexOf('const src = candidates[candidateIndex];'));
  assert.match(favicon, /const manual = icons\[trackerIconKey\(host\)\]/);
  assert.match(favicon, /manual \? \[\] : trackerFaviconCandidates\(host\)/, 'no network lookups for a manual icon');
  assert.match(favicon, /if \(manual\) return <img className="tracker-favicon-small tracker-favicon-manual"/);
  assert.match(main, /<TrackerIconsCard \/>/);
  assert.match(main, /<TrackerIconsContext\.Provider value=\{trackerIconsContext\}>/);
  assert.match(main, /if \(!connected\) return undefined;[\s\S]{0,80}trackerIconsApi\.all\(\)/, 'icons load once connected');
  const server = await readFile(new URL('./index.mjs', import.meta.url), 'utf8');
  for (const method of ['get_tracker_icons', 'set_tracker_icon', 'remove_tracker_icon']) assert.match(server, new RegExp(`'delugedeck\\.${method}'`));
});
