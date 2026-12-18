"""Inkline integration: a saved B19 completion develops Ga Tàu Gió once.

Serve dist locally: CHROMIUM_PATH=/usr/bin/chromium python3 tests/universe-inkline-browser.py
Only uses synthetic browser contexts; refuses non-local URLs and blocks network writes.
"""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/')
assert urlsplit(BASE).hostname in ('localhost', '127.0.0.1', '::1')
URL = BASE + '/?pilot=vu-tru'
KEY = 'vuontoan-pilot:vu-tru:world-1'
MISSION = 'g2.kntt.b19.field.add1'
INK = 'canvas.island-mesh[data-inkline]'
TOWN = '.voyage-town-note[data-town-phase][data-town-place=wind-station]'

PROBE = """
  (() => {
    const original = Storage.prototype.setItem;
    window.townCommits = 0;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'vuontoan-pilot:vu-tru:world-1') {
        if (window.rejectTownSave) throw new DOMException('quota', 'QuotaExceededError');
        window.townCommits++;
      }
      return original.call(this, key, value);
    };
  })();
"""


def target(page, key, value):
    return page.locator(f'[data-{key}="{value}"]')


def keyboard(locator):
    expect(locator).to_be_visible()
    locator.focus()
    expect(locator).to_be_focused()
    locator.press('Enter')


def exercise(page):
    get = lambda key, value: target(page, key, value)
    tool = lambda value: get('voyage', value).tap()
    item = lambda value: get('object-id', value).tap()
    storage = lambda: page.evaluate('k=>JSON.parse(localStorage.getItem(k))', KEY)
    open_atlas = lambda place: (tool('atlas'), get('atlas', place).tap())

    page.add_init_script(PROBE)
    page.goto(BASE)
    expect(page.locator('canvas.island-mesh')).to_be_visible()
    expect(page.locator(INK)).to_have_count(0)
    assert storage() is None

    page.goto(URL)
    expect(page.locator(INK)).to_be_visible()
    page.evaluate("window.originalMesh=document.querySelector('canvas.island-mesh')")
    get('act','trail-map').tap()
    tool('atlas')
    expect(page.locator('[data-atlas]')).to_have_count(11)
    keyboard(get('atlas','home'))
    expect(get('voyage-place','atlas:home')).to_be_visible()
    keyboard(get('object-id', 'atlas:turtle-bay'))
    expect(get('voyage-place','atlas:turtle-bay')).to_be_visible()
    item('atlas:wind-station')
    expect(get('voyage-place','atlas:wind-station')).to_be_visible()
    expect(page.locator(TOWN)).to_have_attribute('data-town-phase','ready')
    assert storage() is None

    # A touch exploration and a cancelled pointer on the 3D board are not math events.
    item('try')
    page.locator('.voyage-board').dispatch_event('pointercancel', {'pointerType':'touch'})
    expect(page.locator(TOWN)).to_have_attribute('data-town-phase','ready')
    assert storage() is None

    tool('map')
    tool('term1')
    get('board','04').tap()
    get('lesson','B19').tap()
    get('mode','guide').tap()
    get('mission',MISSION).tap()
    expect(get('field','B19')).to_be_visible()
    for _ in range(8):
        item('dock-1')
    keyboard(get('voyage','check'))
    wrong = storage()
    assert len(wrong['runs']) == 1 and wrong['runs'][0]['status'] == 'active'
    assert wrong['runs'][0]['firstCheck'] == 'incorrect' and wrong['runs'][0]['missionId'] == MISSION

    item('bind')
    checkpoint = storage()
    page.evaluate('window.rejectTownSave=true')
    tool('check')
    expect(page.locator('.voyage-status')).to_contain_text('Chưa lưu')
    assert storage() == checkpoint
    page.evaluate('window.rejectTownSave=false')
    writes = page.evaluate('window.townCommits')
    keyboard(get('voyage','check'))
    expect(get('phase','complete')).to_be_visible()
    assert page.evaluate('window.townCommits') == writes+1
    completed = storage()
    assert len(completed['runs']) == 1
    assert completed['runs'][0]['status'] == 'complete' and completed['runs'][0]['firstCheck'] == 'incorrect'
    assert completed['runs'][0]['seq'] == checkpoint['runs'][0]['seq']+1
    assert page.evaluate("originalMesh===document.querySelector('canvas.island-mesh')")
    expect(page.locator('canvas.island-mesh')).to_have_count(1)

    tool('map')
    original_progress = storage()
    open_atlas('wind-station')
    expect(get('voyage-place','atlas:wind-station')).to_be_visible()
    expect(page.locator(TOWN)).to_have_attribute('data-town-phase','scaffold')
    expect(page.locator(TOWN)).to_have_attribute('data-town-lessons','1')
    assert storage() == original_progress

    page.reload()
    # Wait for lazy checkpoint restoration, not only the early trail canvas.
    expect(page.locator(INK)).to_be_visible()
    expect(page.locator(f'[data-voyage-place="{MISSION}:guide"][data-phase=complete]')).to_be_visible()
    tool('map')
    open_atlas('wind-station')
    expect(page.locator(TOWN)).to_have_attribute('data-town-phase','scaffold')
    expect(page.locator(TOWN)).to_have_attribute('data-town-lessons','1')
    assert len(storage()['runs']) == 1 and storage()['runs'][0] == completed['runs'][0]
    assert page.evaluate('window.townCommits') == 0
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator(TOWN)).to_have_attribute('data-town-phase','scaffold')
    expect(page.locator(TOWN)).to_have_attribute('data-town-lessons','1')
    assert storage()['runs'][0] == completed['runs'][0]
    if capture := os.environ.get('INKLINE_CAPTURE'):
        page.screenshot(path=capture)


