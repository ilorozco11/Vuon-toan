"""E04: the workshop, tour, practice and parent controls on the real island."""
import json
import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/') + '/?pilot=vu-tru'


def play(page):
    def data(area):
        return page.evaluate("area => JSON.parse(localStorage.getItem('vuontoan-pilot:'+area+':world-1'))", area)

    def get(key, label):
        return page.locator(f'[data-{key}="{label}"]')

    def press(key, label):
        get(key, label).tap()

    def tool(label):
        press('voyage', label)

    def move(label):
        press('object-id', label)

    def dock(name):
        get('extra', name).press('Enter')

    page.add_init_script("""const originalSet=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value) {
        if(window.noSpace&&key.includes(':xuong:')) throw Error('quota');
        return originalSet.call(this,key,value);
      }""")
    page.goto(URL)
    page.locator('.island-mesh').wait_for()
    page.evaluate("window.oldCanvas=document.querySelector('.island-mesh')")
    press('act','trail-map')
    tool('studio')
    move('new-lamp')
    move('row-0')
    move('col-0')
    move('rotate')
    move('color')
    page.evaluate('window.noSpace=true')
    dock('confirm-item')
    expect(page.locator('.voyage-error')).to_be_visible()
    assert not data('xuong')
    page.evaluate('window.noSpace=false')
    dock('confirm-item')
    assert data('xuong')['draft']['items'][0]['turn']==1
    dock('history')
    dock('undo')
    assert not data('xuong')['draft']['items']
    dock('redo')
    dock('garden')
    dock('commands')
    dock('choose-command')
    move('row-0')
    move('col-0')
    dock('add-command')
    workshop=data('xuong')
    dock('run')
    dock('next')
    dock('replay')
    assert data('xuong')==workshop and data('vu-tru') is None
    tool('map')
    tool('trips')
    press('trip','C01')
    expect(get('parade','C01')).to_have_count(0)
    press('stop','u2.C01.lamps:solo')
    for _ in range(4):
        move('string-5')
    tool('check')
    get('voyage','field-menu').press('Enter')
    expect(get('stop','u2.C01.lamps:solo')).to_contain_text('Đã xong')
    assert data('xuong')==workshop
    assert page.evaluate("window.oldCanvas===document.querySelector('.island-mesh')")
    page.reload()
    expect(get('phase','complete')).to_be_visible()
    tool('field-menu')
    expect(get('stop','u2.C01.lamps:solo')).to_contain_text('Đã xong')
    tool('close')
    tool('map')
    tool('family')
    tool('options')
    press('pref','rest')
    press('pref-rest','0')
    press('pref','large')
    press('pref','reduced')
    press('pref','lesson')
    press('pref-board','08')
    press('pref-lesson','39')
    prefs=data('prefs')
    assert prefs['lesson']==39 and prefs['restMinutes']==0 and prefs['large'] and prefs['reduced']
    tool('close')
    tool('map')
    tool('review')
    expect(page.locator('[data-review]')).to_contain_text('B39')
    page.set_viewport_size({'width':568,'height':320})
    tool('close')
    tool('map')
    tool('term2')
    press('board','08')
    press('lesson','B39')
    press('table','B39')
    expect(page.locator('[data-fact]')).to_have_count(10)
    press('fact','1')
    move('more')
    move('more')
    move('load')
    tool('check')
    expect(get('phase','complete')).to_be_visible()
    page.reload()
    tool('field-menu')
    page.get_by_role('button',name='← B39').tap()
    expect(get('table','B39')).to_be_visible()
    page.set_viewport_size({'width':390,'height':844})
    tool('close')
    tool('map')
    tool('family')
    tool('backups')
    journal=data('vu-tru')
    press('erase','studio')
    assert data('xuong')==workshop
    press('confirm','studio')
    page.wait_for_function("!JSON.parse(localStorage.getItem('vuontoan-pilot:xuong:world-1')).draft.items.length")
    expect(get('phase','complete')).to_be_visible()
    tool('map')
    tool('family')
    tool('backups')
    def upload(payload):
        get('import-file','studio').set_input_files(dict(name='workshop.json', mimeType='application/json',
                                                        buffer=json.dumps(payload).encode('utf-8')))
    upload(dict(workshop,slot='world-3'))
    expect(page.locator('.voyage-compass span')).to_contain_text('khác đảo')
    upload(workshop)
    assert not data('xuong')['draft']['items']
    press('confirm','studio')
    page.wait_for_function("JSON.parse(localStorage.getItem('vuontoan-pilot:xuong:world-1')).draft.items.length===1")
    expect(get('phase','complete')).to_be_visible()
    assert data('xuong')==workshop and data('vu-tru')==journal and data('prefs')==prefs
    assert page.url==URL and not page.locator('.island-study-panel').count()


with sync_playwright() as pw:
    engine=os.environ.get('BROWSER_ENGINE','chromium')
    args=dict(executable_path=pw.webkit.executable_path) if engine=='webkit' else dict(
        executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox','--enable-unsafe-swiftshader'])
    browser=getattr(pw,engine).launch(headless=True,**args)
    page=browser.new_page(viewport={'width':320,'height':568},has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
    try:
        play(page)
        assert not errors,errors
    except Exception:
        print(page.locator('body').inner_text()[-1200:],errors)
        raise
    finally:
        browser.close()
    print('PASS P3 workshop, trip, review, parent area and local restore',engine)
