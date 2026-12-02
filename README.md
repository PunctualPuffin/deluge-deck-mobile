# Deluge Deck Mobile

A phone-first web UI for Deluge 2.1 and 2.2, installed as a Deluge plugin. Add it to your home screen on iPhone or Android and it opens like an app.

This is an unofficial fork of [micro23/deluge-deck](https://github.com/micro23/deluge-deck), imported at 1.0.105. It is not affiliated with the Deluge project or with upstream Deluge Deck.

## Screenshots

Taken from the built-in demo, which uses made-up and openly licensed torrents.

### Phone

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-library.png" alt="Torrent list on a phone: filter chips for state and tracker, compact rows with progress and the date added, live stats and a speed chart" width="300"></td>
    <td align="center"><img src="docs/screenshots/phone-select.png" alt="Two torrents selected after a long-press, with the selection bar at the bottom: exit, count, Resume, Pause, Recheck and Remove" width="300"></td>
  </tr>
  <tr>
    <td align="center">Library</td>
    <td align="center">Long-press to select several</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-add.png" alt="Adding a torrent by URL on a phone, with the download folder filled in" width="300"></td>
    <td align="center"><img src="docs/screenshots/phone-details.png" alt="Torrent details on a phone: status, peers, tracker, download path and options" width="300"></td>
  </tr>
  <tr>
    <td align="center">Add a torrent</td>
    <td align="center">Details</td>
  </tr>
</table>

### Desktop

![Desktop library: sidebar with states and trackers, the torrent table, and the details pane showing session stats and the speed chart](docs/screenshots/desktop-library.png)

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/desktop-details.png" alt="A torrent's files on desktop: a table with folders, size, progress and priority" width="420"></td>
    <td align="center"><img src="docs/screenshots/desktop-menu.png" alt="Right-clicking a torrent on desktop: pause, force recheck, move storage, rename, queue position and remove" width="420"></td>
  </tr>
  <tr>
    <td align="center">A torrent's files</td>
    <td align="center">Right-click a torrent</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/desktop-add.png" alt="Adding a torrent by URL on desktop" width="420"></td>
    <td></td>
  </tr>
  <tr>
    <td align="center">Add a torrent</td>
    <td></td>
  </tr>
</table>

## What's different from upstream

- **Home-screen app:** opens full screen with a dark status bar and its own icon, and no light page shows when you scroll past the ends.
- **Compact list:** each torrent is one line for the name, a thin progress bar, and one line for state, rates and ETA.
- **Filter by tracker:** chips on phones and a Trackers section in the desktop sidebar, with counts.
- **Desktop details pane:** the torrent list and a details pane share the window, so opening a torrent never pushes anything off screen. Files are a table with folders, size, progress and priority, and the session stats and speed chart have their own Session tab.
- **Right-click on desktop:** a torrent's actions (pause, recheck, move storage, remove and more) at the pointer, for all selected torrents when you right-click one of them.
- **Select several on phones:** long-press a torrent (or tap Select) to tick more, then resume, pause, recheck or remove them together.
- **Tracker icons:** looked up automatically, or set your own in Preferences → Tracker icons. Your icons are stored in Deluge, so every device shows them.
- **Newest first:** the library always opens sorted by date added, newest first, and each phone row shows when it was added. "Date added" is also a sort option.
- **Download folder filled in:** the add-torrent dialog starts with Deluge's default download location, and adding by URL comes first.
- **Stay signed in:** "Keep me signed in on this device" remembers the Web password in that browser and signs back in when Deluge's session expires. The password is stored in plain text in the browser's storage, so turn it off on shared devices.
- **One theme:** only Darkhand is kept.

Everything else from upstream stays: live transfer status, safe add and remove flows, file priorities, peers, trackers, queue controls, multiple hosts, and in-app Deluge preferences.

## Install

1. Download the `.egg` from the [latest release](https://github.com/PunctualPuffin/deluge-deck-mobile/releases/latest).
2. **Match the Python tag to your Deluge.** Release eggs are built as `py3.14`, but Deluge only loads eggs whose `pyX.Y` tag matches the Python it runs on. The egg is pure Python, so renaming it is safe. For example, Deluge on Python 3.12 needs `DelugeDeck-1.1.18-py3.12.egg`. `deluged --version` shows which Python your Deluge uses.
3. In Deluge, open **Preferences → Plugins → Install Plugin**, pick the egg, and enable **DelugeDeck**. Restart Deluge when replacing an older version, because Deluge caches plugin code.
4. Open your usual Deluge Web address. Deck uses Deluge Web's existing host, port, password and TLS settings.

The plugin keeps upstream's name, `DelugeDeck`, so it replaces upstream Deluge Deck if you have that installed. Install one or the other.

### Add to your home screen

- **iPhone/iPad:** open Deluge Web in Safari, then choose Share → Add to Home Screen. If you added it before version 1.1.2, remove the icon and add it again.
- **Android:** in Chrome, open the ⋮ menu → Install app / Add to Home screen. Chrome only installs web apps served over **HTTPS**. Over plain HTTP you get a shortcut that opens in a browser tab.

## Build from source

Requires Node.js 22 (see `.nvmrc`) and Python 3 with the pinned build tools.

```sh
npm ci
python3 -m venv .venv
.venv/bin/pip install -r plugin/build-requirements.txt
PYTHON="$PWD/.venv/bin/python" npm run build:plugin
```

The egg and its SHA-256 file are written to `plugin/dist/`. Build outputs are not committed.

## Local test Deluge (Docker)

`docker/` runs Deluge 2.2 with a few small, legal torrents (Linux installers and open films) on different trackers. See [docker/README.md](docker/README.md).

```sh
docker compose -f docker/compose.yml up -d
PYTHON="$PWD/.venv/bin/python" npm run docker:install   # build the egg and install it into the container
docker/seed.sh                                         # add the test torrents
```

Deluge Web is then on port 8112 of this machine (password `deluge`), including from other devices on your network.

## Development

```sh
npm run dev:demo   # Vite UI + in-memory demo Deluge (fictional torrents), http://127.0.0.1:5173
npm test           # server and UI contract tests
npm run check      # production build and syntax checks
```

To see where an open Deck page spends CPU, run `DELUGE_URL=http://your-deluge:8112 DELUGE_PASSWORD=… npm run profile`. It signs in with headless Google Chrome, then reports CPU per browser process, `/json` traffic by method, and JavaScript time by file and function.

To refresh the README screenshots, build the app and start the demo server (`npm run build`, then `npm run demo`), then run `npm run screenshots` in another terminal. It uses your installed Google Chrome.

The phone layout lives in `src/mobile-first.css`, which loads last. Plugin-mode page setup (viewport, home-screen meta tags, manifest) is in `plugin/deluge_deck/data/deluge-deck-plugin.js`. The manifest and icons are in `public/pwa/`.

The standalone companion server (`npm start`) from upstream still works. It binds to `127.0.0.1` by default; do not expose it without an authenticated TLS reverse proxy.

## Releases

Publishing a GitHub release for a tag `vX.Y.Z` that matches the version in `package.json` makes CI run the tests, build the egg, check that it loads on Python 3.11–3.14, and attach the egg and its checksum to the release. Release notes come from [CHANGELOG.md](CHANGELOG.md). See [docs/RELEASE.md](docs/RELEASE.md).

## License

GPL-3.0-or-later, as upstream. Bundled fonts: Inter and JetBrains Mono (SIL OFL, licenses in `src/assets/fonts/darkhand/`).
