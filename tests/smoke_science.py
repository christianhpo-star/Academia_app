"""Read-only evidence library, contextual references and search continuity."""
import json,os,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
RAW=(ROOT/'index.html').read_text(encoding='utf-8')
SCRIPTS=re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>', RAW)
HTML=re.sub(r'<script defer src="\./[^"]+"></script>','',RAW)
HTML=re.sub(r'<link rel="stylesheet" href="\./styles\.css\?v=[^"]+" />','',HTML)
with sync_playwright() as p:
    exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    kwargs={'headless':True,'args':['--no-sandbox']}
    if exe: kwargs['executable_path']=exe
    browser=p.chromium.launch(**kwargs)
    page=browser.new_page(viewport={'width':390,'height':844},locale='pt-BR')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(HTML)
    page.evaluate("""()=>{window.__testStorage={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem(k){return window.__testStorage[k]??null},setItem(k,v){window.__testStorage[k]=String(v)},removeItem(k){delete window.__testStorage[k]}}});}""")
    page.add_style_tag(path=str(ROOT/'styles.css'))
    for script in SCRIPTS: page.add_script_tag(path=str(ROOT/script))
    page.locator('#screen h1').wait_for()
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-action="training-destination"][data-to="catalog"]').click()
    baseline=page.evaluate('JSON.stringify(window.__testStorage)')
    assert page.locator('.science-library,.science-reference').count()==0
    # Homonymous IDs form one row; both records remain explicitly selectable.
    page.locator('#catalog-search').fill('elevação lateral unilateral na polia')
    assert page.locator('.catalog-browser-item:visible').count()==1
    page.locator('.catalog-browser-item:visible [data-action="catalog-view"]').click()
    page.locator('.science-choice [data-ex="elevacao-lateral-unilateral-polia"]').click()
    assert page.locator('.science-choice').get_by_text('Cadastro em consulta',exact=False).count()==1
    page.locator('[data-action="catalog-back"]').click()
    assert page.locator('#catalog-search').input_value()=='elevação lateral unilateral na polia'
    assert page.locator('.catalog-browser-item:visible [data-action="catalog-view"]').evaluate('node=>document.activeElement===node')
    assert page.evaluate('JSON.stringify(window.__testStorage)')==baseline
    page.locator('#catalog-search').fill('voador inverso')
    page.locator('[data-action="catalog-view"][data-ex="voador-inverso"]').click()
    assert page.locator('.science-exercise,.science-reference,.science-library').count()==0
    assert page.locator('.catalog-detail-actions').is_visible()
    assert page.evaluate("ForjaEvidence.evidenceFor('voador-inverso').sources.some(s=>s.id==='kassiano-2022-variation')")
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    for width in (320,390):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.screenshot(path=str(shots/f'catalog-science-{width}.png'),full_page=True)
    page.locator('[data-action="catalog-back"]').click()
    assert page.locator('#catalog-search').input_value()=='voador inverso'
    assert page.evaluate('JSON.stringify(window.__testStorage)')==baseline
    # Review lives inside the existing plan editor, not in the workout.
    page.locator('[data-action="training-destination"][data-to="plans"]').click()
    page.locator('[data-action="select-plan"][data-plan="D"]').click()
    page.locator('#plan-editor > summary').click()
    assert page.locator('.science-plan-review,.science-reference,.science-library').count()==0
    plan=page.locator('#plan-editor')
    page.locator('[data-region-choice="Posteriores"]').click()
    hint=plan.locator('.plan-exercise-item').filter(has=page.locator('[data-ex-active="flexora-d"]')).locator('.science-inline-hint')
    assert not hint.is_visible()
    notice=hint.locator('..').locator('.plan-notice')
    notice.click()
    assert hint.is_visible() and 'bloco C' in hint.inner_text()
    notice.click()
    assert not hint.is_visible()
    assert plan.locator('.plan-exercise-item').count()==page.locator('[data-ex-active]').count()
    assert plan.locator('.plan-exercise-item').count()==page.locator('.plan-exercise-edit').count()
    assert plan.locator('.science-inline-hint').count()>0
    for width in (320,390):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.screenshot(path=str(shots/f'catalog-science-plan-{width}.png'),full_page=True)
    assert page.evaluate('JSON.stringify(window.__testStorage)')==baseline
    # Returning from editing preserves the plan context and does not write.
    plan.locator('[data-action="edit-ex"][data-ex="flexora-d"]').click()
    page.locator('[data-action="exit-editor"]').click()
    assert page.locator('#plan-editor').evaluate('el=>el.open')
    assert page.evaluate('JSON.stringify(window.__testStorage)')==baseline
    # The optional human library has one destination: Settings.
    page.locator('.top-settings').click()
    lib=page.locator('.science-library')
    assert not lib.is_visible()
    page.get_by_role('button',name='Base científica').click()
    assert lib.is_visible() and lib.evaluate('node=>node.open')
    lib.locator('summary').filter(has_text='Treino e recuperação').click()
    assert lib.locator('summary:visible').filter(has_text='Currier et al. (ACSM)').count()==1
    source=lib.locator('summary:visible').filter(has_text='Currier et al. (ACSM)')
    source.click()
    assert lib.locator('a[href="https://pubmed.ncbi.nlm.nih.gov/41843416/"]:visible').count()==1
    lib.locator('summary').first.click()
    assert page.evaluate('JSON.stringify(window.__testStorage)')==baseline
    assert not errors,errors
    browser.close()
print('PASS science: optional settings library, inline guidance, responsive widths, read-only data, search and edit continuity')
