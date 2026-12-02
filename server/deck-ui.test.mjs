import { UI_KEYS } from './hosted-contracts.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = async () => {
  const [main, api] = await Promise.all([
    readFile(path.join(root, 'src/main.jsx'), 'utf8'),
    readFile(path.join(root, 'src/app/api.js'), 'utf8'),
  ]);
  return `${main}\n${api}`;
};
const themeStyles = async () => (await Promise.all([
  'src/styles.css', 'src/dashboard-polish.css', 'src/mobile-overrides.css',
  'src/themes/mobile.css', 'src/themes/darkhand.css',
].map(file => readFile(path.join(root, file), 'utf8')))).join('\n');

test('remove choices are in-app and pass Deluge the selected remove_data boolean', async () => {
  const ui = await source();
  assert.match(ui, /function RemoveModal/);
  assert.match(ui, /Remove torrent only/);
  assert.match(ui, /Keep downloaded data on disk/);
  assert.match(ui, /Remove torrent and data/);
  assert.match(ui, /remove\(false\)/);
  assert.match(ui, /remove\(true\)/);
  assert.match(ui, /core\.remove_torrents', \[initialFiles\.targets, removeData\]/);
  assert.match(ui, /setAddFiles\(\{ kind: 'remove', targets: target \}\)/);
  assert.match(ui, /setError\(reason\.message \|\| 'Deluge could not remove/);
  assert.doesNotMatch(ui, /window\.(alert|confirm)\s*\(/);
});

test('Deluge Preferences is in-app first and browser popup APIs are absent from action paths', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /function PreferencesModal/);
  assert.match(ui, /function DeckPreferences/);
  assert.match(ui, /const openPreferences = \(\) => setAddFiles\(\{ kind: 'preferences' \}\)/);
  assert.match(ui, /Open native Deluge Preferences/);
  assert.match(ui, /const openNative = \(\) =>/);
  assert.match(ui, /__DELUGE_DECK_SHOW_NATIVE_PREFERENCES__/);
  assert.match(ui, /else preferences\.show\(\)/);
  const preferencesBlock = ui.slice(ui.indexOf('function PreferencesModal'), ui.indexOf('function DeckPreferences'));
  assert.doesNotMatch(preferencesBlock, /theme-grid|THEMES\.map/);
  assert.match(ui, /import '.\/native-deluge.css'/);
  assert.doesNotMatch(ui, /const openPreferences[^\n]*preferences\.show/);
  assert.doesNotMatch(ui, /window\.(alert|confirm|prompt)\s*\(/);
  const modalRouter = ui.slice(ui.indexOf('function AddModal'), ui.indexOf('function AddTorrentModal'));
  assert.match(modalRouter, /return\s*\(?\s*<AddTorrentModal/);
  assert.doesNotMatch(modalRouter, /use(State|Effect|Ref)\(/);
});

test('preferences expose modern Deluge download location controls', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /core\.get_config/);
  assert.match(ui, /downloadLocation/);
  assert.match(ui, /completedPath/);
  assert.match(ui, /moveCompleted/);
  assert.match(ui, /Save paths/);
  assert.match(css, /\.path-preference/);
  assert.match(server, /download_location/);
});

test('preferences expose modern network listen controls', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /networkPort/);
  assert.match(ui, /randomPort/);
  assert.match(ui, /listen_ports/);
  assert.match(ui, /Save network/);
  assert.match(css, /\.network-preference/);
  assert.match(server, /listen_ports/);
});

test('preferences expose modern proxy controls', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /proxyEnabled/);
  assert.match(ui, /proxyHost/);
  assert.match(ui, /proxyPort/);
  assert.match(ui, /proxyType/);
  assert.match(ui, /Save proxy/);
  assert.match(css, /\.proxy-preference/);
  assert.match(server, /proxy: \{/);
});

test('preferences expose modern disk cache controls', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /cacheSize/);
  assert.match(ui, /cacheExpiry/);
  assert.match(ui, /Save cache/);
  assert.match(css, /\.cache-preference/);
  assert.match(server, /cache_size/);
  assert.match(server, /cache_expiry/);
});

test('preferences expose modern plugin status', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /web\.get_plugins/);
  assert.match(ui, /plugins\.enabled\.length/);
  assert.match(ui, /plugin-chip/);
  assert.match(css, /\.plugin-preference/);
});

test('completion celebrations are optional and reduced-motion aware', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /deck-celebrations/);
  assert.match(ui, /const \[celebrateCompletions, setCelebrateCompletions\] = useState/);
  assert.match(ui, /if \(key === 'celebrateCompletions'\) \{\s*setCelebrateCompletions\(Boolean\(value\)\);\s*localStorage\.setItem\('deck-celebrations', String\(value\)\)/);
  assert.match(ui, /prefers-reduced-motion: reduce/);
  assert.match(ui, /completed! 🎉/);
  assert.match(ui, /celebration-preference/);
  assert.match(css, /\.celebration-toast/);
});

test('torrent rows expose a real details button while retaining table semantics', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /<button\s+className="torrent-open"\s+aria-label=\{`Open details for/);
  assert.match(ui, /aria-rowindex=\{index \+ 2\}/);
  assert.match(css, /\.torrent-open:focus-visible/);
});

test('torrent table announces sort changes accessibly', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /sortLabel/);
  assert.match(ui, /aria-live="polite"/);
  assert.match(ui, /Sorted by \{sortLabel\}/);
  assert.match(css, /\.sort-announcement/);
});

test('torrent table exposes current sort direction to assistive technology', async () => {
  const ui = await source();
  assert.match(ui, /const sortValue = \(key\) =>\s+sort\.key === key/);
  assert.match(ui, /aria-sort=\{sortValue\(TABLE_SORT_KEYS\[key\]\)\}/);
  assert.match(ui, /name: 'name'/);
  assert.match(ui, /queue: 'queue'/);
  assert.match(ui, /sort\.direction === 1 \? 'ascending' : 'descending'/);
});

test('preferences restore focus to the opener when dismissed', async () => {
  const ui = await source();
  assert.match(ui, /function useModalFocus/);
  assert.match(ui, /const opener = document\.activeElement/);
  assert.match(ui, /opener\.focus\(/);
});

test('detail drawer tabs support arrow navigation and tab panels', async () => {
  const ui = await source();
  assert.match(ui, /event\.key === 'ArrowRight' \|\| event\.key === 'ArrowLeft'/);
  assert.match(ui, /aria-controls=\{`drawer-panel-\$\{name\}`\}/);
  assert.match(ui, /role="tabpanel"\s+aria-labelledby="drawer-tab-overview"/);
  assert.match(ui, /role="tabpanel"\s+aria-labelledby="drawer-tab-files"/);
});

test('refresh adapts to activity and pauses while the tab is hidden', async () => {
  const ui = await source();
  assert.match(ui, /document\.hidden/);
  assert.match(ui, /visibilitychange/);
  assert.match(ui, /\? refreshMs : Math\.max\(refreshMs \* 2, 5000\)/);
  assert.match(ui, /const poller = createPoller/);
  assert.match(ui, /poller\.stop\(\)/);
  assert.doesNotMatch(ui, /\[connected, refreshMs, torrents\]/);
});

test('expired sessions return to login with a reauthentication message', async () => {
  const ui = await source();
  assert.match(ui, /session expired\|not authenticated\|unauthorized\|authentication/);
  assert.match(ui, /setConnected\(false\)/);
  assert.match(ui, /sessionMessage=\{sessionData\?\.sessionMessage\}/);
  assert.match(ui, /Your session expired\. Sign in again to continue\./);
});

test('command palette provides keyboard-first quick actions', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /function CommandPalette/);
  assert.match(ui, /metaKey \|\| event\.ctrlKey.*'k'/);
  assert.match(ui, /Add torrent/);
  assert.match(ui, /Open Preferences/);
  assert.match(ui, /aria-label="Command palette"/);
  assert.match(css, /\.command-palette/);
});

test('torrent actions announce successful completion', async () => {
  const ui = await source();
  assert.match(ui, /const labels = \{\s+pause/);
  assert.match(ui, /setCopied\(\s*`\$\{labels\[action\]/);
  assert.match(ui, /className="action-toast"\s+role="status"\s+aria-live="polite"/);
});

