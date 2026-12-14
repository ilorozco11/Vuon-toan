"""Through the same home entry as a child. Synthetic progress only, no production writes."""
import os
from playwright.sync_api import sync_playwright, expect

BASE_URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173')
def enter(page):
    page.goto(BASE_URL)
    # Opening the public route should not require a menu or mode switch.
    expect(page.locator('#creative-stage')).to_be_visible()

def blocks(page):
    return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).island.worlds[0].voxels")

def unlock(page):
    page.evaluate("""async()=> {
      const {fresh,KEY}=await import('./state.js'), {recordMission}=await import('./island.js');
      const s=fresh(); recordMission(s.island,'m01',3,s.island.rulesVersion);
      localStorage.setItem(KEY, JSON.stringify(s))
    }""")
    enter(page)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH',
        '/usr/bin/chromium' if os.path.exists('/usr/lib/chromium/chromium') else None),
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    errors=[]
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    enter(page)
    stage=page.locator('#creative-stage')
    root=page.locator('#creative-island')
    expect(root).to_have_attribute('data-view','3d')
    expect(page.locator('.island-mesh')).to_be_visible()
    expect(stage).to_have_attribute('data-rabbit','8,8')
    page.locator('[data-cell="10,9"]').tap()
    expect(stage).to_have_attribute('data-rabbit','10,9')
    page.locator('[data-act=trail-home]').tap()
    expect(stage).to_have_attribute('data-rabbit','8,8')
    page.locator('[data-landmark=house]').tap()
    page.locator('[data-act=trail-interact]').tap()
    expect(page.locator('.island-study-panel')).to_be_visible()
    assert page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).session.islandMission")=='m01'
    page.locator('[data-nav=island][aria-label]:visible').last.tap()
    assert blocks(page)=={}
    unlock(page)
    page.locator('[data-act=trail-build]').tap()
    page.locator('[data-cell="7,7"]').tap()
    assert blocks(page)['7,7,0']['material']=='grass'
    expect(page.locator('[data-spark]')).to_have_count(1)
    page.locator('[data-block="7,7,0"][data-face=top]').tap()
    assert '7,7,1' in blocks(page)
    page.locator('[data-act=undo]').tap()
    assert '7,7,1' not in blocks(page)
    page.locator('[data-act=redo]').tap()
    # The hit surface must rotate and scale with the mesh, not stay behind.
    tile=page.locator('[data-cell="9,9"]')
    before=tile.bounding_box()
    page.locator('[data-act=hud-camera]').tap()
    page.locator('[data-act=camera-rotate]').tap()
    after=tile.bounding_box()
    assert after['x']>before['x']+50, (before,after)
    page.locator('[data-act=zoom-in]').tap()
    assert tile.bounding_box()['width']>after['width']
    tile.tap()
    assert '9,9,0' in blocks(page)
    page.locator('[data-act=camera-home]').tap()
    expect(page.locator('[data-act=trail-view]')).to_have_count(0)
    enter(page)
    assert '7,7,1' in blocks(page)
    page.set_viewport_size({'width':1280,'height':750})
    page.emulate_media(reduced_motion='reduce')
    expect(root).to_have_attribute('data-walk','true')
    stage.press('ArrowRight')
    expect(stage).to_have_attribute('data-rabbit','9,8')
    page.locator('[data-act=trail-build]').click()
    page.locator('[data-cell="10,10"]').click()
    assert '10,10,0' in blocks(page)
    expect(page.locator('[data-spark]')).to_have_count(0)
    page.locator('canvas.island-mesh').evaluate("""e=>e.getContext('webgl').getExtension('WEBGL_lose_context').loseContext()""")
    expect(root).to_have_attribute('data-view','unavailable')
    expect(stage).to_have_count(0)
    assert '7,7,1' in blocks(page)
    page.locator('[data-act=trail-retry]').click()
    expect(root).to_have_attribute('data-view','3d')
    expect(stage).to_be_visible()
    page.locator('[data-act=undo]').click()
    assert '10,10,0' not in blocks(page)
    page.close()
    page=browser.new_page(viewport={'width':360,'height':640},has_touch=True)
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""const orig=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:orig.call(this,type,...args);
      }""")
    page.goto(BASE_URL)
    expect(page.locator('#creative-island')).to_have_attribute('data-view','unavailable')
    expect(page.locator('#creative-stage')).to_have_count(0)
    page.locator('[data-act=trail-retry]').tap()
    expect(page.locator('.trail-offline')).to_be_visible()
    page.locator('[data-act=exit]').tap()
    expect(page.locator('[data-daily]').first).to_be_visible()
    page.close()
    page=browser.new_page(viewport={'width':360,'height':640},has_touch=True,reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)))
    for landmark,skill in [('clock','clock'), ('farm','mult2'), ('workshop','flatshapes'), ('bridge','lengthcalc')]:
        enter(page)
        page.locator('[data-act=trail-map]').tap()
        expect(page.locator('[data-stop]')).to_have_count(10)
        page.locator('[data-stop="'+landmark+'"]').tap()
        page.locator('[data-act=trail-interact]').tap()
        session=page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).session")
        assert session['curriculum']['skill']==skill and session['fromIsland'] and len(session['questions'])==6,session
        if landmark=='clock':
            page.locator('[data-nav=island][aria-label]:visible').last.tap()
            page.reload()
            resume=page.locator('.trail-default [data-act=trail-daily]')
            expect(resume).to_contain_text('Tiếp tục')
            resume.tap()
            expect(page.locator('.study')).to_be_visible()
            resumed=page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).session")
            assert resumed['questions']==session['questions'] and resumed['index']==session['index']
        page.evaluate("localStorage.removeItem('vuontoan-v1')")
    browser.close()
    assert not errors,errors
print('PASS: 3D walk, waypoint lesson, build/undo/redo, reload, reduced motion, GPU loss, safe recovery and four lesson families with resume.')
