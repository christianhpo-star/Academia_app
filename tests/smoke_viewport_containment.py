"""Regression: workout session shell must contain absolute descendants and never scroll the outer document."""
import json
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

from smoke_muscle_history import ROOT, open_app


def check_geometry(page, label, check_nav_visible=True):
    m = page.evaluate("""() => {
      const t1 = document.querySelector('.t1-session-scroll');
      const app = document.querySelector('.app-shell');
      const nav = document.querySelector('.bottom-nav');
      const ctrl = document.querySelector('.t1-training-controls');
      const hdr = document.querySelector('.topbar');
      const escaped = [];
      if (t1) {
        for (const el of t1.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.position === 'absolute' || cs.position === 'fixed') {
            const op = el.offsetParent;
            if (!op || !t1.contains(op)) {
              escaped.push(el.tagName + '.' + String(el.className || '').split(' ')[0]);
            }
          }
        }
      }
      const r = el => {
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { top: b.top, bottom: b.bottom, height: b.height };
      };
      return {
        innerH: window.innerHeight,
        innerW: window.innerWidth,
        docSH: document.documentElement.scrollHeight,
        docSW: document.documentElement.scrollWidth,
        scrollY: window.scrollY,
        docST: document.scrollingElement ? document.scrollingElement.scrollTop : 0,
        app: r(app),
        hdr: r(hdr),
        t1: r(t1),
        ctrl: r(ctrl),
        nav: r(nav),
        navVis: nav ? getComputedStyle(nav).visibility : null,
        escaped,
      };
    }""")
    assert m['scrollY'] == 0 and m['docST'] == 0, (label, 'outer document scrolled', m)
    assert m['docSH'] <= m['innerH'] + 1, (label, 'document scrollHeight overflowed viewport', m)
    assert m['docSW'] <= m['innerW'] + 1, (label, 'document scrollWidth overflowed viewport', m)
    assert not m['escaped'], (label, 'position:absolute/fixed escaped .t1-session-scroll', m['escaped'])
    assert m['app'] and abs(m['app']['top']) <= 1 and abs(m['app']['bottom'] - m['innerH']) <= 1.5, (label, 'app-shell misaligned', m)
    assert m['hdr'] and m['hdr']['top'] >= -1, (label, 'topbar clipped above viewport', m)
    assert m['t1'] and m['ctrl'] and m['t1']['bottom'] <= m['ctrl']['top'] + 1.5, (label, 'scroll pane overlaps controls', m)
    assert m['nav'] and abs(m['nav']['bottom'] - m['innerH']) <= 1.5, (label, 'bottom-nav detached from viewport bottom', m)
    assert m['ctrl'] and m['ctrl']['bottom'] <= m['nav']['top'] + 1.5, (label, 'controls overlap bottom-nav', m)
    if check_nav_visible:
        assert m['navVis'] == 'visible', (label, 'bottom-nav unexpectedly hidden', m)
    return m


