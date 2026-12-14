"""Real root route, synthetic island and mocked postcard network only."""
import json
import os
import re
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ORIGIN = urlsplit(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
ROOT = f'{ORIGIN.scheme}://{ORIGIN.netloc}/'
KEY = 'vuontoan-v1'


def raw(page):
    return page.evaluate('(key) => localStorage.getItem(key)', KEY)


def world(page):
    return json.loads(raw(page))['island']['worlds'][1]


def parent(page):
    page.locator('[data-nav=parent]:visible').last.tap()
    gate = page.locator('.parent-gate')
    a, b = map(int, re.findall(r'\d+', gate.inner_text())[:2])
    gate.locator(f'[data-parent-answer="{a*b}"]').tap()


def build(page, cell):
    if page.locator('[data-act=trail-build]').is_visible():
        page.locator('[data-act=trail-build]').tap()
    page.locator(f'[data-cell="{cell}"]').tap()


def check(page):
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def postcard(route):
        requests.append(route.request.post_data_json)
        route.fulfill(status=201, json={'code': '012345'})

    page.route('**/api/postcards', postcard)
    page.add_init_script("""const store = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (window.simulatedFull && key === 'vuontoan-v1') {
          throw new DOMException('quota', 'QuotaExceededError');
        }
        return store.call(this,key,value);
      }""")
    page.goto(ROOT)
    page.evaluate("""async () => {
      const {fresh,KEY} = await import('./state.js');
      const {recordMission} = await import('./island.js');
      const sample = fresh();
      recordMission(sample.island,'m01',3,sample.island.rulesVersion);
      localStorage.setItem(KEY,JSON.stringify(sample));
    }""")
    page.reload()
    expect(page.locator('#creative-island')).to_have_attribute('data-view', '3d')
    original = raw(page)
    page.evaluate("window.simulatedFull = true")
    page.locator('[data-act=hud-world]').tap()
    page.locator('[data-act=world][data-world="world-2"]').tap()
    expect(page.locator('[data-act=hud-world]')).to_contain_text('Vườn trên mây')
    build(page, '7,7')
    expect(page.locator('.island-draft')).to_be_visible()
    expect(page.locator('[data-block="7,7,0"][data-face=top]')).to_be_visible()
    page.locator('[data-act=exit]').tap()
    expect(page.locator('#draft-notice')).to_contain_text('Vườn trên mây')
    page.locator('#draft-retry').tap()
    with page.expect_download() as download:
        page.locator('#draft-export').tap()
    draft = json.loads(download.value.path().read_text())['island']
    assert draft['activeWorldId'] == 'world-2'
    assert '7,7,0' in draft['worlds'][1]['voxels']
    assert raw(page) == original, 'Export may not overwrite disk'
    page.evaluate("window.simulatedFull = false")
    page.locator('#sound').tap()
    assert not world(page)['voxels'], 'Unrelated writes must not flush a failed draft'
    expect(page.locator('#draft-notice')).to_be_visible()
    page.locator('.nav [data-nav=island]').tap()
    expect(page.locator('.island-draft')).to_be_visible()
    page.evaluate("window.simulatedFull = true")
    build(page, '9,9')
    page.locator('[data-act=exit]').tap()
    parent(page)
    expect(page.locator('#postcard-world')).to_contain_text('Vườn trên mây')
    page.locator('#postcard-create').tap()
    expect(page.locator('#postcard-status')).to_contain_text('Chưa gửi')
    assert requests == []
    page.evaluate("window.simulatedFull = false")
    page.locator('#draft-retry').tap()
    expect(page.locator('#storage-note')).to_be_hidden()
    assert set(world(page)['voxels']) == {'7,7,0', '9,9,0'}
    page.locator('#postcard-create').tap()
    expect(page.locator('#postcard-status')).to_contain_text('012345')
    expect(page.locator('#postcard-status')).to_contain_text('Vườn trên mây')
    assert len(requests) == 1 and requests[0]['world']['id'] == 'world-2'
    assert 'name' not in requests[0]['world']
    assert set(requests[0]['world']['voxels']) == set(world(page)['voxels'])
    page.reload()
    expect(page.locator('[data-act=hud-world]')).to_contain_text('Vườn trên mây')
    expect(page.locator('.island-draft')).to_have_count(0)
    assert set(world(page)['voxels']) == {'7,7,0', '9,9,0'}
    assert not errors, errors


with sync_playwright() as pw:
    engine = os.environ.get('BROWSER_ENGINE', 'chromium')
    kwargs = {}
    if engine == 'chromium':
        kwargs['args'] = ['--no-sandbox', '--enable-unsafe-swiftshader']
        kwargs['executable_path'] = os.environ.get(
            'CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None
        )
    browser = getattr(pw, engine).launch(headless=True, **kwargs)
    try:
        page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, reduced_motion='reduce')
        page.set_default_timeout(6500)
        check(page)
        print('PASS: 3D quota draft, export, unrelated save, re-entry, durable retry and exact postcard target.')
    finally:
        browser.close()
