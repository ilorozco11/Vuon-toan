"""Browser smoke test. Run with the app served at http://localhost:4173 and Playwright installed."""
import os
from playwright.sync_api import expect, sync_playwright


def island(page):
    page.goto(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
    page.locator('[data-nav=island]').first.evaluate('(e) => e.click()')
    assert page.locator('#creative-stage').is_visible()


def session(page):
    return page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.session?.islandMission).session')


with sync_playwright() as p:
    engine = os.environ.get('BROWSER_ENGINE', 'chromium')
    browser = p.webkit.launch(headless=True) if engine == 'webkit' else p.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None), args=['--no-sandbox','--enable-unsafe-swiftshader'])
    for width, height in [(360, 640), (390, 844), (844, 390), (768, 1024), (1024, 768), (1440, 900)]:
        page = browser.new_page(viewport={'width': width, 'height': height})
        page.goto(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
        page.evaluate("""async()=>{const {fresh}=await import('./state.js');const {MISSIONS,recordMission}=await import('./island.js');const s=fresh();for(const m of MISSIONS)recordMission(s.island,m.id,3,2);localStorage.setItem('vuontoan-v1',JSON.stringify(s))}""")
        island(page)
        unobscured = page.evaluate("""()=>{const rects=[...document.querySelectorAll('.island-hud-top button,.island-hotbar,.creative-tools button,.creative-action-row button,.creative-camera button,.creative-camera span,.creative-stage-hint,.creative-status')].filter(e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length).map(e=>e.getBoundingClientRect()).map(r=>({x1:Math.max(0,r.left),x2:Math.min(innerWidth,r.right),y1:Math.max(0,r.top),y2:Math.min(innerHeight,r.bottom)}));let xs=[...new Set(rects.flatMap(r=>[r.x1,r.x2]))].sort((a,b)=>a-b),area=0;for(let i=1;i<xs.length;i++){const a=xs[i-1],z=xs[i],ys=rects.filter(r=>r.x1<z&&r.x2>a).map(r=>[r.y1,r.y2]).sort((a,b)=>a[0]-b[0]);let total=0,start=-1,end=-1;for(const [y1,y2] of ys){if(y1>end){total+=Math.max(0,end-start);start=y1;end=y2}else end=Math.max(end,y2)}total+=Math.max(0,end-start);area+=(z-a)*total}return 1-area/(innerWidth*innerHeight)}""")
        assert unobscured >= .70, (width, height, unobscured)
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
    for step in range(9):
        if step in (3,6): page.locator("#island-replay").click()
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
    if engine == 'chromium':
        before = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island.worlds[0]')
        cdp = page.context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':120,'y':300,'id':1},{'x':180,'y':300,'id':2}]})
        cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':100,'y':300,'id':1},{'x':210,'y':300,'id':2}]})
        cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        after = page.evaluate('Object.values(localStorage).map(x=>{try{return JSON.parse(x)}catch{return null}}).find(x=>x?.island).island.worlds[0]')
        assert after['voxels'] == before['voxels'] and after['objects'] == before['objects']
        assert after['camera']['zoom'] > before['camera']['zoom']
    # A real touch detonates the selected block, settles the stack and undoes the whole edit.
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    page.goto(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
    page.evaluate("""async()=>{
      const {fresh}=await import('./state.js'),{MISSIONS,recordMission}=await import('./island.js');
      const s=fresh();for(const m of MISSIONS)recordMission(s.island,m.id,3,2);
      const blocks=s.island.worlds[0].voxels;
      blocks['7,7,0']={material:'tnt',color:0};blocks['6,7,0']={material:'wood',color:1};
      blocks['6,7,1']={material:'sand',color:0};localStorage.setItem('vuontoan-v1',JSON.stringify(s))
    }""")
    island(page)
    # The precision editor shares the same 3D surface as walking.
    page.locator('[data-act=trail-build]').tap()
    select = page.locator('.creative-tools [data-tool="select"]')
    select.tap()
    expect(select).to_have_attribute('aria-pressed', 'true')
    face = page.locator('[data-block="7,7,0"][data-face="top"]')
    # WebKit may retarget its compatibility click to an inspector button
    # that appears under the finger between pointerup and click.
    box = face.bounding_box()
    face.tap(position={'x':box['width']/2, 'y':box['height']*.78})
    inspector = page.locator('.island-inspector')
    expect(inspector).to_be_visible()
    menu = inspector.bounding_box()
    assert (menu['y']+menu['height'] <= box['y']-8 or menu['y'] >= box['y']+box['height']+8
            or menu['x']+menu['width'] <= box['x']-8 or menu['x'] >= box['x']+box['width']+8), (box, menu)
    inspector.locator('[data-act="inspect-close"]').tap()
    expect(inspector).to_be_hidden()
    face.tap()
    page.locator('[data-act="detonate"]').tap()
    def blocks():
        return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).island.worlds[0].voxels")
    assert blocks()=={'6,7,0':{'material':'sand','color':0}}
    page.locator('[data-act="undo"]').tap()
    assert blocks()['7,7,0']['material']=='tnt' and blocks()['6,7,1']['material']=='sand'
    page.locator('[data-act="redo"]').tap()
    island(page)
    assert blocks()['6,7,0']['material']=='sand'
    browser.close()
print('Island HUD ' + engine + ' smoke test passed')
