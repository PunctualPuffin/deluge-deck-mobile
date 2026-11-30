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

const viewportWindow = ({ userAgent, platform = 'iPhone', maxTouchPoints = 5, content = 'width=device-width, initial-scale=1, viewport-fit=cover' }) => {
  const meta = { content };
  return {
    meta,
    navigator: { userAgent, platform, maxTouchPoints },
    document: { querySelector: () => meta, createElement: () => meta, head: { appendChild: () => {} } },
  };
};

test('iOS gets maximum-scale=1 so 14px fields do not trigger focus zoom; Android keeps pinch-zoom', async () => {
  const { preventIOSFocusZoom } = await import('../src/app/ios-viewport.js');
  const iphone = viewportWindow({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)' });
  assert.equal(preventIOSFocusZoom(iphone), true);
  assert.match(iphone.meta.content, /viewport-fit=cover, maximum-scale=1$/);
  preventIOSFocusZoom(iphone);
  assert.equal(iphone.meta.content.match(/maximum-scale/g).length, 1);
  const ipad = viewportWindow({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 });
  assert.equal(preventIOSFocusZoom(ipad), true);
  const android = viewportWindow({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9)', platform: 'Linux armv8l' });
  assert.equal(preventIOSFocusZoom(android), false);
  assert.doesNotMatch(android.meta.content, /maximum-scale/);
});
