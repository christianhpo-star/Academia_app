"""Optional cardio minutes alongside a workout, with isolated synthetic data.

Checks the visible form, draft recovery, saved history and backup round trip.
Cardio durations must not create strength sets or alter the color scale. Stair activity is outlined independently.
"""
from workout_test_helpers import confirm_workout_finish
import json
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

from smoke_muscle_history import ROOT, KEY, DRAFT_KEY, TODAY, SCRIPTS, open_app, snapshot
from smoke_abdomen import make_seed, state_of, start_plan, assert_width
from workout_test_helpers import expand_workout


def strength_set(page):
    exercise = page.locator('[data-exercise="pulley-aberto"]')
    exercise.locator('[data-field="load"]').first.fill('30')
    exercise.locator('[data-field="reps"]').first.fill('10')
    exercise.locator('[data-field="rir"]').first.fill('2')
    exercise.locator('[data-action="complete-series"]').click()
    return exercise


def minutes(page, index):
    return page.locator(f'[data-cardio-field="minutes"][data-cardio-index="{index}"]')


def modality(page, index):
    return page.locator(f'[data-cardio-field="type"][data-cardio-index="{index}"]')


def add_row(page, kind, value=None):
    page.locator('[data-action="cardio-add"]').click()
    index = page.locator('[data-cardio-field="type"]').count() - 1
    modality(page, index).select_option(kind)
    if value is not None:
        minutes(page, index).fill(value)
    return index


def open_cardio(page):
    page.locator('[data-action="focus-cardio"]:visible').first.click()
    assert page.locator('#focus-cardio-dialog').is_visible()


def close_cardio(page):
    page.locator('.focus-cardio-dismiss').click()


def review_text(page):
    return page.locator('[data-cardio-preview]').inner_text()


def check_optional(context, seed, errors):
    page = open_app(context, seed, errors)
    start_plan(page, 'A')
    assert not page.locator('#focus-cardio-dialog').count()
    assert 'cardio' not in json.loads(snapshot(page)[DRAFT_KEY])['draft']
    strength_set(page)
    page.locator('[data-action="finish"]').click()
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    saved = state_of(page)['sessions']
    assert len(saved) == 1 and 'cardio' not in saved[0]
    page.locator('.history-card > summary').first.click()
    assert page.locator('.cardio-history').count() == 0
    page.close()

    # Selecting the optional form alone must not invent activity or a workout.
    page = open_app(context, seed, errors)
    start_plan(page, 'A')
    open_cardio(page)
    add_row(page, 'esteira', '10')
    close_cardio(page)
    page.locator('[data-action="finish"]').click()
    assert page.locator('#finish-confirm[open]').count() == 0
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert state_of(page)['sessions'] == []
    open_cardio(page)
    assert DRAFT_KEY in snapshot(page)
    minutes(page, 0).fill('')
    close_cardio(page)
    strength_set(page)
    page.locator('[data-action="finish"]').click()
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert len(state_of(page)['sessions']) == 1
    assert 'cardio' not in state_of(page)['sessions'][0]
    page.close()


