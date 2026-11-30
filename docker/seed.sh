#!/usr/bin/env bash
# Seed the test Deluge with a mix of legal public torrents (different trackers / states). Idempotent.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"; rm -f "$JAR"' EXIT

# label | .torrent URL | add_paused | per-torrent max download KiB/s (-1 = unlimited)
TORRENTS=(
  "Sintel (webtorrent trackers; completes)|https://webtorrent.io/torrents/sintel.torrent|false|-1"
  "Popeye for President (bt1/bt2.archive.org; completes)|https://archive.org/download/Popeye_forPresident/Popeye_forPresident_archive.torrent|false|-1"
  "Debian netinst (bttracker.debian.org; slow)|https://cdimage.debian.org/debian-cd/current/amd64/bt-cd/debian-13.8.0-amd64-netinst.iso.torrent|false|40"
  "Ubuntu server (torrent.ubuntu.com; paused)|https://releases.ubuntu.com/24.04/ubuntu-24.04.5-live-server-amd64.iso.torrent|true|-1"
  "Cosmos Laundromat (webtorrent trackers; paused)|https://webtorrent.io/torrents/cosmos-laundromat.torrent|true|-1"
  "Big Buck Bunny (archive.org; slow)|https://archive.org/download/BigBuckBunny_328/BigBuckBunny_328_archive.torrent|false|30"
  "Arch Linux ISO (no tracker; paused)|https://archlinux.org/releng/releases/2026.11.01/torrent/|true|-1"
)

login_and_connect
rpc core.set_config '[{"max_download_speed": 3000, "max_upload_speed": 200}]' >/dev/null
echo "Global limits: 3000 KiB/s down, 200 KiB/s up"

i=0
for entry in "${TORRENTS[@]}"; do
  IFS='|' read -r label url paused speed <<<"$entry"
  i=$((i+1)); f="$TMP/$i.torrent"
  if ! curl -sfL -m 60 -o "$f" "$url"; then echo "SKIP (download failed): $label"; continue; fi
  b64="$(base64 < "$f" | tr -d '\n')"
  opts="{\"add_paused\": $paused, \"max_download_speed\": $speed}"
  if out="$(rpc core.add_torrent_file "[\"$i.torrent\", \"$b64\", $opts]" 2>&1)"; then
    echo "ADDED: $label"
  elif grep -qi 'already' <<<"$out"; then
    echo "exists: $label"
  else
    echo "FAILED: $label -> $out"
  fi
done

sleep 3
echo; echo "name | size | state | tracker_host | progress"
rpc web.update_ui '[["name","total_size","state","tracker_host","progress"],{}]' | python3 -c '
import sys,json
for h,t in json.load(sys.stdin)["torrents"].items():
    print("%s | %.0f MB | %s | %s | %.0f%%" % (t["name"], t["total_size"]/1e6, t["state"], t["tracker_host"] or "(none)", t["progress"]))'
