"""Apply the approved FORJA mark to the generated Capacitor 8.6.3 project.

Only native resources/launcher references are changed. No web, signing, storage,
permissions, dependencies or build steps are touched. The SVG source is pinned.
"""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

NS = 'http://schemas.android.com/apk/res/android'
A = '{' + NS + '}'
SVG = '{http://www.w3.org/2000/svg}'
MARK_BLOB = '713381460b53d10a3b1a767925d05d3329bf0e86'
ET.register_namespace('android', NS)
RED, IVORY, GRAPHITE = '#A61E22', '#F3EDE3', '#171717'


def read_mark(mark):
    raw = Path(mark).read_bytes()
    if hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest() != MARK_BLOB:
        raise ValueError('Source mark differs from the approved FORJA SVG')
    root = ET.fromstring(raw)
    return [node.attrib['d'] for node in root.findall('.//' + SVG + 'path')]


def vector(paths, *, size=108, scale=.65, background=None):
    root = ET.Element('vector', {A+'width': f'{size}dp', A+'height': f'{size}dp',
                                A+'viewportWidth': '108', A+'viewportHeight': '108'})
    if background:
        ET.SubElement(root, 'path', {A+'fillColor': RED, A+'pathData': background})
    # Center the actual bounding box, not the original tile. At scale .65 the
    # two paths fit inside the adaptive icon 66dp circular safe region.
    group = ET.SubElement(root, 'group', {A+'scaleX': str(scale), A+'scaleY': str(scale),
                          A+'translateX': f'{54-62.1*scale:.3f}', A+'translateY': f'{54-61.3*scale:.3f}'})
    for path in paths:
        ET.SubElement(group, 'path', {A+'fillColor': IVORY, A+'pathData': path})
    return root


def adaptive(monochrome=False):
    root = ET.Element('adaptive-icon')
    ET.SubElement(root, 'background', {A+'drawable': '@color/forja_launcher_background'})
    ET.SubElement(root, 'foreground', {A+'drawable': '@drawable/forja_foreground'})
    if monochrome:
        ET.SubElement(root, 'monochrome', {A+'drawable': '@drawable/forja_foreground'})
    return root


def item(style, name, value):
    old = style.findall(f"item[@name='{name}']")
    if len(old) > 1:
        raise ValueError('Duplicate theme item: ' + name)
    node = old[0] if old else ET.SubElement(style, 'item', {'name': name})
    node.text = value


def apply(work, mark):
    paths = read_mark(mark)
    main = Path(work).resolve() / 'android/app/src/main'
    manifest = ET.parse(main / 'AndroidManifest.xml').getroot()
    app = manifest.find('application')
    if app is None or app.get(A+'icon') not in ('@mipmap/ic_launcher', '@mipmap/forja_launcher') or app.get(A+'roundIcon') not in ('@mipmap/ic_launcher_round', '@mipmap/forja_launcher_round'):
        raise ValueError('Unexpected launcher manifest; inspect template before applying')
    res = main / 'res'
    styles = ET.parse(res / 'values/styles.xml').getroot()
    launch = styles.find("style[@name='AppTheme.NoActionBarLaunch']")
    runtime = styles.find("style[@name='AppTheme.NoActionBar']")
    if launch is None or launch.get('parent') != 'Theme.SplashScreen' or runtime is None:
        raise ValueError('Unexpected Capacitor launch theme')
    app.set(A+'icon', '@mipmap/forja_launcher')
    app.set(A+'roundIcon', '@mipmap/forja_launcher_round')
    colors = ET.Element('resources')
    ET.SubElement(colors, 'color', {'name': 'forja_launcher_background'}).text = RED
    ET.SubElement(colors, 'color', {'name': 'forja_launch_background'}).text = GRAPHITE
    circle = 'M54 0 A54 54 0 1 0 54 108 A54 54 0 1 0 54 0 Z'
    tile = 'M24 0 H84 Q108 0 108 24 V84 Q108 108 84 108 H24 Q0 108 0 84 V24 Q0 0 24 0 Z'
    splash_circle = 'M54 20 A34 34 0 1 0 54 88 A34 34 0 1 0 54 20 Z'
    # No custom startup delay. Use the system splash, and a dark native window
    # during the handoff to the existing web app.
    item(launch, 'android:background', '@color/forja_launch_background')
    item(launch, 'windowSplashScreenBackground', '@color/forja_launch_background')
    item(launch, 'windowSplashScreenAnimatedIcon', '@drawable/forja_splash_mark')
    item(launch, 'postSplashScreenTheme', '@style/AppTheme.NoActionBar')
    item(runtime, 'android:windowBackground', '@color/forja_launch_background')
    files = {'AndroidManifest.xml': manifest, 'res/values/styles.xml': styles,
             'res/values/forja_brand.xml': colors,
             'res/drawable/forja_foreground.xml': vector(paths),
             'res/drawable/forja_splash_mark.xml': vector(paths, size=288, background=splash_circle),
             'res/mipmap-anydpi/forja_launcher.xml': vector(paths, size=48, scale=.90, background=tile),
             'res/mipmap-anydpi/forja_launcher_round.xml': vector(paths, size=48, scale=.90, background=circle)}
    for version, mono in ((26, False), (33, True)):
        for name in ('forja_launcher', 'forja_launcher_round'):
            files[f'res/mipmap-anydpi-v{version}/{name}.xml'] = adaptive(mono)
    result = {}
    for name, root in files.items():
        target = main / name
        target.parent.mkdir(parents=True, exist_ok=True)
        ET.indent(root, space='    ')
        ET.ElementTree(root).write(target, encoding='utf-8', xml_declaration=True)
        result[name] = hashlib.sha256(target.read_bytes()).hexdigest()
    return {'sourceMarkBlob': MARK_BLOB, 'nativeResources': result,
            'physicalDeviceValidated': False, 'compiled': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--work', type=Path, required=True)
    parser.add_argument('--mark', type=Path, required=True)
    parser.add_argument('--report', type=Path, required=True)
    args = parser.parse_args()
    result = apply(args.work, args.mark)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print('FORJA native branding prepared; no APK built')
