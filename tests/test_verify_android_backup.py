import hashlib
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch
import xml.etree.ElementTree as ET

from verify_android_backup import APP_ID, DOMAINS, MODES, manifest_reference, resource_path, check_rules, verify

REF = '0x7f120001'
PATH = 'res/xml/forja_data_extraction_rules.xml'
MANIFEST = ('E: manifest (line=1)\n  E: application (line=3)\n'
            '    A: android:dataExtractionRules(0x01010603)=@' + REF + '\n'
            '    E: activity (line=7)\n      A: android:name="MainActivity"\n')
TABLE = (f'  spec resource {REF} {APP_ID}:xml/forja_data_extraction_rules: flags=0x00000000\n'
         f'  config (default):\n    resource {REF} {APP_ID}:xml/forja_data_extraction_rules: t=0x03 d=0x00000012 (s=0x0008 r=0x00)\n'
         f'      (string8) "{PATH}"\n')


def rules():
    root = ET.Element('data-extraction-rules')
    for mode in sorted(MODES):
        section = ET.SubElement(root, mode)
        for domain in sorted(DOMAINS):
            ET.SubElement(section, 'exclude', domain=domain, path='.')
    return root


class CompiledBackupTests(unittest.TestCase):
    def test_manifest_reference_is_on_application(self):
        self.assertEqual(manifest_reference(MANIFEST), REF)
        child_only = ('E: manifest\n  E: application\n    E: activity\n'
                      '      A: android:dataExtractionRules(0x01010603)=@' + REF + '\n')
        for bad in (child_only, MANIFEST.replace('=@' + REF, '=null'), MANIFEST + '  E: application\n'):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                manifest_reference(bad)

    def test_resolves_exact_resource_and_only_default_variant(self):
        self.assertEqual(resource_path(TABLE, REF), PATH)
        self.assertEqual(resource_path(TABLE.replace('string8', 'string16'), REF), PATH)
        for bad in (TABLE.replace(REF, '0x7f120002'), TABLE.replace('(default)', 'v31'),
                    TABLE + TABLE.split('config (default):')[1],
                    TABLE + TABLE.split('config (default):')[1].replace('t=0x03', 't=0x01'),
                    TABLE.replace(PATH, 'res/../outside.xml'), TABLE.replace('string8', 'reference')):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                resource_path(bad, REF)

    def test_requires_every_domain_in_both_modes(self):
        self.assertEqual(check_rules(ET.tostring(rules())), 18)
        for change in ('missing-mode', 'missing-domain', 'duplicate', 'partial', 'include', 'cross-platform'):
            root = rules()
            first = root[0]
            if change == 'missing-mode': root.remove(first)
            elif change == 'missing-domain': first.remove(first[0])
            elif change == 'duplicate': first[0].set('domain', first[1].get('domain'))
            elif change == 'partial': first[0].set('path', 'one-file')
            elif change == 'include': first[0].tag = 'include'
            else: ET.SubElement(root, 'cross-platform-transfer', platform='ios')
            with self.subTest(change=change), self.assertRaises(ValueError):
                check_rules(ET.tostring(root))

    def test_verifies_bound_resource_in_synthetic_archive(self):
        with tempfile.TemporaryDirectory() as directory:
            apk = Path(directory) / 'synthetic.apk'
            with zipfile.ZipFile(apk, 'w') as z: z.writestr(PATH, b'synthetic-compiled-xml')
            decoded = ET.tostring(rules(), encoding='unicode')
            with patch('verify_android_backup.command', side_effect=[MANIFEST, TABLE, decoded]) as run:
                result = verify(apk, 'aapt', 'apkanalyzer')
                self.assertEqual(result['apkSha256'], hashlib.sha256(apk.read_bytes()).hexdigest())
                self.assertEqual(result['exclusions'], 18)
                self.assertFalse(result['nativeRuntimeValidated'])
                run.assert_called_with('apkanalyzer', 'resources', 'xml', '--file', '/' + PATH, apk)
            with zipfile.ZipFile(apk, 'w') as z: z.writestr('res/xml/unrelated.xml', b'fixture')
            with patch('verify_android_backup.command', side_effect=[MANIFEST, TABLE]) as run:
                with self.assertRaises(ValueError): verify(apk, 'aapt', 'apkanalyzer')
                self.assertEqual(run.call_count, 2)


if __name__ == '__main__':
    unittest.main()
