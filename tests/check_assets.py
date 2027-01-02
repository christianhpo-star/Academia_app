"""Fail CI early if source files were replaced by an upload/transfer error."""
import json
import re
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
text_assets = [
    'index.html', 'styles.css', 'durable-store.js', 'app.js', 'data.js', 'cardio.js', 'training-sets.js', 'engine.js',
    'muay-visuals.js', 'muay.js', 'calendar.js', 'flex.js', 'free-workout.js', 'catalog-session.js', 'dose.js', 'focus.js', 'catalog-advice.js', 'body-measures.js', 'activity.js', 'health-import.js', 'nutrition-goals.js', 'goal-planner.js', 'reminders.js', 'daily-routine.js','nutrition-plan-contract.js', 'nutrition.js', 'nutrition-catalog.js', 'nutrition-photo.js', 'nutrition-photo-ui.js', 'nutrition-prescription-data.js', 'nutrition-presets.js', 'nutrition-balance.js','nutrition-ui.js', 'evolution-dashboard.js', 'performance-trends.js', 'exercise-anatomy.js', 'muscle-history.js', 'muscle-body.js', 'muscle-map.js', 'exercise-search.js', 'training-balance.js', 'catalog-recommendations.js', 'share-summary.js', 'share-sticker.js', 'sw.js', 'evidence-library.js', 'docs/evidence-register.json', 'manifest.webmanifest', 'README.md',
    'unilateral-sets.js', 'unilateral-entry.js', 'consultive-history.js', 'unilateral-bootstrap.js',
    'health-weekly-training.js', 'health-weekly-connection.js', 'health-session-host.js', 'health-enrichment.js', 'health-enrichment-ui.js', 'health-session-ui.js',
    'notification-heroes.js', 'notification-plan.js', 'notification-settings.js', 
    'tests/engine.test.cjs', 'tests/smoke_browser.py'
]
for path in text_assets:
    content = (root / path).read_text(encoding='utf-8')
    assert len(content) >= 200, f'{path} is unexpectedly short'
    assert not content.startswith('The requested file reference'), f'{path} contains a transfer error'
    assert '\x00' not in content, f'{path} contains binary or null data'

index = (root / 'index.html').read_text(encoding='utf-8')
for path in ['./data.js', './cardio.js', './training-sets.js', './engine.js', './muay-visuals.js', './muay.js', './calendar.js', './flex.js', './free-workout.js', './catalog-session.js', './dose.js', './focus.js', './catalog-advice.js', './body-measures.js', './activity.js', './health-import.js', './nutrition-goals.js', './goal-planner.js', './reminders.js', './daily-routine.js','./notification-heroes.js','./notification-plan.js','./notification-settings.js','./nutrition-plan-contract.js', './nutrition.js', './nutrition-catalog.js', './nutrition-photo.js', './nutrition-photo-ui.js', './nutrition-prescription-data.js', './nutrition-presets.js', './nutrition-ui.js', './evolution-dashboard.js', './performance-trends.js', './exercise-anatomy.js', './muscle-history.js', './muscle-body.js', './muscle-map.js', './exercise-search.js', './durable-store.js', './app.js', './styles.css', './unilateral-workout.css', './manifest.webmanifest']:
    assert path in index, f'index.html must reference {path}'

prescription=json.loads((root / 'nutrition-prescription.json').read_text(encoding='utf-8'))
assert prescription == {'schemaVersion': 2, 'meals': {}}, 'Public runtime must not bundle a personal meal plan'
fixture = json.loads((root / 'tests/fixtures/synthetic-meal-plan.json').read_text(encoding='utf-8'))
assert fixture['source']['type'] == 'synthetic-test'
assert len(fixture['meals']['breakfast'][0]['groups'][3]['choices']) == 52
manifest = json.loads((root / 'manifest.webmanifest').read_text(encoding='utf-8'))
assert manifest['start_url'] == './'
assert manifest['scope'] == './'
assert manifest['display'] == 'standalone'
assert len(manifest['icons']) >= 2
for icon in manifest['icons']:
    file = root / icon['src']
    data = file.read_bytes()
    assert data.startswith(b'\x89PNG\r\n\x1a\n'), f'{file} is not a PNG'
    assert data[12:16] == b'IHDR', f'{file} has no PNG header'
    width, height = struct.unpack('>II', data[16:24])
    assert width == height and width in {192, 512}, f'{file} has invalid dimensions'


