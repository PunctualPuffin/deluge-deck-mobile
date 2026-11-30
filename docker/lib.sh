# Shared helpers (sourced by install-egg.sh / seed.sh)
DECK_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTAINER="${CONTAINER:-deluge-deck-test}"
BASE="${DELUGE_URL:-http://localhost:8112}"
PASSWORD="${DELUGE_PASSWORD:-deluge}"
JAR="$(mktemp)"; trap 'rm -f "$JAR"' EXIT
RPC_ID=0

# rpc <method> <params-json-array>  -> prints the "result" as JSON; exits on error
rpc() {
  RPC_ID=$((RPC_ID+1))
  curl -sf -b "$JAR" -c "$JAR" -H 'Content-Type: application/json' \
    -d "{\"method\":\"$1\",\"params\":${2:-[]},\"id\":$RPC_ID}" "$BASE/json" |
  python3 -c 'import sys,json
d=json.load(sys.stdin)
if d.get("error"): sys.stderr.write("RPC error: %s\n" % d["error"]); sys.exit(1)
print(json.dumps(d["result"]))'
}

wait_for_web() {
  for _ in $(seq 1 60); do
    curl -sf -o /dev/null "$BASE/" && return 0; sleep 1
  done
  echo "Deluge Web did not come up at $BASE" >&2; return 1
}

login_and_connect() {
  wait_for_web
  [ "$(rpc auth.login "[\"$PASSWORD\"]")" = "true" ] || { echo "login failed" >&2; exit 1; }
  for _ in $(seq 1 30); do
    local hosts hid
    hosts="$(rpc web.get_hosts)"
    hid="$(python3 -c 'import sys,json;h=json.loads(sys.argv[1]);print(h[0][0] if h else "")' "$hosts")"
    [ -n "$hid" ] || { sleep 1; continue; }
    if [ "$(rpc web.connected)" != "true" ]; then rpc web.connect "[\"$hid\"]" >/dev/null || { sleep 1; continue; }; fi
    # daemon may still be starting; probe it
    rpc core.get_config_value '["max_download_speed"]' >/dev/null 2>&1 && return 0
    sleep 1
  done
  echo "could not connect to daemon" >&2; exit 1
}
