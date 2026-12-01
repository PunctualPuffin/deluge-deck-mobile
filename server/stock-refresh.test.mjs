import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Run the bootstrap's real idleStockRefresh() against a stand-in for Deluge's
// deluge.ui object, in a context with just enough window/document for it.
const source = await readFile(new URL('../plugin/deluge_deck/data/deluge-deck-plugin.js', import.meta.url), 'utf8');
const block = source.slice(source.indexOf('const deckActive = '), source.indexOf('let hostedAutoConnect'));

function harness({ ready }) {
  const calls = [];
  const timers = [];
  const cleared = [];
  const ui = {
    running: undefined,
    update() { calls.push(this); },
  };
  const classes = new Set(ready ? ['deluge-deck-ready'] : []);
  const context = vm.createContext({
    window: { deluge: { ui } },
    document: { documentElement: { classList: { contains: (name) => classes.has(name) } } },
    setTimeout: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
    clearTimeout: (id) => cleared.push(id),
  });
  vm.runInContext(`${block}\nthis.idleStockRefresh = idleStockRefresh;`, context);
  return { ui, calls, timers, cleared, classes, idle: context.idleStockRefresh };
}

test('the bootstrap idles the stock refresh at load', () => {
  assert.match(block, /^const deckActive = /);
  assert.match(block, /\nidleStockRefresh\(\);\n$/, 'installed as soon as the bootstrap runs');
  assert.match(source, /const scanStockConnectionWindows = \(\) => \{\s*idleStockRefresh\(\);/, 'and retried if deluge.ui appears later');
});

test('while Deck is on screen the stock UI only reschedules, without a server call', () => {
  const { ui, calls, timers, cleared } = harness({ ready: true });
  ui.running = 7;
  ui.update();
  assert.equal(calls.length, 0, 'no web.update_ui');
  assert.deepEqual(cleared, [7]);
  assert.equal(timers.length, 1);
  assert.equal(timers[0][1], 2000);
  assert.equal(timers[0][0], ui.update, 'keeps ticking on the same function');
  assert.equal(ui.running, 1);
});

test('without Deck the stock refresh runs as before', () => {
  const { ui, calls, timers, classes } = harness({ ready: false });
  ui.update();
  assert.equal(calls.length, 1);
  assert.equal(calls[0], ui, 'called on deluge.ui');
  assert.equal(timers.length, 0, 'the stock code schedules its own next tick');
  classes.add('deluge-deck-ready');
  ui.update();
  assert.equal(calls.length, 1, 'stops calling the server once Deck is ready');
});

test('installs once and survives Deluge wrapping it with createDelegate', () => {
  const { ui, calls, timers, idle } = harness({ ready: true });
  const installed = ui.update;
  assert.equal(idle(), true);
  assert.equal(ui.update, installed, 'not wrapped twice');
  // deluge.ui.initialize(): this.update = this.update.createDelegate(this)
  const inner = ui.update;
  ui.update = function delegate() { return inner.apply(ui, arguments); };
  ui.update.call(undefined);
  assert.equal(calls.length, 0);
  assert.equal(timers.at(-1)[0], ui.update, 'reschedules the delegate');
});
