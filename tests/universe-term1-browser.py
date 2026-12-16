"""HKI: child-facing controls on the existing island. Synthetic local profiles."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.environ.get('BASE_URL', 'http://127.0.0.1:4173').rstrip('/') + '/?pilot=vu-tru'
store = 'vuontoan-pilot:vu-tru:world-1'


def play(page):
    def world():
        return page.evaluate('key => JSON.parse(localStorage.getItem(key))', store)

    def select(attr, value):
        return page.locator('[data-' + attr + '="' + value + '"]')

    def touch(attr, value):
        select(attr, value).tap()

    def control(value):
        touch('voyage', value)

    def move(value):
        touch('object-id', value)

    def choose(num, board, kind, mode='guide', section=None):
        control('term1')
        touch('board', board)
        touch('lesson', 'B' + num)
        touch('mode', mode)
        if section:
            touch('section', section)
        touch('mission', 'g2.kntt.b' + num + '.field.' + kind)
        expect(select('field', 'B' + num)).to_be_visible()
        expect(page.locator('.voyage-shade')).not_to_be_visible()
        assert page.evaluate("document.activeElement.matches('.voyage-board button:not(:disabled)')")
        assert page.url == url and page.evaluate("""() => window.island === document.querySelector('.island-mesh')
          && window.island.isConnected && document.querySelectorAll('.island-mesh').length===1""")
        expect(page.locator('.island-study-panel')).to_have_count(0)
        page.wait_for_function("""() => [...document.querySelectorAll('.voyage-board button')].every(el=>{
          const r = el.getBoundingClientRect();
          return r.width>=48 && r.height>=48 &&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
        })""")
        if os.environ.get('FIELD_CAPTURES'):
            page.screenshot(path=os.environ['FIELD_CAPTURES'] + '/task-' + num + '.png')

    def mark():
        page.evaluate("window.island = document.querySelector('.island-mesh')")

    page.add_init_script("""const write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(window.quota && k.includes(':vu-tru:'))throw new Error('quota');
          return write.call(this,k,v);
        };""")
    page.goto(url)
    page.locator('.island-mesh').wait_for()
    mark()
    touch('act', 'trail-map')
    choose('01','01','number')
    for _ in range(7):
        select('object-id','ten').press('Enter')
    for _ in range(4):
        move('one')
    move('tag-47')
    control('check')
    assert world()['runs'][0]['firstCheck']=='incorrect'
    control('hint')
    page.reload()
    expect(select('field','B01')).to_be_visible()
    mark()
    control('undo')
    move('tag-74')
    page.evaluate('window.quota=true')
    control('check')
    expect(page.locator('.voyage-status')).to_contain_text('Chưa lưu')
    assert world()['runs'][0]['status']=='active'
    page.evaluate('window.quota=false')
    control('check')
    expect(select('phase','complete')).to_be_visible()
    assert world()['runs'][0]['maxHint']==1
    control('map')
    choose('07','02','add20')
    for step in ['add2','bundle','add5']:
        move(step)
    control('check')
    expect(select('phase','complete')).to_be_visible()
    control('map')
    choose('17','03','kg')
    control('map')
    choose('19','04','add1')
    for i in range(8):
        move('dock-1')
        if i==2:
            move('bind')
    control('check')
    expect(select('phase','complete')).to_be_visible()
    page.set_viewport_size({'width':640,'height':360})
    control('map')
    choose('25','05','lines')
    control('map')
    choose('29','06','clock')
    for step in ['hUp','period','m15']:
        move(step)
    control('check')
    expect(select('phase','complete')).to_be_visible()
    page.set_viewport_size({'width':390,'height':844})
    control('map')
    choose('36','07','calendar',section='Đài giờ')
    assert len([r for r in world()['runs'] if r['status']=='active'])==3
    before=world()
    control('map')
    control('term1')
    touch('board','01')
    touch('lesson','B04')
    touch('mission','g2.kntt.b04.field.difference')
    expect(page.locator('[data-retire]')).to_have_count(3)
    page.locator('[data-retire]').first.tap()
    assert world()==before
    retired=page.locator('[data-replace]').get_attribute('data-replace')
    page.evaluate('window.quota=true')
    page.locator('[data-replace]').tap()
    expect(select('voyage','retry')).to_be_visible()
    assert world()==before
    page.evaluate('window.quota=false')
    control('retry')
    expect(select('field','B04')).to_be_visible()
    assert len(world()['replaced'])==1
    assert world()['runs'][:-1]==[r for r in before['runs'] if r['runId']!=retired]

    # Reach the restart threshold with real, reversible actions on B04.
    control('hint')
    page.evaluate('''() => {
        for(let i=0; i<95; ++i) {
            document.querySelector('[data-object-id="match"]').click();
            document.querySelector('[data-voyage="undo"]').click();
        }
    }''')
    before=world()
    old=before['runs'][-1]
    assert old['seq']==191 and old['maxHint']==1
    control('restart')
    touch('retire',old['runId'])
    page.evaluate('window.quota=true')
    touch('replace',old['runId'])
    expect(select('voyage','retry')).to_be_visible()
    assert world()==before
    page.evaluate('window.quota=false')
    control('retry')
    expect(page.locator('.voyage-shade')).not_to_be_visible()
    after=world()
    assert after['runs'][-1]['runId']!=old['runId'] and after['runs'][-1]['seq']==0
    assert after['runs'][:-1]==before['runs'][:-1] and after['replaced'][-1]['maxHint']==1
    page.reload()
    expect(select('field','B04')).to_be_visible()
    mark()
    assert world()==after
    control('home')
    assert world()['location']['placeId']=='home'
    assert page.evaluate('window.island.isConnected')


with sync_playwright() as pw:
    engine=os.environ.get('BROWSER_ENGINE','chromium')
    args=dict(executable_path=pw.webkit.executable_path) if engine=='webkit' else dict(
        executable_path=os.environ.get('CHROMIUM_PATH'),
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    browser=getattr(pw,engine).launch(headless=True,**args)
    page=browser.new_page(viewport={'width':320,'height':568},has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(7500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://fonts.googleapis.com/**',lambda route:route.fulfill(body='',content_type='text/css'))
    try:
        play(page)
        assert not errors,errors
    except Exception:
        print(page.locator('body').inner_text()[-900:], errors)
        raise
    finally:
        browser.close()
    print('PASS P2: keyboard, correction, recovery, three desks and all seven HKI boards',engine)