test('preferences trap keyboard focus inside the dialog', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /function useModalFocus/);
  assert.match(ui, /event\.key !== 'Tab'/);
  assert.match(ui, /event\.shiftKey \? index <= 0/);
  assert.match(ui, /className="preferences-modal"/);
  assert.match(css, /\.preferences-backdrop \{[\s\S]*display:grid!important;[\s\S]*place-items:center;[\s\S]*overflow:hidden!important/);
  assert.match(css, /\.preferences-modal \{[\s\S]*display:flex!important;[\s\S]*height:min\(800px,calc\(100dvh - 32px\)\)!important;[\s\S]*overflow:hidden!important/);
  assert.match(css, /\.preferences-content \{[\s\S]*overflow-y:auto!important;[\s\S]*scrollbar-gutter:stable/);
  assert.match(ui, /createPortal\(<DeckPreferences onClose=\{onClose\} \/>, preferencesOverlayHost\)/);
  assert.match(css, /#deluge-deck-viewport-overlay \.preferences-backdrop/);
});

test('preferences checkboxes have a consistent field and an explicit checked mark', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  assert.match(css, /\.preferences-modal \.path-check input\[type="checkbox"\] \{[\s\S]*width:18px!important[\s\S]*height:18px!important[\s\S]*background-color:var\(--surface-3\)!important/);
  assert.match(css, /\.preferences-modal \.path-check input\[type="checkbox"\]:checked \{[\s\S]*background-color:var\(--cyan\)!important/);

});

test('detail drawer is a focus-trapped dialog with focus restoration and outside dismissal', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /function DetailDrawer/);
  assert.match(ui, /useModalFocus\(drawerRef, !inline\)/);
  assert.match(ui, /className=\{`detail-drawer[\s\S]*role=\{inline \? 'region' : 'dialog'\}[\s\S]*aria-modal=\{inline \? undefined : true\}/);
  assert.match(ui, /className="detail-backdrop"\s+onMouseDown=\{onClose\}/);
  assert.match(css, /\.detail-backdrop\{position:fixed/);
});

test('remove dialog traps focus and restores it after dismissal', async () => {
  const ui = await source();
  const removeBlock = ui.slice(ui.indexOf('function RemoveModal'), ui.indexOf('function MoveStorageModal'));
  assert.match(removeBlock, /useModalFocus\(modalRef\)/);
  assert.match(removeBlock, /ref=\{modalRef\}/);
  assert.match(removeBlock, /role="dialog"\s+aria-modal="true"/);
});

test('successful removal restores focus to a remaining torrent or the Add action', async () => {
  const ui = await source();
  assert.match(ui, /assertRemovalResult\(result\);\s+await onAdded\(\);\s+onClose\(\);\s+onRemoved\(\);/);
  assert.match(ui, /document\.querySelector\('\.torrent-open, \.mobile-transfer-open, \.empty-table button, \.mobile-list-empty button'\)\?\.focus\(\)/);
});

test('add torrent review traps focus and restores it after dismissal', async () => {
  const ui = await source();
  const addBlock = ui.slice(ui.indexOf('function AddTorrentModal'), ui.indexOf('function App'));
  assert.match(addBlock, /useModalFocus\(modalRef\)/);
  assert.match(addBlock, /ref=\{modalRef\}/);
  assert.match(addBlock, /role="dialog"\s+aria-modal="true"/);
});

test('command palette traps focus and restores it after dismissal', async () => {
  const ui = await source();
  const palette = ui.slice(ui.indexOf('function CommandPalette'), ui.indexOf('function swarmCount'));
  assert.match(palette, /useModalFocus\(paletteRef\)/);
  assert.match(palette, /ref=\{paletteRef\}/);
  assert.match(palette, /role="dialog"\s+aria-modal="true"\s+aria-label="Command palette"/);
});

test('connection manager traps focus and restores it after dismissal', async () => {
  const ui = await source();
  const manager = ui.slice(ui.indexOf('function ConnectionManagerModal'), ui.indexOf('function AccountMenu'));
  assert.match(manager, /useModalFocus\(modalRef\)/);
  assert.match(manager, /ref=\{modalRef\}/);
  assert.match(manager, /role="dialog"\s+aria-modal="true"\s+aria-labelledby="connections-title"/);
});

test('connection manager provides an in-app add host form', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /web\.add_host/);
  assert.match(ui, /Add host/);
  assert.match(ui, /Host\s*<input/);
  assert.match(ui, /Password\s*<input\s+type="password"/);
  assert.match(css, /\.host-add-form/);
  assert.match(server, /'web\.add_host'/);
});

test('connection manager provides confirmed host removal', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /web\.remove_host/);
  assert.match(ui, /Remove this host\?/);
  assert.match(ui, /Remove host \$\{host\.host\}/);
  assert.match(ui, /className="host-remove-confirm"/);
  assert.match(css, /\.host-remove-confirm/);
  assert.match(server, /'web\.remove_host'/);
});

test('move storage dialog traps focus and restores it after dismissal', async () => {
  const ui = await source();
  const move = ui.slice(ui.indexOf('function MoveStorageModal'), ui.indexOf('function RenameTorrentModal'));
  assert.match(move, /useModalFocus\(modalRef\)/);
  assert.match(move, /ref=\{modalRef\}/);
  assert.match(move, /role="dialog"\s+aria-modal="true"\s+aria-labelledby="move-storage-title"/);
});

test('rename dialog traps focus and restores it after dismissal', async () => {
  const ui = await source();
  const rename = ui.slice(ui.indexOf('function RenameTorrentModal'), ui.indexOf('function modalTabStops'));
  assert.match(rename, /useModalFocus\(modalRef\)/);
  assert.match(rename, /ref=\{modalRef\}/);
  assert.match(rename, /role="dialog"\s+aria-modal="true"\s+aria-labelledby="rename-torrent-title"/);
});

test('native skin preserves Ext geometry and plugin toolbars', async () => {
  const css = await readFile(path.join(root, 'src/native-deluge.css'), 'utf8');
  assert.match(css, /box-sizing:content-box/);
  assert.doesNotMatch(css, /grid-template-columns/);
  assert.doesNotMatch(css, /display:none/);
  assert.doesNotMatch(css, /width:100%!important/);
  assert.match(css, /\.x-combo-list,\.x-menu/);
});

test('action shortcuts are modal-aware, busy-aware, and ignore interactive controls', async () => {
  const ui = await source();
  assert.match(ui, /const deckModalState = \{ locked: false \}/);
  assert.match(ui, /input,textarea,select,button,a,\[contenteditable="true"\]/);
  assert.match(ui, /const panelOpen = Boolean\(addFiles \|\| detail \|\| menuTorrent\)/);
  assert.match(ui, /if \(event\.key === 'Escape'\) \{[\s\S]*setAddFiles\(null\);[\s\S]*setDetail\(null\);[\s\S]*setMenuTorrent\(null\)/);
  assert.match(ui, /onClick=\{\(\) => \{\s*openDetails\(menuTorrent\);\s*setMenuTorrent\(null\);\s*\}\}/);
  assert.match(ui, /useEffect\(\(\) => \{\s*const locked = busy \|\| Boolean\(error\);\s*deckModalState\.locked = locked/);
  const shortcutBlock = ui.slice(ui.indexOf('const keys ='), ui.indexOf('const act ='));
  assert.match(shortcutBlock, /event\.key === 'Escape'[\s\S]*active\?\.matches[\s\S]*panelOpen\s*\)\s*return;[\s\S]*event\.key === '\/'/);
});

test('mobile torrent checkboxes stay compact', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  assert.match(css, /@media \(max-width:760px\)[^\n]*\.table-shell input\[type=checkbox\]\{width:18px;height:18px/);
  assert.doesNotMatch(css, /\.table-shell input\[type=checkbox\]\{width:44px;height:44px/);
});

test('portrait layout uses compact controls and a horizontally scrollable torrent table', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  assert.match(css, /\.topbar-heading,\.mobile-stats\{display:none!important\}/);
  assert.match(css, /\.global-controls \.session-quick-actions\{display:none\}/);
  assert.match(css, /:where\(#root,#deluge-deck-root,#deluge-deck-viewport-overlay\) :is\(input:not\(\[type="checkbox"\]\):not\(\[type="radio"\]\),select,textarea\)\{font-size:16px!important\}/);
  assert.match(css, /\.table-shell\{overflow-x:auto!important;overflow-y:hidden!important/);
  assert.match(css, /min-width:780px!important;table-layout:auto!important/);
  assert.match(css, /th:nth-child\(2\),\.table-shell td:nth-child\(2\)\{position:sticky/);
  assert.match(css, /\.table-shell th:last-child,\.table-shell td:last-child\{position:sticky;right:0/);
});

test('Darkhand bulk controls sit above the fixed session status rail', async () => {
  const css = await readFile(path.join(root, 'src/themes/darkhand.css'), 'utf8');
  assert.match(css, /\.bulk-bar\s*\{\s*bottom:48px!important;\s*\}/);
});

test('top bar exposes complete global daemon operations and account controls', async () => {
  const [ui, css, server] = await Promise.all([
    source(),
    readFile(path.join(root, 'src/styles.css'), 'utf8'),
    readFile(path.join(root, 'server/index.mjs'), 'utf8'),
  ]);
  assert.match(ui, /function GlobalControls/);
  assert.match(ui, /core\.pause_session/);
  assert.match(ui, /core\.resume_session/);
  assert.match(ui, /const resumeAll = \(\) =>/);
  assert.match(ui, /torrents\.map\(\(torrent\) => torrent\.hash\)/);
  assert.match(ui, /\['core\.resume_torrents', \[hashes\]\]/);
  assert.match(ui, /className="session-quick-actions"/);
  assert.match(ui, /Pause all/);
  assert.match(ui, /Resume all/);
  assert.match(ui, /max_download_speed/);
  assert.match(ui, /max_upload_speed/);
  assert.match(ui, /max_connections_global/);
  assert.match(ui, /stats\.free_space/);
  assert.match(ui, /stats\.max_num_connections/);
  assert.match(ui, /function ConnectionManagerModal/);
  assert.match(ui, /web\.get_hosts/);
  assert.match(ui, /web\.get_host_status/);
  assert.match(ui, /web\.disconnect/);
  assert.match(ui, /web\.connect/);
  assert.doesNotMatch(ui, /function PluginStatusModal/);
  assert.doesNotMatch(ui, /Plugin status/);
  assert.match(ui, /function AccountMenu/);
  assert.match(ui, /Open account menu/);
  assert.match(ui, /End Web session/);
  assert.match(server, /'web\.get_plugins'/);
  assert.match(server, /'web\.disconnect'/);
  assert.match(css, /\.global-popover/);
  assert.match(css, /\.session-quick-actions/);
  assert.match(css, /\.bulk-bar \{[^}]*left:calc\(50vw \+ 125px\)/);
  assert.match(css, /\.sidebar-collapsed \.bulk-bar \{ left:calc\(50vw \+ 60px\)/);
  assert.match(css, /\.manager-modal/);
  assert.match(css, /\.account-popover/);
});

test('floating pill shows the external IP reported by Deluge', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /className="external-ip"/);
  assert.match(ui, /stats\?\.external_ip/);
  assert.match(ui, /torrents=\{torrents\}\s+stats=\{stats\}/);
  assert.match(css, /\.external-ip\{position:fixed/);
  assert.match(css, /right:20px;bottom:20px/);
});

test('torrent details show connected and total seed and peer counts', async () => {
  const ui = await source();
  assert.match(ui, /Detail\s+label="Seeds"\s+value=\{swarmCount\(torrent\.num_seeds, torrent\.total_seeds\)\}/);
  assert.match(ui, /Detail\s+label="Peers"\s+value=\{swarmCount\(torrent\.num_peers, torrent\.total_peers\)\}/);
  assert.match(ui, /connected · \$\{swarmTotal\(total\)\} total/);
  assert.match(ui, /function swarmTotal\(total\) \{\s*return Number\(total\) >= 0 \? Number\(total\) \|\| 0 : '—';/);
});

test('torrent details show total uploaded data', async () => {
  const ui = await source();
  assert.match(ui, /label="Uploaded"\s+value=\{formatBytes\(torrent\.total_uploaded\)\}/);
});

test('torrent details request and show piece count and piece size', async () => {
  const ui = await source();
  assert.ok(UI_KEYS.includes('num_pieces'));
  assert.ok(UI_KEYS.includes('piece_length'));
  assert.match(ui, /Detail\s+label="Pieces"\s+value=\{pieceCount\(torrent\.num_pieces\)\}/);
  assert.match(ui, /Detail\s+label="Piece size"\s+value=\{pieceSize\(torrent\.piece_length\)\}/);
});

test('torrent details show active and seeding time as readable durations', async () => {
  const ui = await source();
  assert.match(ui, /Detail\s+label="Active time"\s+value=\{elapsedTime\(torrent\.active_time\)\}/);
  assert.match(ui, /Detail\s+label="Seeding time"\s+value=\{elapsedTime\(torrent\.seeding_time\)\}/);
  assert.match(ui, /if \(days\) return `\$\{days\}d \$\{hours\}h`/);
  assert.match(ui, /if \(hours\) return `\$\{hours\}h \$\{minutes\}m`/);
});

test('torrent details show localized added and completed dates', async () => {
  const ui = await source();
  assert.match(ui, /Detail label="Added" value=\{torrentDate\(torrent\.time_added\)\}/);
  assert.match(ui, /Detail\s+label="Completed"\s+value=\{torrentDate\(torrent\.completed_time, 'Not completed'\)\}/);
  assert.match(ui, /new Intl\.DateTimeFormat\(undefined, \{\s*dateStyle: 'medium',\s*timeStyle: 'short',?\s*\}\)/);
});

test('torrent details show tracker health and download path', async () => {
  const ui = await source();
  assert.match(ui, /<Detail\s+label="Tracker"\s+value=\{`\$\{torrent\.tracker_status/);
  assert.match(ui, /<Detail\s+label="Download path"\s+value=\{torrent\.save_path/);
});

test('torrent details expose editable transfer behavior options', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /core\.set_torrent_options/);
  assert.match(ui, /Auto-managed queue/);
  assert.match(ui, /Sequential download/);
  assert.match(ui, /Prioritize first and last pieces/);
  assert.match(ui, /Save options/);
  assert.match(css, /\.torrent-options/);
  assert.match(server, /core\.set_torrent_options/);
  assert.ok(UI_KEYS.includes('sequential_download'));
});

test('torrent row menu exposes all four queue movement controls', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  for (const [action, method] of [['queueTop', 'core.queue_top'], ['queueUp', 'core.queue_up'], ['queueDown', 'core.queue_down'], ['queueBottom', 'core.queue_bottom']]) {
    assert.match(ui, new RegExp(`${action}: '${method.replace('.', '\\.')}'`));
    assert.match(ui, new RegExp(`act\\('${action}', targets\\)`));
  }
  assert.match(ui, /aria-label=\{many \? 'Move torrents in queue' : 'Move torrent in queue'\}/);
  assert.match(ui, />\s*Top\s*<\/button>.*>\s*Up\s*<\/button>.*>\s*Down\s*<\/button>.*>\s*Bottom\s*<\/button>/s);
  assert.match(css, /\.queue-action-grid/);
});

test('torrent row menu opens an in-app move storage dialog', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /function MoveStorageModal/);
  assert.match(ui, /setAddFiles\(\{ kind: 'move', torrents: targetTorrents \}\)/);
  assert.match(ui, /initialFiles\?\.kind === 'move'/);
  assert.match(ui, /torrents=\{initialFiles\.torrents \|\| \[initialFiles\.torrent\]\}/);
  assert.match(ui, /rpc\('core\.move_storage', \[torrents\.map\(\(torrent\) => torrent\.hash\), path\]\)/, 'one call moves every selected torrent');
  assert.match(ui, /Destination folder/);
  assert.match(ui, /Move storage…/);
  assert.match(ui, /aria-label="Close move storage"/);
  assert.match(css, /\.move-storage-body/);
  assert.doesNotMatch(ui.slice(ui.indexOf('function MoveStorageModal'), ui.indexOf('function PreferencesModal')), /window\.(prompt|confirm|alert)/);
});

