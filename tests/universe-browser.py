"""E02: real taps, keyboard input, speculative navigation and recovery. Synthetic profiles only."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/') + '/?pilot=vu-tru'
KEY = 'vuontoan-pilot:vu-tru:world-1'
BRIDGE, BAY, TRAIN = 'cloud-bridge', 'turtle-bay', 'wind-station'


def journal(page):
    return page.evaluate('key => JSON.parse(localStorage.getItem(key))', KEY)


def same_stage(page, place):
    expect(page.locator('[data-voyage-place=' + place + ']')).to_be_visible()
    expect(page.locator('.island-study-panel')).to_have_count(0)
    assert page.url == URL
    assert page.evaluate("""() => window.mesh.isConnected && window.mesh === document.querySelector('.island-mesh')
        && document.querySelectorAll('.island-mesh').length === 1
        && window.stage === document.querySelector('#creative-stage')""")


def exercise(page):
    click = lambda name: page.locator('[data-voyage=' + name + ']').tap()
    touch = lambda name: page.locator('[data-object-id=' + name + ']').tap()
    route = lambda place: page.locator('.voyage-routes [data-route-to=' + place + ']').tap()
    mark = """() => {window.mesh=document.querySelector('.island-mesh');
        window.stage=document.querySelector('#creative-stage')}"""
    page.add_init_script("""(() => {
      window.pulse = [];
      const every = window.setInterval;
      window.setInterval = function(fn,ms,...args) {
        if (ms===5000) window.pulse.push(fn);
        return every(fn,ms,...args);
      };
      const original = Storage.prototype.setItem;
      window.commits = 0;
      Storage.prototype.setItem = function(key, value) {
        if(key.startsWith('vuontoan-pilot:vu-tru:')){
          if(window.simulateQuota) throw new DOMException('quota', 'QuotaExceededError');
          window.commits++;
        }
        return original.call(this,key,value);
      };
    })()""")
    page.goto(URL)
    page.locator('.island-mesh').wait_for()
    page.evaluate(mark)
    page.locator('[data-act=trail-map]').tap()
    route(BAY)
    same_stage(page, BAY)
    touch('turtle')
    touch('stone-2')
    click('check')
    click('hint')
    page.reload()
    page.locator('[data-voyage-place=turtle-bay]').wait_for()
    page.evaluate(mark)
    expect(page.locator('.voyage-status')).to_contain_text('Lùi')
    click('undo')
    touch('stone-4')
    page.evaluate('window.simulateQuota=true')
    click('check')
    expect(page.locator('.voyage-status')).to_contain_text('Chưa lưu')
    assert journal(page)['runs'][0]['status'] == 'active'
    click('home')
    click('keep')
    assert journal(page)['location']['placeId'] == BAY
    page.evaluate('window.simulateQuota=false')
    page.locator('[data-act=trail-map]').tap()
    route(BAY)
    same_stage(page, BAY)
    check = page.locator('[data-voyage=check]').bounding_box()
    n = page.evaluate('window.commits')
    page.mouse.dblclick(check['x']+check['width']/2,check['y']+check['height']/2)
    expect(page.locator('[data-phase=complete]')).to_be_visible()
    same_stage(page, BAY)
    assert page.evaluate('window.commits') == n+1
    run = journal(page)['runs'][0]
    assert run['status'] == 'complete' and run['firstCheck'] == 'incorrect' and run['maxHint'] == 1

    click('map')
    before = journal(page)
    page.route('**/universe/station-view.js*',lambda r:r.abort(),times=1)
    route(TRAIN)
    expect(page.locator('[data-voyage=retry]')).to_be_visible()
    assert journal(page) == before
    click('retry')
    same_stage(page, TRAIN)
    touch('crate-4')
    checkpoint = journal(page)
    page.evaluate('for(let i=0;i<180;i++)for(const f of window.pulse) f()')
    expect(page.locator('#rest-save')).to_be_visible()
    page.locator('#rest-later').tap()
    expect(page.locator('#rest-later')).not_to_be_visible()
    assert journal(page) == checkpoint
    click('map')
    route(BRIDGE)
    same_stage(page, BRIDGE)
    page.set_viewport_size({'width':640,'height':360})
    page.wait_for_function("""() => {
        const targets = [...document.querySelectorAll('[data-object-id]')];
        return targets.length===4 && targets.every(el => {
            const r=el.getBoundingClientRect();
            return Math.min(r.width,r.height)>=48 &&
                   document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
        });
    }""")
    touch('plank-0')
    click('left')
    touch('plank-1')
    expect(page.locator('.voyage-status')).to_contain_text('chồng')
    click('check')
    click('undo')
    touch('plank-1')
    click('check')
    expect(page.locator('.voyage-status')).to_contain_text('3 + 5 = 8')
    click('map')
    route(TRAIN)
    same_stage(page, TRAIN)
    expect(page.locator('[data-object-id=crate-4]')).to_have_count(0)
    for i in range(7):
        page.locator('[data-voyage=move]').press('Enter')
        if i == 1:
            page.locator('[data-voyage=bundle]').press('Enter')
    page.locator('[data-voyage=check]').press('Enter')
    expect(page.locator('.voyage-status')).to_contain_text('47 + 8 = 55')
    page.keyboard.press('Escape')
    expect(page.locator('[data-act=voyage-go]')).to_be_visible()
    expect(page.locator('.trail-message')).to_contain_text('ba việc')
    assert [r['status'] for r in journal(page)['runs']] == ['complete']*3
    assert journal(page)['location']['placeId'] == 'home'
    assert page.evaluate('window.mesh.isConnected')


with sync_playwright() as p:
    engine = os.environ.get('BROWSER_ENGINE','chromium')
    opts = {'executable_path':p.webkit.executable_path} if engine == 'webkit' else dict(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/lib/chromium/chromium') else None),
        args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    browser = getattr(p,engine).launch(headless=True,**opts)
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(6500)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
    exercise(page)
    assert errors == [], errors
    browser.close()
    print('PASS P1: one island, three destinations, retries, persistence and physical controls',engine)
