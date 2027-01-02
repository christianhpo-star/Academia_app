"""Browser integration with synthetic profiles. Only local project files are served."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from workout_test_helpers import confirm_workout_finish, expand_workout

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://local.test/'
MOCK = """
window.ForjaCloudSync={create(){return {getSnapshot:()=>({
    configured:true,status:'synced',user:{uid:'student',email:'test@example.org'}
})}}};
window.ForjaFirebaseAdapter={
    readAccountRole:async()=>'student',
    listStudentRelationships:async()=>[],
    listAssignedPlans:async()=>[{id:'sample',title:'Ficha de teste',status:'accepted',
        blocks:[{id:'A',title:'Teste',exerciseIds:['remada-baixa','pulley-aberto']}]}]
};
"""

def serve(route):
    url=route.request.url
    if not url.startswith(ORIGIN):
        return route.abort()
    file=(ROOT/(urlsplit(url).path.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(ROOT) or not file.is_file():
        return route.abort()
    if file.name=='cloud-sync.js':
        return route.fulfill(content_type='application/javascript',body=MOCK)
    return route.fulfill(path=str(file))

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=browser.new_page(viewport={'width':320,'height':844},service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',serve)
    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    page.goto(ORIGIN)
    def action(name):
        page.locator(f'[data-action="{name}"]').first.click()
    def state():
        return page.evaluate("JSON.parse(localStorage['forja.academia.v1'])")
    page.locator('#home-step-count').fill('100')
    page.locator('#home-steps-form button[type=submit]').click()
    original=state()
    action('top-settings')
    page.locator('[data-pref=cloud]').click()
    page.once('dialog',lambda d:d.dismiss())
    action('coach-apply')
    assert state()==original
    page.on('dialog',lambda d:d.accept())
    action('coach-apply')
    pair=['remada-baixa','pulley-aberto']
    assert state()['planLibrary']['temporary']['blocks'][0]['exerciseIds']==pair
    page.locator('#fa2-plan-library summary').first.click()
    action('fa2-clear-temporary')
    assert state()['planLibrary']['temporary'] is None
    assert state()['exercises']==original['exercises']
    action('mode-muay')
    action('mat-open')
    page.locator('.forja-mat .muay-round-body').wait_for()
    page.locator('.forja-mat .mat-close').click()
    page.locator('.forja-mat').wait_for(state='detached')
    assert page.locator('.muay-round-fold').evaluate('e=>e.open')
    action('muay-timer-toggle')
    page.evaluate('()=>{const now=Date.now;Date.now=()=>now()+181000}')
    page.locator('.muay-round-body.is-rest').wait_for()
    page.evaluate('()=>{const now=Date.now;Date.now=()=>now()+60000}')
    page.locator('.muay-round-body.is-work').wait_for()
    action('mat-open')
    page.locator('.forja-mat[open]').wait_for()
    action('muay-timer-toggle')
    action('muay-timer-skip')
    page.locator('.forja-mat .is-rest').wait_for()
    assert page.locator('#muay-round-clock').inner_text()=='01:00'
    page.locator('.forja-mat .mat-close').click()
    page.locator('.forja-mat').wait_for(state='detached')
    action('muay-timer-reset')
    page.locator('[data-tab=home]').click()
    action('start')
    expand_workout(page)
    page.locator('#session-order summary').click()
    order=page.locator('.session-order-row span')
    original_order=order.all_inner_texts()
    page.locator('[data-action=session-move][data-index="0"][data-step="1"]').click()
    assert order.all_inner_texts()[:2]==original_order[:2][::-1]
    page.reload()
    page.locator('[data-tab=plans]').click()
    expand_workout(page)
    page.locator('#session-order summary').click()
    assert order.all_inner_texts()[:2]==original_order[:2][::-1]
    page.locator('[data-action=session-move][data-index="1"][data-step="-1"]').click()
    assert order.all_inner_texts()==original_order
    action('superset-toggle')
    action('biset-pair')
    for index in (0,1):
        card=page.locator('.is-superset').nth(index)
        card.locator('input[data-field=load]').first.fill('20')
        card.locator('input[data-field=reps]').first.fill('10')
        card.locator('[data-action=complete-series]').click()
        assert page.evaluate("document.activeElement.closest('[data-exercise]').dataset.exercise")==pair[index]
        assert page.locator('#focus-rest-adjust').is_visible()==bool(index)
    action('rest-skip')
    assert not page.locator('#focus-rest-adjust').is_visible()
    page.reload()
    page.locator('[data-tab=plans]').click()
    expand_workout(page)
    assert page.locator('.biset-strip').count()==2
    action('finish')
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert state()['sessions'][-1]['bisets']==[pair[::-1]]
    page.locator('[data-tab=history]').click()
    assert 'Biset A1' in page.locator('#screen').text_content()
    history=state()['sessions']
    assert page.locator('.history-share-quick [data-action=history-repeat]').is_visible()
    action('history-repeat')
    preview=page.locator('.repeat-preview')
    assert 'Biset 1' in preview.inner_text()
    preview.locator('.secondary').click()
    key='forja.academia.draft.v1'
    assert page.evaluate('k=>localStorage.getItem(k)',key) is None
    action('history-repeat')
    preview.locator('.primary').click()
    draft=page.evaluate('k=>JSON.parse(localStorage.getItem(k)).draft',key)
    assert draft['bisets']==history[-1]['bisets']
    assert all(row['load']==row['reps']==row['rir']=='' for en in draft['entries'].values() for row in en['sets'])
    page.locator('[data-tab=history]').click()
    page.locator('.history-card > summary').first.click()
    action('history-repeat')
    assert not preview.count() and state()['sessions']==history
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).draft',key)==draft
    assert not errors,errors
    page.close()
    for theme in ('dark','light'):
        page=browser.new_page(viewport={'width':320,'height':844},has_touch=True,service_workers='block')
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept('halter-unilateral-lab') if d.type=='prompt' else d.accept())
        page.route('**/*',serve)
        page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        page.goto(ORIGIN)
        page.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
        page.locator('#nav [data-tab=plans]').tap()
        page.locator('[data-action=select-plan][data-plan=C]').tap()
        page.locator('[data-action=start][data-plan=C]').tap()
        page.locator('[data-full-exercise=bulgaro]>summary').tap()
        page.locator('[data-action=enable-unilateral][data-ex=bulgaro]').tap()
        host=page.locator('[data-uni-host=bulgaro]')
        for side in ('left','right'):
            fields=host.locator('[data-u-fields='+side+']')
            fields.locator('[data-field=load]').fill('14')
            fields.locator('[data-field=result]').fill('10')
            assert not page.locator('#focus-rest-adjust').is_visible()
            host.locator('[data-u-action=confirm]').tap()
        assert page.locator('#focus-rest-adjust').is_visible()
        action('focus-toggle')
        action('focus-toggle')
        assert host.locator('[data-u-action=select]').count()==3
        host.locator('[data-u-action=select]').first.tap()
        assert host.locator('.u-values').count()==2
        assert host.locator('.set-lado-ico img:visible').count()==2
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        page.close()
    page=browser.new_page(service_workers='block')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',serve)
    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    page.goto(ORIGIN)
    action('start')
    expand_workout(page)
    page.locator('[data-action=toggle-auto-rest]').uncheck()
    action('superset-toggle')
    action('biset-pair')
    for index in (0,1):
        card=page.locator('.is-superset').nth(index)
        card.locator('input[data-field=load]').first.fill('20')
        card.locator('input[data-field=reps]').first.fill('10')
        card.locator('[data-action=complete-series]').click()
        assert not page.locator('#focus-rest-adjust').is_visible()
    assert not errors,errors
    browser.close()
    print('PASS received plan, rollback, rounds, A1/A2, rest, recovery and history')
