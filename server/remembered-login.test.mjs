import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberedLogin, signInWithRememberedLogin, isRejectedPassword } from '../src/app/remembered-login.js';

test('nothing remembered means no silent sign-in', async () => {
  rememberedLogin.forget();
  let called = false;
  assert.equal(await signInWithRememberedLogin(async () => { called = true; }), null);
  assert.equal(called, false);
});

test('a remembered password signs back in with the saved URL', async () => {
  rememberedLogin.save('http://deluge.local:8112', 'throwaway');
  const calls = [];
  const session = await signInWithRememberedLogin(async (url, password) => { calls.push([url, password]); return { authenticated: true }; });
  assert.deepEqual(calls, [['http://deluge.local:8112', 'throwaway']]);
  assert.equal(session.authenticated, true);
  assert.deepEqual(rememberedLogin.get(), { url: 'http://deluge.local:8112', password: 'throwaway' });
});

test('a rejected password is forgotten; a network failure keeps it for the next try', async () => {
  rememberedLogin.save('', 'old-password');
  assert.equal(await signInWithRememberedLogin(async () => { throw new Error('Unable to reach Deluge.'); }), null);
  assert.ok(rememberedLogin.get(), 'kept after a network failure');
  assert.equal(await signInWithRememberedLogin(async () => { throw new Error('Deluge rejected that password.'); }), null);
  assert.equal(rememberedLogin.get(), null, 'forgotten after a rejected password');
  assert.equal(isRejectedPassword(new Error('Deluge rejected that password.')), true);
  assert.equal(isRejectedPassword(new Error('Unable to reach Deluge.')), false);
});