def main():
    with sync_playwright() as p:
        opts = {'headless': True, 'args': ['--no-sandbox']}
        exe = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
        if exe:
            opts['executable_path'] = exe
        else:
            opts['channel'] = 'msedge'
        browser = p.chromium.launch(**opts)
        errors = []
        for theme in ('dark', 'light'):
            ctx = browser.new_context(
                viewport={'width': 384, 'height': 750},
                device_scale_factor=2.8125,
                is_mobile=True,
                has_touch=True,
                locale='pt-BR',
            )
            page = open_app(ctx, {}, errors)
            if theme == 'light':
                page.evaluate("() => document.documentElement.setAttribute('data-theme', 'light')")
            page.locator('#nav [data-tab="plans"]').click()
            # Ensure starting from a scrolled Treinos tab snaps outer scroll back to 0.
            page.evaluate("() => window.scrollTo({top: 260, behavior: 'instant'})")
            page.locator('.plan-block-choice[data-plan="D"]').click()
            page.locator('[data-action="start"][data-plan="D"]').click()
            skip = page.locator('dialog[open] button:has-text("Pular"), dialog[open] button:has-text("Iniciar")').first
            if skip.count():
                skip.click()
            page.locator('.t1-session-scroll').wait_for()

            check_geometry(page, f'{theme}:full-initial')

            # Expand exercise 1 (Stiff) directly and enter a value.
            stiff = page.locator('[data-full-exercise]').first
            stiff_id = stiff.get_attribute('data-full-exercise')
            stiff.locator(':scope > summary').click()
            check_geometry(page, f'{theme}:full-stiff-open')
            load_input = stiff.locator('input[data-field="load"]').first
            load_input.focus()
            load_input.fill('80')
            check_geometry(page, f'{theme}:full-stiff-focused')

            # Simulate IME shrink and restore.
            page.set_viewport_size({'width': 384, 'height': 392})
            page.wait_for_timeout(120)
            check_geometry(page, f'{theme}:full-stiff-ime-392', check_nav_visible=False)
            assert not page.locator('#nav').is_visible()
            page.set_viewport_size({'width': 384, 'height': 750})
            page.wait_for_timeout(120)
            assert load_input.evaluate('e=>document.activeElement===e && e.value==="80"')
            check_geometry(page, f'{theme}:full-back-without-blur')
            load_input.blur()
            page.wait_for_timeout(80)
            check_geometry(page, f'{theme}:full-stiff-after-ime')

            # Enter focused mode, select exercise 4, then toggle back to full list.
            page.locator('[data-action="focus-toggle"]').click()
            check_geometry(page, f'{theme}:focused-initial')
            page.locator('.focus-exercise-list > summary').click()
            ex_btns = page.locator('.focus-exercise-list [data-action="focus-select"]')
            assert ex_btns.count() >= 4, ex_btns.count()
            ex4_id = ex_btns.nth(3).get_attribute('data-ex')
            ex_btns.nth(3).click()
            assert page.locator('[data-exercise]').get_attribute('data-exercise') == ex4_id
            check_geometry(page, f'{theme}:focused-ex4')

            # Simulate IME in focused mode.
            f_input = page.locator('.execution-series input[data-field="load"]').first
            f_input.focus()
            f_input.fill('85')
            page.set_viewport_size({'width': 384, 'height': 392})
            page.wait_for_timeout(120)
            check_geometry(page, f'{theme}:focused-ex4-ime-392', check_nav_visible=False)
            assert not page.locator('#nav').is_visible()
            page.set_viewport_size({'width': 384, 'height': 750})
            page.wait_for_timeout(120)
            assert f_input.evaluate('e=>document.activeElement===e && e.value==="85"')
            check_geometry(page, f'{theme}:focused-back-without-blur')
            f_input.blur()
            page.wait_for_timeout(80)
            assert page.locator('[data-exercise]').get_attribute('data-exercise') == ex4_id
            assert page.locator('.execution-series input[data-field="load"]').first.input_value() == '85'
            check_geometry(page, f'{theme}:focused-ex4-after-ime')

            # Toggle back to full list: ex4 must open without moving the outer document.
            page.locator('[data-action="focus-toggle"]').click()
            page.wait_for_timeout(150)
            ex4_fold = page.locator(f'[data-full-exercise="{ex4_id}"]')
            assert ex4_fold.evaluate('el => el.open') is True
            check_geometry(page, f'{theme}:full-after-toggle-ex4')

            # Verify draft value preserved for both exercises.
            draft = page.evaluate("() => JSON.parse(localStorage.getItem('forja.academia.draft.v1')).draft.entries")
            assert str(draft[stiff_id]['sets'][0]['load']) == '80', draft[stiff_id]['sets'][0]
            assert str(draft[ex4_id]['sets'][0]['load']) == '85', draft[ex4_id]['sets'][0]

            # Matrix of responsive widths.
            for w in (320, 390, 430, 768):
                page.set_viewport_size({'width': w, 'height': 750})
                page.wait_for_timeout(80)
                check_geometry(page, f'{theme}:width-{w}')

            ctx.close()
        assert not errors, errors
        browser.close()
    print('PASS viewport containment regression (dark/light, 320/384/390/430/768, IME, focus-toggle, draft preserved)')


if __name__ == '__main__':
    main()
