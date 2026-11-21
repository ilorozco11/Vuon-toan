"""Browser smoke test. Run with the app served at http://localhost:4173 and Playwright installed."""
import os
from playwright.sync_api import sync_playwright


def island(page):
    page.goto(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
    page.locator('[data-nav=island]').first.evaluate('(e) => e.click()')
    assert page.locator('#creative-stage').is_visible()


def session(page):
    return page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.session?.islandMission).session')


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None), args=['--no-sandbox'])
    for width, height in [(360, 640), (390, 844), (844, 390), (768, 1024), (1024, 768), (1440, 900)]:
        page = browser.new_page(viewport={'width': width, 'height': height})
        island(page)
        rect = page.locator('#creative-stage').bounding_box()
        assert rect['width'] == width and rect['height'] == height
        for selector in ['.island-hotbar', '.island-hud-top']:
            r = page.locator(selector).bounding_box()
            assert r['x'] >= 0 and r['y'] >= 0 and r['x'] + r['width'] <= width and r['y'] + r['height'] <= height
        page.locator('[data-act=hud-inventory]').first.click()
        assert page.locator('.creative-palette').is_visible()
        page.locator('[data-act=hud-inventory]').first.click()
        page.close()

    page = browser.new_page(viewport={'width': 390, 'height': 844})
    island(page)
    page.locator('[data-act=hud-camera]').click()
    page.locator('[data-act=zoom-in]').click()
    saved_camera = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island.worlds[0].camera')
    page.locator('[data-act=mission]').first.click()
    assert page.locator('.island-study-panel').is_visible()
    page.locator('[data-nav=island][aria-label]').last.click()
    page.locator('[data-act=mission]').first.click()
    assert session(page)['index'] == 0
    for _ in range(3):
        current = session(page)
        question = current['questions'][current['index']]
        page.locator('[data-answer="%d"]' % question['choices'].index(question['answer'])).click()
        page.locator('#next').click()
    assert page.locator('#island-build').is_visible()
    page.locator('#island-build').click()
    assert page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island.worlds[0].camera') == saved_camera
    page.locator('[data-act=hud-close-help]').first.click()
    page.locator('[data-act=hud-menu]').first.click()
    page.locator('[data-act=hud-help]').click()
    assert page.locator('[role=dialog]').is_visible()
    page.locator('[data-act=hud-close-help]').first.click()
    page.locator('[data-act=hud-camera]').click()
    page.locator('[data-act=camera-home]').click()
    page.locator('[data-cell="7,7"]').click()
    saved = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island')
    assert saved['worlds'][0]['voxels']['7,7,0']['material'] == 'grass'
    page.locator('[data-block="7,7,0"][data-face=top]').click()
    page.locator('[data-cell="10,10"]').click()
    saved = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island')
    assert '10,10,0' in saved['worlds'][0]['voxels'] and '10,10,1' not in saved['worlds'][0]['voxels']
    page.locator('[data-act=undo]').click()
    page.locator('[data-act=undo]').click()
    page.locator('[data-act=undo]').click()
    saved = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island')
    assert '7,7,0' not in saved['worlds'][0]['voxels']
    page.set_viewport_size({'width': 360, 'height': 640})
    page.locator('[data-act=redo]').click()
    saved = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island')
    assert '7,7,0' in saved['worlds'][0]['voxels']
    page.locator('.island-hotbar [data-act=hud-inventory]').first.click()
    assert page.locator('.creative-advanced [data-tool=link]').is_visible()
    page.locator('.creative-advanced [data-tool=link]').click()
    browser.close()
print('Island HUD browser smoke test passed')
