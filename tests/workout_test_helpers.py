"""Explicit UI navigation shared by legacy planned workout regressions."""
def open_fold(page, key):
    panel=page.locator(f'.workout-fold[data-workout-fold="{key}"]')
    if panel.count() and not panel.evaluate('node=>node.open'):
        panel.locator('summary').first.click()

def expand_workout(page, *, sections=True):
    # The regression is about exercise behavior rather than the collapsed state.
    # Open the public UI; never mutate localStorage or force hidden controls.
    button=page.locator('[data-action="full-expand"]')
    if button.count():
        if button.get_attribute('aria-pressed')!='true':
            button.click()
        for panel in page.locator('.full-exercise-fold:not([open])').all():
            panel.locator('summary').first.click()
        if sections:
            for key in ('adjust','analysis','finish'):
                open_fold(page,key)
