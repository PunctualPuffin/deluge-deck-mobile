"""Exercise validation, persistence and untrusted files for manual tracker icons."""
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('tracker_icons', Path(__file__).resolve().parents[1] / 'plugin/deluge_deck/tracker_icons.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='


class TrackerIconTests(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, 'icons.json')

    def tearDown(self):
        self.dir.cleanup()

    def test_set_persists_and_reloads(self):
        icons = module.TrackerIcons(self.path)
        self.assertTrue(icons.set(' Tracker.Example.ORG ', PNG))
        reloaded = module.TrackerIcons(self.path)
        reloaded.load()
        self.assertEqual(reloaded.all(), {'tracker.example.org': PNG})
        self.assertEqual([n for n in os.listdir(self.dir.name) if n.startswith('.')], [], 'no temp files left')

    def test_remove(self):
        icons = module.TrackerIcons(self.path)
        icons.set('example.org', PNG)
        self.assertTrue(icons.remove('EXAMPLE.org'))
        self.assertFalse(icons.remove('example.org'))
        self.assertEqual(icons.all(), {})

    def test_rejects_bad_input(self):
        icons = module.TrackerIcons(self.path)
        for host in ('', '../etc', 'a b', '<script>'):
            with self.assertRaises(ValueError):
                icons.set(host, PNG)
        for data in ('data:text/html;base64,PHNjcmlwdD4=', 'data:image/svg+xml;base64,PHN2Zz4=', 'https://example.org/x.png',
                     'data:image/png;base64,' + 'A' * (module.MAX_DATA_URL_LENGTH + 1), 42):
            with self.assertRaises(ValueError):
                icons.set('example.org', data)
        self.assertFalse(os.path.exists(self.path))

    def test_untrusted_file_keeps_only_valid_entries(self):
        with open(self.path, 'w') as handle:
            json.dump({'good.org': PNG, 'bad host': PNG, 'evil.org': 'javascript:alert(1)'}, handle)
        icons = module.TrackerIcons(self.path)
        icons.load()
        self.assertEqual(icons.all(), {'good.org': PNG})
        with open(self.path, 'w') as handle:
            handle.write('[1, 2]')
        icons.load()
        self.assertEqual(icons.all(), {})

    def test_limit(self):
        icons = module.TrackerIcons(self.path)
        icons.icons = {f'h{i}.org': PNG for i in range(module.MAX_ICONS)}
        with self.assertRaises(ValueError):
            icons.set('one-too-many.org', PNG)
        self.assertTrue(icons.set('h1.org', PNG), 'replacing an existing icon is allowed at the limit')


if __name__ == '__main__':
    unittest.main()