test('torrent row menu renames native top-level files or folders', async () => {
  const [ui, server] = await Promise.all([source(), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /function RenameTorrentModal/);
  assert.match(ui, /setAddFiles\(\{ kind: 'rename', torrent: menuTorrent \}\)/);
  assert.match(ui, /initialFiles\?\.kind === 'rename'/);
  assert.match(ui, /rpc\('core\.rename_folder', \[torrent\.hash, target\.path, nextName\]\)/);
  assert.match(ui, /rpc\('core\.rename_files', \[\s*torrent\.hash,\s*\[\[target\.index,/);
  assert.match(ui, /Use a name only, without folder separators/);
  assert.match(ui, /aria-label="Close rename torrent"/);
  assert.match(server, /'core\.rename_files', 'core\.rename_folder'/);
});

test('torrent row menu copies a magnet link with insecure-http fallback', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /Copy magnet link/);
  assert.match(ui, /rpc\('web\.get_torrent_status', \[\s*torrent\.hash,\s*\['magnet_uri'\],?\s*\]\)/);
  assert.match(ui, /status\?\.magnet_uri \|\| fallbackMagnet\(torrent\)/);
  assert.match(ui, /navigator\.clipboard\?\.writeText/);
  assert.match(ui, /document\.execCommand\?\.\('copy'\)/);
  assert.match(ui, /className="action-toast"\s+role="status"\s+aria-live="polite"/);
  assert.match(css, /\.action-toast/);
});

test('torrent detail files expose skip and download priority toggles', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const setFileWanted = async/);
  assert.match(ui, /rpc\('core\.set_torrent_options', \[\[torrent\.hash\], \{ file_priorities: priorities \}\]\)/);
  assert.match(ui, /aria-pressed=\{Number\(entry\.file\.priority\) !== 0\}/);
  assert.match(ui, /Number\(entry\.file\.priority\) === 0\s*\? 'Download file'\s*: 'Skip file'/);
  assert.match(ui, /Skipped/);
  assert.match(ui, /file-action-error/);
  assert.match(css, /\.file-wanted-toggle/);
});

test('torrent detail files expose low normal and high priority choices', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const setFilePriority = \(position, priority\) =>/);
  assert.match(ui, /value="1">Low/);
  assert.match(ui, /value="4">Normal/);
  assert.match(ui, /value="7">High/);
  assert.match(ui, /className="file-priority"/);
  assert.match(css, /\.file-priority/);
});

