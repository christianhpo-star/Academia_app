"""Select a conservative CI scope. Unknown or behavioural changes always run full CI."""
import os
from pathlib import Path
import re
import subprocess

CACHE_FILES = frozenset({
    'app.js', 'index.html', 'sw.js', 'tests/check_assets.py',
    'tests/smoke_muay_media_pwa.py',
})
RELEASE = re.compile(rb"^const CACHE = ['\"]forja-shell-(v[0-9]+)-([0-9]{8}-[a-z0-9-]+)['\"];", re.M)


def is_doc(path):
    return path == 'README.md' or (path.startswith('docs/') and path.endswith('.md'))


def classify(changes, read, event):
    """Return (scope, reason); never infer safety from a PR title or label.

    changes maps paths to Git change types. read(path) returns (old, new) bytes.
    Only existing CSS and synchronized version-string substitutions are visual.
    """
    if event not in ('pull_request', 'push'):
        return 'full', 'Manual or unrecognised trigger.'
    if any(status not in ('A', 'M', 'D') for status in changes.values()):
        return 'full', 'File type or other structural change.'
    runtime = {path: status for path, status in changes.items() if not is_doc(path)}
    if not runtime:
        return 'docs', 'Documentation only; no runtime changes.'
    if any(status != 'M' for status in runtime.values()):
        return 'full', 'Runtime files added or removed.'
    paths = set(runtime)
    if paths == {'styles.css'}:
        return 'visual', 'Stylesheet only.'
    if paths == CACHE_FILES | {'styles.css'}:
        old_sw, new_sw = read('sw.js')
        old, new = RELEASE.search(old_sw), RELEASE.search(new_sw)
        if old and new and old[1] == new[1] and old[2] != new[2]:
            for path in CACHE_FILES:
                before, after = read(path)
                if old[2] not in before or new[2] not in after or before.replace(old[2], new[2]) != after:
                    return 'full', 'Cache companion file contains more than a version substitution.'
            return 'visual', 'Stylesheet plus synchronized cache version only.'
    return 'full', 'Code, data, tests, workflow or other uncertain changes.'


def git(*args):
    return subprocess.check_output(['git', *args], stderr=subprocess.DEVNULL)


def scope_from_git(base, event):
    if event not in ('pull_request', 'push') or not re.fullmatch(r'[0-9a-f]{40}', base or '') or base == '0' * 40:
        return 'full', 'Manual trigger or missing comparison base.'
    try:
        git('merge-base', '--is-ancestor', base, 'HEAD')
        parts = git('diff', '--name-status', '--no-renames', '-z', base, 'HEAD').decode('utf-8').split('\0')
        if parts[-1] != '' or len(parts[:-1]) % 2:
            return 'full', 'Unexpected diff format.'
        changes = dict(zip(parts[1:-1:2], parts[0:-1:2]))

        def read(path):
            return git('show', f'{base}:{path}'), git('show', f'HEAD:{path}')

        return classify(changes, read, event)
    except (OSError, subprocess.CalledProcessError, UnicodeError):
        return 'full', 'Comparison could not be verified.'


if __name__ == '__main__':
    scope, reason = scope_from_git(os.getenv('VALIDATION_BASE'), os.getenv('VALIDATION_EVENT'))
    print(f'Validation scope: {scope}. {reason}')
    if os.getenv('GITHUB_OUTPUT'):
        with Path(os.environ['GITHUB_OUTPUT']).open('a', encoding='utf-8') as stream:
            stream.write(f'level={scope}\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with Path(os.environ['GITHUB_STEP_SUMMARY']).open('a', encoding='utf-8') as stream:
            stream.write(f'## Validation scope: {scope}\n\n{reason}\n\n')
