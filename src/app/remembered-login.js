import { storage } from './storage.js';

// "Keep me signed in": the Web password is kept in this browser's storage and
// used to sign back in silently whenever Deluge's session has expired (Deluge
// Web ends idle sessions after an hour by default). It is stored as plain text
// by design, at the user's request; signing out or a rejected password forgets it.
const KEY = 'deck-remembered-login';

export const rememberedLogin = {
  get() {
    try {
      const saved = JSON.parse(storage.getItem(KEY) || 'null');
      return saved && typeof saved.password === 'string' ? { url: String(saved.url || ''), password: saved.password } : null;
    } catch {
      return null;
    }
  },
  save(url, password) {
    storage.setItem(KEY, JSON.stringify({ url: url || '', password: String(password ?? '') }));
  },
  forget() {
    storage.removeItem(KEY);
  },
};

export const isRejectedPassword = (error) =>
  /rejected that password|password|unauthori[sz]ed|forbidden|login failed|authentication failed/i.test(error?.message || '');

// Sign in again with the remembered password. Resolves to the new session, or
// null when nothing is remembered or Deluge refused it (then it is forgotten).
export async function signInWithRememberedLogin(connect) {
  const saved = rememberedLogin.get();
  if (!saved) return null;
  try {
    return await connect(saved.url, saved.password);
  } catch (error) {
    if (isRejectedPassword(error)) rememberedLogin.forget();
    return null;
  }
}
