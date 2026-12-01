"""Manual tracker icons chosen in Deck, shared by every device using this Deluge.

Icons are small images that the browser has already shrunk and encoded as
data URLs. They are validated again here and kept in one JSON file in Deluge's
config directory, keyed by the tracker host Deluge reports for a torrent.
"""
import json
import os
import re
import tempfile

MAX_ICONS = 500
MAX_DATA_URL_LENGTH = 64 * 1024
_DATA_URL = re.compile(r'^data:image/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$')
_HOST = re.compile(r'^[a-z0-9][a-z0-9.\-:\[\]]{0,252}$')


def normalize_host(host):
    value = str(host or '').strip().lower()
    if not _HOST.match(value):
        raise ValueError('Invalid tracker host')
    return value


def validate_icon(data_url):
    if not isinstance(data_url, str) or len(data_url) > MAX_DATA_URL_LENGTH or not _DATA_URL.match(data_url):
        raise ValueError('A tracker icon must be a PNG, JPEG, WebP or GIF image under 64 KB')
    return data_url


class TrackerIcons:
    def __init__(self, path):
        self.path = path
        self.icons = {}

    def load(self):
        with open(self.path, encoding='utf-8') as handle:
            stored = json.load(handle)
        icons = {}
        if isinstance(stored, dict):
            for host, data_url in stored.items():
                try:
                    icons[normalize_host(host)] = validate_icon(data_url)
                except ValueError:
                    continue
                if len(icons) >= MAX_ICONS:
                    break
        self.icons = icons

    def save(self):
        directory = os.path.dirname(self.path) or '.'
        handle, temporary = tempfile.mkstemp(prefix='.deluge_deck_tracker_icons.', dir=directory)
        try:
            with os.fdopen(handle, 'w', encoding='utf-8') as output:
                json.dump(self.icons, output, separators=(',', ':'), sort_keys=True)
            os.replace(temporary, self.path)
        except BaseException:
            try:
                os.unlink(temporary)
            except OSError:
                pass
            raise

    def all(self):
        return dict(self.icons)

    def set(self, host, data_url):
        key = normalize_host(host)
        icon = validate_icon(data_url)
        if key not in self.icons and len(self.icons) >= MAX_ICONS:
            raise ValueError('Too many tracker icons; remove some first')
        self.icons[key] = icon
        self.save()
        return True

    def remove(self, host):
        key = normalize_host(host)
        if key not in self.icons:
            return False
        del self.icons[key]
        self.save()
        return True
