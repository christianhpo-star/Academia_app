import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'))
import apply_android_hotfix as h


class NativeHotfixTests(unittest.TestCase):
    def test_patch_is_exact_and_deterministic(self):
        self.assertEqual(h.patched_bytes(b'one TWO three',[{'before':'TWO','after':'two'}]),b'one two three')
        for bad in (b'one two',b'TWO TWO'):
            with self.assertRaises(ValueError):
                h.patched_bytes(bad,[{'before':'TWO','after':'two'}])

    def test_generated_asset_gate_rejects_drift_and_extra_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);data=b'reviewed'
            (root/'app.js').write_bytes(data)
            (root/'cordova.js').write_bytes(b'generated')
            expected={'app.js':{'bytes':len(data),'sha256':h.sha(data)}}
            h.inspect_public(root,expected)
            (root/'extra.json').write_text('{}')
            with self.assertRaises(ValueError):h.inspect_public(root,expected)
            (root/'extra.json').unlink();(root/'app.js').write_bytes(b'changed')
            with self.assertRaises(ValueError):h.inspect_public(root,expected)

    def test_native_gate_rejects_unreviewed_identity_and_permissions(self):
        # The expected source is a generated app, never the installed package.
        with tempfile.TemporaryDirectory() as tmp:
            app=Path(tmp);main=app/'src/main';(main/'res/xml').mkdir(parents=True)
            (main/'java/br/com/forja/app').mkdir(parents=True)
            manifest=main/'AndroidManifest.xml'
            manifest.write_text('<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="android.permission.INTERNET"/><application android:allowBackup="false" android:fullBackupContent="false" android:usesCleartextTraffic="false" android:debuggable="false" android:dataExtractionRules="@xml/forja_data_extraction_rules"><provider android:name="androidx.core.content.FileProvider" android:authorities="${applicationId}.fileprovider" android:exported="false" android:grantUriPermissions="true"><meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths"/></provider></application></manifest>')
            (main/'res/xml/file_paths.xml').write_text('<paths><external-path name="my_images" path="."/><cache-path name="my_cache_images" path="."/></paths>')
            from verify_android_backup import DOMAINS, MODES
            rules='<data-extraction-rules>'+''.join('<'+mode+'>'+''.join('<exclude domain="'+d+'" path="."/>' for d in DOMAINS)+'</'+mode+'>' for mode in MODES)+'</data-extraction-rules>'
            (main/'res/xml/forja_data_extraction_rules.xml').write_text(rules)
            (app/'build.gradle').write_text('applicationId "br.com.forja.app"\nversionCode 1\nversionName "1.0"\n')
            activity=main/'java/br/com/forja/app/MainActivity.java'
            activity.write_text('package br.com.forja.app;\nimport com.getcapacitor.BridgeActivity;\npublic class MainActivity extends BridgeActivity {}')
            _,_,gradle,_,_=h.check_native(main,app)
            self.assertIn('versionCode 3',gradle);self.assertIn('versionName "1.0.2"',gradle)
            # Reproduce the prior lint fix without relaxing the compiled gate.
            import xml.etree.ElementTree as ET
            final=ET.fromstring(h.health_manifest(main)).find('application')
            self.assertIsNone(final.get(h.A+'debuggable'))
            for key in ('allowBackup','fullBackupContent','usesCleartextTraffic'):
                self.assertEqual(final.get(h.A+key),'false')
            manifest.write_text(manifest.read_text().replace('android:debuggable="false"','android:debuggable="true"'))
            with self.assertRaises(ValueError):h.health_manifest(main)
            manifest.write_text(manifest.read_text().replace('android:debuggable="true"','android:debuggable="false"'))
            before=manifest.read_text()
            manifest.write_text(before.replace('</application>','</application><uses-permission android:name="android.permission.CAMERA"/>'))
            with self.assertRaises(ValueError):h.check_native(main,app)
            manifest.write_text(before);activity.write_text('changed')
            with self.assertRaises(ValueError):h.check_native(main,app)


if __name__=='__main__':
    unittest.main()
