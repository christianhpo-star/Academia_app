from workout_test_helpers import confirm_workout_finish
from workout_test_helpers import expand_workout
"""Teste manual automatizado opcional: python tests/smoke_browser.py"""
from playwright.sync_api import sync_playwright
import os,re,shutil
from pathlib import Path

URL=os.environ.get('FORJA_URL','http://127.0.0.1:8765/')
with sync_playwright() as p:
    browser_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    kwargs={'headless':True,'args':['--no-sandbox']}
    if browser_path: kwargs['executable_path']=browser_path
    browser=p.chromium.launch(**kwargs)
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,locale='pt-BR')
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    # Navegacao local pode ser bloqueada no ambiente CI; injeta os assets diretamente.
    root=Path(__file__).resolve().parents[1]
    html=(root/'index.html').read_text()
    html=re.sub(r'<script defer src="\./[^"]+"></script>','',html)
    html=html.replace('<link rel="stylesheet" href="./styles.css?v=20261115-diary1" />','')
    page.set_content(html)
    page.evaluate("Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem(){return null},setItem(){}}})")
    page.add_style_tag(path=str(root/'styles.css'))
    for js in re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>', (root/'index.html').read_text(encoding='utf-8')):
        page.add_script_tag(path=str(root/js))
    page.wait_for_selector('.home-primary')
    assert page.locator('.home-day-heading h1').inner_text() == 'Hoje'
    assert page.locator('.home-primary').is_visible()
    assert page.locator('#home-daily-records').inner_text() == 'Atividade'
    assert page.locator('.hero').count()==0
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    screenshots=root/'screenshots';screenshots.mkdir(exist_ok=True)
    page.screenshot(path=str(screenshots/'home.png'),full_page=True)
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-action="select-plan"][data-plan="B"]').click()
    page.get_by_role('button',name='Iniciar treino B').click()
    expand_workout(page)
    page.locator('.t1-training-controls #draft-status').wait_for(state='visible')
    assert page.get_by_role('heading', name='Exercícios da sessão', exact=True).is_visible()
    assert page.locator('.focus-progress-label').is_visible()
    cards=page.locator('.exercise-card')
    assert cards.count()>=5
    first=page.locator('[data-exercise="supino-halteres"]')
    assert first.locator('[data-field="load"]').first.input_value()==''
    assert 'Primeiro registro' in first.inner_text()
    page.screenshot(path=str(screenshots/'treino.png'),full_page=True)
    for load in ['14','16','18','18']:
        first.locator('[data-field="load"]').first.fill(load)
        first.locator('[data-field="reps"]').first.fill('12')
        first.locator('[data-field="rir"]').first.fill('2')
        first.locator('[data-action="complete-series"]').click()
    page.locator('[data-action="finish"]').click()
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert 'Histórico de treinos' in page.locator('#screen').inner_text()
    # Última carga fica no histórico/evolução, não na home de ação rápida.
    page.locator('.history-card > summary').first.click()
    assert '18 kg/halter' in page.locator('#screen').inner_text()
    page.get_by_role('button',name='Início',exact=True).click()
    assert page.locator('.home-primary').count()==1
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.get_by_role('button',name='Iniciar treino B').click()
    expand_workout(page)
    first=page.locator('[data-exercise="supino-halteres"]')
    for _ in range(4):
        first.locator('[data-field="reps"]').first.fill('12')
        first.locator('[data-field="rir"]').first.fill('2')
        first.locator('[data-action="complete-series"]').click()
    page.locator('[data-action="finish"]').click()
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.get_by_role('button',name='Iniciar treino B').click()
    expand_workout(page)
    first=page.locator('[data-exercise="supino-halteres"]')
    assert 'Pode testar 20,5' in first.inner_text()
    first.get_by_role('button',name='Usar 20,5 kg/halter').click()
    assert '20,5' in first.inner_text() or first.locator('[data-field="load"]').first.input_value()=='20.5'
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert not errors,errors
    print('Smoke browser OK. Screenshots:',screenshots)
    browser.close()
