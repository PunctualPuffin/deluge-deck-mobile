// iOS home-screen apps run with an opaque black status bar
// (apple-mobile-web-app-status-bar-style=black). The translucent variant lets
// the page draw under the status bar, but iOS then sizes and clips every
// position:fixed layer one status-bar height short of the screen bottom,
// cutting off the torrent list, the details sheet and the add button.
//
// iOS paints the opaque status bar in the manifest/meta theme colour (#0d1014),
// so it already matches the app bar. Flag home-screen mode for iOS-only tweaks.
export function installStandaloneClass(win = window) {
  // navigator.standalone is only defined (and true) for iOS home-screen apps.
  const standalone = win.navigator?.standalone === true;
  if (standalone) win.document.documentElement.classList.add('deck-ios-standalone');
  return standalone;
}
