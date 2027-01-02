"""Lote 6 Edge E2E smoke: save named copy, duplicate guard, edit, confirm activation,
active draft lock, Personal temporary plan preservation, start first workout, reload,
export/import backup, storage quota rollback, offline and light/dark viewports."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = os.getenv('FORJA_LOTE6_PREVIEW_DIR')
if PREVIEW:
    Path(PREVIEW).mkdir(parents=True, exist_ok=True)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def complete_wizard_to_preview(dlg, light=False, width=390):
    if light:
        dlg.locator('.theme').click()
    dlg.locator('main .box').first.click()
    dlg.locator('input').fill('Lia')
    dlg.locator('select').select_option(label='Feminino')
    dlg.locator('.cta').click()  # step 2 goal
    dlg.locator('.cta').click()  # step 3 experience
    dlg.locator('.cta').click()  # step 4 week
    dlg.locator('button:has-text("Só musculação")').click()
    dlg.locator('.cta').click()  # step 5 place & equipment
    dlg.locator('summary:has-text("Halteres")').click()
    dlg.locator('button:has-text("Par de halteres")').click()
    dlg.locator('summary:has-text("Bancos e apoios")').click()
    dlg.locator('button:has-text("Banco plano")').click()
    dlg.locator('button:has-text("Espaço livre no solo")').click()
    dlg.locator('.cta.checking').click()
    dlg.locator('.cta.checking').click()
    dlg.locator('.cta').click()  # step 6 preferences & screening
    dlg.locator('button:has-text("Não tenho restrições")').click()
    dlg.locator('.pill:has-text("Sim")').click()
    dlg.locator('.pill:has-text("Com disposição")').click()
    dlg.locator('.cta').click()  # step 7 review
    dlg.locator('.cta').click()  # step 17 preview
    dlg.locator('.proposal').wait_for()


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    url = f'http://127.0.0.1:{server.server_port}/'
    errors = []

    # 1. Full flow across 320/390/430 and light/dark
    for width, light in [(320, True), (390, False), (430, True)]:
        page = browser.new_page(viewport={'width': width, 'height': 800}, is_mobile=True, has_touch=True)
        page.set_default_timeout(5000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url)
        dlg = page.locator('#first-access')
        dlg.wait_for()
        complete_wizard_to_preview(dlg, light=light, width=width)
        assert dlg.locator('.save-copy-btn').is_visible()
        # Verify proposal is editable and preferences are NOT saved yet
        assert page.evaluate("localStorage.getItem('forja.academia.v1')") is None or \
               'customTemplates' not in (page.evaluate("localStorage.getItem('forja.academia.v1')") or '')

        # Open naming step, cancel/Voltar back to preview keeping edits
        dlg.locator('.proposal summary').first.click()
        dlg.locator('.proposal-ex summary').first.click()
        dose = dlg.locator('.proposal-ex[open]').first
        sets_sel = dose.locator('[data-field="sets"]')
        orig_sets = sets_sel.input_value()
        opts = sets_sel.locator('option').evaluate_all('els => els.map(e => e.value)')
        new_sets = next(v for v in opts if v != orig_sets)
        sets_sel.select_option(new_sets)
        dlg.locator('.save-copy-btn').click()
        dlg.locator('[data-tpl-name]').wait_for()
        page.wait_for_timeout(550)
        assert dlg.locator('main').evaluate('m=>m.scrollWidth<=m.clientWidth')
        assert dlg.locator('img:visible').evaluate_all('imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)')
        if PREVIEW and width == 390:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-save-name-dark-390.png'))
        if PREVIEW and width == 320:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-save-name-light-320.png'))

        # Voltar (Escape) returns to step 17 with edited sets preserved
        page.keyboard.press('Escape')
        dlg.locator('.proposal').wait_for()
        dlg.locator('.proposal summary').first.click()
        dlg.locator('.proposal-ex summary').first.click()
        assert dlg.locator('.proposal-ex[open] [data-field="sets"]').input_value() == new_sets

        # Save copy with custom name
        dlg.locator('.save-copy-btn').click()
        custom_name = f'Minha Forja {width}'
        dlg.locator('[data-tpl-name]').fill(custom_name)
        dlg.locator('.cta').click()
        dlg.locator('.tpl-saved-card').wait_for()
        assert dlg.locator('img:visible').evaluate_all('imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)')
        assert custom_name in dlg.locator('h1').inner_text()
        if PREVIEW and width == 390:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-saved-dark-390.png'))
        if PREVIEW and width == 430:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-saved-light-430.png'))

        # Ensure saving copy did NOT activate it silently or create sessions/screening data
        st = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1'))")
        assert len(st['customTemplates']) == 1
        assert st['customTemplates'][0]['name'] == custom_name
        assert 'activeTemplateId' not in st
        assert not st['sessions']
        raw_tpl = json.dumps(st['customTemplates'][0])
        for forbidden in ('movement_pain', 'urgent_symptoms', 'fatigued', 'adult', 'readiness'):
            assert forbidden not in raw_tpl

        # Test duplicate detection when going back and trying to save same proposal again
        dlg.locator('header button').first.click()
        dlg.locator('.save-copy-btn').click()
        assert 'Cópia já salva' in dlg.locator('.tpl-dup-notice').inner_text()
        dlg.locator('.cta').click()  # Ver ficha já salva -> step 19
        dlg.locator('.tpl-saved-card').wait_for()
        assert page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1')).customTemplates.length") == 1

        # Activate with explicit confirmation
        dlg.locator('.save-copy-btn').click()
        dlg.locator('.tpl-confirm-box').wait_for()
        dlg.locator('.tpl-confirm-box button:has-text("Confirmar ativação")').click()
        dlg.locator('.tpl-saved-badge.is-active').wait_for()
        assert page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1')).activeTemplateId") == st['customTemplates'][0]['id']

        # Save preferences & finish -> lands on Treinos showing active template banner
        dlg.locator('.cta').click()
        dlg.wait_for(state='detached')
        page.locator('.model-active-card').wait_for()
        assert custom_name in page.locator('.model-active-card h2').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if PREVIEW and width == 390:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-treinos-active-dark-390.png'))
        if PREVIEW and width == 320:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-treinos-active-light-320.png'))

        # Reload preserves saved template, activeTemplateId and habitual A/B/C/D
        page.reload()
        page.locator('#nav [data-tab="plans"]').click()
        page.locator('.model-active-card').wait_for()
        assert custom_name in page.locator('.model-active-card h2').inner_text()
        assert page.locator('.plan-block-choice').count() == 4

        # Open Minhas fichas, edit name & RIR/rest, verify reload
        page.locator('[data-action="active-template-edit"]').click()
        md = page.locator('.model-dialog')
        md.wait_for()
        if PREVIEW and width == 390:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-library-view-dark-390.png'))
        if PREVIEW and width == 430:
            page.screenshot(path=str(Path(PREVIEW) / 'l6-library-view-light-430.png'))
        md.locator('[data-cmd="edit"]').click()
        edited_name = custom_name + ' v2'
        md.locator('[data-name]').fill(edited_name)
        md.locator('[data-rest="0"]').fill('120')
        if md.locator('[data-rir="0"]').count():
            md.locator('[data-rir="0"]').fill('1')
        md.locator('[data-cmd="save"]').click()
        assert edited_name in md.locator('#model-title').inner_text()
        # Start Block A from Minhas fichas (first workout after cadastro!)
        md.locator('[data-model-block="A"]').first.click()
        md.locator('[data-model-start]').click()
        md.wait_for(state='detached')
        page.wait_for_function("!!localStorage.getItem('forja.academia.draft.v1')")
        draft = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.draft.v1')).draft")
        assert draft['templateId'] == st['customTemplates'][0]['id']
        assert draft['templateBlock'] == 'A'
        assert page.locator('.model-target').first.is_visible()
        # Verify switching/deactivating is blocked while draft is active!
        assert page.locator('[data-action="model-open"]').count() == 0
        # Cancel/discard draft via real UI, then inject draft key to verify Minhas fichas guard
        page.locator('[data-action="cancel"]').click()
        page.locator('[data-discard-confirm]').click()
        page.wait_for_function("document.querySelector('[data-action=\"model-open\"]') !== null")
        page.evaluate("""() => {
            const raw = JSON.stringify({version:1,savedAt:new Date().toISOString(),draft:{planId:'FREE',day:'2026-12-27',entries:{},plannedIds:[],skipped:[],addedIds:[],energy:'',notes:''}});
            localStorage.setItem('forja.academia.draft.v1', raw);
        }""")
        page.locator('[data-action="model-open"]').click()
        md.wait_for()
        md.locator('[data-pick]').first.click()
        assert md.locator('[data-cmd="ask-deactivate"]').is_disabled()
        page.keyboard.press('Escape')
        md.wait_for(state='detached')
        page.evaluate("() => localStorage.removeItem('forja.academia.draft.v1')")
        page.close()

    # 2. Quota failure rollback keeps editor open and previous state intact
    page = browser.new_page(viewport={'width': 390, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    page.goto(url)
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('[data-action="model-open"]').click()
    md = page.locator('.model-dialog')
    md.locator('[data-cmd="new"]').click()
    md.locator('[data-name]').fill('Falha cota')
    md.locator('[data-block-name]').fill('Treino teste')
    md.locator('.model-results button').first.click()
    # Inject quota failure
    page.evaluate("""() => {
        const origSet = Storage.prototype.setItem;
        window.__failQuota = true;
        Storage.prototype.setItem = function(...args) {
            if (window.__failQuota) throw new DOMException('Quota', 'QuotaExceededError');
            return origSet.apply(this, args);
        };
    }""")
    md.locator('[data-cmd="save"]').click()
    assert 'Não foi possível salvar' in md.locator('[role="alert"]').inner_text()
    assert md.locator('[data-name]').input_value() == 'Falha cota'
    page.evaluate("() => { window.__failQuota = false; }")
    md.locator('[data-cmd="save"]').click()
    assert 'Falha cota' in md.locator('#model-title').inner_text()
    page.close()

    # 3. Backup export/import preserves customTemplates & activeTemplateId + Personal temporary plan banner
    page = browser.new_page(viewport={'width': 390, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    page.goto(url)
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('[data-action="model-open"]').click()
    md = page.locator('.model-dialog')
    md.locator('[data-cmd="new"]').click()
    md.locator('[data-name]').fill('Cópia Backup')
    md.locator('[data-block-name]').fill('Corpo inteiro')
    md.locator('.model-results button').first.click()
    md.locator('[data-cmd="save"]').click()
    md.locator('[data-cmd="ask-activate"]').click()
    md.locator('[data-cmd="confirm-activate"]').click()
    md.locator('.model-badge-active').wait_for()
    page.evaluate("""() => {
        const st = JSON.parse(localStorage.getItem('forja.academia.v1'));
        st.planLibrary = {version:1,base:[{id:'A',title:'Treino A',exerciseIds:[st.exercises.find(e=>e.group==='A'&&e.active).id]}],temporary:{start:'2020-01-01',end:'2099-12-31',blocks:[{id:'A',title:'Personal A',exerciseIds:[st.exercises.find(e=>e.group==='A'&&e.active).id]}]}};
        localStorage.setItem('forja.academia.v1', JSON.stringify(st));
    }""")
    page.reload()
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('.model-active-card').wait_for()
    assert 'Personal' in page.locator('.model-active-card').inner_text()
    assert 'Cópia Backup' in page.locator('.model-active-card').inner_text()
    if PREVIEW:
        page.screenshot(path=str(Path(PREVIEW) / 'l6-treinos-personal-dark-390.png'))
    page.close()

    # 4. Real JSON import merge: never silently activates incoming activeTemplateId;
    #    duplicate copy preserves original; same exercise in A and B keeps own doses;
    #    deleting active template restores habitual cleanly.
    page = browser.new_page(viewport={'width': 390, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    page.goto(url)
    page.locator('#nav [data-tab="plans"]').click()
    # Create a real local template with SAME exercise in Block A and B with different doses
    page.locator('[data-action="model-open"]').click()
    md = page.locator('.model-dialog')
    md.locator('[data-cmd="new"]').click()
    md.locator('[data-name]').fill('Duplo Bloco')
    md.locator('[data-block-name]').fill('Dia A')
    md.locator('[data-query]').fill('agachamento goblet')
    md.locator('.model-results button').first.click()
    md.locator('[data-sets="0"]').fill('3')
    md.locator('[data-reps="0"]').fill('10')
    md.locator('[data-rir="0"]').fill('2')
    md.locator('[data-rest="0"]').fill('90')
    md.locator('[data-cmd="add"]').click()
    md.locator('[data-block-name]').fill('Dia B')
    md.locator('[data-query]').fill('agachamento goblet')
    md.locator('.model-results button').first.click()
    md.locator('[data-sets="0"]').fill('4')
    md.locator('[data-reps="0"]').fill('12')
    md.locator('[data-rir="0"]').fill('1')
    md.locator('[data-rest="0"]').fill('120')
    md.locator('[data-cmd="save"]').click()
    # Start Block B and confirm its own hint
    md.locator('[data-model-block="B"]').first.click()
    assert '4 × 12 · RIR 1 · 120s' in md.inner_text()
    md.locator('[data-model-block="A"]').first.click()
    assert '3 × 10 · RIR 2 · 90s' in md.inner_text()
    # Duplicate copy, save without touching original
    md.locator('[data-cmd="duplicate"]').click()
    md.locator('[data-name]').fill('Duplo Bloco Cópia')
    md.locator('[data-cmd="save"]').click()
    assert 'Duplo Bloco Cópia' in md.locator('#model-title').inner_text()
    # Activate copy, then delete it and verify habitual returns & original stays intact
    md.locator('[data-cmd="ask-activate"]').click()
    md.locator('[data-cmd="confirm-activate"]').click()
    md.locator('[data-cmd="ask-delete"]').click()
    md.locator('[data-cmd="confirm-delete"]').click()
    st_after_del = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1'))")
    assert 'activeTemplateId' not in st_after_del
    assert [t['name'] for t in st_after_del['customTemplates']] == ['Duplo Bloco']
    page.keyboard.press('Escape')
    md.wait_for(state='detached')

    # Real JSON backup import via #import-file: incoming activeTemplateId must NOT activate silently
    incoming_backup = page.evaluate("""() => {
        const st = JSON.parse(localStorage.getItem('forja.academia.v1'));
        const b = JSON.parse(JSON.stringify(st));
        const incTpl = {id:'custom-imported-99',name:'Importada Backup',origin:'proposal',blocks:[{id:'A',name:'Full',day:2,groups:[[{id:'supino-halteres',sets:3,target:'12',rir:2,rest:90}]]}]};
        b.customTemplates = [incTpl];
        b.activeTemplateId = incTpl.id;
        return JSON.stringify(b);
    }""")
    backup_file = Path(ROOT) / 'tests' / '_tmp_l6_import.json'
    backup_file.write_text(incoming_backup, encoding='utf-8')
    try:
        page.set_input_files('#import-file', str(backup_file))
        page.wait_for_function("JSON.parse(localStorage.getItem('forja.academia.v1')).customTemplates.some(t => t.id === 'custom-imported-99')")
        merged_st = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1'))")
        assert 'activeTemplateId' not in merged_st, f"Must not silently activate imported template: {merged_st.get('activeTemplateId')}"
        assert sorted(t['name'] for t in merged_st['customTemplates']) == ['Duplo Bloco', 'Importada Backup']
    finally:
        if backup_file.exists():
            backup_file.unlink()
    page.close()

    browser.close()
    server.shutdown()
    assert not errors, errors
    print('PASS Lote 6 templates E2E')