test('torrent detail files support multi-select with clear selection', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const \[selectedFiles, setSelectedFiles\] = useState\(new Set\(\)\)/);
  assert.match(ui, /const toggleFileSelection = \(position\)/);
  assert.match(ui, /const setSelectedPriority = async/);
  assert.match(ui, /saveFilePriorities\(\[\.\.\.selectedFiles\], priority, 'selection'/);
  assert.match(ui, /Priority for selected files/);
  assert.match(ui, /selectedFiles\.has\(entry\.index\)/);
  assert.match(ui, /Clear selection/);
  assert.match(css, /\.files-selection-bar/);
  assert.match(css, /\.file-select/);
});

test('torrent detail files expose a folder skip and download action', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const setFolderPriority = async/);
  assert.match(ui, /saveFilePriorities\(positions, priority, `folder:\$\{folder\}`/);
  assert.match(ui, /folder-priority-button/);
  assert.doesNotMatch(ui, /'Sample folder'/);
  assert.match(css, /\.folder-actions/);
});

test('torrent detail files expose an action for each discovered folder', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /seenFolders = new Set/);
  assert.match(ui, /depth: folderParts\.length/);
  assert.match(ui, /paddingLeft: `\$\{10 \+ \(entry\.depth \|\| 1\) \* 16\}/);
  assert.match(ui, /setFolderPriority\(\s*entry\.folder/);
  assert.match(ui, /folder-priority-button/);
  assert.match(ui, /folderFiles\(entry\.folder\)/);
  assert.match(css, /\.folder-priority-button/);
});

test('torrent detail files and folders support inline rename controls', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /function InlineRename/);
  assert.match(ui, /Rename file \$\{entry\.file\.path\}/);
  assert.match(ui, /Rename folder \$\{entry\.folder\}/);
  assert.match(ui, /rpc\('core\.rename_files'/);
  assert.match(ui, /rpc\('core\.rename_folder'/);
  assert.match(css, /\.inline-rename/);
  assert.match(server, /'core\.rename_files', 'core\.rename_folder'/);
});

test('torrent detail files show completion from Deluge\'s 0–1 progress, without availability', async () => {
  const [ui, server] = await Promise.all([source(), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /\{filePercentLabel\(entry\.file\.percent \?\? filePercent\(entry\.file\.progress\)\)\} complete/);
  assert.doesNotMatch(ui, /Availability|entry\.file\.availability/, 'Deluge has no per-file availability');
  assert.match(server, /progress: 0\.672/, 'the demo sends fractions like Deluge');
  assert.doesNotMatch(server, /availability:/);
});

test('add torrent review supports selecting individual torrent files', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /selectedAddFiles/);
  assert.match(ui, /Select at least one torrent file to add/);
  assert.match(ui, /files\.filter\(\(file\) =>\s*selectedAddFiles\.has\(file\.name\),?\s*\)/);
  assert.match(ui, /Select .* for adding/);
  assert.match(css, /\.add-file-chip/);
});

test('add torrent review supports per-file priorities', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /addFilePriorities/);
  assert.match(ui, /file_priorities/);
  assert.match(ui, /uploaded\.map\(\(file, index\)/);
  assert.match(ui, /className="add-file-priority"/);
  assert.match(ui, /value="1">Low/);
  assert.match(ui, /value="7">High/);
  assert.match(css, /\.add-file-priority/);
});

test('add torrent review keeps large torrent and payload lists independently scrollable', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/dashboard-polish.css'), 'utf8')]);
  assert.match(ui, /className="add-review-grid"/);
  assert.match(ui, /className="torrent-review-list"/);
  assert.match(ui, /className="payload-file-list"/);
  assert.match(ui, /Select all/);
  assert.match(ui, /Select none/);
  assert.match(css, /\.add-files-panel\s*\{[\s\S]*min-height:0/);
  assert.match(css, /\.torrent-review-list,[\s\S]*\.payload-file-list\s*\{[\s\S]*overflow:auto/);
  assert.match(css, /\.add-modal\s*\{[\s\S]*max-height:min\(900px,calc\(100dvh - 32px\)\)/);
});

test('add torrent review supports full and compact storage allocation', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const \[allocation, setAllocation\] = useState\('full'\)/);
  assert.match(ui, /pre_allocate_storage: allocation === 'full'/);
  assert.match(ui, /Full allocation/);
  assert.match(ui, /Compact allocation/);
  assert.match(css, /\.allocation-label/);
});

test('add torrent review warns about duplicate torrent names', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /existingNames/);
  assert.match(ui, /duplicateNames/);
  assert.match(ui, /Duplicate torrent name/);
  assert.match(ui, /className="duplicate-warning"/);
  assert.match(css, /\.duplicate-warning/);
});

test('add torrent review validates free space before upload', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /core\.get_free_space/);
  assert.match(ui, /requiredBytes/);
  assert.match(ui, /Not enough free space/);
  assert.match(ui, /free-space-status/);
  assert.match(css, /\.free-space-status/);
  assert.match(server, /'core\.get_free_space'/);
});

test('add torrent review previews magnet metadata', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /magnetPreview/);
  assert.match(ui, /Info-hash:/);
  assert.match(ui, /Name will be fetched from metadata/);
  assert.match(ui, /className="magnet-preview"/);
  assert.match(css, /\.magnet-preview/);
});

test('torrent table supports sortable columns', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const \[sort, setSort\] = useState/);
  assert.match(ui, /const toggleSort = \(key\)/);
  assert.match(ui, /const sortedTorrents = useMemo/);
  assert.match(ui, /toggleSort\(TABLE_SORT_KEYS\[key\]\)/);
  assert.match(css, /\.sort-button/);
});

test('torrent table headers support horizontal resizing', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/dashboard-polish.css'), 'utf8')]);
  assert.match(ui, /className="column-resize-handle"/);
  assert.match(ui, /name: 360/);
  assert.match(ui, /name: 'Torrent'/);
  assert.doesNotMatch(ui, /key !== 'name' && \(/);
  assert.match(ui, /role="separator"/);
  assert.match(ui, /aria-valuemax=\{Math\.round\(floors\[index\] \+ resizeRoom\)\}/);
  assert.match(ui, /\['ArrowLeft', 'ArrowRight', 'Home'\]/);
  assert.match(css, /\.column-resize-handle \{/);
  assert.match(css, /cursor:col-resize/);
});

test('torrent table persists resized column widths', async () => {
  const ui = await source();
  assert.match(ui, /localStorage\.getItem\(tableStorageKey\('widths'\)\)/);
  assert.match(ui, /localStorage\.setItem\(tableStorageKey\('widths'\), JSON\.stringify\(columnWidths\)\)/);
  assert.match(ui, /const normalizeColumnWidths = \(savedWidths(?:, clampWidth = clampColumnWidth)?\)/);
  assert.match(ui, /window\.addEventListener\('pointermove', updateManualResize\)/);
  assert.match(ui, /window\.addEventListener\('pointerup', finishManualResize\)/);
  assert.match(ui, /width: `\$\{resolvedColumnWidths\[key\]\}px`/);
  assert.match(ui.slice(ui.indexOf('function TorrentTable')), /new ResizeObserver/);
});

test('torrent table supports column visibility toggles', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /columnVisibility/);
  assert.match(ui, /toggleColumn/);
  assert.match(ui, /aria-label="Column visibility"/);
  assert.match(ui, /aria-label="Choose visible columns"/);
  assert.match(ui, /className="auto-sized-table"/);
  assert.match(ui, /function ColumnChooser/);
  assert.match(ui, /aria-labelledby="column-chooser-title"/);
  assert.match(css, /\.column-chooser-backdrop/);
  assert.match(css, /\.column-chooser-backdrop[^\{]*\{[^}]*pointer-events:auto!important/);
  assert.match(css, /\.column-chooser-modal/);
  assert.match(css, /\.column-menu-trigger/);
  assert.match(css, /hide-state/);
});

test('torrent table persists column visibility preferences', async () => {
  const ui = await source();
  assert.match(ui, /localStorage\.getItem\(tableStorageKey\('visibility'\)\)/);
  assert.match(ui, /localStorage\.setItem\(tableStorageKey\('visibility'\), JSON\.stringify\(columnVisibility\)\)/);
});

test('torrent table keeps every content-sized column resizable and aligned', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/dashboard-polish.css'), 'utf8')]);
  assert.match(ui, /const COLUMN_DEFAULTS_VERSION = '2026-10-requested-default-columns'/);
  assert.match(ui, /const TABLE_LAYOUT_VERSION = '2026-09-content-aware-columns'/);
  assert.match(ui, /const DEFAULT_COLUMN_VISIBILITY = \{[\s\S]*added: true,[\s\S]*tracker: false,[\s\S]*queue: false/);
  assert.match(ui, /const AUTO_COLUMN_FALLBACKS = \{[\s\S]*progress: 154/);
  assert.match(ui, /classList\.add\('column-measure-table'\)/);
  assert.match(ui, /style=\{\{ width: `\$\{resolvedColumnWidths\[key\]\}px` \}\}/);
  assert.match(ui, /data-column=\{key\}/);
  assert.match(ui, /localStorage\.getItem\(TABLE_LAYOUT_VERSION_KEY\)/);
  assert.match(ui, /localStorage\.setItem\(TABLE_LAYOUT_VERSION_KEY, TABLE_LAYOUT_VERSION\)/);
  assert.match(ui, /'name',[\s\S]*'state',[\s\S]*'size',[\s\S]*'progress',[\s\S]*'download',[\s\S]*'upload',[\s\S]*'eta',[\s\S]*'ratio',[\s\S]*'seeds',[\s\S]*'peers',[\s\S]*'seedingTime'/);
  assert.match(ui, /seedingTime: true/);
  assert.match(ui, /hasCurrentColumnDefaults/);
  assert.match(css, /table\.auto-sized-table \{[\s\S]*width:100%;[\s\S]*table-layout:fixed/);
  assert.match(css, /table\.column-measure-table \{[\s\S]*width:max-content!important/);
  assert.match(css, /td\[data-column\][\s\S]*text-align:center/);
});

test('desktop torrent area fills the viewport and scrolls inside the table', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /className="sidebar-command-row"[\s\S]*className="add-button"/);
  assert.match(ui, /className="sidebar-bottom"[\s\S]*aria-label="Preferences"[\s\S]*className="icon-button sidebar-toggle"/);
  assert.match(css, /\.main-content \{ height:100%; min-height:0; display:flex; flex-direction:column; overflow:hidden; \}/);
  assert.match(css, /\.table-shell \{[\s\S]*flex:1;[\s\S]*overflow:auto!important/);
  assert.match(css, /\.table-shell \.table-tools \{[\s\S]*position:absolute;[\s\S]*height:44px/);
  assert.match(css, /\.table-shell thead th \{[\s\S]*position:sticky;[\s\S]*top:0/);
  assert.match(css, /\.sidebar \{[\s\S]*position:sticky;[\s\S]*height:100dvh;[\s\S]*overflow:hidden/);
  assert.match(css, /\.sidebar-bottom \{[\s\S]*position:sticky;[\s\S]*bottom:0;[\s\S]*flex:none/);
  assert.match(css, /\.sidebar > nav \.nav-item \{[\s\S]*grid-template-columns:20px minmax\(0,1fr\) 20px;[\s\S]*text-align:center/);
  assert.match(css, /\.sidebar>nav \{[\s\S]*overflow-y:auto/);
});

test('desktop dashboard relies on sidebar filters instead of duplicate library controls', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /className="library-mobile-controls"/);
  assert.match(css, /\.library-mobile-controls \{ display:none; \}/);
  assert.match(css, /@media \(min-width:761px\) \{[\s\S]*\.stats-grid \{ margin-bottom:24px; \}/);
});

test('dashboard uses concise command bar copy and zero-valued idle rates', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /const rate = \(value = 0\) => \(value \? `\$\{formatBytes\(value\)\}\/s` : '0'\)/);
  assert.doesNotMatch(ui, /placeholder="Search your library…"/);
  assert.doesNotMatch(ui, /FAST · PRIVATE · IN YOUR CONTROL/);
  assert.match(css, /@media \(min-width:761px\) \{[\s\S]*\.topbar \{ height:64px;[\s\S]*\.workspace > \.search-wrap \{ height:42px; margin-bottom:18px; \}/);
});

test('torrent table exposes seed peer added and tracker columns', async () => {
  const ui = await source();
  assert.match(ui, /seeds: 'Seeds'/);
  assert.match(ui, /peers: 'Peers'/);
  assert.match(ui, /added: 'Added'/);
  assert.match(ui, /tracker: 'Tracker'/);
  assert.match(ui, /torrent\.tracker_host/);
});

test('torrent table supports tracker favicons, compact swarm counts, and seeding time', async () => {
  const ui = await source();
  assert.match(ui, /const trackerFavicon/);
  assert.match(ui, /TRACKER_FAVICON_CATALOG/);
  assert.match(ui, /torrentleech\.org/);
  assert.match(ui, /funfile\.org/);
  assert.doesNotMatch(ui, /google\.com\/s2\/favicons/);
  assert.match(ui, /icons\.duckduckgo\.com\/ip3/);
  assert.match(ui, /className="tracker-favicon-small tracker-favicon-controlled"/);
  assert.match(ui, /className="tracker-favicon-small tracker-favicon-fallback"/);
  assert.match(ui, /seedingTime: 'Seeding time'/);
  assert.match(ui, /seedingTime: 'seeding_time'/);
  assert.match(ui, /Number\(torrent\.num_seeds\) \|\| 0} \/ \$\{swarmTotal\(torrent\.total_seeds\)\}/);
  assert.match(ui, /Number\(torrent\.num_peers\) \|\| 0} \/ \$\{swarmTotal\(torrent\.total_peers\)\}/);
});

test('torrent table shows sortable queue positions beside queue actions', async () => {
  const ui = await source();
  assert.match(ui, /queue: 'queue'/);
  assert.match(ui, /queueRank\(torrent\) === Number\.MAX_SAFE_INTEGER/);
  assert.match(ui, /queueRank\(torrent\) \+ 1/);
});

test('queue position participates in column visibility controls', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /queue: false/);
  assert.match(ui, /queue: 'Queue'/);
  assert.match(css, /hide-queue th:nth-child\(15\)/);
});

test('torrent table shows tracker status with host details', async () => {
  const [ui, css, server] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8'), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /tracker_status/);
  assert.match(ui, /className=\{`tracker-status/);
  assert.match(ui, /className="tracker-host"/);
  assert.match(css, /\.tracker-status/);
  assert.match(server, /tracker_status/);
});

