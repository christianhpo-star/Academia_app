"""Inspect the compiled FORJA backup policy without signing or installing an APK."""
import argparse
import hashlib
import json
import re
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path, PurePosixPath

APP_ID = 'br.com.forja.app'
DOMAINS = frozenset(('root', 'file', 'database', 'sharedpref', 'external',
                     'device_root', 'device_file', 'device_database', 'device_sharedpref'))
MODES = frozenset(('cloud-backup', 'device-transfer'))


def manifest_reference(tree):
    """Find the actual application-level compiled XML resource reference."""
    lines = tree.splitlines()
    apps = [i for i, line in enumerate(lines) if re.match(r'^\s*E: application(?:\s|$)', line)]
    if len(apps) != 1:
        raise ValueError('Expected one compiled application element')
    start = apps[0]
    indent = len(lines[start]) - len(lines[start].lstrip())
    attrs = []
    for line in lines[start + 1:]:
        if not line.strip():
            continue
        if len(line) - len(line.lstrip()) <= indent or re.match(r'^\s*E:', line):
            break
        attrs.append(line.strip())
    values = [line for line in attrs if line.startswith('A: android:dataExtractionRules(')]
    if len(values) != 1 or not (match := re.fullmatch(
            r'A: android:dataExtractionRules\([^)]*\)=@(0x[0-9a-fA-F]{8})', values[0])):
        raise ValueError('Expected one application dataExtractionRules reference')
    return match.group(1).lower()


def resource_path(table, reference):
    """Resolve the manifest ID to one unqualified, compiled XML file."""
    name = re.escape(APP_ID + ':xml/forja_data_extraction_rules')
    specs = re.findall(r'^\s*spec resource (0x[0-9a-fA-F]{8}) ' + name + r':', table, re.M)
    if [x.lower() for x in specs] != [reference]:
        raise ValueError('Manifest does not reference the reviewed backup resource')
    lines = table.splitlines()
    values = []
    config = None
    for i, line in enumerate(lines):
        cfg = re.match(r'^\s*config\s+([^:]+):?\s*$', line)
        if cfg:
            config = cfg.group(1).strip()
        row = re.match(r'^\s*resource (0x[0-9a-fA-F]{8})\s+(\S+):\s*(.*)$', line)
        if row and row.group(1).lower() == reference:
            if (row.group(2) != APP_ID + ':xml/forja_data_extraction_rules'
                    or not re.match(r't=0x03\b', row.group(3)) or i + 1 >= len(lines)):
                raise ValueError('Unexpected backup resource mapping')
            match = re.fullmatch(r'\s*\(string(?:8|16)\) "(res/[A-Za-z0-9_./-]+\.xml)"\s*', lines[i+1])
            if not match:
                raise ValueError('Cannot resolve the compiled XML file')
            values.append((config, match.group(1)))
    if len(values) != 1 or values[0][0] != '(default)':
        raise ValueError('Expected exactly one default backup XML resource')
    path = values[0][1]
    if '..' in PurePosixPath(path).parts or '//' in path:
        raise ValueError('Unsafe resource path')
    return path


def check_rules(xml):
    """Reject missing, narrower, duplicate or unexpected policy rules."""
    root = ET.fromstring(xml)
    if root.tag != 'data-extraction-rules' or root.attrib or len(root) != len(MODES):
        raise ValueError('Unexpected data-extraction-rules structure')
    if {node.tag for node in root} != MODES:
        raise ValueError('Both cloud and device transfer must be excluded')
    for section in root:
        if section.attrib or len(section) != len(DOMAINS):
            raise ValueError('Incomplete or unexpected exclusions: ' + section.tag)
        actual = set()
        for rule in section:
            if rule.tag != 'exclude' or len(rule) or set(rule.attrib) != {'domain', 'path'} or rule.get('path') != '.':
                raise ValueError('Only whole-domain exclusions are allowed')
            actual.add(rule.get('domain'))
        if actual != DOMAINS:
            raise ValueError('Missing or duplicate backup domain: ' + section.tag)
    return len(MODES) * len(DOMAINS)


def command(*args):
    return subprocess.check_output([str(x) for x in args], text=True, stderr=subprocess.PIPE, timeout=60)


def verify(apk, aapt, apkanalyzer):
    """Decode only the resource bound to the actual compiled manifest."""
    apk = Path(apk)
    digest = hashlib.sha256(apk.read_bytes()).hexdigest()
    ref = manifest_reference(command(aapt, 'dump', 'xmltree', apk, 'AndroidManifest.xml'))
    path = resource_path(command(aapt, 'dump', '--values', 'resources', apk), ref)
    with zipfile.ZipFile(apk) as archive:
        if archive.namelist().count(path) != 1:
            raise ValueError('Compiled backup XML missing or duplicated')
    count = check_rules(command(apkanalyzer, 'resources', 'xml', '--file', '/' + path, apk))
    if hashlib.sha256(apk.read_bytes()).hexdigest() != digest:
        raise ValueError('APK changed during verification')
    return {'status': 'compiled-backup-rules-verified', 'apkSha256': digest,
            'resourcePath': path, 'exclusions': count, 'nativeRuntimeValidated': False,
            'distributed': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('apk', 'aapt', 'apkanalyzer'):
        parser.add_argument('--' + arg, required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(verify(args.apk, args.aapt, args.apkanalyzer), indent=2))
