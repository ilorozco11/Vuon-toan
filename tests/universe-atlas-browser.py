"""Public entry and two flags, local simulated saves. Never contact a production endpoint."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/')
assert urlsplit(URL).hostname in ('127.0.0.1', 'localhost', '::1')
PILOT = URL+'/?pilot=vu-tru'
KEY = 'vuontoan-pilot:vu-tru:world-1'


def exercise(page):
    def button(name, value):
        prefix='.voyage-routes ' if name=='route-to' else ''
        return page.locator(f'{prefix}[data-{name}="{value}"]')

    def key(name, value):
        item = button(name, value)
        expect(item).to_be_enabled()
        item.focus()
        expect(item).to_be_focused()
        page.keyboard.press('Enter')

    def tap(name, value):
        button(name, value).tap()

    def stored():
        return page.evaluate("k=>localStorage.getItem(k)", KEY)

    def same(place):
        expect(button('voyage-place', place)).to_be_visible()
        expect(page.locator('.voyage-shade')).not_to_be_visible()
        assert page.url == PILOT
        assert page.evaluate("""() => window.island.isConnected &&
          window.island === document.querySelector('.island-mesh') &&
          document.querySelectorAll('.island-mesh').length===1 &&
          !document.querySelector('.island-study-panel')""")

    for query in ('', 'pilot=unknown', 'pilot=vu-tru&pilot=ga-gio'):
        page.goto(URL+'/?'+query)
        expect(page.locator('.island-mesh')).to_be_visible()
        expect(page.locator('[data-act=wind-go],[data-act=voyage-go],[data-voyage-place]')).to_have_count(0)
        assert stored() is None
    # Local speech only. The synthetic synth deliberately puts a remote
    # Vietnamese voice first. Never pass a real recording to the browser.
    page.add_init_script("""(() => {
        const lines=window.lines=[];
        Object.defineProperty(window,'speechSynthesis',{value:{
          getVoices:()=>(window.remoteOnly?[false]:[false,true]).map(localService=>({lang:'vi-VN',localService})),
          cancel(){}, speak(line){lines.push(line)}
        }});
        Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
          constructor(text){this.text=text}
        }});
        window.AudioContext=class {
          resume(){ window.paused=false; return Promise.resolve(); }
          suspend(){ window.paused=true; return Promise.resolve(); }
          close(){return Promise.resolve()}
        };
    })()""")
    page.goto(PILOT)
    expect(page.locator('.island-mesh')).to_be_visible()
    page.evaluate("window.island=document.querySelector('.island-mesh')")
    tap('act','trail-map')
    tap('voyage','atlas')
    expect(page.locator('[data-atlas]')).to_have_count(11)
    tap('atlas','home')
    same('atlas:home')
    # Keep visiting while offline: the atlas and its reusable board are loaded.
    # No navigation state or school reward should be created along these ports.
    page.context.set_offline(True)
    for trip in ['turtle-bay wind-station cloud-bridge home',
                 'floating-market tide-isle curious-grove home',
                 'firefly-forest light-song-cave star-observatory wind-kingdom home']:
        for i, district in enumerate(trip.split()):
            (tap if i%2 else key)('object-id','atlas:'+district)
            same('atlas:'+district)
            tap('object-id','try')
            expect(page.locator('.voyage-status')).to_contain_text('1/3')
            assert stored() is None
    page.context.set_offline(False)
    key('extra','places')
    key('atlas','tide-isle')
    # The previous harbour has an enabled Begin inside the inert dock
    # until the asynchronous trip finishes. Wait for the new controls.
    same('atlas:tide-isle')
    key('extra','begin')
    expect(button('field','B29')).to_be_visible()
    tap('voyage','hint')
    tap('voyage','hint')
    tap('voyage','map')
    tap('voyage','sound')
    key('voyage','close')
    checkpoint = stored()
    page.evaluate('window.remoteOnly=true')
    tap('voyage','read')
    assert page.evaluate('!lines.length && !paused')
    expect(page.locator('.voyage-status small')).to_be_visible()
    page.evaluate('window.remoteOnly=false')
    for _ in range(2):
        tap('voyage','read')
        expect(page.locator('.voyage-status small')).not_to_be_visible()
        assert not page.evaluate("lines.at(-1).text.includes('ngoại tuyến')")
        assert page.evaluate('paused && lines.at(-1).voice.localService')
    assert page.evaluate("lines.at(-1).text.includes('5 giờ 30 phút') && !lines.at(-1).text.includes('chia')")
    assert page.evaluate("() => {lines[0].onend();return paused}")
    assert page.evaluate("() => {lines[1].onerror();return !paused}")
    tap('voyage','map')
    tap('voyage','sound')
    key('voyage','close')
    assert stored()==checkpoint
    assert checkpoint
    tap('voyage','map')
    # A bad CDN response must not move the checkpoint. Four consecutive
    # failures used to pin a rejected module permanently in the browser.
    wrong_type = lambda route:route.fulfill(status=200,content_type='text/html',body='<p>no module</p>')
    page.route('**/universe/bay-view.js*', wrong_type, times=4)
    tap('route-to','turtle-bay')
    for _ in range(4):
        expect(button('voyage','retry')).to_be_visible()
        assert stored()==checkpoint
        tap('voyage','retry')
    same('turtle-bay')
    tap('object-id','turtle')
    after = stored()
    page.context.set_offline(True)
    tap('voyage','map')
    tap('route-to','wind-station')
    expect(button('voyage','retry')).to_be_visible()
    assert stored()==after
    key('voyage','close')
    same('turtle-bay')
    tap('object-id','stone-4')
    key('voyage','check')
    expect(button('phase','complete')).to_be_visible()
    page.context.set_offline(False)
    key('voyage','map')
    key('route-to','wind-station')
    same('wind-station')
    checkpoint = stored()
    page.goto(URL)
    expect(page.locator('.island-mesh')).to_be_visible()
    expect(page.locator('[data-voyage-place]')).to_have_count(0)
    assert stored()==checkpoint
    page.goto(PILOT)
    expect(button('voyage-place','wind-station')).to_be_visible()
    assert stored()==checkpoint


if __name__=='__main__':
    engine=os.environ.get('BROWSER_ENGINE','chromium')
    assert engine in ('chromium','webkit')
    opts={'executable_path':os.environ.get(engine.upper()+'_PATH')}
    if engine=='chromium':
        if not opts['executable_path'] and Path('/usr/lib/chromium/chromium').exists():
            opts['executable_path']='/usr/bin/chromium'
        opts['args']=['--no-sandbox','--enable-unsafe-swiftshader']
    with sync_playwright() as pw:
        browser=getattr(pw,engine).launch(headless=True,**opts)
        try:
            page=browser.new_page(viewport={'width':360,'height':640},has_touch=True,reduced_motion='reduce')
            page.set_default_timeout(10000)
            errors=[]
            requests=[]
            def intercept(route):
                request=route.request
                if not request.url.startswith(URL+'/'):
                    return route.abort()
                if request.method!='GET' or '/api/' in request.url:
                    requests.append(request.method)
                    return route.abort()
                return route.continue_()
            page.route('**/*',intercept)
            page.on('pageerror',lambda err:errors.append(str(err)))
            exercise(page)
            assert not requests and not errors, (requests,errors)
            print('PASS atlas, two-way travel, staged load, MIME errors, flags and same origin',engine)
        finally:
            browser.close()
