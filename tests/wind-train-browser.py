"""Local browser regression for the opt-in in-island mission, synthetic data only."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/')
PILOT = URL + '/?pilot=ga-gio'
KEY = 'vuontoan-pilot:ga-gio:world-1'


def enter(page):
    page.goto(PILOT)
    page.locator('.island-mesh').wait_for()
    page.evaluate("window.beforeMesh=document.querySelector('.island-mesh')")
    page.locator('[data-act=wind-go]').tap()
    page.locator('[data-act=trail-interact]').tap()
    expect(page.locator('[data-wind-stage]')).to_be_visible()
    same_canvas(page)


def same_canvas(page):
    assert page.evaluate("beforeMesh.isConnected && beforeMesh===document.querySelector('.island-mesh')")
    expect(page.locator('.island-study-panel')).to_have_count(0)
    assert page.url == PILOT


def action(page, name):
    return page.locator('[data-wind="' + name + '"]')


def saved(page):
    return page.evaluate('k=>JSON.parse(localStorage.getItem(k))', KEY)


with sync_playwright() as p:
    engine = os.environ.get('BROWSER_ENGINE', 'chromium')
    assert engine in ('chromium','webkit')
    options = {'executable_path': os.environ.get(engine.upper()+'_PATH')}
    if engine == 'chromium':
        if not options['executable_path'] and os.path.exists('/usr/lib/chromium/chromium'):
            options['executable_path']='/usr/bin/chromium'
        options['args']=['--no-sandbox','--enable-unsafe-swiftshader']
    browser = getattr(p,engine).launch(headless=True,**options)
    print('Ga Tàu Gió:',engine,browser.version)
    errors = []
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(7000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
    page.goto(URL)
    expect(page.locator('.island-mesh')).to_be_visible()
    expect(page.locator('[data-act=wind-go]')).to_have_count(0)
    enter(page)
    stage = page.locator('[data-wind-stage]')
    for key in ['sound', 'music']:
        expect(action(page, key)).to_have_attribute('aria-pressed', 'false')
    expect(stage).to_have_attribute('data-loose', '7')
    action(page, 'bundle').tap()
    action(page, 'depart').tap()
    assert saved(page) is None
    action(page, 'hint').focus()
    page.keyboard.press('Tab')
    expect(action(page, 'leave')).to_be_focused()
    page.keyboard.press('Shift+Tab')
    expect(action(page, 'hint')).to_be_focused()
    page.keyboard.press('Enter')
    for i in [5, 0, 6]:
        page.locator('[data-crate="%d"]' % i).tap()
    action(page, 'bundle').tap()
    expect(stage).to_have_attribute('data-loose', '0')
    action(page, 'load').tap()
    assert saved(page)['steps'] == [5, 0, 6, 'bundle', 1]
    action(page, 'hint').focus()
    page.keyboard.press('Escape')
    expect(stage).to_have_count(0)
    same_canvas(page)
    expect(page.locator('[data-act=trail-interact]')).to_be_focused()

    enter(page)
    expect(stage).to_have_attribute('data-assisted', 'true')
    action(page, 'undo').tap()
    expect(stage).to_have_attribute('data-loose', '0')
    action(page, 'undo').tap()
    expect(stage).to_have_attribute('data-loose', '10')
    page.set_viewport_size({'width': 844, 'height': 390})
    for _ in range(5):
        action(page, 'load').press('Enter')
    expect(action(page, 'load')).to_be_disabled()
    expect(stage).to_have_attribute('data-loose', '15')
    action(page, 'bundle').tap()
    expect(stage).to_have_attribute('data-loose', '5')
    expect(stage).to_have_attribute('data-phase', 'ready')
    same_canvas(page)
    page.evaluate("""key=>{
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v) {
          if(k===key) throw new DOMException('test', 'QuotaExceededError');
          return set.call(this,k,v);
        };
    }""", KEY)
    action(page, 'depart').tap()
    expect(stage).to_have_attribute('data-phase', 'ready')
    expect(page.locator('[data-wind-note]')).to_contain_text('Chưa lưu')
    assert not saved(page)['complete']
    enter(page)
    legacy = page.evaluate("localStorage.getItem('vuontoan-v1')")
    action(page, 'depart').tap()
    expect(stage).to_have_attribute('data-phase', 'complete')
    expect(page.locator('[data-wind-note]')).to_contain_text('47 + 8 = 55')
    assert saved(page)['complete'] and saved(page)['assisted']
    assert legacy == page.evaluate("localStorage.getItem('vuontoan-v1')")
    enter(page)
    expect(stage).to_have_attribute('data-phase', 'complete')
    expect(action(page, 'depart')).to_be_disabled()
    expect(action(page, 'undo')).to_be_disabled()
    action(page, 'leave').tap()
    same_canvas(page)
    assert not errors, errors
    browser.close()
    print('PASS Ga Tàu Gió: switch, 3D continuity, keyboard, regrouping, undo, reload, assisted and quota.')
