import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { installStandaloneClass } from '../src/app/ios-viewport.js';

const fakeWindow = (standalone) => {
  const classes = new Set();
  return { classes, navigator: { standalone }, document: { documentElement: { classList: { add: (name) => classes.add(name) } } } };
};

test('home-screen mode is flagged only for iOS standalone apps', () => {
  const app = fakeWindow(true);
  assert.equal(installStandaloneClass(app), true);
  assert.ok(app.classes.has('deck-ios-standalone'));
  const browser = fakeWindow(undefined);
  assert.equal(installStandaloneClass(browser), false);
  assert.equal(browser.classes.size, 0);
});

test('home-screen app uses an opaque status bar so fixed layers reach the bottom', async () => {
  const bootstrap = await readFile(new URL('../plugin/deluge_deck/data/deluge-deck-plugin.js', import.meta.url), 'utf8');
  assert.match(bootstrap, /ensureMeta\('apple-mobile-web-app-status-bar-style', 'black'\)/);
  assert.doesNotMatch(bootstrap, /'black-translucent'/);
});
