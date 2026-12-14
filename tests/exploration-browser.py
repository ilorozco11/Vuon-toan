"""Explore with a v12 save, resume an untouched puzzle, then build with the reward."""
import os
from playwright.sync_api import sync_playwright

BASE = os.environ['BASE_URL']
KEY = 'vuontoan-v1'


def data(page):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', KEY)


def enter_island(page):
    page.locator('[data-nav=island]').first.evaluate('(button) => button.click()')
    page.locator('#creative-stage').wait_for()


def solve_activity(page, fail_save=False):
    session = data(page)['session']
    q = session['questions'][session['index']]
    board = page.locator('.exploration-activity')
    d = q['data']
    if d['mode'] == 'load':
        interaction = session.get('interaction') or {}
        next_token = len(interaction.get('selected', []))
        for i in range(len(d['labels'])):
            board.locator(f'[data-action=bin][data-value="{i}"]').click()
            existing = interaction.get('counts', [])
            remaining = int(q['answer']) - (existing[i] if i < len(existing) else 0)
            for _ in range(remaining):
                board.locator(f'[data-action=choose][data-value="{next_token}"]').click()
                next_token += 1
    else:
        board.locator(f'[data-action=choose][data-value="{d["labels"].index(q["answer"])}"]').click()
    page.locator('#activity-check').click()
    if fail_save:
        saved = data(page)
        page.evaluate("""() => {
          window.explorationSetItem = Storage.prototype.setItem;
          Storage.prototype.setItem = () => {throw new DOMException('Quota', 'QuotaExceededError')};
        }""")
        page.locator('#next').click()
        assert data(page) == saved
        assert page.locator('.exp-result').count() == 0
        assert page.locator('#storage-note').is_visible()
        page.evaluate('() => {Storage.prototype.setItem = window.explorationSetItem}')
    page.locator('#next').click()


engine = os.environ.get('BROWSER_ENGINE', 'chromium')
with sync_playwright() as p:
    browser = (p.webkit.launch(headless=True) if engine == 'webkit' else
               p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH',
                   '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None), args=['--no-sandbox','--enable-unsafe-swiftshader']))
    page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE)
    page.evaluate("""async key => {
      const {fresh}=await import('/state.js');
      const s=fresh();
      s.version=12;
      s.island.activeWorldId='world-2';
      s.island.worlds[1].camera.rotation=1;
      localStorage.setItem(key,JSON.stringify(s));
    }""", KEY)
    page.reload()
    enter_island(page)
    page.locator('[data-act=hud-missions]').tap()
    assert page.locator('.exp-place:disabled').count() == 6
    page.locator('.expedition [data-mission=m01]').tap()
    for step in range(9):
        if step in (3,6): page.locator("#island-replay").tap()
        s = data(page)['session']
        q = s['questions'][s['index']]
        page.locator(f'[data-answer="{q["choices"].index(q["answer"])}"]').tap()
        page.locator('#next').tap()
    page.locator('#island-build').tap()
    page.locator('[data-act=hud-close-help]').first.tap()
    page.locator('[data-act=hud-missions]').tap()
    assert page.locator('.exp-place:enabled').count() == 6
    page.locator('[data-region=turtle-bay]').press('Enter')
    for i in range(1,5):
        page.locator(f'[data-mission=turtle-bay-{i}]').click()
        if i == 1:
            page.locator('.exploration-activity [data-action=choose]').first.press('Enter')
            before = data(page)['session']
            assert before['interaction']['selected'] == [0]
            page.reload()
            enter_island(page)
            page.locator('[data-act=hud-missions]').click()
            page.locator('.exp-invitation [data-mission=turtle-bay-1]').click()
            after = data(page)['session']
            assert before['questions'] == after['questions'] and before['interaction'] == after['interaction']
            page.set_viewport_size({'width':844,'height':390})
            assert page.locator('.island-study-panel').evaluate('(el)=>el.scrollWidth <= el.clientWidth')
        for attempt in range(3):
            solve_activity(page, fail_save=(i == 4 and attempt == 2))
        if i < 4:
            page.locator('#exp-return').click()
            assert page.locator('.exp-region-header').inner_text().find(f'{i}/4') >= 0
        else:
            assert 'Tượng Rùa' in page.locator('.exp-result').inner_text()
            page.locator('#island-build').click()
    page.set_viewport_size({'width':390,'height':844})
    island = data(page)['island']
    assert island['activeWorldId'] == 'world-2' and island['worlds'][1]['camera']['rotation'] == 1
    page.locator('[data-cell="7,7"]').click()
    assert data(page)['island']['worlds'][1]['objects'][0]['kind'] == 'gift-turtle-bay'
    page.locator('[data-act=undo]').click()
    assert not data(page)['island']['worlds'][1]['objects']

    page.evaluate("""async key => {
      const s=JSON.parse(localStorage.getItem(key));
      const {EXPLORATION_MISSIONS, recordExploration} = await import('/island-exploration.js');
      for (const m of EXPLORATION_MISSIONS) if (!s.island.exploration[m.id]?.completed) recordExploration(s.island,m.id,2);
      localStorage.setItem(key,JSON.stringify(s));
    }""", KEY)
    page.reload()
    enter_island(page)
    page.locator('[data-act=hud-missions]').click()
    page.locator('[data-act=exp-beacon]').click()
    assert data(page)['island']['beacon'] is True
    assert page.locator('.exp-fleet i').count() == 6
    assert page.locator('.exp-fleet i').first.evaluate('(el)=>getComputedStyle(el).animationName') == 'none'
    assert 'Hải Âu' in page.locator('.exp-invitation').inner_text()
    assert not errors, errors
    browser.close()
print(f'Exploration ran end-to-end in {engine}')
