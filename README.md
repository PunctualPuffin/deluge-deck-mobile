# Deluge Deck (Darkhand fork)

A phone-first WebUI for Deluge 2.1 and 2.2, installed as a Deluge plugin egg. This fork of [micro23/deluge-deck](https://github.com/micro23/deluge-deck) (imported at 1.0.105) keeps only the Darkhand theme and reworks it for phones:

- **Installable web app:** add Deluge Web to the home screen on iPhone or Android and it opens full screen, with a dark status bar, its own icon, and no light page showing when you scroll past the ends.
- **Compact list:** each torrent is one line for the name, a thin progress bar, and one line for state, rates and ETA.
- **Filter by tracker:** chips on phones and a Trackers section in the desktop sidebar, with counts.
- **Newest first:** the library always opens sorted by date added, newest first. "Date added" is also a sort option.
- **Explicit download folder:** the add-torrent dialog starts with Deluge's default download location filled in.

Everything else from upstream is kept: live transfer status, safe add and remove flows, file priorities, peers, trackers, queue controls, multiple hosts, and in-app Deluge preferences.

## Install the plugin

1. Build the egg (see below), or take `plugin/dist/DelugeDeck-<version>-py3.X.egg`.
2. **Match the Python tag to your Deluge.** Deluge only loads eggs whose `pyX.Y` tag matches the Python it runs on. The egg is pure Python, so renaming it is safe. For example, Deluge on Python 3.12 needs `DelugeDeck-1.1.0-py3.12.egg`.
3. In Deluge, open **Preferences → Plugins → Install Plugin**, pick the egg, and enable **DelugeDeck**. Restart Deluge if you are replacing an older version, because Deluge caches plugin code.
4. Open your usual Deluge Web address. Deck uses Deluge Web's existing host, port, password and TLS settings.

### Add to your home screen

- **iPhone/iPad:** open Deluge Web in Safari, then choose Share → Add to Home Screen.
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

`docker/` runs Deluge 2.2 with a few small, legal torrents on different trackers. See [docker/README.md](docker/README.md).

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

The phone layout lives in `src/mobile-first.css`, which loads last. Plugin-mode page setup (viewport, home-screen meta tags, manifest) is in `plugin/deluge_deck/data/deluge-deck-plugin.js`. The manifest and icons are in `public/pwa/`.

The standalone companion server (`npm start`) from upstream still works. It binds to `127.0.0.1` by default; do not expose it without an authenticated TLS reverse proxy.

## License

GPL-3.0-or-later, as upstream. Bundled fonts: Inter and JetBrains Mono (SIL OFL, licenses in `src/assets/fonts/darkhand/`).