def block_nonlocal(page, errors, unauthorized):
    def route_request(route):
        req = route.request
        if not req.url.startswith(BASE+'/'):
            return route.abort()
        if req.method != 'GET' or '/api/' in req.url:
            unauthorized.append((req.method, req.url))
            return route.abort()
        return route.continue_()
    page.route('**/*', route_request)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(10000)


if __name__ == '__main__':
    engine = os.environ.get('BROWSER_ENGINE','chromium')
    assert engine in ('chromium','webkit')
    options = {'executable_path':os.environ.get(engine.upper()+'_PATH')}
    if engine == 'chromium':
        if not options['executable_path'] and Path('/usr/bin/chromium').exists():
            options['executable_path'] = '/usr/bin/chromium'
        options['args'] = ['--no-sandbox','--enable-unsafe-swiftshader']
    with sync_playwright() as pw:
        browser = getattr(pw,engine).launch(headless=True,**options)
        try:
            errors, unauthorized = [], []
            page = browser.new_page(viewport={'width':390,'height':844},has_touch=True)
            block_nonlocal(page,errors,unauthorized)
            exercise(page)
            page.close()
            page = browser.new_page(viewport={'width':320,'height':568},has_touch=True,reduced_motion='reduce')
            block_nonlocal(page,errors,unauthorized)
            page.add_init_script("""(() => {
                const fn=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(type,...args) {
                    return type.startsWith('webgl')?null:fn.call(this,type,...args);
                };
            })()""")
            page.goto(URL)
            expect(page.get_by_role('alert').filter(has_text='Chưa mở được đảo 3D')).to_be_visible()
            expect(target(page,'act','exit')).to_be_enabled()
            expect(page.locator(INK)).to_have_count(0)
            assert page.evaluate('k=>localStorage.getItem(k)',KEY) is None
            assert not errors and not unauthorized, (errors,unauthorized)
        finally:
            browser.close()
    print('PASS',engine,'Inkline opt-in, Ga Tàu Gió, quota, reload, reduced motion and WebGL fallback')
