# Local Deluge test environment

Deluge 2.2.0 (linuxserver image, pinned) in Docker for developing the DelugeDeck plugin.

- URL: http://localhost:8112 — password: `deluge` (default; override scripts with `DELUGE_PASSWORD=...`)
- Start: `docker compose -f docker/compose.yml up -d` (stop: `docker compose -f docker/compose.yml down`)
- State (config, downloads): `docker/state/`

## Rebuild + reinstall the egg
```
npm run build:plugin
docker/install-egg.sh     # newest plugin/dist/DelugeDeck-*.egg; renames the pyX.Y tag to the container's Python,
                          # enables it for daemon + web, restarts the container. Re-runnable.
```
Then hard-refresh the browser.

## Seed torrents
`docker/seed.sh` — sets global limits and adds 7 public torrents (different trackers, mixed states). Idempotent.

## Reset
```
docker compose -f docker/compose.yml down && rm -rf docker/state && mkdir -p docker/state/config docker/state/downloads
docker compose -f docker/compose.yml up -d && docker/install-egg.sh && docker/seed.sh
```