test('torrent table keeps filtering controls out of the main view', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.doesNotMatch(ui, /smartFilter/);
  assert.doesNotMatch(ui, /Smart torrent filter/);
  assert.doesNotMatch(css, /\.smart-filter/);
});

test('mobile torrent actions use a bottom-sheet layout', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  assert.match(css, /@media \(max-width:760px\)\{\.context-menu\{top:auto!important/);
  assert.match(css, /bottom:calc\(12px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /mobile-sheet-in/);
  assert.match(css, /\.context-menu button\{padding:10px 11px/);
});

test('torrent actions expose tracker reannounce', async () => {
  const [ui, server] = await Promise.all([source(), readFile(path.join(root, 'server/index.mjs'), 'utf8')]);
  assert.match(ui, /reannounce: 'core\.force_reannounce'/);
  assert.match(ui, />\s*Reannounce\s*<\/button>/);
  assert.match(server, /core\.force_reannounce/);
});

test('dashboard exposes the dream-loop telemetry hierarchy', async () => {
  const [ui, polish] = await Promise.all([
    source(),
    readFile(path.join(root, 'src/dashboard-polish.css'), 'utf8'),
  ]);
  assert.match(ui, /className="topbar-heading">\s*<h1>/);
  assert.match(ui, /aria-label="Torrent filters"/);
  assert.match(ui, /className="deck-filter-summary"/);
  assert.match(ui, /aria-label="Session status"/);
  assert.match(ui, /className="status-free-space"/);
  assert.match(ui, /Available free space on the Deluge server/);
  assert.match(ui, /formatBytes\(stats\.free_space\)/);
  assert.match(ui, /className="status-free-space"[\s\S]*Live sync/);
  assert.match(ui, /countTorrentStates/);
  assert.match(ui, /counts=\{torrentCounts\}/);
  assert.match(polish, /\.deck-status-rail/);
  assert.match(polish, /\.deck-status-rail \.status-free-space/);
  assert.match(polish, /\.external-ip \{ display:none; \}/);
});

test('top bar overlays stay dismissible and inside the viewport', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/styles.css'), 'utf8')]);
  assert.match(ui, /document\.addEventListener\('keydown', dismiss, true\)/);
  assert.match(ui, /open \? 'Close global session controls' : 'Open global session controls'/);
  assert.match(ui, /function useDialogDismiss/);
  assert.match(ui, /useDialogDismiss\(onClose, modalRef(?:, Boolean\(busy\))?\)/);
  assert.match(ui, /function ensureViewportOverlayHost/);
  assert.match(ui, /function useViewportOverlayHost\(\)/);
  assert.match(ui, /document\.getElementById\('deluge-deck-viewport-overlay'\)/);
  assert.match(ui, /document\.body\.appendChild\(overlay\)/);
  assert.match(ui, /createPortal\([\s\S]*ConnectionManagerModal/);
  assert.match(css, /\.global-popover\{position:fixed!important;top:84px!important;right:24px!important;[^}]*transform:none!important;[^}]*max-height:calc\(100dvh - 96px\)[^}]*overflow:auto!important/);
  assert.match(css, /\.global-popover\.portal-popover \{[\s\S]*position:fixed!important;[\s\S]*top:84px!important;[\s\S]*right:24px!important/);
  assert.match(css, /#deluge-deck-viewport-overlay \{[\s\S]*position:fixed!important;[\s\S]*inset:0!important/);
  assert.match(css, /\.global-trigger\[aria-expanded="true"\]:before\{content:"×"/);
});

test('every Deck overlay supports Escape and outside-pointer dismissal', async () => {
  const [ui, bridge] = await Promise.all([source(), readFile(path.join(root, 'plugin/deluge_deck/data/deluge-deck-plugin.js'), 'utf8')]);
  assert.match(ui, /function useDialogDismiss[\s\S]*event\.type === 'pointerdown'[\s\S]*event\.key === 'Escape'/);
  for (const name of ['ConnectionManagerModal', 'DetailDrawer', 'RemoveModal', 'MoveStorageModal', 'RenameTorrentModal', 'PreferencesModal', 'AddTorrentModal']) {
    const start = ui.indexOf(`function ${name}`);
    const end = ui.indexOf('\nfunction ', start + 1);
    assert.match(ui.slice(start, end < 0 ? undefined : end), /useDialogDismiss\(onClose, (modalRef|drawerRef|dialogRef)(?:, Boolean\(busy\)|, false, !inline)?\)/, `${name} should use shared dismissal`);
  }
  assert.match(ui, /function ColumnChooser[\s\S]*useDialogDismiss\(onClose, dialogRef\)/);
  assert.match(ui, /closest\('\.context-menu, \.row-menu'\)/);
  const sidebar = ui.slice(ui.indexOf('function Sidebar'), ui.indexOf('const signalPopover'));
  const topbar = ui.slice(ui.indexOf('function Topbar'), ui.indexOf('function Progress'));
  assert.doesNotMatch(sidebar, /document\.addEventListener\('pointerdown'/);
  assert.doesNotMatch(sidebar, /sidebar-top/);
  assert.doesNotMatch(topbar, /navigation-toggle/);
  assert.match(ui, /className="icon-button sidebar-toggle"[\s\S]*onClick=\{\(\) => setCollapsed\(\(value\) => !value\)\}/);
  assert.match(bridge, /document\.addEventListener\('pointerdown', closeNativePreferences, true\)/);
});

test('hosted bridge leaves Deck viewport overlays out of legacy window detection', async () => {
  const bridge = await readFile(path.join(root, 'plugin/deluge_deck/data/deluge-deck-plugin.js'), 'utf8');
  assert.match(bridge, /if \(node\.closest\?\.\(`#\$\{window\.__DELUGE_DECK_ROOT_ID__\},#\$\{window\.__DELUGE_DECK_OVERLAY_ROOT_ID__\}`\)\) return;/);
  assert.match(bridge, /!candidate\.closest\?\.\(`#\$\{window\.__DELUGE_DECK_OVERLAY_ROOT_ID__\}`\)/);
});

test('library defaults to newest-added first and filters by tracker', async () => {
  const ui = await source();
  assert.match(ui, /const DEFAULT_SORT = Object\.freeze\(\{ key: 'time_added', direction: -1 \}\)/);
  assert.match(ui, /useState\(DEFAULT_SORT\)/);
  assert.match(ui, /<option value="time_added">Date added<\/option>/);
  assert.match(ui, /trackerFilter === 'all' \|\| trackerKey\(torrent\) === trackerFilter/);
  assert.match(ui, /<TrackerChips trackers=\{trackers\}/);
  assert.match(ui, /className="tracker-nav"/);
});

test('add torrent dialog prefills the daemon default download folder', async () => {
  const ui = await source();
  assert.match(ui, /rpc\('core\.get_config'\)[\s\S]*config\?\.download_location[\s\S]*!pathEdited\.current\) setPath\(location\)/);
  assert.match(ui, /pathEdited\.current = true; setPath\(event\.target\.value\)/);
});

test('phone filter chip rows scroll sideways and reveal the selected chip', async () => {
  const [ui, css] = await Promise.all([source(), readFile(path.join(root, 'src/mobile-first.css'), 'utf8')]);
  assert.match(css, /\.workspace \.tracker-chips \{[\s\S]*overflow-x:auto!important; overflow-y:hidden!important; width:auto!important;/);
  assert.match(ui, /function useRevealPressedChip\(rowRef, selectedKey\)/);
  assert.match(ui, /className="mobile-library-filters" aria-label="Torrent filters" ref=\{stateChipsRef\}/);
  assert.match(ui, /className="tracker-chips" aria-label="Filter by tracker" ref=\{rowRef\}/);
});

test('add torrent dialog orders URL, files, magnet and opens on URL unless files were dropped', async () => {
  const ui = await source();
  assert.match(ui, /useState\(\(\) => \(initialFiles\.length \? 'files' : 'url'\)\)/);
  assert.match(ui, /\['url', Download, 'Torrent URL'\],\s*\['files', FileArchive, 'Torrent files'\],\s*\['magnet', Magnet, 'Magnet link'\]/);
});

test('desktop sidebar scrolls a long tracker list without squeezing the state filters', async () => {
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(css, /body \.sidebar > :not\(\.tracker-nav\):not\(\.sidebar-spacer\) \{ flex:none!important; \}/);
  assert.match(css, /body \.sidebar \.tracker-nav \{ flex:1 1 0; min-height:120px; overflow-y:auto;/);
  assert.match(css, /\.tracker-nav \.nav-item span \{\s*justify-self:stretch; width:100%!important; min-width:0; overflow:hidden; text-overflow:ellipsis;/);
});

test('desktop table headers stay opaque while rows scroll beneath them', async () => {
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(css, /body \.table-shell table thead th \{\s*background:var\(--surface\)!important;/);
  assert.match(css, /body \.table-shell \{ padding-top:0!important; \}/);
});

test('sticky table headers stay above row content such as the progress label', async () => {
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(css, /body \.table-shell table thead th \{[\s\S]*?z-index:6!important;/);
});

test('column auto-sizing is not repeated on every refresh or while scrolling', async () => {
  const ui = await source();
  assert.match(ui, /const COLUMN_REMEASURE_MS = 30000;/);
  assert.match(ui, /previous\.key === structureKey && Date\.now\(\) - previous\.at < COLUMN_REMEASURE_MS\) return undefined;/);
  assert.match(ui, /if \(quietFor < SCROLL_IDLE_MS\) \{\s*timer = setTimeout\(whenScrollIdle/);
});

test('shift-click selects the range between the last clicked row and this one', async () => {
  const ui = await source();
  assert.match(ui, /onClick=\{\(event\) => toggleSelection\(torrent\.hash, event\.shiftKey\)\}/);
  assert.match(ui, /const toggleSelection = \(hash, extendRange\) => \{/);
  assert.match(ui, /for \(let index = from; index <= to; index\+\+\) \{/);
  assert.match(ui, /selectionAnchor\.current = hash;/);
});

test('closing inline torrent details also collapses the details panel', async () => {
  const ui = await source();
  assert.match(ui, /inline networkTabs session=\{sessionOverview\} onClose=\{\(\) => \{ setDetail\(null\); setDarkhandLayout\(current => \(\{ \.\.\.current, collapsed: true \}\)\); \}\}/);
});

test('phone add dialog uses 14px fields and full-width URL, path and allocation fields', async () => {
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(css, /:is\(input:not\(\[type=checkbox\]\):not\(\[type=radio\]\),select,textarea\) \{ font-size:14px!important; \}/);
  assert.match(css, /\.add-options \.path-label input \{ flex:1 1 100%!important; width:100%!important;/);
  assert.match(css, /\.add-options \.allocation-label \{\s*grid-column:1 \/ -1!important;/);
  assert.match(css, /body \.link-panel \{ display:flex!important; flex-direction:column;/);
});

test('keep me signed in: remembered password restores sessions and sign-out forgets it', async () => {
  const ui = await source();
  assert.match(ui, /const \[remember, setRemember\] = useState\(true\)/);
  assert.match(ui, /Keep me signed in on this device/);
  assert.match(ui, /result\.authenticated \? result : \(await signInWithRememberedLogin\(api\.connect\)\) \|\| result/);
  assert.match(ui, /if \(remember\) rememberedLogin\.save\(url, password\);\s*else rememberedLogin\.forget\(\);/);
  assert.match(ui, /disconnect=\{async \(\) => \{\s*rememberedLogin\.forget\(\);/);
  assert.match(ui, /Date\.now\(\) - lastSilentSignIn\.current > 60000/);
  assert.doesNotMatch(ui, /setTelemetryHistory/);
});

test('Deck mounts once: registered with Deluge Web and guarded against re-run bundles', async () => {
  const [ui, bootstrap] = await Promise.all([
    source(),
    readFile(path.join(root, 'plugin/deluge_deck/data/deluge-deck-plugin.js'), 'utf8'),
  ]);
  assert.match(bootstrap, /Deluge\.registerPlugin\('DelugeDeck', window\.Ext\.extend\(Deluge\.Plugin, \{ name: 'DelugeDeck', onEnable\(\) \{\}, onDisable\(\) \{\} \}\)\)/);
  assert.match(bootstrap, /!Deluge\.hasPlugin\?\.\('DelugeDeck'\)/);
  assert.match(ui, /if \(root\.dataset\.deckMounted\) return;\s*root\.dataset\.deckMounted = 'true';/);
});

test('phone torrent rows show the tracker icon before the name', async () => {
  const ui = await source();
  assert.match(ui, /<strong className="mobile-transfer-name">\{t\.tracker_host && <TrackerFavicon host=\{t\.tracker_host\} \/>\}\{t\.name\}<\/strong>/);
});

test('phone rows start selecting on a long-press and show the date added', async () => {
  const ui = await readFile(path.join(root, 'src/main.jsx'), 'utf8');
  const list = ui.slice(ui.indexOf('function MobileTorrentList('), ui.indexOf('function TorrentTable('));
  assert.match(ui, /const LONG_PRESS_MS = 450;/);
  assert.match(list, /onPointerDown=\{event => startPress\(event, t\.hash\)\}/);
  for (const cancel of ['onPointerUp', 'onPointerCancel', 'onPointerLeave']) assert.match(list, new RegExp(`${cancel}=\\{cancelPress\\}`));
  assert.match(list, /onPointerMove=\{movePress\}/, 'scrolling cancels a long-press');
  assert.match(list, /setSelecting\(true\);\s*setSelected\(current => \(current\.has\(hash\) \? current : new Set\(current\)\.add\(hash\)\)\);/);
  assert.match(list, /if \(suppressClick\.current\) \{ suppressClick\.current = false; return; \}/, 'lifting the finger does not untick the row');
  assert.match(list, /const added = addedDate\(t\.time_added, now\);/);
  assert.match(list, /<time className="mobile-transfer-added" dateTime=\{added\.iso\} title=\{`Added \$\{added\.full\}`\}>\{added\.label\}<\/time>/);
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(css, /\.mobile-transfer-open \{ -webkit-touch-callout:none; -webkit-user-select:none; user-select:none; \}/);
  assert.match(css, /\.bulk-bar \.bulk-actions button \{\s*flex-direction:column;[^}]*font:600 10px/, 'selection actions are labelled on phones');
});

test('phone select mode can always be left from the selection bar', async () => {
  const ui = await readFile(path.join(root, 'src/main.jsx'), 'utf8');
  assert.match(ui, /const \[selecting, setSelecting\] = useState\(false\);\s*const exitSelection = \(\) => \{\s*setSelecting\(false\);\s*setSelected\(new Set\(\)\);\s*\};/);
  assert.match(ui, /\{\(selected\.size > 0 \|\| \(mobileLayout && selecting\)\) && \(\s*<div className="bulk-bar"/, 'the bar stays up in select mode with nothing ticked');
  assert.match(ui, /<button\s+className="bulk-exit"\s+onClick=\{exitSelection\}\s+aria-label=\{mobileLayout \? 'Done selecting' : 'Clear selection'\}/);
  assert.match(ui, /disabled=\{Boolean\(actionBusy\) \|\| !selected\.size\} onClick=\{\(\) => act\('pause'\)\}/);
  assert.match(ui, /\{mobileLayout && !selected\.size && !selecting && !addFiles && \(/, 'the add button gives way to the bar');
  assert.doesNotMatch(ui.slice(ui.indexOf('function MobileTorrentList('), ui.indexOf('function TorrentTable(')), /useState\(false\)/, 'select mode lives in the app, not the list');
});

test('the phone app bar spans the full width despite darkhand width:100%', async () => {
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(css, /width:calc\(100% \+ max\(10px,env\(safe-area-inset-left\)\) \+ max\(10px,env\(safe-area-inset-right\)\)\)!important;/);
});

test('no decorative animation runs forever (it kept the GPU busy while torrents were active)', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  assert.match(css, /\n\.stat-spark i,\.state-icon svg,\.progress-bar:after,\.brand-mark span \{ animation:none!important; \}/, 'applies to everyone, not only reduced motion');
  const infinite = [...css.matchAll(/^([^\n{}]*)\{[^}]*animation:[^;}]*infinite/gm)].map((match) => match[1].trim());
  assert.deepEqual(infinite.sort(), [
    '.brand-mark span', '.progress-bar:after', '.skeleton-row td>*', '.spin', '.stat-spark i', '.state-icon.downloading svg', '.state-icon.seeding svg',
  ].sort(), 'new never-ending animations need the same treatment (spinners and skeletons only run while loading)');
});

test('desktop session stats live in the details pane, not between the table and the details', async () => {
  const ui = await source();
  const darkhand = await readFile(path.join(root, 'src/app/Darkhand.jsx'), 'utf8');
  assert.match(ui, /\{mobileLayout \? sessionOverview : \(\s*<DarkhandDetails/, 'phones keep the stats below the list');
  assert.match(ui, /\{detail\s*\? <DetailDrawer key=\{detail\.hash\} torrent=\{detail\} selectedTab=\{detailTab\} onTabChange=\{setDetailTab\} inline networkTabs session=\{sessionOverview\}/);
  assert.match(ui, /: <SessionPane>\{sessionOverview\}<\/SessionPane>\}/, 'shown on its own with no torrent open');
  assert.match(ui, /\.\.\.\(session \? \['session'\] : \[\]\)/, 'Session tab beside Overview, Files, Peers and Trackers');
  assert.equal((ui.match(/<DarkhandOverview /g) || []).length, 1, 'rendered from one place');
  assert.match(darkhand, /\[\['details', 'Details', \['right', 'bottom'\]\]\]/, 'no Stats placement switch');
  assert.match(darkhand, /'Show session stats' : 'Hide session stats'/);
});

test('the footer carries connections and the session speeds', async () => {
  const ui = await source();
  assert.match(ui, /\{stats\.num_connections\} of \{Number\(stats\.max_num_connections\) < 0 \? 'unlimited' : stats\.max_num_connections \?\? '—'\} connections/);
  assert.match(ui, /<span className="status-rate down" title=\{[^\n]*?\}><ArrowDown size=\{14\} \/>\{rate\(stats\.download_rate\)\}<\/span>/);
  assert.match(ui, /<span className="status-rate up" title=\{[^\n]*?\}><ArrowUp size=\{14\} \/>\{rate\(stats\.upload_rate\)\}<\/span>/);
});

test('desktop Files tab is a table; phones keep the list; loading and errors show', async () => {
  const ui = await source();
  assert.match(ui, /\{inline \? \(\s*files\.length > 0 && <FilesTable/);
  assert.match(ui, /<table className="files-table" aria-label="Files in this torrent">/);
  for (const heading of ['Name', 'Size', 'Progress', 'Priority']) assert.match(ui, new RegExp(`<th scope="col">${heading}</th>`));
  assert.match(ui, /\{row\.priority === null && <option value="" disabled>Mixed<\/option>\}/);
  assert.match(ui, /onDoubleClick=\{\(\) => setEditingPath\(row\.path\)\}/, 'double-click to rename');
  assert.match(ui, /\{fileState\.status === 'loading' && <p className="files-status" role="status">Loading files…<\/p>\}/);
  assert.match(ui, /<button className="secondary-button small" onClick=\{loadFiles\}>Try again<\/button>/);
});

test('the desktop dashboard fits the window: the table gives up space first, the pane never overflows', async () => {
  const ui = await source();
  const css = await readFile(path.join(root, 'src/mobile-first.css'), 'utf8');
  assert.match(ui, /\$\{mobileLayout \? 'dh-stats-below' : 'dh-desktop'\}/);
  assert.match(css, /\.app-shell\.dh-desktop \{ height:100dvh!important; min-height:0!important; overflow:hidden!important; \}/);
  assert.match(css, /\.dh-desktop \.dh-panels \{ display:flex; flex-direction:column; flex:1 1 auto; min-height:0; gap:16px; \}/);
  assert.match(css, /flex:1 1 0!important; height:auto!important; min-height:160px!important;/, 'the table fills what the pane leaves, never under 160px');
  assert.match(css, /\.dh-desktop \.dh-panels>\.dh-details-card \{[^}]*flex:0 1 auto; display:flex; flex-direction:column; height:var\(--dh-details-height,42vh\)!important; min-height:120px;/, 'docked at a steady height');
  assert.match(css, /\.dh-desktop \.dh-panels>\.dh-details-card\.dh-collapsed \{ height:auto!important; min-height:0; \}/);
  assert.match(css, /@container \(max-width:640px\) \{[^@]*\.files-bar \{ display:none; \}/, 'narrow pane drops the bar, keeps the name');
});

test('the desktop details pane is one slim row: tabs, close and an arrow; no name or Pause', async () => {
  const ui = await source();
  const darkhand = await readFile(path.join(root, 'src/app/Darkhand.jsx'), 'utf8');
  assert.match(ui, /\{!inline && <div className="drawer-head">\s*<h2>\{torrent\.name\}<\/h2>/, 'the name header is phone-only');
  assert.match(ui, /\{!inline && <div className="drawer-footer">/, 'Pause is phone-only');
  assert.match(ui, /<button className="icon-button dh-pane-close" onClick=\{onClose\} aria-label="Close details"/);
  assert.match(darkhand, /const ToggleIcon = vertical \? \(layout\.collapsed \? ChevronUp : ChevronDown\) : \(layout\.collapsed \? ChevronLeft : ChevronRight\);/);
  assert.match(darkhand, /aria-label=\{toggleLabel\}\s*title=\{toggleLabel\}/);
  assert.match(darkhand, /><ToggleIcon size=\{16\} \/><\/button>/, 'just an arrow');
  assert.match(ui, /'--dh-details-height': darkhandLayout\.height \? `\$\{darkhandLayout\.height\}px` : '42vh'/);
});

test('desktop rows open the torrent menu on right-click, for the selection when the row is in it', async () => {
  const ui = await source();
  assert.match(ui, /onContextMenu=\{\(event\) => \{[\s\S]{0,260}event\.preventDefault\(\);[\s\S]{0,200}const keyboard = !Number\.isFinite\(event\.clientX\) \|\| \(event\.clientX === 0 && event\.clientY === 0\);\s*onMenu\(torrent, event, keyboard \? \{ x: rect\.left \+ 48, y: rect\.bottom \} : \{ x: event\.clientX, y: event\.clientY \}\);/);
  assert.match(ui, /if \(\(event\.key === 'F10' && event\.shiftKey\) \|\| event\.key === 'ContextMenu'\) \{\s*event\.preventDefault\(\);[\s\S]{0,120}onMenu\(torrent, event, \{ x: rect\.left \+ 48, y: rect\.bottom \}\);/, 'Shift+F10 and the menu key');
  assert.match(ui, /setMenuTargets\(selected\.has\(torrent\.hash\) && selected\.size > 1 \? \[\.\.\.selected\] : \[torrent\.hash\]\);/, 'right-click on a selected row acts on the selection');
  assert.match(ui, /setMenuTargets\(\[torrent\.hash\]\);\s*setMenuTorrent\(menuTorrent\?\.hash === torrent\.hash \? null : torrent\);/, 'the row ⋯ button acts on its row only');
  assert.match(ui, /const place = \(below, above\) => \(below \+ height <= window\.innerHeight - 12 \? below : above >= 12 \? above : Math\.max\(12, window\.innerHeight - 12 - height\)\);\s*const top = point \? place\(point\.y, point\.y - height\) : place\(anchor\.bottom \+ 8, anchor\.top - 8 - height\);/, 'below, else above, else as low as fits');
  assert.match(ui, /className=\{`context-menu\$\{mobileLayout \? '' : ' context-menu-compact'\}`\}/, 'compact rows on desktop');
  assert.match(ui, /\{many \? `\$\{targets\.length\} selected torrents` : menuTorrent\.name\}/);
  assert.match(ui, /<button onClick=\{\(\) => act\('recheck', targets\)\}>\s*<RotateCcw size=\{15\} \/> Force recheck/);
  assert.match(ui, /if \(event\.target instanceof Element && event\.target\.closest\('input:not\(\[type=checkbox\]\):not\(\[type=radio\]\), textarea, \[contenteditable="true"\], a\[href\]'\)\) return;\s*event\.preventDefault\(\);/, 'text fields and links keep the browser menu');
  assert.doesNotMatch(ui.slice(ui.indexOf('onContextMenuCapture'), ui.indexOf('onDragOver')), /stopPropagation/, 'rows still receive the event');
});

test('the desktop table header is one row: column chooser above the ⋯ column, checkboxes aligned', async () => {
  const ui = await source();
  const [css, sizing, fit] = await Promise.all(['src/mobile-first.css', 'src/themes/sizing.css', 'src/fit-columns.css'].map((file) => readFile(path.join(root, file), 'utf8')));
  const tools = ui.slice(ui.indexOf('<div className="table-tools">'), ui.indexOf('<table', ui.indexOf('<div className="table-tools">')));
  assert.doesNotMatch(tools, /column-menu-trigger/, 'no strip of its own');
  assert.match(ui, /<th className="column-menu-cell">\s*<button\s+className="column-menu-trigger"/);
  assert.match(css, /\.table-shell > \.table-tools \{ height:0!important;/);
  assert.match(sizing, /\.table-shell \.check-cell \{ width:34px!important; min-width:34px!important; max-width:34px!important; padding-left:0!important; padding-right:0!important; text-align:center!important; \}/);
  assert.match(sizing, /\.table-shell \.check-cell input\[type="checkbox"\] \{ margin:0!important;/);
  assert.match(fit, /thead \.check-cell \{\s*width:34px!important;/);
  assert.match(ui, /const TABLE_FIXED_CHROME_WIDTH = 86;\s*const COMPACT_TABLE_FIXED_CHROME_WIDTH = 70;/, 'the column fitter reserves the wider checkbox column');
});

test('file priority changes start from Deluge’s current values and show what it kept', async () => {
  const ui = await source();
  const save = ui.slice(ui.indexOf('const saveFilePriorities'), ui.indexOf('const setFilePriority ='));
  assert.match(ui, /rpc\('core\.get_torrent_status', \[torrent\.hash, \['file_priorities'\]\]\)/);
  assert.ok(save.indexOf('readFilePriorities()') < save.indexOf("rpc('core.set_torrent_options'"), 'read before writing');
  assert.match(save, /const confirmed = await readFilePriorities\(\)/, 'read back after writing');
  assert.match(save, /Deluge did not apply the change to/);
  assert.doesNotMatch(ui, /core\.set_torrent_file_priorities/, 'no deprecated full-list writes from a cached list');
});

test('the details tab stays open when switching torrents and resets when the pane closes', async () => {
  const ui = await source();
  assert.match(ui, /function DetailDrawer\(\{ torrent, selectedTab = 'overview', onTabChange,/);
  assert.match(ui, /const tab = tabs\.includes\(selectedTab\) \? selectedTab : 'overview';/);
  assert.match(ui, /useEffect\(\(\) => \{ if \(!detailOpen\) setDetailTab\('overview'\); \}, \[detailOpen\]\);/);
  assert.equal((ui.match(/selectedTab=\{detailTab\}/g) || []).length, 2, 'desktop pane and phone drawer');
  const reset = ui.slice(ui.indexOf("setFileAction({ index: null, error: '' });\n    setSelectedFiles(new Set());"), ui.indexOf('loadFiles();\n    return () => gate.current.cancel();'));
  assert.doesNotMatch(reset, /setTab\('overview'\)/);
});

test('changing filters or the search keeps the selected torrents that are still listed', async () => {
  const ui = await source();
  const filterEffect = ui.slice(ui.indexOf("localStorage.setItem('deck-filter', filter);"), ui.indexOf('}, [filter, trackerFilter]);'));
  assert.doesNotMatch(filterEffect, /setSelected\(new Set\(\)\)/);
  assert.match(ui, /for \(const torrent of filtered\) if \(current\.has\(torrent\.hash\)\) visible\.add\(torrent\.hash\);/);
  assert.match(ui, /const matches = torrentMatcher\(search\);/);
});

test('infinite ratios read ∞ and the library sorts with the shared model', async () => {
  const ui = await source();
  assert.match(ui, /const ratio = formatShareRatio\(torrent\.ratio\);/);
  assert.match(ui, /title=\{ratio === '∞' \? 'Infinite share ratio' : undefined\}/);
  assert.match(ui, /formatShareRatio\(t\.ratio\) !== '—' && <span>Ratio \{formatShareRatio\(t\.ratio\)\}<\/span>/);
  assert.match(ui, /const sortTorrents = useMemo\(createTorrentSorter, \[\]\);/);
  assert.match(ui, /const n = knownEta\(value\);/);
});

test('a failed session check offers a retry instead of the sign-in form', async () => {
  const ui = await source();
  assert.match(ui, /\.catch\(\(\) => \{ if \(active\) \{ setRestoreError\(true\); setLoading\(false\); \} \}\)/);
  assert.match(ui, /\}, \[restoreAttempt\]\);/);
  assert.match(ui, /window\.addEventListener\('online', retrySession\);/);
  assert.match(ui, /if \(restoreError\) return \(/);
  assert.match(ui, /Go to sign-in/);
  assert.match(ui, /window\.addEventListener\('online', wake\);/, 'polling wakes when the device is back online');
});
