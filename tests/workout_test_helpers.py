"""Explicit UI navigation shared by legacy planned workout regressions."""
def open_fold(page, key):
    panel=page.locator(f'.workout-fold[data-workout-fold="{key}"]')
    assert panel.count() == 1, f'Missing workout section: {key}'
    if not panel.evaluate('node=>node.open'):
        panel.locator('summary').first.click()
    assert panel.evaluate('node=>node.open'), f'Workout section did not open: {key}'

def expand_workout(page, *, sections=True):
    # The regression is about exercise behavior rather than the collapsed state.
    # Open the public UI; never mutate localStorage or force hidden controls.
    button=page.locator('[data-action="full-expand"]')
    if button.count():
        if button.get_attribute('aria-pressed')!='true':
            button.click()
        # Iterate a stable collection: opening an item must not change the
        # selector used by later locators (unlike :not([open])).
        panels=page.locator('.full-exercise-fold')
        for panel in panels.all():
            if not panel.evaluate('node=>node.open'):
                panel.locator('summary').first.click()
            assert panel.evaluate('node=>node.open')
            assert panel.locator('.exercise-card').is_visible()
        if sections:
            for key in ('adjust','finish'):
                if key=='finish' and page.locator('[data-action="finish"]:visible').count()==1:
                    continue
                open_fold(page,key)

def confirm_workout_finish(page):
    """Require the save dialog on valid new workouts, after the double-tap guard."""
    dialog = page.locator('#finish-confirm[open]')
    dialog.wait_for(state='visible', timeout=3000)
    page.wait_for_timeout(300)
    dialog.locator('[data-finish-confirm]').click()
    dialog.wait_for(state='detached', timeout=3000)
