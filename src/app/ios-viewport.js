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

// iOS Safari zooms the page into any focused field whose text is under 16px.
// maximum-scale=1 stops that auto-zoom while iOS still allows pinch-zoom; it is
// iOS-only because on Android it would also block pinch-zoom.
export function isAppleTouchDevice(win = window) {
  const nav = win.navigator || {};
  return /iPad|iPhone|iPod/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
}
export function preventIOSFocusZoom(win = window) {
  if (!isAppleTouchDevice(win)) return false;
  const doc = win.document;
  let viewport = doc.querySelector('meta[name="viewport"]');
  if (!viewport) {
    viewport = doc.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    doc.head.appendChild(viewport);
  }
  if (!/maximum-scale/.test(viewport.content)) viewport.content = `${viewport.content}, maximum-scale=1`;
  return true;
}