# Prevent stale UI versions being silently reused by the offline shell.
release = '20270103-forja112'
worker = (root / 'sw.js').read_text(encoding='utf-8')
app = (root / 'app.js').read_text(encoding='utf-8')
assets = ['styles.css', 'data.js', 'cardio.js', 'training-sets.js', 'unilateral-sets.js', 'unilateral-entry.js', 'consultive-history.js', 'unilateral-bootstrap.js', 'unilateral-storage.js', 'unilateral-editor.js', 'unilateral-workout-ui.js', 'weekly-planner.js', 'plan-store.js', 'plan-templates.js', 'firebase-config.js', 'cloud-sync.js', 'auth-ui.js', 'coach-ui.js', 'engine.js', 'muay-visuals.js', 'muay.js', 'calendar.js',
          'flex.js', 'free-workout.js', 'catalog-session.js', 'dose.js', 'focus.js', 'catalog-advice.js', 'body-measures.js', 'activity.js', 'health-import.js', 'nutrition-goals.js', 'goal-planner.js', 'reminders.js', 'daily-routine.js','notification-heroes.js', 'notification-plan.js', 'notification-settings.js', 'nutrition-plan-contract.js', 'nutrition.js', 'nutrition-catalog.js', 'nutrition-photo.js', 'nutrition-photo-ui.js', 'nutrition-presets.js', 'nutrition-balance.js','nutrition-ui.js', 'evolution-dashboard.js', 'performance-trends.js', 'exercise-anatomy.js', 'muscle-history.js', 'muscle-body.js', 'muscle-map.js', 'exercise-search.js', 'training-balance.js', 'catalog-recommendations.js', 'share-summary.js', 'share-sticker.js', 'pr-engine.js', 'plate-calculator.js', 'muay-timer.js', 'exercise-visuals.js', 'evidence-library.js', 'health-sessions.js', 'health-session-review.js', 'health-session-archive.js', 'health-session-store.js', 'health-session-runtime.js', 'health-weekly-training.js', 'health-weekly-connection.js', 'health-session-host.js', 'health-enrichment.js', 'health-enrichment-ui.js', 'health-session-ui.js', 'consultive-planner.js', 'consultive-onboarding.js', 'consultive-coverage.js', 'consultive-prescription.js', 'consultive-ui.js', 'durable-store.js', 'app.js']
for asset in assets:
    expected = f'./{asset}?v={release}'
    assert expected in index, f'missing asset version in HTML: {asset}'
    assert expected in worker, f'missing asset version in offline worker: {asset}'
assert f'forja-shell-v109-{release}' in worker, 'offline cache not version-bumped'
assert f"./sw.js?v={release}" in app, 'worker registration not versioned'
assert "updateViaCache:'none'" in app, 'worker updates may use stale HTTP cache'
assert 'plan-block-selector' in app, 'published JavaScript has legacy workout picker'

# Rostos dos heróis no painel de avisos: disponíveis offline.
for hero in sorted((root / 'assets' / 'brand' / 'heroes').glob('forja_hero_*.webp')):
    assert f'./assets/brand/heroes/{hero.name}' in worker, f'hero image missing from offline worker: {hero.name}'

visual_ids = ['reverse-lunge','rope-march','thoracic','leg-raise','adductors']
visual_dir = root / 'assets' / 'muay'
expected_names = {f'{id}-{phase}.webp' for id in visual_ids for phase in ('start','end')}
assert {p.name for p in visual_dir.glob('*.webp')} == expected_names
for name in expected_names:
    data = (visual_dir / name).read_bytes()
    assert data[:4] == b'RIFF' and data[8:12] == b'WEBP', f'{name} is not WebP'
    assert 0 < len(data) < 100_000, f'{name} exceeds the visual budget'
    assert f'./assets/muay/{name}?v={release}' in worker
assert sum((visual_dir / n).stat().st_size for n in expected_names) < 300_000
assert 'CC0' in (visual_dir / 'SOURCES.md').read_text(encoding='utf-8')

for script in ['share-sticker.js','coach-ui.js','nutrition-ui.js']:
    for asset in re.findall(r'assets/brand/[a-z0-9-]+[.]webp', (root/script).read_text(encoding='utf8')):
        assert (root/asset).is_file() and './'+asset in worker, f'{script} missing offline image {asset}'
for rel in [
    'assets/muay/subtabs/muay-polichinelo-light.webp',
    'assets/muay/subtabs/muay-polichinelo-dark.webp',
    'assets/exercises/forja_3d_muay_polichinelo_start.webp',
    'assets/exercises/forja_3d_muay_polichinelo_end.webp',
]:
    data = (root / rel).read_bytes()
    assert data[:4] == b'RIFF' and data[8:12] == b'WEBP', f'{rel} is not WebP'
    assert f'./{rel}' in worker, f'{rel} missing from sw.js'
for p in sorted((root / 'assets' / 'brand').glob('ui-*-*.webp')):
    rel = f'assets/brand/{p.name}'
    data = p.read_bytes()
    assert data[:4] == b'RIFF' and data[8:12] == b'WEBP', f'{rel} is not WebP'
    assert f'./{rel}' in worker, f'{rel} missing from sw.js'
for p in sorted((root / 'assets' / 'brand' / 'squad-motor-png').glob('ui-modo-squad*.png')):
    rel = f'assets/brand/squad-motor-png/{p.name}'
    assert p.read_bytes().startswith(b'\x89PNG\r\n\x1a\n'), f'{rel} is not PNG'
    assert f'./{rel}' in worker, f'{rel} missing from sw.js'
print('All deployment assets are valid.')
