#!/usr/bin/env bash
# Install the newest plugin/dist/DelugeDeck-*.egg into the test container, enable it, and restart so it is served.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

egg="$(ls -t "$DECK_ROOT"/plugin/dist/DelugeDeck-*.egg 2>/dev/null | head -1 || true)"
[ -n "$egg" ] || { echo "No plugin/dist/DelugeDeck-*.egg found; run: npm run build:plugin" >&2; exit 1; }
docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q true || { echo "Container $CONTAINER not running (docker compose up -d)" >&2; exit 1; }

# Deluge ignores eggs whose "pyX.Y" tag differs from the interpreter, so rename to the container's Python.
pyver="$(docker exec "$CONTAINER" python3 -c 'import sys;print("%d.%d"%sys.version_info[:2])')"
base="$(basename "$egg")"
target="$(echo "$base" | sed -E "s/-py[0-9]+\.[0-9]+\.egg$/-py${pyver}.egg/")"
echo "Installing $base as $target (container Python $pyver)"

docker exec "$CONTAINER" sh -c 'rm -f /config/plugins/DelugeDeck-*.egg'
docker cp "$egg" "$CONTAINER:/config/plugins/$target"
docker exec "$CONTAINER" chown abc:abc "/config/plugins/$target" 2>/dev/null || docker exec "$CONTAINER" chown 1000:1000 "/config/plugins/$target"

# Deluge caches plugin code: restart so the new egg is picked up.
docker restart "$CONTAINER" >/dev/null
login_and_connect

rpc core.enable_plugin '["DelugeDeck"]' >/dev/null
# enable for Deluge Web too (merge into enabled_plugins)
rpc web.set_config "[{\"enabled_plugins\": $(rpc web.get_config | python3 -c '
import sys,json
c=json.load(sys.stdin); p=c.get("enabled_plugins",[])
if "DelugeDeck" not in p: p.append("DelugeDeck")
print(json.dumps(p))')}]" >/dev/null
# Make the web server load it now (enabled_plugins is also read at startup).
sleep 2
res="$(rpc web.get_plugin_resources '["DelugeDeck"]' 2>/dev/null || true)"
echo "web.get_plugin_resources: $res"
echo "Daemon enabled plugins: $(rpc core.get_enabled_plugins)"
echo "Done. Hard-refresh the browser at $BASE"
