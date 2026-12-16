"""HKII, seven boards via the child-facing menu. No injected answers or saves."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/') + '/?pilot=vu-tru'
STORE = 'vuontoan-pilot:vu-tru:world-1'


def play(page, alternate):
    def world():
        return page.evaluate('key => JSON.parse(localStorage.getItem(key))', STORE)

    def select(attr, value):
        return page.locator(f'[data-{attr}="{value}"]')

    def press(attr, value, keyboard=False):
        item = select(attr, value)
        if keyboard:
            expect(item).to_be_enabled()
            item.press('Enter')
        else:
            item.tap()

    def control(name):
        press('voyage', name)

    def move(*ids):
        for i, target in enumerate(ids):
            press('object-id', target, keyboard=bool(i % 2))

    def mark():
        page.locator('.island-mesh').wait_for()
        page.evaluate("window.firstCanvas = document.querySelector('.island-mesh')")

    def same_island():
        assert page.url == URL
        assert page.evaluate("""() => window.firstCanvas === document.querySelector('.island-mesh')
             && window.firstCanvas.isConnected && document.querySelectorAll('.island-mesh').length === 1""")
        expect(page.locator('.island-study-panel')).to_have_count(0)

    def choose(board, lesson, kind):
        control('term2')
        press('board', board)
        press('lesson', 'B' + lesson)
        press('mode', 'guide')
        press('mission', 'g2.kntt.b' + lesson + '.field.' + kind)
        expect(select('field', 'B' + lesson)).to_be_visible()
        expect(page.locator('.voyage-shade')).not_to_be_visible()
        same_island()
        assert page.evaluate("document.activeElement.matches('.voyage-board button:not(:disabled)')")
        page.wait_for_function("""() => {
          const buttons = [...document.querySelectorAll('.voyage-board button')];
          return buttons.length && buttons.length <= 6 && buttons.every(el=>{
            const r=el.getBoundingClientRect();
            return r.width>=48 && r.height>=48 && r.x>=0 && r.right<=innerWidth &&
                   document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
          });
        }""")

    def finish():
        control('check')
        expect(select('phase', 'complete')).to_be_visible()
        same_island()
        assert world()['runs'][-1]['status'] == 'complete'

    page.add_init_script("""const write = Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v) {
          if (window.quotaBlocked && k.includes(':vu-tru:')) throw new Error('quota');
          return write.call(this,k,v);
        };""")
    page.goto(URL)
    mark()
    press('act', 'trail-map')
    if not alternate:
        # Six tasks on six different boards. Each uses a separate game mechanic.
        tasks = [
            ('08', '37', 'multmeaning', ['more', 'more', 'load', 'load']),
            ('09', '46', 'solids', ['spin', 'part-3', 'part-2']),
            ('10', '51', 'read1000', ['digit-3', 'digit-0', 'digit-5']),
            ('11', '56', 'money', ['bill-0', 'bill-1']),
            ('12', '61', 'subPlain', ['shift-1'] + ['shift-10']*3 + ['shift-100']*2),
            ('13', '66', 'chance', ['say-0', 'draw']),
        ]
        for board, lesson, kind, path in tasks:
            if lesson == '51':
                page.set_viewport_size({'width': 640, 'height': 360})
            if lesson == '61':
                page.set_viewport_size({'width': 390, 'height': 844})
            choose(board, lesson, kind)
            move(*path)
            finish()
            control('map')

    # B75 guide begins with one tray of five on A; 1+3 and 2+2 both work.
    choose('14', '75', 'multmeaning')
    expect(page.locator('.voyage-status')).to_contain_text('Gieo 20 hạt')
    if alternate:
        move('b-5', 'b-5', 'b-5')
        finish()
        expect(page.locator('.voyage-status')).to_contain_text('A có 1 khay, B có 3 khay')
        assert world()['runs'][-1]['firstCheck'] == 'correct'
    else:
        move('a-5', 'b-2')
        control('check')
        expect(page.locator('.voyage-status')).to_contain_text('Có khay sai')
        assert world()['runs'][-1]['firstCheck'] == 'incorrect'
        control('hint')
        before = world()
        page.reload()
        expect(select('field', 'B75')).to_be_visible()
        mark()
        assert world() == before
        control('undo')
        move('b-5', 'b-5')
        before = world()
        page.evaluate('window.quotaBlocked=true')
        control('check')
        expect(page.locator('.voyage-status')).to_contain_text('Chưa lưu')
        expect(select('phase', 'active')).to_be_visible()
        assert world() == before
        page.evaluate('window.quotaBlocked=false')
        finish()
        expect(page.locator('.voyage-status')).to_contain_text('A có 2 khay, B có 2 khay')
        assert world()['runs'][-1]['firstCheck'] == 'incorrect'
        assert world()['runs'][-1]['maxHint'] == 1
        assert len(world()['runs']) == len(world()['stamps']) == 7
    control('home')
    assert world()['location']['placeId'] == 'home'
    same_island()


with sync_playwright() as pw:
    engine = os.environ.get('BROWSER_ENGINE', 'chromium')
    options = dict(executable_path=os.environ.get('WEBKIT_PATH')) if engine == 'webkit' else dict(
        executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox','--enable-unsafe-swiftshader'])
    browser = getattr(pw, engine).launch(headless=True, **options)
    try:
        for alternate in (False, True):
            page = browser.new_page(viewport={'width': 320, 'height': 568}, has_touch=True, reduced_motion='reduce')
            page.set_default_timeout(10000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
            try:
                play(page, alternate)
                assert not errors, errors
            except Exception:
                print(page.locator('body').inner_text()[-900:], errors)
                raise
            finally:
                page.close()
    finally:
        browser.close()
    print('PASS HKII: seven boards, two gardens, touch, keyboard, undo, reload and quota recovery', engine)