def check_cardio(context, seed, errors, folder):
    page = open_app(context, seed, errors)
    start_plan(page, 'A')
    strength_set(page)
    original_entries = json.loads(snapshot(page)[DRAFT_KEY])['draft']['entries']
    open_cardio(page)
    assert add_row(page, 'esteira', '10') == 0
    distance=page.locator('#cardio-distance-0')
    assert distance.is_visible()
    distance.fill('1.2')
    assert page.locator('[data-treadmill-speed="0"]').inner_text()=='7,2 km/h'
    minutes(page,0).fill('12')
    assert page.locator('[data-treadmill-speed="0"]').inner_text()=='6 km/h'
    minutes(page,0).fill('10')
    assert add_row(page, 'escada', '8') == 1
    assert modality(page, 1).locator('option[value="esteira"]').is_disabled()
    speed=page.locator('[data-cardio-field="avgSpeed"][data-cardio-index="1"]')
    speed_unit=page.locator('[data-cardio-field="speedUnit"][data-cardio-index="1"]')
    assert speed.is_visible() and speed_unit.is_visible()
    assert not page.locator('[data-cardio-pace-index="0"]').is_visible()
    speed_unit.select_option('machine_level')
    assert speed.get_attribute('max') == '99'
    speed.fill('7')
    assert 'nível 7 (máquina)' in review_text(page)
    speed_unit.select_option('steps_min')
    assert speed.get_attribute('max') == '240'
    speed.fill('57.5')
    assert '57,5 degraus/min' in review_text(page)
    first_choice = modality(page, 0)
    first_choice.focus()
    first_choice.select_option('eliptico')
    assert not distance.is_visible()
    assert first_choice.evaluate('node => document.activeElement === node')
    assert modality(page, 1).locator('option[value="eliptico"]').is_disabled()
    assert modality(page, 1).locator('option[value="esteira"]').is_enabled()
    first_choice.select_option('esteira')
    assert distance.is_visible() and distance.input_value()=='1.2'
    assert first_choice.evaluate('node => document.activeElement === node')
    assert modality(page, 1).locator('option[value="esteira"]').is_disabled()
    assert modality(page, 1).locator('option[value="eliptico"]').is_enabled()
    assert minutes(page, 0).input_value() == '10'
    assert add_row(page, 'bicicleta', '0') == 2
    assert add_row(page, 'eliptico') == 3
    assert page.locator('[data-cardio-field="minutes"][required]').count() == 0
    assert page.locator('.cardio-total').inner_text() == '18 min'
    assert 'Esteira · 10 min · 1,2 km · 7,2 km/h + Escada · 8 min' in review_text(page)
    assert '1 série efetiva registrada' in page.locator('.focus-progress-label').inner_text()
    assert json.loads(snapshot(page)[DRAFT_KEY])['draft']['entries'] == original_entries
    for invalid in ('-1', '301'):
        minutes(page, 0).fill(invalid)
        close_cardio(page)
        page.locator('[data-action="finish"]').click()
        assert page.locator('#finish-confirm[open]').count() == 0
        if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
        assert state_of(page)['sessions'] == []
        open_cardio(page)
        assert DRAFT_KEY in snapshot(page)
        assert 'entre 0 e 300' in page.locator('#toast').inner_text()
    minutes(page, 0).fill('10')
    speed.fill('241')
    close_cardio(page)
    page.locator('[data-action="finish"]').click()
    assert page.locator('#finish-confirm[open]').count() == 0
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert state_of(page)['sessions'] == []
    assert 'velocidade média da escada' in page.locator('#toast').inner_text()
    open_cardio(page)
    speed.fill('57.5')
    distance.fill('1200')
    close_cardio(page)
    page.locator('[data-action="finish"]').click()
    assert page.locator('#finish-confirm[open]').count() == 0
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert state_of(page)['sessions']==[]
    assert 'distância da esteira' in page.locator('#toast').inner_text()
    open_cardio(page)
    distance.fill('1.2')

    saved_draft = snapshot(page)
    page.close()
    page = open_app(context, saved_draft, errors)
    assert snapshot(page) == saved_draft, 'Recovering a cardio draft must not rewrite it'
    panel = page.locator('.session-cardio')
    assert not page.locator('#focus-cardio-dialog').count()
    expand_workout(page)
    open_cardio(page)
    assert snapshot(page) == saved_draft, 'Opening collapsed controls must not rewrite storage'
    for index, kind, value in ((0, 'esteira', '10'), (1, 'escada', '8'), (2, 'bicicleta', '0'), (3, 'eliptico', '')):
        assert modality(page, index).input_value() == kind
        assert minutes(page, index).input_value() == value
    assert json.loads(snapshot(page)[DRAFT_KEY])['draft']['entries']['pulley-aberto']['sets'][0]['reps'] == '10'
    assert page.locator('#cardio-distance-0').input_value()=='1.2'
    assert page.locator('[data-treadmill-speed="0"]').inner_text()=='7,2 km/h'
    assert page.locator('[data-cardio-field="avgSpeed"][data-cardio-index="1"]').input_value() == '57.5'
    assert page.locator('[data-cardio-field="speedUnit"][data-cardio-index="1"]').input_value() == 'steps_min'
    for width in (320, 390, 412):
        page.set_viewport_size({'width': width, 'height': 900})
        assert_width(page, panel)
        for field in panel.locator('input:visible, select:visible, button:visible').all():
            box = field.bounding_box()
            assert box and box['x'] >= -1 and box['x'] + box['width'] <= width + 1, box
        panel.screenshot(path=str(folder / f'cardio-form-{width}.png'))

    # Removing a row changes only cardio, while preserving other durations.
    page.locator('[data-action="cardio-remove"][data-index="3"]').click()
    assert page.locator('[data-cardio-field="type"]').count() == 3
    assert minutes(page, 0).input_value() == '10'
    assert minutes(page, 1).input_value() == '8'
    assert json.loads(snapshot(page)[DRAFT_KEY])['draft']['entries'] == original_entries
    close_cardio(page)
    page.locator('[data-action="finish"]').click()
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    state = state_of(page)
    assert len(state['sessions']) == 1
    saved = state['sessions'][0]
    assert saved['cardio'] == [{'type': 'esteira', 'minutes': 10, 'distanceKm': 1.2}, {'type': 'escada', 'minutes': 8, 'avgSpeed': 57.5, 'speedUnit': 'steps_min'}]
    assert len(saved['entries']) == 1 and len(saved['entries'][0]['sets']) == 1
    assert saved['entries'][0]['sets'][0]['load'] == 30
    assert DRAFT_KEY not in snapshot(page)
    assert page.evaluate("""today => {
      const state = JSON.parse(window.__testStorage['forja.academia.v1']);
      const plain = state.sessions.map(session => {const copy = {...session}; delete copy.cardio; return copy;});
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      return same(ForjaDose.volume({strengthSessions:state.sessions, today}),
                  ForjaDose.volume({strengthSessions:plain, today})) &&
        same(ForjaMuscleHistory.analyze({strengthSessions:state.sessions, today, days:7}).regions,
             ForjaMuscleHistory.analyze({strengthSessions:plain, today, days:7}).regions) &&
        ForjaMuscleHistory.analyze({strengthSessions:state.sessions, today, days:7}).stair.minutes===8 &&
        same(AcademiaEngine.groupStrength(state.exercises,state.sessions),
             AcademiaEngine.groupStrength(state.exercises,plain));
    }""", TODAY.isoformat()), 'Cardio changed muscle distribution or strength estimates'
    page.locator('.history-card > summary').first.click()
    history = page.locator('.cardio-history')
    assert 'Cardio · 18 min' in history.inner_text()
    assert history.locator('li').count() == 2
    assert 'Esteira' in history.inner_text() and '10 min' in history.inner_text()
    assert 'Escada' in history.inner_text() and '8 min' in history.inner_text()
    assert '57,5 degraus/min' in history.inner_text()
    assert '1,2 km · 7,2 km/h' in history.inner_text()
    for width in (320, 390, 412):
        page.set_viewport_size({'width': width, 'height': 900})
        assert_width(page, page.locator('.history-card').first)
        page.locator('.history-card').first.screenshot(path=str(folder / f'cardio-history-{width}.png'))

    page.locator('#nav [data-tab="progress"]').click()
    page.locator('[data-action="evo-view"][data-view="training"]').click()
    if not page.locator('#evo-treadmill').is_visible():
        page.locator('.evo-demand:has(.evo-cond-tabs) > summary').click()
    treadmill=page.locator('#evo-treadmill')
    assert '7,2' in treadmill.inner_text() and '1,2' in treadmill.inner_text()
    assert treadmill.locator('[data-treadmill-metric]').count()==2
    treadmill.locator('[data-kind="cardio"][data-days="7"]').click()
    assert treadmill.locator('[data-kind="cardio"][data-days="7"]').get_attribute('aria-pressed')=='true'
    if not page.locator('.muscle-map-card').is_visible():
        page.locator('.evo-demand > summary:has-text("Mapa muscular")').click()
    card=page.locator('.muscle-map-card')
    # The compact map keeps minutes visible and puts detailed cadence in the
    # interpretation disclosure. Verify both surfaces and the qualitative key.
    legend=card.locator('.muscle-map-activity-legend')
    assert legend.is_visible()
    assert 'Escada' in legend.inner_text() and '8 min' in legend.inner_text()
    assert 'participação provável, não séries' in legend.inner_text()
    method=card.locator('.muscle-map-method')
    assert not method.evaluate('node => node.open')
    method.locator('summary').click()
    stair=method.locator('.muscle-map-stair-summary')
    assert stair.is_visible()
    assert 'Escada:' in stair.inner_text() and '8 min' in stair.inner_text()
    assert '57,5 degraus/min' in stair.inner_text()
    assert 'participação provável, não séries' in stair.inner_text()
    method.locator('summary').click()
    assert not method.evaluate('node => node.open')
    quad=card.locator('svg [data-muscle-region="quadriceps"]')
    assert quad.get_attribute('data-stair-cardio') == 'true'
    assert quad.get_attribute('data-total') == '0'
    assert quad.get_attribute('data-level') == '0'
    quad.focus()
    quad.press('Enter')
    assert 'Escada · atividade complementar' in card.locator('#muscle-map-detail').inner_text()
    page.locator('.top-settings').click()
    page.locator('[data-pref="data"]:visible').click()
    with page.expect_download() as download_info:
        page.locator('[data-action="export-json"]').click()
    exported = json.loads(Path(download_info.value.path()).read_text(encoding='utf-8'))
    assert exported['sessions'] == state['sessions']
    page.close()
    restored = open_app(context, {}, errors)
    for _ in range(2):
        restored.locator('.top-settings').click()
        restored.once('dialog', lambda dialog: dialog.accept())
        restored.locator('#import-file').set_input_files({
            'name': 'forja-synthetic-cardio-backup.json', 'mimeType': 'application/json',
            'buffer': json.dumps(exported, ensure_ascii=False).encode('utf-8'),
        })
        restored.wait_for_function("document.getElementById('import-file').value === ''", timeout=10000)
        assert state_of(restored)['sessions'] == state['sessions']
    stable = snapshot(restored)
    restored.close()
    restored = open_app(context, stable, errors)
    assert state_of(restored)['sessions'] == state['sessions']
    restored.locator('#nav [data-tab="history"]').click()
    restored.locator('.history-card > summary').first.click()
    assert '18 min' in restored.locator('.cardio-history').inner_text()
    restored.locator('.lift-options > summary').first.click()
    restored.locator('.lift-options [data-action="history-edit"]').first.click()
    assert restored.get_by_role('heading',name='Editar treino').count()==1
    original=state_of(restored)
    from datetime import timedelta
    corrected=(TODAY-timedelta(days=1)).isoformat()
    restored.locator('#free-day').fill(corrected)
    restored.locator('#free-day').dispatch_event('change')
    if not restored.locator('[data-free-exercise="pulley-aberto"] [data-field="load"]').count():
        restored.locator('[data-free-exercise="pulley-aberto"] [data-action="open-series"]').first.click()
    restored.locator('[data-free-exercise="pulley-aberto"] [data-field="load"]').first.fill('32')
    restored.locator('[data-free-exercise="pulley-aberto"] [data-field="reps"]').first.fill('11')
    restored.locator('#cardio-distance-0').fill('1.4')
    assert state_of(restored)==original
    restored.get_by_role('button',name='Salvar alterações').click()
    corrected_state=state_of(restored)
    assert len(corrected_state['sessions'])==1
    row=corrected_state['sessions'][0]
    assert row['id']==saved['id'] and row['planId']==saved['planId']
    assert row['day']==corrected and row['timestamp']!=saved['timestamp']
    assert row['entries'][0]['sets'][0]['load']==32
    assert row['entries'][0]['sets'][0]['reps']==11
    assert row['cardio'][0]['distanceKm']==1.4
    assert row['plannedIds']==saved['plannedIds'] and row['skipped']==saved['skipped']
    assert corrected_state['exercises']==original['exercises']
    assert restored.evaluate("s=>AcademiaEngine.pendingWorkouts(s.sessions).completed",corrected_state)==['A']
    restored.locator('#nav [data-tab="progress"]').click()
    restored.locator('[data-action="evo-view"][data-view="training"]').click()
    if not restored.locator('#evo-treadmill').is_visible():
        restored.locator('.evo-demand:has(.evo-cond-tabs) > summary').click()
    assert '8,4' in restored.locator('#evo-treadmill').inner_text()
    restored.close()


def main():
    assert 'cardio.js' in SCRIPTS
    folder = ROOT / 'screenshots'
    folder.mkdir(exist_ok=True)
    errors = []
    with sync_playwright() as playwright:
        executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        options = {'headless': True, 'args': ['--no-sandbox']}
        if executable:
            options['executable_path'] = executable
        browser = playwright.chromium.launch(**options)
        context = browser.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR',
                                      timezone_id='America/Sao_Paulo', has_touch=True)
        seed = make_seed(context, errors)
        check_optional(context, seed, errors)
        check_cardio(context, seed, errors, folder)
        assert not errors, errors
        browser.close()
    print('PASS cardio: optional stair speed/unit, minutes, validation, historical/backup preservation, distinct stair-map outline and unchanged resistance scores at 320/390/412px')


if __name__ == '__main__':
    main()
